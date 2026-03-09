// ==UserScript==
// @name         Yandex Maps → GPX Export
// @namespace    https://yandex.com/maps
// @version      1.0
// @description  Добавляет кнопку "Скачать GPX" под кнопкой "Отправить маршрут на телефон"
// @match        https://yandex.ru/maps*
// @match        https://yandex.com/maps*
// @run-at       document-idle
// @grant        none
// ==/UserScript==
(function () {
  'use strict';
  console.log('[GPX] script loaded, url:', location.href);
  const BUTTON_ID = 'gpx-export-btn';
  // --- Получаем данные маршрута из React fiber ---
  function getRouteData() {
    const panel = document.querySelector('.route-list-view');
    if (!panel) return null;
    const fiberKey = Object.keys(panel).find(k => k.startsWith('__reactFiber'));
    if (!fiberKey) return null;
    let fiber = panel[fiberKey];
    let steps = 0;
    while (fiber && steps < 150) {
      const props = fiber.memoizedProps;
      if (props && props.routerResponse && props.routePoints) {
        const routes = props.routerResponse.routes;
        const activeIdx = props.activeRouteIndex ?? 0;
        const activeRoute = routes?.[activeIdx];
        if (!activeRoute?.coordinates?.length) return null;
        return {
          coordinates: activeRoute.coordinates, // [lon, lat]
          travelMode: props.travelMode,
          from: props.routePoints[0]?.input || 'Начало',
          to: props.routePoints[props.routePoints.length - 1]?.input || 'Конец',
          activeIdx,
          totalRoutes: routes.length,
        };
      }
      fiber = fiber.return;
      steps++;
    }
    return null;
  }
  // --- Генерация GPX ---
  function buildGpx(data) {
    const { coordinates, from, to, travelMode } = data;
    const name = `${from} — ${to} (${travelMode})`;
    const pts = coordinates
      .map(([lon, lat]) => `    <trkpt lat="${lat}" lon="${lon}"/>`)
      .join('\\n');
    return `<?xml version="1.0" encoding="UTF-8"?>
<gpx version="1.1" creator="Yandex Maps GPX Export"
  xmlns="http://www.topografix.com/GPX/1/1"
  xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"
  xsi:schemaLocation="http://www.topografix.com/GPX/1/1 http://www.topografix.com/GPX/1/1/gpx.xsd">
  <trk>
    <name>${name}</name>
    <trkseg>
${pts}
    </trkseg>
  </trk>
</gpx>`;
  }
  // --- Скачать файл ---
  function downloadGpx(gpxString, filename) {
    const blob = new Blob([gpxString], { type: 'application/gpx+xml' });
    const url = URL.createObjectURL(blob);
    const a = Object.assign(document.createElement('a'), {
      href: url,
      download: filename,
    });
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  // --- Создаём кнопку (в стиле card-tip-view) ---
  function createButton() {
    const wrapper = document.createElement('div');
    wrapper.id = BUTTON_ID;
    wrapper.className = 'card-tip-view';
    wrapper.style.cursor = 'default';
    wrapper.innerHTML = `
      <div class="card-tip-view__icon">
        <span class="inline-image icon" aria-hidden="true" style="font-size:0;line-height:0">
          <svg width="24" height="24" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
            <path d="M12 2a1 1 0 0 1 1 1v11.586l3.293-3.293a1 1 0 0 1 1.414 1.414l-5 5a1 1 0 0 1-1.414 0l-5-5a1 1 0 0 1 1.414-1.414L11 14.586V3a1 1 0 0 1 1-1zM4 20a1 1 0 0 1 0 2h16a1 1 0 0 1 0-2H4z" fill="currentColor"/>
          </svg>
        </span>
      </div>
      <div class="card-tip-view__text">Скачать трек в GPX</div>
      <div class="card-tip-view__button">
        <button class="button _view_secondary-blue _ui _size_small" type="button">
          <span class="button__text">Скачать</span>
        </button>
      </div>
    `;
    wrapper.querySelector('button').addEventListener('click', () => {
      const data = getRouteData();
      if (!data) {
        alert('Маршрут не найден. Убедитесь, что маршрут построен.');
        return;
      }
      const gpx = buildGpx(data);
      const safeName = `${data.from} — ${data.to}`
        .replace(/[\\\\/:*?"<>|]/g, '_')
        .substring(0, 80);
      downloadGpx(gpx, `${safeName}.gpx`);
    });
    return wrapper;
  }
  // --- Вставляем кнопку после .route-list-view__mobile-share ---
  function injectButton() {
    if (document.getElementById(BUTTON_ID)) return; // уже есть
    const shareBlock = document.querySelector('.route-list-view__mobile-share');
    if (!shareBlock) return;
    shareBlock.parentElement.insertBefore(createButton(), shareBlock.nextSibling);
  }
  // --- MutationObserver: следим за появлением/сменой маршрута ---
  const observer = new MutationObserver(() => {
    if (!document.getElementById(BUTTON_ID)) {
      injectButton();
    }
  });

  function startObserver() {
    observer.observe(document.body, { childList: true, subtree: true });
    injectButton();
  }

  // --- Запуск: ждём body, затем стартуем ---
  if (document.body) {
    startObserver();
  } else {
    document.addEventListener('DOMContentLoaded', startObserver);
  }

  // --- SPA: отслеживаем смену URL (поддерживается в Tampermonkey 4.18+) ---
  if (typeof window.onurlchange !== 'undefined') {
    window.addEventListener('urlchange', () => {
      if (!document.getElementById(BUTTON_ID)) {
        injectButton();
      }
    });
  }

  // --- Fallback для SPA: перехватываем pushState / replaceState ---
  const _origPush = history.pushState.bind(history);
  const _origReplace = history.replaceState.bind(history);
  function onNavigation() {
    setTimeout(() => {
      if (!document.getElementById(BUTTON_ID)) {
        injectButton();
      }
    }, 500);
  }
  history.pushState = function (...args) { _origPush(...args); onNavigation(); };
  history.replaceState = function (...args) { _origReplace(...args); onNavigation(); };
  window.addEventListener('popstate', onNavigation);
})();


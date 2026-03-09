# Tampermonkey Scripts

Коллекция пользовательских скриптов для Tampermonkey.

---

## Yandex Maps → GPX Export

**Файл:** [yandex-gpx.js](yandex-gpx.js)

Добавляет кнопку **«Скачать трек в GPX»** на страницу маршрута Яндекс.Карт.

### Установка

1. Установите [Tampermonkey](https://www.tampermonkey.net/) для вашего браузера.
2. Откройте [yandex-gpx.js](yandex-gpx.js) и нажмите «Установить скрипт» в Tampermonkey, либо создайте новый скрипт и вставьте содержимое файла вручную.

### Использование

1. Откройте [yandex.ru/maps](https://yandex.ru/maps) или [yandex.com/maps](https://yandex.com/maps).
2. Постройте маршрут (пешком, на машине или велосипеде).
3. Под кнопкой «Отправить маршрут на телефон» появится кнопка **«Скачать трек в GPX»**.
4. Нажмите «Скачать» — файл `.gpx` сохранится на компьютер.

### Совместимость

- Яндекс.Карты (yandex.ru/maps, yandex.com/maps)
- Tampermonkey 4.x+
- Chrome, Firefox, Edge
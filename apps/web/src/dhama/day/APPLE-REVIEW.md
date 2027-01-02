# №247 — четыре листа приёмки по sdacha-apple.md

Срез 02.01.2027. Образец закрыт от меню; интерфейс измерен на локальной композиции full 0849eb96 + ранее проверенная дельта Works q + только новый готовый HTML/CSS/JS календаря, фактические `graph/find` и packed index из полной сборки, общий static asset ISKCON. Путь overlay не является встроенным маршрутом production. Полная сборка с интегрированным day builder остаётся за Claude; это честная граница листа 1. Снимки и сырые измерения находятся только в отдельной [ветке мерки](https://github.com/billionsx/iskcon/tree/chatgpt/p4-calendar-apple-measure/docs/chatgpt/measure/calendar), не в этой сдаче и не в main.

## Лист 1. Образец Apple

Официальные руководства Apple, просмотр 02.01.2027:
- iPhone iOS 27: [Change how you view events](https://support.apple.com/en-az/guide/iphone/iphfd1054569/27/ios/27), раздел View events in a list — выбор календарного дня открывает список. [Официальный снимок](https://ipcdn-web.apple.com/assets/v2/web/dedc81b7-7a7f-4c13-ad74-baa342939562) показывает Month view, не экран Day: видна иерархия даты и событий. Нативного Day screenshot 390×844 нет; не имитировали его.
- iPad iPadOS 27: [Change how you view events](https://support.apple.com/en-euro/guide/ipad/ipadf8fad203/27/ipados/27) — Day/Week/Month/Year и список, полноразмерного нативного снимка 820×1180 на этой странице нет.
- Mac macOS 27: [Calendar User Guide](https://support.apple.com/en-asia/guide/calendar/welcome/mac), [официальный Day view](https://ipcdn-web.apple.com/assets/v2/web/619f0374-b1f5-44e4-b703-1fed84bbc569) — дата наверху, список/расписание и раскрытие сведений выбранного элемента. Размер самой иллюстрации не выдаём за native CSS/point metrics; наш исторический архив не имеет точных часов большинства событий, поэтому **не рисуем ложную сетку часов**.

| Экран | Apple (руководство, не измерение native app) | Наш готовый HTML |
|---|---|---|
| 390×844 | [Month view / описание Day list](https://support.apple.com/en-az/guide/iphone/iphfd1054569/27/ios/27) | [RU](https://github.com/billionsx/iskcon/blob/chatgpt/p4-calendar-apple-measure/docs/chatgpt/measure/calendar/ru-390-day.png), [EN](https://github.com/billionsx/iskcon/blob/chatgpt/p4-calendar-apple-measure/docs/chatgpt/measure/calendar/en-390-day.png), [окно](https://github.com/billionsx/iskcon/blob/chatgpt/p4-calendar-apple-measure/docs/chatgpt/measure/calendar/ru-390-dialog.png) |
| 820×1180 | [описание Day/списка, снимка нет](https://support.apple.com/en-euro/guide/ipad/ipadf8fad203/27/ipados/27) | [RU](https://github.com/billionsx/iskcon/blob/chatgpt/p4-calendar-apple-measure/docs/chatgpt/measure/calendar/ru-820-day.png), [EN](https://github.com/billionsx/iskcon/blob/chatgpt/p4-calendar-apple-measure/docs/chatgpt/measure/calendar/en-820-day.png), [окно](https://github.com/billionsx/iskcon/blob/chatgpt/p4-calendar-apple-measure/docs/chatgpt/measure/calendar/ru-820-dialog.png) |
| 1440×900 | [Day view со сведениями](https://ipcdn-web.apple.com/assets/v2/web/619f0374-b1f5-44e4-b703-1fed84bbc569) | [RU](https://github.com/billionsx/iskcon/blob/chatgpt/p4-calendar-apple-measure/docs/chatgpt/measure/calendar/ru-1440-day.png), [EN](https://github.com/billionsx/iskcon/blob/chatgpt/p4-calendar-apple-measure/docs/chatgpt/measure/calendar/en-1440-day.png), [окно](https://github.com/billionsx/iskcon/blob/chatgpt/p4-calendar-apple-measure/docs/chatgpt/measure/calendar/ru-1440-dialog.png) |

Принцип: дата — первый заголовок, одно действие выбора даты, события сразу списком, сведения и связи при открытии, не в каждой строке. Apple не публикует в руководстве getComputedStyle/точные размеры нативных контролов: отдельной подмены измерением HTML страницы руководства нет.

## Лист 2. Логика (семь ответов)

1. Что произошло в этот календарный день, в каком году и с кем связано?
2. На iPhone сначала выбранная дата, затем компактный выбор другой даты и солнечная сводка; первое событие начинается y444 RU/y412 EN, не на третьем экране.
3. Главная кнопка «Открыть день» рядом с календарём даты.
4. Полный граф связей и источник открываются по названию события; членам списка не нужна вторая одинаковая кнопка.
5. При пустой выдаче прямо сказано, что событий в общей сводке нет; выбор другой даты остаётся видимым, отсутствие лунных данных не значит отсутствия праздника.
6. При загрузке дата и поле остаются, старые события скрываются; при отказе видимая кнопка «Повторить», отдельно для дня и карточки.
7. Закрытие окна возвращает фокус на событие, Back/Forward/Reload и язык сохраняют выбранный день; запоздалый ответ предыдущей даты или карточки не подставляется. Место события приходит из graph, отдельный городской расчёт ещё не подключён, Маяпур по умолчанию подписан.

## Лист 3. Замеры

CSS px (WebKit 27.2, deviceScaleFactor=1), тройки 390/820/1440. Из `getComputedStyle` и `getBoundingClientRect`; сырые значения [metrics.json](https://github.com/billionsx/iskcon/blob/chatgpt/p4-calendar-apple-measure/docs/chatgpt/measure/calendar/metrics.json). Нативный Calendar не даёт измерить CSS по руководству: «н/д» в столбце Apple, разница с native неизвестна. Числа стандарта сайта — установленная мерка Apple.com от 28.12.2026 в `standard.css`; проверяем **разницу с этим нормированным стандартом**, не называем её измерением нативного Calendar.

| Элемент | Apple Calendar (native) | Наши 390 / 820 / 1440 | Разница со стандартом сайта |
|---|---|---|---|
| Главная дата кегль/строка/разрядка/вес | н/д | 45,24/52/−0,144/600 · 64/68/−0,576/600 · 80/84/−1,2/600 | 0 к t-hero; на 390 −2,76 от номинала 48 из min(48px,11.6vw), не переопределён локально |
| Солнечный/лунный заголовок, заголовок окна | н/д | 27,183/32/+0,196/600 · 32/36/+0,128/600 · 40/44/0/600 | 0 к t-title2 (390 адаптивен) |
| Название события | н/д | 17/25/−0,374/600 на всех | 0 к body, закон веса 600/400 |
| Поле, кнопки, метки, текст окна | н/д | 17/25/−0,374/400 на всех | 0 |
| Подпись/сводка | н/д | 14/18/−0,224/400 · 17/21/−0,374/400 · 17/21/−0,374/400 | 0 к t-card |
| Поле сбоку | н/д | 24,375 · 51,25 · 90 | 0 к --gutter |
| Верх main / низ main | н/д | 32/112 · 32/120 · 32/144 | 0 к --sp-8/--section; сервис, не новый лендинг |
| Просвет между крупными секциями | н/д | 32 · 40 · 48 | 0 к --sp-content |
| Label → поле, между полем и действием | н/д | 8 и 12 на всех | 0 к --sp-2/--sp-3 |
| Карточка/окно внутренний отступ | н/д | 20 · 24 · 32 | 0 к --sp-card |
| Поле / открыть / строка события / закрыть | н/д | высоты 47 / 44 / ≥44 / 44; закрыть RU88,58×44, EN80×44 | ≥44; закрыть центральные 44×44 121/121 во всех 6 профилях |
| Радиус поля и кнопок / окна | н/д | 980 / 28 | 0 к закону капсул и карточек |
| Фон, текст, вторичный, карточка, действие | Apple на иллюстрации светлый/цветной | #000000, #F5F5F7, #86868B, #1D1D1F, #E0BA70 | Закон сайта, не переносим цвета Apple |
| Движение окна | н/д | native dialog без CSS transition: 0s/ease; загрузка графа по запросу | Нет украшательной анимации |

Фактический кадр: по 60 rAF перед открытием (idle) и после открытия окна, число интервалов >34мс RU/EN: 390 idle4/0 → open2/4, 820 idle2/6 → open2/5, 1440 idle1/2 → open3/5. Max open 198/196, 248/261, 333/424мс. Это Linux WebKit в общей облачной среде, включает native modal, layout и сетевой ответ локального graph; не доказательство стабильных 60fps физического Mac/iPhone. Нативной анимации 0s, реальные аппаратные кадры и полный встроенный маршрут ещё должен измерить Claude. Нельзя приписать каждый пропущенный кадр UI.

## Лист 4. Что убрано

- Убраны повтор названия календаря в большом заголовке и вступление; выбранная дата стала единственным h1.
- Убраны повтор «События выбранной даты» и вторичный CTA «Запись летописи» из каждой строки; источник в окне.
- Убраны карточки/украшения на каждое событие; только компактные строки и hairline; форма и окно приведены к радиусам 980/28.
- Полностью убран прежний отдельный индекс 366 файлов. Один запрос общей базы (max 18 384 bytes raw / 3 830 gzip в проверенном packed index) и отдельный запрос карточки только по действию.
- Существующий graph **пока** выдаёт и запись реестра, и биографический рассказ 09.09.1966 о том же обряде; это видно на нашем снимке. Не скрыли это второй клиентской эвристикой. #8302928553: исправить в единственном источнике. До этого, полного встраивания и подтверждения исторического лунного расчёта не считать страницу готовой к выпуску.

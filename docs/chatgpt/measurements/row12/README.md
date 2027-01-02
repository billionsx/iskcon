# Строка 12 — полки и поиск по текстам книг (мерка, не сайт)

Снято 2 января 2027 в WebKit из полной локальной сборки 967e6a52 с ровно 5 файлами продукта. Код bd2f7916 от main 4fbed765f; исходные library/find/standard/ui между базами без изменений. Нейтральная выдача, локальный сервер, без внешних запросов и медиа.

## 4 листа

1. Образец: [Apple HIG Search fields](https://developer.apple.com/design/human-interface-guidelines/search-fields?changes=_1), [руководство Apple Books](https://support.apple.com/guide/iphone/buy-books-and-audiobooks-iphab21972d/ios), [Apple Support search](https://support.apple.com/en-us/102254) — 02.01.2027. Нативное приложение недоступно, руководство показывает устройство поиска, но не пиксельные мерки всех трёх размеров, их не угадываем. В этой ветке шесть пар реально снятого утверждённого /search и полки ШП (RU/EN 390×844, 820×1180, 1440×900). Остальные страницы покрыты тем же измерителем.

2. Логика: (1) найти книгу или слова в книгах; (2) на полке видны название и поле (на полке ачарьев также существующее вводное содержание), на поиске текстов поле; (3) ввод запроса, одна кнопка очистки при непустом запросе; (4) отбор/результаты ниже, без дублирования общего поиска; (5) существующее пустое состояние показывает запрос, очистка доступна; (6) существующие статусы загрузки/ошибки и повтора не изменены, поле остаётся; (7) Back с карточки возвращает запрос полки (проверено в SPA), поведение внутреннего поиска и история не изменены.

3. Замеры: Apple native — нет чисел; сравнение с утверждённым /search на всех размерах (22 проверяемых свойства): высота 56→56, радиус28→28, max680→680, текст 17/25/400/-0.374→то же, SF Pro Text stack, отступ ввода 12, лупа24/24 отступ20, очистка48×48 отступ4 значок20, фон rgb(29,29,31), текст rgb(245,245,247), quiet rgb(152,152,157), focus ring2 — одинаково. Ширина 346→352 на390 (+6 контекст просвета), 680→680 на820/1440; x соответственно24.375→22,70→73,380→380. Вертикальная позиция различается из-за заголовков/шапки, которые не менялись. Новых движений нет, длительности/кривые/FPS не заявляем. Проверены 25 точек кнопки ×24=600/600, Tab→Enter очистки, фокус возвращён, Escape, пустая выдача, Enter/Back; ноль JS, внешних запросов, переполнения. Все ширины и оба языка: 6 эталонов, 24 страницы, 0 отказов.

4. Убрана старая библиотечная реализация 38px/999px (лупа14 и очистка18) только в двух полках и двух поисках по текстам. Один scoped CSS и библиотечный адаптер. Не менялись общий SearchField, /search/find, Works, disciples, личные экраны, меню, чтение или права. Оставшиеся потребители — отдельная согласованная работа. 

## Снимки

- ru 390: [эталон /search](reference-ru-390.png) · [полка](prabhupada-books-shelf-ru-390.png)
- ru 820: [эталон /search](reference-ru-820.png) · [полка](prabhupada-books-shelf-ru-820.png)
- ru 1440: [эталон /search](reference-ru-1440.png) · [полка](prabhupada-books-shelf-ru-1440.png)
- en 390: [эталон /search](reference-en-390.png) · [полка](prabhupada-books-shelf-en-390.png)
- en 820: [эталон /search](reference-en-820.png) · [полка](prabhupada-books-shelf-en-820.png)
- en 1440: [эталон /search](reference-en-1440.png) · [полка](prabhupada-books-shelf-en-1440.png)

### Полный факт 30 измерений
```
type locale width root sub x y width height SHA256 PNG
ref ru 390   24.375 72 346 56 a4fc2bba1ab2469ffc5518d9dc7be570bd6ae3d82211ed1385e91896ed1e18fb
library ru 390 prabhupada-books  22 231 352 56 88e8bf84c46491963ae10c6f6196481fcb6091c6a0df5368f603bfafc82089da
library ru 390 prabhupada-books /search 22 190 352 56 460420e7beb159c97fece790de2034be35cf4db74f320aab6d7377f87a452ef1
library ru 390 acharya-books  22 341 352 56 c66710281cc3b99ce4b1bee4faf3a29ea61d2f6582ec362bf9aae6328d85de33
library ru 390 acharya-books /search 22 190 352 56 c06e0c1904cf3e3a2fd6a12d10c51e1c8636f7aa00c2438463157b503dad57f8
ref ru 820   70 88 680 56 e86d70d6aea6ca33b6ccca03c6aa9b6a6de9a04c4ddabba72effd5005e23d3ba
library ru 820 prabhupada-books  73 210 680 56 8affe9e1c28aa560d023b981fa66d07e7bf0df10a35b562b607cc84a2969d8e6
library ru 820 prabhupada-books /search 73 210 680 56 4e1519a8e4d8aa69f65dcae8cb47693522a65fd660e36aa06c716e38f01a362d
library ru 820 acharya-books  73 241 680 56 3acffbd491455437e390eb8ec7efa75c45527749f1bf622ed628f9659bec3706
library ru 820 acharya-books /search 73 210 680 56 eafc2da3640eeb6ec234c6570a6bb035c7d05d927b4fc3573e938047629c6812
ref ru 1440   380 84 680 56 6291739dab788f8ba82d91b7d2dca89ad20d06fbc26737c25c8bf18f02e774a7
library ru 1440 prabhupada-books  380 206 680 56 d217ebf547db660ed76efd7ddf2fbe586c63d8524f881a605fc8295609f858d6
library ru 1440 prabhupada-books /search 380 206 680 56 4ad024890f4063fe431d823a3d3e66d0f185e765d1d7017053532f90b312a39c
library ru 1440 acharya-books  380 253 680 56 63e51891506a57e81a20aa75beffbe4b7de2428b002012748c1d16e25ebc882d
library ru 1440 acharya-books /search 380 206 680 56 1f78809772feeb2180a57ba3701bd734aa6855aec5355860eb32a939d4e2b231
ref en 390   24.375 72 346 56 f35b068c98f5f61ab9cc845188006fda1190ff0439675dd98add212157f0f6d8
library en 390 prabhupada-books  22 231 352 56 1d6bb048921b4eabb055de3920cea41d4db13ce43daa71012f8852cc232b8bc8
library en 390 prabhupada-books /search 22 190 352 56 1a97833577e87e4cbbcc0d4469187560da21002a296e18bce186dd08e49eef89
library en 390 acharya-books  22 309 352 56 b083f8938d7d225ce9d5588cd046706b751e58818f0146ebc87fa2c7be8e1ad1
library en 390 acharya-books /search 22 190 352 56 3fe05c0139a591f22b8a65b2da45817d1591e25f069acce9121004bea0bb0962
ref en 820   70 88 680 56 4c18352d35acf839a05f69967b59e9bdb3f97eff7f793f59052da5b069193dbc
library en 820 prabhupada-books  73 210 680 56 dad70b50f63cb5e448010853c522be7515e99bf425a768d50df43eac45e1b4a6
library en 820 prabhupada-books /search 73 210 680 56 65864f70dc556b1221a4838cdd303d76b3e0ba6d11ad30fb7e32dd88fa7fb0dc
library en 820 acharya-books  73 241 680 56 ec9c1874b5c6e86be3d90c09b7b26d4e67f3684bdd5274adfe7530896bec34af
library en 820 acharya-books /search 73 210 680 56 b98adc5f2e72192b4c76f66cf80afef421859a2fc8b975fe2b6f5890caddb8ce
ref en 1440   380 84 680 56 ccd9b7897d4ba2e0957535622cbc399661ba1fe054e4417b2fe8d020775eb43b
library en 1440 prabhupada-books  380 206 680 56 daea6d9235bcea9a907036e63309985652c4ee7db4e9935ec1e9cb56ac630199
library en 1440 prabhupada-books /search 380 206 680 56 263ec2bf3ed62d762bddc333e93c73403e2e7398fe48b79690ece0f54fdfccd8
library en 1440 acharya-books  380 253 680 56 6cb516e2bc93a563da5089dba8168df13d0b086c119cb49e95b7c1560d69c8a7
library en 1440 acharya-books /search 380 206 680 56 6f1ee7ac55ee45f347a962e4a5794d95182f46477654db4999c0c622b5003f2b

```

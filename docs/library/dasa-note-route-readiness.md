# §13 — готовность библиотечных маршрутов 162 подтверждений заметок dāsa

База 469395c9ca998b02c47d070383263e5508455eb6. Источники пяти ведомостей [№146](https://github.com/billionsx/iskcon/pull/146), [№151](https://github.com/billionsx/iskcon/pull/151), [№152](https://github.com/billionsx/iskcon/pull/152), [№155](https://github.com/billionsx/iskcon/pull/155), [№156](https://github.com/billionsx/iskcon/pull/156). 54 заметки × 3 позиции, без вспомогательных биографических ссылок и исходных атрибуций. Это технический реестр для редактора, не опубликованные карточки.

**Проверено локально без сети:** разобраны только заголовки и библиографические строки документов (24+39+39+27+33), 54/54 slug по 3 позиции. Сгруппированы 83 различных ссылочных места в ранее сверенных внешних изданиях (считая только основной URL на позицию, RU/EN одного места вместе); 84 редакционных ключа: SB 10.13.12 и 10.39.13–18 в описи требуют уточнения до уровня стиха (смысловые ключи вместо главы, без добавления числа), а CC Madhya 19.151–152 использует 152 как комментарий (другая смысловая позиция, тот же адрес). Из них 83 библиотечных ключа и 1 стенограмма. Адреса кандидатов строились штатным `versePath` / `chapterTail` по `catalog.json`; `placeAt` разобрал 166/166 вариантов (83×2). `resolveCitation` вызван с `part=translation` (для прозы `part=prose`) и локальным контрольным reader, останавливающимся при первом запросе файла: 75 дошли до него, 91 отвергнуты реестром, 0 иных ошибок. Ни один файл книги не читался, не скачивался, не изменялся. Это проверка маршрутизации и открытости до выбора текстового поля (не проверка существования комментария), а не подтверждение фактического наличия каждого файла или слов в нём. 

| Источник | Позиций | Различных редакционных мест | RU | EN |
|---|---:|---:|---|---|
| Бхагавад-гита (bg) | 43 | 18 | кандидат 43 | кандидат 43 |
| Шри Чайтанья-чаритамрита (cc), Ади | 13 | 8 | закрыто 13 | кандидат 13 |
| Шри Чайтанья-чаритамрита, Мадхья | 40 | 21 | закрыто 40 | кандидат 40 |
| Шри Чайтанья-чаритамрита, Антья | 6 | 2 | закрыто 6 | закрыто 6 |
| Шримад-Бхагаватам (sb) | 48 | 28 | закрыто 48 | закрыто 48 |
| Нектар наставлений (noi) | 8 | 3 | кандидат 8 | кандидат 8 |
| Нектар преданности (nod) | 1 | 1 | кандидат 1 | кандидат 1 |
| Кришна, Верховная Личность Бога (kb) | 1 | 1 | закрыто 1 | кандидат 1 |
| Учение Господа Капилы (tlk) | 1 | 1 | закрыто 1 | кандидат 1 |
| Стенограмма инициации (transcripts) | 1 | 1 | нет маршрута | нет маршрута |
| **Всего** | **162** | **84** | **52 кандидата, 109 закрыто, 1 нет маршрута** | **107 кандидатов, 54 закрыто, 1 нет маршрута** |

Из 162 позиций: V 53 (стих/перевод), P 55 (комментарий), V+P 50 (стих и комментарий), G 3 (тематическая глава прозы), A 1 (архивная стенограмма). Все 162 представляют **тематические** связи с тезисами заметок, ни одна не является автоматически подставляемой дословной цитатой. Для V+P в таблице одна позиция, а не две. Если доказательство именно комментарий — адрес с `#purport` (в коде BookDetailPage.tsx:2535–2539,2664–2665); если стих — прямой адрес без якоря. При V+P редактор выбирает якорь по формулировке цитаты, не смешивает текст перевода и комментария. Для G — только глава, не стих или фиктивный якорь. 

## Реестр версий и границы маршрутов

| work | RU rev | EN rev | Доступная часть |
|---|---|---|---|
| bg | ab1e020f82 | cd5c1a9973 | 18 глав, 700 номеров |
| cc | нет | a6ff9d0b65 | EN: 42 главы/2 части, Ади и Мадхья; Антья soon=1 |
| sb | нет | нет | ни одна песнь не открыта |
| noi | f0b868cd46 | ee83f23d64 | одна нумерованная глава из 11 стихов |
| nod | a78dff73c1 | 931d49cb8e | 51 глава, проза |
| kb | нет | 3038fbf2f0 | 90 глав, проза EN |
| tlk | нет | d2efd40c4e | 18 глав, проза EN |
| transcripts | нет | нет | в полках отсутствует |

Точная main: `apps/web/src/library/ready.json`, `catalog.json`, `server.ts` (libBase, placeAt, libraryAt), `citation.ts` (resolveCitation, libraryReader, covers), `bookPath.ts`, `seo.ts` (фактический toc/l/v). EN путь без `/en`, RU с `/ru`. `libraryAt` для RU ЧЧ, KB, TLK перенаправляет на EN **обложку**, для SB — на полку; это не разрешение на прямой стих. Для EN Антья 20.12 и 20.39 `libraryAt` даже возвращает open=true, но `resolveCitation` правильно закрывает их по parts/soon. Не использовать успешный HTTP/route-хит как проверку конкретного стиха. 

**Алиасы запрещено выдавать за оригинал:** `resolveCitation` отображает `brs` → `nod`, а компилятор использует внутренний work=brs для английского пересказа «Нектар преданности». Наше единственное место nod, глава 16, является именно трудом Шрилы Прабхупады; не направлять BRS 1.2.239, 1.2.294, 1.3.25–26 или иное место оригинальной санскритской «Бхакти-расамрита-синдху» на nod. Если стих Рупы Госвами воспроизведён в ЧЧ или в комментарии к NOI, контекст и строка источника именно ЧЧ/NOI, а не адрес неоткрытой отдельной книги. Аналогично SB 10.32.22 и CC Adi 4.180 — повтор текста в другом произведении, не автоматическая замена. Вспомогательные Malati LST048, Prema-vilāsa, Affectionate Guidance, Kirtan Guide, письма и биографии не включены в 162 и не получили фиктивных библиотечных маршрутов.

## Уникальные места и кандидаты адресов

К = реестр допускает чтение, **нужно проверить** реальный файл открытой версии; З = закрыто, ссылки на сайте не строить; — = нет подходящего маршрута. Адреса в backticks — примеры локально построенных маршрутов (не ссылки посетителю). Показаны только кандидаты для EN и RU; без проверенного файла не разрешено публиковать. Для сравнения число различных кандидатов без якорей: RU 22, EN 52 (19.151–152 и 19.152 ведут к одному месту). Комментарий — суффикс #purport при существующем блоке, текст группы — только реально существующий `v.ref`. 

| Место | Позиций | Типы | RU | EN | Кандидат пути без якоря |
|---|---:|---|---|---|---|
| bg 2.40 | 2 | V+P | К | К | `/ru/prabhupada-books/bhagavad-gita/2/40` / `/prabhupada-books/bhagavad-gita/2/40` |
| bg 3.42 | 1 | P | К | К | `/ru/prabhupada-books/bhagavad-gita/3/42` / `/prabhupada-books/bhagavad-gita/3/42` |
| bg 4.11 | 8 | P | К | К | `/ru/prabhupada-books/bhagavad-gita/4/11` / `/prabhupada-books/bhagavad-gita/4/11` |
| bg 6.26 | 1 | P | К | К | `/ru/prabhupada-books/bhagavad-gita/6/26` / `/prabhupada-books/bhagavad-gita/6/26` |
| bg 8.5 | 2 | V+P, P | К | К | `/ru/prabhupada-books/bhagavad-gita/8/5` / `/prabhupada-books/bhagavad-gita/8/5` |
| bg 8.6 | 1 | P | К | К | `/ru/prabhupada-books/bhagavad-gita/8/6` / `/prabhupada-books/bhagavad-gita/8/6` |
| bg 9.26 | 5 | V+P, P | К | К | `/ru/prabhupada-books/bhagavad-gita/9/26` / `/prabhupada-books/bhagavad-gita/9/26` |
| bg 9.29 | 1 | V+P | К | К | `/ru/prabhupada-books/bhagavad-gita/9/29` / `/prabhupada-books/bhagavad-gita/9/29` |
| bg 9.34 | 4 | V+P, P | К | К | `/ru/prabhupada-books/bhagavad-gita/9/34` / `/prabhupada-books/bhagavad-gita/9/34` |
| bg 10.10 | 3 | V+P | К | К | `/ru/prabhupada-books/bhagavad-gita/10/10` / `/prabhupada-books/bhagavad-gita/10/10` |
| bg 13.22 | 1 | V+P | К | К | `/ru/prabhupada-books/bhagavad-gita/13/22` / `/prabhupada-books/bhagavad-gita/13/22` |
| bg 15.1 | 2 | P | К | К | `/ru/prabhupada-books/bhagavad-gita/15/1` / `/prabhupada-books/bhagavad-gita/15/1` |
| bg 15.6 | 1 | V+P | К | К | `/ru/prabhupada-books/bhagavad-gita/15/6` / `/prabhupada-books/bhagavad-gita/15/6` |
| bg 15.7 | 5 | V+P | К | К | `/ru/prabhupada-books/bhagavad-gita/15/7` / `/prabhupada-books/bhagavad-gita/15/7` |
| bg 15.15 | 1 | V+P | К | К | `/ru/prabhupada-books/bhagavad-gita/15/15` / `/prabhupada-books/bhagavad-gita/15/15` |
| bg 18.61 | 3 | V, V+P | К | К | `/ru/prabhupada-books/bhagavad-gita/18/61` / `/prabhupada-books/bhagavad-gita/18/61` |
| bg 18.63 | 1 | V+P | К | К | `/ru/prabhupada-books/bhagavad-gita/18/63` / `/prabhupada-books/bhagavad-gita/18/63` |
| bg 18.68 | 1 | P | К | К | `/ru/prabhupada-books/bhagavad-gita/18/68` / `/prabhupada-books/bhagavad-gita/18/68` |
| cc adi.1.35 | 2 | P | З | К | `/prabhupada-books/caitanya-caritamrta/adi/1/35` |
| cc adi.4.55 | 2 | V | З | К | `/prabhupada-books/caitanya-caritamrta/adi/4/55` |
| cc adi.4.69 | 1 | P | З | К | `/prabhupada-books/caitanya-caritamrta/adi/4/69` |
| cc adi.4.165 | 4 | P, V, V+P | З | К | `/prabhupada-books/caitanya-caritamrta/adi/4/165` |
| cc adi.4.230 | 1 | V | З | К | `/prabhupada-books/caitanya-caritamrta/adi/4/230` |
| cc adi.5.224 | 1 | V+P | З | К | `/prabhupada-books/caitanya-caritamrta/adi/5/224` |
| cc adi.9.41 | 1 | V+P | З | К | `/prabhupada-books/caitanya-caritamrta/adi/9/41` |
| cc adi.9.48 | 1 | P | З | К | `/prabhupada-books/caitanya-caritamrta/adi/9/48` |
| cc antya.20.12 | 1 | V | З | З | — |
| cc antya.20.39 | 5 | V | З | З | — |
| cc madhya.7.128 | 2 | V, P | З | К | `/prabhupada-books/caitanya-caritamrta/madhya/7/128` |
| cc madhya.8.70 | 2 | V+P, V | З | К | `/prabhupada-books/caitanya-caritamrta/madhya/8/70` |
| cc madhya.8.98 | 3 | V | З | К | `/prabhupada-books/caitanya-caritamrta/madhya/8/98` |
| cc madhya.11.31 | 1 | P | З | К | `/prabhupada-books/caitanya-caritamrta/madhya/11/31` |
| cc madhya.17.133 | 3 | P, V | З | К | `/prabhupada-books/caitanya-caritamrta/madhya/17/133` |
| cc madhya.19.151 | 3 | V+P | З | К | `/prabhupada-books/caitanya-caritamrta/madhya/19/151` |
| cc madhya.19.151-152 | 1 | P | З | К | `/prabhupada-books/caitanya-caritamrta/madhya/19/152` |
| cc madhya.19.152 | 3 | V+P, P | З | К | `/prabhupada-books/caitanya-caritamrta/madhya/19/152` |
| cc madhya.19.167 | 1 | P | З | К | `/prabhupada-books/caitanya-caritamrta/madhya/19/167` |
| cc madhya.20.108-109 | 1 | P | З | К | `/prabhupada-books/caitanya-caritamrta/madhya/20/108-109` |
| cc madhya.20.397 | 1 | V+P | З | К | `/prabhupada-books/caitanya-caritamrta/madhya/20/397` |
| cc madhya.22.54 | 1 | V | З | К | `/prabhupada-books/caitanya-caritamrta/madhya/22/54` |
| cc madhya.22.83 | 1 | V | З | К | `/prabhupada-books/caitanya-caritamrta/madhya/22/83` |
| cc madhya.22.105 | 1 | V+P | З | К | `/prabhupada-books/caitanya-caritamrta/madhya/22/105` |
| cc madhya.22.107 | 3 | V | З | К | `/prabhupada-books/caitanya-caritamrta/madhya/22/107` |
| cc madhya.22.153 | 5 | P | З | К | `/prabhupada-books/caitanya-caritamrta/madhya/22/153` |
| cc madhya.22.160 | 1 | V | З | К | `/prabhupada-books/caitanya-caritamrta/madhya/22/160` |
| cc madhya.23.7 | 1 | V | З | К | `/prabhupada-books/caitanya-caritamrta/madhya/23/7` |
| cc madhya.23.14-15 | 2 | V | З | К | `/prabhupada-books/caitanya-caritamrta/madhya/23/14-15` |
| cc madhya.23.18-19 | 2 | V | З | К | `/prabhupada-books/caitanya-caritamrta/madhya/23/18-19` |
| cc madhya.25.277 | 2 | V | З | К | `/prabhupada-books/caitanya-caritamrta/madhya/25/277` |
| kb 21 | 1 | G | З | К | `/prabhupada-books/krsna-book/21` |
| nod 16 | 1 | G | К | К | `/ru/prabhupada-books/nectar-of-devotion/16` / `/prabhupada-books/nectar-of-devotion/16` |
| noi 4 | 3 | V+P, P | К | К | `/ru/prabhupada-books/nectar-of-instruction/1/4` / `/prabhupada-books/nectar-of-instruction/1/4` |
| noi 8 | 4 | V+P, V, P | К | К | `/ru/prabhupada-books/nectar-of-instruction/1/8` / `/prabhupada-books/nectar-of-instruction/1/8` |
| noi 9 | 1 | V+P | К | К | `/ru/prabhupada-books/nectar-of-instruction/1/9` / `/prabhupada-books/nectar-of-instruction/1/9` |
| sb 1.2.6 | 1 | V+P | З | З | — |
| sb 1.2.8 | 2 | V+P | З | З | — |
| sb 1.2.17 | 5 | V+P, P | З | З | — |
| sb 1.8.26 | 1 | V+P | З | З | — |
| sb 3.25.25 | 3 | V+P, P | З | З | — |
| sb 3.25.36 | 1 | V | З | З | — |
| sb 4.28.47 | 1 | P | З | З | — |
| sb 7.5.23-24 | 1 | P | З | З | — |
| sb 9.4.63 | 2 | V+P, P | З | З | — |
| sb 10.13.12 | 1 | V | З | З | — |
| sb 10.14.3 | 5 | V+P, P | З | З | — |
| sb 10.14.8 | 1 | P | З | З | — |
| sb 10.21.15 | 2 | V | З | З | — |
| sb 10.32.20 | 2 | V | З | З | — |
| sb 10.32.22 | 2 | V, P | З | З | — |
| sb 10.39.13-18 | 1 | V | З | З | — |
| sb 10.46.5 | 2 | V, P | З | З | — |
| sb 10.47.34 | 1 | V | З | З | — |
| sb 10.47.61 | 3 | V, V+P | З | З | — |
| sb 11.2.12 | 1 | V | З | З | — |
| sb 11.2.37 | 1 | V | З | З | — |
| sb 11.2.42 | 2 | V | З | З | — |
| sb 11.2.45 | 1 | V | З | З | — |
| sb 11.14.20 | 2 | V | З | З | — |
| sb 11.17.27 | 1 | P | З | З | — |
| sb 11.19.20-24 | 1 | V | З | З | — |
| sb 11.27.18 | 1 | P | З | З | — |
| sb 11.27.20 | 1 | V | З | З | — |
| tlk 13 | 1 | G | З | К | `/prabhupada-books/teachings-of-lord-kapila/13` |
| transcripts 700622in-los-angeles | 1 | A | — | — | — |

Примечания:
- SB 10.13.12 в первой описи ссылался на оглавление главы — не использовать главу как прямой стих. SB 10.39.13–18 охватывает 13–16 и 17–18; это **область** рассмотрения, не доказательство существования `v/10.39.13-18.json`. После открытия книги проверить группы в её главе, дать точную ссылку на конкретный стих или отдельные ссылки, не выдумывать объединённую запись.
- CC Madhya 19.151–152 — тематическая связка, комментарий действительно в 19.152; здесь цель 19.152#purport и при необходимости отдельная 19.151. При конечной реализации нельзя рассчитывать на fallback `resolveCitation` к 19.151 при запросе 19.151-152: он может дать другой комментарий.
- NOI — внешний ref 4/8/9, внутри одна глава 1. По компилятору и имеющемуся sample `tools/library/look.mjs` путь `/1/4` и т. д.; обязательно проверить фактический ключ v (1.4 либо 4) и номер в l перед добавлением.
- CC 20.108-109, 23.14-15, 23.18-19 и другие группы: `libraryReader` сначала берёт точный v/ref, затем для одиночного номера ищет покрывающую группу в l. `resolveCitation` для диапазона может отступить к первому стиху. Для цитаты всей группы это **не доказательство** полного диапазона; проверить v.ref и точные границы отрывка, если требуется весь диапазон, а fallback возвращает только часть, не открывать.

## Карта всех 54 заметок (162 позиции)

Типы V/P/V+P/G/A как выше. В каждой строке следуют три источника из ведомости, без присвоения им новых текстов. Статус К/З относится к уникальному ключу в таблице. 

| slug | 1 | 2 | 3 |
|---|---|---|---|
| 1-10000-ya-chast | bg 15.7 · V+P | bg 18.61 · V+P | cc madhya.8.70 · V+P |
| attribute-of-bhava | cc madhya.23.14-15 · V | cc madhya.23.18-19 · V | sb 10.32.20 · V |
| bez-interesa-k-krishne-nevozmozhno-ochistitsya | sb 1.2.17 · V+P | sb 1.2.8 · V+P | cc madhya.19.167 · P |
| bhava-i-svarupa | cc madhya.22.153 · P | sb 3.25.25 · V+P | bg 10.10 · V+P |
| bhavu-mozhno-razvit-cherez | bg 9.26 · V+P | cc madhya.19.152 · V+P | sb 11.2.42 · V |
| blagosloveniya-dautsya-iz-lubvi | cc madhya.19.152 · P | noi 4 · V+P | cc madhya.7.128 · V |
| buketi-cvetov-rodnomy | bg 9.26 · V+P | cc madhya.19.151 · V+P | sb 4.28.47 · P |
| cheto-darpana-marjanam | sb 1.2.17 · P | sb 10.14.3 · P | sb 11.14.20 · V |
| chistaya-archana | sb 11.27.18 · P | sb 11.27.20 · V | bg 9.26 · P |
| chto-mne-do-vsego-etogo-esli-pryamo-seychas-aindra-baba | cc antya.20.39 · V | sb 10.14.3 · V+P | bg 4.11 · P |
| darshan-premi | sb 11.2.12 · V | cc madhya.22.54 · V | cc adi.9.48 · P |
| dorogoi-papa | bg 8.5 · V+P | bg 2.40 · V+P | bg 9.26 · V+P |
| dva-okeana-premi | cc madhya.20.397 · V+P | cc madhya.25.277 · V | sb 10.14.3 · P |
| esli-krishna-vse-je-roditsya-v-vashem-serdce | cc madhya.17.133 · V | sb 1.2.17 · P | cc adi.4.165 · P |
| esli-sadhu-ne-raskrivaet-svoe-serdze | noi 4 · V+P | sb 3.25.25 · V+P | cc madhya.22.83 · V |
| jiva-prema-doya | cc adi.9.41 · V+P | cc adi.4.165 · V | bg 18.68 · P |
| kakoy-mir-tebya-zhdet | cc antya.20.39 · V | tlk 13 · G | bg 9.34 · V+P |
| krishna-otvet-pochemu | sb 10.39.13-18 · V | sb 10.46.5 · V | sb 10.47.34 · V |
| lichnost | sb 3.25.25 · P | cc adi.1.35 · P | bg 10.10 · V+P |
| mir-nishhego-sadhu | cc madhya.23.14-15 · V | sb 1.8.26 · V+P | sb 1.2.6 · V+P |
| na-chto-operetsya-esli-net-lubvi-k-krishne | bg 15.15 · V+P | cc madhya.20.108-109 · P | cc madhya.23.7 · V |
| nachni-smotret-v-storony-krishni | bg 18.61 · V | sb 11.2.37 · V | cc madhya.22.105 · V+P |
| namek-na-krishna-lilu | bg 4.11 · P | sb 10.14.3 · P | cc madhya.22.153 · P |
| narottam-narottam-narottam | cc antya.20.39 · V | sb 10.32.22 · P | cc madhya.8.70 · V |
| nezapolnyaemaya-toska | cc adi.1.35 · P | cc antya.20.39 · V | noi 4 · P |
| opisanie-zhivogo-vrindavana | sb 10.21.15 · V | sb 10.13.12 · V | bg 4.11 · P |
| otkuda-poyavlyaetsya-spontannost | sb 1.2.17 · V+P | sb 3.25.36 · V | cc madhya.22.153 · P |
| perezhivanie-toski-po-krishne | sb 10.32.20 · V | sb 10.46.5 · P | cc antya.20.39 · V |
| prabhupada-zhitel-vrindavana | transcripts 700622in-los-angeles · A | nod 16 · G | cc madhya.22.153 · P |
| predlagai-svoemy-krishne | bg 9.29 · V+P | sb 11.19.20-24 · V | cc madhya.11.31 · P |
| predloji-svoe-serdze | bg 9.26 · V+P | sb 7.5.23-24 · P | cc adi.4.69 · P |
| prema-devi | cc madhya.19.151-152 · P | cc madhya.8.98 · V | cc adi.4.55 · V |
| puls-dvoih | bg 15.7 · V+P | sb 9.4.63 · V+P | sb 10.32.22 · V |
| run-through-the-living-vrindavan | bg 15.6 · V+P | bg 15.7 · V+P | sb 1.2.17 · V+P |
| sadhu-povtoryaet-ne-svyatoe-imya | cc madhya.17.133 · V | cc adi.4.165 · P | sb 11.17.27 · P |
| shuddha-tamas-i-serdze-sputnika-krishni | bg 4.11 · P | sb 10.14.3 · P | cc madhya.19.151 · V+P |
| smotri-na-lyubuyu-chast-vraja-kak-na-chast-altarya-krishni | noi 9 · V+P | sb 11.2.45 · V | cc madhya.8.98 · V |
| v-storone-prekrasnih-zhiteley-vradja | bg 15.7 · V+P | bg 15.1 · P | noi 8 · V+P |
| vechnie-otnoshenia | bg 15.7 · V+P | sb 11.2.42 · V | cc madhya.22.107 · V |
| vi-suschestvuete | bg 4.11 · P | sb 10.21.15 · V | kb 21 · G |
| vijti-iz-bhadjana-ne-vojdya-v-nego | sb 1.2.8 · V+P | cc madhya.7.128 · P | cc madhya.19.152 · P |
| vitri-slezami | cc antya.20.12 · V | cc adi.4.165 · V+P | bg 2.40 · V+P |
| voshischenie-formoi-krishni | bg 18.61 · V+P | bg 9.34 · P | cc adi.5.224 · V+P |
| vozvraschay-svoe-serdce | bg 6.26 · P | bg 8.6 · P | noi 8 · V |
| vpusti-krishnu-v-serdce | bg 15.1 · P | bg 3.42 · P | cc madhya.22.153 · P |
| vrajavasi-abhiman | cc madhya.22.160 · V | sb 10.47.61 · V | cc madhya.23.18-19 · V |
| vremenniy-krishna | bg 4.11 · P | bg 9.34 · V+P | cc madhya.22.107 · V |
| vremya-poter-i-vremya-lubvi | bg 13.22 · V+P | sb 10.14.8 · P | bg 4.11 · P |
| vstrecha-s-krishnoj-na-svobode | bg 18.63 · V+P | bg 10.10 · V+P | cc madhya.19.151 · V+P |
| vstrecha-s-shrimati-radharani | noi 8 · P | sb 10.47.61 · V+P | cc madhya.8.98 · V |
| vsya-tyazholaya-zhizn-dlya-odnogo-mgnoveniya | bg 4.11 · P | sb 9.4.63 · P | sb 11.14.20 · V |
| ya-skuchau-po-tem-kto-plachet-ot-toski | cc adi.4.55 · V | cc adi.4.230 · V | cc madhya.25.277 · V |
| zhivaya-bhava-v-dhame | noi 8 · P | sb 10.47.61 · V | bg 8.5 · P |
| zhivoi-altar-v-serdce | cc madhya.17.133 · P | bg 9.34 · P | cc madhya.22.107 · V |

## Приёмка следующего этапа

1. В локально доступном законном комплекте опубликованных версий (не обычные страницы издания повторным сбором) проверить конкретные toc/l/v только для перечисленных кандидатов: идентичность work/ref, версия ready, соответствие языка, непустая требуемая часть, точные границы группы. Отдельно проверять комментарий и перевод, не выдавать V+P за совпадение одного поля. Адрес получать из фактической строки через versePath/chapterTail. Для R2 в процедуре приемки Claude достаточно метаданных существования/ключа и локального контрольного результата без выгрузки/публикации текста в Git.
2. Для 109 RU и 54 EN закрытых позиций не делать href, даже если роутер открывает обложку. После открытия конкретной части и нового rev пересчитать реестр. Аудиотеку/архивную стенограмму связать только при появлении её собственной проверенной записи; не подменять лекцию книгой.
3. Редактор отдельно принимает 2–3 формулировки на заметку; смысл и границы в предыдущих ведомостях сохраняются. Пока не проверены слова и версия, 0/162 подтверждений допущены как готовые прямые цитаты; ссылки из этой описи не переносятся автоматически.
4. На дату проверки №26 последний отчёт о №107 — [8288730572](https://github.com/billionsx/iskcon/issues/26#issuecomment-8288730572): ждём фактическую выгрузку обычных страниц. №107 draft, исходные страницы не собирались повторно, готовность Ади не подтверждена.

Изменение сайта: 0. Тексты, исходные заметки, база, медиа, разрешения и ready не меняются.

# Тяжёлые рабочие медиа: инвентаризация перед переносом

П6, поток И. Сверка 2 января 2027, IST. Это опись для решения Claude, не план автоматического удаления. Никакие файлы не были перенесены, удалены, загружены, скачаны или изменены. Содержимое бинарей не читалось. Не изменены проверки, настройки, приложение, манифест и хранилище.

## Границы проверки

Локальная восстановленная копия дерева `e92995787a38c776276c0877e5343239a0699ddd`; сравнение с `469395c9ca998b02c47d070383263e5508455eb6` (main) на момент сдачи не показывает изменения перечисленных бинарных путей, манифеста или его TSV-индексов. Размеры взяты из метаданных отслеживаемых рабочих файлов; тот же набор расширений и порог >512 КиБ, что в tools/laws-lint.py. Четыре файла отсутствуют в sparse checkout; размер по локальному объекту не получен при выключенной ленивой загрузке, а запрос только метаданных дерева GitHub был ограничен rate limit. Они не входят в итог и не признаны маленькими.

**Подтверждённый минимум: 37 файлов, 79 804 931 байт (~76,1 МиБ).**

| Группа | Файлов | Байт |
|---|---:|---:|
| src/dhama/reels, MP4 | 24 | 69 483 556 |
| public/gauranga-book, PDF четырёх языков | 4 | 4 916 638 |
| public/media/personalities/krishna, JPG | 7 | 3 922 739 |
| src/dhama/worlds, WEBP | 2 | 1 481 998 |

Указание в прежней очереди про 26 роликов и три PDF не соответствует этому наблюдению.

## Действующее раздаваемое медиа

Историческая проверка 1 января 2027 около 18:31 UTC: 37/37 адресов на mahabhava.com ответили на HEAD кодом 200 и правильным MIME с ETag; twin-d после одного таймаута проверен повторно. У MP4/WEBP наблюдался immutable max-age=31536000, у JPG — max-age=86400/stale-while-revalidate=604800, у PDF — no-cache. Content-Length не был возвращён ни в одном из этих ответов. После восстановления среды сырые заголовки и индивидуальные значения ETag не сохранились; повторный внешний HEAD не запускался. Адреса ниже заново сопоставлены по именам и метаданным восстановленной сборки; это не проверка декодируемости, длины, содержимого или отдельной копии в R2.

| Путь в git | Байт | Собственный адрес текущей раздачи |
|---|---:|---|
| `apps/web/public/gauranga-book/GAURANGA.pdf` | 791588 | https://mahabhava.com/gauranga-book/GAURANGA.pdf |
| `apps/web/public/gauranga-book/bn/GAURANGA.pdf` | 1620187 | https://mahabhava.com/gauranga-book/bn/GAURANGA.pdf |
| `apps/web/public/gauranga-book/en/GAURANGA.pdf` | 755199 | https://mahabhava.com/gauranga-book/en/GAURANGA.pdf |
| `apps/web/public/gauranga-book/hi/GAURANGA.pdf` | 1749664 | https://mahabhava.com/gauranga-book/hi/GAURANGA.pdf |
| `apps/web/public/media/personalities/krishna/krishna-0011.jpg` | 527094 | https://mahabhava.com/media/personalities/krishna/krishna-0011.jpg |
| `apps/web/public/media/personalities/krishna/krishna-0012.jpg` | 524680 | https://mahabhava.com/media/personalities/krishna/krishna-0012.jpg |
| `apps/web/public/media/personalities/krishna/krishna-0020.jpg` | 593751 | https://mahabhava.com/media/personalities/krishna/krishna-0020.jpg |
| `apps/web/public/media/personalities/krishna/krishna-0027.jpg` | 606033 | https://mahabhava.com/media/personalities/krishna/krishna-0027.jpg |
| `apps/web/public/media/personalities/krishna/krishna-0028.jpg` | 555275 | https://mahabhava.com/media/personalities/krishna/krishna-0028.jpg |
| `apps/web/public/media/personalities/krishna/krishna-0029.jpg` | 570401 | https://mahabhava.com/media/personalities/krishna/krishna-0029.jpg |
| `apps/web/public/media/personalities/krishna/krishna-003.jpg` | 545505 | https://mahabhava.com/media/personalities/krishna/krishna-003.jpg |
| `apps/web/src/dhama/reels/calm-d.mp4` | 3504381 | https://mahabhava.com/assets/calm-d-BpBAoz-L.mp4 |
| `apps/web/src/dhama/reels/calm-m.mp4` | 3720918 | https://mahabhava.com/assets/calm-m-CQC34D9I.mp4 |
| `apps/web/src/dhama/reels/creeper.mp4` | 4564981 | https://mahabhava.com/assets/creeper-B_dG9sHM.mp4 |
| `apps/web/src/dhama/reels/gauranga-d.mp4` | 1555925 | https://mahabhava.com/assets/gauranga-d-DNyKK9MP.mp4 |
| `apps/web/src/dhama/reels/gauranga-m.mp4` | 2333327 | https://mahabhava.com/assets/gauranga-m-CDF_IRTr.mp4 |
| `apps/web/src/dhama/reels/holy-d.mp4` | 2833637 | https://mahabhava.com/assets/holy-d-hExGy_pA.mp4 |
| `apps/web/src/dhama/reels/holy-m.mp4` | 3746292 | https://mahabhava.com/assets/holy-m-LhxCQxew.mp4 |
| `apps/web/src/dhama/reels/planet-d.mp4` | 2650453 | https://mahabhava.com/assets/planet-d-BaKQUs6D.mp4 |
| `apps/web/src/dhama/reels/planet-m.mp4` | 2769013 | https://mahabhava.com/assets/planet-m-B0E4kbCW.mp4 |
| `apps/web/src/dhama/reels/planetloop-d.mp4` | 1467464 | https://mahabhava.com/assets/planetloop-d-C5abUqY8.mp4 |
| `apps/web/src/dhama/reels/planetloop-m.mp4` | 1450058 | https://mahabhava.com/assets/planetloop-m-B6gcKmU6.mp4 |
| `apps/web/src/dhama/reels/tree-d.mp4` | 4435386 | https://mahabhava.com/assets/tree-d-B59Yn_nx.mp4 |
| `apps/web/src/dhama/reels/tree-m.mp4` | 2902343 | https://mahabhava.com/assets/tree-m-Dqcwpxnm.mp4 |
| `apps/web/src/dhama/reels/tsu-d.mp4` | 3803087 | https://mahabhava.com/assets/tsu-d-CdsXztYO.mp4 |
| `apps/web/src/dhama/reels/tsu-m.mp4` | 3763772 | https://mahabhava.com/assets/tsu-m-D03aek3g.mp4 |
| `apps/web/src/dhama/reels/tsuloop-d.mp4` | 3467498 | https://mahabhava.com/assets/tsuloop-d-DScQmRSK.mp4 |
| `apps/web/src/dhama/reels/tsuloop-m.mp4` | 3136974 | https://mahabhava.com/assets/tsuloop-m-ChJSXQQw.mp4 |
| `apps/web/src/dhama/reels/twin-d.mp4` | 3457097 | https://mahabhava.com/assets/twin-d-BQq2PkBL.mp4 |
| `apps/web/src/dhama/reels/twin-m.mp4` | 2888900 | https://mahabhava.com/assets/twin-m-BWsxS7HF.mp4 |
| `apps/web/src/dhama/reels/vraja-d.mp4` | 1707911 | https://mahabhava.com/assets/vraja-d-D7pgmWYf.mp4 |
| `apps/web/src/dhama/reels/wave-d.mp4` | 1976100 | https://mahabhava.com/assets/wave-d-C13eFh5a.mp4 |
| `apps/web/src/dhama/reels/wave-m.mp4` | 2059327 | https://mahabhava.com/assets/wave-m-DdokMGjC.mp4 |
| `apps/web/src/dhama/reels/waveloop-d.mp4` | 2590603 | https://mahabhava.com/assets/waveloop-d-tOjJVqu8.mp4 |
| `apps/web/src/dhama/reels/waveloop-m.mp4` | 2698109 | https://mahabhava.com/assets/waveloop-m-COKiry8-.mp4 |
| `apps/web/src/dhama/worlds/dawn-d.webp` | 603100 | https://mahabhava.com/assets/dawn-d-qak7tOji.webp |
| `apps/web/src/dhama/worlds/map-india.webp` | 878898 | https://mahabhava.com/assets/map-india-xpiq3QPm.webp |

Четыре отслеживаемых пути с размером, недоступным без дополнительных запросов:
- `.eyes/iskcon/2026-08.pdf` — Git blob `df2dd3737e32ee6a9796499917e458b99271de56`, размер не утверждается.
- `data/acharya/covers/bstharmonist.jpg` — Git blob `592f9ca046a0c690cb55d88aaccd49d46e43f129`, размер не утверждается.
- `data/acharya/covers/bvbhagavat.jpg` — Git blob `e6b5020b38e832daffb236e7bab53f73058557e9`, размер не утверждается.
- `data/acharya/covers/bvlife.jpg` — Git blob `f8d960238df4f487adfa03b1def6944657b19a5c`, размер не утверждается.

## Потребители

- MP4: `apps/web/src/dhama/plates.ts` импортирует holy, gauranga, vraja, tree, creeper; `apps/web/src/dhama/ocean.tsx` импортирует calm, wave, waveloop, tsu, tsuloop, planet, planetloop, twin. Это статические Vite-импорты с хэшированными адресами /assets. Они входят в существующую презентацию и могут иметь зависимость от preload/poster/типа экрана; замена адреса должна сохранять эти свойства, а не переносить момент начала загрузки.
- WEBP: `apps/web/src/dhama/plates.ts` (dawn-d), `apps/web/src/dhama/chart.ts` (map-india).
- JPG: `apps/web/src/personaGallery.ts` — галерея Кришны по /media/personalities/krishna/. `apps/web/worker.ts` сперва ищет /media/<key> в своём R2, при 404 использует env.ASSETS (если ответ не HTML); наблюдавшийся кэш 86400/SWR согласуется с fallback сборки. Нельзя из HEAD сделать вывод о наличии копии в R2.
- PDF: `apps/web/src/dhama/book/build.ts`, media(l) = /gauranga-book (RU) либо /gauranga-book/{l} (EN/HI/BN); ссылки на скачивание GAURANGA.pdf и расчёт размера. Регулярное выражение /media в действующем worker не принимает .pdf. Следовательно, перенос требует отдельного согласованного адреса/резолвера, нельзя механически подставить /media/.

## Что покрывает существующий манифест

`docs/assets/manifest.jsonl`: 6 групп tilda, sources, ios26-refs, ios26-refs-2, ios26-refs-3, ios26-refs-4; 2658 файлов в TSV-индексах. Для 37 объектов сравнены точный путь и имя+размер: 0 совпадений по каждому критерию. Манифест содержит контрольные SHA256, размеры и адреса архивов .tar.gz на внешних зеркалах archive.org/GitHub Releases, а не ключи индивидуального runtime-хранилища. Эти сведения не доказывают резервирование 37 объектов в R2. Существующие URL приложения тоже не заменяют подтверждение резервного объекта.

## Условия проверки целостности до изменения маршрутов и до удаления чего-либо (только после согласования)

1. Для каждого исходного файла зафиксировать точный путь, байты, SHA-256, тип, право на размещение, владельца и неизменяемый ключ в собственном хранилище проекта. Исходники остаются на месте до всех подтверждений.
2. Проверить, что нужный ключ действительно существует именно в авторизованном R2 данного проекта (HEAD объектного API и размер, не URL публичного fallback). Сверить SHA-256 по авторизованной копии; ETag не считать эквивалентом SHA-256. При необходимости Claude решает, как получить контрольную копию, не нарушая прав.
3. Отдельно доказать, что публичный адрес идёт в это хранилище, а не в старую Vite-раздачу; проверить HTTP MIME, размер, ETag, Cache-Control, Range для видео, и PDF-скачивание/имя файла. Исключить внешнюю обязательную runtime зависимость.
4. Мерка до/после на одной и той же конфигурации: iPhone/iPad/Mac, первая доставка, повторный заход, скролл, preload/poster, воспроизведение, перемотка/Range, отсутствие сетевых ошибок и скачивания стороннего содержимого. Для видео — предусмотренная проектом dhama-perf. Для PDF — четыре языка и фактическая полнота файла. Для галереи — открытие всех перенесённых снимков и возврат.
5. Только после доказанной целостности обеих копий и приёмки Claude рассматривать исключение из будущих сборок. Сохранить возможность отката на исходные адреса. Переписывание истории Git, изменение лимитов/гейтов и удаление старой копии — отдельные решения владельца/Claude; в этой работе их нет.

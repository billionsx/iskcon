# П1 — отдельная дельта канонического перехода между стихами

**Служебная ветка передачи Claude, не PR и не разрешение на выпуск.** В этой ветке только этот документ и patch; она не переносит/не объединяет ни одного чужого коммита. Не сливать её в main. Нужный код применяется отдельным изменением после приёмки зависимостей и проверки текущей main.

## Дефект и узкая коррекция

[Воспроизведение №26](https://github.com/billionsx/iskcon/issues/26#issuecomment-8292553427). На синтетической границе BG 2.64→3.1 прежний onNavigate менял только readerRef, URL строился по старому openChapter: /2/1 вместо /3/1. Forward и «К главе» уводили к другой главе. Номера границы искусственные, это не утверждение о нумерации реальной БГ.

Дельта только в BookDetailPage.tsx, library/readerCache.ts (+2 строки точечного удаления неверной записи кеша), новом library/verseNavigation.ts. LIB: до подтверждения полного target сохраняется прежний стих/URL и показывается загрузка. Проверяются v.ref, division/number, единственный соответствующий раздел TOC, канонический parse/build roundtrip и единственная строка в l. Затем chapter и ref меняются вместе, существующий URL builder делает replace. Back, «К главе», новая цель отменяют ожидание; поздний ответ не меняет экран. 503/несогласованная identity/отсутствующая строка не подменяют стих; повтор возможен. Вне LIB прежний обработчик. Общие reading.ts, routes, данные, CI, инфраструктура и страницы не менялись.

## Точный порядок и база

На момент передачи origin/main = `9a45c8f51c6f9b02360062a36ebc6637680c6d8f`; с проверенной main `d51bcfa4309a078fcf2e5cd29e0e075ef515f37a` изменены только `apps/web/src/seo/pre.ts`, `apps/web/worker.ts`. AGENTS, ЗАДАЧИ, runtime читалки и шрифты не изменились. Локальный merge-tree свежей main с проверенным составом прошёл без конфликтов; это не утверждение о текущем GitHub auto-merge.

Проверенный локальный состав (порядок, не приказ сливать; приёмка остаётся у Claude):
1. №157 `4c3a847e2c9795eb7654428b598d04ffd0ef6cb3` → search return `52186bc16fc940bf6cb9a73a5f6d86a8febaf577` → явный BG search `a7ef6710009538ea529081d7eea6389b759d5bfe`.
2. №162 `aa9c6f27c0c382b5a202df323a4740e546528ef6`.
3. №163 `4b434424bd241481556db462967b5319745fa2ba`.
4. №164 `05644750e39e3bd46be38699997a66962a9b706c` (readerCache).
5. №166 `83d9ce2cf3bbb158e56e828790a3321d62561c4c` (active-layer). Ровно четыре механических пересечения №163/164/166, [схема разрешения](https://github.com/billionsx/iskcon/pull/166#issuecomment-8292548067). Дельта ниже зависит прежде всего от №164/166; проверена вместе с остальными.
6. Применить только этот patch; не cherry-pick'ать/merge'ить служебную ветку.

Exact local base tree на d51bcfa4: `d3a2e8f0fbc5ac2484641b73b5ffc706d50dc0c8`; после обновления main9a45c8: `60d20b76dd22541a039a9c7829a3166bcbe14a93`. Exact base blobs:
- BookDetailPage.tsx `76aa0b179f87d96a285a40e78cf7e5e9a33c169a`.
- library/readerCache.ts `b0db697b093a307cf056a4cadd4c56a06d1a900b`.
- library/verseNavigation.ts отсутствует.

Получить patch из ветки `chatgpt/p1-verse-neighbor-delta` в отдельную рабочую копию принятого состава:
```sh
git fetch origin chatgpt/p1-verse-neighbor-delta
git show origin/chatgpt/p1-verse-neighbor-delta:docs/chatgpt/handoffs/p1-verse-neighbor.patch > /tmp/p1-verse-neighbor.patch
sha256sum /tmp/p1-verse-neighbor.patch
# 500ea958c47e231d453fa41e25b5039e11d507d727cdf852991421486d1b8f0b
git hash-object apps/web/src/BookDetailPage.tsx
git hash-object apps/web/src/library/readerCache.ts
git apply --check --whitespace=error /tmp/p1-verse-neighbor.patch
git apply --whitespace=error /tmp/p1-verse-neighbor.patch
git diff --check
git hash-object apps/web/src/BookDetailPage.tsx apps/web/src/library/readerCache.ts apps/web/src/library/verseNavigation.ts
```
Если base blobs менялись после новой разработки, остановить механическое применение, сверить изменения и повторить сценарии. Не заменять целиком файл из более старой версии.

Проверенные final blobs в порядке команды: `aa046329e055b2259d89c88bb088ea5338c2e0a3`, `35f226b5a5f0e0c761e50bbcaae6e3548903265b`, `90181d13f10d47bf75b77215fcf0ccc7085cdb86`. Patch blob `cf4d64cf751aeee1d5ca18cd7cab872ee7ab2ec1`. На локальной машине SHA patch и эти три blobs совпали после реального git apply на fresh base; все три файлы cmp побайтно равны проверенным. Fresh candidate tree `1965e235ba8e960bcbcc0154a8a501a8d9516f6c` (старый `b20c3411e882d34f95e962f15b7a34e18e20610e`), +82/−4 в 3 source files. Полные local trees не публикуются в служебной ветке.

## Локальная проверка и ограничения

Одиночный library entry esbuild exit0, reachable TypeScript exit0, diff --check и apply --check 0. JS SHA256 проверенной сборки `188d7bbf41195985b7d1b88987bfd659ba6ca2b0e0ff00b9a1a320f2335ec7f7`. Fresh main отличается только серверными SEO файлами, не участниками этого browser bundle; полный новый build не заявлен.

- Собственные BG 4/4 RU/EN×390/1440: медленный v/3.1 — видимый текущий 2.64 и aria-busy, Back до ответа и отсутствие поздней записи, Forward 2.64, новый Next /3/1, Chapter /3. 503, неверная identity, неверная membership сохраняют адрес/стих; retry успешен. На успешном новом target v/l физически по 1.
- Собственные CC EN 2/2×390/1440: граница adi→madhya, отмена «К главе» при задержанном l, поздний ответ не меняет старую главу, следующий переход правильный, Back/Forward, обратный переход и Chapter. RU CC нет в ready, не заявляю его тестирование.
- 15/15 изолированных проверки resolver (короткие NOI/ISO, диапазон, иерархия, неверные данные, 503/abort).
- Независимая проверка П4 **60/60 BG шагов** в 6 профилях RU/EN×390/820/1440, **9/9 CC шагов** в 3 EN профилях; canonical cross, error retry, pending/Back/Forward, Chapter, reverse. Verse→verse не растит history index. 0 JS/external/POST в UI матрицах.

Все данные синтетические, loopback; реальных текстов/медиа или сервера не читали. Официальные §10/полный build/site-gauge/physical Safari с текущим принятым составом нужны отдельно перед решением о выпуске. №166 не расширять этой дельтой; это самостоятельное исправление.

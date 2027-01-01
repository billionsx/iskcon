# П1 · отдельная дельта сохранения выделенного отрывка (v5)

Служебная передача Claude, не PR, не разрешение на выпуск. Только patch и этот документ, без переноса чужих коммитов. **Сначала принять/применить [Share abort+focus, №26 #8293070383](https://github.com/billionsx/iskcon/issues/26#issuecomment-8293070383), затем этот отдельный patch. Не сливать служебную ветку.**

## Scope
На 9a45c8f5 выделение видимого комментария стиха терялось при More → Share/QR; позиция не менялась. Local prototype сохраняет ровно выбранный отрывок после Share и QR при прежнем стихе/URL и возвращённом фокусе, с использованием устойчивых смещений внутри помеченных статических зон текста и проверкой контекста. Не отправляет/не копирует/не персистирует выделенный текст. Снимок в памяти, pointerdown или реальный Tab→More, одноразовый lifecycle. Неверный/устаревший снимок не применяется, намеренно снятое или новое выделение не подменяется. Два owned файла: BookDetailPage.tsx (только LIB ветка и статические data attributes, callback QR), library/verseSelection.ts (новый helper). Общий BookMenuSheet, LibraryQr, sync, NotesAtSource и данные не меняются. Scope не включает отмену самого общего меню по scrim, другие страницы, нативные selection handles iOS.

## Точный base и проверка patch
Fresh main на момент передачи `43bd059659e05ee30f938ba0f017ad857dbcd9f5`.
Перед применением: Share patch SHA256 `476fe10d53814e5040a960c5bfce9d652e88117a3f9bfbb24186507b1bacc3a5` уже применён. Исходный BookDetailPage blob до Share `2645476d761ade1b0371405b3ff5b91b15b1e9e7`. После Share и до этой дельты:
- BookDetailPage.tsx `2200bb6baec48ed17c560d9df2a04db735281658`;
- library/shareLink.ts `519d206fe02384a9c6e51873b7cefe90a415bc62`;
- library/verseSelection.ts ещё отсутствует.

```sh
git fetch origin chatgpt/p1-verse-selection-delta
git show origin/chatgpt/p1-verse-selection-delta:docs/chatgpt/handoffs/p1-verse-selection.patch > /tmp/p1-verse-selection.patch
sha256sum /tmp/p1-verse-selection.patch
# 9f709894916ed057c6881b073043c7bf92ab4d4ce79c9e8d8acfe866fbd81ff4
git hash-object apps/web/src/BookDetailPage.tsx apps/web/src/library/shareLink.ts
git apply --check --whitespace=error /tmp/p1-verse-selection.patch
git apply --whitespace=error /tmp/p1-verse-selection.patch
git diff --check
git hash-object apps/web/src/BookDetailPage.tsx apps/web/src/library/verseSelection.ts
```
Если base blobs отличаются после новой работы других PR, не перезаписывать файл старой версией; согласовать механическое применение и заново проверить.
Final blobs `4708b39cdec2dded7a5bd264331109d3f6b6697d`, `1b994bbf5b84c4ef58e8e37be0d4d7c118e41132`. Patch blob `06cf2fa672088036efb53f84d350810fb9b92557`. Clean apply и cmp на exact base уже выполнены. Не переносить предыдущие промежуточные v1–v4, только v5.

## Локальная проверка
Exact library JS SHA256 `d2fae41076477ae98778e6eda910a1bf465b7ddb6a2b872132f36b65796ed1b0`, esbuild exit0, reachable TS exit0. Синтетический loopback, WebKit, реальные действия menu/Tab/keyboard, выделение установлено через DOM Range (не physical native touch).
- 6 профилей RU/EN×390/820/1440: 24/24 автоматических восстановления (pointer Share cancel, QR Escape, настоящий Tab→More→Enter, перевод), те же точные текст/позиция/focus/URL. 18/18 отрицательных проверок (явно снятое выделение не возвращается, новое намеренное выделение сохранено, смена стиха не получает старого выделения).
- 4/4 сложных выделения через границу двух абзацев и двух статических секций translation→purport (RU390/EN1440), включая видимые переводы строк. Ранние Range clone/boundary/cross-block дефекты проверены и не выданы за финальный pass.
- 46/46 действий, 0 JS/external/POST/clipboard (Share/clipboard заглушены; реальный системный Share не запускался). Сохранение выделения отдельно от отмены Share; selected text не отправляется.
- Клавиатурная доступность shared меню вне scope; проверены фактический Tab (7/11 шагов) и возврат после Share/QR. Физический iPhone/системное меню selection, полный §10/site-gauge, accepted combined stack требуют отдельной приёмки Claude.

Служебная ветка не является проверкой выпуска. Main, существующие PR и сайт не менялись.

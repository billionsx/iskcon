# П1: локальная проверка композиции, не кандидат к выпуску

База: a214dea192a9fe19945865b73c00aa56289bf9e6. Патч только для изолированного дерева на этой SHA, не применять сразу в main и не использовать как замену приёмке частей. Порядок и механические пересечения: [issue #26, comment 8294515861](https://github.com/billionsx/iskcon/issues/26#issuecomment-8294515861). Не содержит книг, PDF или медиа.

```
git worktree add --detach <qa-dir> a214dea192a9fe19945865b73c00aa56289bf9e6
git -C <qa-dir> apply --check <absolute-path>/a214dea.patch
git -C <qa-dir> apply <absolute-path>/a214dea.patch
```

SHA256 патча ba13ee1313793a2e425c0dd1b872f0f2f09dadf61fb833443f9095ecb0fc3bd2. Git blob 4814b318c81cc06bd13fd52240b28a9511a6d22f. Проверено обратное и прямое применение, 19/19 файлов совпали побайтово, одно предупреждение о blank line EOF оставлено для точного совпадения. Локальная сборка esbuild (не полный production build) SHA256 main.js 31ada0107deac2333ee4f0feaf4f170a9edef737da6d33765eedb704de998105; CSS 2f844add5e239b52f8df938a7c6bab837414a5278feb9270026d21bbf4b092e7, TS 0 диагностик. 24/24 локальных сценария RU/EN×390/1440: поиск 5→25→30 и Back + точный BG; PDF Escape/resume/cancel/503; Share/QR/selection; журнал/проза/Back; межглавный переход; стабильное меню/язык. Синтетика, нет реальных материалов, нет публикаций или POST. PDF ответ заглушён. Не физический iOS, не полный build/gauge. Helper журнала от П2 в составе исключительно для совместимости согласованного интерфейса.

Приёмка только Claude, отдельные PR и связанные дельты сохраняются.

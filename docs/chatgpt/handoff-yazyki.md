# Тринадцать языков: состояние работы

Ведёт Claude, ветка `claude/yazyki`. Слово владельца 31.12.2026: «все страницы … существующие и все новые делаются сразу же на 13 языках»; «Да, забирай».

## Готово
- Главная, меню и подвал: слова на всех языках, код, шрифты, арабское письмо справа налево.
- `/dasa`: черновики на 10 вариантах в `docs/i18n/dasa/`, проверка `tools/dhama/check-author-locales.py`. На сайте не открыта.

## Порядок дальше
1. Пачки презентации, русский и английский исходник в `docs/i18n/tongues/src/{latin,native}/`: B2 — /now и /lineage, B3 — /movement, B4 — /history, B5 — /companions, B6 — /goloka и /everyone. B1 (главная, /about, /what-is-mahabhava) переведена.
2. Перевод пачки кладётся в `docs/i18n/tongues/out/<язык>/<пачка>.tsv`, проверяется `tools/dhama/tongues/check.py`, `build.py` собирает словари. Потом страница добавляется в `EARLY` в `apps/web/src/dhama/langs.ts`.
3. Перед /movement перевести слова столпов в `dhama/gift.ts` (`FOUR`), перед /history — подписи имён и три строфы в `dhama/blocks/nityananda.json`.
4. Потом /dasa, страницы ачарьев и личностей (`dhama/persons/content`, около 16 000 слов), остальные.

## Правила перевода
`docs/dhama/tongues/ГАЙД.md`, имена рядом в двух таблицах, новые имена в `out/<язык>/names-new.tsv`. Строка главной «May the Supreme Lord» обязана быть началом той же цитаты в B2 (строка 625). Что проверить носителю: `docs/dhama/tongues-review.md`.

## Как проверить
`node tools/dhama/two_langs.cjs`, `node tools/dhama/site_links.cjs`, `python3 tools/dhama/standard-lint.py`, сборка. Снимки без выпуска: workflow `site-gauge.yml` с ветки, `os: macos-15` (там настоящие шрифты Apple), размеры `390x844`, `820x1180`, `1440x900`, адреса `/es`, `/pt-br`, `/fr`, `/zh-hans`, `/zh-hant`, `/ja`, `/vi`, `/ko`, `/id`, `/ar`, режим `shots`.

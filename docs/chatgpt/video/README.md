# Каталог видеозаписей Шрилы Прабхупады: правила строки
Разделитель полей: | (в тексте не использовать). Без шапки не писать: первая строка файла — имена полей.
title|date|date_to|precision|place|kind|author|owner|owner_evidence|duration|color|sound|url|other_urls|quality|license|open_for_public|notes
- date: YYYY-MM-DD, YYYY-MM или YYYY; пусто, если источник не говорит. precision: day/month/year/period/unknown
- place: city, country (English). kind: lecture/walk/conversation/festival/arrival/kirtan/installation/documentary/news/tv/compilation/raw/other
- author: who filmed or directed, only if a source says it. owner: rights holder, only if a source says it (else "unknown"); owner_evidence: where that is stated
- duration: h:mm:ss or mm:ss, only as displayed by a source
- license: exact licence text if any. open_for_public: yes / no / gone / unknown
- notes: discrepancy, what it is a re-edit or re-upload of, who else appears if stated
Never guess: unknown stays empty.

## Единая запись лекции и видео (с 1 января 2027)
Одна запись служит и видеобиблиотеке, и страницам личностей (`docs/dhama/landing-lichnosti.md`, параметр Н5). Сводный каталог пишется в этих полях, старые файлы черновика приводятся к ним:

title|speaker|about|date|date_to|precision|place|language|kind|topic|duration|moments|author|owner|owner_evidence|url|other_urls|quality|color|sound|license|open_for_public|notes

- speaker: кто говорит, полное имя с титулом по разделу 4 `AGENTS.md`; несколько через «;». Пусто, если источник не называет.
- about: о ком запись, id личностей из `docs/data/dhama/original-extras.json` через «;». Личность, которой нет в списке Дхамы, сюда не вносится.
- language: язык речи кодом (en, ru, hi, bn); перевод или субтитры в notes.
- topic: тема одной фразой, по источнику; стих или книга полной ссылкой, если лекция по стиху.
- moments: минуты важных мест, «мм:сс что»; несколько через «;». Только то, что сам услышал или что указано в источнике.
- Остальные поля как выше. Чего источник не говорит, остаётся пустым.

## Проверенные права на отдельные записи

`rights.json` — список принятых Claude записей. Сейчас пуст: доказательства принадлежности конкретной записи BBT не установлены. У каждой строки ровно пять полей:
- `key` — точный ключ из `provenance.jsonl` (только прямой Vimeo/YouTube ID, не название фильма или адрес всей коллекции).
- `owner` — `BBT`.
- `basis` — `owner-confirmed-bbt-permission` (разрешение BBT подтверждено владельцем проекта в №26, комментарий 8288252445; это основание действует только после доказательства принадлежности конкретной записи BBT).
- `evidence_url` — HTTPS-адрес первоисточника, явно называющего BBT правообладателем конкретной записи; не общий футер, карточка коллекции, доступность или принадлежность сайта.
- `date` — дата проверки источника, YYYY-MM-DD.

Внесение строки требует ручной проверки содержания и совпадения именно записи/редакции. Код проверяет структуру, ключ, дату и не допускает известных общих адресов; он не способен сам удостоверять юридическое содержание URL. Не наследовать разрешение по похожему названию, имени говорящего, автору, составителю или другому видео. Если группа содержит другие непосредственные видео-ID (включая альтернативные ссылки), допуск запрещён даже при наличии строки прав: сначала разделить версии по индивидуальным ключам после приёмки. Ссылки на документацию не считаются видеозаписями; право никогда не распространяется на alternate URL.

`consolidate.py` берёт owner из проверенной строки. Без неё owner остаётся unknown и допуск закрыт. Поле owner_evidence исходных строк сохраняет их заявления, но не даёт разрешения; проверенная строка содержит адрес, основание и дату, а сама запись права сохраняется в provenance. У всех записей `open_for_public` остаётся **только видимостью у источника**, никогда не допуском. Неверный формат, неизвестный/повторный ключ, неразрешённое основание и отсутствие реестра останавливают сборку. Не загружать и не воспроизводить записи автоматически по этому файлу: подтверждение относится только к указанному ключу и не заменяет приёмку Claude, проверку собственного файла и соответствие версии.

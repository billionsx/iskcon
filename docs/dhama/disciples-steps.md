# Три ступени посвящения: состав записей и источники
Срез исходного списка db629d36, перед изменением представления; 4794 записи, 131 место; это записи списка, не число уникальных людей. Ни одной прежней даты, имени, суффикса, места либо идентификатора не изменено. Не считать наличие записи независимым подтверждением факта.

| Отбор | Записей | Точная дата обряда | Письмо (точный день / только год) | Месяц | До года / без даты |
|---|---:|---:|---:|---:|---:|
| Все / Первое | 4794 | 397 | 1320 писем, не дата обряда | 3679 записей с месяцем, включая часть с письмами | 535 с годом, 183 без года |
| Второе | 570 | 13 | 542 / 7 | 8 | 0 / 0 |
| Санньяса | 50 | 31 | 2 / 0 | 7 | 9 / 1 |

13 записей имеют все три ступени. Фильтр «Все» и «Первое» сохраняет прежний порядок первого посвящения; второй и третий сортируют по собственной записанной дате. В годах второго/санньясы дата письма помечена как документальная, не день обряда. Девять отметок «не позже чем» и одна без даты находятся в отдельном разделе без установленного года обряда. Годы и места считаются по выбранной ступени; неустановленное место второй/третьей учитывается отдельной группой, не наследуется из первой. У первой строки без даты написано, что дата не записана. Остальные ступени присутствуют только при имеющейся записи. 

## Подтверждение и ограничения
Поле `e` содержит только проверенную ссылку (u) и индекс подтверждённого места обряда (p, для второй/третьей). Источник выбора: в существующем research-not-public pilot.json подтверждения уже привязаны к уникальным roster anchors. Для переноса требовалось совпадение имени, прежней даты, места первого посвящения и дополнительных дат/алиасов при наличии; точная дата события/письма должна совпасть с соответствующим полем старого списка. Письмо не даёт индекс места обряда, даже если известно, кому/куда направлялось. Из pilot: 60 источников для первой, 11 для второй (10 писем, 1 обряд), 2 санньясы. 

Дополнительная адресная сверка опубликованных материалов:
- [Free Write Journal #57](https://satsvarupadasagoswami.com/sdgbook/free-write-journal-57/): собственное свидетельство Сатсварупы даса Госвами о личном посвящении 23 сентября 1966 вместе с Ачьютанандой и Киртананандой, совпадает с этими тремя строками. Не переносить это показание на других участников.
- [Free Write Journal #273](https://satsvarupadasagoswami.com/sdgbook/free-write-journal-273/), раздел The Boston Brahmanas: второе посвящение Сатсварупы даса и Гаурасундары даса в мае 1968 в Бостоне. Точный день не установлен в личном свидетельстве. Там же назван Прадьюмна дас, но у его строки второй ступени ещё нет; отдельное пополнение реестра после проверки точной идентичности, не в эту правку.
- [Письмо Джагадише](https://vedabase.io/en/library/letters/letter-to-jagadisa-32/), [стенограмма обряда](https://vedabase.io/en/library/transcripts/720527inla/), [Free Write Journal #51](https://satsvarupadasagoswami.com/sdgbook/free-write-journal-51/), [письмо Мадхудвише](https://vedabase.io/en/library/letters/letter-to-madhudvisa-33/): дата и место санньясы Сатсварупы даса и Бали Мардана даса, 27 мая 1972, Лос-Анджелес. Поручение/план подтверждены состоявшимся событием и послесобытийным письмом.
- [Письмо Джаггадеве](https://vedabase.io/en/library/letters/letter-to-jaggadeva/) от 28 декабря 1972: одна уже записанная дата второго посвящения по письму подтверждена в исходной общине. Место и дата обряда не установлены. Другие два письма к недатированным записям имеют расхождение имени/места; до согласования ссылка не присоединена.

Индивидуальные ссылки: 63 первых, 24 вторых (11 писем, 8 точных дней, 5 месяцев), 19 санньяс (17 точных дней, 2 письма). Места первой ступени записаны у 4753, у 41 нет; места второй: 13 подтверждённых, третьей: 17. Пробелы: 4731 первых, 546 вторых и 31 третьих строк без индивидуальной ссылки; 557/33 без подтверждённого места обряда. Подтверждение одной записи не распространяется на других одноимённых учеников. По решению редактора в №26 (8289436409) записи реестра достаточны для отображения; строка без отдельного документа остаётся без ссылки, точность обозначается типом даты. В реестр не вносится дата письма как дата обряда. Общий перечень источников прежнего списка в подвале остаётся: prabhupadabooks.com, sp.krishna.com, тетрадь посвящений, письма, стенограммы, биография и воспоминания. Не выдавать общую ссылку за подтверждение каждой конкретной даты.

## Недатированные записи
Отдельная локальная опись без публикации: 183 строки, 68 с одноимёнными кандидатами (102 направленные пары), 115 без точного нормализованного совпадения. У 22 пар отличаются непустые суффиксы; ни у одной пары не совпадает индекс места. Два совпадения с современным ISKCON registry несовместимы. 0 объединений и 0 новых дат. Сортировка публичной таблицы BBT только по Year даёт повторяющиеся строки на разных страницах и не доказывает полноту выгрузки. Идентичность и первая дата остаются открытыми.

Порядок дальнейшей проверки: точные письма с именем и датой, собственные опубликованные воспоминания, официальные биографии публичных деятелей; отличать дату письма, место написания, общину адресата и фактический обряд. Не присоединять людей по одному имени. Не публиковать непроверенные тождества или новые персональные данные.

## Очередь 21 второго посвящения и 48 санньяс

Идентификаторы — индекс записи с нуля (`data-i`) в исходном списке db629d36; не новые имена и не независимые тождества. Даты и точность сохранены. Отмечены все неписьменные записи, в том числе уже найденные источники; отсутствие ссылки обозначает дальнейшую проверку. Частичное подтверждение или конфликт не даёт ссылки на точную дату обряда.

| ID | Дата в списке | Точность / статус | Документ |
|---:|---|---|---|
| 1 | 1968-09-05 c | Подтверждено; точность сохранена | [1](https://vedabase.io/en/library/transcripts/680905in-new-york/) |
| 6 | 1968-08-11 c | Подтверждено; точность сохранена | [1](https://vedabase.io/en/library/transcripts/680811in-montreal/) |
| 11 | 1968-08-11 c | Подтверждено; точность сохранена | [1](https://vedabase.io/en/library/transcripts/680811in-montreal/) |
| 15 | 1968-05 месяц | Подтверждено; точность сохранена | [1](https://satsvarupadasagoswami.com/sdgbook/free-write-journal-273/) |
| 19 | 1968-05 месяц | Подтверждено; точность сохранена | [1](https://satsvarupadasagoswami.com/sdgbook/free-write-journal-12/), [2](https://gbc.iskcon.org/wp-content/uploads/2024/08/Brahma-gayatri-SAC-complete.pdf#page=105) |
| 21 | 1968-05 месяц | Подтверждено; точность сохранена | [1](https://satsvarupadasagoswami.com/sdgbook/free-write-journal-273/) |
| 22 | 1968-05 месяц | Подтверждено; точность сохранена | [1](https://satsvarupadasagoswami.com/sdgbook/free-write-journal-12/), [2](https://gbc.iskcon.org/wp-content/uploads/2024/08/Brahma-gayatri-SAC-complete.pdf#page=105) |
| 23 | 1968-08-11 c | Подтверждено; точность сохранена | [1](https://vedabase.io/en/library/transcripts/680811in-montreal/) |
| 30 | 1968-08-11 c | Подтверждено; точность сохранена | [1](https://vedabase.io/en/library/transcripts/680811in-montreal/) |
| 53 | 1969-04-19 c | Документ не найден | [1](https://vedabase.io/en/library/letters/letter-to-bhurijana-5/) |
| 73 | 1969-05-04 c | Частичное подтверждение; не дата обряда | [1](https://vedabase.io/en/library/transcripts/690504in-boston/) |
| 118 | 1968-05 месяц | Месяц подтверждён в свидетельствах, тождество требует редакции | [1](https://gbc.iskcon.org/wp-content/uploads/2024/08/Brahma-gayatri-SAC-complete.pdf#page=105), [2](https://sp.krishna.com/disciples?field_month_value=&field_place_value=&field_year_value=&order=field_month&page=1&sort=asc) |
| 129 | 1969-05-25 c | Частичное подтверждение; не дата обряда | [1](https://vedabase.io/en/library/transcripts/690525in-new-vrindavan/) |
| 192 | 1969-12 месяц | Частичное подтверждение; не дата обряда | [1](https://vedabase.io/en/library/letters/letter-to-aksaya/) |
| 402 | 1971-07 месяц | Частичное подтверждение; не дата обряда | — |
| 2899 | 1976-08-22 c | Частичное подтверждение; не дата обряда | [1](https://vedabase.io/en/library/transcripts/760822inhyd/) |
| 3034 | 1976-08-22 c | Частичное подтверждение; не дата обряда | [1](https://vedabase.io/en/library/transcripts/760822inhyd/) |
| 3488 | 1976-05-02 c | Подтверждено; точность сохранена | [1](https://prabhupadavani.org/bio/transcendental-diary/volume-2/chapter-3/) |
| 3489 | 1976-05-02 c | Подтверждено; точность сохранена | [1](https://prabhupadavani.org/bio/transcendental-diary/volume-2/chapter-3/) |
| 3490 | 1976-05-02 c | Подтверждено; точность сохранена | [1](https://prabhupadavani.org/bio/transcendental-diary/volume-2/chapter-3/) |
| 4201 | 1977-03 месяц | Подтверждено; точность сохранена | [1](https://bhakticharuswami.com/about-bhakti-charu-swami/), [2](https://bhakticharuswamiarchives.com/transcripts/seminars/srila-prabhupadas-guidance/part-1) |

| ID | Санньяса в списке | Точность / статус | Документ |
|---:|---|---|---|
| 12 | 1970-09 месяц/год | Документ не найден | — |
| 13 | 1970-07-20 c | Подтверждено; точность сохранена | [1](https://srilaprabhupadalila.org/read/8774), [2](https://srilaprabhupadalila.org/read/13949) |
| 14 | 1967-08-28 c | Документ не найден | — |
| 15 | 1972-05-27 c | Подтверждено; точность сохранена | [1](https://vedabase.io/en/library/letters/letter-to-jagadisa-32/), [2](https://vedabase.io/en/library/transcripts/720527inla/), [3](https://satsvarupadasagoswami.com/sdgbook/free-write-journal-51/) |
| 16 | 1970-07-20 c | Подтверждено; точность сохранена | [1](https://srilaprabhupadalila.org/read/8774), [2](https://srilaprabhupadalila.org/read/13949) |
| 18 | 1972-05-27 c | Подтверждено; точность сохранена | [1](https://prabhupadabooks.com/letters/los_angeles/may/17/1972/satsvarupa), [2](https://prabhupadabooks.com/classes/initiations/at_sannyasa_initiation/los_angeles/may/27/1972), [3](https://iskconnews.org/rupanuga-dasa-early-disciple-and-iskcon-pioneer-departs/) |
| 23 | 1975-07-21 c | Документ не найден | — |
| 29 | 1970-07-20 c | Подтверждено; точность сохранена | [1](https://srilaprabhupadalila.org/read/8774), [2](https://srilaprabhupadalila.org/read/13949) |
| 41 | 1976-03-16 c | Подтверждено; точность сохранена | [1](https://vedabase.io/en/library/transcripts/760316inmay/), [2](https://srilaprabhupadalila.org/read/SPFPP_0053) |
| 59 | 1970-07-24 c | Документ не найден | — |
| 75 | 1970-07-20 c | Подтверждено; точность сохранена | [1](https://vedabase.io/en/library/transcripts/700720in-los-angeles/), [2](https://srilaprabhupadalila.org/read/8774), [3](https://srilaprabhupadalila.org/read/13949) |
| 83 | 1972-01-18 c | Документ не найден | — |
| 88 | 1972 b | Документ не найден | — |
| 89 | — месяц/год | Документ не найден | — |
| 98 | 1970-09 месяц/год | Расхождение: 1970-09 (no Gregorian day established) | [1](https://www.jayapatakaswami.com/biography/), [2](https://gbc.iskcon.org/jayapataka-swami/), [3](https://vedabase.io/en/library/spl/1/32/), [4](https://vedabase.io/en/library/letters/letter-to-jayapataka-26/) |
| 99 | 1972-05-27 c | Подтверждено; точность сохранена | [1](https://vedabase.io/en/library/letters/letter-to-jagadisa-32/), [2](https://vedabase.io/en/library/transcripts/720527inla/), [3](https://vedabase.io/en/library/letters/letter-to-madhudvisa-33/) |
| 104 | 1970-07 месяц/год | Документ не найден | — |
| 107 | 1972-04-30 c | Документ не найден | — |
| 120 | 1970-07-24 c | Документ не найден | — |
| 159 | 1971-07-27 c | Документ не найден | — |
| 180 | 1975-11 месяц/год | Документ не найден | — |
| 187 | 1973 b | Документ не найден | — |
| 216 | 1973-01-26 c | Документ не найден | — |
| 220 | 1972-04-06 c | Документ не найден | — |
| 221 | 1972-05-27 c | Документ не найден | — |
| 294 | 1975-12-03 c | Расхождение: 1975-12-06 | [1](https://www.lokanathswamiofferings.com/129th-offering-of-lokanath-swami-to-srila-prabhupada/), [2](https://lokanathswami.com/chant-japa-with-lns/everyone-has-to-elevate-consiousness-to-level-of-sanyasi/), [3](https://vedabase.io/en/library/transcripts/751206levrn/), [4](https://iskconsannyasa.com/departed-sannyasis), [5](https://gbc.iskcon.org/lokanath-swami/) |
| 316 | 1972 b | Документ не найден | — |
| 378 | 1973 b | Документ не найден | — |
| 379 | 1976-03-16 c | Подтверждено; точность сохранена | [1](https://vedabase.io/en/library/transcripts/760316inmay/), [2](https://srilaprabhupadalila.org/read/SPFPP_0053) |
| 383 | 1974 b | Документ не найден | — |
| 385 | 1974 b | Документ не найден | — |
| 386 | 1972 b | Документ не найден | — |
| 401 | 1976-03-16 c | Подтверждено; точность сохранена | [1](https://srilaprabhupadalila.org/read/SPFPP_0053) |
| 504 | 1976-02-05 c | Подтверждено; точность сохранена | [1](https://prabhupadavani.org/bio/transcendental-diary/volume-1/chapter-9/) |
| 571 | 1976-03-16 c | Подтверждено; точность сохранена | [1](https://vedabase.io/en/library/transcripts/760316inmay/), [2](https://srilaprabhupadalila.org/read/SPFPP_0053) |
| 580 | 1974 b | Документ не найден | — |
| 589 | 1972-05-07 c | Документ не найден | — |
| 596 | 1976-03-16 c | Подтверждено; точность сохранена | [1](https://vedabase.io/en/library/transcripts/760316inmay/), [2](https://srilaprabhupadalila.org/read/SPFPP_0053) |
| 696 | 1975-11 месяц/год | Документ не найден | — |
| 734 | 1976 b | Документ не найден | — |
| 874 | 1975-12-03 c | Расхождение: 1975-12-06 | [1](https://www.lokanathswamiofferings.com/129th-offering-of-lokanath-swami-to-srila-prabhupada/), [2](https://lokanathswami.com/chant-japa-with-lns/everyone-has-to-elevate-consiousness-to-level-of-sanyasi/), [3](https://vedabase.io/en/library/transcripts/751206levrn/), [4](https://iskconsannyasa.com/departed-sannyasis), [5](https://gbc.iskcon.org/lokanath-swami/) |
| 884 | 1975-04 месяц/год | Документ не найден | — |
| 1073 | 1975-12-03 c | Расхождение: 1975-12-06 | [1](https://www.lokanathswamiofferings.com/129th-offering-of-lokanath-swami-to-srila-prabhupada/), [2](https://lokanathswami.com/chant-japa-with-lns/everyone-has-to-elevate-consiousness-to-level-of-sanyasi/), [3](https://vedabase.io/en/library/transcripts/751206levrn/), [4](https://iskconsannyasa.com/departed-sannyasis), [5](https://gbc.iskcon.org/lokanath-swami/) |
| 1383 | 1976-03-16 c | Подтверждено; точность сохранена | [1](https://vedabase.io/en/library/transcripts/760316inmay/), [2](https://srilaprabhupadalila.org/read/SPFPP_0053) |
| 1698 | 1976-03-16 c | Подтверждено; точность сохранена | [1](https://srilaprabhupadalila.org/read/SPFPP_0053) |
| 1701 | 1976-02-05 c | Подтверждено; точность сохранена | [1](https://vedabase.io/en/library/transcripts/760205inmay/), [2](https://prabhupadavani.org/bio/transcendental-diary/volume-1/chapter-9/) |
| 2342 | 1975-04 месяц/год | Документ не найден | — |
| 4201 | 1977-05-29 c | Подтверждено; точность сохранена | [1](https://prabhupadabooks.com/conversations/sannyasa-initiation-and), [2](https://bhakticharuswami.com/about-bhakti-charu-swami/) |

Две санньясы с отметками письма: ID 387 [письмо от 02.12.1975](https://vedabase.io/en/library/letters/letter-to-tusta-krsna-10/), свидетельствует о более раннем принятии; ID 1084 [письмо от 30.06.1973](https://vedabase.io/en/library/letters/letter-to-cyavana-16/), отмечено отправленное согласие, не место и не день обряда. Обе ссылки внесены без места. Для ID 294, 874, 1073 собственное свидетельство Локанатха указывает 06.12.1975, реестр 03.12.1975; данных о двух разных обрядах нет. ID 98: собственная биография указывает Калькутту, GBC — Маяпур; место не добавлено. Месяц в реестре не меняется. У ID 118 два рассказа участниц подтверждают май 1968 в Бостоне; письмо сентября 1971 одноимённой ученице в другой общине не отождествлено. Вторые посвящения ID 73, 129, 2899, 3034: стенограммы содержат обещание или намерение/вызов, не независимое удостоверение завершившегося действия. Не присоединены. ID 192 письмо 1972 о проведении обрядов для других; ID 402 воспоминание без даты, первичная издательская копия ещё не найдена; ID 53 документ не найден. 

## Проявленные в Махабхава Дхаме: связь с публичным составом (2.01.2027)

Источник **самой отметки** один: `roster` в `docs/data/dhama/original-extras.json`, который использует `/companions` (см. `MahabhavaShow.tsx` и `tools/dhama/altar_status.py`). На момент сверки 167 строк, 166 с ID, 63 строки в группе ИСККОН, из них 41 сопоставлена с существующим реестром учеников. Прочие группы и первые девять строк группы ИСККОН не являются учениками Шрилы Прабхупады. В проверку не включены не опубликованные владельцем отметки. Сопоставление по имени (включая подтверждённую смену имени при санньясе), титулу и второму признаку: дата/место посвящения, санньяса либо уже подтверждённое служение. Таблица ниже не утверждает, что каждый день в реестре найден в первичном документе. Не меняли дат, мест, ступеней, источников ступеней и старых фактов. Поздняя санньяса вне 1953–1977 в дополнительных сведениях, не выдаётся за санньясу, данную Шрилой Прабхупадой.

| Публичное имя | ID Дхамы | Точная строка реестра (как записана) | Второй признак и источник |
|---|---|---|---|
| Е.М. Ямуна Деви Даси | `yamuna-devi` | Yamunā · 1967-02 · San Francisco | Пионер храма Сан-Франциско, группа 1967 · [источник](https://iskconnews.org/mukunda-goswamis-miracle-on-second-avenue-set-for-june-release/) |
| Е.М. Малати Деви Даси | `malati-dasi` | Mālatī · 1967-02 · San Francisco | Та же группа Сан-Франциско 1967; служение в Лондоне · [источник](https://iskconnews.org/iskcon-pioneer-and-award-winning-author-yamuna-devi-passes-away/) |
| Е.М. Гурудас Прабху | `gurudas` | Gurudāsa · 1967-02 · San Francisco | Сан-Франциско 1967, группа Лондона · [источник](https://iskconnews.org/mukunda-goswamis-miracle-on-second-avenue-set-for-june-release/) |
| Е.С. Брахмананда Свами Махарадж | `brahmananda-das` | Brahmānanda · 1966-09-23 · New York | Первые ученики Нью-Йорка, президент храма; санньяса в записи · [источник](https://iskconnews.org/prabhupadas-son-brahmananda-das-passes-away/) |
| Е.М. Гаргамуни Прабху | `gargamuni-swami` | Gargamuni · 1966-10-23 · New York | Служение печати в Нью-Йорке 1966; санньяса в записи · [источник](https://vedabase.io/en/library/spl/1/21/) |
| Е.М. Джаянанда Тхакур | `jayananda-dasa` | Jayānanda · 1967 · San Francisco | Сан-Франциско и организация Ратха-ятры · [источник](https://iskconnews.org/jayananda-thakura-iskcons-first-saint/) |
| Е.С. Вишнуджана Свами Махарадж | `vishnujana-swami` | Viṣṇujana · 1968-03-24 · San Francisco | Санньяса по имени в стенограмме 1970 · [источник](https://vedabase.io/en/library/transcripts/700720in-los-angeles/) |
| Е.С. Тамал Кришна Госвами Махарадж | `tamal-krishna-goswami` | Tamāla Kṛṣṇa · 1968-04 · San Francisco | Служение ранней миссии и руководству распространения книг · [источник](https://vedabase.io/en/library/spl/2/38/) |
| Е.С. Гоур Говинда Свами Махарадж | `gour-govinda-swami` | Gauragovinda · 1974-10 · Māyāpur | Имя в санньясе; служение в Одише · [источник](https://gopaljiu.org/gour-govinda-swami-maharaj/) |
| Е.С. Бхакти Сварупа Дамодара Свами Махарадж | `bhakti-svarupa-damodara-swami` | Svarūpa Dāmodara · 1971-06-30 · Los Angeles | Научное служение Института Бхактиведанты, имя в принятой карточке · [источник](https://iskconnews.org/the-legacy-of-the-bhaktivedanta-institute-toward-fulfilling-srila-prabhupadas-vision/) |
| Е.М. Аиндра Прабху | `aindra-das` | Aindra · 1974-01 · Washington | Вашингтон 1974 и уникальное имя; месяц в статье февраль, в реестре январь, без исправления · [источник](https://iskconnews.org/aindra-dasa-living-still-in-sound/) |
| Е.С. Локанатх Свами Махарадж | `lokanath-swami` | Lokanātha · 1972-11 · Vṛndāvana | 1972 Вриндаван и санньяса декабрь 1975; исключены одноимённые 1969/1971/1974 · [источник](https://gbc.iskcon.org/lokanath-swami/) |
| Е.С. Джаядвайта Свами Махарадж | `jayadvaita-swami` | Jayādvaita · 1968-04-28 · New York | Редактор книг Прабхупады, принятие посвящения в 1968 · [источник](https://iskcon.london/) |
| Е.С. Гопал Кришна Госвами Махарадж | `gopal-krishna-goswami` | Gopāla Kṛṣṇa · 1969-05 · New York | Имя в принятой карточке и служение в Индии; 1969 · [источник](https://iskconroorkee.in/who-is-gopal-krishna-goswami/) |
| Е.М. Шьямасундара Прабху | `shyamasundara-das` | Śyāmasundara · 1967-02 · San Francisco | Группа Сан-Франциско 1967, личный секретарь; не другие одноимённые записи · [источник](https://iskconnews.org/mukunda-goswamis-miracle-on-second-avenue-set-for-june-release/) |
| Е.С. Мукунда Госвами Махарадж | `mukunda-goswami` | Mukunda · 1966-09-09 · New York | Первая группа Нью-Йорк 1966; не одноимённая запись 1974. День в статье 8.09, реестр 9.09 · [источник](https://iskconnews.org/mukunda-goswamis-miracle-on-second-avenue-set-for-june-release/) |
| Е.С. Сатсварупа дас Госвами Махарадж | `satsvarupa-das-goswami` | Satsvarūpa · 1966-09-23 · New York | Принятые источники 1966 и санньяса 27.05.1972 · [источник](https://vedabase.io/en/library/transcripts/720527inla/) |
| Е.С. Партха Саратхи дас Госвами Махарадж | `partha-sarathi-das-goswami` | Pārthasārathi · 1973-05 · London | Собственное свидетельство о посвящении 1973 в Bhaktivedanta Manor; дата месяца отдельно не установлена · [источник](https://yoga.krishna.com/files/pdf/vyasapuja/2008/2_Sannyasis_2008%20rev%201.pdf#page=30) |
| Е.С. Дханурдхара Свами Махарадж | `dhanurdhara-swami` | Dhanurdhara · 1974-11 · Dallas | Официальная авторская биография: ученик 1974, позже санньяса 1982 · [источник](https://wavesofdevotion.com/about/dhanurdhara-swami/) |
| Е.С. Девамрита Свами Махарадж | `devamrita-swami` | Devāmṛta · 1974-01 · New York | GBC: посвящение 1974, служение ББТ, позднее санньяса 1982 · [источник](https://gbc.iskcon.org/devamrita-swami/) |
| Е.М. Динабандху Прабху | `dina-bandhu-das` | Dīnabandhu · 1970-01-25 · Los Angeles | Ученик и свидетель раннего служения в Хьюстоне 1971; уникальное имя · [источник](https://btg.krishna.com/a-texas-sized-temple-with-room-to-grow/) |
| Е.М. Трибхуванатха Прабху | `tribhuvanatha-das` | Tribhuvananātha · 1970-06 · London | Служение проповеди и принятую карточку Трибхувананатхи · [источник](https://iskconnews.org/tribhuvanatha-das-remembrance-festival-celebrates-legendary-preacher/) |
| Е.С. Мадхудвиша Свами Махарадж | `madhudvisa-swami` | Madhudviṣa · 1968-09-11 · San Francisco | Первое 1968 Сан-Франциско, второе Лос-Анджелес; одноимённый более поздний деятель исключён · [источник](https://www.jswami.info/madhudvisa/) |
| Е.С. Бхакти Тиртха Свами Махарадж | `bhakti-tirtha-swami` | Ghanaśyāma · 1973-02 · Los Angeles | Имя Гханашьяма, февраль 1973 Лос-Анджелес, не запись 1970 Париж · [источник](https://iskconsannyasa.com/departed-sannyasis) |
| Е.С. Бхакти Чару Свами Махарадж | `bhakti-charu-swami` | Kṣīracora Gopīnātha · 1977-03 · Māyāpur | Имя Кширачора Гопинатха и санньяса 1977 в принятом источнике · [источник](https://bhakticharuswami.com/about-bhakti-charu-swami/) |
| Е.С. Бхану Свами Махарадж | `bhanu-swami` | Bhānu · 1971-01 · Calcutta | Перевод трудов Дживы Госвами; 1971 в официальном профиле · [источник](https://iskcon.london/) |
| Е.С. Шридхара Свами Махарадж | `sridhar-swami` | Śrīdhara · 1970-07-03 · Los Angeles | Первое 1970 и санньяса 1975 Вриндаван, другие одноимённые записи не имеют титула · [источник](https://iskconsannyasa.com/departed-sannyasis) |
| Е.С. Гирирадж Свами Махарадж | `giriraja-swami` | Girirāja · 1969-07 · Boston | Служение Джуху в Мумбаи, принятая карточка · [источник](https://iskconnews.org/ill-build-you-a-temple-the-juhu-story-giriraj-swamis-book-launched/) |
| Е.М. Ядубара Прабху | `yadubara-das` | Yaduvara · 1971-10 · Calcutta | Парная работа над сохранением фото и кино с Вишакхой, принятая карточка · [источник](https://iskconnews.org/significant-milestone-reached-in-historic-prabhupada-film-restoration-project/) |
| Е.М. Шрутакирти Прабху | `srutakirti-das` | Śrutakīrti · 1971-07-22 · New York | Личное служение Прабхупаде с 1972 года, принятая карточка · [источник](https://iskconnews.org/prabhupada-seminars-loving-prabhupada-is-easy/) |
| Е.М. Гопипаранадхана Прабху | `gopiparanadhana-das` | Gopīparāṇadhana · 1973-08 · New York | Редактор ББТ и преподаватель санскрита; принятая карточка · [источник](https://iskconnews.org/sanskrit-scholar-gopiparanadhana-dasa-passes-away/) |
| Е.С. Харикеша Свами Махарадж | `harikesa-swami` | Harikeśa · 1971-07-22 · New York | Имя в санньясе и личное служение в Маяпуре 1976 · [источник](https://prabhupadavani.org/bio/transcendental-diary/volume-1/chapter-9/) |
| Е.С. Индрадьюмна Свами Махарадж | `indradyumna-swami` | Indradyumna · 1971-12 · Detroit | Официальная биография и посвящение 1971, принятую карточку · [источник](https://gbc.iskcon.org/indradyumna-swami/) |
| Е.С. Шиварама Свами Махарадж | `sivarama-swami` | Śivarāma · 1973-09 · Montreal | Посвящение 1973, служение перевода и развития ИСККОН в Венгрии · [источник](https://gbc.iskcon.org/sivarama-swami/) |
| Е.С. Джаяпатака Свами Махарадж | `jayapataka-swami` | Jayapatākā · 1968-07-24 · Montreal | Официальная биография, Монреаль 1968, служение Маяпуру · [источник](https://www.jayapatakaswami.com/biography/) |
| Е.С. Ниранджана Свами Махарадж | `niranjana-swami` | Nirañjana · 1974-05 · Boston | 1974 Бостон, не тёзки 1972/1975 · [источник](https://gbc.iskcon.org/nirajnana-swami/) |
| Е.С. Радханатх Свами Махарадж | `radhanath-swami` | Rādhānātha · 1973-02 · New Vrindaban | 1973, служение New Vrindaban (Западная Виргиния), не тёзки 1975/1976 · [источник](https://gbc.iskcon.org/radhanath-swami/) |
| Е.С. Бхакти Викаша Свами Махарадж | `bhakti-vikasa-swami` | Ilāpati · 1975-08 · London | Имя Илапати, Лондон 1975, санньяса 1989 · [источник](https://gbc.iskcon.org/bhakti-vikasa-swami/) |
| Е.С. Бхакти Вишрамбха Мадхава Свами Махарадж | `bhakti-vishrambha-madhava-swami` | Mahāmantra · 1974-07 · San Francisco | Имя Махамантра в воспоминании Сухотры; июль 1974 Сан-Франциско в источнике биографии · [источник](https://www.suhotraswami.net/abhaya-ashram-notes/the-legend-of-vishnujana-maharaja/) |
| Е.М. Джананивас Прабху | `jananivasa-das` | Jananivāsa · 1971-10 · Calcutta | 1971 Калькутта и служение в Маяпуре; не тёзка 1969 · [источник](https://srimayapurdhama.com/mayapur-deities/twins-mj-1996/) |
| Е.М. Панкаджангхри Прабху | `pankajanghri-das` | Paṅkajāṅghri · 1973-09 · London | Сентябрь 1973 Лондон; биография обоих братьев в Маяпуре · [источник](https://srimayapurdhama.com/gallery/iskconmayapur-devotees/jananivas-pankajanghri-prabhu/) |

Дополнительно по Махамантре: [мемориальный источник](https://iskconnews.org/devotees-gather-in-iskcon-vrindavan-to-celebrate-the-life-of-bhakti-visrambha-madhava-swami/) подтверждает июль 1974, Сан-Франциско, [служение и санньяса](https://tulasiseva.com/bhakti-visrambha-madhava-swami/) — дальнейшие факты. По Аиндре и Мукундe оставлены конфликтные даты реестра, как явно указано выше. По Джананивасу журнал Маяпура называет Раса-пурниму 1971; другой [источник ББТ](https://krishna.com/association/coming-to-krishna-consciousness-jananivasa-dasa/) — начало ноября. Личность однозначна по месту, году и служению, месяц не меняется без отдельной редакторской сверки.

### Не ставить отметку до достаточного доказательства

| Публичное имя | Что совпало / чего не хватает |
|---|---|
| Радха Говинда Госвами Махарадж | Два Рādhāgovinda: 1972 Hawaii и 1976 Vṛndāvana; [официальная биография](https://radhagovindgoswami.com/about/) подтверждает служение, но не дату посвящения, совпадающую с одной конкретной строкой. Отдельно от Радха Говинда Прабху. |
| Кадамба Канана Свами Махарадж | Одноимённая строка 1972 LA; [Министерство санньясы](https://iskconsannyasa.com/departed-sannyasis) подтверждает, что этот Кадамба Канана вступил в 1978 и ученик Джаядвайты, поэтому не связывать. |
| Сухотра Свами Махарадж | Имя совпадает, реестр 1972 Boston; [собственное воспоминание](https://www.suhotraswami.net/in2-mec/?p=J030128) называет первое летом 1971, [биография 1990](https://www.suhotraswami.net/library/Vyasa_Puja_Books/Vyasa_Puja_Book_1990.pdf#page=2) — после вступления 1972. Уточнить дату/тождество; не менять. |
| Пурначандра Госвами Махарадж | Три кандидата, включая женскую форму; [официальная карточка](https://iskconvrindavan.com/puja-services/hh-purnacandra-goswami) называет учеником и вступление в возрасте 17 лет, но [источник храма](https://torontokrishna.com/2008/05/hh-purnacandra-swami-at-the-hare-krishna-temple.html) — вступление 1976. Нужна точная дата/место посвящения. |
| Бхакти Бринга Говинда Свами Махарадж | [GBC](https://gbc.iskcon.org/bb-govinda-swami/) подтверждает ученика 1971 Buffalo; не установлено имя при первом посвящении из надёжного источника, не выбирать строку по одному городу/году. |
| Шачинандана Свами Махарадж | Три одноимённые строки 1972 Hamburg, 1977 Māyāpur, без даты London; [официальный GBC](https://gbc.iskcon.org/sacinandana-swami/) и [собственная биография](https://www.sacinandanaswami.com/about/sacinandana-swami/) дают путь в Германии, однако вторичные источники указывают посвящение 1971. Нужна точная привязка. |
| Бхакти Вигьяна Госвами Махарадж | Не установлена связь с реестром первых посвящений Шрилы Прабхупады; не приписывать. |
| Чайтанья Чандра Чаран Прабху | То же. |
| Ананда Вардхана Свами Махарадж | Совпало имя строки 1972, нет точного подтверждения титула, гуру и события. |
| Ачьюта Прия Прабху | Совпало имя строки 1976, нет точного подтверждения гуру и события. |
| Сулочана Прабху | Два мужских и одна женская одноимённая запись; не выбирать по имени и полу без второго признака именно личности публичного алтаря. |
| Радха Говинда Прабху | Те же два кандидата 1972/1976, отдельный ID от Госвами; не склеивать. |
| Аударья Дхама Прабху | Нет однозначного совпадения в реестре; не приписывать. |

### Сведения для будущих лендингов

Для всех 41 сохраняются прежние окна посвящений; 28 имели принятые карточки фактов, 13 получили 29 фактов в `profiles-dhama.ts` с точными ссылками (явление, служение, книги, уход и поздняя санньяса, когда найдены). Ссылки на личность становятся активными только при наличии живой записи `HEADS` с тем же ID, её регистрации в `SITE_PAGES` и открытом языке. Сейчас это текст, не ссылка на будущие лендинги. Имеющиеся записи о месте посвящения сохраняются; карты, полная хронология служения, все книги/лекции/видео и свидетельства требуют дальнейших первоисточников. Отсутствующие разделы не заполняются догадками; отсутствие источника не означает отсутствия события. Этот PR не переименовывает и не создаёт лендинги, не переносит архивы и не изменяет реестр БСТ.

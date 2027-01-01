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

# Исторические даты: контроль GCAL
Main `6dc0dc7bf6f2f82346ad3812309a6629a9ed8807`. [Закон daty.md](https://github.com/billionsx/iskcon/blob/6dc0dc7bf6f2f82346ad3812309a6629a9ed8807/docs/dhama/daty.md). Это тестовая таблица, не второй реестр событий и не фид.

**Итог:** 37 различных пар дата/место, 17 городов, 1486–1977; 24 совпадения номинальных чисел masa/tithi на восходе, 1 разница месяца при той же титхи, 12 разниц титхи. 30 строк — датированные названия праздников/лекций, сравниваем номинальный день, а не утверждаем титхи в момент лекции. 2 — явная титхи автора, 1 — явная титхи с часом, 1 — время и отдельная астрономическая таблица, 1 — Шака/Pūrṇimā и Julian-кандидат, 2 — источники с конфликтом гражданской даты. Для названия праздника число месяца/половины сопоставляется с календарным правилом [GCAL](https://github.com/gopa810/gaurabda-calendar/blob/92c36b5948e9bcbfe991f19f511371aff1cc0fcb/gaurabda/res/events.json), а не независимо измеряется в первичном тексте. Nandotsava/Vyāsa-pūjā — номинально следующий день после Janmāṣṭamī (см. [Шрила Прабхупада-лиламрита, том 1, глава 1](https://vedabase.io/en/library/spl/1/1/)). 24/37 — не универсальная точность GCAL. Единой нижней границы достоверности не доказано: 1486 и 1838 — отдельные совпадения, не непрерывный проверенный период. До приёмки ничего не генерируем.

## Границы реализации
- [GCGregorianDate.py:48–60](https://github.com/billionsx/iskcon/blob/6dc0dc7bf6f2f82346ad3812309a6629a9ed8807/apps/gcal/src/gaurabda/GCGregorianDate.py#L48-L60): hybrid Julian/Gregorian. 1486-02-18 → JDN 2263868 (proleptic Gregorian JDN 2263859); 1486-02-27 → 2263877 в этом hybrid. Нельзя передавать пролептический эквивалент в этот движок как простую строку: повторный сдвиг +9. 1582-10-04→2299160, 10-05→2299151 (назад 9), 10-14→2299160 (дубль), 10-15→2299161. Реформенный разрыв зависит от календарной системы конкретного источника: явно Julian или proleptic Gregorian дата в том интервале может быть действительна. 1752 — редакторский порог требования подтверждать календарь, **не универсальная реформа всех стран**; 1752-09-02→2361210 и 09-14→2361222 (локальная реформа не распознаётся). Требуется отдельное согласование преобразования, никаких автоматических догадок.
- 1500≤year<4000 только в [GetDateTextWithTodayExt](https://github.com/billionsx/iskcon/blob/6dc0dc7bf6f2f82346ad3812309a6629a9ed8807/apps/gcal/src/gaurabda/GCGregorianDate.py#L324-L326), форматирование, не гарантия астрономии. [GCSunData](https://github.com/billionsx/iskcon/blob/6dc0dc7bf6f2f82346ad3812309a6629a9ed8807/apps/gcal/src/gaurabda/GCSunData.py#L83-L113) ограниченные таблицы поправок; [GCDayData](https://github.com/billionsx/iskcon/blob/6dc0dc7bf6f2f82346ad3812309a6629a9ed8807/apps/gcal/src/gaurabda/GCDayData.py#L215-L232) gGaurBeg 1950≤year<2058 — стартовая эвристика лунного года, не достоверность за весь период. Возврат числа вне диапазона не доказывает его точность.
- Системная IANA 2026c: 1486/1838 LMT surrogate +05:53:28, 1874/1896 +05:21:10, embedded GCAL +05:30. Исторические местные часы не установлены. На остальных 33 контрольных датах GCAL и IANA noon offset совпали; не проверяет все зоны, эпохи и часы переходов.
- 1486: [Чайтанья-чаритамрита, Ади-лила 13.89](https://vedabase.io/en/library/cc/adi/13/89/) Шака 1407, Phālguna Pūrṇimā вечером, civil date непосредственно не указана. [NASA phases](https://eclipse.gsfc.nasa.gov/phase/phases1401.html) 18.02.1486 Julian full moon 16:44 UT, [NASA eclipse](https://eclipse.gsfc.nasa.gov/LEcat5/LE1401-1500.html) максимум 16:51:51 TD. GCAL на Mayapur даёт Pūrṇimā, Gaurabda=-1; **не утверждаем год Гаурабда** для момента явления. Julian-кандидат и математический proleptic Gregorian 27.02.1486 не подменяют первичную Шака/титхи; переход к расчётной civil date только после приёмки Claude.
- 1937-01-01, 05:30 Kolkata до восхода 06:16:39: по GCAL Caturthī закончилась 03:45, момент Pañcamī, а предыдущий ваишнавский день по восходу 31.12.1936 Caturthī. Это объясняет возможную традиционную датировку дня, не решает момент из источника.
- 1874-02-06 Puri 15:30 технический расчёт с историческим IANA offset подтверждает Pañcamī, но Māgha автора и Phālguna GCAL остаются отдельно (возможна amānta/pūrṇimānta, не установлена система автора). 
- 1977-11-14 Vrindavan 19:30 Caturthī; переходы 02:07:15/22:52:27, [независимый Drik](https://www.drikpanchang.com/iskcon/acharya/prabhupada/shrila-prabhupada-disappearance.html?year=1971) 02:07/22:52 IST (индийское место, не проверка местного восхода Вриндавана).

## Контрольная таблица
Для всех строк после 1752 Gregorian, 1486 — диагностический Julian-кандидат. Место вычисления — городской ориентир, не исторический точный адрес.

| Дата | Место | Датированный источник | Сравниваемое правило (masa/tithi) | На восходе GCAL | Результат |
|---|---|---|---|---|---|
| 1486-02-18 (Julian-кандидат) | Mayapur | [Gaurāṅga appearance, evening, Julian candidate](https://vedabase.io/en/library/cc/adi/13/89/) · [доп.](https://eclipse.gsfc.nasa.gov/phase/phases1401.html) | Govinda Pūrṇimā (10/29) | Govinda Pūrṇimā (10/29) | Числа совпали; Julian-кандидат, не для выпуска |
| 1838-09-02 | Birnagar (Ula) | [Bhaktivinoda appearance](https://www.bbtirtha.org/EN/text/1334/8) | Hṛṣīkeśa Gaura Trayodaśī (4/27) | Hṛṣīkeśa Gaura Trayodaśī (4/27) | Числа совпали; исторический offset не подтверждён |
| 1874-02-06 | Puri | [Bhaktisiddhanta appearance, 15:30](https://bbtirtha.org/EN/text/1334) · [доп.](https://www.bbtirtha.org/EN/text/1516) | Mādhava Kṛṣṇa Pañcamī (9/4) | Govinda Kṛṣṇa Pañcamī (10/4) | Hold, та же Pañcamī, другой месяц; возможно amānta/pūrṇimānta |
| 1896-09-01 | Calcutta | [Prabhupāda appearance Nandotsava](https://vedabase.io/en/library/spl/1/1/) | Hṛṣīkeśa Kṛṣṇa Navamī (4/8) | Hṛṣīkeśa Kṛṣṇa Navamī (4/8) | Числа совпали |
| 1914-06-23 | Calcutta | [Bhaktivinoda departure, Gadadhara disappearance day](https://bbtirtha.org/EN/text/1334) | Vāmana Amāvasyā (2/14) | Vāmana Amāvasyā (2/14) | Числа совпали |
| 1937-01-01 | Calcutta | [Bhaktisiddhanta departure, 05:30 before sunrise](https://www.bbtirtha.org/EN/text/1516) | Nārāyaṇa Kṛṣṇa Caturthī (8/3) | Nārāyaṇa Kṛṣṇa Pañcamī (8/4) | Предыдущий восход Caturthī; момент 05:30 Pañcamī; hold момент |
| 1966-09-08 | New York City | [Janmastami before first initiation](https://www.backtogodhead.in/the-first-initiation-srila-prabhupada-opens-the-door-by-hayagriva-dasa-adhikari/) | Hṛṣīkeśa Kṛṣṇa Aṣṭamī (4/7) | Hṛṣīkeśa Kṛṣṇa Aṣṭamī (4/7) | Числа совпали |
| 1966-09-09 | New York City | [First initiation, Vyasa-puja/Nandotsava](https://prabhupadabooks.com/y/srila-prabhupada-s/srila-prabhupada-s-little-red-address-book) · [доп.](https://www.backtogodhead.in/the-first-initiation-srila-prabhupada-opens-the-door-by-hayagriva-dasa-adhikari/) | Hṛṣīkeśa Kṛṣṇa Navamī (4/8) | Hṛṣīkeśa Kṛṣṇa Navamī (4/8) | Числа совпали |
| 1966-09-23 | New York City | [Second initiation date contested (22/23), Radhastami participant testimony](https://satsvarupadasagoswami.com/sdgbook/free-write-journal-57/) · [доп.](https://prabhupadabooks.com/diaries/beginning/3/3/thursday_22_september) | Hṛṣīkeśa Gaura Aṣṭamī (4/22) | Hṛṣīkeśa Gaura Daśamī (4/24) | Hold 22/23, GCAL Radhastami 21.09 |
| 1968-08-16 | Montreal | [Janmastami](https://vedabase.io/en/library/transcripts/680816jm-montreal/) | Hṛṣīkeśa Kṛṣṇa Aṣṭamī (4/7) | Hṛṣīkeśa Kṛṣṇa Aṣṭamī (4/7) | Числа совпали |
| 1968-08-17 | Montreal | [Vyasa-puja](https://vedabase.io/en/library/transcripts/680817vp-montreal/) | Hṛṣīkeśa Kṛṣṇa Navamī (4/8) | Hṛṣīkeśa Kṛṣṇa Navamī (4/8) | Числа совпали |
| 1968-08-30 | Montreal | [Radhastami](https://vedabase.io/en/library/transcripts/680830ad-montreal/) | Hṛṣīkeśa Gaura Aṣṭamī (4/22) | Hṛṣīkeśa Gaura Saptamī (4/21) | Aṣṭamī к закату, праздник GCAL 31.08; час не установлен |
| 1969-02-07 | Los Angeles | [Bhaktisiddhanta appearance observance](https://vedabase.io/en/library/transcripts/690207ba-los-angeles/) · [доп.](https://bbtirtha.org/EN/text/1334) | Govinda Kṛṣṇa Pañcamī (10/4) | Govinda Kṛṣṇa Pañcamī (10/4) | Числа совпали |
| 1969-03-27 | Honolulu | [Rama Navami](https://vedabase.io/en/library/transcripts/690327rn-hawaii/) | Viṣṇu Gaura Navamī (11/23) | Viṣṇu Gaura Daśamī (11/24) | Navamī на arunodaya, праздник 26.03; час не установлен |
| 1969-05-01 | Boston | [Nrsimha Caturdasi](https://vedabase.io/en/library/transcripts/690501na-boston/) | Madhusūdana Gaura Caturdaśī (0/28) | Madhusūdana Pūrṇimā (0/29) | Праздник совпал: kṣaya Caturdaśī; на восходе Pūrṇimā |
| 1969-09-05 | Hamburg | [Vyasa-puja conclusion](https://vedabase.io/en/library/transcripts/690905vp-hamburg/) | Hṛṣīkeśa Kṛṣṇa Navamī (4/8) | Hṛṣīkeśa Kṛṣṇa Navamī (4/8) | Числа совпали |
| 1970-02-18 | Los Angeles | [Varaha appearance](https://vedabase.io/en/library/transcripts/700218va-los-angeles/) | Mādhava Gaura Dvādaśī (9/26) | Mādhava Gaura Trayodaśī (9/27) | Hold: праздник GCAL 17.02 |
| 1971-08-29 | London | [Radhastami](https://vedabase.io/en/library/transcripts/710829ra-london/) | Hṛṣīkeśa Gaura Aṣṭamī (4/22) | Hṛṣīkeśa Gaura Aṣṭamī (4/22) | Числа совпали |
| 1971-09-01 | London | [Bhaktivinoda appearance, transcript metadata contradicts filename Sept3](https://vedabase.io/en/library/transcripts/710903ba-london/) · [доп.](https://www.bbtirtha.org/EN/text/1334/8) | Hṛṣīkeśa Gaura Trayodaśī (4/27) | Hṛṣīkeśa Gaura Ekādaśī (4/25) | Hold: заголовок 01.09, файл 03.09, GCAL 03.09 |
| 1972-02-29 | Mayapur | [Gaura Purnima](https://vedabase.io/en/library/transcripts/720229gpmay/) | Govinda Pūrṇimā (10/29) | Govinda Pūrṇimā (10/29) | Числа совпали |
| 1972-09-02 | New Vrindavan | [Vyasa-puja](https://vedabase.io/en/library/transcripts/720902vpnv/) | Hṛṣīkeśa Kṛṣṇa Navamī (4/8) | Hṛṣīkeśa Kṛṣṇa Daśamī (4/9) | Hold: Navamī на восходе 01.09 |
| 1973-08-21 | London | [Janmastami](https://vedabase.io/en/library/transcripts/730821jmlon/) | Hṛṣīkeśa Kṛṣṇa Aṣṭamī (4/7) | Hṛṣīkeśa Kṛṣṇa Aṣṭamī (4/7) | Числа совпали |
| 1973-08-22 | London | [Vyasa-puja](https://vedabase.io/en/library/transcripts/730822vplon/) | Hṛṣīkeśa Kṛṣṇa Navamī (4/8) | Hṛṣīkeśa Kṛṣṇa Navamī (4/8) | Числа совпали |
| 1973-12-13 | Los Angeles | [Bhaktisiddhanta departure observance](https://vedabase.io/en/library/transcripts/731213dbla/) · [доп.](https://www.bbtirtha.org/EN/text/1516) | Nārāyaṇa Kṛṣṇa Caturthī (8/3) | Nārāyaṇa Kṛṣṇa Pañcamī (8/4) | Праздник совпал: kṣaya Caturthī; на восходе Pañcamī |
| 1974-02-11 | Vrindavan | [Bhaktisiddhanta appearance observance](https://vedabase.io/en/library/transcripts/740211bavrn/) · [доп.](https://bbtirtha.org/EN/text/1334) | Govinda Kṛṣṇa Pañcamī (10/4) | Govinda Kṛṣṇa Pañcamī (10/4) | Числа совпали |
| 1974-05-05 | Bombay | [Nrsimha Caturdasi](https://vedabase.io/en/library/transcripts/740505nabom/) | Madhusūdana Gaura Caturdaśī (0/28) | Madhusūdana Gaura Caturdaśī (0/28) | Числа совпали |
| 1974-08-11 | Vrindavan | [Janmastami, transcript dated Aug11](https://vedabase.io/en/library/transcripts/740811bgvrn/) | Hṛṣīkeśa Kṛṣṇa Aṣṭamī (4/7) | Hṛṣīkeśa Kṛṣṇa Aṣṭamī (4/7) | Числа совпали |
| 1974-09-23 | Calcutta | [Radhastami](https://vedabase.io/en/library/transcripts/740923bgcal/) | Hṛṣīkeśa Gaura Aṣṭamī (4/22) | Hṛṣīkeśa Gaura Aṣṭamī (4/22) | Числа совпали |
| 1975-03-02 | Atlanta | [Bhaktisiddhanta appearance observance](https://vedabase.io/en/library/transcripts/750302baatl/) · [доп.](https://bbtirtha.org/EN/text/1334) | Govinda Kṛṣṇa Pañcamī (10/4) | Govinda Kṛṣṇa Ṣaṣṭhī (10/5) | Hold: GCAL праздник 01.03 |
| 1975-12-22 | Bombay | [Bhaktisiddhanta departure observance](https://vedabase.io/en/library/transcripts/751222dbbom/) · [доп.](https://www.bbtirtha.org/EN/text/1516) | Nārāyaṇa Kṛṣṇa Caturthī (8/3) | Nārāyaṇa Kṛṣṇa Caturthī (8/3) | Числа совпали |
| 1976-02-21 | Mayapur | [Bhaktisiddhanta appearance observance](https://vedabase.io/en/library/transcripts/760221bamay/) · [доп.](https://bbtirtha.org/EN/text/1334) | Govinda Kṛṣṇa Pañcamī (10/4) | Govinda Kṛṣṇa Saptamī (10/6) | Hold: GCAL праздник 20.02 |
| 1976-08-19 | Hyderabad | [Vyasa-puja](https://vedabase.io/en/library/transcripts/760819vphyd/) | Hṛṣīkeśa Kṛṣṇa Navamī (4/8) | Hṛṣīkeśa Kṛṣṇa Navamī (4/8) | Числа совпали |
| 1976-12-10 | Hyderabad | [Bhaktisiddhanta departure observance](https://vedabase.io/en/library/transcripts/761210dbhyd/) · [доп.](https://www.bbtirtha.org/EN/text/1516) | Nārāyaṇa Kṛṣṇa Caturthī (8/3) | Nārāyaṇa Kṛṣṇa Caturthī (8/3) | Числа совпали |
| 1977-01-31 | Bhubaneswar | [Varaha Dvadasi](https://vedabase.io/en/library/transcripts/770131vabhu/) | Mādhava Gaura Dvādaśī (9/26) | Mādhava Gaura Ekādaśī (9/25) | Dvādaśī к закату, GCAL праздник 01.02; час не установлен |
| 1977-02-02 | Bhubaneswar | [Nityananda Trayodasi](https://vedabase.io/en/library/transcripts/770202nabhu/) | Mādhava Gaura Trayodaśī (9/27) | Mādhava Gaura Trayodaśī (9/27) | Числа совпали |
| 1977-02-08 | Mayapur | [Bhaktisiddhanta appearance observance](https://vedabase.io/en/library/transcripts/770208bamay/) · [доп.](https://bbtirtha.org/EN/text/1334) | Govinda Kṛṣṇa Pañcamī (10/4) | Govinda Kṛṣṇa Pañcamī (10/4) | Числа совпали |
| 1977-11-14 | Vrindavan | [Prabhupada departure, 19:30](https://vedabase.io/en/library/spl/2/55/) · [доп.](https://www.drikpanchang.com/iskcon/acharya/prabhupada/shrila-prabhupada-disappearance.html?year=1971) | Dāmodara Gaura Caturthī (6/18) | Dāmodara Gaura Caturthī (6/18) | Числа и момент 19:30 совпали; 02:07–22:52 IST |

## Доп. соседние дни (не дополнительные источники)
- 1936-12-31, Calcutta: Nārāyaṇa Kṛṣṇa Caturthī (8/3); Srila Bhaktisiddhanta Sarasvati Thakura -- Disappearance.
- 1966-09-21, New York City: Hṛṣīkeśa Gaura Aṣṭamī (4/22); Radhastami: Appearance of Srimati Radharani.
- 1966-09-22, New York City: Hṛṣīkeśa Gaura Navamī (4/23).
- 1968-08-31, Montreal: Hṛṣīkeśa Gaura Aṣṭamī (4/22); Radhastami: Appearance of Srimati Radharani.
- 1969-03-26, Honolulu: Viṣṇu Gaura Navamī (11/23); Rama Navami: Appearance of Lord Sri Ramacandra.
- 1970-02-17, Los Angeles: Mādhava Gaura Dvādaśī (9/26); Varaha Dvadasi: Appearance of Lord Varahadeva.
- 1971-09-03, London: Hṛṣīkeśa Gaura Trayodaśī (4/27); Srila Bhaktivinoda Thakura -- Appearance.
- 1972-09-01, New Vrindavan: Hṛṣīkeśa Kṛṣṇa Navamī (4/8).
- 1975-03-01, Atlanta: Govinda Kṛṣṇa Pañcamī (10/4); Srila Bhaktisiddhanta Sarasvati Thakura -- Appearance; Sri Purusottama Das Thakura -- Disappearance; Ksaya tithi: Caturthi -- 28 Feb 10:20 to 1 Mar 07:38 (DST).
- 1976-02-19, Mayapur: Govinda Kṛṣṇa Caturthī (10/3).
- 1976-02-20, Mayapur: Govinda Kṛṣṇa Pañcamī (10/4); Srila Bhaktisiddhanta Sarasvati Thakura -- Appearance; Sri Purusottama Das Thakura -- Disappearance.
- 1977-02-01, Bhubaneswar: Mādhava Gaura Dvādaśī (9/26); Varaha Dvadasi: Appearance of Lord Varahadeva.
Открытые противоречия не исправлять переносом даты: 1966-09-22/23, 1970-02-18, 1971-09-01/03, 1972-09-02, 1975-03-02, 1976-02-21, месяц 1874 и момент 1937. 2 kṣaya случая совпали по дню праздника, но не титхи на восходе. Остальные arunodaya/sunset доказывают близость границы, не момент лекции. Требуется редакторская проверка, прежде чем связывать спорные даты с рассчитанной титхи.

## Воспроизводимость
`python3 -B scripts/gcal/test_local_engine.py` — 5/5; `python3 -B scripts/gcal/check_historical_controls.py` повторяет 37 контролей, 12 соседних, 3 времени, 6 JDN assertions, 24/1/12. Fixture не источник сайта; только метаданные и ссылки. Скрипт использует проверенный локальный GCAL, stdout, не пишет фиды, не вызывает сеть, не меняет движок. IANA 2026c обязательна в этом воспроизведении; другая версия — явный отказ. Ни одна production запись/лендинг не изменены.

Координаты и происхождение:
- Vrindavan: 27.565, 77.6593; Asia/Kolkata; vaisnava-locations.json: Vrindavan [India]
- Mayapur: 23.4248, 88.3882; Asia/Kolkata; vaisnava-locations.json: Mayapur [India]
- Puri: 19.7982, 85.8249; Asia/Kolkata; vaisnava-locations.json: Puri [India]
- London: 51.5085, -0.1257; Europe/London; vaisnava-locations.json: London [United Kingdom]
- Calcutta: 22.5626, 88.363; Asia/Kolkata; vaisnava-locations.json: Calcutta [India]
- Bombay: 19.0728, 72.8826; Asia/Kolkata; vaisnava-locations.json: Bombay [India]
- Hyderabad: 17.384, 78.4564; Asia/Kolkata; vaisnava-locations.json: Hyderabad [India]
- Montreal: 45.5088, -73.5878; America/Toronto; vaisnava-locations.json: Montreal [Canada]
- Atlanta: 33.749, -84.388; America/New_York; vaisnava-locations.json: Atlanta [United States of America]
- Boston: 42.3584, -71.0598; America/New_York; vaisnava-locations.json: Boston [United States of America]
- Honolulu: 21.3069, -157.8583; Pacific/Honolulu; vaisnava-locations.json: Honolulu [United States of America]
- Los Angeles: 34.0522, -118.2437; America/Los_Angeles; vaisnava-locations.json: Los Angeles [United States of America]
- New York City: 40.7143, -74.006; America/New_York; vaisnava-locations.json: New York City [United States of America]
- Seattle: 47.6062, -122.3321; America/Los_Angeles; vaisnava-locations.json: Seattle [United States of America]
- Hamburg: 53.549999, 10; Europe/Berlin; gcal/hamburg-germany.json (coords); city IANA Europe/Berlin
- Bhubaneswar: 20.2724, 85.8339; Asia/Kolkata; https://www.getty.edu/vow/TGNFullDisplay?english=Y&find=new+york+city&nation=United+States&place=&subjectid=1074816
- Birnagar (Ula): 23.247777777777777, 88.5611111111111; Asia/Kolkata; https://sudawb.org/uploads/digitaldoc/PMAY/DPR/BIRNAGAR%202019-2020/CP_01.pdf#page=6
- New Vrindavan: 39.940631, -80.621745; America/New_York; https://www.topoquest.com/place/west-virginia/populated-place/new-vrindaban/1717344 (GNIS derivative; not exact temple spot)

Следующий шаг — согласовать историческую календарную систему и точность с Claude, затем единая база events. Не распространять выборку до 2100/на весь мир автоматически.

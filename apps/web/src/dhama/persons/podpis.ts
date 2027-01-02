/* Короткая подпись источника (В87). Под текстом стоит одно короткое имя источника, в одну строку на iPhone: книга, журнал, письмо, лекция с её датой.
   Том, глава, выпуск, место, составитель и пояснения стоят в окне по нажатию (data-ref, landing.client.js). Писания остаются полными: писание, часть, глава, стих.
   Правило берётся по английской строке, первое подходящее; без своего правила остаётся первая часть строки. Слишком длинная подпись останавливает сборку. */
export const LONGEST = { ru: 36, en: 40 } as const;
const SCRIPTURE = /Caitanya-caritāmṛta|Bhāgavatam|Bhagavad-gītā|māhātmya|Maṅgala|saṁhitā|-bhāgavata(?!\p{L})|[Pp]añcarātra|dīpikā|-līlā(?!\p{L})|-khaṇḍa|Canto|Upaniṣad|^[Cc]hapters? \d|^[Vv]erses? \d|^[Tt]exts? \d/u;
const SPOKEN = /^(Lecture|Conversation|Room conversation|Morning walk|Letter|Talk|Address)/;
type Pair = { en: string; ru: string };
const RULES: [RegExp, Pair][] = [
  [/Prabhupāda-līlāmṛta/, { en: "Śrīla Prabhupāda-līlāmṛta", ru: "«Шрила Прабхупада-лиламрита»" }],
  [/Svalikhita-jīvanī|^the autobiography of Śrīla Bhaktivinoda/i, { en: "Svalikhita-jīvanī", ru: "«Свалкхита-дживани»" }],
  [/Śrī Bhaktisiddhānta Vaibhava/, { en: "Śrī Bhaktisiddhānta Vaibhava", ru: "«Шри Бхактисиддханта Вайбхава»" }],
  [/My Master and His Teachings/, { en: "“My Master and His Teachings”", ru: "«Мой учитель и его наставления»" }],
  [/Nitya-dharma-sūryodaya/, { en: "“Nitya-dharma-sūryodaya”", ru: "«Нитья-дхарма-сурьодая»" }],
  [/Sajjana-toṣaṇī/, { en: "Sajjana-toṣaṇī", ru: "«Саджджана-тошани»" }],
  [/Back to Godhead/, { en: "Back to Godhead", ru: "«Back to Godhead»" }],
  [/^Paramaguru Śrī Gaurakiśora/, { en: "Paramaguru Śrī Gaurakiśora", ru: "«Парамагуру Шри Гаура Кишора»" }],
  [/Amrita Bazar Patrika/, { en: "Amrita Bazar Patrika", ru: "«Амрита Базар Патрика»" }],
  [/^Gītāvalī/, { en: "Gītāvalī", ru: "«Гитавали»" }],
  [/^Bhaktivinoda-vāṇī-vaibhava/, { en: "Bhaktivinoda-vāṇī-vaibhava", ru: "«Бхактивинода-вани-вайбхава»" }],
  [/A Literary History of India/, { en: "A Literary History of India", ru: "«A Literary History of India»" }],
  [/Journal of the Royal Asiatic Society/, { en: "Royal Asiatic Society", ru: "Королевское Азиатское общество" }],
  [/His Life and Associates/, { en: "Śrī Caitanya: His Life and Associates", ru: "«Шри Чайтанья: Его жизнь и спутники»" }],
  [/The Disappearance of Śrīla Bhaktivinoda/, { en: "Harikṛpā Dāsa", ru: "Харикрипа дас" }],
  [/Rai Ramananda/, { en: "Rai Ramananda", ru: "«Рай Рамананда»" }],
  [/“The Bhagavat”/, { en: "Speech “The Bhagavat”", ru: "Речь «The Bhagavat»" }],
  [/Kothāya go premamayi/, { en: "“Kothāya go premamayi”", ru: "Песня «Котхая го премамайи»" }],
  [/samādhi of Haridāsa/, { en: "Lines at the samādhi of Haridāsa", ru: "Строфы у самадхи Харидаса" }],
  [/^Farewell message/, { en: "Farewell message to the disciples", ru: "Прощальное послание ученикам" }],
  [/account of Kartik Chandra Prabhu/, { en: "Account of those who were there", ru: "Рассказ участников событий" }],
  [/srimayapurdhama\.com/, { en: "srimayapurdhama.com", ru: "srimayapurdhama.com" }],
  [/calendar of the GBC/, { en: "Vaiṣṇava calendar of the GBC", ru: "Вайшнавский календарь ИСККОН" }],
  [/chronologies of the Gauḍīya/, { en: "Chronologies of the Gauḍīya Maṭhas", ru: "Хронологии Гаудия Матхов" }],
  [/David J\. Exley/, { en: "Letter to David J. Exley", ru: "Письмо Дэвиду Дж. Эксли" }],
  [/[Ii]nitiation record/, { en: "Initiation record", ru: "Запись посвящения" }],
  [/^Offering to Śrīla Prabhupāda/, { en: "Offering to Śrīla Prabhupāda", ru: "Подношение Шриле Прабхупаде" }],
  [/51st anniversary of sannyāsa/, { en: "Address, September 14, 2021", ru: "Речь 14 сентября 2021 года" }],
  [/^(The )?[Oo]fficial (web)?site/, { en: "Official website", ru: "Официальный сайт" }],
];
const DATE: Record<"ru" | "en", RegExp> = { ru: /(\d{1,2} [а-я]+ \d{4} года)/, en: /([A-Z][a-z]+ \d{1,2}, \d{4})/ };
const cut = (s: string) => s.split(/\n| · /)[0];
export const scripture = (en: string): boolean => SCRIPTURE.test(en) && !SPOKEN.test(en);
/** full — строка источника как в записи; en — она же по-английски. Возвращает короткую подпись или саму строку, если это писание. */
export const brief = (en: string, full: string, lang: "ru" | "en"): string => {
  if (scripture(en)) return full;
  const hit = RULES.find(([re]) => re.test(en)); let s: string;
  if (/^Lecture/.test(en)) { const d = DATE[lang].exec(full); s = d ? (lang === "ru" ? `Лекция ${d[1]}` : `Lecture, ${d[1]}`) : cut(full); }
  else if (hit) s = hit[1][lang];
  else { s = cut(full); if (s.length > LONGEST[lang]) s = s.split(/, (?=\d|том|глава|volume|chapter|[А-ЯA-Z][а-яa-z]+, )/)[0]; }
  s = s.replace(/^\p{Ll}/u, (x) => (/^\S+\.(com|org|net)/.test(s) ? x : x.toUpperCase()));
  if (s.length > LONGEST[lang]) throw new Error(`подпись источника длиннее строки (В87), ${s.length} знаков: «${s}». Короткое имя ставится в persons/podpis.ts`);
  return s;
};

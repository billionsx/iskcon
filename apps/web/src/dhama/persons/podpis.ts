/* Короткая подпись источника (В87). Под текстом стоит одно короткое имя источника, в одну строку на iPhone: книга, журнал, письмо, лекция с её датой.
   Том, глава, выпуск, место, составитель и пояснения стоят в окне по нажатию (data-ref, landing.client.js). Писания остаются полными: писание, часть, глава, стих.
   Правило берётся по английской строке, первое подходящее; без своего правила остаётся первая часть строки. Слишком длинная подпись останавливает сборку. */
export const LONGEST = { ru: 36, en: 40 } as const;
const SCRIPTURE = /Caitanya-caritāmṛta|Bhāgavatam|Bhagavad-gītā|māhātmya|Maṅgala|saṁhitā|-bhāgavata(?!\p{L})|[Pp]añcarātra|dīpikā|-līlā(?!\p{L})|-khaṇḍa|Canto|Upaniṣad|^[Cc]hapters? \d|^[Vv]erses? \d|^[Tt]exts? \d/u;
const SPOKEN = /^(Lecture|Conversation|Room conversation|Morning walk|Letter|Talk|Address)/;
type Pair = [en: string, ru: string];
const RULES: [RegExp, Pair][] = [
  [/Prabhupāda-līlāmṛta/, ["Śrīla Prabhupāda-līlāmṛta", "«Шрила Прабхупада-лиламрита»"]],
  [/Svalikhita-jīvanī|^the autobiography of Śrīla Bhaktivinoda/i, ["Svalikhita-jīvanī", "«Свалкхита-дживани»"]],
  [/Śrī Bhaktisiddhānta Vaibhava/, ["Śrī Bhaktisiddhānta Vaibhava", "«Шри Бхактисиддханта Вайбхава»"]],
  [/My Master and His Teachings/, ["“My Master and His Teachings”", "«Мой учитель и его наставления»"]],
  [/Nitya-dharma-sūryodaya/, ["“Nitya-dharma-sūryodaya”", "«Нитья-дхарма-сурьодая»"]],
  [/Sajjana-toṣaṇī/, ["Sajjana-toṣaṇī", "«Саджджана-тошани»"]],
  [/Back to Godhead/, ["Back to Godhead", "«Back to Godhead»"]],
  [/^Paramaguru Śrī Gaurakiśora/, ["Paramaguru Śrī Gaurakiśora", "«Парамагуру Шри Гаура Кишора»"]],
  [/Amrita Bazar Patrika/, ["Amrita Bazar Patrika", "«Амрита Базар Патрика»"]],
  [/^Gītāvalī/, ["Gītāvalī", "«Гитавали»"]],
  [/^Bhaktivinoda-vāṇī-vaibhava/, ["Bhaktivinoda-vāṇī-vaibhava", "«Бхактивинода-вани-вайбхава»"]],
  [/A Literary History of India/, ["A Literary History of India", "«A Literary History of India»"]],
  [/Journal of the Royal Asiatic Society/, ["Royal Asiatic Society", "Королевское Азиатское общество"]],
  [/His Life and Associates/, ["Śrī Caitanya: His Life and Associates", "«Шри Чайтанья: Его жизнь и спутники»"]],
  [/The Disappearance of Śrīla Bhaktivinoda/, ["Harikṛpā Dāsa", "Харикрипа дас"]],
  [/Rai Ramananda/, ["Rai Ramananda", "«Рай Рамананда»"]],
  [/“The Bhagavat”/, ["Speech “The Bhagavat”", "Речь «The Bhagavat»"]],
  [/Kothāya go premamayi/, ["“Kothāya go premamayi”", "Песня «Котхая го премамайи»"]],
  [/samādhi of Haridāsa/, ["Lines at the samādhi of Haridāsa", "Строфы у самадхи Харидаса"]],
  [/^Farewell message/, ["Farewell message to the disciples", "Прощальное послание ученикам"]],
  [/account of Kartik Chandra Prabhu/, ["Account of those who were there", "Рассказ участников событий"]],
  [/srimayapurdhama\.com/, ["srimayapurdhama.com", "srimayapurdhama.com"]],
  [/calendar of the GBC/, ["Vaiṣṇava calendar of the GBC", "Вайшнавский календарь ИСККОН"]],
  [/chronologies of the Gauḍīya/, ["Chronologies of the Gauḍīya Maṭhas", "Хронологии Гаудия Матхов"]],
  [/David J\. Exley/, ["Letter to David J. Exley", "Письмо Дэвиду Дж. Эксли"]],
  [/[Ii]nitiation record/, ["Initiation record", "Запись посвящения"]],
  [/^Offering to Śrīla Prabhupāda/, ["Offering to Śrīla Prabhupāda", "Подношение Шриле Прабхупаде"]],
  [/51st anniversary of sannyāsa/, ["Address, September 14, 2021", "Речь 14 сентября 2021 года"]],
  [/^(The )?[Oo]fficial (web)?site/, ["Official website", "Официальный сайт"]],
];
const DATE: Record<"ru" | "en", RegExp> = { ru: /(\d{1,2} [а-я]+ \d{4} года)/, en: /([A-Z][a-z]+ \d{1,2}, \d{4})/ };
const cut = (s: string) => s.split(/\n| · /)[0];
export const scripture = (en: string): boolean => SCRIPTURE.test(en) && !SPOKEN.test(en);
/** full — строка источника как в записи; en — она же по-английски. Возвращает короткую подпись или саму строку, если это писание. */
export const brief = (en: string, full: string, lang: "ru" | "en"): string => {
  if (scripture(en)) return full;
  const hit = RULES.find(([re]) => re.test(en)); let s: string;
  if (/^Lecture/.test(en)) { const d = DATE[lang].exec(full); s = d ? (lang === "ru" ? `Лекция ${d[1]}` : `Lecture, ${d[1]}`) : cut(full); }
  else if (hit) s = hit[1][lang === "ru" ? 1 : 0];
  else { s = cut(full); if (s.length > LONGEST[lang]) s = s.split(/, (?=\d|том|глава|volume|chapter|[А-ЯA-Z][а-яa-z]+, )/)[0]; }
  s = s.replace(/^\p{Ll}/u, (x) => (/^\S+\.(com|org|net)/.test(s) ? x : x.toUpperCase()));
  if (s.length > LONGEST[lang]) throw new Error(`подпись источника длиннее строки (В87), ${s.length} знаков: «${s}». Короткое имя ставится в persons/podpis.ts`);
  return s;
};

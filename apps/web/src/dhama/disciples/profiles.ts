import { profilesDhama } from "./profiles-dhama";
import { profiles1973to1975 } from "./profiles-1973-1975";
import { profiles1976 } from "./profiles-1976";
import { profiles1977 } from "./profiles-1977";
import { profiles1969to1971 } from "./profiles-1969-1971";
import { profiles1972 } from "./profiles-1972";
import { profiles1968 } from "./profiles-1968";
import { profiles1967 } from "./profiles-1967";
import type { Lang } from "../langs";

export const words = (en: string, ru: string, hi: string, bn: string) => ({ en, ru, hi, bn });
const labels = {
  birth: words("Appearance", "Явление", "आविर्भाव", "আবির্ভাব"),
  departure: words("Departure", "Уход", "तिरोभाव", "তিরোভাব"),
  service: words("Service", "Служение", "सेवा", "সেবা"),
  book: words("Book", "Книга", "पुस्तक", "গ্রন্থ"),
  laterSannyasa: words("Sannyāsa (after 1977)", "Санньяса (после 1977 года)", "संन्यास (1977 के बाद)", "সন্ন্যাস (১৯৭৭ সালের পরে)"),
};
export type Source = { title: ReturnType<typeof words>; url: string };
/** Имя статьи стоит в ссылке: у одного человека источников бывает несколько, и «ISKCON News» дважды подряд ничего не говорит. */
const ARTICLES: Record<string, string> = {
  "abhay-charan-tv-series-premieres-in-suriname-in-february-2025": "Abhay Charan TV Series Premieres in Suriname",
  "honoring-his-grace-jayananda-dass-life-of-service": "Honoring His Grace Jayananda Das’s Life of Service",
  "mukunda-goswamis-miracle-on-second-avenue-set-for-june-release": "Mukunda Goswami’s “Miracle on Second Avenue”",
  "the-art-of-teaching-is-available-as-e-book": "“The Art of Teaching” Is Available as E-Book",
  "grand-vedic-style-temple-to-open-in-houston-texas": "Grand Vedic-Style Temple to Open in Houston, Texas",
  "iskcon-pioneer-and-award-winning-author-yamuna-devi-passes-away": "ISKCON Pioneer and Award-Winning Author Yamuna Devi Passes Away",
  "jayananda-thakura-iskcons-first-saint": "Jayananda Thakura: ISKCON’s First Saint",
  "new-book-chasing-rhinos-with-the-swami-by-shyamasundar-das": "New Book “Chasing Rhinos with the Swami”",
  "new-book-vanity-karma-explores-the-meaning-of-life": "New Book “Vanity Karma” Explores the Meaning of Life",
  "prabhupadas-son-brahmananda-das-passes-away": "Prabhupada’s Son, Brahmananda Das, Passes Away",
  "remembering-silavati-devi-dasi": "Remembering Silavati Devi Dasi",
  "remembering-yamuna-devi-dasi": "Remembering Yamuna Devi Dasi",
  "richard-l-thompson-lecture-series-inaugural-event-2": "Richard L. Thompson Lecture Series Inaugural Event",
  "balabhadra-das-a-lifetime-of-loving-and-protecting-cows": "Balabhadra Das: A Lifetime of Loving and Protecting Cows",
  "hh-gopal-krishna-goswami-has-departed-this-world": "HH Gopal Krishna Goswami has Departed this World",
  "ill-build-you-a-temple-the-juhu-story-giriraj-swamis-book-launched": "I’ll Build You a Temple: The Juhu Story – Giriraj Swami’s Book Launched",
  "significant-milestone-reached-in-historic-prabhupada-film-restoration-project": "Significant Milestone Reached in Historic Prabhupada Film Restoration Project",
  "new-book-shares-srila-prabhupadas-instructions-on-health": "New Book Shares Srila Prabhupada’s Instructions on Health",
  "tribhuvanatha-das-remembrance-festival-celebrates-legendary-preacher": "Tribhuvanatha Das Remembrance Festival Celebrates Legendary Preacher",
  "gbc-executive-committee-shares-statement-on-the-sudden-passing-of-hh-badrinarayan-swami": "GBC Executive Committee Shares Statement on the Sudden Passing of HH Badrinarayan Swami",
  "classes-underway-at-mayapurs-deity-worship-academy": "Classes Underway at Mayapur’s Deity Worship Academy",
  "jiva-goswamis-gopala-champu-gets-new-translation": "Jiva Goswami’s Gopala-champu Gets New Translation",
  "pm-modi-honors-jagattarini-dasi-on-radio-broadcast": "PM Modi Honors Jagattarini Dasi on Radio Broadcast",
  "moscow-devotees-celebrate-40th-anniversary-of-prabhupadas-visit": "Moscow Devotees Celebrate 40th Anniversary of Prabhupada’s Visit",
  "iskcon-perth-celebrates-50th-anniversary-of-srila-prabhupadas-historic-visit": "ISKCON Perth Celebrates 50th Anniversary of Srila Prabhupada’s Historic Visit",
  "iskcon-uk-hit-hard-by-covid-19-uk-gbc-exhorts-devotees-to-comply-with-all-government-directives": "ISKCON UK Hit Hard by COVID-19; UK GBC Exhorts Devotees to Comply with All Government Directives",
  "new-prabhupada-biography-comes-for-iskcons-50th": "New Prabhupada Biography Comes for ISKCON’s 50th",
  "the-legacy-of-the-bhaktivedanta-institute-toward-fulfilling-srila-prabhupadas-vision": "Fulfilling Srila Prabhupada’s Vision",
  "prabhupada-seminars-loving-prabhupada-is-easy": "Prabhupada Seminars: “Loving Prabhupada is Easy”",
  "dishes-with-a-difference": "Dishes With a Difference",
  "hari-sauri-retires-bhaktivedanta-research-centre-continues": "Hari Sauri Retires, Bhaktivedanta Research Centre Continues",
  "ananta-shanti-das-prabhupadas-first-russian-disciple-passes-away": "Ananta Shanti Das, Prabhupada’s First Russian Disciple Passes Away",
  "book-review-krishnas-wonderful-form-a-guide-for-the-perplexed-by-krishna-kshetra-swami": "Book Review: “Krishna’s Wonderful Form – A Guide for the Perplexed” by Krishna Kshetra Swami",
  "sanskrit-scholar-gopiparanadhana-dasa-passes-away": "Sanskrit Scholar Gopiparanadhana Dasa Passes Away",
  "remembering-sripada-bhakti-madhava-puri-goswami": "Remembering Śrīpāda Bhakti Mādhava Purī Goswami",
  "beloved-iskcon-guru-and-gbc-member-bhakti-charu-swami-passes-away": "Beloved ISKCON Guru and GBC Member Bhakti Charu Swami Passes Away",
  "rupanuga-dasa-early-disciple-and-iskcon-pioneer-departs": "Rupanuga Dasa, Early Disciple and ISKCON Pioneer, Departs",
};
export const news = (slug: string): Source => {
  const name = ARTICLES[slug];
  if (!name) throw Error("disciples: нет названия статьи " + slug);
  return { title: words(`ISKCON News: ${name}`, `ISKCON News: ${name}`, `इस्कॉन न्यूज़: ${name}`, `ইসকন নিউজ: ${name}`), url: "https://iskconnews.org/" + slug + "/" };
};
export const chapter = (n: number): Source => ({
  title: words("Śrīla Prabhupāda-līlāmṛta, chapter " + n, "Шрила Прабхупада-лиламрита, глава " + n, "श्रील प्रभुपाद-लीलामृत, अध्याय " + n, "শ্রীল প্রভুপাদ-লীলামৃত, অধ্যায় " + n),
  url: "https://vedabase.io/en/library/spl/1/" + n + "/",
});
const mukunda = news("mukunda-goswamis-miracle-on-second-avenue-set-for-june-release");
const brahmananda = news("prabhupadas-son-brahmananda-das-passes-away");
const editors = words("Śrīla Prabhupāda chose him as one of the two editors of Back to Godhead in New York.", "В Нью-Йорке Шрила Прабхупада назначил его одним из двух редакторов журнала «Обратно к Богу».", "न्यूयॉर्क में श्रील प्रभुपाद ने उन्हें बैक टु गॉडहेड पत्रिका के दो सम्पादकों में से एक चुना।", "নিউ ইয়র্কে শ্রীল প্রভুপাদ তাঁকে ব্যাক টু গডহেড পত্রিকার দুই সম্পাদকের একজন হিসেবে মনোনীত করেন।");
type Fact = [keyof typeof labels, Source, ReturnType<typeof words>, date?: string];
export type Profile = [name: string, initiation: string, facts: Fact[]];
// Только опубликованное служение. Разные ученики могут носить одно имя.
const profiles: Profile[] = [
  ["Ācārya Prabhākara", "1953", [["service", chapter(7), words(
    "Śrīla Prabhupāda’s first disciple, he helped organise the League of Devotees in Jhansi and served as its secretary.",
    "Первый ученик Шрилы Прабхупады. Помогал организовать Лигу преданных в Джханси и служил её секретарём.",
    "श्रील प्रभुपाद के पहले शिष्य। उन्होंने झाँसी में लीग ऑफ़ डिवोटीज़ की स्थापना में सहयोग दिया और उसके सचिव के रूप में सेवा की।",
    "শ্রীল প্রভুপাদের প্রথম শিষ্য। তিনি ঝাঁসিতে লিগ অব ডিভোটিজ গড়ে তোলার কাজে সাহায্য করেন এবং তার সচিব হিসেবে সেবা করেন।")]]],
  ["Hayagrīva", "1966-09-09", [["service", chapter(21), editors]]],
  ["Jagannātha", "1966-09-09", [["service", chapter(21), words(
    "He drew Śrīmatī Rādhārāṇī and Kṛṣṇa in pen and ink for the cover of Back to Godhead.",
    "Для обложки журнала «Обратно к Богу» он нарисовал Шримати Радхарани и Кришну пером и тушью.",
    "बैक टु गॉडहेड पत्रिका के आवरण के लिए उन्होंने कलम और स्याही से श्रीमती राधारानी और कृष्ण का चित्र बनाया।",
    "ব্যাক টু গডহেড পত্রিকার প্রচ্ছদের জন্য তিনি কলম আর কালি দিয়ে শ্রীমতী রাধারাণী ও কৃষ্ণের ছবি এঁকেছিলেন।")]]],
  ["Jānakī", "1966-09-09", [["service", mukunda, words(
    "In 1967 she helped open the temple in San Francisco’s Haight-Ashbury district.",
    "В 1967 году она помогла открыть храм в районе Хейт-Эшбери в Сан-Франциско.",
    "1967 में उन्होंने सैन फ़्रांसिस्को के हेट-ऐशबरी इलाके में मन्दिर खोलने में सहयोग दिया।",
    "1967 সালে তিনি সান ফ্রান্সিসকোর হেইট-অ্যাশবেরি এলাকায় মন্দির খুলতে সাহায্য করেন।")]]],
  ["Janārdana", "1966-09-09", [["service", {
    title: words("Śrīla Prabhupāda’s letter to Janārdana", "Письмо Шрилы Прабхупады Джанардане", "जनार्दन को श्रील प्रभुपाद का पत्र", "জনার্দনকে শ্রীল প্রভুপাদের চিঠি"),
    url: "https://vedabase.io/en/library/letters/letter-to-janardana-6/",
  }, words("He organized the Montreal centre under Śrīla Prabhupāda’s guidance.", "Под руководством Шрилы Прабхупады он занимался организацией центра в Монреале.", "श्रील प्रभुपाद के मार्गदर्शन में उन्होंने मॉन्ट्रियल केन्द्र की व्यवस्था सँभाली।", "শ্রীল প্রভুপাদের নির্দেশে তিনি মন্ট্রিয়ল কেন্দ্র গড়ে তোলার কাজ করেন।")]]],
  ["Mukunda", "1966-09-09", [
    ["service", mukunda, words("He helped open the San Francisco temple and establish a centre in London.", "Он помог открыть храм в Сан-Франциско и основать центр в Лондоне.", "उन्होंने सैन फ़्रांसिस्को में मन्दिर और लन्दन में केन्द्र खोलने में सहयोग दिया।", "তিনি সান ফ্রান্সিসকোতে মন্দির ও লন্ডনে কেন্দ্র খুলতে সাহায্য করেন।")],
    ["book", mukunda, words("Miracle on Second Avenue", "Miracle on Second Avenue", "Miracle on Second Avenue", "Miracle on Second Avenue")],
  ]],
  ["Rāyarāma", "1966-09-09", [["service", chapter(21), editors]]],
  ["Acyutānanda", "1966-09-23", [["service", chapter(23), words(
    "He took charge of the kitchen at the New York temple.", "Он отвечал за кухню нью-йоркского храма.", "उन्होंने न्यूयॉर्क मन्दिर की रसोई का दायित्व सँभाला।", "নিউ ইয়র্ক মন্দিরের রান্নাঘরের দায়িত্ব তিনি নিয়েছিলেন।")]]],
  ["Brahmānanda", "1966-09-23", [
    ["birth", brahmananda, words("Upper Manhattan, New York", "Верхний Манхэттен, Нью-Йорк", "अपर मैनहैटन, न्यूयॉर्क", "আপার ম্যানহাটন, নিউ ইয়র্ক"), "1943-07-14"],
    ["departure", brahmananda, words("Vṛndāvana, India", "Вриндаван, Индия", "वृन्दावन, भारत", "বৃন্দাবন, ভারত"), "2015-06-07"],
    ["service", brahmananda, words("The first president of the New York temple, he helped publish Bhagavad-gītā As It Is in 1968.", "Первый президент нью-йоркского храма. В 1968 году помог издать «Бхагавад-гиту как она есть».", "वे न्यूयॉर्क मन्दिर के पहले अध्यक्ष थे। 1968 में उन्होंने भगवद्गीता यथारूप के प्रकाशन में सहयोग दिया।", "তিনি নিউ ইয়র্ক মন্দিরের প্রথম অধ্যক্ষ ছিলেন। 1968 সালে তিনি ভগবদ্গীতা যথাযথ প্রকাশে সাহায্য করেন।")],
  ]],
  ["Satsvarūpa", "1966-09-23", [
    ["service", chapter(23), words("He served as secretary of the New York temple.", "Он служил секретарём нью-йоркского храма.", "उन्होंने न्यूयॉर्क मन्दिर के सचिव के रूप में सेवा की।", "তিনি নিউ ইয়র্ক মন্দিরের সম্পাদক হিসেবে সেবা করেন।")],
    ["book", news("abhay-charan-tv-series-premieres-in-suriname-in-february-2025"), words("Śrīla Prabhupāda-līlāmṛta", "Шрила Прабхупада-лиламрита", "श्रील प्रभुपाद-लीलामृत", "শ্রীল প্রভুপাদ-লীলামৃত")],
  ]],
  ["Gargamuni", "1966-10-23", [["service", chapter(21), words(
    "He found a printing press in Queens for Back to Godhead and helped assemble the magazine.", "Он нашёл в Куинсе печатную машину для журнала «Обратно к Богу» и участвовал в сборке номеров.", "उन्होंने बैक टु गॉडहेड के लिए क्वीन्स में छपाई की मशीन ढूँढ़ी और पत्रिका की प्रतियाँ तैयार करने में हाथ बँटाया।", "তিনি ব্যাক টু গডহেডের জন্য কুইন্সে ছাপার যন্ত্র খুঁজে পান এবং পত্রিকার কপি তৈরিতে সাহায্য করেন।")]]],
  ["Rūpānuga", "1966-10", [
    ["departure", news("rupanuga-dasa-early-disciple-and-iskcon-pioneer-departs"), words("September 3, 2026", "3 сентября 2026 года", "3 सितंबर 2026", "3 সেপ্টেম্বর 2026")],
    ["service", chapter(29), words(
    "He taught a course in Kṛṣṇa yoga for credit at the State University of New York at Buffalo.", "В Университете штата Нью-Йорк в Буффало он вёл зачётный курс кришна-йоги.", "उन्होंने बफ़ेलो में न्यूयॉर्क राज्य विश्वविद्यालय में कृष्ण योग का पाठ्यक्रम पढ़ाया, जिसके लिए विद्यार्थियों को क्रेडिट मिलते थे।", "তিনি বাফেলোর স্টেট ইউনিভার্সিটি অব নিউ ইয়র্কে কৃষ্ণযোগের একটি কোর্স পড়াতেন। ওই কোর্সে শিক্ষার্থীরা ক্রেডিট পেতেন।")]]],
  ["Yadurāṇī", "1966-10", [["service", {
    title: words("Conversation with Yadurāṇī", "Беседа с Ядурани", "यदुराणी से वार्तालाप", "যদুরাণীর সঙ্গে কথোপকথন"),
    url: "https://vedabase.io/en/library/transcripts/720704r2ny/",
  }, words("She consulted Śrīla Prabhupāda about how to depict Brahmā and Śiva in paintings.", "Она обсуждала со Шрилой Прабхупадой, как изображать на картинах Брахму и Шиву.", "उन्होंने श्रील प्रभुपाद से पूछा कि चित्रों में ब्रह्मा और शिव को कैसे दर्शाएँ।", "তিনি শ্রীল প্রভুপাদের কাছে জানতে চান, ছবিতে ব্রহ্মা ও শিবকে কীভাবে আঁকা উচিত।")]]],
];

const DHAMA_SOURCES = new Set(["https://wavesofdevotion.com/about/dhanurdhara-swami/","https://btg.krishna.com/a-texas-sized-temple-with-room-to-grow/","https://iskconsannyasa.com/departed-sannyasis","https://prabhupadavani.org/bio/transcendental-diary/volume-1/chapter-9/","https://tulasiseva.com/bhakti-visrambha-madhava-swami/"]);
export function profilesFor(people: [string, string, string, string, ...unknown[]][], lang: Lang) {
  const cards: Record<number, { label: string; value: string; date?: string; source: string; url: string }[]> = {};
  for (const [name, date, facts] of [...profiles, ...profiles1967(), ...profiles1968(), ...profiles1969to1971(), ...profiles1972(), ...profiles1973to1975(), ...profiles1976(), ...profiles1977(), ...profilesDhama()]) {
    const matches = people.flatMap(([en, , , initiation], i) => en === name && initiation === date ? [i] : []);
    const index = matches[0];
    if (matches.length !== 1 || cards[index]) throw new Error(`disciples: проверьте имя и посвящение: ${name}, ${date}`);
    cards[index] = facts.map(([kind, ref, text, day]) => {
      if (!text[lang]?.trim() || !ref.title[lang]?.trim() || (!/^https:\/\/(vedabase\.io|iskconnews\.org|www\.jayapatakaswami\.com|gbc\.iskcon\.org|iskconroorkee\.in|www\.radhanathswami\.com|gopaljiu\.org|srimayapurdhama\.com)\//.test(ref.url) && !DHAMA_SOURCES.has(ref.url)))
        throw new Error(`disciples: нет текста или источника: ${name}, ${lang}, ${kind}`);
      if (day && new Date(day).toISOString().slice(0, 10) !== day) throw new Error(`disciples: неверная дата: ${name}, ${day}`);
      return { label: labels[kind][lang], value: text[lang], date: day, source: ref.title[lang], url: ref.url };
    });
  }
  return cards;
}


/**
 * Единая система связей mahabhava.com: какие сущности есть на сайте и как они связаны. Слово владельца 02.01.2027: «Ты должен расширить это… Ты понимаешь,
 * что с чем должно быть связано… Как это все хранится в базах данных. И как работает поиск». Закон целиком: docs/dhama/svyazi.md.
 *
 * Здесь только словарь: виды сущностей и виды связей с именами в обе стороны. Данные остаются в своих источниках (файлы сайта и таблицы базы), сборка
 * tools/graph/build.ts приводит их к одной сводке, tools/graph/load.py кладёт сводку в таблицы g_* той же базы D1, find.ts по ней ищет и показывает связи.
 * Новый вид или связь: строка здесь. Имена видны на странице поиска на английском и русском.
 */
export type Pair = readonly [en: string, ru: string];

/** Вид сущности. tab — вкладка поиска, word — слова, по которым вид узнаётся в запросе («фото Вриндаван 1975»). */
export interface KindInfo { one: Pair; many: Pair; tab: Tab; word: string }
export type Tab = "person" | "photo" | "event" | "place" | "book" | "text" | "video" | "audio" | "page" | "more";
export const KINDS = {
  person: { one: ["Personality", "Личность"], many: ["Personalities", "Личности"], tab: "person", word: "personality person личность личности" },
  photo: { one: ["Photograph", "Фотография"], many: ["Photographs", "Фотографии"], tab: "photo", word: "photo photos photograph picture фото фотография фотографии снимок снимки" },
  event: { one: ["Event", "Событие"], many: ["Events", "События"], tab: "event", word: "event events событие события" },
  place: { one: ["Place", "Место"], many: ["Places", "Места"], tab: "place", word: "place places место места" },
  center: { one: ["ISKCON center", "Центр ИСККОН"], many: ["ISKCON centers", "Центры ИСККОН"], tab: "place", word: "iskcon center temple искон центр центры храм храмы" },
  book: { one: ["Book", "Книга"], many: ["Books", "Книги"], tab: "book", word: "book books книга книги" },
  work: { one: ["Work", "Труд"], many: ["Works", "Труды"], tab: "book", word: "work works book труд труды сочинение книга" },
  song: { one: ["Prayer or song", "Молитва или песня"], many: ["Prayers and songs", "Молитвы и песни"], tab: "book", word: "song bhajan prayer песня бхаджан молитва" },
  text: { one: ["Text", "Текст"], many: ["Texts", "Тексты"], tab: "text", word: "text verse текст стих" },
  quote: { one: ["Words", "Слова"], many: ["Words", "Слова"], tab: "text", word: "quote words цитата слова" },
  video: { one: ["Video", "Видео"], many: ["Videos", "Видео"], tab: "video", word: "video videos film видео фильм" },
  audio: { one: ["Recording", "Запись"], many: ["Recordings", "Записи"], tab: "audio", word: "audio recording lecture kirtan аудио запись лекция киртан" },
  page: { one: ["Page", "Страница"], many: ["Pages", "Страницы"], tab: "page", word: "page страница" },
  group: { one: ["Community", "Сообщество"], many: ["Communities", "Сообщества"], tab: "more", word: "group matha община матх" },
  thing: { one: ["Object", "Предмет"], many: ["Objects", "Предметы"], tab: "more", word: "object предмет" },
  fact: { one: ["Fact", "Факт"], many: ["Facts", "Факты"], tab: "more", word: "fact факт" },
  recipe: { one: ["Recipe", "Рецепт"], many: ["Recipes", "Рецепты"], tab: "more", word: "recipe prasadam рецепт прасад" },
} as const satisfies Record<string, KindInfo>;
export type Kind = keyof typeof KINDS;
/** Порядок вкладок на странице поиска. */
export const TABS: readonly { id: Tab; name: Pair }[] = [
  { id: "person", name: ["Personalities", "Личности"] }, { id: "place", name: ["Places", "Места"] }, { id: "event", name: ["Events", "События"] },
  { id: "photo", name: ["Photographs", "Фотографии"] }, { id: "video", name: ["Videos", "Видео"] }, { id: "audio", name: ["Recordings", "Записи"] },
  { id: "book", name: ["Books and songs", "Книги и песни"] }, { id: "text", name: ["Texts", "Тексты"] }, { id: "page", name: ["Pages", "Страницы"] }, { id: "more", name: ["More", "Ещё"] },
];
export const kindsOf = (t: Tab): Kind[] => (Object.keys(KINDS) as Kind[]).filter((k) => KINDS[k].tab === t);

/**
 * Связь хранится один раз, в одну сторону: «от» — тот, о ком глагол. out — как она названа в окне того, от кого идёт; back — в окне того, к кому.
 * Имена стоят над списком, поэтому они не спрягаются: «Учителя», «Ученики». Порядок строк — порядок блоков в окне.
 */
export interface RelInfo { out: Pair; back: Pair; /** Обе стороны равны: «брат», «рядом». */ same?: true }
export const RELS = {
  // личность и личность
  "disciple-of": { out: ["Spiritual master", "Духовный учитель"], back: ["Disciples", "Ученики"] },
  "instructed-by": { out: ["Instructing masters", "Наставляющие учителя"], back: ["Received instructions", "Получили наставления"] },
  "follows": { out: ["Before in the paramparā", "Раньше в Парампаре"], back: ["Next in the paramparā", "Дальше в Парампаре"] },
  "met": { out: ["Personal association", "Личное общение"], back: ["Personal association", "Личное общение"], same: true },
  "is-in-krishna-lila": { out: ["In the pastimes of Rādhā and Kṛṣṇa", "В лиле Радхи и Кришны"], back: ["In the pastimes of Gaurāṅga Mahāprabhu", "В лиле Гауранги Махапрабху"] },
  "expansion-of": { out: ["Expansion of", "Экспансия"], back: ["Expansions", "Экспансии"] },
  "avatar-of": { out: ["Avatāra of", "Аватара"], back: ["Avatāras", "Аватары"] },
  "associate-of": { out: ["Companions", "Спутники"], back: ["Companions", "Спутники"], same: true },
  "child-of": { out: ["Parents", "Родители"], back: ["Children", "Дети"] },
  "spouse-of": { out: ["Spouse", "Супруги"], back: ["Spouse", "Супруги"], same: true },
  "sibling-of": { out: ["Brothers and sisters", "Братья и сёстры"], back: ["Brothers and sisters", "Братья и сёстры"], same: true },
  "kin-of": { out: ["Relatives", "Родственники"], back: ["Relatives", "Родственники"], same: true },
  "godbrother-of": { out: ["Godbrothers", "Духовные братья"], back: ["Godbrothers", "Духовные братья"], same: true },
  "near": { out: ["Related", "Рядом"], back: ["Related", "Рядом"], same: true },
  // личность и всё остальное
  "born-at": { out: ["Place of appearance", "Место явления"], back: ["Appeared here", "Здесь явились"] },
  "left-at": { out: ["Place of disappearance", "Место ухода"], back: ["Departed here", "Здесь ушли"] },
  "initiated-at": { out: ["Place of initiation", "Место посвящения"], back: ["Initiated here", "Здесь приняли посвящение"] },
  "was-at": { out: ["Places", "Места"], back: ["Who was here", "Кто здесь был"] },
  "author-of": { out: ["Books and works", "Книги и труды"], back: ["Author", "Автор"] },
  "speaker-of": { out: ["Spoken", "Лекции и рассказы"], back: ["Speaker", "Рассказчик"] },
  "hearer-of": { out: ["Heard", "Что услышано"], back: ["Hearers", "Слушатели"] },
  "appears-in": { out: ["Told of in", "Где рассказано"], back: ["Who is in it", "О ком здесь"] },
  "who": { out: ["Who takes part", "Участники"], back: ["Events", "События"] },
  "shown": { out: ["Who is shown", "Кто на снимке"], back: ["Photographs", "Фотографии"] },
  "made-by": { out: ["Author", "Автор"], back: ["By this author", "Работы автора"] },
  "founded-by": { out: ["Founder", "Основатель"], back: ["Founded", "Что основано"] },
  "offered-to": { out: ["Offered to", "Кому предлагают"], back: ["Favorite dishes", "Любимые блюда"] },
  // место и время
  "at": { out: ["Place", "Место"], back: ["Here", "Что здесь"] },
  "within": { out: ["Part of", "Где находится"], back: ["Inside", "Места внутри"] },
  "same-day": { out: ["The same day", "В тот же день"], back: ["The same day", "В тот же день"], same: true },
  // книги и тексты
  "part-of": { out: ["Part of", "Часть целого"], back: ["Parts", "Части"] },
  "cites": { out: ["Sources", "Источники"], back: ["Quoted in", "Где приведено"] },
  "about": { out: ["About", "О ком и о чём"], back: ["Materials", "Материалы"] },
  "see": { out: ["See also", "Смотрите также"], back: ["See also", "Смотрите также"], same: true },
} as const satisfies Record<string, RelInfo>;
export type Rel = keyof typeof RELS;

/** Надёжность сведения. Ниже первичного источника связь всё равно показывается, но с пометкой. guess в сводку не попадает никогда. */
export const SURE = ["primary", "witness", "secondary", "disputed"] as const;
export type Sure = (typeof SURE)[number];

/** Сущность сводки. */
export interface Node {
  key: string; kind: Kind; type?: string; ru: string; en: string; lineRu?: string; lineEn?: string; href?: string; /** Страница есть только на русском. */ ruOnly?: 1; img?: string;
  date?: string; to?: string; place?: string; lat?: number; lng?: number; rank: number; dhama?: 1; names?: string[]; textRu?: string; textEn?: string; src: string; sure?: Sure;
}
export interface Edge { from: string; rel: Rel; to: string; note?: string; src: string; sure?: Sure }

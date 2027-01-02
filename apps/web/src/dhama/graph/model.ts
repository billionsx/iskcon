/**
 * Единая система связей mahabhava.com: какие сущности есть на сайте и как они связаны. Слово владельца 02.01.2027: «Ты должен расширить это… Ты понимаешь,
 * что с чем должно быть связано… Как это все хранится в базах данных. И как работает поиск». Закон целиком: docs/dhama/svyazi.md.
 *
 * Здесь только словарь: виды сущностей и виды связей с именами в обе стороны. Данные остаются в своих источниках (файлы сайта и таблицы базы), сборка
 * sources.ts приводит их к одной сводке, pack.ts делает из неё указатель, find.ts по нему ищет. Имена видов и связей на двух языках: names.json.
 * Новый вид или связь: строка здесь и имя в names.json. Имена видны на странице поиска на английском и русском.
 */
import names from "./names.json";
export type Pair = readonly [en: string, ru: string];
interface Words { en: string; ru: string }
const pair = (w: Words): Pair => [w.en, w.ru];

/** Вид сущности. tab — вкладка поиска, word — слова, по которым вид узнаётся в запросе («фото Вриндаван 1975»). */
export interface KindInfo { tab: Tab; word: string }
export type Tab = "person" | "photo" | "event" | "place" | "book" | "text" | "video" | "audio" | "page" | "more";
const KIND = {
  person: { tab: "person", word: "personality person личность личности" },
  photo: { tab: "photo", word: "photo photos photograph picture фото фотография фотографии снимок снимки" },
  event: { tab: "event", word: "event events событие события" },
  place: { tab: "place", word: "place places место места" },
  center: { tab: "place", word: "iskcon center temple искон центр центры храм храмы" },
  book: { tab: "book", word: "book books книга книги" },
  work: { tab: "book", word: "work works book труд труды сочинение книга" },
  song: { tab: "book", word: "song bhajan prayer песня бхаджан молитва" },
  text: { tab: "text", word: "text verse текст стих" },
  quote: { tab: "text", word: "quote words цитата слова" },
  video: { tab: "video", word: "video videos film видео фильм" },
  audio: { tab: "audio", word: "audio recording lecture kirtan аудио запись лекция киртан" },
  page: { tab: "page", word: "page страница" },
  group: { tab: "more", word: "group matha община матх" },
  thing: { tab: "more", word: "object предмет" },
  fact: { tab: "more", word: "fact факт" },
  recipe: { tab: "more", word: "recipe prasadam рецепт прасад" },
} as const satisfies Record<string, KindInfo>;
export type Kind = keyof typeof KIND;
export const KINDS = Object.fromEntries((Object.keys(KIND) as Kind[]).map((k) => [k, { ...KIND[k], one: pair(names.kinds[k].one), many: pair(names.kinds[k].many) }])) as unknown as Record<Kind, KindInfo & { one: Pair; many: Pair }>;
/** Порядок вкладок на странице поиска. */
export const TABS: readonly { id: Tab; name: Pair }[] = (["person", "place", "event", "photo", "video", "audio", "book", "text", "page", "more"] as const).map((id) => ({ id, name: pair(names.tabs[id]) }));
export const kindsOf = (t: Tab): Kind[] => (Object.keys(KINDS) as Kind[]).filter((k) => KINDS[k].tab === t);

/**
 * Связь хранится один раз, в одну сторону: «от» — тот, о ком глагол. out — как она названа в окне того, от кого идёт; back — в окне того, к кому.
 * Имена стоят над списком, поэтому они не спрягаются: «Учителя», «Ученики». Порядок строк — порядок блоков в окне.
 */
export interface RelInfo { out: Pair; back: Pair; /** Обе стороны равны: «брат», «рядом». */ same?: true }
const REL = {
  // личность и личность
  "disciple-of": 0,
  "instructed-by": 0,
  "follows": 0,
  "met": 1,
  "is-in-krishna-lila": 0,
  "expansion-of": 0,
  "avatar-of": 0,
  "associate-of": 1,
  "child-of": 0,
  "spouse-of": 1,
  "sibling-of": 1,
  "kin-of": 1,
  "godbrother-of": 1,
  "near": 1,
  // личность и всё остальное
  "born-at": 0,
  "left-at": 0,
  "initiated-at": 0,
  "was-at": 0,
  "author-of": 0,
  "said": 0,
  "speaker-of": 0,
  "hearer-of": 0,
  "appears-in": 0,
  "who": 0,
  "shown": 0,
  "made-by": 0,
  "founded-by": 0,
  "offered-to": 0,
  // место и время
  "at": 0,
  "within": 0,
  "same-day": 1,
  // книги и тексты
  "part-of": 0,
  "cites": 0,
  "about": 0,
  "see": 1,
} as const;
export type Rel = keyof typeof REL;
export const RELS = Object.fromEntries((Object.keys(REL) as Rel[]).map((k) => { const v = names.rels[k] as { out: Words; back?: Words }; return [k, { out: pair(v.out), back: pair(v.back ?? v.out), ...(REL[k] ? { same: true } : {}) }]; })) as unknown as Record<Rel, RelInfo>;

/** Надёжность сведения. Ниже первичного источника связь всё равно показывается, но с пометкой. guess в сводку не попадает никогда. */
export const SURE = ["primary", "witness", "secondary", "disputed"] as const;
export type Sure = (typeof SURE)[number];

/** Сущность сводки. */
export interface Node {
  key: string; kind: Kind; type?: string; /** Сам файл: фильм, запись или снимок в полную величину. Открывается в окне. */ file?: string; ru: string; en: string; lineRu?: string; lineEn?: string; href?: string; /** Страница есть только на русском. */ ruOnly?: 1; img?: string;
  date?: string; to?: string; place?: string; lat?: number; lng?: number; rank: number; dhama?: 1; names?: string[]; textRu?: string; textEn?: string; src: string; sure?: Sure; /** Дата в источнике приблизительная: «около». */ near?: 1;
}
export interface Edge { from: string; rel: Rel; to: string; note?: string; src: string; sure?: Sure }

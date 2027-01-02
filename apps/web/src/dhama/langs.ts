/**
 * Языки сайта. Слово владельца 30.12.2026: «Нам нужно сразу делать весь сайт mahabhava.com и на хинди и на бенгали».
 *
 * Один список на весь сайт: из него берут адреса, переключатель языка, canonical, hreflang и карту сайта презентация, страницы личностей,
 * книга, ученики, труды ачарьев, полки и воркер. Английский стоит в корне, у остальных впереди код языка: /lineage, /ru/lineage, /hi/lineage.
 *
 * CLOSED — страницы, которых на хинди и бенгали ещё нет. Страница открывается на новом языке, когда её строка отсюда ушла: до этого на неё
 * нет ни ссылки в меню, ни пункта в переключателе, ни строки в hreflang. Порядок перевода: CLAUDE.md, раздел «Четыре языка».
 */
import hi from "./menu/words.hi.json";
import bn from "./menu/words.bn.json";
import more from "./menu/words.more.json";

/** Русские оригиналы. Список сверяется со всеми карточками при сборке. */
export const noteSlugs: readonly string[] = [
  "1-10000-ya-chast",
  "attribute-of-bhava",
  "bez-interesa-k-krishne-nevozmozhno-ochistitsya",
  "bhava-i-svarupa",
  "bhavu-mozhno-razvit-cherez",
  "blagosloveniya-dautsya-iz-lubvi",
  "buketi-cvetov-rodnomy",
  "cheto-darpana-marjanam",
  "chistaya-archana",
  "chto-mne-do-vsego-etogo-esli-pryamo-seychas-aindra-baba",
  "darshan-premi",
  "dorogoi-papa",
  "dva-okeana-premi",
  "esli-krishna-vse-je-roditsya-v-vashem-serdce",
  "esli-sadhu-ne-raskrivaet-svoe-serdze",
  "jiva-prema-doya",
  "kakoy-mir-tebya-zhdet",
  "krishna-otvet-pochemu",
  "lichnost",
  "mir-nishhego-sadhu",
  "na-chto-operetsya-esli-net-lubvi-k-krishne",
  "nachni-smotret-v-storony-krishni",
  "namek-na-krishna-lilu",
  "narottam-narottam-narottam",
  "nezapolnyaemaya-toska",
  "opisanie-zhivogo-vrindavana",
  "otkuda-poyavlyaetsya-spontannost",
  "perezhivanie-toski-po-krishne",
  "prabhupada-zhitel-vrindavana",
  "predlagai-svoemy-krishne",
  "predloji-svoe-serdze",
  "prema-devi",
  "puls-dvoih",
  "run-through-the-living-vrindavan",
  "sadhu-povtoryaet-ne-svyatoe-imya",
  "shuddha-tamas-i-serdze-sputnika-krishni",
  "smotri-na-lyubuyu-chast-vraja-kak-na-chast-altarya-krishni",
  "v-storone-prekrasnih-zhiteley-vradja",
  "vechnie-otnoshenia",
  "vi-suschestvuete",
  "vijti-iz-bhadjana-ne-vojdya-v-nego",
  "vitri-slezami",
  "voshischenie-formoi-krishni",
  "vozvraschay-svoe-serdce",
  "vpusti-krishnu-v-serdce",
  "vrajavasi-abhiman",
  "vremenniy-krishna",
  "vremya-poter-i-vremya-lubvi",
  "vstrecha-s-krishnoj-na-svobode",
  "vstrecha-s-shrimati-radharani",
  "vsya-tyazholaya-zhizn-dlya-odnogo-mgnoveniya",
  "ya-skuchau-po-tem-kto-plachet-ot-toski",
  "zhivaya-bhava-v-dhame",
  "zhivoi-altar-v-serdce"
];
export type Lang = "en" | "ru" | "hi" | "bn";
/** Слова на английском и русском; хинди и бенгали к ним лежат в словарях по английской строке. */
export type Pair = readonly [en: string, ru: string];
export interface Tongue { /** Начало адреса. */ prefix: string; /** Для lang и hreflang. */ tag: string; og: string; /** Имя языка на нём самом. */ label: string }
export const LANGS: Record<Lang, Tongue> = {
  en: { prefix: "", tag: "en", og: "en_US", label: "English" },
  ru: { prefix: "/ru", tag: "ru", og: "ru_RU", label: "Русский" },
  hi: { prefix: "/hi", tag: "hi", og: "hi_IN", label: "हिन्दी" },
  bn: { prefix: "/bn", tag: "bn", og: "bn_IN", label: "বাংলা" },
};
export const LANG_LIST: readonly Lang[] = ["en", "ru", "hi", "bn"];
/**
 * Ещё десять вариантов языков. Слово владельца 31.12.2026: «все страницы … существующие и все новые делаются сразу же на 13 языках». Английский, русский,
 * хинди и бенгали стоят на всём сайте, эти открываются по страницам: EARLY называет те, что на них уже есть. Ссылка с такой страницы на ту, которой на её
 * языке ещё нет, ведёт на английскую и подписана по-английски.
 */
export type MoreLang = "es" | "pt-br" | "fr" | "zh-hans" | "zh-hant" | "ja" | "vi" | "ko" | "id" | "ar";
export type AnyLang = Lang | MoreLang;
export const MORE: Record<MoreLang, Tongue> = {
  es: { prefix: "/es", tag: "es", og: "es_ES", label: "Español" }, "pt-br": { prefix: "/pt-br", tag: "pt-BR", og: "pt_BR", label: "Português (Brasil)" }, fr: { prefix: "/fr", tag: "fr", og: "fr_FR", label: "Français" },
  "zh-hans": { prefix: "/zh-hans", tag: "zh-Hans", og: "zh_CN", label: "简体中文" }, "zh-hant": { prefix: "/zh-hant", tag: "zh-Hant", og: "zh_TW", label: "繁體中文" }, ja: { prefix: "/ja", tag: "ja", og: "ja_JP", label: "日本語" },
  vi: { prefix: "/vi", tag: "vi", og: "vi_VN", label: "Tiếng Việt" }, ko: { prefix: "/ko", tag: "ko", og: "ko_KR", label: "한국어" }, id: { prefix: "/id", tag: "id", og: "id_ID", label: "Bahasa Indonesia" }, ar: { prefix: "/ar", tag: "ar", og: "ar_AR", label: "العربية" },
};
export const isMore = (l: string): l is MoreLang => l in MORE;
export const tongueOf = (l: AnyLang): Tongue => (isMore(l) ? MORE[l] : LANGS[l]);
export const ALL_LANGS: readonly AnyLang[] = [...LANG_LIST, ...(Object.keys(MORE) as MoreLang[])];
const EARLY: readonly string[] = ["parampara-chronology", "s-class"];
/** Индийское письмо: своя высота строки, без разрядки и курсива (menu/tongues.css), без склеек русского и английского набора (type.ts). */
export const indic = (l: AnyLang): boolean => l === "hi" || l === "bn";

/** Адреса, которых на хинди и бенгали ещё нет: целиком («disciples») или вместе со всем, что внутри («prabhupada-books/»). «*» закрывает всё. */
const LATER = ["prabhupada-books/", "acharya-books/"] as const;
/** Открыто раньше раздела, в котором стоит: полки ещё закрыты, а страницы трудов двух ачарьев уже есть. */
const READY = ["acharya-books/works"] as const;
/** Полки открыты, а книги на них ещё по-английски: их адреса внутри полки закрыты (library/shelf.build.ts). */
const SHELVES = ["prabhupada-books", "acharya-books"];
/** Лендинги личностей идут на английском и русском (слово владельца 1.01.2027): на хинди и бенгали их адрес ведёт на английскую страницу. */
const PERSONS_2 = ["ramananda-ray", "gauranga", "jayapataka-swami-maharaja", "tovp"] as const;
/** Фотоархив Шрилы Прабхупады: английский и русский. */
const PHOTOS_2 = ["srila-prabhupada/photos"] as const;
/** Аудиозаписи Шрилы Прабхупады (audio/address.ts): на двух языках. */
const AUDIO_2 = ["srila-prabhupada/audio", "srila-prabhupada/audio/"] as const;
/** Поиск по сайту: английский и русский. */
const SEARCH_2 = ["search"] as const;
const CLOSED: Partial<Record<Lang, readonly string[]>> = { hi: [...LATER, ...PERSONS_2, ...PHOTOS_2, ...AUDIO_2, ...SEARCH_2], bn: [...LATER, ...PERSONS_2, ...PHOTOS_2, ...AUDIO_2, ...SEARCH_2] };
/** Открыта ли страница на языке. slug — адрес без языка и без первой черты, «» — главная. */
export const isOpen = (l: AnyLang, slug: string): boolean => slug.startsWith("dasa/") ? l === "ru" : isMore(l) ? EARLY.includes(slug) : SHELVES.includes(slug) || READY.some((x) => (slug + "/").startsWith(x + "/")) || !CLOSED[l]?.some((x) => x === "*" || x === slug || (x.endsWith("/") && (slug + "/").startsWith(x)));
/** Языки, на которых страница открыта. */
export const langsOf = (slug: string): Lang[] => LANG_LIST.filter((l) => isOpen(l, slug));
/** То же вместе с десятью новыми языками. */
export const tonguesOf = (slug: string): AnyLang[] => ALL_LANGS.filter((l) => isOpen(l, slug));
/** Адрес страницы на языке: at("hi", "lineage") → /hi/lineage. */
export const at = (l: AnyLang, slug = "", hash = ""): string => (tongueOf(l).prefix + (slug ? "/" + slug : "") || "/") + (hash ? "#" + hash : "");
/** Ссылка со страницы на языке: пока страницы на нём нет, ведёт на английскую. href — адрес без языка, можно с якорем. */
export const near = (l: AnyLang, href: string): string => { const [path, hash] = href.replace(/^\//, "").split("#"); return at(isOpen(l, path) ? l : "en", path, hash); };
/** Язык и адрес без языка: /hi/lineage → ["hi", "lineage"]. Код новых языков приходит так же; какая страница на нём есть, отвечает isOpen. */
export function langAt(path: string): [Lang, string] {
  const p = path.replace(/^\/+|\/+$/g, ""), k = ALL_LANGS.find((l) => l !== "en" && (p === l || p.startsWith(l + "/"))) as Lang | undefined; return k ? [k, p.slice(k.length + 1)] : ["en", p];
}
/** Месяцы словами: у браузеров и Node они на хинди и бенгали пишутся по-разному, на сайте всегда одинаково. */
export const MONTHS: Partial<Record<Lang, readonly string[]>> = {
  hi: ["जनवरी", "फ़रवरी", "मार्च", "अप्रैल", "मई", "जून", "जुलाई", "अगस्त", "सितंबर", "अक्टूबर", "नवंबर", "दिसंबर"],
  bn: ["জানুয়ারি", "ফেব্রুয়ারি", "মার্চ", "এপ্রিল", "মে", "জুন", "জুলাই", "আগস্ট", "সেপ্টেম্বর", "অক্টোবর", "নভেম্বর", "ডিসেম্বর"],
};
/** Для canonical, hreflang и карты сайта: [код, адрес] на всех языках, где страница открыта. Последний — x-default. */
export const twins = (slug: string): [string, string][] => [...tonguesOf(slug).map((l): [string, string] => [tongueOf(l).tag, at(l, slug)]), ["x-default", at("en", slug)]];

/** Кавычки и конец фразы: «…». — “…” с точкой внутри — “…।” */
const MARKS: Record<Lang, [open: string, close: string, stop: string]> = { en: ["“", "”", "."], ru: ["«", "»", "."], hi: ["“", "”", "।"], bn: ["“", "”", "।"] };
export const opening = (l: Lang): string => MARKS[l][0];
/** Цитата с закрывающей кавычкой и точкой на своём месте: по-русски точка после кавычки, на остальных языках внутри. */
export const closed = (s: string, l: Lang): string => { const t = s.replace(/[.।]$/, ""), stop = /[?!…॥]$/.test(t) ? "" : MARKS[l][2]; return l === "ru" ? `${t}»${stop}` : `${t}${stop}”`; };
export const cited = (s: string, l: Lang): string => opening(l) + closed(l === "ru" ? s : s.replace(/“/g, "‘").replace(/”/g, "’"), l);

const WORDS: Partial<Record<AnyLang, Record<string, string>>> = { hi, bn, ...more };
/** Слово меню, имя или строка о странице на языке. Нет перевода — английское: чего не хватает, показывает tools/dhama/tongues.cjs. */
export const say = (l: AnyLang, w: Pair): string => (l === "en" ? w[0] : l === "ru" ? w[1] : WORDS[l]?.[w[0]] ?? w[0]);

/**
 * Страница каждого труда двух ачарьев и общий список: /acharya-books/works[/<труд>], по-русски /ru/….
 * Слово владельца 29.12.2026: «Также на этих страницах должны быть не только все их произведения открываться отдельно, но и все бхаджаны, труды, статьи и тд».
 * Один список на весь сайт: works.json (ачарья, вид, название, год, адрес, открыт ли текст). Его берут эти страницы и страницы ачарьев (src/dhama/persons).
 * Обвязка страницы (меню, подвал, краски) собрана заранее: works.build.ts. Здесь её середина, отсюда же её берёт воркер.
 */
import data from "./works.json";
import { lead } from "../seo";
import { placeAt } from "../server";
import { HEADS } from "../../dhama/persons/heads";
import { at as addressOf, indic, isOpen, langAt, langsOf, near as nearest, type Lang } from "../../dhama/langs";
import { native } from "../../dhama/translit";
import { aboutOf as nativeAboutOf, saidOf, titleOf, latin } from "./native";
import explanations from "./explanations.ru-en.json";
import { songReading } from "./song";

/** В самом списке трудов два языка; хинди и бенгали даёт native.ts. */
type Pair = Record<"en" | "ru", string>;
type Words = Record<Lang, string>;
export interface Work { id: string; by: string; kind: string; title: Pair; /** Первая строка бхаджана по-русски: стоит в русском списке под звучанием. */ line?: string; about?: Pair; year?: string; date?: Pair; lang?: string[]; in?: string; part?: Pair; ord?: number; end?: boolean; source?: Pair; note?: Pair; href: string; open: boolean; /** Текст стоит на самой странице труда (texts.json). */ text?: boolean }
export const WORKS = (data as unknown as { works: Work[] }).works;
type Explanation = { en: string; ru: string; scope: string; sources: string[] };
const EXPLANATIONS = explanations as Record<string, Explanation>;
// This supplement is explicitly RU/EN. Existing translations and their validation remain untouched.
const editorialAbout = (w: Work, l: Lang): string | undefined => (l === "ru" || l === "en") && !w.about?.[l] ? EXPLANATIONS[w.id]?.[l] : undefined;
const aboutOf = (w: Work, l: Lang): string | undefined => nativeAboutOf(w, l) ?? editorialAbout(w, l);
/** У RU карточки второй заголовок не всегда транслитерация. Эти проверенные
 * английские названия принадлежат трудам с lang=["en"]; индийские названия
 * даже у англоязычных трудов остаются отдельно. Не угадываем язык по ASCII. */
const EN_TITLE = new Set([
  "the-poriade-book-i",
  "the-poriade-book-ii",
  "maths-of-orissa-a-discourse-on-the-muts-in-orri",
  "our-wants",
  "speech-on-gautama",
  "the-bhagavat-its-philosophy-its-ethics-and-its",
  "reflections",
  "thakur-haridas-verses-on-the-samadhi",
  "the-temple-of-jagannatha-at-puri",
  "the-akhras-monasteries-of-puri",
  "the-personality-of-godhead",
  "a-beacon-of-light",
  "to-love-god",
  "the-atibadis-of-orissa",
  "the-marriage-system-of-bengal",
  "review-of-nitya-rupa-samsthapanam",
  "sri-caitanya-mahaprabhu-his-life-and-precepts",
  "the-hindu-idols",
  "the-harmonist-shree-sajjanatoshani",
  "my-guru-puja",
  "shree-brahma-samhita-fifth-chapter",
  "the-vedanta-its-morphology-and-ontology",
  "relative-worlds",
  "a-few-words-on-vedanta",
  "shri-chaitanya-s-teachings",
  "what-should-be-the-true-aim-of-education",
  "harmonist-1930-1",
  "harmonist-1930-2",
  "harmonist-1930-3",
  "harmonist-1930-4",
  "harmonist-letter-1927",
]);
const secondTitleLang = (w: Work) => EN_TITLE.has(w.id) && w.lang?.length === 1 && w.lang[0] === "en" ? "en" : "sa-Latn";
const BY_ID = new Map(WORKS.map((w) => [w.id, w])), ROOT = "/acharya-books/works";
export const isSongPage = (id: string): boolean => BY_ID.get(id)?.kind === "song";

/** Имена ачарьев полностью и адрес страницы каждого. */
export const ACHARYAS: Record<string, { name: Words; slug: string }> = {
  bvt: { name: { en: "Śrīla Saccidānanda Bhaktivinoda Ṭhākura", ru: "Шрила Саччидананда Бхактивинода Тхакур", hi: "श्रील सच्चिदानन्द भक्तिविनोद ठाकुर", bn: "শ্রীল সচ্চিদানন্দ ভক্তিবিনোদ ঠাকুর" }, slug: "bhaktivinoda" },
  bst: { name: { en: "Śrīla Bhaktisiddhānta Sarasvatī Ṭhākura Prabhupāda", ru: "Шрила Бхактисиддханта Сарасвати Тхакур Прабхупада", hi: "श्रील भक्तिसिद्धान्त सरस्वती ठाकुर प्रभुपाद", bn: "শ্রীল ভক্তিসিদ্ধান্ত সরস্বতী ঠাকুর প্রভুপাদ" }, slug: "bhaktisiddhanta" },
  gkdb: { name: { en: "Śrīla Gaura Kiśora dāsa Bābājī Mahārāja", ru: "Шрила Гаура Кишора дас Бабаджи Махарадж", hi: "श्रील गौरकिशोर दास बाबाजी महाराज", bn: "শ্রীল গৌরকিশোর দাস বাবাজী মহারাজ" }, slug: "gaurakishora-das-babaji" },
  jdb: { name: { en: "Śrīla Jagannātha dāsa Bābājī Mahārāja", ru: "Шрила Джаганнатха дас Бабаджи Махарадж", hi: "श्रील जगन्नाथ दास बाबाजी महाराज", bn: "শ্রীল জগন্নাথ দাস বাবাজী মহারাজ" }, slug: "jagannatha-das-babaji" },
};
const shareOf = (by: string, l: Lang) => { const id = HEADS.find((h) => h.slug === ACHARYAS[by].slug)!.id; return indic(l) ? `/share/persons/${id}-${l}.jpg` : `/media/persona/${id}/share-${l}.jpg`; };
/** Ссылка на страницу ачарьи встаёт сама, когда страница открыта. */
const live = (slug?: string) => HEADS.some((h) => h.slug === slug && h.status === "live");
/** Виды: одно слово над названием и имя раздела в списке. Порядок такой же, как в списке. */
export const KINDS: [id: string, one: Words, many: Words][] = [
  ["book", { en: "Book", ru: "Книга", hi: "ग्रन्थ", bn: "গ্রন্থ" }, { en: "Books", ru: "Книги", hi: "ग्रन्थ", bn: "গ্রন্থাবলী" }],
  ["poem", { en: "Poem", ru: "Поэма", hi: "काव्य", bn: "কাব্য" }, { en: "Poems", ru: "Поэмы и стихи", hi: "काव्य और पद्य", bn: "কাব্য ও পদ্য" }],
  ["songs", { en: "Song collection", ru: "Сборник бхаджанов", hi: "भजन-संग्रह", bn: "ভজন-সংগ্রহ" }, { en: "Song collections", ru: "Сборники бхаджанов", hi: "भजन-संग्रह", bn: "ভজন-সংগ্রহ" }],
  ["song", { en: "Bhajan", ru: "Бхаджан", hi: "भजन", bn: "ভজন" }, { en: "Bhajans", ru: "Бхаджаны", hi: "भजन", bn: "ভজন" }],
  ["commentary", { en: "Commentary, translation", ru: "Комментарий, перевод", hi: "टीका, अनुवाद", bn: "টীকা, অনুবাদ" }, { en: "Commentaries and translations", ru: "Комментарии и переводы", hi: "टीकाएँ और अनुवाद", bn: "টীকা ও অনুবাদ" }],
  ["article", { en: "Article", ru: "Статья", hi: "लेख", bn: "প্রবন্ধ" }, { en: "Articles", ru: "Статьи", hi: "लेख", bn: "প্রবন্ধ" }],
  ["speech", { en: "Speech", ru: "Речь", hi: "भाषण", bn: "ভাষণ" }, { en: "Speeches", ru: "Речи", hi: "भाषण", bn: "ভাষণ" }],
  ["letter", { en: "Letter", ru: "Письмо", hi: "पत्र", bn: "পত্র" }, { en: "Letters", ru: "Письма", hi: "पत्र", bn: "পত্রাবলী" }],
  ["journal", { en: "Journal", ru: "Журнал", hi: "पत्रिका", bn: "পত্রিকা" }, { en: "Journals", ru: "Журналы", hi: "पत्रिकाएँ", bn: "পত্রিকা" }],
  ["almanac", { en: "Calendar", ru: "Календарь", hi: "पंजिका", bn: "পঞ্জিকা" }, { en: "Calendar", ru: "Календарь", hi: "पंजिका", bn: "পঞ্জিকা" }],
  ["saying", { en: "Words", ru: "Слова", hi: "वचन", bn: "বাণী" }, { en: "Words written down by others", ru: "Слова, записанные другими", hi: "दूसरों द्वारा लिपिबद्ध वचन", bn: "অন্যের লিপিবদ্ধ বাণী" }],
  ["edition", { en: "In his edition", ru: "В его издании", hi: "उनके संस्करण में", bn: "তাঁর সম্পাদনায়" }, { en: "Works by other authors in his editions", ru: "Труды других авторов в его издании", hi: "उनके संस्करणों में अन्य लेखकों के ग्रन्थ", bn: "তাঁর সম্পাদিত অন্য গ্রন্থকারদের গ্রন্থ" }],
  /* Глава книги: свой адрес и место внутри книги, в общем списке отдельно не стоит. */
  ["chapter", { en: "Chapter", ru: "Глава", hi: "अध्याय", bn: "অধ্যায়" }, { en: "Chapters", ru: "Главы", hi: "अध्याय", bn: "অধ্যায়" }],
];
const LANGS: Record<string, Words> = { bn: { en: "Bengali", ru: "бенгали", hi: "बंगाली", bn: "বাংলা" }, sa: { en: "Sanskrit", ru: "санскрит", hi: "संस्कृत", bn: "সংস্কৃত" }, en: { en: "English", ru: "английский", hi: "अंग्रेज़ी", bn: "ইংরেজি" }, ur: { en: "Urdu", ru: "урду", hi: "उर्दू", bn: "উর্দু" }, hi: { en: "Hindi", ru: "хинди", hi: "हिन्दी", bn: "হিন্দি" }, as: { en: "Assamese", ru: "ассамский", hi: "असमिया", bn: "অসমিয়া" }, or: { en: "Odia", ru: "ория", hi: "ओड़िया", bn: "ওড়িয়া" } };
const UI = {
  all: { en: "All works", ru: "Все труды", hi: "सभी ग्रन्थ", bn: "সমস্ত রচনা" }, year: { en: "Year", ru: "Год", hi: "वर्ष", bn: "বছর" }, date: { en: "Date", ru: "Дата", hi: "तिथि", bn: "তারিখ" }, lang: { en: "Language", ru: "Язык", hi: "भाषा", bn: "ভাষা" }, source: { en: "Published in", ru: "Где напечатано", hi: "प्रकाशन", bn: "প্রকাশনা" }, known: { en: "Known from", ru: "Откуда известно", hi: "स्रोत", bn: "সূত্র" }, inside: { en: "Collection", ru: "Сборник", hi: "संग्रह", bn: "সংগ্রহ" }, ord: { en: "Number", ru: "Номер", hi: "क्रम", bn: "ক্রম" }, book: { en: "Book", ru: "Книга", hi: "ग्रन्थ", bn: "গ্রন্থ" }, chapter: { en: "Chapter", ru: "Глава", hi: "अध्याय", bn: "অধ্যায়" }, part: { en: "Section", ru: "Раздел", hi: "खण्ड", bn: "বিভাগ" },
  read: { en: "Read", ru: "Читать", hi: "पढ़ें", bn: "পড়ুন" }, soon: { en: "The text is being prepared.", ru: "Текст готовится.", hi: "पाठ तैयार हो रहा है।", bn: "পাঠ প্রস্তুত হচ্ছে।" }, prev: { en: "Previous", ru: "Предыдущий", hi: "पिछला", bn: "পূর্ববর্তী" }, next: { en: "Next", ru: "Следующий", hi: "अगला", bn: "পরবর্তী" }, find: { en: "Search the works", ru: "Поиск по трудам", hi: "ग्रन्थों में खोजें", bn: "রচনায় খুঁজুন" }, none: { en: "Nothing found", ru: "Ничего не нашлось", hi: "कुछ नहीं मिला", bn: "কিছু পাওয়া গেল না" }, en: { en: "English translation", ru: "Английский перевод", hi: "अंग्रेज़ी अनुवाद", bn: "ইংরেজি অনুবাদ" }, own: { en: "Original", ru: "Подлинник", hi: "मूल", bn: "মূল" },
  about: { en: "Works with material available to read are listed separately from catalogue records without a text.", ru: "Труды с доступными для чтения материалами отделены от сведений о трудах, тексты которых не размещены.", hi: "आचार्यों का प्रत्येक ग्रन्थ, भजन, लेख, भाषण और पत्र, अपने-अपने पृष्ठ पर।", bn: "আচার্যদের প্রতিটি গ্রন্থ, ভজন, প্রবন্ধ, ভাষণ ও পত্র, নিজ নিজ পৃষ্ঠায়।" },
} satisfies Record<string, Words>;

/** open: на странице есть что читать, свой текст или список частей с текстом. Страницу, где пока одно название и год, поисковику не показываем; появится текст, откроется сама. */
export interface WorkPage { lang: Lang; id: string; text: boolean; open: boolean; title: string; description: string; /** Снимок для превью ссылки: тот же, что у страницы ачарьи. */ image: string; /** Адреса этой же страницы на открытых языках. */ at: Partial<Record<Lang, string>> }
const PARENTS = new Set(WORKS.filter((w) => w.text && w.in).map((w) => w.in));
/** Бережём заглавие целиком. Место в сборнике различает одноимённые тексты.
 * В длинных названиях глав указываем книгу и номер, а не обрываем слово. */
const repeated = new Map<Lang, Set<string>>();
function searchTitle(w: Work, lang: Lang, name: string, place: string, stop: string) {
  const attributed = [name, place, ACHARYAS[w.by].name[lang]].filter(Boolean).join(stop);
  if (attributed.length <= 60) return attributed;
  let duplicates = repeated.get(lang);
  if (!duplicates) {
    const seen = new Set<string>();
    duplicates = new Set();
    for (const item of WORKS) {
      if (!item.text && !PARENTS.has(item.id)) continue;
      const title = titleOf(item, lang);
      if (seen.has(title)) duplicates.add(title);
      seen.add(title);
    }
    repeated.set(lang, duplicates);
  }
  if (name.length > 60 && place && w.ord) return place;
  if (duplicates.has(name) && place) {
    const full = name + stop + place;
    return full.length <= 60 || !w.ord ? full : name + stop + UI.chapter[lang] + " " + w.ord;
  }
  if (indic(lang) && latin(w)) return name + stop + KINDS.find(([id]) => id === w.kind)![1][lang];
  return name;
}

/** Чья страница по адресу: одна из страниц трудов, общий список или move, если такого труда нет. */
export function worksAt(path: string): { page?: WorkPage; move?: string } | null {
  const [lang, bare] = langAt(path), m = /^acharya-books\/works(?:\/([a-z0-9-]*))?$/.exec(bare); if (!m || !path.startsWith("/")) return null;
  const id = m[1] ?? "", w = id ? BY_ID.get(id) : undefined, slug = ROOT.slice(1) + (id ? "/" + id : ""); if (id && !w) return { move: nearest(lang, ROOT) };
  if (!isOpen(lang, slug)) return { move: addressOf("en", slug) };
  const name = w ? titleOf(w, lang) : UI.all[lang], up = w?.in ? BY_ID.get(w.in) : undefined, stop = indic(lang) ? "। " : ". ";
  /* место внутри книги или сборника: «Шаранагати», 5; без него у одноимённых глав были бы одинаковые заголовки */
  const place = up ? `${titleOf(up, lang)}${w!.ord ? `, ${isPart(w!) ? UI.chapter[lang].toLowerCase() + " " : ""}${w!.ord}` : ""}` : "";
  /* У статей одного журнала за один год без аннотаций описание различается названием. */
  const about = w && aboutOf(w, lang);
  return { page: { lang, id, text: !!w?.text, open: !w || !!w.text || PARENTS.has(id), title: w ? searchTitle(w, lang, name, place, stop) : `${name}${stop}${lang === "hi" ? "महाभाव धाम" : lang === "bn" ? "মহাভাব ধাম" : "Mahābhāva Dhāma"}`, description: w ? editorialAbout(w, lang) ?? [!about && w.kind === "article" ? name : "", about ?? KINDS.find((k) => k[0] === w.kind)![1][lang], up ? place : "", w.year].filter(Boolean).join(", ") : UI.about[lang], image: shareOf(w?.by ?? "bvt", lang), at: Object.fromEntries(langsOf(slug).map((l) => [l, addressOf(l, slug)])) } };
}

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;");
/** Только пробелы русского отображаемого текста; оригинал и сохранённый перевод не меняются. */
const keepRuPrep = (s: string, lang: string) => lang === "ru" ? s.replace(/(?<![\p{L}\p{M}])(для|при|над|под|без) (?=\S)/giu, "$1\u00a0") : s;
/** Предлог и союз не остаются в конце строки, короткое слово с дефисом не рвётся. */
const glue = (s: string) => esc(s).replace(/(^|[\s«(])([А-Яа-яёЁ]{1,2}|для|при|над|под|без|the|a|of|to|in|on|by) (?=\S)/gi, "$1$2\u00a0").replace(/[\p{L}\p{M}\d]+(?:-[\p{L}\p{M}\d]+)+/gu, (w) => (w.length <= 18 ? w.replace(/-/g, "\u2011") : w));
const go = (l: Lang, href: string) => esc(nearest(l, href));
const page = (w: Work) => `${ROOT}/${w.id}`;
/** Три номера The Harmonist читаются в библиотеке, а не на карточке труда.
 * Счётчик и переход опираются на готовность именно этого языка, без чтения текста. */
function harmonistChapter(w: Work, l: Lang): string {
  if ((l !== "ru" && l !== "en") || !w.open || w.in !== "the-harmonist-shree-sajjanatoshani") return "";
  const m = /^\/acharya-books\/the-harmonist\/([1-9]\d*)$/.exec(w.href);
  if (!m) return "";
  const p = placeAt(nearest(l, w.href));
  if (p?.lang !== l || p.book?.id !== "bstharmonist" || p.tail.length !== 1 || p.tail[0] !== m[1]) return "";
  const ready = p.side.ready[l][p.book.id] as { in?: string; chapters?: number } | undefined;
  return ready && !ready.in && Number(m[1]) <= (ready.chapters ?? 0) ? w.href : "";
}
/** Строка списка. Сразу открывается чтение, если текст стоит на сайте. */
const row = (l: Lang, w: Work, n = "") => `<li><a href="${go(l, w.href)}">${n ? `<i>${n}</i>` : ""}<b>${glue(titleOf(w, l))}</b>${l === "ru" && w.kind !== "saying" ? `<span lang="${secondTitleLang(w)}">${glue(w.title.en)}</span>` : ""}${w.kind !== "song" && aboutOf(w, l) ? `<small>${glue(aboutOf(w, l)!)}</small>` : l === "ru" && w.line ? `<small>${glue(w.line)}</small>` : ""}${(w.year && !w.ord) || w.open ? `<em>${[w.ord ? "" : w.year ?? "", w.open ? UI.read[l] : ""].filter(Boolean).map((x, i, a) => (i === a.length - 1 && w.open ? `<u>${x}</u>` : esc(x))).join("")}</em>` : ""}</a></li>`;
const kids = (id: string) => WORKS.filter((w) => w.in === id).sort((a, b) => place(a) - place(b));
const readableChildren = (children: Work[], l: Lang): number => children.filter(x => x.text || PARENTS.has(x.id) || harmonistChapter(x, l)).length;
/** Только два журнала без полного корпуса: не скрываем уже доступные материалы оглавления. */
function journalAvailability(w: Work, l: Lang, children: Work[]): string {
  if ((l !== "ru" && l !== "en") || w.open || w.text || w.note || !["sri-sajjana-tosani", "the-harmonist-shree-sajjanatoshani"].includes(w.id)) return "";
  const n = readableChildren(children, l);
  if (!n) return "";
  return l === "ru"
    ? `В оглавлении доступны для чтения ${n} из ${children.length} материалов. Полный корпус журнала не размещён.`
    : `${n} of ${children.length} entries in the contents are available to read. The complete journal archive is not available here.`;
}
/** Место части в книге: вступление впереди глав, заключение (end) после них. */
const place = (w: Work) => (w.end ? 1e3 : w.ord ?? 0);
const isPart = (w: Work) => w.kind === "chapter";

/** Two obsolete editorial placeholders are not facts about a work. Keep
 * all substantive notes and existing language fallback untouched. */
function cardNotice(w: Work, l: Lang, own: Work[]): string | null {
  if ((l === "ru" || l === "en") && w.note && (
    (w.note.ru === "Текст не найден." && w.note.en === "The text has not been found.") ||
    (w.note.ru === "Здесь собраны сведения об этом труде." && w.note.en === "Details of the work are gathered here.")
  )) return null;
  return journalAvailability(w, l, own) || (w.note ? saidOf(w.note, l) : UI.soon[l]);
}
function one(w: Work, l: Lang, text: string): string {
  const who = ACHARYAS[w.by], up = w.in ? BY_ID.get(w.in) : undefined, near = up ? kids(up.id) : [], i = near.indexOf(w), own = kids(w.id), kind = KINDS.find((k) => k[0] === w.kind)!;
  const facts: [Pair, string][] = [];
  if (up && !w.source) facts.push([isPart(w) ? UI.book : UI.inside, `<a href="${go(l, page(up))}">${esc(titleOf(up, l))}</a>`]);
  if (w.part) facts.push([UI.part, esc(saidOf(w.part, l))]); if (w.ord) facts.push([isPart(w) ? UI.chapter : UI.ord, String(w.ord)]);
  if (w.date && w.date[l] !== w.year) facts.push([UI.date, esc(saidOf(w.date, l))]); else if (w.year) facts.push([UI.year, esc(w.year.replace("-", "–"))]);
  if (w.lang?.length) facts.push([UI.lang, w.lang.map((x) => LANGS[x][l]).join(", ")]); if (w.source) facts.push([w.kind === "saying" ? UI.known : UI.source, up ? `<a href="${go(l, page(up))}">${esc(saidOf(w.source, l))}</a>` : esc(saidOf(w.source, l))]);
  const readable = (x: Work): boolean => x.open && (x.href === page(x)
    ? !!worksAt(nearest(l, x.href))?.page?.open
    : !!harmonistChapter(x, l));
  const openSteps = l === "en" || l === "ru";
  const prev = i < 0 ? undefined : openSteps ? near.slice(0, i).reverse().find(readable) : near[i - 1];
  const next = i < 0 ? undefined : openSteps ? near.slice(i + 1).find(readable) : near[i + 1];
  const step = (x: Work | undefined, k: "prev" | "next") => (x ? `<a class="${k}" href="${go(l, openSteps ? x.href : page(x))}"><small>${UI[k][l]}</small>${esc(titleOf(x, l))}</a>` : "<span></span>");
  const notice = !w.open && !w.text ? cardNotice(w, l, own) : "";
  return `<article class="work"><p class="eyebrow">${kind[1][l]}</p><h1>${glue(titleOf(w, l))}</h1>${l === "ru" && w.kind !== "saying" ? `<p class="iast" lang="${secondTitleLang(w)}">${glue(w.title.en)}</p>` : ""}${aboutOf(w, l) ? `<p class="about">${glue(aboutOf(w, l)!)}</p>` : ""}<p class="by">${live(who.slug) ? `<a href="${go(l, "/" + who.slug)}">${who.name[l]}</a>` : who.name[l]}</p>`
    + (w.text || (w.open && own.length) ? "" : w.open ? `<p class="go"><a class="pill" href="${go(l, w.href)}">${UI.read[l]}</a></p>` : notice !== null ? `<p class="soon">${glue(notice)}</p>` : "")
    + (facts.length ? `<dl>${facts.map(([k, v]) => (k === UI.source || (l === "ru" && k === UI.known)) ? `<div class="origin"><dt>${k[l]}</dt><dd>${v}</dd></div>` : `<div><dt>${k[l]}</dt><dd>${v}</dd></div>`).join("")}</dl>` : "") + text
    + (own.length ? `<ol class="list">${own.map((x) => row(l, x, x.ord ? String(x.ord) : "")).join("")}</ol>` : "")
    + ((prev || next) ? `<nav class="near">${step(prev, "prev")}${step(next, "next")}</nav>` : "") + `<p class="all"><a href="${go(l, ROOT)}">${UI.all[l]}</a></p></article>`;
}
/** Readable material, not necessarily the complete work. External reader links
 * must belong to an actual ready edition of the selected language. */
function indexReadable(w: Work, l: Lang): boolean {
  if (w.text || PARENTS.has(w.id)) {
    if (isOpen(l, page(w).slice(1))) return true;
  }
  if (!w.open || w.href === page(w)) return false;
  const p = placeAt(nearest(l, w.href));
  if (!p?.book || p.lang !== l) return false;
  const r = p.side.ready[l][p.book.id] as { in?: string; chapters?: number } | undefined;
  return !!r && !r.in && (!p.tail.length || (p.tail.length === 1 && /^[1-9]\d*$/.test(p.tail[0]) && Number(p.tail[0]) <= (r.chapters ?? 0)));
}
function index(l: Lang): string {
  const split = l === "en" || l === "ru";
  const available = split ? new Set(WORKS.filter(w => w.kind !== "chapter" && indexReadable(w, l)).map(w => w.id)) : null;
  const group = (label: string, list: Work[]) => { if (!list.length) return ""; list.sort((a, b) => (a.year ?? "9").localeCompare(b.year ?? "9") || (a.in ?? "").localeCompare(b.in ?? "") || place(a) - place(b)); return `<details><summary>${label}<span>${list.length}</span></summary><ol class="list">${list.map((w) => row(l, w)).join("")}</ol></details>`; };
  const groups = (by: string) => KINDS.filter(k => k[0] !== "chapter").map(([kind, , many]) => group(many[l], WORKS.filter(w => w.by === by && w.kind === kind && (!available || available.has(w.id))))).join("")
    + (available ? group(l === "ru" ? "Только сведения о трудах" : "Catalogue records without text", WORKS.filter(w => w.by === by && w.kind !== "chapter" && !available.has(w.id))) : "");
  const searchNames = (by: string): string => {
    if (l !== "ru" && l !== "en") return "";
    const h = HEADS.find(x => x.slug === ACHARYAS[by].slug);
    return h ? ` data-author-search="${esc([h.name.en, h.name.ru, h.slug, ...h.aliases].join(" "))}"` : "";
  };
  return `<div class="works"><h1>${UI.all[l]}</h1><p class="about">${glue(UI.about[l])}</p><label class="find"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.8" cy="10.8" r="6"/><path d="M15.4 15.4L20 20"/></svg><input type="search" placeholder="${UI.find[l]}" aria-label="${UI.find[l]}" autocomplete="off" enterkeyhint="search"></label>`
    + Object.entries(ACHARYAS).map(([by, a]) => `<section id="${by}"${searchNames(by)}><h2>${a.name[l]}</h2>${groups(by)}</section>`).join("") + `<p class="none" hidden>${UI.none[l]}</p></div>`;
}
/** Текст, который стоит на самой странице: подлинник латиницей (iast) или по-английски (own), старый английский перевод (en), примечания издания. */
export interface Text { /** Индексы явно обозначенных припевов, от нуля (без предположений). */ refrain?: number[]; /** Подлинник бенгальским письмом, строфа в строфу с iast. */ bn?: string[]; iast?: string[]; /** То же кириллицей для пения, строфа в строфу: стоит на русской странице. */ cyr?: string[]; /** Номера строф, как они напечатаны в издании: когда счёт прерывается или начинается заново. */ num?: number[]; own?: string[]; /** То же по-русски: стоит на русской странице вместо английского. */ ownRu?: string[]; /** Русский текст: строфа в строфу с iast, абзац в абзац с prose, примечание к примечанию. */ ru?: string[]; proseRu?: string[]; notesRu?: string[]; en?: string[]; /** Проза по абзацам; абзац с «# » это подзаголовок издания, **жирным** то, что жирно в издании. */ prose?: string[]; /** Звучание абзацев «= » и «~ » по порядку: латиницей и кириллицей. */ say?: string[]; sing?: string[]; /** Язык прозы и примечаний, если не английский. */ lang?: string; notes?: string[]; /** Перевод на другие языки, часть в часть с подлинником: v со строфами, prose с абзацами, notes с примечаниями. Русский стоит в ru, proseRu, notesRu. */ to?: Partial<Record<Lang, Said>>; source?: Pair }
interface Said { v?: string[]; prose?: string[]; notes?: string[] }
/** Перевод текста на язык страницы. */
export const saidIn = (t: Text, l: Lang): Said => (l === "ru" ? { v: t.ru, prose: t.proseRu, notes: t.notesRu } : t.to?.[l] ?? {});
export function textHtml(t: Text, l: Lang, song = false): string {
  /* Как звучит бенгальская строка: по-русски кириллицей и латиницей, по-английски латиницей, на хинди деванагари; бенгальцу передача не нужна. */
  const sound = (la?: string, cy?: string, lang = "bn") => (cy ? `<span class="cy" lang="ru">${esc(cy)}</span>` : "") + (!la || l === "bn" ? "" : l === "hi" ? `<span class="dv" lang="${lang}-Deva">${esc(native(la, "hi"))}</span>` : `<span class="la" lang="${lang}-Latn">${esc(la)}</span>`);
  const heard = (s: string) => (l === "bn" ? "" : `<span class="read">${s}</span>`);
  const two = l === "bn" ? "" : " pair";
  const list = (v: string[], lang: string) => `<ol class="verses">${v.map((x) => `<li lang="${lang}">${esc(keepRuPrep(x, lang))}</li>`).join("")}</ol>`;
  /* Строка с «## » это боковой заголовок издания: строфы идут дальше тем же счётом. */
  /* Абзац с «= » это сутра или стих самой книги: стоит заголовком к своему объяснению, рядом её звучание. Абзац с «~ » это двустишие автора, тоже со звучанием. */
  const prose = (t: Text, l: Lang) => {
    let n = 0; const ru = saidIn(t, l).prose, box = `<div class="prose" lang="${ru ? l : t.lang ?? "en"}">`;
    return (box + t.prose!.map((own, k) => {
      const x = /^[=~] /.test(own) || !ru ? own : ru[k]!;
      if (/^[=~] /.test(x)) { const v = x[0] === "=", tag = v ? "h2" : "div", i = n++, cy = l === "ru" ? t.sing?.[i] : undefined; return `</div><${tag} class="side${two} sutra${v ? "" : " song"}"><span lang="bn">${esc(x.slice(2))}</span>${heard(sound(t.say?.[i], cy, v ? "sa" : "bn"))}</${tag}>${box}${ru ? `<p class="mean">${esc(keepRuPrep(ru[k]!, l))}</p>` : ""}`; }
      return x.startsWith("# ") ? `<h2>${esc(keepRuPrep(x.slice(2), ru ? l : t.lang ?? "en"))}</h2>` : `<p>${esc(keepRuPrep(x, ru ? l : t.lang ?? "en")).replace(/\*\*(.+?)\*\*/g, "<b>$1</b>")}</p>`;
    }).join("") + "</div>").split(`${box}</div>`).join("");
  };
  const pair = (bn: string[], la?: string[], cy?: string[], num?: number[], ru?: string[], originalLang = "bn") => {
    let out = "", n = 0, open = false; const end = () => { if (open) out += "</ol>"; open = false; };
    const read = (i: number) => heard(sound(la?.[i], cy?.[i]));
    bn.forEach((x, i) => {
      if (x.startsWith("## ")) { end(); out += `<h2 class="side${two}"><span lang="${originalLang}">${esc(x.slice(3))}</span>${read(i)}</h2>${ru ? `<p class="mean side" lang="${l}">${esc(keepRuPrep(ru[i]!, l))}</p>` : ""}`; return; }
      if (!open) { out += `<ol class="verses"${n ? ` start="${n + 1}"` : ""}>`; open = true; } n++;
      out += `<li${num?.[i] && num[i] !== n ? ` value="${n = num[i]!}"` : ""}><div class="${two.trim()}"><span class="bn" lang="${originalLang}">${esc(x)}</span>${read(i)}</div>${ru ? `<p class="mean" lang="${l}">${glue(keepRuPrep(ru[i]!, l))}</p>` : ""}</li>`;
    }); end(); return out;
  };
  const to = saidIn(t, l), told = to.notes;
  const reading = song && (l === "ru" || l === "en") ? songReading(t, l, to.v, (s,lang,layer) => layer === "translation" ? glue(keepRuPrep(s,lang)) : esc(s)) : null;
  return (reading ? reading.html : t.bn ? pair(t.bn, t.iast, l === "ru" ? t.cyr : undefined, t.num, to.v) : t.iast ? (!indic(l) && to.v?.length === t.iast.length ? pair(t.iast, undefined, l === "ru" ? t.cyr : undefined, t.num, to.v, "bn-Latn") : indic(l) ? list(t.iast.map((x) => native(x, l)), l === "hi" ? "bn-Deva" : "bn") : list(t.iast, "bn-Latn")) : "") + (t.own && !reading?.usedOwn ? (l === "ru" && t.ownRu ? list(t.ownRu, "ru") : list(t.own, "en")) : "") + (t.prose ? prose(t, l) + (to.prose ? `<details class="orig"><summary>${UI.own[l]}</summary>${prose({ ...t, proseRu: undefined, to: undefined }, l === "ru" ? "en" : l)}</details>` : "") : "") + (t.en && !reading?.usedEnglish && !(l === "ru" && t.ru) ? `<section class="other"><h2>${UI.en[l]}</h2>${list(t.en, "en")}</section>` : "")
    + (t.notes ? `<div class="notes" lang="${told ? l : t.lang ?? "en"}">${(told ?? t.notes).map((x) => `<p>${esc(keepRuPrep(x, told ? l : t.lang ?? "en"))}</p>`).join("")}</div>` : "") + (t.source ? `<p class="from">${esc(saidOf(t.source, l))}</p>` : "");
}
/** Середина страницы. text — готовая разметка текста, если он стоит на самой странице. */
export const worksHtml = (p: WorkPage, text = ""): string => (p.id ? one(BY_ID.get(p.id)!, p.lang, text) : index(p.lang));
/** Метки адреса этой страницы на языке: для hreflang с именем сайта (twin) и для переключателя (go). */
export const twin = (l: Lang) => `@@AT_${l}@@`, goTo = (l: Lang) => `/@@GO_${l}@@`;
/** Обвязка с метками, которые заменяет воркер. */
export const MARK = { title: "@@TITLE@@", about: "@@ABOUT@@", url: "@@URL@@", image: "@@IMAGE@@", main: "<!--@@MAIN@@-->" } as const;
const clean = (v: string[]) => v.filter((x) => !/^(#|=|~)/.test(x)).slice(0, 4).join(" ").replace(/\*\*|[()]/g, "").replace(/\s+/g, " ").trim();
/** Первые слова текста на языке страницы: строка описания в поиске у каждого труда своя. */
export function firstWords(t: Text, l: Lang): string {
  if (indic(l)) { const deva = (v?: string[]) => v?.map((x) => (/^(#|=|~)/.test(x) ? x : native(x, l))), own = saidIn(t, l).v ?? saidIn(t, l).prose ?? (l === "bn" ? t.bn ?? (t.lang === "bn" ? t.prose : undefined) : undefined) ?? deva(t.iast) ?? (l === "hi" && t.lang === "bn" ? undefined : t.prose) ?? t.own; return clean(own ?? deva(t.say) ?? t.en ?? []); }
  const own = l === "ru" ? t.ru ?? t.proseRu ?? t.ownRu ?? t.cyr : t.to?.en?.v ?? t.to?.en?.prose ?? t.en ?? (t.lang === undefined || t.lang === "en" ? t.prose : undefined) ?? t.own ?? t.iast;
  return clean(own ?? t.iast ?? t.say ?? []);
}
/** Описание для поисковой выдачи, не текст самого произведения.
 * Берём целое предложение или заканчиваем на границе слова. У оглавлений и
 * страниц без начала на выбранном языке используем только сведения карточки. */
const worksIntro: Words = {
  en: "Explore the works of the ācāryas by author and type. Search books, commentaries, bhajans, articles and letters, or open a collection to browse its contents.",
  ru: "Труды ачарьев по авторам и видам произведений. Найдите книгу, комментарий, бхаджан, статью или письмо и откройте оглавление сборника.",
  hi: "आचार्यों के ग्रन्थ, टीकाएँ, भजन, लेख और पत्र यहाँ लेखक और रचना के प्रकार के अनुसार दिए गए हैं। नाम से खोजें या संग्रह खोलकर उसकी विषय-सूची देखें।",
  bn: "আচার্যদের গ্রন্থ, টীকা, ভজন, প্রবন্ধ ও চিঠি এখানে লেখক ও রচনার ধরন অনুযায়ী সাজানো আছে। নাম দিয়ে খুঁজুন অথবা কোনও সংকলন খুলে তার সূচিপত্র দেখুন।",
};

function complete(s: string): boolean {
  return s.length >= 120 && s.length <= 160 && ["«»", "“”", "()", "[]"].every(([a, b]) => s.split(a).length === s.split(b).length) && s.split('"').length % 2 === 1;
}

function snippet(s: string): string {
  if (s.length <= 160) return s;
  const cut = s.slice(0, 160);
  const end = Math.max(...[". ", "! ", "? ", "। "].map(mark => cut.lastIndexOf(mark)));
  if (end >= 119) return cut.slice(0, end + 1);
  const words = cut.replace(/\s+\S*$/, "").replace(/[.,;:—–-]+$/, "");
  return words.length < 160 ? words + "…" : "";
}

/** A source title may contain nested Russian guillemets; keep the complete title, without rewriting it. */
function sourceLead(s: string): string {
  if (s.startsWith("«")) {
    let depth = 0;
    for (let i = 0; i < s.length; i++) {
      if (s[i] === "«") depth++;
      else if (s[i] === "»" && --depth === 0) return s.slice(0, i + 1);
    }
  }
  return s.split(",")[0];
}

export function workDescription(p: WorkPage, text: Text | null): string {
  const l = p.lang, w = BY_ID.get(p.id);
  if (!w) return worksIntro[l];
  const stop = indic(l) ? "।" : ".";
  const sentence = (s: string) => /[.!?…»।]$/.test(s) ? s : s + stop;
  const about = sentence(p.description);
  const editorial = editorialAbout(w, l);
  const first = text && !editorial ? firstWords(text, l) : "";
  if (first) {
    // Сохраняем уже подходящее описание, в том числе границы предложений.
    const old = p.description + (/[.!?…»]$/.test(p.description) ? " " : ". ") + lead(first, Math.max(70, 165 - p.description.length));
    if (complete(old)) return old;
    const excerpt = snippet(about + " " + first);
    if (complete(excerpt)) return excerpt;
  }

  const title = titleOf(w, l), author = ACHARYAS[w.by].name[l];
  const includeTitle = about.includes(title) ? "" : title;
  const parts = editorial ? [about, includeTitle, about.includes(author) ? "" : author] : [includeTitle, about, about.includes(author) ? "" : author];
  const language = w.lang?.map(k => LANGS[k][l]).join(", ");
  if (w.part) parts.push(UI.part[l] + ": " + saidOf(w.part, l));
  if (w.source) parts.push(w.kind === "saying" && l !== "ru" ? UI.known[l] + ": " + saidOf(w.source, l) : saidOf(w.source, l));
  const children = kids(w.id);
  if (children.length) {
    const open = readableChildren(children, l);
    const count = {
      en: `Available to read: ${open} of ${children.length} entries in the contents.`,
      ru: `Доступно для чтения: ${open} из ${children.length} в оглавлении.`,
      hi: `विषय-सूची की ${children.length} प्रविष्टियों में से ${open} के पाठ उपलब्ध हैं।`,
      bn: `সূচিপত্রে মোট ${children.length}টি রচনার মধ্যে ${open}টি এখানে পড়া যায়।`,
    };
    const short = { en: "Entries in the contents", ru: "Позиций в оглавлении", hi: "विषय-सूची में प्रविष्टियाँ", bn: "সূচিপত্রে রচনার সংখ্যা" }[l] + ": " + children.length;
    parts.push([...parts, count[l]].filter(Boolean).map(sentence).join(" ").length <= 160 ? count[l] : short);
  }
  if (language) parts.push(UI.lang[l] + ": " + language);
  if (text?.source && (l === "ru" || l === "en")) {
    const source = l === "ru" ? sourceLead(text.source.ru) : text.source[l].match(/^«[^»]+»/)?.[0] ?? text.source[l].split(",")[0];
    parts.push(source);
  }
  if (text?.prose) {
    const n = text.prose.filter(x => !x.startsWith("#")).length;
    parts.push({ ru: "Абзацев в тексте: ", en: "Paragraphs in the text: ", hi: "पाठ में अनुच्छेद: ", bn: "মূল পাঠে অনুচ্ছেদের সংখ্যা: " }[l] + n);
  }
  const near = w.in ? kids(w.in) : [], i = near.indexOf(w);
  if (i >= 0 && near[i + 1]) parts.push(UI.next[l] + ": " + titleOf(near[i + 1], l));
  if (i > 0) parts.push(UI.prev[l] + ": " + titleOf(near[i - 1], l));
  // Для коротких карточек без вступления на хинди или бенгали в каталоге есть и другие труды автора.
  if (l === "bn") parts.push("সূচিতে এই লেখকের অন্যান্য রচনাও দেখুন।");
  if (l === "hi") parts.push("ग्रन्थ-सूची में लेखक की अन्य रचनाएँ भी देखें।");
  let result = "";
  for (const part of parts) {
    if (!part || result.includes(part)) continue;
    const next = result + (result ? " " : "") + sentence(part);
    if (next.length <= 160) result = next;
    if (complete(result)) return result;
  }
  return result;
}

export function fill(shell: string, p: WorkPage, origin: string, text = ""): string {
  const put: [string, string][] = [[MARK.title, esc(p.title)], [MARK.about, esc(p.description)], [MARK.url, origin + p.at[p.lang]], [MARK.image, origin + p.image], ...(Object.entries(p.at) as [Lang, string][]).flatMap(([l, to]): [string, string][] => [[twin(l), origin + to], [goTo(l), to]])];
  return put.reduce((s, [k, v]) => s.split(k).join(v), shell).replace(MARK.main, () => worksHtml(p, text));
}

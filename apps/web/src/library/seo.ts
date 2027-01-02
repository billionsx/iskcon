/**
 * Библиотека без запуска скриптов: полка, книга с оглавлением, глава и стих приходят поисковику готовым текстом, у каждого места свои
 * заголовок, описание и данные schema.org. Слова берутся из тех же файлов хранилища, что читает экран (tools/library/compile.py):
 * toc.json, l/<глава>.json, v/<стих>.json. Глава со стихами показывает переводы и ведёт к странице каждого стиха, комментарий стоит там.
 * Берут worker.ts (fillLibrary) и карта сайта (textMap).
 */
import { matchChapterVerse } from "../bookVerseRef";
import { sitePage } from "../dhama/pages";
import { at as pageAt, isOpen as pageOpen, say as pageSay } from "../dhama/langs";
import { journalCollection } from "./journal-links";
import { libraryAuthorPath } from "./author-link";
import acharya from "./acharya/catalog.json";
import { libBase, libSides, placeAt, siteName, type LibBook, type Place, type Side } from "./server";
import type { Hint } from "../seo/policy";
import { pendingPart } from "../seo/library-availability";
import { SECTIONS } from "../dhama/pages";
import { say } from "../dhama/langs";

type Lang = Place["lang"];
type Store = { get(key: string): Promise<{ json<T>(): Promise<T> } | null> };
type Block = [kind: string, html: string];
interface Row { id: string; number: string; title_ru: string; prose?: 1 }
interface Toc { chapters?: Row[]; divisions?: { slug: string; kick: string; title_ru: string; chapters: Row[] }[] }
interface Verse { ref: string; label: string; translation: string | null; translit?: string | null; devanagari?: string | null; words?: string | null; blocks?: Block[]; prev?: string | null; next?: string | null }
interface Chapter { number: string; title: string; kick?: string; intro?: Block[]; verses?: Verse[]; blocks?: Block[] }

const LANGS: Lang[] = ["en", "ru"];
const UI = {
  contents: { en: "Contents", ru: "Содержание" }, prev: { en: "Previous", ru: "Предыдущая" }, next: { en: "Next", ru: "Следующая" },
  /* те же слова, что стоят в заголовке полки */
  author: { en: "Śrīla Prabhupāda", ru: "Шрила Прабхупада" },
};
const AUTHORS = (acharya as unknown as { authors: Record<string, Record<Lang, string>> }).authors;
export const authorOf = (b: LibBook, l: Lang): string => (b.by ? AUTHORS[b.by] : UI.author)[l];

/* Файлы хранилища вечные: в адресе стоит сборка книги. Держим последние в памяти воркера. */
const mem = new Map<string, Promise<unknown>>();
async function file<T>(store: Store, side: Side, book: LibBook, l: Lang, name: string): Promise<T | null> {
  const r = side.ready[l][book.id]; if (!r) return null;
  const key = `library/app/${book.id}/${r.in ?? l}/${r.rev}/${name}.json`, was = mem.get(key); if (was) return was as Promise<T | null>;
  const p = store.get(key).then((x) => { if (!x) mem.delete(key); return x ? x.json<T>() : null; }); mem.set(key, p); p.catch(() => mem.delete(key));
  if (mem.size > 60) mem.delete(mem.keys().next().value!);
  return p;
}
const cid = (c: Row) => c.id.split(".").slice(1).join(".");
/** Адрес главы внутри книги: плоская книга — номер, книга с частями — часть и глава. Так же строит адрес экран (../bookPath.ts). */
const tailOf = (toc: Toc, c: Row) => (toc.divisions ? cid(c).split(".").slice(0, 2).join("/") : String(c.number));
const rows = (toc: Toc): Row[] => toc.chapters ?? (toc.divisions ?? []).flatMap((d) => d.chapters);
/** Даже при лишних разделах в toc публикуем только части, разрешённые ready. */
function readyToc(toc: Toc, book: LibBook, edition: unknown): Toc {
  const open = (r: Row) => !pendingPart(book.id, cid(r).split(".")[0], edition);
  if (toc.chapters) return { ...toc, chapters: toc.chapters.filter(open) };
  if (toc.divisions) return { ...toc, divisions: toc.divisions.filter(d => !pendingPart(book.id, d.slug, edition)).map(d => ({ ...d, chapters: d.chapters.filter(open) })) };
  return toc;
}
/** Номер стиха в адресе: хвост его ссылки, «2.16-17» → «16-17». */
const seg = (ref: string) => { const r = ref.replace(/[\u2010-\u2015\u2212]/g, "-").trim(), dot = r.lastIndexOf("."); return dot >= 0 ? r.slice(dot + 1) : r.replace(/^[^\d]+/, "") || r.slice(r.lastIndexOf(" ") + 1); };

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;");
const bare = (s: string) => s.replace(/<br\s*\/?>/g, " ").replace(/<[^>]+>/g, "").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&nbsp;|\u00a0/g, " ").replace(/\s+/g, " ").trim();
/** Первые слова текста для описания: целыми предложениями, а если первое длинное, то до целого слова. */
export function lead(s: string, max = 160): string {
  const x = bare(s); if (x.length <= max) return x;
  const cut = x.slice(0, max), stop = Math.max(...[". ", "! ", "? ", "» "].map((y) => cut.lastIndexOf(y))); if (stop > 70) return cut.slice(0, stop + 1).trim();
  return cut.slice(0, cut.lastIndexOf(" ")).replace(/[\s,;:—–-]+$/, "") + "…";
}
/** Сниппет главы или стиха. Не применяем к карточкам книг и трудов:
 * там другие пределы и правила выбора фрагмента. */
function passageDescription(s: string): string {
  const text = bare(s);
  if (text.length <= 160) return text;
  // Сохраняем целые слова и место для многоточия и закрывающих кавычек.
  const stack: string[] = [];
  const pairs: Record<string, string> = { "«": "»", "“": "”", "„": "“", '"': '"', "(": ")", "[": "]" };
  let sentence = "", fragment = "";
  for (let i = 0; i < 160; i++) {
    const c = text[i];
    if (stack[stack.length - 1] === c) stack.pop();
    else if (pairs[c]) stack.push(pairs[c]);
    if (text[i + 1] !== " ") continue;
    const prefix = text.slice(0, i + 1);
    if (!stack.length && prefix.length >= 120 && /[.!?…][»”"]?$/.test(prefix)) sentence = prefix;
    const cut = (!stack.length && /[.!?…]$/.test(prefix) ? prefix : prefix.replace(/[.,;:—–-]+$/, "") + "…") + [...stack].reverse().join("");
    if (cut.length <= 160) fragment = cut;
  }
  return sentence || fragment;
}

const blocks = (list: Block[] | undefined) => (list ?? []).filter(([k]) => k !== "n" && k !== "g").map(([k, h]) => (k === "h" ? `<h3>${h}</h3>` : k === "v" || k === "s" ? `<blockquote><p>${h}</p></blockquote>` : k === "d" ? `<p lang="sa">${h}</p>` : `<p>${h}</p>`)).join("");
const lines = (s: string) => esc(s).replace(/\n/g, "<br>");
const href = (p: string) => p.split("/").map(encodeURIComponent).join("/");
const link = (to: string, words: string) => `<a href="${href(to)}">${esc(words)}</a>`;

/** Короткий вход в чтение. Не грузим оглавления всей полки и не придумываем номера стихов. */
async function opening(store: Store, side: Side, book: LibBook, l: Lang, toc: Toc, home: string) {
  const first = rows(toc).find((r) => !r.prose && /^\d/.test(r.number));
  if (!first) return "";
  const ch = await file<Chapter>(store, side, book, l, `l/${cid(first)}`);
  if (!ch?.verses?.length) return "";
  const path = `${home}/${tailOf(toc, first)}`;
  return `<section><h2>${link(path, bare(ch.title || first.title_ru))}</h2>${ch.verses.slice(0, 2).map((x) => verseLink(path, x)).join("")}</section>`;
}

function verseLink(path: string, x: Verse, prefix = "") {
  return `<p>${prefix}${link(`${path}/${seg(x.ref)}`, x.label)}${x.translation ? ": " + esc(bare(x.translation)) : ""}</p>`;
}

export interface Fill { title: string; description: string; html: string; ld?: unknown; hint: Hint; /** Файлы, которые экран попросит первыми. */ files: string[] }

/** Пути полки и книги берутся из общего раздела и каталога, не из списка адресов в SEO. */
function shelfRoad(side: Side, l: Lang): NonNullable<Hint["way"]> {
  const section = SECTIONS.find(s => s.id === "books")!, lead = "/" + section.slug;
  // У lead самого раздела и его полки один адрес; полное имя представляет обе роли.
  return side.root === lead ? [[say(l, section.title), lead]] : [[say(l, section.name), lead], [side.name[l], side.root]];
}
function bookRoad(at: Place): NonNullable<Hint["way"]> {
  const { side, lang: l, book } = at, way = shelfRoad(side, l);
  return book ? [...way, [book.title[l], `${side.root}/${book.slug}`]] : way;
}
/** Путь даже без файла хранилища. Только установленные каталогом имена; на
 * вложенном адресе без оглавления последняя подпись — собственный ref адреса. */
export function libraryRoad(path: string): Hint["way"] {
  const at = placeAt(path); if (!at) return undefined;
  const { side, lang: l, book, tail } = at;
  const ready = book && side.ready[l][book.id];
  if (book && (!ready || (tail.length && ready.in) || pendingPart(book.id, tail[0], ready))) return undefined;
  const way = bookRoad(at);
  if (book && tail.length) way.push([tail.join("/"), `${side.root}/${book.slug}/${tail.join("/")}`]);
  return way;
}
/** Слова места без скриптов. none — такого места в книге нет. Чужой адрес (поиск, избранное, заметки) → null. */
export async function fillLibrary(path: string, origin: string, store: Store): Promise<Fill | { none: true; absent?: true } | null> {
  const at = placeAt(path); if (!at) return null;
  const { side, lang: l, book, tail } = at, site = siteName[l], root = libBase(side, l), abs = (p: string) => origin + href(p);
  const first = libSides[0], top = shelfRoad(side, l);
  const name = side.name[l], has = LANGS.filter((x) => book && side.ready[x][book.id]);
  if (!book) {
    const list = side.books.filter((b) => side.ready[l][b.id]), all = list.map((b) => b.title[l].replace(/^«|»$/g, ""));
    // Полные имена остаются в H1 и описании. В title полки — оба имени без повторения названия сайта.
    const heading = side.root === "/acharya-books"
      ? { ru: "Книги Шрилы Бхактивиноды и Шрилы Бхактисиддханты", en: "Books by Śrīla Bhaktivinoda and Śrīla Bhaktisiddhānta" }[l]
      : `${name}. ${site}`;
    // Берём только целые названия доступных книг, оставляя место для многоточия.
    const intro = side === first && l === "en" ? "Read books by Śrīla Prabhupāda online" : name;
    let says = intro + ": ";
    for (const [i, item] of all.entries()) {
      const next = says + (i ? "; " : "") + item;
      if (next.length > 159) { says += "…"; break; }
      says = next;
    }
    const sample = list.find((b) => b.id === "bg" && !side.ready[l][b.id].in);
    const toc = sample && await file<Toc>(store, side, sample, l, "toc").catch(() => null);
    const start = sample && toc ? await opening(store, side, sample, l, toc, `${root}/${sample.slug}`).catch(() => "") : "";
    const works = sitePage(`${side.root.slice(1)}/works`);
    const allWorks = works && pageOpen(l, works.slug) ? `<p>${link(pageAt(l, works.slug), pageSay(l, works.name))}</p>` : "";
    return { title: heading, description: says, hint: { way: top }, files: [], html: `<h1>${esc(name)}</h1><ul>${list.map((b) => `<li>${link(`${root}/${b.slug}`, b.title[l])}${b.year ? `, ${esc(b.year[l])}` : ""}<br>${esc(b.about[l])}${b === sample ? start : ""}</li>`).join("")}</ul>${allWorks}${libSides.filter((s) => s !== side).map((s) => `<p>${link(libBase(s, l), s.name[l])}</p>`).join("")}` };
  }
  const own = side.ready[l][book.id]; if (!own || pendingPart(book.id, tail[0], own)) return { none: true };
  const rawToc = await file<Toc>(store, side, book, l, "toc"); if (!rawToc) return tail.length ? { none: true } : null;
  const toc = readyToc(rawToc, book, own);
  const home = `${root}/${book.slug}`, who = authorOf(book, l), title = book.title[l], list = rows(toc), folder = `/media/library/app/${book.id}/${own.in ?? l}/${own.rev}/`, files = [`${folder}toc.json`];
  const journal = side.root === "/acharya-books" ? journalCollection(book.id, l) : null;
  const journalNav = journal ? `<p>${link(journal.href, journal.label)}</p>` : "";
  const authorPath = libraryAuthorPath(side, book, l);
  const ldBook = { "@type": "Book", "@id": `${abs(home)}#book`, name: title, author: { "@type": "Person", name: who, ...(authorPath ? { url: origin + authorPath } : {}) }, inLanguage: own.in ?? l, url: abs(home), image: `${origin}/media/library/covers/${l}/${book.id}.jpg`, description: book.about[l], ...(/^\d{4}$/.test(book.year?.[l] ?? "") ? { datePublished: book.year![l] } : {}) };
  const way = bookRoad(at);
  const toRow = (c: Row) => `<li>${link(`${home}/${tailOf(toc, c)}`, (/^\d/.test(c.number) && !/\d/.test(c.title_ru) ? `${c.number}. ` : "") + bare(c.title_ru))}</li>`;
  if (!tail.length) {
    const start = await opening(store, side, book, l, toc, home).catch(() => "");
    const inside = toc.divisions ? toc.divisions.map((d) => `<h3>${esc([d.kick, bare(d.title_ru)].filter(Boolean).join(". "))}</h3><ul>${d.chapters.map(toRow).join("")}</ul>`).join("") : `<ul>${list.map(toRow).join("")}</ul>`;
    /* одной строки о книге мало: дальше идут имена её глав */
    const heads = list.filter((c) => /^\d/.test(c.number)).map((c) => bare(c.title_ru)).filter((x) => !/^(?:Текст|Text|Глава|Chapter) \d+$/i.test(x)), about = book.about[l];
    const says = about.length > 110 || !heads.length ? about : lead(`${about} ${heads.join(". ")}`, 170).replace(/\. [^.]*…$/, ".");
    return { title: book.seoTitle?.[l] ?? `${title}. ${who}`, description: says, files, ld: { "@context": "https://schema.org", ...ldBook }, hint: { way, twins: Object.fromEntries(has.map((x) => [x, `${libBase(side, x)}/${book.slug}`])) }, html: `<h1>${esc(title)}</h1><p>${esc(who)}</p><p>${esc(about)}</p>${start}<h2>${UI.contents[l]}</h2>${inside}${journalNav}<p>${link(root, name)}</p>` };
  }
  const n = toc.divisions ? 2 : 1, want = tail.slice(0, n).join("/"), i = list.findIndex((c) => tailOf(toc, c) === want), c = list[i], num = tail[n]; if (!c || tail.length > n + 1) {
    // Полная нумерованная глава отсутствует в непустом оглавлении. Не путать с пропавшим файлом.
    if (list.length && tail.length >= n && /^\d+$/.test(tail[n - 1]) && !/^0/.test(tail[n - 1]))
      return { none: true, absent: true };
    return { none: true };
  }
  const ch = await file<Chapter>(store, side, book, l, `l/${cid(c)}`); if (!ch) return { none: true };
  const here = `${home}/${want}`, head = bare(ch.title || c.title_ru), kick = ch.kick && !head.includes(ch.kick) ? ch.kick : "", same = `${side.root}/${book.slug}/${want}`;
  /* то же место на другом языке: глава с тем же номером, у стиха ещё и тот же номер стиха */
  const twins = async (v?: string) => { const out: Record<string, string> = {}; for (const x of LANGS) { if (x === l) { out[x] = `${here}${v ? "/" + v : ""}`; continue; } if (!side.ready[x][book.id] || side.ready[x][book.id].in) continue; const t = await file<Toc>(store, side, book, x, "toc"), r = t && rows(readyToc(t, book, side.ready[x][book.id])).find((y) => tailOf(t, y) === want); if (!r) continue; if (v) { const o = await file<Chapter>(store, side, book, x, `l/${cid(r)}`); if (!o?.verses?.some((y) => seg(y.ref) === v)) continue; } out[x] = `${libBase(side, x)}/${book.slug}/${want}${v ? "/" + v : ""}`; } return out; };
  const nav = (a?: [string, string], b?: [string, string]) => `<nav>${a ? `<p>${UI.prev[l]}: ${link(...a)}</p>` : ""}${b ? `<p>${UI.next[l]}: ${link(...b)}</p>` : ""}<p>${link(home, title)}</p></nav>`, by = (x?: Row): [string, string] | undefined => x && [`${home}/${tailOf(toc, x)}`, bare(x.title_ru)];
  const ldCh = { "@type": "Chapter", "@id": `${abs(here)}#chapter`, name: head, ...(/^\d+$/.test(c.number) ? { position: +c.number } : {}), url: abs(here), inLanguage: own.in ?? l, isPartOf: { "@type": "Book", "@id": ldBook["@id"], name: title, url: ldBook.url, author: ldBook.author } };
  // Ссылка из оглавления различает части и главы даже при одинаковых переводах.
  const division = toc.divisions?.find((d) => d.chapters.includes(c));
  const scope = [title, division && bare(division.title_ru)].filter(Boolean).join(", ");
  const chapter = /^\d+$/.test(c.number) ? c.number : head;
  if (num === undefined) {
    const body = ch.verses ? `${blocks(ch.intro)}${ch.verses.map((v) => `<h2>${link(`${here}/${seg(v.ref)}`, v.label)}</h2>${v.translation ? `<p>${esc(bare(v.translation))}</p>` : ""}`).join("")}` : blocks(ch.blocks);
    const intro = (ch.verses ? ch.intro ?? [] : ch.blocks ?? []).filter(([k]) => k === "p").map(([, h]) => h).join(" ");
    const heading = [kick || (chapter === head ? "" : chapter), head].filter(Boolean).join(": ");
    // Прозаические главы могут открываться одним и тем же абзацем.
    // Их отличают название книги, часть и место в оглавлении, как у глав со стихами.
    const mark = /^\d+$/.test(chapter) ? new RegExp(`^(?:(?:Chapter|Глава|Text|Текст)\\s+)?${chapter}(?=$|[\\s.,:;–—-])`, "iu") : null;
    // Номер из оглавления должен оставаться в начале и при одинаковой рубрике.
    // Если глава уже названа номером, не повторяем его: ставим это название первым.
    const label = !mark ? heading : (mark.test(kick.trim())
      ? [kick, head] : mark.test(head.trim()) ? [head, kick] : [chapter, kick, head]).filter(Boolean).join(": ");
    const description = passageDescription([`${scope}, ${label}`, intro || ch.verses?.[0]?.translation].filter(Boolean).join(". "));
    return { title: `${head}. ${[title, kick].filter(Boolean).join(", ")}`, description, files: [...files, `${folder}l/${encodeURIComponent(cid(c))}.json`], ld: { "@context": "https://schema.org", ...ldCh }, hint: { way: [...way, [head, same]], twins: await twins() }, html: `<h1>${esc(head)}</h1><p>${esc([title, kick].filter(Boolean).join(", "))}. ${esc(who)}</p>${body}${nav(by(list[i - 1]), by(list[i + 1]))}${journalNav}` };
  }
  const k = ch.verses?.findIndex((v) => seg(v.ref) === num) ?? -1, row = ch.verses?.[k];
  if (!row) {
    // Не закрываем варианты номера, которые читает приложение, и номера внутри сдвоенных стихов.
    if (!ch.verses?.length || !/^\d+$/.test(num) || matchChapterVerse(ch.verses, num)) return { none: true };
    for (const verse of ch.verses) {
      const pair = /^(\d+)-(\d+)$/.exec(seg(verse.ref));
      if (pair && +pair[1] <= +num && +num <= +pair[2]) return { none: true };
    }
    return { none: true, absent: true };
  }
  const v = await file<Verse>(store, side, book, l, `v/${row.ref}`); if (!v) return { none: true };
  const spot = `${title} ${/^\d/.test(v.ref) ? v.ref : v.label}`, near = (x?: Verse): [string, string] | undefined => x && [`${here}/${seg(x.ref)}`, x.label];
  // За границей главы доверяем только точной ссылке из файла стиха, а не арифметике номеров.
  const neighbor = async (step: -1 | 1) => {
    const prev = step < 0, ref = prev ? v.prev : v.next;
    const label = l === "ru" ? (prev ? "Предыдущий стих" : "Следующий стих") : (prev ? "Previous verse" : "Next verse");
    const local = ch.verses?.[k + step];
    if (local) return verseLink(here, local, label + ": ");
    if (!ref) return "";
    const other = list[prev ? i - 1 : i + 1];
    if (!other || other.prose) return "";
    const adjacent = await file<Chapter>(store, side, book, l, `l/${cid(other)}`).catch(() => null);
    const match = adjacent?.verses?.find((x) => x.ref === ref);
    if (!match) return "";
    const path = `${home}/${tailOf(toc, other)}`;
    return verseLink(path, match, label + ": " + link(path, bare(adjacent?.title || other.title_ru)) + ", ");
  };
  const navigation = blocks(v.blocks)
    ? nav(near(ch.verses![k - 1]), near(ch.verses![k + 1]))
    : `<nav>${(await Promise.all([neighbor(-1), neighbor(1)])).join("")}<p>${link(home, title)}</p></nav>`;
  return {
    title: `${spot}. ${head}`, description: passageDescription(`${scope} ${chapter}.${num}: ${v.translation || head}`), files: [...files, `${folder}v/${encodeURIComponent(row.ref)}.json`],
    ld: { "@context": "https://schema.org", "@type": "CreativeWork", name: spot, url: abs(`${here}/${num}`), inLanguage: own.in ?? l, ...(v.translation ? { abstract: bare(v.translation) } : {}), isPartOf: ldCh },
    hint: { way: [...way, [head, same], [v.label, `${same}/${num}`]], twins: await twins(num) },
    html: `<h1>${esc(spot)}</h1><p>${link(here, head)}. ${esc(who)}</p>${v.devanagari ? `<p lang="sa">${lines(v.devanagari)}</p>` : ""}${v.translit ? `<p lang="sa-Latn">${lines(v.translit)}</p>` : ""}${v.words ? `<p>${v.words}</p>` : ""}${v.translation ? `<p><strong>${esc(bare(v.translation))}</strong></p>` : ""}${blocks(v.blocks)}${navigation}`,
  };
}

/** Книги, у глав которых есть своя карта сайта: полка и книга. */
export const textBooks = (): [side: Side, book: LibBook][] => libSides.flatMap((s) => s.books.filter((b) => LANGS.some((l) => s.ready[l][b.id] && !s.ready[l][b.id].in)).map((b): [Side, LibBook] => [s, b]));
/** Все главы и стихи книги на всех её языках: одна запись на место. */
export async function textMap(id: string, store: Store): Promise<Partial<Record<Lang, string>>[] | null> {
  const hit = textBooks().find(([, b]) => b.id === id); if (!hit) return null;
  const [side, book] = hit, all = new Map<string, Partial<Record<Lang, string>>>();
  for (const l of LANGS) {
    const r = side.ready[l][book.id]; if (!r || r.in) continue;
    const rawToc = await file<Toc>(store, side, book, l, "toc"); if (!rawToc) continue;
    const toc = readyToc(rawToc, book, r), list = rows(toc), put = (t: string) => all.set(t, { ...all.get(t), [l]: `${libBase(side, l)}/${book.slug}/${t}` });
    for (let i = 0; i < list.length; i += 10) for (const [c, ch] of await Promise.all(list.slice(i, i + 10).map(async (c): Promise<[Row, Chapter | null]> => [c, c.prose ? null : await file<Chapter>(store, side, book, l, `l/${cid(c)}`)]))) { put(tailOf(toc, c)); ch?.verses?.forEach((v) => put(`${tailOf(toc, c)}/${seg(v.ref)}`)); }
  }
  return [...all.values()];
}

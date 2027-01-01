/**
 * Что библиотека кладёт экранам ISKCON ONE LOVE до их загрузки: подписи на языке страницы, книги Шрилы Прабхупады вместо
 * всего реестра приложения и место, где лежат их тексты. Этот файл исполняется раньше экранов (main.tsx грузит их после него).
 */
import spCatalog from "./catalog.json";
import spReady from "./ready.json";
import acharyaCatalog from "./acharya/catalog.json";
import acharyaReady from "./acharya/ready.json";
import en from "./en.json";
import ru from "./ru.json";
import { LANG, SHELF, baseOf, offBase, type Lang } from "../i18n";
import { BOOKS, WORK_TO_SLUG, SLUG_TO_WORK, AUDIO_WORKS, type BookData } from "../books";
import { verseSeg } from "../bookPath";

export interface Facts { id: string; slug: string; group: string; title: Record<Lang, string>; year?: Record<Lang, string>; about: Record<Lang, string>; edition?: Record<Lang, string>; note?: Record<Lang, string>; /** Чей труд: ключ AUTHORS. */ by?: string; /** Обложка: снимок во всю карточку, а не переплёт. */ photo?: number; publisher?: Record<Lang, string> }
export interface Ready { rev: string; words: number; verses: number; chapters: number; parts?: number; prose?: number; soon?: number; /** Язык самого текста, если он не язык страницы: подлинник, которому перевода нет. */ in?: Tongue }
export type Tongue = Lang | "bn" | "sa";
export const own = SHELF === "acharya";
const catalog = own ? acharyaCatalog : spCatalog, readyJson = own ? acharyaReady : spReady;
export const GROUPS = catalog.groups as { id: string; name: Record<Lang, string> }[];
const FACTS = catalog.books as unknown as Facts[];
const READY = readyJson as unknown as Record<Lang, Record<string, Ready>>;
/** Шифр книги в приложении, где он другой. */
const WORK: Record<string, string> = { nod: "brs" };
const LIB_OF: Record<string, string> = { brs: "nod" };
export const libId = (work: string): string => LIB_OF[work] ?? work;
export const facts = (work: string): Facts | undefined => FACTS.find((f) => f.id === libId(work));
export const ready = (work: string, lang: Lang = LANG): Ready | undefined => READY[lang][libId(work)];
export const jacketOf = (id: string, lang: Lang = LANG): string => `/media/library/covers/${READY[lang][id] ? lang : "en"}/${id}.jpg`;

/** Сохранённое место в книге, которой на языке экрана нет. Адрес не меняем. */
export interface OtherEdition { title: string; lang: Lang; href: string | null; id: string; tail: string[] }
export function otherEdition(path: string): OtherEdition | null {
  const clean = offBase(path).split(/[?#]/, 1)[0].replace(/\/+$/, ""), [slug, ...tail] = clean.slice(1).split("/");
  const f = FACTS.find((x) => x.slug === slug);
  if (!f || READY[LANG][f.id]) return null;
  const lang = LANG === "en" ? "ru" : "en", r = READY[lang][f.id];
  return { title: f.title[LANG], lang, href: r && !r.in && tail.length <= 3 && tail.every(Boolean) ? baseOf(lang) + clean : null, id: f.id, tail };
}

/** Кроме полки, проверяем файл именно того места: оглавление → глава → стих.
 * Адрес сохраняется исходный; не достраиваем его догадкой и не подменяем главу книгой. */
export async function otherEditionReady(edition: OtherEdition, signal: AbortSignal): Promise<boolean> {
  const r = READY[edition.lang][edition.id];
  if (!edition.href || !r || r.in) return false;
  const at = `/media/library/app/${edition.id}/${edition.lang}/${r.rev}/`;
  const get = async <T,>(name: string): Promise<T | null> => {
    const res = await fetch(at + name + ".json", { signal });
    if (res.status === 404) return null;
    if (!res.ok) throw new Error(String(res.status));
    return res.json() as Promise<T>;
  };
  type Row = { id: string; number: string; prose?: number };
  const toc = await get<{ chapters?: Row[]; divisions?: { chapters: Row[] }[] }>("toc");
  if (!toc) return false;
  const rows = toc.chapters ?? toc.divisions?.flatMap((d) => d.chapters) ?? [];
  if (!rows.length) return false;
  const tail = edition.tail;
  if (!tail.length) return true;
  const n = toc.divisions ? 2 : 1, id = (c: Row) => c.id.split(".").slice(1).join(".");
  const row = rows.find((c) => (toc.divisions ? id(c).split(".").slice(0, 2).join("/") : String(c.number)) === tail.slice(0, n).join("/"));
  if (!row || tail.length < n || tail.length > n + 1) return false;
  const chapter = await get<{ id: string; verses?: { ref: string }[]; blocks?: unknown[] }>("l/" + encodeURIComponent(id(row)));
  if (!chapter || chapter.id !== row.id) return false;
  if (tail.length === n) return !!(chapter.verses?.length || chapter.blocks?.length);
  const match = chapter.verses?.find((v) => verseSeg(v.ref) === tail[n]);
  if (!match) return false;
  const verse = await get<{ ref: string; division: string }>("v/" + encodeURIComponent(match.ref));
  return !!verse && verse.ref === match.ref && verse.division === row.id;
}

/** Книги, открытые на этом языке, в порядке каталога. */
export const shelf = (): { group: (typeof GROUPS)[number]; works: string[] }[] =>
  GROUPS.map((group) => ({ group, works: FACTS.filter((f) => f.group === group.id && READY[LANG][f.id]).map((f) => WORK[f.id] ?? f.id) })).filter((g) => g.works.length);
/** Книги, текста которых на сайте пока нет: и те, что ещё собираются, и те, для которых нужен файл издательства. */
export const waiting = (): { title: string; year?: string }[] => [
  ...FACTS.filter((f) => !READY.en[f.id] && !READY.ru[f.id]).map((f) => ({ title: f.title[LANG], year: f.year?.[LANG].split(",")[0] })),
  ...(catalog.waiting as { title: Record<Lang, string>; year?: string }[]).map((w) => ({ title: w.title[LANG], year: w.year })),
];
/** Книги, которые пока есть только на другом языке. */
export const elsewhere = (): Facts[] => { const to: Lang = LANG === "en" ? "ru" : "en"; return FACTS.filter((f) => !READY[LANG][f.id] && READY[to][f.id]); };

/** Полное имя и титул — одни на полке, на странице книги, в «Авторе» и на титуле PDF; так же пишет весь сайт. */
export const AUTHOR: Record<Lang, string> = {
  en: "His Divine Grace Abhay Caraṇāravinda Bhaktivedanta Swami Śrīla Prabhupāda, Founder-Ācārya of the International Society for Krishna Consciousness",
  ru: BOOKS.bg.author,
};
/** Имена двух ачарьев второй полки. */
const AUTHORS: Record<string, Record<Lang, string>> = acharyaCatalog.authors;
export const authorOf = (f: Facts | undefined): string => (f?.by ? AUTHORS[f.by] : AUTHOR)[LANG];
/** Имя полки: заголовок и название вкладки. */
export const SHELF_NAME: string = own ? acharyaCatalog.name[LANG] : LANG === "en" ? "Books by Śrīla Prabhupāda" : "Книги Шрилы Прабхупады";
const TONGUE: Record<Tongue, Record<Lang, string>> = { en: { en: "in English", ru: "на английском языке" }, ru: { en: "in Russian", ru: "на русском языке" }, bn: { en: "in Bengali", ru: "на бенгали" }, sa: { en: "in Sanskrit", ru: "на санскрите" } };
/** Большая книга открывается частями. */
const SOON: Record<Lang, [string, string]> = { en: ["The remaining parts are coming soon", "The remaining cantos are coming soon"], ru: ["Остальные части готовятся", "Остальные песни готовятся"] };
const num = (n: number) => (LANG === "en" ? n.toLocaleString("en-US") : n < 10000 ? String(n) : n.toLocaleString("ru-RU"));
const word = (n: number, e: string, r: [string, string, string]) => `${num(n)} ${LANG === "en" ? (n === 1 ? e : e + "s") : n % 10 === 1 && n % 100 !== 11 ? r[0] : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 10 || n % 100 >= 20) ? r[1] : r[2]}`;

function install(): void {
  const old = { ...BOOKS };
  for (const k of Object.keys(BOOKS)) delete BOOKS[k];
  for (const k of Object.keys(WORK_TO_SLUG)) delete WORK_TO_SLUG[k];
  for (const k of Object.keys(SLUG_TO_WORK)) delete SLUG_TO_WORK[k];
  for (const f of FACTS) {
    const r = READY[LANG][f.id]; if (!r) continue;
    const work = WORK[f.id] ?? f.id, was = old[work], ruBook = LANG === "ru" ? was : undefined;
    const b: BookData = {
      id: work, work, lib: f.id, slug: f.slug, publisher: own ? "" : "bbt",
      abbr: ruBook?.abbr,
      titleLine1: f.title[LANG],
      iast: LANG === "ru" ? f.title.en : "", hideCardIast: true, tagline: "",
      author: authorOf(f), description: f.photo ? "" : f.about[LANG], covers: f.photo ? [jacketOf(f.id)] : was?.covers ?? [], jacket: f.photo || was?.covers?.length ? undefined : jacketOf(f.id),
      chips: [
        ...(r.parts && f.id !== "nod" ? [word(r.parts, f.id === "sb" ? "canto" : "part", f.id === "sb" ? ["песнь", "песни", "песней"] : ["часть", "части", "частей"])] : []),
        ...(r.chapters > 3 ? [f.id === "lob" ? word(r.chapters, "text", ["текст", "текста", "текстов"]) : word(r.chapters, "chapter", ["глава", "главы", "глав"])] : []), ...(r.verses ? [word(r.verses, "verse", ["стих", "стиха", "стихов"])] : []), ...(f.year ? [f.year[LANG].split(",")[0]] : []), ...(r.in && r.in !== LANG ? [TONGUE[r.in][LANG]] : []),
      ],
      hierarchical: !!r.parts, prose: !!r.prose, soon: r.soon ? SOON[LANG][+(f.id === "sb")] : undefined,
    };
    BOOKS[work] = b; WORK_TO_SLUG[work] = f.slug; SLUG_TO_WORK[f.slug] = work;
  }
  /* Звук есть только по-русски: записи русской аудиобиблиотеки приложения. */
  /* Новые записи не открываем, пока владелец не ответил о разрешении на них: звучат только те, что уже стояли на сайте 29.12.2026. */
  for (const k of Object.keys(AUDIO_WORKS)) if (LANG === "en" || !["noi", "iso", "brs"].includes(k)) delete AUDIO_WORKS[k];
}

/** Папка книги в хранилище. */
export const store = (work: string): string | null => { const r = ready(work); return r ? `/media/library/app/${libId(work)}/${r.in ?? LANG}/${r.rev}/` : null; };
const file = (s: string) => encodeURIComponent(s);
/** Запрос экрана приложения → файл книги. null — такого в хранилище нет, экран спросит приложение (звук). */
export function libApi(path: string): string | null {
  const m = /^\/books\/([^/?#]+)\/(toc|chapters|(?:division|chapters)\/([^/?#]+)\/read|verses\/([^/?#]+))(#full)?$/.exec(path);
  const at = m && store(m[1]);
  if (!m || !at) return null;
  if (m[2] === "toc" || m[2] === "chapters") return at + "toc.json";
  if (m[4]) return `${at}v/${file(decodeURIComponent(m[4]).replace(/[\u2010-\u2015\u2212]/g, "-"))}.json`;
  const id = decodeURIComponent(m[3]).replace(new RegExp(`^${m[1]}\\.`), "");
  return `${at}${m[5] ? "c" : "l"}/${file(id)}.json`;
}
/** Печать: адрес печатной страницы библиотеки, а не приложения, и сборка книги, чтобы файл не взялся из старого запаса. */
const libPdf = (path: string): string => { const w = new URLSearchParams(path.split("?")[1]).get("work") ?? ""; return `${path}&lib=${LANG}&r=${ready(w)?.rev ?? ""}`; };

/** Тот же адрес на другом языке, если книга на нём есть; иначе полка. */
export function twin(path: string, slug: string | null): string {
  const to: Lang = LANG === "en" ? "ru" : "en", b = FACTS.find((f) => f.slug === slug);
  return b && !READY[to][b.id] ? baseOf(to) : (baseOf(to) + offBase(path)).replace(/\/+$/, "");
}

const g = globalThis as { __TX?: unknown; __LIBAPI?: unknown; __LIBPDF?: unknown };
g.__TX = LANG === "en" ? en : ru; g.__LIBAPI = libApi; g.__LIBPDF = libPdf;
install();

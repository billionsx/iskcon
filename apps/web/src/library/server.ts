/**
 * Библиотека на стороне воркера: какие адреса её, какие слова стоят в карточке ссылки, какие файлы хранилища открыты и печать в PDF.
 * Берут worker.ts. Словарей и текстов книг здесь нет: только каталог и счёт готовых книг.
 */
import type { Browser } from "@cloudflare/puppeteer";
import catalog from "./catalog.json";
import readyJson from "./ready.json";
import acharyaCatalog from "./acharya/catalog.json";
import acharyaReady from "./acharya/ready.json";
import aboutCatalog from "./about/catalog.json";

import { ABOUT_ROOT, ABOUT_READY as aboutReady } from "./about/availability";
import { at as addressOf, isOpen as openIn, langAt, twins as twinsAt, type Lang as Tongue } from "../dhama/langs";

type Lang = "en" | "ru";
type Pair = Record<Lang, string>;
export interface LibBook { id: string; slug: string; title: Pair; about: Pair; year?: Pair; by?: string }
export interface Side { root: string; books: LibBook[]; ready: Record<Lang, Record<string, { rev: string; in?: string }>>; name: Pair; image: string }
/** Полки: у каждой свой корень, каталог и счёт готовых книг. */
const SIDES: Side[] = [
  { root: "/prabhupada-books", books: catalog.books as unknown as Side["books"], ready: readyJson as Side["ready"], name: { en: "Books by Śrīla Prabhupāda", ru: "Книги Шрилы Прабхупады" }, image: "/share/prabhupada-books.jpg" },
  { root: "/acharya-books", books: acharyaCatalog.books as unknown as Side["books"], ready: acharyaReady as Side["ready"], name: acharyaCatalog.name, image: "/media/persona/bhaktivinoda/share-en.jpg" },
];
SIDES.push({ root: ABOUT_ROOT, books: aboutCatalog.books as unknown as Side["books"], ready: aboutReady as Side["ready"], name: aboutCatalog.name, image: "/share/prabhupada-books.jpg" });
const BOOKS = SIDES.flatMap((s) => s.books.map((b) => ({ ...b, side: s })));
const SITE: Pair = { en: "Mahābhāva Dhāma", ru: "Махабхава Дхама" };
const LIB_OF: Record<string, string> = { brs: "nod" };
/** Место в библиотеке: полка, книга и хвост адреса внутри неё. Слова места для страницы без скриптов и карта сайта: ./seo.ts. */
export interface Place { side: Side; lang: Lang; book?: LibBook; tail: string[] }
export const libBase = (s: Side, l: Lang) => (l === "ru" ? "/ru" : "") + s.root;
export const libSides = SIDES, siteName = SITE;
export function placeAt(path: string): Place | null {
  let p: string; try { p = decodeURIComponent(path); } catch { return null; }
  const side = SIDES.find((s) => new RegExp(`^(?:/ru)?${s.root}(?:/|$)`).test(p)); if (!side) return null;
  const lang: Lang = p.startsWith("/ru/") ? "ru" : "en", [slug, ...tail] = p.slice(libBase(side, lang).length + 1).split("/"), book = side.books.find((b) => b.slug === slug);
  return tail.length > 3 || tail.includes("") || (slug && !book) ? null : { side, lang, book, tail };
}
const TABS = /^(?:search|favorites|notes|note\/[^/]+|print)$/;

/** open: страница для поисковика. Поиск, избранное, заметки и печать это экраны читателя, их в поиске нет. */
export interface LibPage { open: boolean; lang: Lang; title: string; description: string; image: string; url: string; en: string; ru: string; /** Языки, на которых страница есть на самом деле: тег → адрес. */ twins: [string, string][] }
/** Полка на хинди и бенгали: готовая страница (shelf.build.ts). Книга внутри неё пока открывается по-английски. */
export function shelfAt(path: string): { page?: string; lang?: Tongue; move?: string } | null {
  const [lang, slug] = langAt(path); if (lang === "en" || lang === "ru") return null;
  const side = SIDES.find((s) => slug === s.root.slice(1) || slug.startsWith(s.root.slice(1) + "/")); if (!side || !openIn(lang, side.root.slice(1))) return null;
  const home = addressOf(lang, side.root.slice(1)); if (path === home) return { page: `/shelf-pages/${lang}-${side.root.slice(1)}`, lang };
  if (slug === side.root.slice(1)) return { move: home };
  const book = side.books.find((b) => b.slug === slug.split("/")[1]); return { move: book && side.ready.en[book.id] ? addressOf("en", slug) : home };
}
/** Страница библиотеки по адресу. move — книги на этом языке нет или адрес не её: ведём на полку. */
export function libraryAt(path: string): { page?: LibPage; move?: string } | null {
  const side = SIDES.find((s) => new RegExp(`^(?:/ru)?${s.root}(?:/|$)`).test(path)); if (!side) return null;
  const ru = path.startsWith("/ru/"), READY = side.ready, NAME = side.name;
  const lang: Lang = ru ? "ru" : "en", base = (l: Lang) => (l === "ru" ? "/ru" : "") + side.root, rest = path.slice(base(lang).length).replace(/^\/|\/$/g, "");
  const make = (open: boolean, title: string, description: string, image: string, en: string, ru: string, has: Lang[] = ["en", "ru"]): { page: LibPage } => ({ page: { open, lang, title, description, image, url: lang === "ru" ? ru : en, en, ru, twins: [...has.map((l): [string, string] => [l, l === "ru" ? ru : en]), ["x-default", has.includes("en") ? en : ru]] } });
  const home = () => make(!rest, `${NAME[lang]}. ${SITE[lang]}`, side.root === ABOUT_ROOT ? (lang === "ru" ? "Библиографический каталог. Тексты открываются после проверки издания, полноты и прав." : "Bibliographic catalogue. Reading is available after edition, completeness and rights verification.") : lang === "ru" ? "Чтение, поиск, закладки, заметки и печать." : "Reading, search, bookmarks, notes and printing.", side.image, base("en"), base("ru"));
  if (!rest || TABS.test(rest)) return home();
  const slug = rest.split("/")[0], b = side.books.find((x) => x.slug === slug), other: Lang = lang === "ru" ? "en" : "ru";
  if (!b || !READY[lang][b.id]) return { move: b && READY[other][b.id] ? `${base(other)}/${slug}` : base(lang) };
  const at = (l: Lang) => (READY[l][b.id] ? `${base(l)}/${rest}` : base(l));
  const deep = rest !== slug, own = !READY[lang][b.id].in && !!placeAt(path);   // главу и стих открываем там, где текст на языке страницы
  // Без оглавления из хранилища одинаковая аннотация не должна стать описанием трёх разных книг.
  const lectures = side === SIDES[0] && b.about.en === "From his lectures.";
  const description = !lectures ? b.about[lang] : lang === "ru"
    ? `«${b.title.ru}». По лекциям Шрилы Прабхупады.`
    : `${b.title.en}. Based on lectures by Śrīla Prabhupāda.`;
  return make(!deep || own, `${b.title[lang]}. ${SITE[lang]}`, description, `/share/books/${lang}-${b.id}.jpg`, at("en"), at("ru"), (["en", "ru"] as const).filter((l) => READY[l][b.id]));
}

/** Полки и открытые книги: тег языка → адрес. Для карты сайта. */
export const libraryBooks = (): Partial<Record<Tongue, string>>[] => SIDES.flatMap((s) => [
  Object.fromEntries(twinsAt(s.root.slice(1)).filter(([t]) => t !== "x-default")),
  ...s.books.filter((b) => s.ready.en[b.id] || s.ready.ru[b.id]).map((b) => ({ ...(s.ready.en[b.id] ? { en: `${s.root}/${b.slug}` } : {}), ...(s.ready.ru[b.id] ? { ru: `/ru${s.root}/${b.slug}` } : {}) })),
]);

/** Файл хранилища по открытому адресу. Собранные страницы источника (library/raw/) наружу не отдаются, кроме обложек. */
export function libraryKey(path: string): string | null | undefined {
  if (!path.startsWith("/media/library/")) return undefined;
  const c = /^\/media\/library\/covers\/(en|ru)\/([a-z]+)\.jpg$/.exec(path); if (c) return `library/raw/covers/${c[1]}/${c[2]}.jpg`;
  let p: string; try { p = decodeURIComponent(path); } catch { return null; }
  const t = /^\/media\/(library\/app\/[a-z]+\/(?:en|ru|bn|sa)\/[0-9a-f]{10}\/(?:toc|x|(?:l|c|v|x)\/[\p{L}\p{N}._-]+)\.json)$/u.exec(p);
  return t ? t[1] : null;
}

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const strip = (s: string) => s.replace(/[\\/:*?"<>|]+/g, " ").replace(/\s+/g, " ").trim();

/** PDF стиха, главы, книги или её части. Части длинных книг печатаются по очереди в одной вкладке и сшиваются. */
export async function libraryPdf(url: URL, launch: () => Promise<Browser>, pdfLib: () => Promise<typeof import("pdf-lib")["PDFDocument"]>): Promise<Response> {
  const q = url.searchParams, get = (k: string) => q.get(k) ?? "", bad = (s: string, n = 400) => new Response(s, { status: n, headers: { "X-Robots-Tag": "noindex", "Cache-Control": "no-store" } });
  const lang: Lang = get("lib") === "en" ? "en" : "ru", work = get("work"), id = LIB_OF[work] ?? work, book = BOOKS.find((b) => b.id === id), rev = book?.side.ready[lang][id]?.rev;
  if (!book || !rev) return bad("bad request");
  const kind = get("kind"), e = encodeURIComponent, print = (s: string) => `${url.origin}${lang === "ru" ? "/ru" : ""}${book.side.root}/print?work=${e(work)}&pdf=${s}`;
  const pages: string[] = []; let name = book.title[lang], key = "";
  if (kind === "verse" && get("ref")) { pages.push(print(`verse&ref=${e(get("ref"))}`)); name += `. ${get("ref")}`; }
  else if (kind === "chapter" && (get("div") || get("n"))) { pages.push(print(get("div") ? `chapter&div=${e(get("div"))}` : `chapter&n=${e(get("n"))}`)); name += `. ${get("div").split(".").slice(1).join(".") || get("n")}`; }
  else if (kind === "book") { pages.push(print("book&cover=1")); key = "book"; }
  else if (kind === "lilamerged" && get("lila")) {
    for (const r of get("ranges").split(",").filter(Boolean).slice(0, 40)) { const [a, b] = r.split("-"); pages.push(print(`lila&lila=${e(get("lila"))}&from=${e(a)}&to=${e(b ?? a)}${pages.length ? "" : "&cover=1"}`)); }
    name += `. ${get("label") || get("lila")}`; key = "part-" + get("lila") + "-" + pages.length;
  }
  if (!pages.length) return bad("bad request");
  const edge = (caches as unknown as { default: Cache }).default, ck = key ? new Request(`https://pdfcache.internal/library/2/${id}/${lang}/${rev}/${e(key)}`) : null;
  if (ck) { try { const hit = await edge.match(ck); if (hit) return hit; } catch { /* промах */ } }
  let br: Browser | undefined;
  try {
    br = await launch(); const page = await br.newPage(); page.setDefaultTimeout(280000);
    await page.setViewport({ width: 820, height: 1160, deviceScaleFactor: key ? 1 : 2 });
    const parts: Uint8Array[] = [];
    for (const to of pages) {
      await page.goto(to, { waitUntil: "domcontentloaded", timeout: 60000 });
      await page.waitForFunction("window.__pdfReady === true || !!window.__pdfError", { timeout: 180000 });
      const err = await page.evaluate("window.__pdfError") as string | undefined; if (err) return bad("pdf: " + err, 500);     // недособранный файл не отдаём
      const head = String(await page.evaluate("window.__pdfHeader") ?? name), font = "font-family:Georgia,'Times New Roman',serif;-webkit-print-color-adjust:exact;print-color-adjust:exact;";
      parts.push(await page.pdf({
        format: "A4", printBackground: true, timeout: 270000, displayHeaderFooter: true, margin: { top: "20mm", bottom: "22mm", left: "18mm", right: "18mm" },
        headerTemplate: `<div style="width:100%;padding:0 16mm;text-align:center;${font}font-size:8px;color:#9a9a9e;">${esc(head)}</div>`,
        footerTemplate: `<div style="width:100%;padding:0 18mm;text-align:center;line-height:1.45;color:#8a8a8e;${font}">${pages.length === 1 ? '<div style="font-size:8px;"><span class="pageNumber"></span> / <span class="totalPages"></span></div>' : ""}<div style="font-size:8.5px;letter-spacing:1px;margin-top:2.5px;">MAHĀBHĀVA DHĀMA</div><div style="font-size:8px;color:#a7a8b0;">${esc(url.host)}</div></div>`,
      }) as unknown as Uint8Array);
    }
    let out = parts[0];
    if (parts.length > 1) { const P = await pdfLib(), all = await P.create(); for (const b of parts) { const d = await P.load(b); for (const p of await all.copyPages(d, d.getPageIndices())) all.addPage(p); } out = await all.save(); }
    const res = new Response(out as unknown as BodyInit, { headers: { "Content-Type": "application/pdf", "Content-Disposition": `inline; filename*=UTF-8''${e(strip(name) + ".pdf")}`, "X-Robots-Tag": "noindex", "Cache-Control": ck ? "public, max-age=31536000, immutable" : "no-store" } });
    if (ck) { try { await edge.put(ck, res.clone()); } catch { /* запас не обязателен */ } }
    return res;
  } catch (x) { return bad("pdf: " + (x instanceof Error ? x.message : String(x)), 500); } finally { try { await br?.close(); } catch { /* уже закрыт */ } }
}

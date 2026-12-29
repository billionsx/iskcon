/**
 * Книга dāsa «GAURANGA!»: страница книги и чтение на двух языках интерфейса.
 * Текст книги живёт в book.json и берётся слово в слово из печатного издания 2011 года; менять его нельзя.
 * Зовётся из vite.config.ts при каждой сборке. Отдельно: bun apps/web/src/dhama/book/build.ts <папка>
 * Файлы EPUB и PDF собирает tools/dhama/book_files.py из того же book.json.
 */
import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { set } from "../persons/kit";
import { ORIGIN, ROUTES } from "../../routes";
import { footBar, globalBar, localBar, type Menu } from "../menu/menu";

type Lang = "en" | "ru";
type Block = ["p" | "i", string] | ["gap"];
interface Chapter { n: number; title: string; text: Block[] }
interface Part { name: string; title: string; epigraph: string; by: string; chapters: Chapter[] }
interface Book { title: string; subtitle: string; author: string; year: number; isbn: string; words: number; front: string[]; parts: Part[]; after: { wish: string; text: string[]; about: string; thanks: string } }

const ALL: Lang[] = ["en", "ru"], SLUG = "gauranga-book", MEDIA = `/${SLUG}`;
const at = (l: Lang, read = false) => `${l === "ru" ? "/ru" : ""}/${SLUG}${read ? "/read" : ""}`;
const read = <T,>(f: string): T => JSON.parse(readFileSync(f, "utf8")) as T;
const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;");
/** Набор: тире не начинает строку, предлог из одной буквы её не кончает. Меняется только вид пробела. */
const glue = (s: string) => s.replace(/ (?=[—–])/g, "\u00a0").replace(/(^|[\s(«])([авикосуя]) /gi, "$1$2\u00a0").replace(/(\u00a0)([авикосуя]) /gi, "$1$2\u00a0");
/** Слова автора: ни одной замены, только курсив издания. */
const own = (s: string) => esc(glue(s)).replace(/\u0002/g, "<em>").replace(/\u0003/g, "</em>");

const count = (n: number, one: string, few: string, many: string) => (n % 10 === 1 && n % 100 !== 11 ? one : n % 10 > 1 && n % 10 < 5 && (n % 100 < 12 || n % 100 > 14) ? few : many);
const I = (d: string, box = 24) => `<svg viewBox="0 0 ${box} ${box}" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
const CHEVRON = `<svg viewBox="0 0 15 9" aria-hidden="true"><path d="M1.5 1.5l6 6 6-6" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
const SIGN = {
  close: I(`<path d="M6 6l12 12M18 6L6 18"/>`), list: I(`<path d="M8.5 6.5h11M8.5 12h11M8.5 17.5h11"/><path d="M4.4 6.5h.01M4.4 12h.01M4.4 17.5h.01" stroke-width="2.4"/>`),
  search: I(`<circle cx="10.8" cy="10.8" r="6"/><path d="M15.4 15.4L20 20"/>`), mark: I(`<path class="fill" d="M7 4.5h10a1 1 0 0 1 1 1V20l-6-4.4L6 20V5.5a1 1 0 0 1 1-1z"/>`),
  next: I(`<path d="M9 5l7 7-7 7"/>`), prev: I(`<path d="M15 5l-7 7 7 7"/>`),
};

function head(l: Lang, u: (k: string) => string, css: string, o: { read?: boolean } = {}): string {
  const url = ORIGIN + at(l, o.read), share = `${ORIGIN}${MEDIA}/share.jpg`;
  return `<!doctype html>
<html lang="${l}">
<head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${esc(u("title"))}</title><meta name="description" content="${esc(u("description"))}">
<meta name="robots" content="noindex, nofollow, noarchive"><meta name="theme-color" content="#000000">
<link rel="canonical" href="${url}">${ALL.map((x) => `<link rel="alternate" hreflang="${x}" href="${ORIGIN}${at(x, o.read)}">`).join("")}<link rel="alternate" hreflang="x-default" href="${ORIGIN}${at("en", o.read)}">
<meta property="og:type" content="book"><meta property="og:site_name" content="Mahābhāva Dhāma"><meta property="og:title" content="${esc(u("title"))}"><meta property="og:description" content="${esc(u("description"))}"><meta property="og:url" content="${url}"><meta property="og:image" content="${share}"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta name="twitter:card" content="summary_large_image">
<link rel="icon" type="image/svg+xml" href="/favicon.svg"><link rel="apple-touch-icon" href="/apple-touch-icon.png">
<link rel="stylesheet" href="${css}">
`;
}

function landing(b: Book, l: Lang, ui: Record<string, Record<Lang, string>>, css: string, js: string, size: (f: string) => string, pages: number): string {
  const u = (k: string) => ui[k][l], t = (k: string) => set(u(k), l), other: Lang = l === "en" ? "ru" : "en", home = l === "en" ? ROUTES.home() : ROUTES.homeRu();
  const total = b.parts.reduce((n, p) => n + p.chapters.length, 0), hours = Math.round(b.words / 180 / 60);
  const ru = l === "en" ? ' lang="ru"' : "", span = (p: Part) => `${p.chapters[0].n}–${p.chapters[p.chapters.length - 1].n}`;
  const dasa = (s: string) => s.replace("dāsa", `<a class="dasa" href="https://t.me/anudasa">dāsa</a>`);
  /* меню одно на весь сайт: ../menu/ */
  const menu: Menu = { l: l === "ru" ? 1 : 0, here: SLUG, other: at(other), name: b.title, title: `${b.title} ${u("subtitle")}`, places: [{ label: u("about"), href: "#about" }, { label: u("contents"), href: "#contents" }, { label: u("download"), href: "#download" }], more: [{ label: u("read"), href: at(l, true) }] };
  const notes = `<h2>${t("edition")}</h2><p>${t("edition1")}</p><p>${t("edition2")}</p><p>${t("edition3")}</p>`;
  return `${head(l, u, css)}<link rel="preload" as="image" imagesrcset="${MEDIA}/cover-480.webp 480w, ${MEDIA}/cover-960.webp 960w" imagesizes="(max-width: 734px) 62vw, 420px" fetchpriority="high">
</head>
<body class="dhs">
${globalBar(menu)}${localBar(menu)}
<main>
<section class="hero">
<a class="cover" href="${at(l, true)}" tabindex="-1" aria-hidden="true"><img src="${MEDIA}/cover-960.webp" srcset="${MEDIA}/cover-480.webp 480w, ${MEDIA}/cover-960.webp 960w, ${MEDIA}/cover-1462.webp 1462w" sizes="(max-width: 734px) 62vw, 420px" width="1462" height="2026" alt="${esc(u("cover"))}" fetchpriority="high"></a>
<div class="hero-words"><h1>${esc(b.title)}</h1><p class="sub">${t("subtitle")}</p><p class="by">${dasa(t("by"))}</p>
<div class="go"><a class="pill" data-read data-resume="${esc(u("resume"))}" href="${at(l, true)}">${t("read")}</a><a class="pill quiet" href="#download">${t("download")}</a></div>
<p class="place" data-place hidden></p>${u("inRussian") ? `<p class="note">${t("inRussian")}</p>` : ""}</div>
</section>
<section id="about" class="about"><div class="blurb"><p>${esc(glue(u("blurb1")))}</p><p>${esc(glue(u("blurb2")))}</p></div><p class="phrase">${t("phrase")}</p>
<dl class="facts"><div><dd>${b.parts.length}</dd><dt>${t("nParts")}</dt></div><div><dd>${total}</dd><dt>${t("nChapters")}</dt></div><div><dd>${hours}</dd><dt>${t("nHours")}</dt></div><div><dd>${b.year}</dd><dt>${t("nYear")}</dt></div></dl></section>
<section id="contents" class="contents"><h2>${t("contents")}</h2>
${b.parts.map((p, i) => `<details><summary><span${ru}>${own(p.name)}</span><small>${span(p)}</small>${CHEVRON}</summary><ol${ru} start="${p.chapters[0].n}">${p.chapters.map((c) => `<li><a data-n="${c.n}" href="${at(l, true)}#c${c.n}"><i>${c.n}</i><span>${own(c.title)}</span></a></li>`).join("")}</ol></details>`).join("\n")}
</section>
<section id="download" class="download"><h2>${t("download")}</h2><div class="files">
<div class="file"><h3>EPUB</h3><p>${esc(glue(u("epub")))}</p><small>${size("GAURANGA.epub")}</small><a class="pill" href="${MEDIA}/GAURANGA.epub" download>${t("getEpub")}</a></div>
<div class="file"><h3>PDF</h3><p>${esc(glue(u("pdf")))}</p><small>${size("GAURANGA.pdf")} · ${pages} ${esc(l === "ru" ? count(pages, "страница", "страницы", "страниц") : u("pages"))}</small><a class="pill" href="${MEDIA}/GAURANGA.pdf" download>${t("getPdf")}</a></div>
</div></section>
</main>
<div class="end"><div class="go"><a class="pill" href="${home}">${t("toHome")}</a><button type="button" class="pill quiet share" data-done="${esc(u("copied"))}">${t("share")}</button></div></div>
${footBar(menu, notes)}
<script src="${js}" defer></script>
</body>
</html>
`;
}

function reader(b: Book, l: Lang, ui: Record<string, Record<Lang, string>>, css: string, js: string): string {
  const u = (k: string) => ui[k][l], a = (k: string) => esc(u(k)), btn = (id: string, k: string, sign: string, more = "") => `<button type="button" id="${id}" aria-label="${a(k)}" title="${a(k)}"${more}>${sign}</button>`;
  const words = Object.fromEntries(["addMark", "dropMark", "none", "found", "noMarks", "page", "of", "left", "left1", "last"].map((k) => [k, u(k)]));
  const seg = (name: string, k: string, xs: [string, string][]) => `<fieldset class="seg" data-set="${name}"><legend>${a(k)}</legend>${xs.map(([v, w]) => `<label><input type="radio" name="${name}" value="${v}"><span>${a(w)}</span></label>`).join("")}</fieldset>`;
  const block = (x: Block) => (x[0] === "gap" ? `<hr>` : `<p${x[0] === "i" ? ' class="v"' : ""}>${own(x[1])}</p>`);
  return `${head(l, u, css, { read: true })}</head>
<body data-back="${at(l)}" data-words="${esc(JSON.stringify(words))}">
<script>(function(){try{var s=JSON.parse(localStorage.getItem("gauranga-book")||"{}").set||{},d=document.documentElement;d.dataset.js="";if(s.theme)d.dataset.theme=s.theme;d.dataset.font=s.font||"serif";d.dataset.mode=s.mode||"paged"}catch(e){document.documentElement.dataset.js=""}})()</script>
<header id="top"><div>${`<a href="${at(l)}" id="back" aria-label="${a("toBook")}" title="${a("toBook")}">${SIGN.close}</a>`}${btn("toc-b", "contents", SIGN.list)}</div><p id="now" aria-live="polite">${esc(b.title)}</p><div>${btn("find-b", "search", SIGN.search)}${btn("look-b", "look", `<span class="aa" aria-hidden="true"><i>A</i>A</span>`)}${btn("mark-b", "addMark", SIGN.mark, ' aria-pressed="false"')}</div></header>
<main id="book" lang="ru" tabindex="-1"><div id="track">
<section class="s cover" id="cover" data-t="${esc(b.title)}"><img src="${MEDIA}/cover-960.webp" srcset="${MEDIA}/cover-480.webp 480w, ${MEDIA}/cover-960.webp 960w, ${MEDIA}/cover-1462.webp 1462w" sizes="(max-width: 734px) 86vw, 560px" width="1462" height="2026" alt="${a("cover")}"></section>
<section class="s front" id="front" data-t="${esc(b.title)}"><div>${b.front.map((x) => `<p>${own(x)}</p>`).join("")}</div></section>
${b.parts.map((p, i) => `<section class="s part" id="p${i + 1}" data-t="${esc(p.name)}"><div><p class="nth">${own(p.title)}</p><h1>${own(p.name)}</h1><blockquote><p>${own(p.epigraph)}</p><footer>${own(p.by)}</footer></blockquote></div></section>
${p.chapters.map((c) => `<section class="s ch" id="c${c.n}" data-t="${esc(c.title)}"><h2>${own(c.title)}</h2>${c.text.map(block).join("")}</section>`).join("\n")}`).join("\n")}
<section class="s after" id="after" data-t="${esc(b.title)}"><div>${b.after.text.map((x) => `<p>${own(x)}</p>`).join("")}<p>${own(b.after.about)}</p><p>${own(b.after.thanks)}</p><p class="wish">${own(b.after.wish)}</p></div></section>
</div></main>
${btn("prev", "prev", SIGN.prev)}${btn("next", "next", SIGN.next)}
<footer id="foot"><input type="range" id="seek" min="0" max="1000" value="0" aria-label="${a("place")}"><p><span id="page"></span><span id="rest"></span></p></footer>
<dialog id="toc" class="sheet" tabindex="-1" autofocus aria-label="${a("contents")}"><div class="sheet-top"><fieldset class="seg tabs"><label><input type="radio" name="tab" value="list" checked><span>${a("contents")}</span></label><label><input type="radio" name="tab" value="marks"><span>${a("marks")}</span></label></fieldset><button type="button" class="x" aria-label="${a("close")}">${SIGN.close}</button></div>
<nav id="list" lang="ru" class="roll"><a href="#cover">${esc(b.title)}</a>${b.parts.map((p, i) => `<a class="pt" href="#p${i + 1}">${own(p.name)}</a>${p.chapters.map((c) => `<a href="#c${c.n}"><i>${c.n}</i><span>${own(c.title)}</span></a>`).join("")}`).join("")}</nav><div id="marks" class="roll" hidden></div></dialog>
<dialog id="find" class="sheet" tabindex="-1" autofocus aria-label="${a("search")}"><div class="sheet-top"><label class="field">${SIGN.search}<input type="search" id="q" placeholder="${a("search")}" aria-label="${a("search")}" autocomplete="off" autocorrect="off" spellcheck="false" enterkeyhint="search"></label><button type="button" class="x" aria-label="${a("close")}">${SIGN.close}</button></div><div id="hits" class="roll" lang="ru"></div></dialog>
<dialog id="look" class="pop" tabindex="-1" autofocus aria-label="${a("look")}"><div class="size">${btn("less", "smaller", "A")}<output id="step" aria-hidden="true">${"<i></i>".repeat(9)}</output>${btn("more", "larger", "A")}</div>
<fieldset class="tones" data-set="theme"><legend>${a("colour")}</legend>${["white", "paper", "grey", "black"].map((k) => `<label class="tone-${k}"><input type="radio" name="theme" value="${k}"><span lang="ru" aria-hidden="true">Аа</span><b>${a(k)}</b></label>`).join("")}</fieldset>
${seg("font", "font", [["serif", "serif"], ["sans", "sans"]])}${seg("mode", "mode", [["paged", "paged"], ["scroll", "scroll"]])}</dialog>
<script src="${js}" defer></script>
</body>
</html>
`;
}

/** Проверка: книга целая, у интерфейса есть оба языка. */
export function check(b: Book, ui: Record<string, Record<Lang, string>>): string[] {
  const bad: string[] = [], ch = b.parts.flatMap((p) => p.chapters), words = ch.flatMap((c) => c.text).reduce((n, x) => n + (x[1] ? x[1].split(/\s+/).filter(Boolean).length : 0), 0);
  ch.forEach((c, i) => { if (c.n !== i + 1 || !c.title || !c.text.length) bad.push(`глава ${i + 1}: нарушен порядок или нет текста`); });
  if (ch.length !== 85 || words !== b.words) bad.push(`в книге 85 глав и ${b.words} слов, а в файле ${ch.length} и ${words}`);
  for (const [k, v] of Object.entries(ui)) { for (const l of ALL) if (typeof v[l] !== "string" || (!v[l] && k !== "inRussian")) bad.push(`ui.${k}: нет текста на языке «${l}»`); if (/[А-Яа-яЁё]/.test(v.en)) bad.push(`ui.${k}: в английском тексте русские буквы`); }
  return bad;
}

export function build(root: string, out: string | null, files: string): string[] {
  const b = read<Book>(join(root, "book.json")), ui = read<Record<string, Record<Lang, string>>>(join(root, "ui.json")), bad = check(b, ui);
  if (bad.length) throw new Error(`Книга не собрана:\n  ${bad.join("\n  ")}`);
  if (!out) return [];
  const put = (f: string, s: string) => { const to = join(out, f); mkdirSync(dirname(to), { recursive: true }); writeFileSync(to, s); return "/" + f; };
  const text = (f: string) => readFileSync(join(root, f), "utf8"), named = (n: string, ext: string, s: string) => put(`assets/${n}-${createHash("sha256").update(s).digest("hex").slice(0, 10)}.${ext}`, s);
  const css = named("book", "css", text("../standard.css") + "\n" + text("../menu/menu.css") + "\n" + text("book.css")), js = named("book", "js", text("../menu/menu.client.js").replace(/^export /gm, "") + "\n" + text("book.client.js")), rcss = named("reader", "css", text("reader.css")), rjs = named("reader", "js", text("reader.client.js"));
  const { pages } = read<{ pages: number }>(join(files, "files.json")), made: string[] = [];
  for (const l of ALL) {
    const size = (f: string) => { const n = statSync(join(files, f)).size, mb = n / 1048576; return mb >= 1 ? `${mb.toFixed(1).replace(".", l === "ru" ? "," : ".")} ${ui.mb[l]}` : `${Math.round(n / 1024)} ${ui.kb[l]}`; };
    made.push(put(`book-pages/${l}-index.html`, landing(b, l, ui, css, js, size, pages)), put(`book-pages/${l}-read.html`, reader(b, l, ui, rcss, rjs)));
  }
  return made;
}

if ((import.meta as unknown as { main?: boolean }).main) {
  const root = import.meta.dirname, to = process.argv[2] ?? null;
  try { console.log(build(root, to, join(root, "../../../public/gauranga-book")).join("\n")); } catch (e) { console.error((e as Error).message); process.exit(1); }
}

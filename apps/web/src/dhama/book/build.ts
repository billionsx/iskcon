/**
 * Книга dāsa «GAURANGA!»: страница книги и чтение на всех языках сайта (../langs.ts).
 * Русский текст живёт в book.json и берётся слово в слово из печатного издания 2011 года; менять его нельзя. Остальные в book.<язык>.json, абзац в абзац с русским; слова страницы в ui.json.
 * Зовётся из vite.config.ts при каждой сборке. Отдельно: bun apps/web/src/dhama/book/build.ts <папка>
 * Файлы EPUB и PDF собирает tools/dhama/book_files.py из тех же файлов.
 */
import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { articles, notePage } from "../editorial/notes";
import { authorPage } from "./author";
import { sClassPage } from "./s-class";
import { tonguesOf } from "../langs";
import { set } from "../persons/kit";
import { ORIGIN } from "../../routes";
import { LANG_LIST, at as siteAt, indic, langsOf, type Lang } from "../langs";
import { footBar, globalBar, localBar, nextBar, type Menu } from "../menu/menu";

type Block = ["p" | "i", string] | ["gap"];
interface Chapter { n: number; title: string; text: Block[] }
interface Part { name: string; title: string; epigraph: string; by: string; chapters: Chapter[] }
interface Book { title: string; subtitle: string; author: string; year: number; words: number; front: string[]; parts: Part[]; after: { wish: string; text: string[]; about: string; thanks: string } }

const SLUG = "gauranga-book", ALL = LANG_LIST, OPEN = langsOf(SLUG), media = (l: Lang) => `/${SLUG}${l === "ru" ? "" : `/${l}`}`;
const at = (l: Lang, read = false) => siteAt(l, SLUG + (read ? "/read" : ""));
const read = <T,>(f: string): T => JSON.parse(readFileSync(f, "utf8")) as T;
const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;");
/** Русский набор: тире не начинает строку, предлог из одной буквы её не кончает. Меняется только вид пробела. */
const glue = (s: string) => s.replace(/ (?=[—–])/g, "\u00a0").replace(/(^|[\s(«])([авикосуя]) /gi, "$1$2\u00a0").replace(/(\u00a0)([авикосуя]) /gi, "$1$2\u00a0");
/** Санскритские имена в английском тексте не переносятся: словарь делит их неверно. */
const names = (s: string) => s.replace(/[\p{L}\p{M}’-]*[āīūṛṝḷṃṁḥṅñṇṭḍśṣĀĪŪṚṬḌṆŚṢ][\p{L}\p{M}’-]*/gu, '<span class="nm">$&</span>');
/** Слова автора: ни одной замены, только курсив издания. */
const own = (s: string, l: Lang) => (l === "ru" ? esc(glue(s)) : names(esc(s))).replace(/\u0002/g, "<em>").replace(/\u0003/g, "</em>");

/** Место читателя своё у каждого языка: страницы у книг разные. */
const KEY = (l: Lang) => (l === "ru" ? SLUG : `${SLUG}-${l}`);
/** Сколько слов в минуту читают вслух про себя: слова у языков разной длины. */
const PACE: Record<Lang, number> = { en: 220, ru: 180, hi: 210, bn: 170 };
/** Образец букв на кнопках вида страницы: мелкая, крупная и пара. */
const LETTER: Record<Lang, [one: string, pair: string]> = { en: ["A", "Aa"], ru: ["A", "Аа"], hi: ["अ", "अआ"], bn: ["অ", "অআ"] };

const count = (n: number, one: string, few: string, many: string) => (n % 10 === 1 && n % 100 !== 11 ? one : n % 10 > 1 && n % 10 < 5 && (n % 100 < 12 || n % 100 > 14) ? few : many);
const I = (d: string, box = 24) => `<svg viewBox="0 0 ${box} ${box}" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
const CHEVRON = `<svg viewBox="0 0 15 9" aria-hidden="true"><path d="M1.5 1.5l6 6 6-6" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
const SIGN = {
  close: I(`<path d="M6 6l12 12M18 6L6 18"/>`), list: I(`<path d="M8.5 6.5h11M8.5 12h11M8.5 17.5h11"/><path d="M4.4 6.5h.01M4.4 12h.01M4.4 17.5h.01" stroke-width="2.4"/>`),
  search: I(`<circle cx="10.8" cy="10.8" r="6"/><path d="M15.4 15.4L20 20"/>`), mark: I(`<path class="fill" d="M7 4.5h10a1 1 0 0 1 1 1V20l-6-4.4L6 20V5.5a1 1 0 0 1 1-1z"/>`),
  next: I(`<path d="M9 5l7 7-7 7"/>`), prev: I(`<path d="M15 5l-7 7 7 7"/>`),
};

function head(l: Lang, u: (k: string) => string, css: string, o: { read?: boolean; about?: string } = {}): string {
  const url = ORIGIN + at(l, o.read), share = `${ORIGIN}${media(l)}/share.jpg`;
  /* у чтения свои заголовок и описание: имена глав, а не те же слова, что на странице книги */
  const title = o.read ? `${u("read")} ${u("title")}` : u("title"), about = o.about ?? u("description");
  return `<!doctype html>
<html lang="${l}">
<head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${esc(title)}</title><meta name="description" content="${esc(about)}">
<meta name="robots" content="noindex, nofollow, noarchive"><meta name="theme-color" content="#000000">
<link rel="canonical" href="${url}">${OPEN.map((x) => `<link rel="alternate" hreflang="${x}" href="${ORIGIN}${at(x, o.read)}">`).join("")}<link rel="alternate" hreflang="x-default" href="${ORIGIN}${at("en", o.read)}">
<meta property="og:type" content="book"><meta property="og:site_name" content="Mahābhāva Dhāma"><meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(about)}"><meta property="og:url" content="${url}"><meta property="og:image" content="${share}"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta name="twitter:card" content="summary_large_image">
<link rel="icon" type="image/svg+xml" href="/favicon.svg"><link rel="apple-touch-icon" href="/apple-touch-icon.png">
<link rel="stylesheet" href="${css}">
`;
}

function landing(b: Book, l: Lang, ui: Record<string, Record<Lang, string>>, css: string, js: string, size: (f: string) => string, pages: number): string {
  const u = (k: string) => ui[k][l], t = (k: string) => set(u(k), l), home = siteAt(l);
  const total = b.parts.reduce((n, p) => n + p.chapters.length, 0), hours = Math.round(b.words / PACE[l] / 60), MEDIA = media(l), txt = (s: string) => own(s, l);
  const span = (p: Part) => `${p.chapters[0].n}–${p.chapters[p.chapters.length - 1].n}`;
  const dasa = (s: string) => s.replace("dāsa", `<a class="dasa" href="${siteAt(l, "dasa")}">dāsa</a>`);
  /* меню одно на весь сайт: ../menu/ */
  const menu: Menu = { l, here: SLUG, name: b.title, title: `${b.title} ${u("subtitle")}`, places: [{ label: u("about"), href: "#about" }, { label: u("contents"), href: "#contents" }, { label: u("download"), href: "#download" }], more: [{ label: u("read"), href: at(l, true) }] };
  const notes = `<h2>${t("edition")}</h2><p>${t("edition1")}</p><p>${t("edition2")}</p><p>${t("edition3")}</p>`;
  return `${head(l, u, css)}<link rel="preload" as="image" imagesrcset="${MEDIA}/cover-480.webp 480w, ${MEDIA}/cover-960.webp 960w" imagesizes="(max-width: 734px) 62vw, 420px" fetchpriority="high">
</head>
<body class="dhs" data-key="${KEY(l)}">
${globalBar(menu)}${localBar(menu)}
<main>
<section class="hero">
<a class="cover" href="${at(l, true)}" tabindex="-1" aria-hidden="true"><img src="${MEDIA}/cover-960.webp" srcset="${MEDIA}/cover-480.webp 480w, ${MEDIA}/cover-960.webp 960w, ${MEDIA}/cover-1462.webp 1462w" sizes="(max-width: 734px) 62vw, 420px" width="1462" height="2026" alt="${esc(u("cover"))}" fetchpriority="high"></a>
<div class="hero-words"><h1>${esc(b.title)}</h1><p class="sub">${t("subtitle")}</p><p class="by">${dasa(t("by"))}</p>
<div class="go"><a class="pill" data-read data-resume="${esc(u("resume"))}" href="${at(l, true)}">${t("read")}</a><a class="pill quiet" href="#download">${t("download")}</a></div>
<p class="place" data-place hidden></p></div>
</section>
<section id="about" class="about"><div class="blurb"><p>${txt(u("blurb1"))}</p><p>${txt(u("blurb2"))}</p></div><p class="phrase">${t("phrase")}</p>
<dl class="facts"><div><dd>${b.parts.length}</dd><dt>${t("nParts")}</dt></div><div><dd>${total}</dd><dt>${t("nChapters")}</dt></div><div><dd>${hours}</dd><dt>${t("nHours")}</dt></div><div><dd>${b.year}</dd><dt>${t("nYear")}</dt></div></dl></section>
<section id="contents" class="contents"><h2>${t("contents")}</h2>
${b.parts.map((p, i) => `<details><summary><span>${txt(p.name)}</span><small>${span(p)}</small>${CHEVRON}</summary><ol start="${p.chapters[0].n}">${p.chapters.map((c) => `<li><a data-n="${c.n}" href="${at(l, true)}#c${c.n}"><i>${c.n}</i><span>${txt(c.title)}</span></a></li>`).join("")}</ol></details>`).join("\n")}
</section>
<section id="download" class="download"><h2>${t("download")}</h2><div class="files">
<div class="file"><h3>EPUB</h3><p>${txt(u("epub"))}</p><small>${size("GAURANGA.epub")}</small><a class="pill" href="${MEDIA}/GAURANGA.epub" download>${t("getEpub")}</a></div>
<div class="file"><h3>PDF</h3><p>${txt(u("pdf"))}</p><small>${size("GAURANGA.pdf")} · ${pages} ${esc(l === "ru" ? count(pages, "страница", "страницы", "страниц") : u("pages"))}</small><a class="pill" href="${MEDIA}/GAURANGA.pdf" download>${t("getPdf")}</a></div>
</div></section>
</main>
<div class="end"><div class="go"><a class="pill" href="${home}">${t("toHome")}</a><button type="button" class="pill quiet share" data-done="${esc(u("copied"))}">${t("share")}</button></div></div>
${nextBar(menu)}${footBar(menu, notes)}
<script src="${js}" defer></script>
</body>
</html>
`;
}

function reader(b: Book, l: Lang, ui: Record<string, Record<Lang, string>>, css: string, js: string): string {
  const u = (k: string) => ui[k][l], MEDIA = media(l), txt = (s: string) => own(s, l), a = (k: string) => esc(u(k)), btn = (id: string, k: string, sign: string, more = "") => `<button type="button" id="${id}" aria-label="${a(k)}" title="${a(k)}"${more}>${sign}</button>`;
  const words = Object.fromEntries(["addMark", "dropMark", "none", "found", "noMarks", "page", "of", "left", "left1", "last"].map((k) => [k, u(k)]));
  const seg = (name: string, k: string, xs: [string, string][]) => `<fieldset class="seg" data-set="${name}"><legend>${a(k)}</legend>${xs.map(([v, w]) => `<label><input type="radio" name="${name}" value="${v}"><span>${a(w)}</span></label>`).join("")}</fieldset>`;
  let heads = ""; for (const c of b.parts.flatMap((p) => p.chapters)) { const next = `${heads}${heads ? ". " : ""}${c.title.replace(/\s+/g, " ").replace(/\.$/, "")}`; if (next.length > 165) break; heads = next; } heads += ".";
  const block = (x: Block) => (x[0] === "gap" ? `<hr>` : `<p${x[0] === "i" ? ' class="v"' : ""}>${txt(x[1])}</p>`);
  return `${head(l, u, css, { read: true, about: l === "en" ? "Read GAURANGA! The Path from Egoism to Pure Love by dāsa. Browse four parts and 85 chapters, search the text, bookmark places and customise your reading." : heads })}</head>
<body data-key="${KEY(l)}" data-back="${at(l)}" data-words="${esc(JSON.stringify(words))}">
<script>(function(){try{var s=JSON.parse(localStorage.getItem("${KEY(l)}")||"{}").set||{},d=document.documentElement;d.dataset.js="";if(s.theme)d.dataset.theme=s.theme;d.dataset.font=s.font||"serif";d.dataset.mode=s.mode||"paged"}catch(e){document.documentElement.dataset.js=""}})()</script>
<header id="top"><div>${`<a href="${at(l)}" id="back" aria-label="${a("toBook")}" title="${a("toBook")}">${SIGN.close}</a>`}${btn("toc-b", "contents", SIGN.list)}</div><p id="now" aria-live="polite">${esc(b.title)}</p><div>${btn("find-b", "search", SIGN.search)}${btn("look-b", "look", `<span class="aa" aria-hidden="true"><i>${LETTER[l][0]}</i>${LETTER[l][0]}</span>`)}${btn("mark-b", "addMark", SIGN.mark, ' aria-pressed="false"')}</div></header>
<main id="book" tabindex="-1"><div id="track">
<section class="s cover" id="cover" data-t="${esc(b.title)}"><h1 class="vh">${esc(u("title"))}</h1><img src="${MEDIA}/cover-960.webp" srcset="${MEDIA}/cover-480.webp 480w, ${MEDIA}/cover-960.webp 960w, ${MEDIA}/cover-1462.webp 1462w" sizes="(max-width: 734px) 86vw, 560px" width="1462" height="2026" alt="${a("cover")}"></section>
<section class="s front" id="front" data-t="${esc(b.title)}"><div>${b.front.map((x) => `<p>${txt(x)}</p>`).join("")}</div></section>
${b.parts.map((p, i) => `<section class="s part" id="p${i + 1}" data-t="${esc(p.name)}"><div><p class="nth">${txt(p.title)}</p><h2>${txt(p.name)}</h2><blockquote><p>${txt(p.epigraph)}</p><footer>${txt(p.by)}</footer></blockquote></div></section>
${p.chapters.map((c) => `<section class="s ch" id="c${c.n}" data-t="${esc(c.title)}"><h2>${txt(c.title)}</h2>${c.text.map(block).join("")}</section>`).join("\n")}`).join("\n")}
<section class="s after" id="after" data-t="${esc(b.title)}"><div>${b.after.text.map((x) => `<p>${txt(x)}</p>`).join("")}<p>${txt(b.after.about)}</p><p>${txt(b.after.thanks)}</p><p class="wish">${txt(b.after.wish)}</p></div></section>
</div></main>
${btn("prev", "prev", SIGN.prev)}${btn("next", "next", SIGN.next)}
<footer id="foot"><input type="range" id="seek" min="0" max="1000" value="0" aria-label="${a("place")}"><p><span id="page"></span><span id="rest"></span></p></footer>
<dialog id="toc" class="sheet" tabindex="-1" autofocus aria-label="${a("contents")}"><div class="sheet-top"><fieldset class="seg tabs"><label><input type="radio" name="tab" value="list" checked><span>${a("contents")}</span></label><label><input type="radio" name="tab" value="marks"><span>${a("marks")}</span></label></fieldset><button type="button" class="x" aria-label="${a("close")}">${SIGN.close}</button></div>
<nav id="list" class="roll"><a href="#cover">${esc(b.title)}</a><a href="${siteAt(l, "dasa")}" lang="sa-Latn">dāsa</a>${b.parts.map((p, i) => `<a class="pt" href="#p${i + 1}">${txt(p.name)}</a>${p.chapters.map((c) => `<a href="#c${c.n}"><i>${c.n}</i><span>${txt(c.title)}</span></a>`).join("")}`).join("")}</nav><div id="marks" class="roll" hidden></div></dialog>
<dialog id="find" class="sheet" tabindex="-1" autofocus aria-label="${a("search")}"><div class="sheet-top"><label class="field">${SIGN.search}<input type="search" id="q" placeholder="${a("search")}" aria-label="${a("search")}" autocomplete="off" autocorrect="off" spellcheck="false" enterkeyhint="search"></label><button type="button" class="x" aria-label="${a("close")}">${SIGN.close}</button></div><div id="hits" class="roll"></div></dialog>
<dialog id="look" class="pop" tabindex="-1" autofocus aria-label="${a("look")}"><div class="size">${btn("less", "smaller", LETTER[l][0])}<output id="step" aria-hidden="true">${"<i></i>".repeat(9)}</output>${btn("more", "larger", LETTER[l][0])}</div>
<fieldset class="tones" data-set="theme"><legend>${a("colour")}</legend>${["white", "paper", "grey", "black"].map((k) => `<label class="tone-${k}"><input type="radio" name="theme" value="${k}"><span aria-hidden="true">${LETTER[l][1]}</span><b>${a(k)}</b></label>`).join("")}</fieldset>
${indic(l) ? "" : seg("font", "font", [["serif", "serif"], ["sans", "sans"]])}${seg("mode", "mode", [["paged", "paged"], ["scroll", "scroll"]])}</dialog>
<script src="${js}" defer></script>
</body>
</html>
`;
}

/** Проверка: книги целые и идут абзац в абзац, у интерфейса есть все языки. */
export function check(books: Record<Lang, Book>, ui: Record<string, Record<Lang, string>>): string[] {
  const bad: string[] = [], shape = (b: Book) => b.parts.map((p) => p.chapters.map((c) => `${c.n}:${c.text.map((x) => x[0]).join("")}`).join(" "));
  for (const l of ALL) { const b = books[l], ch = b.parts.flatMap((p) => p.chapters), words = ch.flatMap((c) => c.text).reduce((n, x) => n + (x[1] ? x[1].split(/\s+/).filter(Boolean).length : 0), 0);
  ch.forEach((c, i) => { if (c.n !== i + 1 || !c.title || !c.text.length) bad.push(`${l}, глава ${i + 1}: нарушен порядок или нет текста`); });
  if (ch.length !== 85 || words !== b.words) bad.push(`${l}: в книге 85 глав и ${b.words} слов, а в файле ${ch.length} и ${words}`); }
  for (const l of ALL) if (l !== "ru") {
    if (shape(books[l]).join("|") !== shape(books.ru).join("|")) bad.push(`${l}: абзацы стоят не так, как русские`);
    if (/[А-Яа-яЁё]/.test(JSON.stringify(books[l]))) bad.push(`${l}: в книге русские буквы`);
  }
  for (const [k, v] of Object.entries(ui)) { for (const l of ALL) if (typeof v[l] !== "string" || !v[l]) bad.push(`ui.${k}: нет текста на языке «${l}»`); for (const l of ALL) if (l !== "ru" && /[А-Яа-яЁё]/.test(v[l])) bad.push(`ui.${k}: на языке «${l}» русские буквы`); }
  return bad;
}

export function build(root: string, out: string | null, files: string): string[] {
  const books = Object.fromEntries(ALL.map((l) => [l, read<Book>(join(root, l === "ru" ? "book.json" : `book.${l}.json`))])) as Record<Lang, Book>, ui = read<Record<string, Record<Lang, string>>>(join(root, "ui.json")), bad = check(books, ui);
  if (bad.length) throw new Error(`Книга не собрана:\n  ${bad.join("\n  ")}`);
  if (!out) return [];
  const put = (f: string, s: string) => { const to = join(out, f); mkdirSync(dirname(to), { recursive: true }); writeFileSync(to, s); return "/" + f; };
  const text = (f: string) => readFileSync(join(root, f), "utf8"), named = (n: string, ext: string, s: string) => put(`assets/${n}-${createHash("sha256").update(s).digest("hex").slice(0, 10)}.${ext}`, s);
  const css = named("book", "css", text("../standard.css") + "\n" + text("../menu/menu.css") + "\n" + text("book.css")), js = named("book", "js", text("../menu/menu.client.js").replace(/^export /gm, "") + "\n" + text("book.client.js")), rcss = named("reader", "css", text("reader.css")), rjs = named("reader", "js", text("reader.client.js"));
  const profileCss = named("author", "css", [text("../standard.css"), text("../menu/menu.css"), text("author.css")].join("\n"));
  const profileJs = named("author", "js", text("../menu/menu.client.js").replace(/^export /gm, "") + "\n" + text("author.client.js"));
  const made: string[] = [];
  const classCss = named("s-class", "css", ["../standard.css","../menu/menu.css","author.css","s-class.css"].map(text).join("\n"));
  for (const l of tonguesOf("s-class")) made.push(put(`book-pages/${l}-s-class.html`, sClassPage(l, classCss, profileJs)));
  articles.forEach((a,i) => made.push(put("book-pages/notes/" + a.slug + ".html", notePage(a, i, profileCss, profileJs))));
  for (const l of OPEN) {
    const b = books[l], dir = l === "ru" ? files : join(files, l), { pages } = read<{ pages: number }>(join(dir, "files.json"));
    const size = (f: string) => { const n = statSync(join(dir, f)).size, mb = n / 1048576; return mb >= 1 ? `${mb.toFixed(1).replace(".", l === "ru" ? "," : ".")} ${ui.mb[l]}` : `${Math.round(n / 1024)} ${ui.kb[l]}`; };
    made.push(put(`book-pages/${l}-author.html`, authorPage(l, profileCss, profileJs)));
    made.push(put(`book-pages/${l}-index.html`, landing(b, l, ui, css, js, size, pages)), put(`book-pages/${l}-read.html`, reader(b, l, ui, rcss, rjs)));
  }
  return made;
}

if ((import.meta as unknown as { main?: boolean }).main) {
  const root = import.meta.dirname, to = process.argv[2] ?? null;
  try { console.log(build(root, to, join(root, "../../../public/gauranga-book")).join("\n")); } catch (e) { console.error((e as Error).message); process.exit(1); }
}

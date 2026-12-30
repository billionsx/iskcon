/**
 * Две полки на хинди и бенгали: книги Шрилы Прабхупады и книги двух ачарьев. Готовые страницы: разделы и карточки, как на полке приложения.
 * Книга, текста которой на этом языке нет, открывается по-английски, и на карточке об этом сказано. Когда текст появится (ready.json), на язык
 * встаёт сама полка приложения (langs.ts, SHELVES). Имена и слова о книгах: shelf.native.json; новой книге каталога нужна строка там.
 */
import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { ORIGIN } from "../routes";
import { LANGS, at, indic, langsOf, say, twins, type Lang } from "../dhama/langs";
import { footBar, globalBar, localBar, nextBar, type Menu } from "../dhama/menu/menu";
import catalog from "./catalog.json";
import ready from "./ready.json";
import acharya from "./acharya/catalog.json";
import acharyaReady from "./acharya/ready.json";
import open from "./acharya/shelf.json";
import { titleOf } from "./acharya/native";
import { ACHARYAS } from "./acharya/works";
import words from "./shelf.native.json";

type In = "hi" | "bn";
type Said = Record<In, string>;
interface Book { id: string; slug: string; group: string; photo?: boolean; year?: { en: string } }
const B = words.books as Record<string, { title: Said; about: Said }>, G = words.groups as Record<string, Said>, W = words.words as Record<string, Said>, COVERS = words.covers as Record<string, string>;
const CLOTH: Record<string, string> = { songs: "#9a6b24", poem: "#6f2b30", book: "#2f5444", commentary: "#34457a" };
type Count = Record<string, { chapters: number; verses: number }>;
const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;");
export const SHELVES = [
  { root: "prabhupada-books", name: ["Books by Śrīla Prabhupāda", "Книги Шрилы Прабхупады"] as const, books: catalog.books as unknown as Book[], count: ready.en as unknown as Count, groups: catalog.groups.map((g) => g.id), image: "/share/prabhupada-books.jpg" },
  { root: "acharya-books", name: [acharya.name.en, acharya.name.ru] as const, books: acharya.books as unknown as Book[], count: acharyaReady.en as unknown as Count, groups: acharya.groups.map((g) => g.id), image: "/media/persona/bhaktivinoda/share-en.jpg" },
];
type Shelf = (typeof SHELVES)[number];
const SITE: Said = { hi: "महाभाव धाम", bn: "মহাভাব ধাম" };

const card = (o: { href: string; title: string; about?: string; chips: string[]; cover?: string; jacket?: boolean; cloth?: string; own?: string; lang?: string }) =>
  `<li><a class="bk" href="${esc(o.href)}"${o.lang ? ` hreflang="${o.lang}"` : ""}${o.cloth ? ` style="--cloth:${o.cloth}"` : ""}>${o.cover ? `<img src="${o.cover}" alt="" loading="lazy" decoding="async"${o.jacket ? ` class="bk-back"` : ""}>` : ""}${o.jacket ? `<span class="bk-jacket"><img src="${o.cover}" alt="" loading="lazy" decoding="async"></span>` : ""}${o.own ? `<i lang="bn" aria-hidden="true">${esc(o.own)}</i>` : ""}<span class="bk-text"><b>${esc(o.title)}</b>${o.about ? `<small>${esc(o.about)}</small>` : ""}<em>${o.chips.map((c) => `<u>${esc(c)}</u>`).join("")}</em></span></a></li>`;
function cards(s: Shelf, group: string, l: In): string {
  const own = s.root === "acharya-books", w = (k: string) => W[k][l], year = (y: string) => { const x = y.split(",")[0], m = /^written in (\d{4})$/.exec(x); return m ? w("written").replace("{0}", m[1]) : x; };
  const books = s.books.filter((b) => b.group === group && s.count[b.id]).map((b) => {
    const c = s.count[b.id]; return card({ href: at("en", `${s.root}/${b.slug}`), lang: "en", title: B[b.id].title[l], about: B[b.id].about[l], cover: COVERS[b.id] ?? `/media/library/covers/en/${b.id}.jpg`, jacket: !COVERS[b.id] && !b.photo,
      chips: [...(c.chapters > 3 ? [`${c.chapters} ${w(b.id === "lob" ? "texts" : "chapters")}`] : []), ...(c.verses ? [`${c.verses} ${w("verses")}`] : []), ...(b.year ? [year(b.year.en)] : []), w("en")] });
  });
  const works = own ? open.filter((x) => x.by === group).map((x) => card({ href: at(l, `acharya-books/works/${x.id}`), title: titleOf(x, l), cloth: CLOTH[x.kind], own: l === "hi" && /[\u0980-\u09ff]/.test(x.own) ? x.own : undefined, chips: [...(x.n ? [`${x.n} ${w(x.kind === "songs" ? "bhajans" : "chapters")}`] : []), ...(x.year ? [x.year] : []), w(x.lang.join(","))] })) : [];   /* на бенгали подлинное имя уже стоит заголовком */
  return [...books, ...works].join("\n");
}

/** Чего не хватает на полках: книга или раздел без слов на одном из языков. */
export function check(): string[] {
  const bad: string[] = []; for (const s of SHELVES) { for (const b of s.books) for (const l of ["hi", "bn"] as const) if (s.count[b.id] && !(B[b.id]?.title[l] && B[b.id].about[l])) bad.push(`${b.id}: нет имени или слов о книге на языке «${l}» (shelf.native.json)`);
    if (s.root !== "acharya-books") for (const g of s.groups) if (!G[g]?.hi || !G[g].bn) bad.push(`раздел ${g}: нет имени на хинди и бенгали`); }
  for (const x of open) if (!W[x.lang.join(",")]) bad.push(`${x.id}: нет слов о языке «${x.lang.join(",")}»`);
  return bad;
}
export function build(root: string, out: string | null): void {
  const bad = check(); if (bad.length) throw new Error(`Полки на хинди и бенгали не собраны:\n  ${bad.join("\n  ")}`); if (!out) return;
  const put = (f: string, s: string) => { const to = join(out, f); mkdirSync(dirname(to), { recursive: true }); writeFileSync(to, s); return "/" + f; }, src = (f: string) => readFileSync(join(root, f), "utf8");
  const named = (ext: string, s: string) => put(`assets/shelf-${createHash("sha256").update(s).digest("hex").slice(0, 10)}.${ext}`, s);
  const css = named("css", ["../dhama/standard.css", "../dhama/menu/menu.css", "acharya/works.css", "shelf.css"].map(src).join("\n")), js = named("js", src("../dhama/menu/menu.client.js").replace(/^export /gm, "") + "\nwireMenu(document.body, {}); wireFoot(document.body);\n");
  for (const s of SHELVES) for (const l of langsOf(s.root).filter((x): x is In => indic(x))) {
    const menu: Menu = { l, here: s.root }, name = say(l, s.name), title = `${name}। ${SITE[l]}`, about = `${name}। ${W.about[l]}`, url = ORIGIN + at(l, s.root), head = (g: string) => (s.root === "acharya-books" ? ACHARYAS[g].name[l as Lang] : G[g][l]);
    put(`shelf-pages/${l}-${s.root}.html`, `<!doctype html>
<html lang="${l}">
<head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${esc(title)}</title><meta name="description" content="${esc(about)}">
<meta name="robots" content="noindex, nofollow, noarchive"><meta name="theme-color" content="#000000">
<link rel="canonical" href="${url}">${twins(s.root).map(([t, p]) => `<link rel="alternate" hreflang="${t}" href="${ORIGIN}${p}">`).join("")}
<meta property="og:type" content="website"><meta property="og:site_name" content="Mahābhāva Dhāma"><meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(about)}"><meta property="og:url" content="${url}"><meta property="og:locale" content="${LANGS[l].og}"><meta property="og:image" content="${ORIGIN}${s.image}"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta name="twitter:card" content="summary_large_image">
<link rel="icon" type="image/svg+xml" href="/favicon.svg"><link rel="apple-touch-icon" href="/apple-touch-icon.png"><link rel="stylesheet" href="${css}">
</head>
<body class="dhs">
${globalBar(menu)}${localBar(menu)}
<main id="top" class="shelf"><p class="eyebrow">${W.library[l]}</p><h1>${esc(name)}</h1>
${s.groups.map((g) => { const x = cards(s, g, l); return x && `<section><h2>${esc(head(g))}</h2><ul class="bks">${x}</ul></section>`; }).join("\n")}
${s.root === "acharya-books" ? `<p class="go"><a class="pill" href="${at(l, "acharya-books/works")}">${W.all[l]}</a></p>` : ""}</main>
${nextBar(menu)}${footBar(menu)}
<script src="${js}" defer></script>
</body>
</html>
`);
  }
}

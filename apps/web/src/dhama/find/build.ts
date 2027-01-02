/**
 * Поиск по всему сайту: готовая страница на английском и русском. Слово владельца 02.01.2027: «поиск должен быть потом по всему. И по фотографиям, и по
 * видео, и по личностям, и по тексту, по всему. То есть фильтрации и все остальное». Закон: docs/dhama/svyazi.md, место на сайте: docs/dhama/site-map.md §8.
 * Слова — ui.json, поведение — client.js, вид — search.css. Данные отвечают адреса /api/find… (../graph/find.ts и books.ts).
 * Зовётся из vite.config.ts вместе с указателем (../graph/pack.ts): числа и снимки первого экрана берутся из той же сводки.
 */
import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { ORIGIN } from "../../routes";
import { libSides } from "../../library/server";
import { KINDS, TABS, type Kind, type Tab } from "../graph/model";
import type { Graph } from "../graph/sources";
import { LANGS, at as siteAt, langsOf, type Lang } from "../langs";
import { footBar, globalBar, localBar, type Menu } from "../menu/menu";

const SLUG = "search", ALL = langsOf(SLUG) as ("en" | "ru")[], at = (l: Lang) => siteAt(l, SLUG);
const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;");
const I = (d: string) => `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
const ICON = { lens: I(`<circle cx="10.8" cy="10.8" r="6"/><path d="M15.4 15.4L20 20"/>`), cross: I(`<path d="M6 6l12 12M18 6L6 18"/>`), back: I(`<path d="M14.5 5L7.5 12l7 7"/>`), ties: I(`<circle cx="6" cy="12" r="2.4"/><circle cx="17.5" cy="6" r="2.4"/><circle cx="17.5" cy="18" r="2.4"/><path d="M8.2 10.9l7.1-3.7M8.2 13.1l7.1 3.7"/>`), down: I(`<path d="M7 10l5 5 5-5"/>`) };
type UI = Record<string, Record<"en" | "ru", string>>;
/** Плитки первого экрана: с чего начать, когда слова ещё нет. */
const TILES: (Tab | "verse")[] = ["person", "photo", "event", "place", "book", "verse", "audio", "video"];

function page(g: Graph, l: "en" | "ru", ui: UI, css: string, js: string): string {
  const u = (k: string) => ui[k][l], a = (k: string) => esc(u(k)), i = l === "ru" ? 1 : 0, num = (n: number) => (l === "ru" ? String(n).replace(/\B(?=(\d{3})+$)/g, "\u00a0") : n.toLocaleString("en-US")), url = ORIGIN + at(l);
  const count = new Map<string, number>(); for (const x of g.nodes.values()) { const t = KINDS[x.kind].tab; count.set(t, (count.get(t) ?? 0) + 1); } count.set("verse", libSides.flatMap((s) => Object.values(s.ready[l]) as unknown as { verses: number; chapters: number; in?: string }[]).filter((r) => !r.in).reduce((n, r) => n + r.verses + r.chapters, 0));
  const name = (t: string) => (t === "verse" ? u("verse") : TABS.find((x) => x.id === t)!.name[i]), list = [...g.nodes.values()], by = (x: { ru: string; en: string }) => (l === "ru" ? x.ru : x.en);
  const people = list.filter((x) => x.kind === "person" && x.dhama && x.img?.startsWith("/media/")).sort((x, y) => y.rank - x.rank || x.key.localeCompare(y.key)).slice(0, 18);
  /* снимки разных лет: по самому весомому от каждого года */
  const photos = [...list.filter((x) => x.kind === "photo" && x.date && x.img).sort((x, y) => y.rank - x.rank || x.key.localeCompare(y.key)).reduce((m, x) => (m.has(x.date!.slice(0, 4)) ? m : m.set(x.date!.slice(0, 4), x)), new Map<string, (typeof list)[number]>()).values()].sort((x, y) => x.date!.localeCompare(y.date!));
  const words = { l, base: at(l), u: Object.fromEntries(Object.entries(ui).map(([k, v]) => [k, v[l]])), tabs: [["person"], ["place"], ["event"], ["photo"], ["video"], ["audio"], ["book"], ["verse"], ["text"], ["page"], ["more"]].map(([t]) => [t, name(t)]), kinds: Object.fromEntries((Object.keys(KINDS) as Kind[]).map((k) => [k, KINDS[k].one[i]])), icon: ICON };
  const menu: Menu = { l, here: SLUG, name: u("name"), title: u("title") };
  return `<!doctype html>
<html lang="${LANGS[l].tag}">
<head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${a("title")}</title><meta name="description" content="${a("description")}">
<meta name="robots" content="noindex, nofollow, noarchive"><meta name="theme-color" content="black">
<link rel="canonical" href="${url}">${ALL.map((x) => `<link rel="alternate" hreflang="${LANGS[x].tag}" href="${ORIGIN}${at(x)}">`).join("")}
<meta property="og:type" content="website"><meta property="og:site_name" content="Mahābhāva Dhāma"><meta property="og:title" content="${a("title")}"><meta property="og:description" content="${a("description")}"><meta property="og:url" content="${url}"><meta property="og:locale" content="${LANGS[l].og}"><meta property="og:image" content="${ORIGIN}${`/media/persona/prabhupada/share-${l}.jpg`}"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta name="twitter:card" content="summary_large_image">
<link rel="icon" type="image/svg+xml" href="/favicon.svg"><link rel="apple-touch-icon" href="/apple-touch-icon.png">
<link rel="stylesheet" href="${css}">
<script>if(/[?&](q|tab|at|who|from|to|dhama)=[^&]/.test(location.search))document.documentElement.className="asked"</script>
</head>
<body class="dhs">
${globalBar(menu)}${localBar(menu)}
<main>
<section class="top"><h1>${a("title")}</h1>
<form id="ask" role="search" action="${at(l)}">${ICON.lens}<input type="search" id="q" name="q" placeholder="${a("ask")}" aria-label="${a("ask")}" maxlength="120" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" enterkeyhint="search"><button type="button" id="clear" aria-label="${a("clear")}" hidden>${ICON.cross}</button></form></section>
<div id="bar" hidden><nav id="tabs" aria-label="${a("kinds")}"></nav><div id="filters" role="group" aria-label="${a("filters")}"></div></div>
<section id="found" hidden><p id="say" role="status"></p><div id="out"></div></section>
<div id="start">
<section aria-label="${a("kinds")}"><ul class="tiles">${TILES.map((t) => `<li><a href="${at(l)}?tab=${t === "verse" ? "verse" : t}"><b>${esc(name(t))}</b><span>${num(count.get(t) ?? 0)}</span></a></li>`).join("")}</ul></section>
<section><h2>${a("inDhama")}</h2><ul class="faces">${people.map((x) => `<li><a href="#${x.key}"><img src="${esc(x.img!)}" alt="" loading="lazy" decoding="async"><b>${esc(by(x))}</b></a></li>`).join("")}</ul></section>
<section id="today" hidden><h2>${a("today")}</h2><p class="sub"></p><ul class="rows"></ul></section>
<section><h2>${a("photos")}</h2><ul class="frames">${photos.map((x) => `<li><a href="#${x.key}"><img src="${esc(x.img!)}" alt="${esc(by(x))}" loading="lazy" decoding="async"><span>${esc(by(x).replace(/^(Шрила Прабхупада|Śrīla Prabhupāda), /, ""))}</span></a></li>`).join("")}</ul></section>
</div>
</main>
<dialog id="win" aria-labelledby="win-name" tabindex="-1" autofocus><div class="win-bar"><button type="button" class="round" id="win-back" aria-label="${a("back")}" hidden>${ICON.back}</button><button type="button" class="round" id="win-x" aria-label="${a("close")}">${ICON.cross}</button></div><div id="win-in"></div></dialog>
<dialog id="pick" aria-labelledby="pick-name" tabindex="-1" autofocus><div class="win-bar"><button type="button" class="round" id="pick-x" aria-label="${a("close")}">${ICON.cross}</button></div><div id="pick-in"></div></dialog>
${footBar(menu)}
<script type="application/json" id="words">${JSON.stringify(words).replace(/</g, "\\u003c")}</script>
<script src="${js}" defer></script>
</body>
</html>
`;
}

export function build(root: string, out: string, g: Graph): string[] {
  const text = (f: string) => readFileSync(join(root, f), "utf8"), ui = JSON.parse(text("ui.json")) as UI, bad = Object.entries(ui).flatMap(([k, v]) => ALL.filter((l) => !v[l]).map((l) => `ui.${k}: нет слова на языке «${l}»`)); if (bad.length) throw new Error(`Страница поиска не собрана:\n  ${bad.join("\n  ")}`);
  const put = (f: string, s: string) => { const to = join(out, f); mkdirSync(dirname(to), { recursive: true }); writeFileSync(to, s); return "/" + f; }, named = (n: string, ext: string, s: string) => put(`assets/${n}-${createHash("sha256").update(s).digest("hex").slice(0, 10)}.${ext}`, s);
  const css = named("search", "css", text("../standard.css") + "\n" + text("../menu/menu.css") + "\n" + text("search.css")), js = named("search", "js", text("../menu/menu.client.js").replace(/^export /gm, "") + "\n" + text("client.js"));
  return ALL.map((l) => put(`search-pages/${l}.html`, page(g, l, ui, css, js)));
}

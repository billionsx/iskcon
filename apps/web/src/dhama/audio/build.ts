/**
 * Аудиотека Шрилы Прабхупады: первая страница, собрания, годы, места, избранное и страница каждой записи, на английском и русском.
 * Образцы: music.apple.com (страница передачи, альбом, очередь, плеер) и podcasts.apple.com (страница выпуска, плеер речи), iPhone, iPad и MacBook,
 * сняты 02.01.2027. Мерки и сверка: docs/dhama/audio-sverka.md. Каталог: tools/audio/catalog.py.
 * Страницы внутри аудиотеки меняются без перезагрузки (client.js), поэтому звук не прерывается.
 * Запуск отдельно: bun apps/web/src/dhama/audio/build.ts <папка>
 */
import { createHash } from "node:crypto";
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import ts from "typescript";
import { url as siteURL } from "../../routes";
import { at, tongueOf, type Lang } from "../langs";
import { footBar, globalBar, localBar, type Menu } from "../menu/menu";
import { AUDIO, audioAt, FAVORITES } from "./address";
import catalog from "./catalog.json";
import slugs from "./slugs.json";
import { COLLS, HERO, WORDS } from "./data";
import { compose } from "./shell";
import { makeView } from "./view.js";

type Rec = [id: string, file: string, coll: string, date: string, place: string, ref: string, theme: string, sec: number, size: number, src?: number];
const RECS = catalog.records as unknown as Rec[], esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;"), json = (v: unknown) => JSON.stringify(v).replace(/</g, "\\u003c");
const C = Object.fromEntries(COLLS.map((c) => [c.id, [c.name[0], c.name[1], c.part?.[0] ?? "", c.part?.[1] ?? "", c.kind, c.cover, c.focus ?? ""]]));
const LANGS: Lang[] = ["en", "ru"];
/** Откуда взята запись: номер в строке каталога → имя источника. */
const SOURCES = catalog.sources as [name: string, url: string][];
const ICON = {
  lens: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.8" cy="10.8" r="6"/><path d="M15.4 15.4L20 20"/></svg>',
  heart: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.3S3.6 15.4 3.6 9.5A4.6 4.6 0 0 1 12 6.9a4.6 4.6 0 0 1 8.4 2.6c0 5.9-8.4 10.8-8.4 10.8z"/></svg>',
  down: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4v11m-4.5-4.3L12 15.2l4.500-4.5M5 19.500h14"/></svg>',
  share: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 15V3.500m-4 3.800L12 3.400l4 3.900M8 10H5.500v10.500h13V10H16"/></svg>',
  go: '<svg class="au-go" viewBox="0 0 8 12" aria-hidden="true"><path d="M1.500 1l5 5-5 5"/></svg>',
  mix: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3.500 7.500h3.300c1.300 0 2.400.6 3.200 1.700l4 5.600c.8 1.100 1.900 1.700 3.200 1.700h2.800M3.500 16.500h3.300c1.300 0 2.400-.6 3.200-1.700M14 9.200c.8-1.100 1.900-1.700 3.200-1.700h2.800M17.700 4.800l2.800 2.700-2.800 2.700M17.700 13.800l2.800 2.700-2.800 2.700"/></svg>',
};

function site(l: Lang, css: string, js: string, index: string, life: Map<string, [string, string][]>, book: (l: Lang, r: Rec) => string) {
  const i = l === "ru" ? 1 : 0, w = (k: string) => WORDS[k][i], base = at(l, AUDIO), V = makeView(l, catalog.places, catalog.songs, C, base);
  const words = Object.fromEntries(Object.entries(WORDS).map(([k, v]) => [k, v[i]])), hours = (rs: Rec[]) => Math.round(rs.reduce((n, r) => n + r[7], 0) / 3600);
  const num = (n: number) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, l === "ru" ? "\u00a0" : ",");
  const years = (rs: Rec[]) => { const y = rs.map((r) => r[3].slice(0, 4)).filter(Boolean).sort(); return !y.length ? "" : y[0] === y[y.length - 1] ? y[0] : `${y[0]}–${y[y.length - 1]}`; };
  const facts = (rs: Rec[]) => [V.many(rs.length).replace(/^\d+/, num(rs.length)), years(rs), `${num(hours(rs)) === "0" ? V.long(rs.reduce((n, r) => n + r[7], 0)) : `${num(hours(rs))}\u00a0${w("h")}`}`].filter(Boolean).join(" · ");
  const inColl = (c: string) => RECS.filter((r) => r[2] === c), name = (c: typeof COLLS[number]) => c.name[i] + (c.part ? `. ${c.part[i]}` : "");
  const yearsAll = [...new Set(RECS.map((r) => r[3].slice(0, 4)).filter(Boolean))].sort(), places = Object.entries(catalog.places as unknown as Record<string, [string, string]>).map(([k, p]) => ({ k, name: p[1 - i], n: RECS.filter((r) => r[4] === k).length })).filter((p) => p.n).sort((a, b) => b.n - a.n || a.name.localeCompare(b.name, l));
  const nav = () => { const a = (to: string, label: string, n?: number) => `<li><a href="${to ? `${base}/${to}` : base}" data-side="${to}"><span>${esc(label)}</span>${n ? `<i>${n}</i>` : ""}</a></li>`, group = (k: string, kind: string) => `<h2>${esc(w(k))}</h2><ul>${COLLS.filter((c) => c.kind === kind).map((c) => a(c.id, c.part ? `${c.name[i]}, ${l === "ru" ? c.part[i].toLowerCase() : c.part[i]}` : c.name[i], inColl(c.id).length)).join("")}</ul>`;
    return `<aside class="au-side"><nav aria-label="${esc(w("lists"))}"><ul>${a("", w("all"), RECS.length)}${a(FAVORITES, w("favorites"))}</ul>${group("books", "book")}${group("talks", "talk")}${group("music", "music")}</nav></aside>`; };
  const pic = (c: typeof COLLS[number], cls = "", size = false) => `<img class="${cls}" src="${V.cover(c.cover, size)}" alt="" ${size ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async" style="object-position:${c.focus ?? "50% 50%"}">`;
  const find = (q = false) => `<form class="au-find" role="search" action="${base}"><label>${ICON.lens}<input type="search" name="q" placeholder="${esc(w("searchIn"))}" aria-label="${esc(w("search"))}" autocomplete="off" enterkeyhint="search"></label></form>${q ? `<div class="au-found" aria-live="polite" hidden></div>` : ""}`;
  const head = (h: string, href = "", id = "") => `<h2 class="au-h"${id ? ` id="${id}"` : ""}>${href ? `<a href="${href}">${esc(h)}${ICON.go}</a>` : esc(h)}</h2>`;
  const shelf = (kind: string) => `<ul class="au-shelf">${COLLS.filter((c) => c.kind === kind).map((c) => `<li><a href="${base}/${c.id}">${pic(c)}<b>${esc(c.name[i])}</b><span>${esc([c.part?.[i], V.many(inColl(c.id).length)].filter(Boolean).join(" · "))}</span></a></li>`).join("")}</ul>`;
  const list = (rs: Rec[], where: string, from = 1) => `<ol class="au-list">${rs.map((r, n) => V.row(r, n + from, where)).join("")}</ol>`;
  /* обвязка языка: места {{…}} заполняет compose (shell.ts) */
  const own = at(l, AUDIO), menu: Menu = { l, here: AUDIO, tongues: Object.fromEntries(LANGS.map((x) => [x, `${at(x, AUDIO)}{{leaf}}`])), name: w("title"), title: w("title"), places: [{ label: w("books"), href: `${base}#books` }, { label: w("talks"), href: `${base}#talks` }, { label: w("music"), href: `${base}#music` }, { label: w("years"), href: `${base}#years` }, { label: w("places"), href: `${base}#places` }, { label: w("favorites"), href: `${base}/${FAVORITES}` }] };
  const shell = `<!doctype html><html lang="${tongueOf(l).tag}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover"><title>{{t}}</title><meta name="description" content="{{d}}"><meta name="robots" content="noindex"><meta name="theme-color" content="#000000"><meta property="og:title" content="{{t}}"><meta property="og:description" content="{{d}}"><meta property="og:type" content="website"><meta property="og:url" content="${siteURL(own)}{{leaf}}"><meta property="og:image" content="{{i}}"><meta name="twitter:card" content="summary_large_image"><link rel="canonical" href="${siteURL(own)}{{leaf}}">${LANGS.map((x) => `<link rel="alternate" hreflang="${tongueOf(x).tag}" href="${siteURL(at(x, AUDIO))}{{leaf}}">`).join("")}<link rel="alternate" hreflang="x-default" href="${siteURL(at("en", AUDIO))}{{leaf}}"><link rel="stylesheet" href="${css}">{{j}}</head>
<body class="dhs au-page" data-leaf="{{id}}">${globalBar(menu)}${localBar(menu)}<div class="au-shell">${nav()}<main class="au-main" id="au-main">{{b}}</main></div>${footBar(menu)}<script id="au-words" type="application/json">${json({ l, base, index, w: words, c: C })}</script><script src="${js}" defer></script></body></html>`;
  const page = (leaf: string, o: { title: string; say: string; main: string; image: string; ld?: unknown }) => `${JSON.stringify({ t: esc(leaf ? `${o.title} · ${w("title")}` : w("title")), d: esc(o.say), i: siteURL(o.image), j: o.ld ? json(o.ld) : "" })}\n${o.main}`;
  const out: [string, string][] = [];
  /* ── первая страница: как страница передачи в Apple Music ── */
  const music = RECS.filter((r) => C[r[2]][4] === "music");
  out.push(["index", page("", { title: w("title"), say: w("about"), image: V.cover(HERO, true), main: `<div class="au-wide"><img src="${V.cover(HERO, true)}" alt="${esc(l === "ru" ? "Шрила Прабхупада перед микрофоном" : "Śrīla Prabhupāda at the microphone")}" fetchpriority="high" decoding="async"></div>
<header class="au-top"><h1>${esc(w("title"))}</h1><p class="au-about">${esc(w("about"))}</p><p class="au-facts">${esc(facts(RECS))}</p></header>${find(true)}
<div class="au-home"><section class="au-recent" hidden>${head(w("recent"))}<ul class="au-locks"></ul></section><section class="au-today" hidden>${head(w("today"))}<ul class="au-locks"></ul></section>
<section>${head(w("books"), "", "books")}${shelf("book")}</section><section>${head(w("talks"), "", "talks")}${shelf("talk")}</section><section>${head(w("music"), "", "music")}${shelf("music")}</section>
<section>${head(w("years"), "", "years")}<ul class="au-tiles">${yearsAll.map((y) => `<li><a href="${base}/${y}"><b>${y}</b><span>${V.many(RECS.filter((r) => r[3].startsWith(y)).length)}</span></a></li>`).join("")}</ul></section>
<section>${head(w("places"), "", "places")}<ul class="au-tiles">${places.map((p) => `<li><a href="${base}/${p.k}"><b>${esc(p.name)}</b><span>${V.many(p.n)}</span></a></li>`).join("")}</ul></section></div>` })]);
  /* ── собрание, год, место: как альбом ── */
  const album = (o: { title: string; line: string; meta: string; pic: string; groups: [string, Rec[]][]; where: string }) => { let n = 0; const jump = o.groups.length > 3 ? `<nav class="au-jump" aria-label="${esc(o.title)}">${o.groups.map(([g], k) => `<a href="#g${k + 1}">${esc(g.replace(/^(Глава|Chapter) /, ""))}</a>`).join("")}</nav>` : "";
    return `<header class="au-album">${o.pic}<div class="au-album-in"><h1>${esc(o.title)}</h1>${o.line ? `<p class="au-line">${esc(o.line)}</p>` : ""}<p class="au-meta">${esc(o.meta)}</p><p class="au-acts"><button type="button" class="au-big" data-play-all>${V.PLAY}<span>${esc(w("play"))}</span></button><button type="button" class="au-round" data-shuffle-all aria-label="${esc(w("shuffle"))}">${ICON.mix}</button></p></div></header>${jump}${o.groups.map(([g, rs], k) => { const from = n + 1; n += rs.length; return `<section id="g${k + 1}">${o.groups.length > 1 ? `<h2 class="au-h">${esc(g)}</h2>` : ""}${list(rs, o.where, from)}</section>`; }).join("")}`; };
  const group = (rs: Rec[], key: (r: Rec) => string, label: (k: string) => string): [string, Rec[]][] => { const m = new Map<string, Rec[]>(); for (const r of rs) { const k = key(r); (m.get(k) ?? m.set(k, []).get(k)!).push(r); } return [...m].map(([k, v]) => [label(k), v]); };
  const day = (a: Rec, b: Rec) => (a[3] || "9").localeCompare(b[3] || "9") || a[0].localeCompare(b[0]), parts = (r: Rec) => r[5].replace(/^(adi|madhya|antya)/, (x) => ({ adi: "1", madhya: "2", antya: "3" })[x]!).replace(/^preface$/, "-2").replace(/^intro$/, "-1").split(/[.–]/).map(Number);
  const byVerse = (a: Rec, b: Rec) => { const x = parts(a), y = parts(b); for (let k = 0; k < 3; k++) if ((x[k] ?? -3) !== (y[k] ?? -3)) return (x[k] || 0) - (y[k] || 0); return day(a, b); };
  const sorted = new Map<string, Rec[]>();
  for (const c of COLLS) {
    const rs = inColl(c.id).sort(c.kind === "book" ? byVerse : c.kind === "talk" ? day : (a, b) => V.title(a).localeCompare(V.title(b), l) || a[0].localeCompare(b[0])); sorted.set(c.id, rs);
    const groups = c.id.startsWith("srimad") ? group(rs, (r) => r[5].split(".")[1], (k) => V.up(V.chapter(k))) : c.id === "bhagavad-gita" ? group(rs, (r) => r[5].split(".")[0], (k) => (k ? V.up(V.chapter(k)) : l === "ru" ? "Введение" : "Introduction")) : c.id === "caitanya-caritamrta" ? group(rs, (r) => r[5].split(".").slice(0, 2).join("."), (k) => `${V.LILA[k.split(".")[0]]}, ${V.chapter(k.split(".")[1])}`) : c.kind === "talk" ? group(rs, (r) => r[3].slice(0, 4), (k) => k || w("undated")) : c.id === "bhajans" ? group(rs, (r) => V.title(r)[0].toUpperCase(), (k) => k) : [["", rs]] as [string, Rec[]][];
    out.push([c.id, page(c.id, { title: name(c), say: `${name(c)}. ${facts(rs)}. ${w("about")}`, image: V.cover(c.cover, true), main: album({ title: c.name[i], line: c.part?.[i] ?? (l === "ru" ? "Шрила Прабхупада" : "Śrīla Prabhupāda"), meta: facts(rs), pic: `<div class="au-cover">${pic(c, "", true)}</div>`, groups: c.id === "bhajans" ? [["", rs]] : groups, where: "coll" }) })]);
  }
  for (const y of yearsAll) { const rs = RECS.filter((r) => r[3].startsWith(y)).sort(day); out.push([y, page(y, { title: y, say: `${w("title")}, ${y}. ${facts(rs)}.`, image: V.cover(HERO, true), main: album({ title: y, line: l === "ru" ? "Шрила Прабхупада" : "Śrīla Prabhupāda", meta: facts(rs), pic: "", groups: group(rs, (r) => r[3].slice(5, 7), (k) => (k ? V.MON[+k - 1] : l === "ru" ? "Месяц не указан" : "Month not recorded")), where: "year" }) })]); }
  for (const p of places) { const rs = RECS.filter((r) => r[4] === p.k).sort(day); out.push([p.k, page(p.k, { title: p.name, say: `${w("title")}, ${p.name}. ${facts(rs)}.`, image: V.cover(HERO, true), main: album({ title: p.name, line: l === "ru" ? "Шрила Прабхупада" : "Śrīla Prabhupāda", meta: facts(rs), pic: "", groups: group(rs, (r) => r[3].slice(0, 4), (k) => k || w("undated")), where: "place" }) })]); }
  out.push([FAVORITES, page(FAVORITES, { title: w("favorites"), say: w("noFavHint"), image: V.cover(HERO, true), main: `<header class="au-album"><div class="au-album-in"><h1>${esc(w("favorites"))}</h1><p class="au-meta" data-fav-meta></p><p class="au-acts" data-fav-acts hidden><button type="button" class="au-big" data-play-all>${V.PLAY}<span>${esc(w("play"))}</span></button><button type="button" class="au-round" data-shuffle-all aria-label="${esc(w("shuffle"))}">${ICON.mix}</button></p></div></header><section><ol class="au-list" data-fav></ol><p class="au-none" data-fav-none hidden><b>${esc(w("noFav"))}</b><span>${esc(w("noFavHint"))}</span></p></section>` })]);
  /* ── запись: как выпуск в Apple Podcasts ── */
  for (const r of RECS) {
    const c = COLLS.find((x) => x.id === r[2])!, song = (catalog.songs as unknown as Record<string, [string, string, string, string]>)[r[5]], title = V.title(r), eyebrow = V.date(r[3]) || (song ? V.sub(r) : w("unknownDate")), mine = sorted.get(r[2])!;
    const near = song ? mine.filter((x) => x[5] === r[5] && x !== r) : r[5] && c.kind === "book" ? mine.filter((x) => x !== r && V.verse(x).split(/, (?:текст|text)/i)[0] === V.verse(r).split(/, (?:текст|text)/i)[0]) : [];
    const time = r[3].length === 10 ? RECS.filter((x) => x !== r && x[3].length === 10 && !near.includes(x) && Math.abs(Date.parse(x[3]) - Date.parse(r[3])) <= 3 * 864e5).sort(day) : [], ev = r[3].length === 10 ? life.get(r[3]) ?? [] : [];
    const verse = c.kind === "book" && V.verse(r), open = book(l, r), src = SOURCES[r[9] ?? (song ? 1 : 0)];
    const fact = (k: string, v: string, href = "") => (v ? `<div><dt>${esc(w(k))}</dt><dd>${href ? `<a href="${href}">${esc(v)}</a>` : esc(v)}</dd></div>` : "");
    const acts = `<p class="au-acts"><button type="button" class="au-big" data-play="${esc(r[0])}" data-f="${esc(r[1])}">${V.PLAY}<span>${esc(V.long(r[7]))}</span></button><button type="button" class="au-round" data-fav-one="${esc(r[0])}" data-f="${esc(r[1])}" aria-pressed="false" aria-label="${esc(w("fav"))}">${ICON.heart}</button><a class="au-round" href="${esc(V.url(r))}" download="${esc(r[0])}.mp3" aria-label="${esc(w("download"))}">${ICON.down}</a><button type="button" class="au-round" data-share aria-label="${esc(w("share"))}">${ICON.share}</button></p>`;
    const text = verse && l === "ru" && /^(srimad|bhagavad|caitanya)/.test(c.id) && /\d/.test(r[5]) ? `<button type="button" class="au-link" data-verse="${esc(r[0])}">${esc(w("verse"))}: ${esc(V.work(r))}</button>` : "", lyric = song?.[3] && l === "ru" ? `<a class="au-link" href="/ru/bhajans/${song[3]}" target="_blank" rel="noopener">${esc(w("song"))}</a>` : "", reader = open ? `<a class="au-link" href="${open}" target="_blank" rel="noopener">${esc(w("inBook"))}: ${esc(V.work(r))}</a>` : "";
    const take = near.slice(0, 30), around = time.slice(0, 20), say = [V.work(r), V.date(r[3]), V.place(r), V.long(r[7])].filter(Boolean).join(" · ");
    out.push([r[0], page(r[0], { title: [title, song ? V.sub(r) : "", V.date(r[3]), V.place(r)].filter(Boolean).join(", "), say: `${title}. ${say}. ${w("about")}`, image: V.cover(c.cover, true),
      ld: { "@context": "https://schema.org", "@type": "AudioObject", name: title, description: say, contentUrl: siteURL(V.url(r)), encodingFormat: "audio/mpeg", duration: `PT${Math.floor(r[7] / 60)}M${r[7] % 60}S`, ...(r[3] ? { dateCreated: r[3] } : {}), ...(r[4] ? { locationCreated: { "@type": "Place", name: V.place(r) } } : {}), creator: { "@type": "Person", name: l === "ru" ? "Шрила Прабхупада" : "Śrīla Prabhupāda" }, isPartOf: { "@type": "Collection", name: name(c), url: siteURL(`${base}/${c.id}`) } },
      main: `<article class="au-ep"><header class="au-album au-rec"><div class="au-cover">${pic(c, "", true)}</div><div class="au-album-in"><p class="au-eyebrow">${esc(eyebrow)}</p><h1>${esc(title)}</h1><p class="au-from"><a href="${base}/${c.id}">${pic(c)}<span>${esc(V.coll(r))}</span>${ICON.go}</a></p>${acts}</div></header>
${text || lyric || reader ? `<p class="au-links">${text || (lyric ? "" : reader)}${text && reader ? reader : ""}${lyric}</p>` : ""}<section class="au-info"><h2 class="au-h">${esc(w("info"))}</h2><dl>${song ? "" : fact("date", V.date(r[3]) || w("unknownDate"), r[3] ? `${base}/${r[3].slice(0, 4)}` : "")}${song ? "" : fact("place", V.place(r) || w("unknownPlace"), r[4] ? `${base}/${r[4]}` : "")}${verse ? fact("verse", V.verse(r)) : ""}${fact("length", V.clock(r[7]))}${fact("size", r[8] ? `MP3, ${V.size(r[8])}` : "MP3")}<div><dt>${esc(w("source"))}</dt><dd><a href="${src[1]}" target="_blank" rel="noopener">${esc(src[0])}</a></dd></div>${fact("rights", w("bbt"))}</dl></section>
${ev.length ? `<section><h2 class="au-h">${esc(w("events"))}</h2><ul class="au-events">${ev.map(([e, p]) => `<li>${p ? `<small>${esc(p)}</small>` : ""}${esc(e)}</li>`).join("")}</ul></section>` : ""}${take.length ? `<section>${head(w(song ? "sameSong" : "sameVerse"), `${base}/${c.id}`)}${list(take, "coll")}</section>` : ""}${around.length ? `<section>${head(w("sameTime"), `${base}/${r[3].slice(0, 4)}`)}${list(around, "")}</section>` : ""}</article>` })]);
  }
  return { shell, pages: out };
}

/** whole: целые страницы вместо обвязки и начинок, для проверок. */
export function build(root: string, out: string | null, whole: "" | "first" | "all" = ""): string[] {
  const text = (f: string) => readFileSync(join(root, f), "utf8"), ids = new Set(RECS.map((r) => r[0]));
  const bad = RECS.filter((r) => !C[r[2]] || (r[4] && !(catalog.places as Record<string, unknown>)[r[4]]) || !(r[7] > 0)).map((r) => r[0]); if (bad.length || ids.size !== RECS.length) throw new Error(`аудиотека: запись без собрания, места или длительности: ${bad.slice(0, 5)}`);
  const lists = new Set([...COLLS.map((c) => c.id), ...RECS.map((r) => r[3].slice(0, 4)).filter(Boolean), ...RECS.map((r) => r[4]).filter(Boolean)]);
  if (slugs.ids.length !== ids.size || slugs.ids.some((x) => !ids.has(x)) || slugs.lists.length !== lists.size || slugs.lists.some((x) => !lists.has(x))) throw new Error("аудиотека: slugs.json старее каталога, запустите tools/audio/catalog.py");
  if (!out) return [];
  const put = (f: string, s: string) => { const to = join(out, f); mkdirSync(dirname(to), { recursive: true }); writeFileSync(to, s); return "/" + f; };
  const named = (key: string, ext: string, s: string) => put(`assets/audio${key}-${createHash("sha256").update(s).digest("hex").slice(0, 10)}.${ext}`, s), plain = (s: string) => s.replace(/^export /gm, "");
  const engine = plain(ts.transpileModule(text("../../player/engine.ts"), { compilerOptions: { target: ts.ScriptTarget.ES2020, module: ts.ModuleKind.ESNext, removeComments: true } }).outputText);
  const css = named("", "css", [text("../standard.css"), text("../menu/menu.css"), text("audio.css")].join("\n"));
  const index = named("-index", "json", json({ p: catalog.places, s: catalog.songs, r: RECS })), life: Record<Lang, Map<string, [string, string][]>> = { en: new Map(), ru: new Map(), hi: new Map(), bn: new Map() };
  /* события того же дня из хронологии Шрилы Прабхупады: слова и место те же, что на его странице */
  const dir = join(root, "../persons/content/prabhupada/life");
  for (const f of readdirSync(dir).filter((x) => /^19(6[5-9]|7\d)\.json$/.test(x))) for (const d of JSON.parse(readFileSync(join(dir, f), "utf8")) as { d: string; e: [number, string, string, string, string][] }[]) { if (d.d.length !== 10 || !d.e) continue; life.ru.set(d.d, d.e.slice(0, 4).map((e) => [e[1], e[3] ?? ""])); life.en.set(d.d, d.e.slice(0, 4).map((e) => [e[2], e[4] ?? ""])); }
  const js = named("", "js", [plain(text("../menu/menu.client.js")), engine, plain(text("view.js")), text("client.js"), "wireAudio(wireMenu(document.body)); wireFoot(document.body);"].join("\n"));
  const files: string[] = [], lost = new Set<string>();
  for (const l of LANGS) { const { shell, pages } = site(l, css, js, index, life[l], bookOf), dir = `audio-pages/${l}`;
    for (const [, part] of pages) for (const [, to] of part.matchAll(/href="((?:\/ru)?\/srila-prabhupada\/audio[^"#]*)/g)) if (!audioAt(to)?.page) lost.add(to);
    if (whole) for (const [leaf, part] of pages) { if (whole === "all" || leaf === "index") files.push(put(`${dir}/${leaf}.html`, compose(shell, part, leaf === "index" ? "" : leaf))); }
    else { files.push(put(`${dir}/shell.txt`, shell)); for (const [leaf, part] of pages) files.push(put(`${dir}/${leaf}.txt`, part)); } }
  if (lost.size) throw new Error(`аудиотека: ссылки в никуда: ${[...lost].slice(0, 5)}`);
  return files;
}
/** Дорога к стиху в библиотеке сайта: только туда, где книга на этом языке открыта (library/server.ts). */
import { libraryAt } from "../../library/server";
function bookOf(l: Lang, r: Rec): string {
  const p = r[5].split("."), first = (x = "") => x.split("–")[0], lead = l === "ru" ? "/ru" : "", to = !r[5] ? "" : r[2] === "bhagavad-gita" ? `bhagavad-gita/${p[0]}/${first(p[1])}` : r[2] === "caitanya-caritamrta" ? `caitanya-caritamrta/${p[0]}/${p[1]}/${first(p[2])}` : r[2] === "sri-isopanisad" ? `sri-isopanisad/${r[5]}` : r[2] === "nectar-of-devotion" && /^\d/.test(r[5]) ? `nectar-of-devotion/${r[5]}` : "";
  if (!to) return ""; const path = `${lead}/prabhupada-books/${to}`, lib = libraryAt(path); return lib?.page?.open ? path : "";
}
if ((import.meta as unknown as { main?: boolean }).main) console.log(build(import.meta.dirname, process.argv[2] ?? null, process.argv[3] === "--whole" ? "all" : "").length);

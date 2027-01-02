/**
 * Блоки страницы Е.С. Джаяпатаки Свами Махараджа. Собраны из общих частей (parts.ts, kit.ts), своего вида у них нет; карта, окно места и летопись: jayapataka-swami.client.js.
 * Данные лежат рядом с текстами, в content/jayapataka-swami: places (место: имя, имя, широта, долгота, страна), countries, stays (с какого дня, по какой, место),
 * events (d день с точностью до дня, месяца или года; to конец; k вид; p место; en, ru слова; url источник; m веха; from откуда письмо), letters, temples, photos, land (карта мира, Natural Earth).
 * Дни записаны обычным календарём; титхи не вычисляются здесь: их даёт общий вайшнавский календарь сайта.
 */
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { Words } from "../heads";
import { dates, esc, gallery, quoted, set, sourcedFree, w, widthsOf, type Block, type Ctx, type Scene } from "../kit";
import { cards, lines, part, shot, top, words } from "./parts";
import { near } from "../../langs";
import { sitePage } from "../../pages";

type Two = { en: string; ru: string };
type L = "en" | "ru";
type Spot = [string, string, number, number, string];
interface Event { d: string; to?: string; k: string; p?: string; en: string; ru: string; url: string; m?: 1; from?: Two }
interface Letter { d: string; p: Two; t: Two; url: string }
interface Temple { id: string; d: string; p: string; g: string; n: Two; deities: Two | null; role: Two; url: string }
interface Shot { id: string; p: string; d: string; at: [number, number] }
interface Land { kx: number; ky: number; w: number; n: number; land: string }
let places: Record<string, Spot> = {}, countries: Record<string, [string, number, number]> = {}, stays: [string, string, string][] = [], events: Event[] = [], letters: Letter[] = [], temples: Temple[] = [], shots: Shot[] = [], land: Land = { kx: 1, ky: 1, w: 0, n: 0, land: "" };
/** Имена учеников и названия книг стоят своими файлами, как их пишут источники. */
let circles: { name: Words; who: Words[]; url: string; s: Words }[] = [], books: [Words, Words, Words, number][] = [];
const urls: Record<string, string> = {};
const lang = (c: Ctx): L => (c.lang === "ru" ? "ru" : "en");
const nm = (k: string, l: L) => (k.startsWith("c:") ? (l === "ru" ? countries[k.slice(2)][0] : k.slice(2)) : places[k][l === "ru" ? 1 : 0]);
const landOf = (k: string, l: L) => { const x = places[k][4]; return l === "ru" ? countries[x]?.[0] ?? x : x; };

/** Один файл данных на язык: его читают карта, летопись и окно места, когда человек до них дошёл. */
export function files(root: string): [string, string][] {
  const d = join(root, "content/jayapataka-swami"), read = <T,>(n: string) => JSON.parse(readFileSync(join(d, n + ".json"), "utf8")) as T;
  places = read("places"); countries = read("countries"); stays = read("stays"); events = read("events"); letters = read("letters"); temples = read("temples"); shots = read("photos"); circles = read("disciples"); books = read("books"); land = read("land");
  return (["en", "ru"] as L[]).map((l) => {
    const keys = [...new Set([...stays.map((x) => x[2]), ...events.map((x) => x.p ?? ""), ...temples.map((x) => x.p)])].filter(Boolean), at = new Map(keys.map((k, i) => [k, i]));
    const s = JSON.stringify({
      places: keys.map((k) => (k.startsWith("c:") ? [k, nm(k, l), countries[k.slice(2)][1], countries[k.slice(2)][2], ""] : [k, nm(k, l), places[k][2], places[k][3], landOf(k, l)])),
      stays: stays.map((x) => [x[0], x[1] === x[0] ? "" : x[1], at.get(x[2])]),
      events: events.map((e) => [e.d, e.to ?? "", e.k, e.p ? at.get(e.p) : -1, set(e[l], l), e.url, e.m ?? 0, e.from ? set(e.from[l], l) : ""]),
      temples: temples.map((t) => [at.get(t.p), t.d, set(t.n[l], l), set(t.role[l], l)]),
    });
    const f = `assets/jp-${l}-${createHash("sha256").update(s).digest("hex").slice(0, 10)}.json`; urls[l] = "/" + f; return [f, s];
  });
}

const own = <T,>(s: Scene, k: string) => s.own?.[k] as T;
const XY = (lat: number, lon: number) => [(lon - land.w) * land.kx, (land.n - lat) * land.ky];
/** Рамка области [запад, восток, юг, север] в единицах карты. */
const frame = (b: number[]) => { const [x1, y1] = XY(b[3], b[0]), [x2, y2] = XY(b[2], b[1]); return [x1, y1, x2 - x1, y2 - y1].map((v) => Math.round(v * 10) / 10); };
const day = (d: string, l: L, year = true) => { const [y, m, n] = d.split("-").map(Number); if (!m) return String(y); const t = new Intl.DateTimeFormat(l === "ru" ? "ru" : "en-US", { timeZone: "UTC", ...(n ? { day: "numeric" } : {}), month: "long", ...(year ? { year: "numeric" } : {}) }).format(Date.UTC(y, m - 1, n || 1)); return l === "ru" ? t.replace(/\s?г\.$/, " года") : t; };
const SITES: Record<string, Two> = { "jayapatakaswamiarchives.net": { en: "Jayapatākā Swami Archives", ru: "Архив Джаяпатаки Свами" }, "jayapatakaswami.com": { en: "Jayapatākā Svāmī, official site", ru: "Джаяпатака Свами, официальный сайт" }, "iskconnews.org": { en: "ISKCON News", ru: "ISKCON News" }, "spiritualsafari.com": { en: "Spiritual Safari", ru: "Spiritual Safari" }, "srimayapurdhama.com": { en: "Bhaktivedanta Swami Charity Trust", ru: "Благотворительный фонд Бхактиведанты Свами" }, "tovp.org": { en: "tovp.org", ru: "tovp.org" }, "back2godhead.com": { en: "Back to Godhead", ru: "Back to Godhead" }, "backtogodhead.in": { en: "Back to Godhead", ru: "Back to Godhead" }, "dandavats.com": { en: "Dandavats", ru: "Dandavats" }, "iskcondesiretree.com": { en: "ISKCON Desire Tree", ru: "ISKCON Desire Tree" }, "barakbulletin.com": { en: "Barak Bulletin", ru: "Barak Bulletin" }, "asrajavel.github.io": { en: "ISKCON Tirunelveli", ru: "ИСККОН Тирунелвели" }, "groups.google.com": { en: "Nectar of Devotion, letter of 2007", ru: "Nectar of Devotion, письмо 2007 года" } };
const site = (u: string, l: L) => { const h = new URL(u).hostname, k = Object.keys(SITES).find((x) => h === x || h.endsWith("." + x)); if (!k) throw new Error(`страница Джаяпатаки Свами: источник без имени ${h}`); return SITES[k][l]; };
const out = (u: string, inner: string, cls = "") => `<a${cls ? ` class="${cls}"` : ""} href="${esc(u)}" target="_blank" rel="noopener">${inner}</a>`;
const spot = (k: string, l: L) => (k.startsWith("c:") ? esc(nm(k, l)) : `<button type="button" class="pl-spot" data-k="${k}" aria-haspopup="dialog">${set(nm(k, l), l)}</button>`);
/** Цитата: слова, под ними кто говорит и источник; строка источника открывает саму страницу источника. who: false, когда имя уже стоит в заголовке блока; from: false, когда тот же источник назван у соседней цитаты. */
const sign = (c: Ctx, k: string, who = true, from = true) => { const q = c.p.sources[k] as (typeof c.p.sources)[string] & { url?: string }, row = set(q.ref[c.lang].split("\n").join(" · "), c.lang); return `<footer class="by">${who ? `<cite>${w(c, q.who)}</cite>` : ""}${from ? `<i>${q.url ? out(q.url, row, "pl-src-go") : row}</i>` : ""}</footer>`; };
const said = (c: Ctx, k: string, who = true, from = true) => `<blockquote class="verse"><p>${quoted(c, k)}</p>${sign(c, k, who, from)}</blockquote>`;
const big = (c: Ctx, ks: string[], who = true, from = true) => `<blockquote class="pl-pull pl-io">${ks.map((k) => `<p>${quoted(c, k)}</p>`).join("")}${sign(c, ks[0], who, from)}</blockquote>`;
const src = (u: string, name: string) => `<p class="pl-ref">${out(u, name, "pl-src-go")}</p>`;
const link = (u: string, name: string) => out(u, name, "pl-src-go");
const plural = (n: number, l: L, ru: [string, string, string], en: [string, string]) => `${n} ${l === "ru" ? ru[n % 10 === 1 && n % 100 !== 11 ? 0 : n % 10 > 1 && n % 10 < 5 && (n % 100 < 12 || n % 100 > 14) ? 1 : 2] : en[n === 1 ? 0 : 1]}`;
/* ln-none: в именах людей и названиях книг слово не становится ссылкой на место */
const isSpot = (k: string) => !k.startsWith("c:");
/** Сколько разных лет отмечены приездами: это число решает величину точки. */
const yearsAt = () => { const m = new Map<string, Set<number>>(); for (const [a, b, k] of stays) { if (!isSpot(k)) continue; let s = m.get(k); if (!s) m.set(k, (s = new Set())); for (let y = +a.slice(0, 4); y <= +(b || a).slice(0, 4); y++) s.add(y); } return m; };
const LABELS: Record<string, string[]> = { all: ["mayapur", "milwaukee", "montreal", "london", "moscow", "lima", "sydney", "kuala-lumpur", "johannesburg", "tokyo"], bengal: ["mayapur", "kolkata", "dhaka", "chittagong", "sylhet", "siliguri", "guwahati", "digha"], india: ["mayapur", "kolkata", "mumbai", "delhi", "chennai", "bangalore", "puri", "guwahati", "vrindavan", "tirupati"], sea: ["kuala-lumpur", "singapore", "penang", "bangkok", "jakarta", "bali", "manila", "hong-kong"], europe: ["london", "paris", "barcelona", "moscow", "budapest", "rome", "stockholm", "berlin", "kyiv"], north: ["milwaukee", "montreal", "new-york", "los-angeles", "atlanta", "dallas", "toronto", "miami", "mexico-city", "san-francisco"], south: ["lima", "guayaquil", "santiago", "bogota", "buenos-aires", "sao-paulo", "la-paz", "quito"], oceania: ["sydney", "melbourne", "auckland", "brisbane", "perth", "suva"] };

export const blocks: Record<string, Block> = {
  /** Слова на прогулке: снимок Маяпура, под ним две фразы одной беседы и один источник. */
  "jp-credit": (c, s) => part(c, s, { shots: [{ id: s.media!, cap: w(c, own<Words>(s, "cap")) }], body: big(c, s.cites!, false) }),

  /** Письма: год строкой, под ним письма по дням. */
  "jp-letters": (c, s) => {
    const l = lang(c), by = new Map<string, Letter[]>(); for (const x of letters) { const y = x.d.slice(0, 4); by.set(y, [...(by.get(y) ?? []), x]); }
    return part(c, s, { body: `${cards(s.cites!.map((k) => ({ text: said(c, k, false) })))}${dates([...by].map(([y, xs]) => ({ years: y, name: plural(xs.length, l, ["письмо", "письма", "писем"], ["letter", "letters"]), rows: xs.map((x) => ({ when: esc(day(x.d, l, false)), text: `${link(x.url, set(x.t[l], l))}<small>${set(x.p[l], l)}</small>` })) })), true)}` });
  },

  /** «Вечный спутник»: слова очевидца крупно, продолжение рассказа, затем слова самого Махараджа. */
  "jp-associate": (c, s) => part(c, s, { body: `${big(c, [s.cites![0]])}${cards([{ text: said(c, s.cites![1]) }, { label: w(c, own<Words>(s, "mine")), text: said(c, s.cites![2], false) }])}` }),

  /** Путешествия: карта мира с приближением по областям, год под пальцем, чаще всего — списком. */
  "jp-world": (c, s) => {
    const l = lang(c), yrs = yearsAt(), regions = own<{ id: string; name: Words; box: number[] }[]>(s, "regions"), all = frame(regions[0].box), list = [...yrs].sort((a, b) => b[1].size - a[1].size), max = list[0][1].size;
    const dot = ([k, y]: [string, Set<number>]) => { const [x, yy] = XY(places[k][2], places[k][3]), r = 1.5 + 4.2 * Math.sqrt(y.size / max); return `<circle data-k="${k}" data-r="${r.toFixed(2)}" cx="${x.toFixed(1)}" cy="${yy.toFixed(1)}" r="${r.toFixed(2)}"/>`; };
    const name = (k: string, rs: string[]) => { const p = places[k]; if (!p || !yrs.has(k)) return ""; const [x, y] = XY(p[2], p[3]); return `<text data-k="${k}" data-in="${rs.join(" ")}" x="${x.toFixed(1)}" y="${y.toFixed(1)}"${rs.includes("all") ? "" : " hidden"}>${set(nm(k, l), l)}</text>`; };
    const labels = new Map<string, string[]>(); for (const [r, ks] of Object.entries(LABELS)) for (const k of ks) labels.set(k, [...(labels.get(k) ?? []), r]);
    const span = [...new Set(stays.map((x) => +x[0].slice(0, 4)))].sort((a, b) => a - b);
    return `<div class="wrap pl-part">${top(w(c, s.chapter), w(c, s.title), w(c, s.text))}</div><div class="pl-world" data-all="${all.join(" ")}"><div class="pl-chips" role="group" aria-label="${esc(s.title![c.lang])}">${regions.map((r, i) => `<button type="button" data-r="${r.id}" data-box="${frame(r.box).join(" ")}" aria-pressed="${i ? "false" : "true"}">${w(c, r.name)}</button>`).join("")}</div><svg class="pl-globe" viewBox="${all.join(" ")}" role="img" aria-label="${esc(s.title![c.lang])}"><defs><path id="jp-land" d="${land.land}"/></defs><use href="#jp-land" class="pl-land"/><path class="pl-way" d=""/><g class="pl-spots">${list.slice().reverse().map(dot).join("")}</g><g class="pl-spot-names">${[...labels].map(([k, r]) => name(k, r)).join("")}</g></svg>
<div class="wrap"><p class="pl-when-now"><b>${w(c, own<Words>(s, "all"))}</b><span></span></p><div class="pl-slide"><input type="range" min="${span[0] - 1}" max="${span[span.length - 1]}" value="${span[0] - 1}" step="1" aria-label="${esc(own<Words>(s, "year")[c.lang])}"><p aria-hidden="true"><span>${w(c, own<Words>(s, "all"))}</span><span>${span[span.length - 1]}</span></p></div></div></div>
<div class="wrap pl-part">${dates([{ years: w(c, own<Words>(s, "top")), name: w(c, own<Words>(s, "years")), rows: list.slice(0, 20).map(([k, y]) => ({ when: plural(y.size, l, ["год", "года", "лет"], ["year", "years"]), text: `${spot(k, l)}<small>${set(landOf(k, l), l)}</small>` })) }], true)}</div>`;
  },

  /** Храмы: карта с точками и списки по роли; роль названа так, как её называет источник. */
  "jp-temples": (c, s) => {
    const l = lang(c), groups = own<{ id: string; name: Words }[]>(s, "groups"), box = frame([69, 108, 1, 30]), pts = new Map<string, string>(); for (const g of [...groups].reverse()) for (const t of temples) if (t.g === g.id) pts.set(t.p, g.id);
    return `<div class="wrap pl-part">${top(w(c, s.chapter), w(c, s.title), w(c, s.text))}</div><div class="pl-world near"><svg class="pl-globe" viewBox="${box.join(" ")}" aria-hidden="true"><use href="#jp-land" class="pl-land"/><g class="pl-spots">${[...pts].map(([k]) => { const [x, y] = XY(places[k][2], places[k][3]); return `<circle data-k="${k}" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r=".7"/>`; }).join("")}</g></svg></div><div class="wrap pl-part">${dates(groups.map((g) => { const xs = temples.filter((t) => t.g === g.id).sort((a, b) => (a.d || "9").localeCompare(b.d || "9")); return { years: w(c, g.name), name: String(xs.length), rows: xs.map((t) => ({ when: t.d ? esc(day(t.d, l)) : "", text: `<b>${set(t.n[l], l)}</b><p>${spot(t.p, l)}, ${set(landOf(t.p, l), l)}</p>${t.deities ? `<p>${set(t.deities[l], l)}</p>` : ""}<p>${set(t.role[l], l)}</p>${src(t.url, set(site(t.url, l), l))}` })) }; }))}</div>`;
  },

  /** Храм Ведического Планетария: снимок с воздуха, роль, слова, путь храма рядом карточек. Ссылка на раздел стоит, когда раздел открыт. */
  "jp-tovp": (c, s) => {
    const roles = own<{ n: Words; t: Words; url: string; s: Words }[]>(s, "roles"), steps = own<[Words, Words, string][]>(s, "steps"), pics = own<[string, Words][]>(s, "shots"), sl = ["tovp", "temple-of-the-vedic-planetarium"].find((x) => sitePage(x));
    return `${part(c, s, { shots: [{ id: s.media!, cap: w(c, own<Words>(s, "cap")) }], body: `${cards(roles.map((r) => ({ text: `<b>${w(c, r.n)}</b><p>${w(c, r.t)}</p>${src(r.url, w(c, r.s))}` })))}${big(c, [s.cites![0]])}` })}${words(steps.map((x) => ({ label: w(c, x[0]), text: `<p>${link(x[2], w(c, x[1]))}</p>` })), esc(s.title![c.lang]))}<div class="wrap pl-part"><div class="pl-rest-of"><div class="pl-shot two">${pics.map(([id, cap]) => shot(c, { id, cap: w(c, cap), crop: "3 / 2" }, false, 2)).join("")}</div>${cards([s.cites![1], s.cites![2]].map((k) => ({ text: said(c, k) })))}${sl ? `<p class="pl-on"><a class="pill quiet" href="${esc(near(c.lang, "/" + sl))}">${w(c, own<Words>(s, "go"))}</a></p>` : ""}</div></div>`;
  },

  /** Ученики: рост числа, посвящения по годам, имена из открытых публикаций. */
  "jp-disciples": (c, s) => {
    const l = lang(c), counts = own<[Words, Words, number][]>(s, "counts"), by = new Map<number, number>(); for (const e of events) if (e.k === "init" && e.d > "1978") by.set(+e.d.slice(0, 4), (by.get(+e.d.slice(0, 4)) ?? 0) + 1); const ys = [...by.keys()], a = Math.min(...ys), b = Math.max(...ys), most = Math.max(...by.values());
    return part(c, s, { body: `${lines(counts.map(([d, t]) => ({ label: w(c, d), text: w(c, t) })))}<p class="pl-ref">${sourcedFree(c, own<Words>(s, "src").en, w(c, own<Words>(s, "src")), undefined, "jps-count")}</p>${big(c, [s.cites![0]], false)}` })
      + `<div class="wrap pl-part">${top("", w(c, own<Words>(s, "inits")))}<div class="pl-rest-of"><div class="lf-wave"><svg viewBox="0 0 ${(b - a + 1) * 10} 60" preserveAspectRatio="none" role="img" aria-label="${esc(own<Words>(s, "inits")[c.lang])}">${Array.from({ length: b - a + 1 }, (_, i) => { const n = by.get(a + i) ?? 0, h = n ? 4 + 56 * n / most : 1; return `<rect class="on" x="${i * 10 + 1.5}" y="${(60 - h).toFixed(1)}" width="7" height="${h.toFixed(1)}" rx="1.5"><title>${a + i}: ${n}</title></rect>`; }).join("")}</svg></div><p class="lf-marks" aria-hidden="true"><span style="left:0">${a}</span><span style="left:100%">${b}</span></p>${lines(circles.map((g) => ({ label: w(c, g.name), text: `${g.who.map((x) => `<p class="ln-none">${w(c, x)}</p>`).join("")}${src(g.url, set(g.s[l], l))}` })))}${said(c, s.cites![1], false)}</div></div>`;
  },

  /** Служение ИСККОН: годы слева, должность справа, строка ведёт к документу. */
  "jp-service": (c, s) => part(c, s, { body: lines(own<[Words, Words, string][]>(s, "rows").map(([y, t, u]) => ({ label: w(c, y), text: link(u, w(c, t)) }))) }),

  /** Книги строками, под ними журнал, архив и книги о личности. */
  "jp-shelf": (c, s) => part(c, s, { body: `${lines(books.map(([t, y, d]) => ({ label: y[c.lang] ? w(c, y) : w(c, c.p.head.short), text: `<p class="ln-none"><b>${esc(t[c.lang])}</b></p><p>${w(c, d)}</p>` })))}${cards(own<{ n: Words; t: Words; url: string }[]>(s, "more").map((x) => ({ text: `<b>${link(x.url, w(c, x.n))}</b><p>${w(c, x.t)}</p>` })))}` }),

  /** Наставления: снимок даршана, под ним слова. */
  "jp-teaching": (c, s) => part(c, s, { shots: [{ id: s.media!, cap: w(c, own<Words>(s, "cap")) }], body: cards(s.cites!.map((k) => ({ text: said(c, k, false) }))) }),

  /** Связи: линия посвящений, затем слова духовных братьев. */
  "jp-ties": (c, s) => `<div class="wrap pl-part">${top(w(c, s.chapter), w(c, s.title), w(c, s.text))}<div class="pl-chain pl-io" role="group"><ol>${own<{ name: Words; when: Words; rel?: Words; me?: boolean; href?: string }[]>(s, "line").map((x) => `<li${x.me ? ' class="me"' : ""}>${x.rel ? `<span class="pl-rel">${w(c, x.rel)}</span>` : ""}<b${x.me ? ' aria-current="true"' : ""}>${x.href ? `<a class="pl-nm" href="${x.href}">${w(c, x.name)}</a>` : w(c, x.name)}</b><small>${w(c, x.when)}</small></li>`).join("")}</ol></div></div><div class="wrap pl-part"><div class="pl-rest-of"><div class="pl-shot">${shot(c, { id: s.media!, cap: w(c, own<Words>(s, "cap")) }, false, 1)}</div>${cards(s.cites!.map((k) => ({ text: said(c, k) })))}</div></div>`,

  /** Фотографии: сетка квадратов, снимок открывается во весь экран; у снимка день, место, точка на карте и дорога в карты. */
  "jp-photos": (c, s) => {
    const l = lang(c), T = l === "ru" ? ["Место", "На карте"] : ["Place", "On the map"];
    return `<div class="wrap pl-part">${top(w(c, s.chapter), w(c, s.title))}</div>${gallery(c, s.title![c.lang], shots.map((x) => { const m = c.p.media[x.id], ws = widthsOf(m), [px, py] = XY(x.at[0], x.at[1]), q = `${x.at[0]},${x.at[1]}`, name = nm(x.p, l), at = (n: number) => `${c.base}/${x.id}-${n}.webp`; return { w: m.w!, h: m.h!, real: Math.floor((m.real ?? m.w!) / 1.04), text: m.alt![c.lang], place: name, date: day(x.d, l), thumb: at(ws[0]), low: at(ws[0]), set: ws.map((n) => `${at(n)} ${n}w`).join(", "), map: `<svg viewBox="${(px - 22).toFixed(1)} ${(py - 11).toFixed(1)} 44 22" aria-hidden="true"><use href="#jp-land" class="pl-land"/><circle cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r=".9"/></svg>`, rows: [[T[0], [[`${name}, ${landOf(x.p, l)}`]]], [T[1], [["Google Maps", `https://www.google.com/maps/search/?api=1&query=${q}`], ["Apple Maps", `https://maps.apple.com/?ll=${q}&q=${encodeURIComponent(name)}`]]]] }; }))}`;
  },

  /** Летопись: волна лет, год, вид события и поиск. Без программы остаётся список главных событий. */
  "jp-years": (c, s) => {
    const l = lang(c), ui = own<Record<string, Words>>(s, "ui"), kinds = own<Record<string, Words>>(s, "kinds"), A = 1949, B = 2026, n = new Map<number, number>(); for (const x of [...stays.map((y) => y[0]), ...events.map((y) => y.d)]) n.set(+x.slice(0, 4), (n.get(+x.slice(0, 4)) ?? 0) + 1); const most = Math.max(...n.values());
    const say = { ...Object.fromEntries(Object.entries(ui).map(([k, v]) => [k, v[c.lang]])), kinds: Object.fromEntries(Object.entries(kinds).map(([k, v]) => [k, v[c.lang]])), at: l === "ru" ? "Приезды" : "Visits", temples: l === "ru" ? "Храмы" : "Temples", maps: l === "ru" ? "Открыть на карте" : "Open in maps", ev: l === "ru" ? "События" : "Events", post: l === "ru" ? "Письмо Шрилы Прабхупады" : "Letter of Śrīla Prabhupāda", y: l === "ru" ? ["город", "города", "городов"] : ["city", "cities"], yr: l === "ru" ? ["год", "года", "лет"] : ["year", "years"] };
    const main = events.filter((e) => e.m);
    return `<div class="wrap pl-part">${top(w(c, s.chapter), w(c, s.title))}</div><div class="pl-life" data-life="${urls[l]}" data-say="${esc(JSON.stringify(say))}"><form class="lf-ask" role="search"><svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="8.6" cy="8.6" r="5.6" fill="none" stroke="currentColor" stroke-width="1.7"/><path d="M12.8 12.8L17 17" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/></svg><input type="search" autocomplete="off" enterkeyhint="search" placeholder="${esc(ui.find[c.lang])}" aria-label="${esc(ui.find[c.lang])}"><button type="button" hidden>${w(c, ui.clear)}</button></form><div class="lf-pick"><div class="lf-wave"><svg viewBox="0 0 ${(B - A + 1) * 10} 100" preserveAspectRatio="none" aria-hidden="true">${Array.from({ length: B - A + 1 }, (_, i) => { const v = n.get(A + i) ?? 0, h = v ? 6 + 94 * Math.sqrt(v / most) : 2; return `<rect data-y="${A + i}" x="${i * 10 + 1.5}" y="${(100 - h).toFixed(1)}" width="7" height="${h.toFixed(1)}" rx="1.5"/>`; }).join("")}</svg><input type="range" min="${A}" max="${B}" value="1970" step="1" aria-label="${esc(ui.year[c.lang])}"></div><p class="lf-marks" aria-hidden="true">${[1949, 1970, 1990, 2008, 2026].map((y) => `<span style="left:${((y - A + .5) / (B - A + 1) * 100).toFixed(2)}%">${y}</span>`).join("")}</p></div><div class="lf-list" aria-live="polite"></div><details class="lf-more" open><summary><h3>${w(c, ui.main)}</h3><i class="pl-plus" aria-hidden="true"></i></summary><ol class="lf-days">${main.map((e) => `<li><time datetime="${e.d}">${esc(day(e.d, l))}${e.p ? `<small>${spot(e.p, l)}</small>` : ""}</time><div><p>${out(e.url, set(e[l], l))}</p></div></li>`).join("")}</ol></details></div><dialog class="pl-sheet" id="jp-place"><form method="dialog"><button class="pl-x" aria-label="${esc(ui.close?.[c.lang] ?? (l === "ru" ? "Закрыть" : "Close"))}"></button></form><div></div></dialog>`;
  },
};

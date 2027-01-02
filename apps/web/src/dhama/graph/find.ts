/**
 * Поиск по всему сайту и окно связей. Читает готовый указатель (pack.ts), который вышел вместе с сайтом; базу не трогает. Закон: docs/dhama/svyazi.md.
 *
 *   /api/find?q=…&l=ru&tab=photo&at=place:vrindavan&who=person:…&from=1970&to=1977&dhama=1&skip=40   находки, счёт по вкладкам, уточнения
 *   /api/find/card?k=person:ramananda-raya&l=ru                                                     сущность и всё, с чем она связана
 *   /api/find/day?d=09-17&l=ru                                                                      события этого дня во все годы (календарь)
 */
import { KINDS, RELS, TABS, type Kind, type Rel, type Tab } from "./model";
import { bucket, CHUNK, dayOfYear, exactDay, TEXTS, type Head } from "./shape";
import { core as coreName, forms, near, terms, type Term } from "./words";

export type L = "en" | "ru";
/** Откуда берутся файлы указателя: в воркере сборка сайта, в проверке папка. */
export type Load = (file: string) => Promise<ArrayBuffer | null>;
interface Row { id: number; key: string; kind: Kind; type?: string; ru: string; en: string; lineRu?: string; lineEn?: string; href?: string; img?: string; date?: string; to?: string; lat?: number; lng?: number; flags: number; sure?: string; /** Другие имена без титулов. */ names?: string[]; file?: string }
type Mark = [number, number];
export interface Hit { k: string; kind: Kind; type?: string; t: string; s?: string; x?: string; tm?: Mark[]; xm?: Mark[]; sm?: Mark[]; href?: string; img?: string; d?: string; /** Конец промежутка. */ to?: string; /** Дата приблизительная. */ near?: 1; /** Источники расходятся. */ sure?: "disputed"; dhama?: 1; note?: string }

/** Адрес находки на языке читателя. Страница только на русском английскому читателю не предлагается. */
const link = (r: Row, l: L) => (!r.href ? undefined : r.flags & 2 ? (l === "ru" ? r.href : undefined) : l === "ru" && r.href.startsWith("/") ? (r.href === "/" ? "/ru" : "/ru" + r.href) : r.href);
function hit(r: Row, l: L): Hit { const s = l === "ru" ? r.lineRu : r.lineEn, h = link(r, l); return { k: r.key, kind: r.kind, ...(r.type ? { type: r.type } : {}), t: (l === "ru" ? r.ru : r.en) || r.en || r.ru, ...(s ? { s } : {}), ...(h ? { href: h } : {}), ...(r.img ? { img: r.img.replace("/*/", `/${l}/`) } : {}), ...(r.date ? { d: r.date } : {}), ...(r.kind === "event" && r.to ? { to: r.to } : {}), ...(r.flags & 8 ? { near: 1 as const } : {}), ...(r.sure === "disputed" ? { sure: "disputed" as const } : {}), ...(r.flags & 1 ? { dhama: 1 as const } : {}) }; }

/* ── указатель в памяти ── */
interface Core extends Head { /** 1: имя только по-русски, в английском поиске не показывается. */ hide: Uint8Array; date: Uint32Array; from: Uint32Array; to: Uint32Array; len: Uint16Array; kind: Uint8Array; rank: Uint8Array; rel: Uint8Array; /** Связи каждой сущности: out — от неё, back — к ней (номера связей). */ out: Uint32Array; backAt: Uint32Array; back: Uint32Array }
export class Index {
  private core?: Promise<Core>; private files = new Map<string, Promise<any>>();
  constructor(private load: Load) {}
  /** Файл указателя с памятью на последние двести. */
  private json<T>(f: string): Promise<T | null> {
    let p = this.files.get(f); if (p) { this.files.delete(f); this.files.set(f, p); return p; }
    p = this.load(f).then((b) => (b ? JSON.parse(new TextDecoder().decode(b)) : null)); p.catch(() => this.files.delete(f)); this.files.set(f, p); if (this.files.size > 200) this.files.delete(this.files.keys().next().value!); return p;
  }
  base(): Promise<Core> {
    return (this.core ??= this.load("core.bin").then((b) => {
      if (!b) throw new Error("нет указателя"); const size = new DataView(b).getUint32(0, true), h = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, size))) as Head; let at = 4 + size;
      const u32 = (n: number) => { const a = new Uint32Array(b, at, n); at += n * 4; return a; }, u8 = (n: number) => { const a = new Uint8Array(b, at, n); at += n; return a; };
      const date = u32(h.n), from = u32(h.e), to = u32(h.e), len = new Uint16Array(b, at, h.n); at += h.n * 2; const kind = u8(h.n), rank = u8(h.n), rel = u8(h.e);
      const out = new Uint32Array(h.n + 1), backAt = new Uint32Array(h.n + 1), back = new Uint32Array(h.e); for (let i = 0; i < h.e; i++) { out[from[i] + 1]++; backAt[to[i] + 1]++; } for (let i = 0; i < h.n; i++) { out[i + 1] += out[i]; backAt[i + 1] += backAt[i]; } const fill = backAt.slice(); for (let i = 0; i < h.e; i++) back[fill[to[i]]++] = i;
      const hide = new Uint8Array(h.n); let p = 0; for (const v of h.ru ?? []) hide[(p += v)] = 1;
      return { ...h, hide, date, from, to, len, kind, rank, rel, out, backAt, back };
    }).catch((e) => { this.core = undefined; throw e; }));
  }
  async rows(ids: number[]): Promise<Map<number, Row>> {
    const c = await this.base(), need = [...new Set(ids.map((i) => Math.floor(i / CHUNK)))], got = new Map(await Promise.all(need.map(async (k) => [k, await this.json<any[][]>(`n/${k}.json`)] as const))), out = new Map<number, Row>();
    for (const id of ids) { const r = got.get(Math.floor(id / CHUNK))?.[id % CHUNK]; if (r) out.set(id, { id, key: r[0], kind: c.kinds[c.kind[id]] as Kind, type: r[1] || undefined, ru: r[2], en: r[3] || r[2], lineRu: r[4] || undefined, lineEn: r[5] || undefined, href: r[6] || undefined, img: r[7] || undefined, date: r[8] || undefined, to: r[9] || undefined, lat: r[10] || undefined, lng: r[11] || undefined, flags: r[12], sure: r[13] || undefined, names: r[14] ? r[14].split("|") : undefined, file: r[15] || undefined }); }
    return out;
  }
  async text(ids: number[], l: L): Promise<Map<number, string>> {
    const need = [...new Set(ids.map((i) => Math.floor(i / TEXTS)))], got = new Map(await Promise.all(need.map(async (k) => [k, await this.json<(0 | [string, string])[]>(`x/${k}.json`)] as const))), out = new Map<number, string>();
    for (const id of ids) { const t = got.get(Math.floor(id / TEXTS))?.[id % TEXTS]; const v = t && t[l === "ru" ? 0 : 1]; if (v) out.set(id, v); } return out;
  }
  async id(key?: string): Promise<number> { if (!key) return -1; return (await this.json<Record<string, number>>(`k/${bucket(key)}.json`))?.[key] ?? -2; }
  async typo(d: string): Promise<string[]> { return (await this.json<Record<string, string[]>>(`y/${bucket(d)}.json`))?.[d] ?? []; }
  /** Слова указателя, подходящие слову запроса: точные и, если можно, начинающиеся с него. */
  async words(t: Term, prefix: boolean): Promise<[exact: boolean, postings: number[][]][]> {
    const out: [boolean, number[][]][] = [], seen = new Set<string>();
    for (const f of t.forms) { const s = await this.json<Record<string, number[][]>>(`t/${f.slice(0, 2)}.json`); if (!s) continue; if (Object.prototype.hasOwnProperty.call(s, f) && !seen.has(f)) { seen.add(f); out.push([true, s[f]]); } if (prefix && f.length > 1 && !/^\d/.test(f)) for (const w in s) if (w !== f && w.startsWith(f) && !seen.has(w)) { seen.add(w); out.push([false, s[w]]); } }
    return out;
  }
}
const WEIGHT = [14, 2, 1];
interface Found { ids: number[]; score: Float32Array }
/** Все сущности, где есть каждое слово запроса (any — хотя бы одно), с силой совпадения. */
async function search(x: Index, c: Core, list: Term[], any: boolean): Promise<Found> {
  const n = c.n, score = new Float32Array(n), seen = new Uint8Array(n), all = (1 << list.length) - 1, last = list.length - 1;
  const found = await Promise.all(list.map((t, i) => x.words(t, i === last || t.raw.length > 4)));
  found.forEach((ws, i) => {
    const w = new Float32Array(n), touched: number[] = []; for (const [exact, p] of ws) { const mark = exact ? 1 : 0.55; p.forEach((d, f) => { let v = 0; for (const s of d) { v += s; const g = WEIGHT[f] * mark; if (!w[v]) touched.push(v); if (f === 0 || !w[v]) w[v] = Math.max(w[v], g); else w[v] += g * 0.5; } }); }
    const idf = Math.log(1 + (n - touched.length + 0.5) / (touched.length + 0.5)) + 0.05; for (const v of touched) { score[v] += (idf * w[v] * 2.2) / (w[v] + 1.2 * (0.25 + (0.75 * c.len[v]) / c.avg)); seen[v] |= 1 << i; }
  });
  const ids: number[] = []; for (let i = 0; i < n; i++) if (any ? seen[i] : seen[i] === all) ids.push(i); return { ids, score };
}
/** Место и всё, что внутри него. */
function inside(c: Core, place: number): Set<number> { const w = c.rels.indexOf("within"), out = new Set([place]), go = [place]; while (go.length) { const p = go.pop()!; for (let i = c.backAt[p]; i < c.backAt[p + 1]; i++) { const e = c.back[i]; if (c.rel[e] === w && !out.has(c.from[e])) { out.add(c.from[e]); go.push(c.from[e]); } } } return out; }

/** Где в строке стоят слова запроса: пары «начало, конец». */
function marks(s: string, want: Set<string>, starts: string[]): Mark[] {
  const out: Mark[] = []; for (const m of s.matchAll(/[\p{L}\p{M}]+|\p{N}+/gu)) { const f = forms(m[0].toLowerCase().normalize("NFC").replace(/ё/g, "е")); if (f.some((x) => want.has(x) || starts.some((p) => p.length > 2 && x.startsWith(p)))) out.push([m.index, m.index + m[0].length]); }
  return out;
}
/** Кусок текста вокруг места, где слов запроса больше всего. */
function snip(text: string, want: Set<string>, starts: string[]): { x: string; xm: Mark[] } | null {
  const all = marks(text, want, starts); if (!all.length) return null; const W = 190; let best = 0, top = -1;
  for (let i = 0; i < all.length; i++) { let n = 0; const seen = new Set<string>(); for (let j = i; j < all.length && all[j][1] - all[i][0] < W; j++) { const w = text.slice(...all[j]).toLowerCase(); if (!seen.has(w)) { seen.add(w); n++; } } if (n > top) { top = n; best = i; } }
  let a = Math.max(0, all[best][0] - 50); if (a) { const sent = Math.max(text.lastIndexOf(". ", all[best][0]), text.lastIndexOf("\n", all[best][0])); a = sent >= a ? sent + 1 : text.indexOf(" ", a) + 1; while (/[\s.]/.test(text[a] ?? "")) a++; if (sent < a - 3) { /* кусок с середины предложения */ } }
  let b = Math.min(text.length, a + W + 30); if (b < text.length) b = text.lastIndexOf(" ", b); const mid = a > 0 && !/[.\n!?»”]\s*$/.test(text.slice(Math.max(0, a - 3), a)), x = (mid ? "…" : "") + text.slice(a, b).replace(/\n/g, " ").replace(/[\s,;:]+$/, "") + (b < text.length ? "…" : "");
  return { x, xm: marks(x, want, starts) };
}

export interface Ask { q: string; l: L; tab?: Tab; who?: string; at?: string; from?: number; to?: number; dhama?: boolean; skip?: number; n?: number; sort?: "date"; /** Какими связями находка держится за место или личность: «who,about~event» (номера связей, после «~» вид). */ how?: string }
const KI = Object.fromEntries((Object.keys(KINDS) as Kind[]).map((k) => [k, KINDS[k].tab])) as Record<Kind, Tab>;

export async function find(x: Index, a: Ask) {
  const l = a.l, q = a.q.slice(0, 120).trim(), n = Math.min(60, a.n ?? (a.tab === "photo" ? 60 : 30)), skip = Math.min(20000, a.skip ?? 0), c = await x.base(), tabOf = c.kinds.map((k) => KI[k as Kind]); let list: Term[] = terms(q);
  const empty = { q, total: 0, tabs: {} as Partial<Record<Tab, number>>, hits: [] as Hit[] }, [who, at] = await Promise.all([x.id(a.who), x.id(a.at)]), limited = who !== -1 || at !== -1 || !!a.from || !!a.to || !!a.dhama;
  if ((!list.length && !limited && !a.tab) || who === -2 || at === -2) return empty;
  const way = (who >= 0 || at >= 0) && a.how ? a.how.split("~") : null, rels = way ? new Set(way[0].split(",").map((v) => c.rels.indexOf(v)).filter((v) => v >= 0)) : null, kindOnly = way?.[1] ? c.kinds.indexOf(way[1]) : -1, fits = (e: number) => (!rels?.size || rels.has(c.rel[e])) && (kindOnly < 0 || c.kind[c.from[e]] === kindOnly);
  let keep: Uint8Array | null = null; const only = (f: (add: (i: number) => void) => void) => { const m = new Uint8Array(c.n); f((i) => { if (!keep || keep[i]) m[i] = 1; }); keep = m; };
  if (who >= 0) only((add) => { if (!rels) for (let i = c.out[who]; i < c.out[who + 1]; i++) add(c.to[i]); for (let i = c.backAt[who]; i < c.backAt[who + 1]; i++) if (fits(c.back[i])) add(c.from[c.back[i]]); });
  if (at >= 0) only((add) => { for (const p of inside(c, at)) for (let i = c.backAt[p]; i < c.backAt[p + 1]; i++) if (fits(c.back[i])) add(c.from[c.back[i]]); });
  if (a.from || a.to) only((add) => { const lo = (a.from ?? 1) * 10000, hi = (a.to ?? 9998) * 10000 + 9999; for (let i = 0; i < c.n; i++) if (c.date[i] >= lo && c.date[i] <= hi) add(i); });
  if (a.dhama) { const ids: number[] = []; const p = c.kinds.indexOf("person"); for (let i = 0; i < c.n; i++) if (c.kind[i] === p) ids.push(i); const r = await x.rows(ids.filter((i) => c.rank[i] >= 55)); only((add) => { for (const v of r.values()) if (v.flags & 1) add(v.id); }); }
  if (l === "en") only((add) => { for (let i = 0; i < c.n; i++) if (!c.hide[i]) add(i); });
  const mask = keep as Uint8Array | null, run = async (t: Term[], any = false): Promise<Found> => { const f = await search(x, c, t, any); return mask ? { ids: f.ids.filter((i) => mask[i]), score: f.score } : f; };
  let f: Found, close = false, any = false;
  if (list.length) { f = await run(list); if (!f.ids.length) { const better = await mend(x, list); if (better) { const g = await run(better); if (g.ids.length) { f = g; list = better; close = true; } } } if (!f.ids.length && list.length > 1) { f = await run(list, true); any = f.ids.length > 0; } }
  else { const ids: number[] = []; for (let i = 0; i < c.n; i++) if (!mask || mask[i]) ids.push(i); f = { ids, score: new Float32Array(c.n) }; }
  const tabs: Partial<Record<Tab, number>> = {}; for (const i of f.ids) { const t = tabOf[c.kind[i]]; tabs[t] = (tabs[t] ?? 0) + 1; } const total = f.ids.length; if (!total) return { ...empty, tabs };

  const pool = a.tab ? f.ids.filter((i) => tabOf[c.kind[i]] === a.tab) : f.ids, s = f.score; for (const i of pool) s[i] += c.rank[i] * 0.07;
  const byDate = a.sort === "date" || (!list.length && (a.tab === "event" || a.tab === "photo")), day = (i: number) => c.date[i] || 99999999, late = !list.length && a.tab === "video", cmp = late ? (i: number, j: number) => c.date[j] - c.date[i] || c.rank[j] - c.rank[i] || i - j : byDate ? (i: number, j: number) => day(i) - day(j) || c.rank[j] - c.rank[i] || i - j : (i: number, j: number) => s[j] - s[i] || i - j;
  const top = (ids: number[], k: number) => (ids.length > 4000 && !byDate && !late && !skip ? best(ids, s, Math.max(k, 400)) : ids).sort(cmp).slice(0, k);
  let ids: number[]; const SEE = 24, groups = new Map<Tab, number[]>();
  if (a.tab) ids = top(pool.slice(), skip + Math.max(n, 60)).slice(skip); else { for (const i of pool) { const t = tabOf[c.kind[i]]; (groups.get(t) ?? groups.set(t, []).get(t)!).push(i); } for (const [t, v] of groups) groups.set(t, top(v, SEE)); ids = [...groups.values()].flat(); }
  const rows = await x.rows(ids);
  /* Имя, равное запросу, стоит первым; затем имена, которые с него начинаются. Титулы не мешают: «Рупа» находит Шрилу Рупу Госвами. */
  if (list.length && !byDate && !skip) { const name = coreName(list.map((t) => t.raw).join(" ")), fixed = close ? list.map((t) => t.forms[0]).join(" ") : name; for (const i of ids) { const r = rows.get(i)!, v = [coreName(r.ru), coreName(r.en)]; s[i] += v.includes(name) || v.includes(fixed) ? (r.kind === "person" || r.kind === "place" ? 27 : 14) : r.names?.includes(name) || r.names?.includes(fixed) ? (c.rank[i] > 60 ? 19 : 12) : v.some((w) => w.startsWith(name + " ")) ? 3 : 0; } ids.sort(cmp); for (const v of groups.values()) v.sort(cmp); }
  const MOST: Partial<Record<Tab, number>> = { photo: 12, person: 5, event: 5, place: 4, book: 5, text: 4 }, order = (v: [Tab, number[]][]) => { const i = v.findIndex(([t, x]) => t === "photo" && x.length > 5); if (i > 2) v.splice(2, 0, ...v.splice(i, 1)); return v; }, sections = a.tab ? [] : order( [...groups].sort((p, r) => s[r[1][0]] - s[p[1][0]])).map(([t, v]) => [t, v.slice(0, MOST[t] ?? 3)] as const), shown = a.tab ? ids.slice(0, n) : sections.flatMap(([, v]) => v), hits = new Map(shown.map((i) => [i, hit(rows.get(i)!, l)]));
  const want = new Set(list.flatMap((t) => t.forms)), starts = list.length ? list[list.length - 1].forms : [];
  if (want.size) {
    const text = await x.text(shown.filter((i) => rows.get(i)!.flags & 4), l);
    for (const [i, h] of hits) { const tm = marks(h.t, want, starts); if (tm.length) h.tm = tm; const t = text.get(i), v = t && snip(t, want, starts); if (h.s && !tm.length) { const sm = marks(h.s, want, starts); if (sm.length) { h.sm = sm; continue; } } if (v && (!tm.length || tm.length < list.length) && (h.kind !== "person" || !tm.length)) { h.x = v.x; h.xm = v.xm; } }
  }
  /* Уточнения: какие места, личности и годы стоят у найденного. */
  let places: [string, string, number][] = [], people: [string, string, number][] = [], years: [number, number][] = [];
  if (!skip) {
    const P = new Set(["at", "within", "initiated-at", "was-at"].map((r) => c.rels.indexOf(r))), W = new Set(["who", "shown", "made-by", "disciple-of", "about", "appears-in"].map((r) => c.rels.indexOf(r))), kp = c.kinds.indexOf("place"), kw = c.kinds.indexOf("person"), cp = new Map<number, number>(), cw = new Map<number, number>(), cy = new Map<number, number>();
    for (const i of pool) { const y = Math.floor(c.date[i] / 10000); if (y) cy.set(y, (cy.get(y) ?? 0) + 1); let p1 = -1, p2 = -1; for (let e = c.out[i]; e < c.out[i + 1]; e++) { const t = c.to[e], k = c.kind[t]; if (l === "en" && c.hide[t]) continue; if (k === kp && P.has(c.rel[e]) && t !== p1) { p1 = t; cp.set(t, (cp.get(t) ?? 0) + 1); } else if (k === kw && W.has(c.rel[e]) && t !== p2) { p2 = t; cw.set(t, (cw.get(t) ?? 0) + 1); } } }
    const most = (m: Map<number, number>, not: number) => [...m].filter(([i]) => i !== not).sort((u, v) => v[1] - u[1] || c.rank[v[0]] - c.rank[u[0]]).slice(0, 12), mp = most(cp, at), mw = most(cw, who), r = await x.rows([...mp, ...mw].map((v) => v[0])), named = (v: [number, number][]) => v.map(([i, k]) => [r.get(i)!.key, hit(r.get(i)!, l).t, k] as [string, string, number]);
    places = named(mp); people = named(mw); years = [...cy].sort((u, v) => u[0] - v[0]);
  }
  const fix = await x.rows([who, at].filter((i) => i >= 0)), nm = (i: number) => (i >= 0 ? hit(fix.get(i)!, l).t : undefined);
  return { q, total, tabs, ...(a.tab ? { hits: shown.map((i) => hits.get(i)!) } : { groups: sections.map(([t, v]) => ({ tab: t, n: tabs[t]!, hits: v.map((i) => hits.get(i)!) })) }), ...(close ? { close: 1 } : {}), ...(any ? { any: 1 } : {}), places, people, years, ...(who >= 0 ? { who: nm(who) } : {}), ...(at >= 0 ? { at: nm(at) } : {}), ...(rels?.size ? { how: kindOnly >= 0 && way![1] !== "person" ? KINDS[way![1] as Kind].many[l === "ru" ? 1 : 0] : ((v) => ("back" in v && v.back ? v.back : v.out)[l === "ru" ? 1 : 0])(RELS[c.rels[[...rels][0]] as Rel] as { out: readonly string[]; back?: readonly string[] }) } : {}) };
}
/** Лучшие k без полной сортировки: порог по выборке. */
function best(ids: number[], s: Float32Array, k: number): number[] { const v = Float32Array.from(ids, (i) => s[i]).sort(), edge = v[Math.max(0, v.length - k)]; return ids.filter((i) => s[i] >= edge).slice(0, k * 4); }

/** Слово с ошибкой: каждое слово, которого в указателе нет, заменяется ближайшими из имён. */
async function mend(x: Index, list: Term[]): Promise<Term[] | null> {
  let changed = false; const out = await Promise.all(list.map(async (t) => {
    const f = t.forms[t.forms.length - 1]; if (f.length < 4 || /^\d/.test(f) || (await x.words(t, true)).length) return t;
    const r = [...new Set((await Promise.all(near(f).map((d) => x.typo(d)))).flat())]; if (!r.length) return t;
    const far = (w: string) => { let d = Array.from({ length: w.length + 1 }, (_v, i) => i); for (let i = 1; i <= f.length; i++) { const e = [i]; for (let j = 1; j <= w.length; j++) e[j] = Math.min(d[j] + 1, e[j - 1] + 1, d[j - 1] + (f[i - 1] === w[j - 1] ? 0 : 1)); d = e; } return d[w.length] + (w[0] === f[0] ? 0 : 0.5); };
    const near1 = r.map((w) => [far(w), w] as const).sort((p, q) => p[0] - q[0]); changed = true; return { raw: t.raw, forms: near1.filter(([d]) => d === near1[0][0]).slice(0, 4).map((v) => v[1]) };
  }));
  return changed ? out : null;
}

/* ── окно связей ── */
/** Связи, которые в окне называются видом того, кто на другом конце: «Фотографии», «События». */
const BY_KIND = new Set<Rel>(["at", "shown", "who", "about", "made-by", "within", "was-at", "see", "near", "part-of"]);
export async function card(x: Index, key: string, l: L) {
  const id = await x.id(key); if (id < 0) return null; const c = await x.base(), r = (await x.rows([id])).get(id)!, place = r.kind === "place", order = Object.keys(RELS), i = l === "ru" ? 1 : 0;
  interface G { how: Set<string>; rel: string; kind: Kind; t: string; n: number; tab?: Tab; ids: number[]; w: number; seen: Set<number> } const groups = new Map<string, G>(), note = new Map<number, string>();
  const say = (e: number, back: boolean) => {
    const o = back ? c.from[e] : c.to[e]; if (o === id || (l === "en" && c.hide[o])) return; const rel = c.rels[c.rel[e]] as Rel, info = RELS[rel], kind = c.kinds[c.kind[o]] as Kind, same = "same" in info, apart = BY_KIND.has(rel) && back && !same, title = (apart && kind !== "person" ? KINDS[kind].many : back ? info.back : info.out)[i], g = `${title}|${same || !back ? 0 : 1}|${apart ? kind : ""}`;
    const v = groups.get(g) ?? groups.set(g, { how: new Set<string>(), rel, kind, t: title as string, n: 0, ids: [], w: order.indexOf(rel) * 2 + (back ? 1 : 0), seen: new Set(), ...(back && !same ? { tab: KINDS[kind].tab } : {}) }).get(g)!;
    v.how.add(rel); if (v.seen.has(o)) return; v.seen.add(o); v.ids.push(o); if (c.notes[e] && rel === "initiated-at") note.set(o, c.notes[e]);
  };
  for (let e = c.out[id]; e < c.out[id + 1]; e++) say(e, false); const spots = place ? inside(c, id) : new Set([id]); for (const p of spots) for (let k = c.backAt[p]; k < c.backAt[p + 1]; k++) say(c.back[k], true);
  const best = (ids: number[], m: number) => ids.sort((a, b) => c.rank[b] - c.rank[a] || (c.date[a] || 99999999) - (c.date[b] || 99999999) || a - b).slice(0, m), out = [...groups.values()].sort((a, b) => a.w - b.w).map((g) => ({ ...g, n: g.ids.length, ids: best(g.ids, g.kind === "photo" ? 18 : 12) }));
  const shown = new Set(out.flatMap((g) => g.ids)), extra = (ids: number[], rel: string, t: string, kind: Kind) => { const v = ids.filter((o) => o !== id && !shown.has(o)); if (v.length) out.push({ rel, kind, t, n: v.length, ids: best(v, 12), w: 999, seen: new Set(), how: new Set<string>() }); };
  if (r.kind === "event" && c.date[id]) {
    const year = Math.floor(c.date[id] / 10000), AT = c.rels.indexOf("at"), IN = c.rels.indexOf("within"), ph = c.kinds.indexOf("photo"), ps = new Set<number>(); for (let e = c.out[id]; e < c.out[id + 1]; e++) if (c.rel[e] === AT) { ps.add(c.to[e]); for (let u = c.out[c.to[e]]; u < c.out[c.to[e] + 1]; u++) if (c.rel[u] === IN) ps.add(c.to[u]); }
    const v: number[] = []; for (const p of ps) for (let k = c.backAt[p]; k < c.backAt[p + 1]; k++) { const o = c.from[c.back[k]]; if (c.kind[o] === ph && Math.floor(c.date[o] / 10000) === year) v.push(o); } extra(v, "same-place", l === "ru" ? `Фотографии этого места, ${year} год` : `Photographs of this place, ${year}`, "photo");
    if (exactDay(c.date[id])) { const ev = c.kinds.indexOf("event"), d: number[] = []; for (let o = 0; o < c.n; o++) if (c.date[o] === c.date[id] && (c.kind[o] === ev || c.kind[o] === ph)) d.push(o); extra(d, "same-day", RELS["same-day"].out[i], "event"); }
  }
  const rows = await x.rows(out.flatMap((g) => g.ids)), text = (await x.text([id], l)).get(id);
  return { ...hit(r, l), ...(r.file ? { file: r.file } : {}), ...(r.to ? { to: r.to } : {}), ...(r.lat ? { lat: r.lat, lng: r.lng } : {}), ...(text ? { text: text.slice(0, 2400) } : {}), kindName: KINDS[r.kind].one[i], groups: out.map(({ rel, kind, t, n, tab, ids, how }) => ({ rel, kind, t, n, ...(tab ? { tab, how: [...how].join(",") + (BY_KIND.has(rel as Rel) ? `~${kind}` : "") } : {}), hits: ids.map((o) => ({ ...hit(rows.get(o)!, l), ...(note.has(o) ? { note: note.get(o)! } : {}) })) })) };
}

/** События дня во все годы: для календаря и для окна «В этот день». Только точные дни: промежутки, «около» и спорные даты сюда не входят (shape.ts, VAGUE). */
export async function onDay(x: Index, d: string, l: L) {
  const want = dayOfYear(d); if (!want) return { hits: [] };
  const c = await x.base(), ev = c.kinds.indexOf("event"), ids: number[] = []; for (let i = 0; i < c.n; i++) if (c.kind[i] === ev && c.rank[i] >= 15 && c.date[i] % 10000 === want && exactDay(c.date[i]) && !(l === "en" && c.hide[i])) ids.push(i);
  const rows = await x.rows(ids.sort((a, b) => c.date[a] - c.date[b] || c.rank[b] - c.rank[a])); return { d, hits: [...rows.values()].filter((r) => !r.key.startsWith("event:day-")).slice(0, 200).map((r) => hit(r, l)) };
}

/** Ветка воркера: адреса /api/find…; чужой адрес → null. */
export async function findApi(url: URL, x: Index): Promise<unknown | null> {
  const g = (k: string) => url.searchParams.get(k) ?? "", l: L = g("l") === "ru" ? "ru" : "en", key = (k: string) => (/^[a-z]+:[A-Za-z0-9._\-]{1,110}$/.test(g(k)) ? g(k) : undefined), num = (k: string) => (/^\d{1,5}$/.test(g(k)) ? +g(k) : undefined);
  if (url.pathname === "/api/find") return find(x, { q: g("q"), l, tab: TABS.find((t) => t.id === g("tab"))?.id, who: key("who"), at: key("at"), from: num("from"), to: num("to"), dhama: g("dhama") === "1", skip: num("skip"), ...(g("sort") === "date" ? { sort: "date" as const } : {}), ...(/^[a-z,-]{2,90}(~[a-z]{2,10})?$/.test(g("how")) ? { how: g("how") } : {}) });
  if (url.pathname === "/api/find/card") return key("k") ? ((await card(x, key("k")!, l)) ?? { missing: 1 }) : { missing: 1 };
  if (url.pathname === "/api/find/day") return onDay(x, g("d"), l);
  return null;
}

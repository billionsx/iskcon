/**
 * Поиск по всему сайту и окно связей. Читает сводку g_* (tools/graph/load.py), ничего не пишет. Закон: docs/dhama/svyazi.md.
 *
 *   /api/find?q=…&l=ru&tab=photo&at=place:vrindavan&who=person:…&from=1970&to=1977&dhama=1&skip=40   находки, счёт по вкладкам, уточнения
 *   /api/find/card?k=person:ramananda-raya&l=ru                                                     сущность и всё, с чем она связана
 *   /api/find/day?d=09-17&l=ru                                                                      события этого дня во все годы (календарь)
 */
import { KINDS, RELS, TABS, kindsOf, type Kind, type Rel, type Tab } from "./model";
import { core, forms, match, near, terms, type Term } from "./words";

export type L = "en" | "ru";
interface Bound { bind(...v: unknown[]): Bound; all<T>(): Promise<{ results: T[] }>; first<T>(): Promise<T | null> }
export interface Db { prepare(sql: string): Bound }
interface Row { id: number; key: string; kind: Kind; type: string | null; ru: string; en: string; line_ru: string | null; line_en: string | null; href: string | null; ru_only: number; img: string | null; date: string | null; year: number | null; lat: number | null; lng: number | null; rank: number; dhama: number; sure: string | null; s?: number; rn?: number }
type Mark = [number, number];
export interface Hit { k: string; kind: Kind; type?: string; t: string; s?: string; x?: string; tm?: Mark[]; xm?: Mark[]; href?: string; img?: string; d?: string; dhama?: 1; note?: string }

const COLS = "n.id,n.key,n.kind,n.type,n.ru,n.en,n.line_ru,n.line_en,n.href,n.ru_only,n.img,n.date,n.year,n.lat,n.lng,n.rank,n.dhama,n.sure";
/** Адрес находки на языке читателя. Страница только на русском английскому читателю не предлагается. */
const link = (r: Pick<Row, "href" | "ru_only">, l: L) => (!r.href ? undefined : r.ru_only ? (l === "ru" ? r.href : undefined) : l === "ru" ? (r.href === "/" ? "/ru" : "/ru" + r.href) : r.href);
const hit = (r: Row, l: L): Hit => ({ k: r.key, kind: r.kind, ...(r.type ? { type: r.type } : {}), t: (l === "ru" ? r.ru : r.en) || r.en || r.ru, ...((l === "ru" ? r.line_ru : r.line_en) ? { s: (l === "ru" ? r.line_ru : r.line_en)! } : {}), ...(link(r, l) ? { href: link(r, l) } : {}), ...(r.img ? { img: r.img } : {}), ...(r.date ? { d: r.date } : {}), ...(r.dhama ? { dhama: 1 as const } : {}) });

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

export interface Ask { q: string; l: L; tab?: Tab; who?: string; at?: string; from?: number; to?: number; dhama?: boolean; skip?: number; n?: number; sort?: "date" }
const idOf = async (db: Db, k?: string) => (!k ? null : ((await db.prepare("SELECT id FROM g_node WHERE key=?1 UNION ALL SELECT id FROM g_alias WHERE alias=?1 LIMIT 1").bind(k).first<{ id: number }>())?.id ?? -1));
/** Место и всё, что внутри него. */
const INSIDE = "WITH RECURSIVE w(id) AS (SELECT ?P UNION SELECT e.a FROM g_edge e JOIN w ON e.b=w.id WHERE e.rel='within')";

export async function find(db: Db, a: Ask) {
  const l = a.l, q = a.q.slice(0, 120).trim(); let list: Term[] = terms(q); const n = Math.min(60, a.n ?? 30), skip = Math.min(3000, a.skip ?? 0);
  const [who, at] = await Promise.all([idOf(db, a.who), idOf(db, a.at)]);
  const v: unknown[] = [], p = (x: unknown) => `?${v.push(x)}`; const where: string[] = [];
  if (who) { const w = p(who); where.push(`(n.id IN (SELECT a FROM g_edge WHERE b=${w}) OR n.id IN (SELECT b FROM g_edge WHERE a=${w}))`); }
  if (at) { const w = p(at); where.push(`n.id IN (${INSIDE.replace("?P", w)} SELECT e.a FROM g_edge e JOIN w ON e.b=w.id)`); }
  if (a.from) where.push(`n.year>=${p(a.from)}`); if (a.to) where.push(`n.year<=${p(a.to)}`); if (a.dhama) where.push("n.dhama=1");
  const base = [...v], filters = where.length ? " AND " + where.join(" AND ") : "";
  const empty = { q, total: 0, tabs: {} as Partial<Record<Tab, number>>, hits: [] as Hit[] }; if (!list.length && !where.length && !a.tab) return empty;

  const count = async (m: string | null) => (await db.prepare(m === null ? `SELECT n.kind AS kind, COUNT(*) AS c FROM g_node n WHERE 1=1${filters} GROUP BY n.kind` : `SELECT n.kind AS kind, COUNT(*) AS c FROM g_fts JOIN g_node n ON n.id=g_fts.rowid WHERE g_fts MATCH ?${base.length + 1}${filters} GROUP BY n.kind`).bind(...base, ...(m === null ? [] : [m])).all<{ kind: Kind; c: number }>()).results;
  let m = list.length ? match(list) : null, by = await count(m), close = false, any = false;
  if (m && !by.length) { const better = await mend(db, list); if (better) { const mm = match(better), b2 = await count(mm); if (b2.length) { list = better; m = mm; by = b2; close = true; } } }
  if (m && !by.length && list.length > 1) { m = match(list, true); by = await count(m); any = by.length > 0; }
  const tabs: Partial<Record<Tab, number>> = {}; for (const r of by) { const t = KINDS[r.kind]?.tab; if (t) tabs[t] = (tabs[t] ?? 0) + r.c; }
  const total = by.reduce((s, r) => s + r.c, 0); if (!total) return { ...empty, tabs };

  const kinds = a.tab ? kindsOf(a.tab) : null, kindSql = kinds ? ` AND n.kind IN (${kinds.map((k) => `'${k}'`).join(",")})` : "", whole = index0(list), score = m ? `bm25(g_fts,14.0,2.0,1.0) - n.rank*0.07` : `-n.rank`;
  const from = m ? `g_fts JOIN g_node n ON n.id=g_fts.rowid WHERE g_fts MATCH ?${base.length + 1}` : "g_node n WHERE 1=1", args = m ? [...base, m] : base;
  let rows: Row[];
  if (a.tab) {
    const order = a.sort === "date" || (!m && (a.tab === "event" || a.tab === "photo")) ? "n.date IS NULL, n.date, n.id" : "s, n.id";
    rows = (await db.prepare(`SELECT ${COLS}, ${score} AS s FROM ${from}${filters}${kindSql} ORDER BY ${order} LIMIT ${skip ? n : Math.max(n, 60)} OFFSET ${skip}`).bind(...args).all<Row>()).results;
  } else rows = (await db.prepare(`SELECT * FROM (SELECT x.*, ROW_NUMBER() OVER (PARTITION BY x.kind ORDER BY x.s, x.id) AS rn FROM (SELECT ${COLS}, ${score} AS s FROM ${from}${filters}) x) WHERE rn<=12`).bind(...args).all<Row>()).results;
  /* Имя, равное запросу, стоит первым; затем имена, которые с него начинаются. Титулы не мешают: «Рупа» находит Шрилу Рупу Госвами. */
  if (m && a.sort !== "date" && !skip) { const name = core(list.map((t) => t.raw).join(" ")), f = (r: Row) => { const c = [core(r.ru), core(r.en)]; return c.includes(whole) || c.includes(name) ? 14 : c.some((x) => x.startsWith(name + " ")) ? 3 : 0; }; rows = rows.map((r) => ({ ...r, s: (r.s ?? 0) - f(r) })).sort((x, y) => x.s! - y.s! || y.rank - x.rank); }
  const shown = a.tab ? rows.slice(0, n) : rows, want = new Set(list.flatMap((t) => t.forms)), starts = list.length ? list[list.length - 1].forms : [];
  let hits = shown.map((r) => ({ r, h: hit(r, l) }));
  /* Во «Всё» показываются лучшие из каждой вкладки: вкладки по силе лучшей находки, снимки лентой. */
  const MOST: Partial<Record<Tab, number>> = { photo: 12, person: 5, event: 5, place: 4, book: 5, text: 4 }, groups: { tab: Tab; n: number; hits: Hit[] }[] = [];
  if (!a.tab) { const g = new Map<Tab, typeof hits>(); for (const x of hits) { const t = KINDS[x.r.kind].tab, o = g.get(t) ?? g.set(t, []).get(t)!; if (o.length < (MOST[t] ?? 3)) o.push(x); } hits = [...g.values()].flat(); for (const [t, x] of g) groups.push({ tab: t, n: tabs[t] ?? x.length, hits: x.map((y) => y.h) }); }
  if (want.size) {
    const ids = hits.filter((x) => x.r.kind !== "photo").map((x) => x.r.id), text = new Map<number, string>();
    if (ids.length) for (const t of (await db.prepare(`SELECT id, ${l} AS t FROM g_text WHERE id IN (SELECT value FROM json_each(?1))`).bind(JSON.stringify(ids)).all<{ id: number; t: string | null }>()).results) if (t.t) text.set(t.id, t.t);
    for (const { r, h } of hits) { h.tm = marks(h.t, want, starts); if (!h.tm.length) delete h.tm; const s = text.get(r.id) && snip(text.get(r.id)!, want, starts); if (s && (!h.tm || h.tm.length < want.size) && (r.kind !== "person" || !h.tm)) { h.x = s.x; h.xm = s.xm; } }
  }
  /* Уточнения: какие места, личности и годы стоят у найденного. */
  let places: [string, string, number][] = [], people: [string, string, number][] = [], years: [number, number][] = [];
  if (!skip) {
    const inner = `SELECT n.id AS id, n.year AS year FROM ${from}${filters}${kindSql}`, name = l === "ru" ? "ru" : "en", top = (rels: string, kind: string) => db.prepare(`SELECT t.key AS k, t.${name} AS t, COUNT(DISTINCT x.id) AS c FROM (${inner} LIMIT 15000) x JOIN g_edge e ON e.a=x.id AND e.rel IN (${rels}) JOIN g_node t ON t.id=e.b AND t.kind='${kind}' GROUP BY t.id ORDER BY c DESC, t.rank DESC LIMIT 12`).bind(...args).all<{ k: string; t: string; c: number }>();
    const [x, y, z] = await Promise.all([top("'at','within','initiated-at','was-at'", "place"), top("'who','shown','made-by','disciple-of','about','appears-in'", "person"), db.prepare(`SELECT x.year AS y, COUNT(*) AS c FROM (${inner}) x WHERE x.year IS NOT NULL GROUP BY x.year ORDER BY x.year`).bind(...args).all<{ y: number; c: number }>()]);
    const ok = (k: string) => k !== a.at && k !== a.who; places = x.results.filter((r) => ok(r.k)).map((r) => [r.k, r.t, r.c]); people = y.results.filter((r) => ok(r.k)).map((r) => [r.k, r.t, r.c]); years = z.results.map((r) => [r.y, r.c]);
  }
  const named = await Promise.all([a.who, a.at].map((k) => (k ? db.prepare(`SELECT ${l} AS t FROM g_node WHERE id=?1`).bind(k === a.who ? who : at).first<{ t: string }>() : null)));
  return { q, total, tabs, ...(groups.length ? { groups } : { hits: hits.map((x) => x.h) }), ...(close ? { close: 1 } : {}), ...(any ? { any: 1 } : {}), places, people, years, ...(named[0] ? { who: named[0].t } : {}), ...(named[1] ? { at: named[1].t } : {}) };
}
const index0 = (t: Term[]) => t.map((x) => x.forms[x.forms.length - 1]).join(" ");

/** Слово с ошибкой: каждое слово, которого в указателе нет, заменяется ближайшим из имён. */
async function mend(db: Db, list: Term[]): Promise<Term[] | null> {
  let hit = false; const out = await Promise.all(list.map(async (t) => {
    const f = t.forms[t.forms.length - 1]; if (f.length < 4 || /^\d/.test(f)) return t;
    const there = await db.prepare("SELECT 1 AS x FROM g_fts WHERE g_fts MATCH ?1 LIMIT 1").bind(`"${f}"*`).first(); if (there) return t;
    const r = (await db.prepare("SELECT DISTINCT w FROM g_typo WHERE d IN (SELECT value FROM json_each(?1)) LIMIT 80").bind(JSON.stringify(near(f))).all<{ w: string }>()).results.map((x) => x.w); if (!r.length) return t;
    const far = (w: string) => { let d = Array.from({ length: w.length + 1 }, (_x, i) => i); for (let i = 1; i <= f.length; i++) { const e = [i]; for (let j = 1; j <= w.length; j++) e[j] = Math.min(d[j] + 1, e[j - 1] + 1, d[j - 1] + (f[i - 1] === w[j - 1] ? 0 : 1)); d = e; } return d[w.length] + (w[0] === f[0] ? 0 : 0.5); };
    const best = [...r].map((w) => [far(w), w] as const).sort((a, b) => a[0] - b[0]).filter(([d], _i, all) => d === all[0][0]).slice(0, 4).map((x) => x[1]); hit = true; return { raw: t.raw, forms: best };
  }));
  return hit ? out : null;
}

/* ── окно связей ── */
/** Связи, которые в окне называются видом того, кто на другом конце: «Фотографии», «События». */
const BY_KIND = new Set<Rel>(["at", "shown", "who", "about", "made-by", "within", "was-at", "see", "near"]);
export async function card(db: Db, key: string, l: L) {
  const id = await idOf(db, key); if (!id || id < 0) return null;
  const r = await db.prepare(`SELECT ${COLS}, n.date_to, n.place, t.${l} AS text FROM g_node n LEFT JOIN g_text t ON t.id=n.id WHERE n.id=?1`).bind(id).first<Row & { date_to: string | null; place: string | null; text: string | null }>(); if (!r) return null;
  const place = r.kind === "place", N = 12, side = (out: boolean) => `SELECT * FROM (SELECT ${COLS}, ${out ? 1 : 0} AS o, e.rel AS rel, MAX(e.note) AS note, e.sure AS esure, ROW_NUMBER() OVER (PARTITION BY e.rel, n.kind ORDER BY n.rank DESC, n.date, n.id) AS rn, COUNT(*) OVER (PARTITION BY e.rel, n.kind) AS c FROM g_edge e JOIN g_node n ON n.id=e.${out ? "b" : "a"} WHERE ${out ? "e.a=?1" : place ? `e.b IN (${INSIDE.replace("?P", "?1")} SELECT id FROM w)` : "e.b=?1"} GROUP BY e.rel, n.id) WHERE rn<=${N}`;
  type E = Row & { o: number; rel: Rel; note: string | null; esure: string | null; c: number };
  const day = r.kind === "event" && r.date?.length === 10 ? db.prepare(`SELECT ${COLS} FROM g_node n WHERE n.date=?1 AND n.id<>?2 AND n.kind IN ('event','photo','fact','letter') ORDER BY n.rank DESC LIMIT 12`).bind(r.date, id).all<Row>() : null;
  const around = r.kind === "event" && r.year && r.place ? db.prepare(`SELECT ${COLS} FROM g_node n WHERE n.kind='photo' AND n.year=?1 AND n.place IN (SELECT key FROM g_node WHERE id IN (SELECT id FROM g_node WHERE key=?2 UNION SELECT e.b FROM g_edge e JOIN g_node g ON g.id=e.a WHERE g.key=?2 AND e.rel='within')) ORDER BY n.rank DESC, n.id LIMIT 12`).bind(r.year, r.place).all<Row>() : null;
  const [a, b, d, ph] = await Promise.all([db.prepare(side(true)).bind(id).all<E>(), db.prepare(side(false)).bind(id).all<E>(), day, around]);
  const order = Object.keys(RELS), i = l === "ru" ? 1 : 0, groups = new Map<string, { rel: string; kind: Kind; t: string; n: number; tab?: Tab; hits: Hit[]; w: number }>();
  const counted = new Set<string>();
  for (const e of [...a.results, ...b.results]) {
    const info = RELS[e.rel]; if (!info) continue; const same = "same" in info, back = !e.o, split = BY_KIND.has(e.rel) && back && !same, g = `${e.rel}|${same ? 0 : back ? 1 : 0}|${split ? e.kind : ""}`;
    const t = split && e.kind !== "person" ? KINDS[e.kind].many[i] : (back ? info.back : info.out)[i];
    const o = groups.get(g) ?? groups.set(g, { rel: e.rel, kind: e.kind, t, n: 0, hits: [], w: order.indexOf(e.rel) * 2 + (back ? 1 : 0), ...(back && !same ? { tab: KINDS[e.kind].tab } : {}) }).get(g)!;
    const part = `${g}|${e.o}|${e.kind}`; if (!counted.has(part)) { counted.add(part); o.n += e.c; }
    if (e.id === id) { o.n--; continue; }
    const h = hit(e, l); if (e.note && e.rel === "initiated-at") h.note = e.note; if (o.hits.length < 24) o.hits.push(h);
  }
  const out = [...groups.values()].filter((g) => g.hits.length).sort((x, y) => x.w - y.w); const seen = new Set(out.flatMap((g) => g.hits.map((h) => h.k)));
  const extra = (rows: Row[] | undefined, rel: string, t: string, kind: Kind) => { const h = (rows ?? []).filter((x) => !seen.has(x.key)).map((x) => hit(x, l)); if (h.length) out.push({ rel, kind, t, n: h.length, hits: h, w: 99 }); };
  extra(ph?.results, "same-place", l === "ru" ? `Фотографии этого места, ${r.year} год` : `Photographs of this place, ${r.year}`, "photo"); extra(d?.results, "same-day", RELS["same-day"].out[i], "event");
  return { ...hit(r, l), ...(r.date_to ? { to: r.date_to } : {}), ...(r.lat ? { lat: r.lat, lng: r.lng } : {}), ...(r.text ? { text: r.text.slice(0, 2400) } : {}), kindName: KINDS[r.kind].one[i], groups: out.map(({ w: _w, ...g }) => g) };
}

/** События дня во все годы: для календаря и для окна «В этот день». */
export async function onDay(db: Db, d: string, l: L) {
  const r = (await db.prepare(`SELECT ${COLS} FROM g_node n WHERE n.kind='event' AND n.rank>=14 AND n.type NOT IN ('appearance-day','disappearance-day','festival') AND length(n.date)=10 AND substr(n.date,6)=?1 ORDER BY n.date, n.rank DESC LIMIT 120`).bind(d).all<Row>()).results;
  return { d, hits: r.map((x) => hit(x, l)) };
}

/** Ветка воркера: адреса /api/find…; чужой адрес → null. */
export async function findApi(url: URL, db: Db): Promise<unknown | null> {
  const g = (k: string) => url.searchParams.get(k) ?? "", l: L = g("l") === "ru" ? "ru" : "en", key = (k: string) => (/^[a-z]+:[A-Za-z0-9._\-]{1,90}$/.test(g(k)) ? g(k) : undefined), num = (k: string) => (/^\d{1,4}$/.test(g(k)) ? +g(k) : undefined);
  if (url.pathname === "/api/find") return find(db, { q: g("q"), l, tab: TABS.find((t) => t.id === g("tab"))?.id, who: key("who"), at: key("at"), from: num("from"), to: num("to"), dhama: g("dhama") === "1", skip: num("skip"), ...(g("sort") === "date" ? { sort: "date" as const } : {}) });
  if (url.pathname === "/api/find/card") return key("k") ? ((await card(db, key("k")!, l)) ?? { missing: 1 }) : { missing: 1 };
  if (url.pathname === "/api/find/day") return /^\d\d-\d\d$/.test(g("d")) ? onDay(db, g("d"), l) : { hits: [] };
  return null;
}

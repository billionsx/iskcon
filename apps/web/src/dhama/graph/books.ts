/**
 * Поиск по текстам открытых книг: стихи, главы, комментарии. Берёт указатель слов, который лежит рядом с книгой в хранилище
 * (tools/library/compile.py, library/search.ts): второго указателя нет. Ищутся только книги, открытые на сайте (library/ready.json).
 *
 *   /api/find/books?q=…&l=ru&work=bg&skip=12   места в книгах с отрывком; «БГ 2.13», «ШБ 1.1.1», «Ч.-ч. Ади 1.1» ведут прямо на стих
 */
import { libSides, libBase } from "../../library/server";
export type Get = (key: string) => Promise<unknown | null>;
type L = "en" | "ru";
export interface Spot { book: string; t: string; s?: string; x: string; xm: [number, number][]; href: string; exact?: 1 }
interface Book { id: string; title: string; path: string; dir: string; lang: L }
/** Порядок книг в находках: сначала писания, затем остальные книги по каталогу. */
const FIRST = ["bg", "sb", "cc", "iso", "noi", "nod", "kb", "tlc"];
const books = (l: L): Book[] => libSides.flatMap((s) => s.books.flatMap((b) => { const r = s.ready[l][b.id]; return r && !r.in ? [{ id: b.id, title: b.title[l], path: `${libBase(s, l)}/${b.slug}`, dir: `library/app/${b.id}/${l}/${r.rev}/`, lang: l }] : []; })).sort((a, b) => (FIRST.indexOf(a.id) + 1 || 99) - (FIRST.indexOf(b.id) + 1 || 99));
const plain = (s: string) => s.normalize("NFC").toLowerCase().replace(/ё/g, "е").replace(/й/g, "\u0001").normalize("NFD").replace(/\p{M}/gu, "").replace(/\u0001/g, "й");
const strip = (h: string) => h.replace(/<br\s*\/?>/g, " ").replace(/<[^>]+>/g, "").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&").replace(/&nbsp;/g, " ").replace(/\s+/g, " ").trim();
/** Слово и его основа без падежного окончания: «Кришны» находит «Кришне». */
interface W { w: string; stem: string }
const words = (q: string): W[] => [...new Set(plain(q).match(/[\p{L}\p{N}]+/gu) ?? [])].filter((w) => w.length > 1).slice(0, 6).map((w) => ({ w, stem: /[а-я]/.test(w) && w.length > 4 ? w.replace(/(?:[аеиоуыэюя]{1,2}[йхм]?|ами|ями|ь)$/, "").padEnd(4, "\u0000") : w })).map((x) => (x.stem.includes("\u0000") ? { w: x.w, stem: x.w } : x));
const fits = (v: string, x: W): 0 | 1 | 2 => (v === x.w ? 2 : (x.w.length > 2 && v.startsWith(x.w)) || (x.stem !== x.w && v.startsWith(x.stem) && v.length - x.stem.length <= 3) ? 1 : 0);

const memory = new Map<string, Promise<unknown | null>>();
const read = <T,>(get: Get, key: string): Promise<T | null> => { let p = memory.get(key); if (!p) { p = get(key); p.catch(() => memory.delete(key)); memory.set(key, p); if (memory.size > 260) memory.delete(memory.keys().next().value!); } return p as Promise<T | null>; };

/** Места одной книги, где есть все слова: номер места → сколько слов стоит точно. */
async function inBook(get: Get, b: Book, ws: W[]): Promise<{ units: string[]; hits: [number, number][] } | null> {
  const x = await read<{ starts: string[]; units: string[] }>(get, b.dir + "x.json"); if (!x) return null;
  const sets = await Promise.all(ws.map(async (q) => {
    const from = q.stem; let lo = 0, hi = x.starts.length - 1; while (lo < hi) { const m = (lo + hi + 1) >> 1; if (x.starts[m] <= from) lo = m; else hi = m - 1; } let end = lo + 1; while (end < x.starts.length && x.starts[end].startsWith(from)) end++;
    const got = new Map<number, boolean>(), parts = await Promise.all(Array.from({ length: Math.min(end - lo, 4) }, (_v, i) => read<Record<string, number[]>>(get, `${b.dir}x/${lo + i}.json`)));
    for (const p of parts) for (const v in p ?? {}) { const f = fits(v, q); if (!f) continue; let u = 0; for (const d of p![v]) { u += d; if (f === 2 || !got.has(u)) got.set(u, f === 2); } } return got;
  }));
  const [a, ...rest] = sets.sort((p, q) => p.size - q.size), hits: [number, number][] = []; for (const [u, e] of a) if (rest.every((s) => s.has(u))) hits.push([u, +e + rest.reduce((n, s) => n + +s.get(u)!, 0)]);
  return { units: x.units, hits: hits.sort((p, q) => q[1] - p[1] || p[0] - q[0]) };
}
/** Отрывок вокруг слов и где они в нём стоят. Чем ближе слова друг к другу, тем выше вес. */
function cut(s: string, ws: W[]): { x: string; xm: [number, number][]; n: number } | null {
  const at: [number, number, number][] = []; for (const m of s.matchAll(/[\p{L}\p{N}\p{M}]+/gu)) { const v = plain(m[0]), i = ws.findIndex((w) => fits(v, w)); if (i >= 0) at.push([m.index, m.index + m[0].length, i]); } if (!at.length) return null;
  let best = 0, most = 0; for (let i = 0; i < at.length; i++) { const see = new Set<number>(); for (let j = i; j < at.length && at[j][0] - at[i][0] < 160; j++) see.add(at[j][2]); if (see.size > most) { most = see.size; best = i; } }
  let a = Math.max(0, at[best][0] - 60), z = Math.min(s.length, at[best][0] + 180); if (a) a = s.indexOf(" ", a) + 1; if (z < s.length) z = Math.max(s.lastIndexOf(" ", z), at[best][1]);
  const pre = a ? "…" : "", x = pre + s.slice(a, z) + (z < s.length ? "…" : ""), sh = pre.length - a; return { x, xm: at.filter(([p, e]) => p >= a && e <= z).map(([p, e]) => [p + sh, e + sh]), n: most };
}
const PART: Record<string, Record<L, string>> = { adi: { en: "Ādi-līlā", ru: "Ади-лила" }, madhya: { en: "Madhya-līlā", ru: "Мадхья-лила" }, antya: { en: "Antya-līlā", ru: "Антья-лила" } };
/** Место в книге целиком, без сокращений: «Мадхья-лила, глава 8, стих 292», «песнь 1, глава 2, стих 6», «глава 2, стих 13». */
function where(b: Book, path: string[], verse?: string): string {
  const ru = b.lang === "ru", chap = path.slice(-1)[0], head = path.slice(0, -1), n = (v: string) => /^\d+(-\d+)?$/.test(v), one = b.id === "iso" ? (ru ? ["мантра", "мантры"] : ["mantra", "mantras"]) : ru ? ["стих", "стихи"] : ["verse", "verses"];
  const parts = [...head.map((x) => PART[x]?.[b.lang] ?? (n(x) ? `${ru ? "песнь" : "canto"} ${x}` : "")), chap && n(chap) && !["iso", "noi"].includes(b.id) ? `${ru ? "глава" : "chapter"} ${chap}` : PART[chap]?.[b.lang] ?? "", verse && n(verse) ? `${one[verse.includes("-") ? 1 : 0]} ${verse.replace("-", "–")}` : ""]; return parts.filter(Boolean).join(", ");
}
interface Verse { ref: string; label: string; division: string; translit?: string; words?: string; translation?: string; blocks?: [string, string][]; extra?: [string, string][] }
interface Chapter { title: string; kick?: string; blocks?: [string, string][]; intro?: [string, string][] }
async function spot(get: Get, b: Book, unit: string, ws: W[]): Promise<(Spot & { w: number }) | null> {
  const f = (s: string) => s;
  if (unit[0] === "@") { const id = unit.slice(1), d = await read<Chapter>(get, `${b.dir}l/${f(id)}.json`); if (!d) return null; let c: ReturnType<typeof cut> = null; for (const [, h] of d.blocks ?? d.intro ?? []) { const v = cut(strip(h), ws); if (v && v.n > (c?.n ?? 0)) c = v; } const t = strip(d.title); return { book: b.id, t: t || b.title, ...(t ? { s: [b.title, where(b, id.split("."))].filter(Boolean).join(", ") } : {}), x: c?.x ?? "", xm: c?.xm ?? [], href: `${b.path}/${id.split(".").map(encodeURIComponent).join("/")}`, w: (c?.n ?? 0) * 2 + (cut(t, ws)?.n ?? 0) * 3 }; }
  const v = await read<Verse>(get, `${b.dir}v/${f(unit)}.json`); if (!v) return null; let c: ReturnType<typeof cut> = null, w = 0;
  [[v.translation, 3], [v.translit, 3], ...(v.blocks ?? []).map((x) => [x[1], 1]), [v.words, 0], ...(v.extra ?? []).map((x) => [x[1], 1])].forEach(([h, k]) => { const r = h && cut(strip(h as string), ws); if (r && r.n * 2 + (k as number) > w) { w = r.n * 2 + (k as number); c = r; } });
  const r = c as ReturnType<typeof cut>, line = strip(v.translation ?? v.translit ?? ""); return { book: b.id, t: [b.title, where(b, v.division.split(".").slice(1), v.ref.split(".").pop()!) || strip(v.label)].join(", "), x: r?.x ?? (line.length > 240 ? line.slice(0, line.lastIndexOf(" ", 240)) + "…" : line), xm: r?.xm ?? [], href: `${b.path}/${[...v.division.split(".").slice(1), v.ref.split(".").pop()!].map(encodeURIComponent).join("/")}`, w };
}

const NAMES: [RegExp, string][] = [[/^(?:б\.?\s?-?г\.?|bg\.?|бхагавад-гита|bhagavad-g[iī]t[aā])\s*/i, "bg"], [/^(?:ш\.?\s?-?б\.?|sb\.?|шримад-бхагаватам|[sś]r[iī]mad-bh[aā]gavatam)\s*/i, "sb"], [/^(?:ч\.?\s?-?ч\.?|cc\.?|чайтанья-чаритамрита|caitanya-carit[aā]m[rṛ]ta)\s*,?\s*/i, "cc"], [/^(?:ишо|iso|[sś]r[iī] [iī][sś]opani[sṣ]ad|шри ишопанишад)\s*/i, "iso"], [/^(?:нн|noi|нектар наставлений)\s*/i, "noi"]];
const LILA: [RegExp, string][] = [[/^(?:ади|[aā]di)(?:-лила|-l[iī]l[aā])?\s*,?\s*/i, "adi."], [/^(?:мадхья|madhya)(?:-лила|-l[iī]l[aā])?\s*,?\s*/i, "madhya."], [/^(?:антья|antya)(?:-лила|-l[iī]l[aā])?\s*,?\s*/i, "antya."]];
/** «БГ 2.13» → книга и место; простые слова → null. */
export function reference(q: string): { book: string; unit: string } | null {
  let s = q.normalize("NFC").replace(/[\u2010-\u2015\u2212]/g, "-").trim(); const n = NAMES.find(([r]) => r.test(s)); if (!n) return null; s = s.replace(n[0], ""); let pre = ""; if (n[1] === "cc") { const l = LILA.find(([r]) => r.test(s)); if (!l) return null; pre = l[1]; s = s.replace(l[0], ""); }
  const d = s.replace(/[:,]\s*/g, ".").replace(/\s+/g, ""); return /^\d+(?:\.\d+){0,2}(?:-\d+)?$/.test(d) ? { book: n[1], unit: pre + d } : null;
}
/** Место в списке мест книги: сам стих, группа стихов, в которую он входит, или глава. */
function seat(units: string[], unit: string): string | null {
  if (units.includes(unit)) return unit; const i = unit.lastIndexOf("."), head = unit.slice(0, i + 1), n = +unit.slice(i + 1).split("-")[0];
  return units.find((u) => { if (!u.startsWith(head)) return false; const m = /^(\d+)-(\d+)$/.exec(u.slice(head.length)); return !!m && +m[1] <= n && n <= +m[2]; }) ?? (units.includes("@" + unit) ? "@" + unit : units.some((u) => u.startsWith(unit + ".")) ? units.find((u) => u.startsWith(unit + "."))! : null);
}

export async function findBooks(get: Get, q: string, ui: L, work = "", skip = 0) {
  q = q.slice(0, 120).trim(); const l: L = /[а-яё]/i.test(q) ? "ru" : /[a-z]/i.test(q) ? "en" : ui, all = books(l), name = new Map(all.map((b) => [b.id, b.title])), empty = { q, total: 0, books: [] as [string, string, number][], hits: [] as Spot[] }, ref = reference(q);
  if (ref) { const b = all.find((v) => v.id === ref.book) ?? books(l === "ru" ? "en" : "ru").find((v) => v.id === ref.book), x = b && (await read<{ units: string[] }>(get, b.dir + "x.json")), u = x && seat(x.units, ref.unit), s = b && u ? await spot(get, b, u, []) : null; if (s) { const { w: _w, ...h } = s; return { q, total: 1, books: [], hits: [{ ...h, exact: 1 as const }] }; } }
  const ws = words(q); if (!ws.length || (ws.length === 1 && ws[0].w.length < 3)) return empty;
  const got = (await Promise.all(all.filter((b) => !work || b.id === work).map(async (b) => { const r = await inBook(get, b, ws).catch(() => null); return r?.hits.length ? { b, ...r } : null; }))).filter((v) => !!v);
  const total = got.reduce((n, g) => n + g.hits.length, 0); if (!total) return empty;
  /* по одному месту из каждой книги по кругу: одна большая книга не закрывает остальные */
  const line: [Book, string, number][] = []; for (let i = 0; line.length < skip + 24 && i < 4000; i++) { let any = false; for (const g of got) if (i < g.hits.length) { any = true; line.push([g.b, g.units[g.hits[i][0]], i]); } if (!any) break; }
  const found = (await Promise.all(line.slice(skip, skip + 24).map(([b, u]) => spot(get, b, u, ws).catch(() => null)))).filter((v) => !!v), order = new Map(found.map((s, i) => [s, i])); found.sort((a, b) => b.w - a.w || order.get(a)! - order.get(b)!);
  return { q, total, books: got.map((g) => [g.b.id, name.get(g.b.id)!, g.hits.length] as [string, string, number]).sort((a, b) => b[2] - a[2]), hits: found.map(({ w: _w, ...h }) => h as Spot) };
}

/**
 * Поиск по текстам книг. Указатель слов лежит рядом с книгой (tools/library/compile.py): x.json — с какого слова начинается каждая часть
 * и какие места в книге есть, x/<часть>.json — слово и номера мест. Читатель качает только те части, где стоит его слово.
 */
import { store } from "./shell";

export interface Hit { work: string; unit: string; exact: boolean }
export interface Found { path: string[]; label: string; title: string; text: string; block: number | null }

/** Слово без знаков и диакритики, как в указателе: «Кṛṣṇа» и «krsna» — одно; «й» остаётся «й». */
export const plain = (s: string): string => s.normalize("NFC").toLowerCase().replace(/ё/g, "е").replace(/й/g, "\u0001").normalize("NFD").replace(/\p{M}/gu, "").replace(/\u0001/g, "й");
export const words = (q: string): string[] => [...new Set(plain(q).match(/[\p{L}\p{N}]+/gu) ?? [])].filter((w) => w.length > 1).slice(0, 6);

const cache = new Map<string, Promise<unknown>>();
const json = <T,>(url: string): Promise<T> => {
  let p = cache.get(url) as Promise<T> | undefined;
  if (!p) { p = fetch(url).then((r) => { if (!r.ok) throw new Error(String(r.status)); return r.json() as Promise<T>; }); cache.set(url, p); p.catch(() => cache.delete(url)); }
  return p;
};

/** Места книги, где есть все слова запроса; слово от трёх букв ищется и как начало слова: у русского языка окончания. */
export async function find(work: string, q: string[]): Promise<Hit[]> {
  const at = store(work); if (!at || !q.length) return [];
  const { starts, units } = await json<{ starts: string[]; units: string[] }>(at + "x.json");
  const sets = await Promise.all(q.map(async (w) => {
    let lo = 0, hi = starts.length - 1;
    while (lo < hi) { const m = (lo + hi + 1) >> 1; if (starts[m] <= w) lo = m; else hi = m - 1; }
    const parts = [lo], loose = w.length > 2;
    if (loose) for (let i = lo + 1; i < starts.length && starts[i].startsWith(w) && parts.length < 4; i++) parts.push(i);
    const got = new Map<number, boolean>();
    for (const shard of await Promise.all(parts.map((i) => json<Record<string, number[]>>(`${at}x/${i}.json`)))) for (const v in shard) {
      if (v !== w && !(loose && v.startsWith(w))) continue;
      let u = 0; for (const d of shard[v]) { u += d; got.set(u, got.get(u) || v === w); }
    }
    return got;
  }));
  const [a, ...rest] = sets.sort((x, y) => x.size - y.size);
  const out: Hit[] = [];
  for (const [u, e] of [...a].sort((x, y) => x[0] - y[0])) if (rest.every((s) => s.has(u))) out.push({ work, unit: units[u], exact: e && rest.every((s) => s.get(u)) });
  return out.sort((x, y) => Number(y.exact) - Number(x.exact));
}

const strip = (h: string) => h.replace(/<br\s*\/?>/g, " ").replace(/<[^>]+>/g, "").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&").replace(/&nbsp;/g, " ").replace(/\s+/g, " ").trim();
/** Слова запроса в строке: куски с пометкой «совпало». Сравнение идёт по словам, поэтому диакритика не мешает. */
export function marks(text: string, q: string[]): { t: string; on: boolean }[] {
  return (text.match(/[\p{L}\p{N}\p{M}]+|[^\p{L}\p{N}\p{M}]+/gu) ?? []).map((t) => { const p = plain(t); return { t, on: q.some((w) => p === w || (w.length > 2 && p.startsWith(w))) }; });
}
function cut(text: string, q: string[]): string | null {
  const m = marks(text, q), i = m.findIndex((x) => x.on); if (i < 0) return null;
  let a = i, n = 0; while (a > 0 && n < 70) n += m[--a].t.length;
  let b = i; n = 0; while (b < m.length - 1 && n < 170) n += m[++b].t.length;
  return (a ? "… " : "") + m.slice(a, b + 1).map((x) => x.t).join("").trim() + (b < m.length - 1 ? " …" : "");
}

/** Отрывок вокруг найденного и адрес места внутри книги. */
export async function open(h: Hit, q: string[]): Promise<Found> {
  const at = store(h.work)!, f = (s: string) => encodeURIComponent(s);
  if (h.unit[0] === "@") {
    const id = h.unit.slice(1), d = await json<{ title: string; kick?: string; blocks?: [string, string][]; intro?: [string, string][] }>(`${at}l/${f(id)}.json`);
    const bl = d.blocks ?? d.intro ?? []; let text = "", block: number | null = null;
    for (let i = 0; i < bl.length; i++) { const c = cut(strip(bl[i][1]), q); if (c) { text = c; block = i; break; } }
    return { path: id.split("."), label: d.title, title: d.kick ?? "", text, block };
  }
  const v = await json<{ ref: string; label: string; division: string; translit?: string | null; words?: string | null; translation?: string | null; blocks?: [string, string][]; extra?: [string, string][] }>(`${at}v/${f(h.unit)}.json`);
  let text = "";
  for (const s of [v.translation, ...(v.blocks ?? []).map((b) => b[1]), v.words, v.translit, ...(v.extra ?? []).map((b) => b[1])]) { const c = s && cut(strip(s), q); if (c) { text = c; break; } }
  return { path: [...v.division.split(".").slice(1), v.ref.split(".").pop()!], label: v.label, title: "", text: text || strip(v.translation ?? ""), block: null };
}

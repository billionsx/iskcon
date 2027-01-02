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

export interface SearchBatch { hits: Hit[]; complete: boolean }
export interface SearchCursor { snapshot: () => SearchBatch; next: () => Promise<SearchBatch> }
type Shard = Record<string, number[]>;
// Очередь общая для всех книг и поколений запроса; отменённая очередь не запускается.
const limit = 4;
let active = 0;
type Job = { signal: AbortSignal; run: () => Promise<void>; cancel: () => void };
const queue: Job[] = [];
function pump() {
  while (active < limit && queue.length) {
    const job = queue.shift()!;
    if (job.signal.aborted) { job.cancel(); continue; }
    active++;
    void job.run().finally(() => { active--; pump(); });
  }
}
const indexCache = new Map<string, unknown>();
function indexJson<T>(url: string, signal: AbortSignal): Promise<T> {
  signal.throwIfAborted();
  if (indexCache.has(url)) return Promise.resolve(indexCache.get(url) as T);
  return new Promise<T>((resolve, reject) => {
    const cancel = () => { const i = queue.indexOf(job); if (i >= 0) { queue.splice(i, 1); reject(signal.reason); } };
    const job = { signal, cancel: () => { signal.removeEventListener("abort", cancel); reject(signal.reason); },
      run: async () => {
        signal.removeEventListener("abort", cancel);
        try {
          signal.throwIfAborted();
          const cached = indexCache.get(url);
          if (cached !== undefined) { resolve(cached as T); return; }
          const res = await fetch(url, { signal });
          if (!res.ok) throw new Error(String(res.status));
          const data = await res.json() as T;
          signal.throwIfAborted();
          indexCache.set(url, data);
          if (indexCache.size > 64) indexCache.delete(indexCache.keys().next().value!);
          resolve(data);
        } catch (e) { reject(e); }
      }
    };
    signal.addEventListener("abort", cancel, { once: true });
    queue.push(job); pump();
  });
}

export async function beginSearch(work: string, query: string[], signal: AbortSignal): Promise<SearchCursor> {
  const at = store(work);
  if (!at || !query.length) {
    const empty = () => ({ hits: [], complete: true });
    return { snapshot: empty, next: async () => empty() };
  }
  const { starts, units } = await indexJson<{ starts: string[]; units: string[] }>(at + "x.json", signal);
  let turn = 0, busy = false;
  const state = [...new Set(query)].map(w => {
    let lo = 0, hi = starts.length - 1;
    while (lo < hi) { const m = (lo + hi + 1) >> 1; if (starts[m] <= w) lo = m; else hi = m - 1; }
    let end = starts.length ? lo + 1 : 0;
    if (w.length > 2) while (end < starts.length && starts[end].startsWith(w)) end++;
    return { w, next: lo, end, got: new Map<number, boolean>() };
  });
  function snapshot(): SearchBatch {
    const [a, ...rest] = [...state].sort((x, y) => x.got.size - y.got.size);
    const hits = [...a.got].filter(([u]) => rest.every(s => s.got.has(u)))
      .map(([u, e]) => ({ work, unit: units[u], u, exact: e && rest.every(s => s.got.get(u) === true) }))
      .sort((x, y) => Number(y.exact) - Number(x.exact) || x.u - y.u)
      .map(({ work, unit, exact }) => ({ work, unit, exact }));
    return { hits, complete: state.every(s => s.next >= s.end) };
  }
  async function next(): Promise<SearchBatch> {
    signal.throwIfAborted();
    if (busy) throw new Error("Already loading");
    busy = true;
    try {
      const tentative = state.map(s => s.next), selections: { term: number; part: number }[] = [];
      let pick = turn;
      for (let k = 0; k < limit; k++) {
        if (!state.some((s, i) => tentative[i] < s.end)) break;
        while (tentative[pick] >= state[pick].end) pick = (pick + 1) % state.length;
        selections.push({ term: pick, part: tentative[pick]++ }); pick = (pick + 1) % state.length;
      }
      const unique = [...new Set(selections.map(x => x.part))];
      const done = await Promise.allSettled(unique.map(async i => [i, await indexJson<Shard>(`${at}x/${i}.json`, signal)] as const));
      signal.throwIfAborted();
      const bad = done.find(x => x.status === "rejected");
      if (bad?.status === "rejected") throw bad.reason;
      const shards = new Map(done.flatMap(x => x.status === "fulfilled" ? [x.value] : []));
      const changes = state.map(() => new Map<number, boolean>());
      for (const { term, part } of selections) {
        const w = state[term].w, got = changes[term];
        for (const [v, deltas] of Object.entries(shards.get(part)!)) {
          if (v !== w && !(w.length > 2 && v.startsWith(w))) continue;
          let u = 0;
          for (const d of deltas) {
            u += d;
            if (!Number.isSafeInteger(u) || u < 0 || u >= units.length) throw new Error("Bad posting");
            got.set(u, got.get(u) === true || v === w);
          }
        }
      }
      signal.throwIfAborted();
      // Порция применяется целиком; при сбое повторяем именно её.
      for (let i = 0; i < state.length; i++) {
        const s = state[i];
        for (const [u, e] of changes[i]) s.got.set(u, s.got.get(u) === true || e);
        s.next = tentative[i];
      }
      turn = pick; return snapshot();
    } finally { busy = false; }
  }
  return { snapshot, next };
}
export async function find(work: string, q: string[]): Promise<Hit[]> {
  const cursor = await beginSearch(work, q, new AbortController().signal);
  let batch = cursor.snapshot();
  while (!batch.complete) batch = await cursor.next();
  return batch.hits;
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
export async function open(h: Hit, q: string[], signal?: AbortSignal): Promise<Found> {
  const at = store(h.work)!, f = (s: string) => encodeURIComponent(s);
  const load = <T,>(url: string): Promise<T> => signal ? indexJson<T>(url, signal) : json<T>(url);
  if (h.unit[0] === "@") {
    const id = h.unit.slice(1), d = await load<{ title: string; kick?: string; blocks?: [string, string][]; intro?: [string, string][] }>(`${at}l/${f(id)}.json`);
    const bl = d.blocks ?? d.intro ?? []; let text = "", block: number | null = null;
    for (let i = 0; i < bl.length; i++) { const c = cut(strip(bl[i][1]), q); if (c) { text = c; block = i; break; } }
    return { path: id.split("."), label: d.title, title: d.kick ?? "", text, block };
  }
  const v = await load<{ ref: string; label: string; division: string; translit?: string | null; words?: string | null; translation?: string | null; blocks?: [string, string][]; extra?: [string, string][] }>(`${at}v/${f(h.unit)}.json`);
  let text = "";
  for (const s of [v.translation, ...(v.blocks ?? []).map((b) => b[1]), v.words, v.translit, ...(v.extra ?? []).map((b) => b[1])]) { const c = s && cut(strip(s), q); if (c) { text = c; break; } }
  return { path: [...v.division.split(".").slice(1), v.ref.split(".").pop()!], label: v.label, title: "", text: text || strip(v.translation ?? ""), block: null };
}

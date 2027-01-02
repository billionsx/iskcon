/** Versioned positional sidecar; legacy word index is not consulted for an exact phrase. */
type Row = [number, number, number];
type Part = [string, string, number, number];
interface Manifest { version: 1; units: string[]; segments: number[][]; positions: number; parts: Part[] }
interface Batch { units: string[]; complete: boolean }
export interface PhraseCursor { next: () => Promise<Batch>; snapshot: () => Batch }
const int = (x: unknown, min = 0): x is number => typeof x === "number" && Number.isSafeInteger(x) && x >= min;

function manifest(raw: unknown): Manifest {
  if (!raw || typeof raw !== "object") throw new Error("Bad phrase manifest");
  const m = raw as Manifest;
  if (m.version !== 1 || !Array.isArray(m.units) || !Array.isArray(m.segments) || m.units.length !== m.segments.length ||
      !Array.isArray(m.parts) || new Set(m.units).size !== m.units.length || m.units.some(x => typeof x !== "string" || !x)) throw new Error("Bad phrase manifest");
  let total = 0;
  for (const ss of m.segments) {
    if (!Array.isArray(ss) || ss.some(n => !int(n, 1))) throw new Error("Bad segments");
    for (const n of ss) { total += n; if (!int(total)) throw new Error("Bad size"); }
  }
  if (total !== m.positions) throw new Error("Bad positions");
  let last = "";
  for (let i = 0; i < m.parts.length; i++) {
    const p = m.parts[i];
    if (!Array.isArray(p) || p.length !== 4 || typeof p[0] !== "string" || !p[0] || typeof p[1] !== "string" || p[0] > p[1] ||
        (i > 0 && last > p[0]) || !int(p[2]) || !int(p[3]) || p[2] > p[3] || p[3] >= m.units.length) throw new Error("Bad parts");
    last = p[1];
  }
  if ((total > 0) !== (m.parts.length > 0)) throw new Error("Missing parts");
  return m;
}

function rowsOf(raw: unknown, word: string, m: Manifest, part: Part): Row[] {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) throw new Error("Bad shard");
  const shard = raw as Record<string, unknown>;
  const keys = Object.keys(shard).sort();
  if (!keys.length || keys[0] !== part[0] || keys[keys.length - 1] !== part[1]) throw new Error("Bad shard range");
  let lo = Infinity, hi = -1;
  const chosen: Row[] = [];
  for (const w of keys) {
    const a = shard[w];
    if (!Array.isArray(a) || !a.length || a.length % 3) throw new Error("Bad postings");
    let prev: Row | null = null;
    for (let j = 0; j < a.length; j += 3) {
      const [u, s, p] = [a[j], a[j+1], a[j+2]];
      if (!int(u) || !int(s) || !int(p) || u < part[2] || u > part[3] || p >= (m.segments[u]?.[s] ?? 0)) throw new Error("Bad coordinate");
      if (prev && (u < prev[0] || (u === prev[0] && (s < prev[1] || (s === prev[1] && p <= prev[2]))))) throw new Error("Unsorted/duplicate");
      const r: Row = [u, s, p];
      if (w === word) chosen.push(r);
      prev = r; lo = Math.min(lo, u); hi = Math.max(hi, u);
    }
  }
  if (lo !== part[2] || hi !== part[3]) throw new Error("Bad shard unit bounds");
  return chosen;
}

const key = (u: number, s: number, p: number) => `${u}:${s}:${p}`;
const overlaps = (part: Part, units: number[]) => {
  let lo = 0, hi = units.length;
  while (lo < hi) { const mid = (lo + hi) >> 1; if (units[mid] < part[2]) lo = mid + 1; else hi = mid; }
  return lo < units.length && units[lo] <= part[3];
};

/** First match the term with fewest parts; subsequent reads are restricted to possible units.
 * A failed batch is not committed. No unit is returned until every necessary term is checked. */
export function phraseCursor(raw: unknown, query: string[], readShard: (i: number, signal: AbortSignal) => Promise<unknown>, signal: AbortSignal, discard: (i: number) => void = () => {}): PhraseCursor {
  const m = manifest(raw), offsets = new Map<string, number[]>();
  query.forEach((w,i) => { const list = offsets.get(w); if (list) list.push(i); else offsets.set(w,[i]); });
  const needed = [...offsets.keys()];
  const parts = (w: string) => m.parts.flatMap(([a,b], i) => a <= w && w <= b ? [i] : []);
  const indexes = new Map(needed.map(w => [w, parts(w)]));
  const order = needed.sort((a,b) => indexes.get(a)!.length - indexes.get(b)!.length);
  const anchor = order[0], first = offsets.get(anchor)?.[0] ?? 0;
  let stage = 0, todo = indexes.get(anchor) ?? [], candidates: Row[] | null = null, got = new Map<string, Row>();
  let loaded = new Set<number>(), complete = !query.length || !todo.length, busy = false;
  const snapshot = (): Batch => ({ units: complete && candidates ? [...new Set(candidates.map(r => r[0]))].sort((a,b) => a-b).map(u => m.units[u]) : [], complete });
  function advance() {
    const w = order[stage], checks = offsets.get(w)!;
    if (stage === 0) candidates = [...got.values()].filter(([u,s,p]) => p >= first && p-first+query.length <= m.segments[u][s] && checks.every(k => got.has(key(u,s,p-first+k)))).map(([u,s,p]) => [u,s,p-first]);
    else candidates = candidates!.filter(([u,s,p]) => checks.every(k => got.has(key(u,s,p+k))));
    stage++; got = new Map(); loaded = new Set();
    if (!candidates.length || stage >= order.length) { complete = true; return; }
    const units = [...new Set(candidates.map(r => r[0]))].sort((a,b) => a-b);
    todo = indexes.get(order[stage])!.filter(i => overlaps(m.parts[i], units));
    if (!todo.length) { candidates = []; complete = true; }
  }
  async function next(): Promise<Batch> {
    signal.throwIfAborted();
    if (complete) return snapshot();
    if (busy) throw new Error("Already loading");
    busy = true;
    try {
      const batch = todo.filter(i => !loaded.has(i)).slice(0, 4), w = order[stage];
      const done = await Promise.allSettled(batch.map(async i => {
        const data = await readShard(i, signal);
        try { return [i, rowsOf(data,w,m,m.parts[i])] as const; }
        catch (e) { discard(i); throw e; }
      }));
      signal.throwIfAborted();
      const error = done.find(x => x.status === "rejected");
      if (error?.status === "rejected") throw error.reason;
      const additions = new Map<string, Row>();
      const live = candidates && new Set(candidates.map(r => r[0]));
      for (const result of done) if (result.status === "fulfilled") {
        for (const row of result.value[1]) {
          if (live && !live.has(row[0])) continue;
          const k = key(...row);
          if (got.has(k) || additions.has(k)) { for (const i of batch) discard(i); throw new Error("Duplicate position"); }
          additions.set(k, row);
        }
      }
      for (const [k, r] of additions) got.set(k,r);
      for (const i of batch) loaded.add(i);
      if (loaded.size === todo.length) advance();
      return snapshot();
    } finally { busy = false; }
  }
  return { next, snapshot };
}

export type PhraseQuery = { kind: "words" | "waiting" } | { kind: "phrase"; terms: string[] };
/** One complete quoted phrase; do not accidentally run word search while composing a quotation. */
export function parsePhrase(raw: string, normalize: (s: string) => string): PhraseQuery {
  const q = raw.trim(), pairs: Record<string, string> = { '"':'"', '«':'»', '“':'”', '„':'“' };
  const quote = /["«»“”„]/u;
  if (!quote.test(q)) return { kind: "words" };
  const close = pairs[q[0]];
  if (!close || q.length < 2 || !q.endsWith(close) || quote.test(q.slice(1,-1))) return { kind: "waiting" };
  const terms = normalize(q.slice(1,-1)).match(/[\p{L}\p{N}]+/gu) ?? [];
  return terms.length ? { kind: "phrase", terms } : { kind: "waiting" };
}
export function phraseMarks(text: string, q: string[], normalize: (s: string) => string) {
  const chunks = (text.match(/[\p{L}\p{N}\p{M}]+|[^\p{L}\p{N}\p{M}]+/gu) ?? []).map(t => ({ t, on: false }));
  const seen: [number,string][] = [];
  for (let i = 0; i < chunks.length; i++) { const v = normalize(chunks[i].t); if (/^[\p{L}\p{N}]+$/u.test(v)) seen.push([i,v]); }
  const ranges: [number,number][] = [];
  for (let i = 0; i + q.length <= seen.length && q.length; i++) if (q.every((w,j) => seen[i+j][1] === w)) {
    const a = seen[i][0], b = seen[i+q.length-1][0]; ranges.push([a,b]);
    for (let k=a; k<=b; k++) chunks[k].on=true;
  }
  return { chunks, ranges };
}
export function phraseCut(text: string, q: string[], normalize: (s: string) => string): string | null {
  const {chunks,ranges} = phraseMarks(text,q,normalize);
  if (!ranges.length) return null;
  let [a,b] = ranges[0], n=0;
  while (a>0 && n<70) n+=chunks[--a].t.length;
  n=0; while (b<chunks.length-1 && n<170) n+=chunks[++b].t.length;
  return (a?"… ":"")+chunks.slice(a,b+1).map(x=>x.t).join("").trim()+(b<chunks.length-1?" …":"");
}

/**
 * Указатель поиска и связей из сводки (sources.ts): готовые файлы, которые выходят вместе с сайтом. Закон: docs/dhama/svyazi.md.
 *
 *   find/core.bin       вид, вес, дата каждой сущности и все связи числами: читается один раз и живёт в памяти воркера
 *   find/t/<начало>.json слова на эти две буквы: слово → номера сущностей, где оно в имени, рядом с именем и в тексте
 *   find/n/<кусок>.json  имя, строка, адрес, снимок;  find/x/<кусок>.json тексты;  find/k/<кусок>.json ключ → номер;  find/y/<кусок>.json слова с одной ошибкой
 *
 * Номера живут внутри одной сборки: наружу и в адреса выходят только ключи «вид:номер». Откат сайта откатывает и указатель.
 * Посмотреть без сайта: bun apps/web/src/dhama/graph/pack.ts /tmp/f, потом bun apps/web/src/dhama/graph/try.ts /tmp/f "?l=ru&q=…".
 */
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { KINDS, RELS, type Kind, type Rel } from "./model";
import { collect, siteMedia, siteTexts, type Graph } from "./sources";
import { core, index, near } from "./words";
import { bucket, CHUNK, TEXTS, SHARDS, VAGUE, type Head } from "./shape";

const cut = (s: string, n: number) => (s.length <= n ? s : s.slice(0, s.lastIndexOf(" ", n)) + "…");
/** Соседи, чьи имена помогают найти: событие находится по месту, песня по автору. */
const CONTEXT = new Set<Rel>(["at", "within", "who", "made-by", "author-of", "disciple-of", "about", "is-in-krishna-lila", "initiated-at", "founded-by"]);

export function stats(g: Graph) {
  const tally = (xs: string[]) => Object.fromEntries([...xs.reduce((m, k) => m.set(k, (m.get(k) ?? 0) + 1), new Map<string, number>())].sort((a, b) => b[1] - a[1]));
  const deg = new Set([...g.edges.values()].flatMap((e) => [e.from, e.to]));
  return { nodes: g.nodes.size, edges: g.edges.size, kinds: tally([...g.nodes.values()].map((x) => x.kind)), rels: tally([...g.edges.values()].map((e) => e.rel)), alone: [...g.nodes.keys()].filter((k) => !deg.has(k)).length, merged: g.merged.length, ...g.counts };
}

export function pack(g: Graph, out: string): string[] {
  const dir = join(out, "find"); rmSync(dir, { recursive: true, force: true }); for (const d of ["", "t", "n", "x", "k", "y"]) mkdirSync(join(dir, d), { recursive: true });
  const kinds = Object.keys(KINDS) as Kind[], rels = Object.keys(RELS) as Rel[], deg = new Map<string, number>(), edges = [...g.edges.values()], put = (f: string, v: unknown) => writeFileSync(join(dir, f), typeof v === "string" ? v : JSON.stringify(v));
  for (const e of edges) { deg.set(e.from, (deg.get(e.from) ?? 0) + 1); deg.set(e.to, (deg.get(e.to) ?? 0) + 1); }
  const weight = (k: string) => Math.min(255, Math.round(g.nodes.get(k)!.rank + Math.min(15, Math.log2(1 + (deg.get(k) ?? 0)) * 1.5)));
  const list = [...g.nodes.values()].sort((a, b) => kinds.indexOf(a.kind) - kinds.indexOf(b.kind) || weight(b.key) - weight(a.key) || (a.date ?? "9").localeCompare(b.date ?? "9") || a.key.localeCompare(b.key)), id = new Map(list.map((x, i) => [x.key, i])), n = list.length;

  const around = new Map<string, Set<string>>(), up = new Map<string, string>(); const add = (a: string, b: string) => (around.get(a) ?? around.set(a, new Set()).get(a)!).add(b);
  for (const e of edges) { if (e.rel === "within" && !up.has(e.from)) up.set(e.from, e.to); if (!CONTEXT.has(e.rel)) continue; add(e.from, e.to); if (e.rel === "author-of" && (deg.get(e.to) ?? 0) < 400) add(e.to, e.from); }

  const kind = new Uint8Array(n), rank = new Uint8Array(n), date = new Uint32Array(n), len = new Uint16Array(n), shards = new Map<string, Map<string, [number[], number[], number[]]>>(), vocab = new Set<string>();
  const say = (word: string, field: 0 | 1 | 2, i: number) => { const s = word.slice(0, 2), m = shards.get(s) ?? shards.set(s, new Map()).get(s)!, p = m.get(word) ?? m.set(word, [[], [], []]).get(word)!; p[field].push(i); };
  const rows: unknown[][] = [], texts: [string, string][] = [];
  list.forEach((x, i) => {
    kind[i] = kinds.indexOf(x.kind); rank[i] = weight(x.key); const [y, m = "0", d = "0"] = (x.date ?? "0").split("-"); date[i] = +y * 10000 + +m * 100 + +d + (+d && (x.to || x.near || x.sure === "disputed") ? VAGUE : 0);
    const ctx = [...(around.get(x.key) ?? [])].slice(0, 24).flatMap((k) => { const v = g.nodes.get(k)!, u = v.kind === "place" ? g.nodes.get(up.get(k) ?? "") : undefined; return [v.ru, v.en, ...(v.kind === "place" ? v.names ?? [] : []), u?.ru, u?.en]; });
    const f = [index(x.ru, x.en, ...(x.names ?? [])), index(x.lineRu, x.lineEn, x.date?.slice(0, 4), KINDS[x.kind].word, ...ctx), index(x.textRu, x.textEn, x.extra)]; let total = 0;
    f.forEach((s, k) => { const w = s ? s.split(" ") : []; total += w.length; for (const v of w) say(v, k as 0 | 1 | 2, i); }); len[i] = Math.min(65535, total);
    if (x.kind !== "photo" && x.kind !== "event") for (const w of f[0].split(" ")) if (/^[a-z]{4,}$/.test(w)) vocab.add(w);
    const url = (u?: string) => (u && /^(\/|https:\/\/)/.test(u) ? u : 0), same = x.en === x.ru;
    rows.push([x.key, x.type ?? 0, x.ru, same ? 0 : x.en, x.lineRu || 0, x.lineEn || 0, url(x.href), x.img?.startsWith("/") ? x.img : 0, x.date ?? 0, x.to ?? 0, x.lat ?? 0, x.lng ?? 0, (x.dhama ? 1 : 0) | (x.ruOnly ? 2 : 0) | (x.textRu || x.textEn ? 4 : 0) | (x.near ? 8 : 0), x.sure && x.sure !== "primary" && x.sure !== "witness" ? x.sure : 0, x.kind !== "photo" && x.kind !== "event" && x.names?.length ? [...new Set(x.names.filter(Boolean).map(core))].join("|") : 0, ...(x.file ? [x.file] : [])]);
    texts.push([cut(x.textRu ?? "", 8000), cut(x.textEn ?? "", 8000)]);
  });
  for (let i = 0; i < n; i += CHUNK) put(`n/${i / CHUNK}.json`, rows.slice(i, i + CHUNK)); for (let i = 0; i < n; i += TEXTS) put(`x/${i / TEXTS}.json`, texts.slice(i, i + TEXTS).map(([a, b]) => (a || b ? [a, b] : 0)));
  /* номера по возрастанию, хранится разница с прежним: «5, 9, 10» → 5, 4, 1 */
  const delta = (a: number[]) => { let p = 0; return a.map((v) => { const d = v - p; p = v; return d; }); };
  for (const [s, m] of shards) put(`t/${s}.json`, Object.fromEntries([...m].map(([w, p]) => [w, p.map(delta)])));
  const spread = (name: string, pairs: Iterable<[string, unknown]>, many = false) => { const b: Record<string, any>[] = Array.from({ length: SHARDS }, () => ({})); for (const [k, v] of pairs) { const o = b[bucket(k)]; if (many) (o[k] ??= []).push(v); else o[k] = v; } b.forEach((o, i) => put(`${name}/${i}.json`, o)); };
  spread("k", [...[...id].map(([k, v]) => [k, v] as [string, number]), ...[...g.alias].map(([k, v]) => [k, id.get(v)!] as [string, number])]); spread("y", [...vocab].flatMap((w) => near(w).map((d) => [d, w] as [string, string])), true);

  const sorted = edges.map((e) => [id.get(e.from)!, rels.indexOf(e.rel), id.get(e.to)!, e.note ?? "", e.sure === "disputed" ? 1 : 0] as const).sort((a, b) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2]), from = new Uint32Array(sorted.length), to = new Uint32Array(sorted.length), rel = new Uint8Array(sorted.length), notes: Record<number, string> = {};
  sorted.forEach((e, i) => { from[i] = e[0]; rel[i] = e[1]; to[i] = e[2]; if (e[3]) notes[i] = e[3]; });
  const head: Head = { n, e: sorted.length, avg: len.reduce((a, b) => a + b, 0) / n, kinds, rels, notes, ru: delta(list.flatMap((x, i) => (/[А-Яа-яЁё]/.test(x.en) ? [i] : []))) }, h = Buffer.from(JSON.stringify(head)), pad = Buffer.alloc((4 - ((h.length + 4) % 4)) % 4, 32), size = Buffer.alloc(4); size.writeUInt32LE(h.length + pad.length);
  writeFileSync(join(dir, "core.bin"), Buffer.concat([size, h, pad, ...[date, from, to, len, kind, rank, rel].map((a) => Buffer.from(a.buffer, a.byteOffset, a.byteLength))]));
  return [`find: ${n} сущностей, ${sorted.length} связей, ${vocab.size} имён`];
}

if ((import.meta as unknown as { main?: boolean }).main) {
  const g = collect(join(import.meta.dirname, "../../..")), out = process.argv[2], seo = process.argv.find((x) => x.startsWith("--seo=")); if (seo) console.log("тексты презентации:", siteTexts(g, seo.slice(6))); console.log("кадры презентации:", siteMedia(g, join(import.meta.dirname, "../../.."))); console.log(JSON.stringify(stats(g), null, 1)); console.log("не разобрано:", g.lost.length); if (process.argv.includes("--lost")) for (const [k, v] of g.lost) console.log(v, k);
  if (process.argv.includes("--merged")) console.log(g.merged.join("\n")); if (out && !out.startsWith("--")) console.log(pack(g, out).join("\n"));
}

/**
 * Лента: движение, снятое заранее с настоящим светом, раскрывается видеопроцессором кадр за кадром. Обычный ролик в Safari вести прокруткой
 * нельзя: он догоняет палец рывками, а в режиме экономии заряда стоит. Здесь страница сама берёт из файла нужный кадр (WebCodecs), поэтому
 * сцена идёт точно за рукой, вперёд и назад, и петли идут всегда. Звука в файлах нет. Нет WebCodecs, просят меньше движения или экономят
 * трафик — на месте ленты остаётся картина сцены.
 * Файлы: H.264 без кадров «вперёд», ключевой каждый шестой (tools/dhama/film/reels.sh).
 */
/** Две ленты в шейдере сцены: F — доля следующего кадра и видимость первой, то же у второй. */
export const REELS = `
uniform sampler2D tP, tQ, tU, tV; uniform vec4 F;
vec3 reel1(vec2 u) { return mix(texture(tP, u).rgb, texture(tQ, u).rgb, F.x); }
vec3 reel2(vec2 u) { return mix(texture(tU, u).rgb, texture(tV, u).rgb, F.z); }
`;

const calm = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;   // свой: этот файл ни от кого не зависит, его берут все сцены
const GOP = 6;
interface Film { data: Uint8Array; codec: string; desc: Uint8Array; at: number[]; size: number[] }
/** Разбор обычного mp4 с одной дорожкой: где лежит каждый кадр и как настроить видеопроцессор. */
function read(buf: ArrayBuffer): Film | null {
  const v = new DataView(buf), box: Record<string, [number, number]> = {}; const name = (p: number) => String.fromCharCode(v.getUint8(p), v.getUint8(p + 1), v.getUint8(p + 2), v.getUint8(p + 3));
  const walk = (a: number, z: number) => { while (a + 8 <= z) { const n = v.getUint32(a) || z - a, k = name(a + 4); box[k] ??= [a + 8, a + n]; if (/^(moov|trak|mdia|minf|stbl)$/.test(k)) walk(a + 8, a + n); if (k === "stsd") walk(a + 16, a + n); if (k === "avc1") walk(a + 86, a + n); if (n < 8) return; a += n; } }; walk(0, buf.byteLength);
  const { avcC, stsz, stco, stsc } = box; if (!avcC || !stsz || !stco || !stsc) return null; const desc = new Uint8Array(buf.slice(avcC[0], avcC[1])), hex = (x: number) => x.toString(16).padStart(2, "0"); const same = v.getUint32(stsz[0] + 4), n = v.getUint32(stsz[0] + 8), at: number[] = [], size: number[] = [];
  const runs = v.getUint32(stsc[0] + 4), chunks = v.getUint32(stco[0] + 4); let i = 0, r = 0;
  for (let c = 0; c < chunks && i < n; c++) { while (r + 1 < runs && v.getUint32(stsc[0] + 8 + (r + 1) * 12) <= c + 1) r++; let p = v.getUint32(stco[0] + 8 + c * 4); for (let k = v.getUint32(stsc[0] + 12 + r * 12); k > 0 && i < n; k--, i++) { const s = same || v.getUint32(stsz[0] + 12 + i * 4); at.push(p); size.push(s); p += s; } }
  return { data: new Uint8Array(buf), codec: `avc1.${hex(desc[1])}${hex(desc[2])}${hex(desc[3])}`, desc, at, size };
}

export interface Tape { load: () => Promise<void>; count: () => number; /** просит кадр i (и соседние по ходу) */ aim: (i: number, loop: boolean) => void; frame: (i: number) => VideoFrame | undefined; rest: () => void }
export const taped = () => typeof VideoDecoder === "function" && !calm() && !(navigator as { connection?: { saveData?: boolean } }).connection?.saveData;

const lap = <T,>(what: string, f: () => T): T => { const a = performance.now(), r = f(), d = performance.now() - a; if (d > 20) console.log("tape", what, Math.round(d), Math.round(Date.now())); return r; };
export { lap };
export function tape(src: string): Tape {
  let film: Film | null = null, asked: Promise<void> | null = null, dec: VideoDecoder | null = null, falls = 0, was = -1, way = 1, idle = 0; const got = new Map<number, VideoFrame>(), fed = new Set<number>();
  const shut = () => { got.forEach((f) => f.close()); got.clear(); fed.clear(); if (dec && dec.state !== "closed") lap("close", () => dec!.close()); dec = null; };
  const start = () => {
    if (!film || falls > 3) return null; const mine: VideoDecoder = new VideoDecoder({ output: (f) => { const i = Math.round(f.timestamp / 1000); if (dec !== mine || !fed.has(Math.floor(i / GOP))) { f.close(); return; } got.get(i)?.close(); got.set(i, f); }, error: (e) => { if (dec !== mine) return; falls++; if (falls > 3) console.warn("tape", src.slice(-40), e.message); shut(); } });
    try { mine.configure({ codec: film.codec, description: film.desc, optimizeForLatency: true, ...(falls ? { hardwareAcceleration: "prefer-software" as const } : {}) });   // видеопроцессор отказался: дальше раскрывает сам Safari
      } catch (e) { falls = 9; console.warn("tape", String(e)); return null; } return (dec = mine);
  };
  const feed = (k: number) => { if (!film || fed.has(k)) return; const d = dec ?? lap("start " + src.slice(-14), start); if (!d || d.decodeQueueSize > GOP * 2) return; fed.add(k); for (let i = k * GOP; i < Math.min(film.at.length, (k + 1) * GOP); i++) { const M = film; lap("decode " + src.slice(-14), () => d.decode(new EncodedVideoChunk({ type: i % GOP ? "delta" : "key", timestamp: i * 1000, data: M.data.subarray(M.at[i], M.at[i] + M.size[i]) }))); } };
  return {
    load: () => (asked ??= fetch(src).then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(String(r.status))))).then((b) => { film = lap("read", () => read(b)); if (!film) falls = 9; }).catch(() => { asked = null; })),
    count: () => (falls > 3 ? 0 : film?.at.length ?? 0),
    aim: (i, loop) => {
      if (!film) return; clearTimeout(idle); idle = window.setTimeout(shut, 1500); if (was >= 0 && i !== was) way = i > was || (loop && was - i > film.at.length / 2) ? 1 : -1; was = i;
      const all = Math.ceil(film.at.length / GOP), g = Math.floor(i / GOP), near = Math.floor(Math.min(film.at.length - 1, i + 1) / GOP), next = g + way, more = loop ? (next + all) % all : next; const want = [g, near, ...(more >= 0 && more < all ? [more] : [])];
      for (const k of [...fed]) if (!want.includes(k)) { fed.delete(k); for (let x = k * GOP; x < (k + 1) * GOP; x++) { got.get(x)?.close(); got.delete(x); } } for (const k of want) feed(k);
    },
    frame: (i) => got.get(i),
    rest: () => { clearTimeout(idle); shut(); film = null; asked = null; was = -1; },
  };
}
/** Проверка файла целиком: сколько кадров раскрылось видеопроцессором, а если он отказался, самим Safari. Её зовёт мерка (tools/dhama/gauge.mjs, tapes). */
export async function tapeTest(src: string) {
  const film = read(await (await fetch(src)).arrayBuffer()); if (!film) return { ok: false, why: "файл не разобран" };
  const run = async (soft: boolean) => {
    let n = 0, why = ""; const t0 = performance.now(), d = new VideoDecoder({ output: (f) => { n++; f.close(); }, error: (e) => { why = e.message; } }); d.configure({ codec: film.codec, description: film.desc, optimizeForLatency: true, ...(soft ? { hardwareAcceleration: "prefer-software" as const } : {}) });
    try { film.at.forEach((a, i) => d.decode(new EncodedVideoChunk({ type: i % GOP ? "delta" : "key", timestamp: i * 1000, data: film.data.subarray(a, a + film.size[i]) }))); await d.flush(); } catch (e) { why ||= String(e); } if (d.state !== "closed") d.close(); return { ok: !why && n === film.at.length, n, ms: Math.round(performance.now() - t0), why };
  };
  const hard = await run(false), soft = await run(true); return { ok: hard.ok || soft.ok, of: film.at.length, codec: film.codec, hard, soft };
}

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

export function tape(src: string): Tape {
  let film: Film | null = null, asked: Promise<void> | null = null, dec: VideoDecoder | null = null, falls = 0, was = -1, way = 1, idle = 0; const got = new Map<number, VideoFrame>(), fed = new Set<number>();
  const shut = () => { got.forEach((f) => f.close()); got.clear(); fed.clear(); if (dec && dec.state !== "closed") dec.close(); dec = null; };
  const start = () => {
    if (!film || falls > 3) return null; const mine: VideoDecoder = new VideoDecoder({ output: (f) => { const i = Math.round(f.timestamp / 1000); if (dec !== mine || !fed.has(Math.floor(i / GOP))) { f.close(); return; } got.get(i)?.close(); got.set(i, f); }, error: (e) => { if (dec !== mine) return; falls++; if (falls > 3) console.warn("tape", src.slice(-40), e.message); shut(); } });
    try { mine.configure({ codec: film.codec, description: film.desc, optimizeForLatency: true, ...(falls ? { hardwareAcceleration: "prefer-software" as const } : {}) });   // видеопроцессор отказался: дальше раскрывает сам Safari
      } catch (e) { falls = 9; console.warn("tape", String(e)); return null; } return (dec = mine);
  };
  const feed = (k: number) => { if (!film || fed.has(k)) return; const d = dec ?? start(); if (!d || d.decodeQueueSize > GOP * 2) return; fed.add(k); for (let i = k * GOP; i < Math.min(film.at.length, (k + 1) * GOP); i++) d.decode(new EncodedVideoChunk({ type: i % GOP ? "delta" : "key", timestamp: i * 1000, data: film.data.subarray(film.at[i], film.at[i] + film.size[i]) })); };
  return {
    load: () => (asked ??= fetch(src).then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(String(r.status))))).then((b) => { film = read(b); if (!film) falls = 9; }).catch(() => { asked = null; })),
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
/** Первый кадр любой ленты Safari кладёт в видеопамять десятую долю секунды: собирает перевод красок. Пусть сделает это на крошечном чёрном кадре, пока открыт первый экран. */
const SPECK = "AAAAIGZ0eXBpc29tAAACAGlzb21pc28yYXZjMW1wNDEAAAMSbW9vdgAAAGxtdmhkAAAAAAAAAAAAAAAAAAAD6AAAACIAAQAAAQAAAAAAAAAAAAAAAAEAAAAAAAAAAAAAAAAAAAABAAAAAAAAAAAAAAAAAABAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAgAAAjx0cmFrAAAAXHRraGQAAAADAAAAAAAAAAAAAAABAAAAAAAAACIAAAAAAAAAAAAAAAAAAAAAAAEAAAAAAAAAAAAAAAAAAAABAAAAAAAAAAAAAAAAAABAAAAAAEAAAABAAAAAAAAkZWR0cwAAABxlbHN0AAAAAAAAAAEAAAAiAAAAAAABAAAAAAG0bWRpYQAAACBtZGhkAAAAAAAAAAAAAAAAAAA8AAAAAgBVxAAAAAAALWhkbHIAAAAAAAAAAHZpZGUAAAAAAAAAAAAAAABWaWRlb0hhbmRsZXIAAAABX21pbmYAAAAUdm1oZAAAAAEAAAAAAAAAAAAAACRkaW5mAAAAHGRyZWYAAAAAAAAAAQAAAAx1cmwgAAAAAQAAAR9zdGJsAAAAu3N0c2QAAAAAAAAAAQAAAKthdmMxAAAAAAAAAAEAAAAAAAAAAAAAAAAAAAAAAEAAQABIAAAASAAAAAAAAAABFUxhdmM2MC4zMS4xMDIgbGlieDI2NAAAAAAAAAAAAAAAGP//AAAAMWF2Y0MBTUAK/+EAGWdNQAraEJsBagICAoAAAAMAgAAAHgeJE1ABAAVo7w8sgAAAABBwYXNwAAAAAQAAAAEAAAAUYnRydAAAAAAAAmnQAAJp0AAAABhzdHRzAAAAAAAAAAEAAAABAAACAAAAABxzdHNjAAAAAAAAAAEAAAABAAAAAQAAAAEAAAAUc3RzegAAAAAAAAKTAAAAAQAAABRzdGNvAAAAAAAAAAEAAANCAAAAYnVkdGEAAABabWV0YQAAAAAAAAAhaGRscgAAAAAAAAAAbWRpcmFwcGwAAAAAAAAAAAAAAAAtaWxzdAAAACWpdG9vAAAAHWRhdGEAAAABAAAAAExhdmY2MC4xNi4xMDEAAAAIZnJlZQAAApttZGF0AAACbQYF//9p3EXpvebZSLeWLNgg2SPu73gyNjQgLSBjb3JlIDE2NCByMzEwOCAzMWUxOWY5IC0gSC4yNjQvTVBFRy00IEFWQyBjb2RlYyAtIENvcHlsZWZ0IDIwMDMtMjAyMyAtIGh0dHA6Ly93d3cudmlkZW9sYW4ub3JnL3gyNjQuaHRtbCAtIG9wdGlvbnM6IGNhYmFjPTEgcmVmPTEgZGVibG9jaz0xOjA6MCBhbmFseXNlPTB4MToweDExMSBtZT1oZXggc3VibWU9NyBwc3k9MSBwc3lfcmQ9MS4wMDowLjAwIG1peGVkX3JlZj0wIG1lX3JhbmdlPTE2IGNocm9tYV9tZT0xIHRyZWxsaXM9MSA4eDhkY3Q9MCBjcW09MCBkZWFkem9uZT0yMSwxMSBmYXN0X3Bza2lwPTEgY2hyb21hX3FwX29mZnNldD0tMiB0aHJlYWRzPTIgbG9va2FoZWFkX3RocmVhZHM9MSBzbGljZWRfdGhyZWFkcz0wIG5yPTAgZGVjaW1hdGU9MSBpbnRlcmxhY2VkPTAgYmx1cmF5X2NvbXBhdD0wIGNvbnN0cmFpbmVkX2ludHJhPTAgYmZyYW1lcz0wIHdlaWdodHA9MiBrZXlpbnQ9NiBrZXlpbnRfbWluPTQgc2NlbmVjdXQ9NDAgaW50cmFfcmVmcmVzaD0wIHJjX2xvb2thaGVhZD02IHJjPWNyZiBtYnRyZWU9MSBjcmY9MjMuMCBxY29tcD0wLjYwIHFwbWluPTAgcXBtYXg9NjkgcXBzdGVwPTQgaXBfcmF0aW89MS40MCBhcT0xOjEuMDAAgAAAAB5liIQJ//71sXwKaunqigzoMi3KWzISY1Wvbito3G0=";
export async function speck(use: (f: VideoFrame) => void) {
  if (!taped()) return; const film = read(Uint8Array.from(atob(SPECK), (c) => c.charCodeAt(0)).buffer as ArrayBuffer); if (!film) return; try { const d = new VideoDecoder({ output: (f) => { use(f); f.close(); }, error: () => { /* лента просто не разогреется */ } }); d.configure({ codec: film.codec, description: film.desc, optimizeForLatency: true }); d.decode(new EncodedVideoChunk({ type: "key", timestamp: 0, data: film.data.subarray(film.at[0], film.at[0] + film.size[0]) })); await d.flush(); d.close(); } catch { /* то же */ }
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

/** Фильм сцены: кадры сняты заранее с настоящим светом и объёмом (tools/dhama/film), а листание ведёт их вперёд и назад.
 *  Сначала приходит каждый восьмой кадр, потом те, что между ними: движение есть сразу и становится всё плавнее. В памяти раскрыты
 *  только кадры рядом с нынешним. Файл не пришёл — на его месте ближайший готовый. */
import { calm, clamp, type Draw } from "./stage";

const BASE = "/media/film/";
type Reel = { path: string; n: number; blobs: (Blob | undefined)[]; open: Map<number, ImageBitmap>; busy: Set<number>; asked: boolean; stop?: AbortController; last?: ImageBitmap };

/** Порядок загрузки: последний и первый, каждый 16-й, 8-й, 4-й, 2-й, остальные. */
const order = (n: number) => { const out: number[] = [], got = new Set<number>(); const add = (i: number) => { if (i >= 0 && i < n && !got.has(i)) { got.add(i); out.push(i); } }; add(0); add(n - 1); for (let s = 16; s >= 1; s /= 2) for (let i = 0; i < n; i += s) add(i); return out; };
const wake = () => window.dispatchEvent(new Event("mds-flora"));

async function load(r: Reel) {
  if (r.asked) return; r.asked = true; const stop = (r.stop = new AbortController()); const still = calm(); const list = (still ? [r.n - 1] : order(r.n)).filter((i) => !r.blobs[i]); let k = 0;
  const hand = async () => { while (k < list.length && !stop.signal.aborted) { const i = list[k++]; try { const a = await fetch(`${r.path}${String(i).padStart(3, "0")}.webp`, { signal: stop.signal }); if (a.ok) { r.blobs[i] = await a.blob(); if (still) wake(); } } catch { /* кадр не пришёл: на его месте будет соседний */ } } };
  await Promise.all(Array.from({ length: still ? 1 : 6 }, hand)); if (stop.signal.aborted) r.asked = false;
}
const unfold = (r: Reel, i: number) => {
  const b = r.blobs[i]; if (!b || r.open.has(i) || r.busy.has(i) || r.busy.size > 3) return; r.busy.add(i);
  createImageBitmap(b).then((im) => { r.busy.delete(i); r.open.set(i, im); if (calm()) wake(); }, () => { r.busy.delete(i); r.blobs[i] = undefined; });
};
const nearest = (have: (i: number) => boolean, at: number, n: number) => { for (let d = 0; d < n; d++) { if (have(at - d)) return at - d; if (have(at + d)) return at + d; } return -1; };

/** name — папка кадров, n — их число; time — какой миг фильма показать при ходе сцены p (оба 0..1); wide — кадр во всю ширину холста. */
export function film(name: string, n: number, time: (p: number) => number = (p) => p): Draw {
  let r: Reel | null = null;
  const draw: Draw = (g, w, h, p) => {
    const key = `${BASE}${name}/${window.innerWidth >= 735 ? "d" : "m"}/`; if (!r || r.path !== key) { draw.drop?.(); r = { path: key, n, blobs: [], open: new Map(), busy: new Set(), asked: false }; } const q = r; void load(q);
    const x = clamp(time(p)) * (n - 1), a = Math.floor(x), f = x - a;
    for (const i of [a, a + 1, a - 1, a + 2, a - 2, a + 3]) { if (i < 0 || i >= n) continue; if (q.blobs[i]) unfold(q, i); }
    if (!q.open.has(a)) { const near = nearest((i) => !!q.blobs[i], a, n); if (near >= 0) unfold(q, near); }
    for (const [i, im] of q.open) if (q.open.size > 9 && Math.abs(i - a) > 4) { q.open.delete(i); im.close(); }
    const put = (im: ImageBitmap, alpha: number) => { const s = Math.max(w / im.width, h / im.height), iw = im.width * s, ih = im.height * s; g.globalAlpha = alpha; g.drawImage(im, (w - iw) / 2, (h - ih) / 2, iw, ih); };
    const one = q.open.get(a), two = q.open.get(a + 1); g.imageSmoothingQuality = "high"; if (!one && !q.open.size) return;
    if (one) { put(one, 1); if (two && f > 0.02) put(two, f); } else { const k = nearest((i) => q.open.has(i), a, n); if (k >= 0) put(q.open.get(k)!, 1); } g.globalAlpha = 1;
  };
  draw.drop = () => { if (!r) return; r.stop?.abort(); for (const im of r.open.values()) im.close(); r.open.clear(); r.asked = r.blobs.filter(Boolean).length >= n; };
  return draw;
}

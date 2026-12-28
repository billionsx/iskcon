/**
 * Живая флора сцен: листья, цветы, бутоны, плоды, лотосы и кроны.
 *
 * Слово владельца 28.12.2026: «Лиану, цветы, листья, побеги и тд нужно делать красивыми, реалистичными, плавными,
 * с округлыми концами, а не химически ядовитыми и острыми искусственными». Формы посчитаны как объём под мягким
 * светом (tools/dhama/flora.py) и лежат одним файлом; здесь он режется на рисунки и их уменьшенные копии,
 * чтобы мелкий лист не рябил и на кадре была только копия готового.
 */
import sheet from "./flora.webp";

const AT = { lotus_pink: [0, 0, 560], lotus_blue: [564, 0, 560], lotus_gold: [1128, 0, 560], petal: [0, 564, 360], wood: [364, 564, 320], isle: [688, 564, 320], leaf0: [1012, 564, 300], leaf1: [1316, 564, 300], leaf2: [0, 928, 300], flower: [304, 928, 300], fruit: [608, 928, 260], young: [872, 928, 240], dry: [1116, 928, 240], bud: [1360, 928, 240] } as const;
export type Plant = keyof typeof AT;
export const LEAVES: Plant[] = ["leaf0", "leaf1", "leaf2"];
type G = CanvasRenderingContext2D;

let cuts: Map<Plant, HTMLCanvasElement[]> | null = null, asked = false;
/** Файл просится один раз, заранее; когда готов, сцены в покое перерисуют себя по событию «mds-flora». */
export function warmFlora() {
  if (asked || typeof Image === "undefined") return; asked = true;
  const im = new Image(); im.decoding = "async";
  im.onload = () => {
    const made = new Map<Plant, HTMLCanvasElement[]>();
    for (const k of Object.keys(AT) as Plant[]) {
      const [x, y, n] = AT[k]; const row: HTMLCanvasElement[] = []; let from: CanvasImageSource = im, sx = x, sy = y, sn: number = n;
      for (let s: number = n; s >= 18; s = Math.round(s / 2)) { const c = document.createElement("canvas"); c.width = c.height = s; const g = c.getContext("2d"); if (!g) return; g.imageSmoothingQuality = "high"; g.drawImage(from, sx, sy, sn, sn, 0, 0, s, s); row.push(c); from = c; sx = sy = 0; sn = s; }
      made.set(k, row);
    }
    cuts = made; window.dispatchEvent(new Event("mds-flora"));
  };
  im.onerror = () => { asked = false; };
  im.src = sheet;
}
/** Рисунки готовы: из них уже можно собирать крону. */
export const inLeaf = () => { if (!cuts) warmFlora(); return !!cuts; };
/** Рисунок нужного размера: ближайшая копия не меньше того, что видно на экране. */
function cut(k: Plant, px: number) {
  if (!cuts) { warmFlora(); return null; }
  const row = cuts.get(k)!; let i = 0; while (i + 1 < row.length && row[i + 1].width >= px * 1.7) i++; return row[i];
}
/** Цветок, плод или крона: середина в точке, размер — поперечник. */
export function plant(g: G, k: Plant, x: number, y: number, size: number, a = 1, turn = 0, flat = 1) {
  if (a <= 0.01 || size < 0.6) return; const c = cut(k, size); if (!c) return;
  g.globalAlpha = a > 1 ? 1 : a;
  if (!turn && flat === 1) { g.drawImage(c, x - size / 2, y - size / 2, size, size); return; }
  g.save(); g.translate(x, y); if (flat !== 1) g.scale(1, flat); if (turn) g.rotate(turn); g.drawImage(c, -size / 2, -size / 2, size, size); g.restore();
}
/** Лист, бутон или лепесток: растёт из точки в сторону угла; open — насколько он развёрнут. */
export function sprig(g: G, k: Plant, x: number, y: number, len: number, angle: number, a = 1, open = 1) {
  if (a <= 0.01 || len < 0.6) return; const c = cut(k, len); if (!c) return;
  g.globalAlpha = a > 1 ? 1 : a; g.save(); g.translate(x, y); g.rotate(angle); if (open !== 1) g.scale(1, open); g.drawImage(c, -len * 0.04, -len / 2, len, len); g.restore();
}
/** Побег: плавно сужается к округлому кончику; тень, тело и мягкий блик ложатся одной формой, без стыков. */
export function shoot(g: G, pts: number[], wide: (i: number, n: number) => number, tone: [string, string, string], a = 1) {
  const n = pts.length / 2; if (n < 3) return; g.globalAlpha = a > 1 ? 1 : a;
  if (n === 3) {   // короткий черешок: два мягких штриха с круглыми концами, их на лиане больше сотни
    const w = wide(1, 3); g.lineCap = "round"; g.beginPath(); g.moveTo(pts[0], pts[1]); g.quadraticCurveTo(pts[2], pts[3], pts[4], pts[5]);
    g.strokeStyle = tone[w > 2 ? 0 : 1]; g.lineWidth = w; g.stroke(); if (w > 2) { g.strokeStyle = tone[1]; g.lineWidth = w * 0.6; g.stroke(); } g.lineCap = "butt"; return;
  }
  const layer = (k: number, off: number, fill: string) => {
    const L: number[] = [], R: number[] = [];
    for (let i = 0; i < n; i++) {
      const p = Math.max(0, i - 1) * 2, q = Math.min(n - 1, i + 1) * 2; const dx = pts[q] - pts[p], dy = pts[q + 1] - pts[p + 1]; const d = Math.hypot(dx, dy) || 1; const nx = -dy / d, ny = dx / d; const w = wide(i, n) / 2;
      const s = nx < 0 || (nx === 0 && ny < 0) ? 1 : -1; const x = pts[i * 2] + nx * s * w * off, y = pts[i * 2 + 1] + ny * s * w * off;   // блик всегда слева, откуда свет
      L.push(x + nx * w * k, y + ny * w * k); R.push(x - nx * w * k, y - ny * w * k);
    }
    g.fillStyle = fill; g.beginPath(); g.moveTo(L[0], L[1]);
    const run = (v: number[], back: boolean) => { for (let i = 1; i < n - 1; i++) { const j = back ? n - 1 - i : i, m = back ? j - 1 : j + 1; g.quadraticCurveTo(v[j * 2], v[j * 2 + 1], (v[j * 2] + v[m * 2]) / 2, (v[j * 2 + 1] + v[m * 2 + 1]) / 2); } };
    run(L, false); const e = n - 1; const w = (wide(e, n) / 2) * k; const an = Math.atan2(L[e * 2 + 1] - R[e * 2 + 1], L[e * 2] - R[e * 2]); g.lineTo(L[e * 2], L[e * 2 + 1]); g.arc((L[e * 2] + R[e * 2]) / 2, (L[e * 2 + 1] + R[e * 2 + 1]) / 2, w, an, an - Math.PI, true); run(R, true); g.lineTo(R[0], R[1]); g.closePath(); g.fill();
  };
  layer(1, 0, tone[0]); layer(0.68, 0.2, tone[1]); layer(0.2, 0.42, tone[2]);
}

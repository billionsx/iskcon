/**
 * Живая флора сцен: листья, цветы, бутоны, плоды, лотосы и кроны.
 *
 * Слово владельца 28.12.2026: «Лиану, цветы, листья, побеги и тд нужно делать красивыми, реалистичными, плавными,
 * с округлыми концами, а не химически ядовитыми и острыми искусственными». Формы посчитаны как объём под мягким
 * светом (tools/dhama/flora.py) и лежат одним файлом; здесь он режется на рисунки и их уменьшенные копии,
 * чтобы мелкий лист не рябил и на кадре была только копия готового.
 */
import { easel } from "./gauge";
import sheet from "./flora.webp";
import champa from "./champa.webp";

/** Где лежит каждый рисунок и его уменьшенные копии: левый край, верх, сторона (tools/dhama/flora_mips.py). */
const AT = { lotus_pink: [[0, 0, 560], [0, 1232, 280], [308, 1516, 140], [79, 1670, 70], [867, 1670, 35], [1288, 1670, 18]], lotus_blue: [[564, 0, 560], [284, 1232, 280], [452, 1516, 140], [153, 1670, 70], [906, 1670, 35], [1310, 1670, 18]], lotus_gold: [[1128, 0, 560], [568, 1232, 280], [596, 1516, 140], [227, 1670, 70], [945, 1670, 35], [1332, 1670, 18]], petal: [[0, 564, 360], [852, 1232, 180], [1246, 1516, 90], [562, 1670, 45], [1122, 1670, 22]], wood: [[364, 564, 320], [1036, 1232, 160], [1340, 1516, 80], [611, 1670, 40], [1148, 1670, 20]], isle: [[688, 564, 320], [1200, 1232, 160], [1424, 1516, 80], [655, 1670, 40], [1172, 1670, 20]], leaf0: [[1012, 564, 300], [1364, 1232, 150], [1508, 1516, 75], [699, 1670, 38], [1196, 1670, 19]], leaf1: [[1316, 564, 300], [1518, 1232, 150], [1587, 1516, 75], [741, 1670, 38], [1219, 1670, 19]], leaf2: [[0, 928, 300], [0, 1516, 150], [1666, 1516, 75], [783, 1670, 38], [1242, 1670, 19]], flower: [[304, 928, 300], [154, 1516, 150], [0, 1670, 75], [825, 1670, 38], [1265, 1670, 19]], fruit: [[608, 928, 260], [740, 1516, 130], [301, 1670, 65], [984, 1670, 32]], young: [[872, 928, 240], [874, 1516, 120], [370, 1670, 60], [1020, 1670, 30]], dry: [[1116, 928, 240], [998, 1516, 120], [434, 1670, 60], [1054, 1670, 30]], bud: [[1360, 928, 240], [1122, 1516, 120], [498, 1670, 60], [1088, 1670, 30]] } as const;
/** Золотая чампа (Magnolia champaca) для арки первого экрана: цветок с трёх сторон, бутон, листья, усик. Сняты с объёмной
 *  модели, tools/dhama/film/liany/sprites.py. Слово владельца 31.12.2026: лианы на сайте разные — жасмин, золотая чампа, кадамба. */
const CHAMPA = { champa0: [[0, 0, 300], [0, 548, 150], [0, 702, 75], [621, 702, 38], [951, 702, 19]], champa1: [[304, 0, 300], [154, 548, 150], [79, 702, 75], [663, 702, 38], [974, 702, 19]], champa2: [[608, 0, 300], [308, 548, 150], [158, 702, 75], [705, 702, 38], [997, 702, 19]], champaBud: [[912, 0, 240], [462, 548, 120], [237, 702, 60], [747, 702, 30]], champaLeaf0: [[0, 304, 240], [586, 548, 120], [301, 702, 60], [781, 702, 30]], champaLeaf1: [[244, 304, 240], [710, 548, 120], [365, 702, 60], [815, 702, 30]], champaLeaf2: [[488, 304, 240], [834, 548, 120], [429, 702, 60], [849, 702, 30]], champaYoung: [[732, 304, 240], [958, 548, 120], [493, 702, 60], [883, 702, 30]], champaCurl: [[976, 304, 240], [1082, 548, 120], [557, 702, 60], [917, 702, 30]] } as const;
type Champa = keyof typeof CHAMPA;
export type Plant = keyof typeof AT | Champa;
export const CHAMPA_LEAVES: Plant[] = ["champaLeaf0", "champaLeaf1", "champaLeaf2"], CHAMPA_FLOWERS: Plant[] = ["champa0", "champa1", "champa2"];
export const LEAVES: Plant[] = ["leaf0", "leaf1", "leaf2"];
type G = CanvasRenderingContext2D;

let sheetIm: HTMLImageElement | null = null, champaIm: HTMLImageElement | null = null, asked = false;
/** Репетиция: видеопроцессор один раз пробует всё, чем рисуют сцены, пока человек смотрит на первый экран. Иначе первая же
 *  сцена на телефоне ждала до полусекунды, пока он примет файл с листвой и соберёт свои кисти. */
function rehearse(im: HTMLImageElement) {
  const c = easel(); c.width = c.height = 600; const g = c.getContext("2d"); if (!g) return; c.setAttribute("aria-hidden", "true"); c.style.cssText = "position:fixed;left:0;top:0;width:2px;height:2px;opacity:0.01;pointer-events:none;z-index:-1"; document.body.appendChild(c);
  const steps = [() => { g.drawImage(im, 0, 0, 560, 560, 0, 0, 300, 300); g.save(); g.translate(300, 300); g.rotate(0.4); g.scale(1, 0.7); g.globalAlpha = 0.5; g.drawImage(im, 1012, 564, 300, 300, 0, 0, 120, 120); g.restore(); },
    () => { g.globalCompositeOperation = "lighter"; const f = g.createRadialGradient(300, 300, 0, 300, 300, 300); f.addColorStop(0, "rgba(255,220,150,0.6)"); f.addColorStop(1, "rgba(255,220,150,0)"); g.fillStyle = f; g.fillRect(0, 0, 600, 600); g.drawImage(im, 304, 928, 300, 300, 80, 80, 90, 90); g.beginPath(); g.arc(200, 200, 40, 0, 6.3); g.fill(); g.globalCompositeOperation = "source-over"; },
    () => { const f = g.createLinearGradient(0, 0, 600, 0); f.addColorStop(0, "rgb(160,184,255)"); f.addColorStop(1, "rgb(255,236,190)"); g.strokeStyle = f; g.lineWidth = 2; g.beginPath(); g.moveTo(0, 300); g.bezierCurveTo(200, 100, 400, 500, 600, 300); g.stroke(); g.fillStyle = f; g.beginPath(); g.moveTo(10, 10); g.quadraticCurveTo(300, 60, 500, 400); g.lineTo(60, 500); g.fill(); g.font = "600 24px sans-serif"; g.fillText("Харе Кришна", 60, 60); for (let i = 0; i < 60; i++) g.fillRect(i * 9, 420, 2, 2); }];
  steps.forEach((f, i) => { window.setTimeout(f, 60 + i * 140); }); window.setTimeout(() => { c.remove(); c.width = c.height = 1; }, 1200);
}
/** Файл просится один раз, заранее, и раскрывается в стороне от прокрутки; когда готов, сцены в покое перерисуют себя по
 *  событию «mds-flora». Копии уже лежат в файле: браузер ничего не режет и не считает. */
export function warmFlora() {
  if (asked || typeof Image === "undefined") return; asked = true;
  const im = new Image(); im.decoding = "async"; const done = () => { sheetIm = im; rehearse(im); window.dispatchEvent(new Event("mds-flora")); };
  im.onload = () => { im.decode().then(done, done); }; im.onerror = () => { asked = false; }; im.src = sheet;
  const ch = new Image(); ch.decoding = "async"; const ready = () => { champaIm = ch; window.dispatchEvent(new Event("mds-flora")); }; ch.onload = () => { ch.decode().then(ready, ready); }; ch.src = champa;
}
/** Рисунок нужного размера: ближайшая копия не меньше того, что видно на экране. */
function cut(k: Plant, px: number) {
  const own = k in CHAMPA; const im = own ? champaIm : sheetIm; if (!im) { warmFlora(); return null; }
  const row = own ? CHAMPA[k as Champa] : AT[k as keyof typeof AT]; let i = 0; while (i + 1 < row.length && row[i + 1][2] >= px * 1.7) i++; return [row[i][0], row[i][1], row[i][2], im] as const;
}
/** Цветок, плод или крона: середина в точке, размер — поперечник. */
export function plant(g: G, k: Plant, x: number, y: number, size: number, a = 1, turn = 0, flat = 1) {
  if (a <= 0.01 || size < 0.6) return; const c = cut(k, size); if (!c) return;
  g.globalAlpha = a > 1 ? 1 : a;
  if (!turn && flat === 1) { g.drawImage(c[3], c[0], c[1], c[2], c[2], x - size / 2, y - size / 2, size, size); return; }
  g.save(); g.translate(x, y); if (flat !== 1) g.scale(1, flat); if (turn) g.rotate(turn); g.drawImage(c[3], c[0], c[1], c[2], c[2], -size / 2, -size / 2, size, size); g.restore();
}
/** Лист, бутон или лепесток: растёт из точки в сторону угла; open — насколько он развёрнут. */
export function sprig(g: G, k: Plant, x: number, y: number, len: number, angle: number, a = 1, open = 1) {
  if (a <= 0.01 || len < 0.6) return; const c = cut(k, len); if (!c) return;
  g.globalAlpha = a > 1 ? 1 : a; g.save(); g.translate(x, y); g.rotate(angle); if (open !== 1) g.scale(1, open); g.drawImage(c[3], c[0], c[1], c[2], c[2], -len * 0.04, -len / 2, len, len); g.restore();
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

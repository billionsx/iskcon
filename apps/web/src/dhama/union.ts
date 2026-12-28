/**
 * Харе и Кришна становятся именем Гауранга: всё сложено из звуковых линий.
 *
 * Слово владельца 28.12.2026: «Здесь по слиянии двух имен Харе Кришна должно появляться имя ГАУРАНГА и все из звуковых
 * вибраций: золотая вибрация и синяя и остается одна золотая вибрация ГАУРАНГА. На Английском тоже GAURANGA».
 * Имя — это те же линии звука: собранные вместе, они волна; разойдясь по высоте букв, они слово.
 */
import { clamp, smooth, type Draw } from "./stage";
import { easel } from "./gauge";
import { english } from "./lang";

type G = CanvasRenderingContext2D;
interface Word { runs: number[][]; rows: number; w: number; h: number }
const made = new Map<string, Word>();
/** Буквы один раз раскладываются на строки: в каждой строке отрезки, где линия идёт внутри буквы. */
function word(text: string, W: number, rows: number): Word {
  const key = `${text}|${Math.round(W)}|${rows}`, old = made.get(key); if (old) return old;
  const c = easel(), K = 2, g = c.getContext("2d", { willReadFrequently: true })!; const face = 'px -apple-system, "SF Pro Display", "Inter Display", Inter, sans-serif';
  g.font = `600 100${face}`; const size = (W / g.measureText(text).width) * 100, H = Math.ceil(size * 0.78); c.width = Math.ceil(W * K); c.height = Math.ceil(H * K);
  g.scale(K, K); g.font = `600 ${size}${face}`; g.textBaseline = "alphabetic"; g.fillStyle = "rgb(255,255,255)"; g.fillText(text, 0, H * 0.96);
  const px = g.getImageData(0, 0, c.width, c.height).data, runs: number[][] = [];
  for (let r = 0; r < rows; r++) {
    const y = Math.min(c.height - 1, Math.round(((r + 0.5) / rows) * c.height)), row: number[] = []; let on = -1;
    for (let x = 0; x <= c.width; x++) { const hit = x < c.width && px[(y * c.width + x) * 4 + 3] > 110; if (hit && on < 0) on = x; if (!hit && on >= 0) { if (x - on > 1) row.push(on / K, x / K); on = -1; } }
    runs.push(row);
  }
  c.width = c.height = 1; const out = { runs, rows, w: W, h: H }; made.set(key, out); return out;
}
interface Tone { core: string; soft: string }
const GOLD: Tone = { core: "255,214,130", soft: "240,168,52" }, BLUE: Tone = { core: "150,190,255", soft: "48,104,240" };

/** Голос: сумма обертонов под огибающей слова; у каждой нити чуть своя сила, поэтому волна объёмная. */
const voice = (x: number, W: number, t: number, seed: number) => {
  const e = x / W, env = Math.pow(Math.sin(Math.PI * clamp(e)), 0.7) * (0.55 + 0.45 * Math.sin(e * 9 + seed * 2.1 + t * 0.7) ** 2);
  return env * (0.62 * Math.sin(e * 17 - t * 2.1 + seed) + 0.3 * Math.sin(e * 41 - t * 3.3 + seed * 1.7) + 0.13 * Math.sin(e * 97 - t * 5.2 + seed * 2.9));
};
function strand(g: G, W: number, x0: number, w: Word, wx: number, cy: number, amp: number, form: number, tone: Tone, a: number, t: number, seed: number) {
  if (a <= 0.01) return; const n = w.rows, wy = cy - w.h / 2, line = Math.max(0.7, (w.h / n) * 0.56);
  const at = (r: number, x: number, k: number) => { const f = r / (n - 1) - 0.5, wave = cy + voice(x, W, t, seed) * amp * (0.25 + 1.5 * Math.abs(f)) * (f < 0 ? 1 : -0.72) + f * amp * 0.1; const set = wy + ((r + 0.5) / n) * w.h + Math.sin(x * 0.11 + r * 0.55 + t * 3.4) * line * 0.42; return wave + (set - wave) * k; };
  g.globalCompositeOperation = "lighter"; g.lineCap = "round"; g.lineJoin = "round";
  if (form < 0.999) {   // волна: тонкие нити и мягкое сияние под ними
    const go = 1 - form, step = 3;
    const path = (r: number) => { g.beginPath(); for (let x = 0; x <= W; x += step) { const y = at(r, x, form); if (x) g.lineTo(x0 + x, y); else g.moveTo(x0 + x, y); } };
    for (const [lw, al, every] of [[amp * 0.16, 0.035, 5], [amp * 0.06, 0.07, 5]] as const) { g.lineWidth = Math.max(2, lw); g.strokeStyle = `rgb(${tone.soft})`; g.globalAlpha = a * al * go * go; for (let r = 0; r < n; r += every) { path(r); g.stroke(); } }
    g.lineWidth = 1; g.strokeStyle = `rgb(${tone.core})`; g.globalAlpha = a * 0.3 * go; for (let r = 0; r < n; r++) { path(r); g.stroke(); }
  }
  if (form > 0.02) {   // слово: те же нити, только внутри букв
    const k = smooth(form); g.lineCap = "butt"; g.beginPath();
    for (let r = 0; r < n; r++) { const row = w.runs[r]; for (let i = 0; i < row.length; i += 2) { const a0 = row[i], a1 = row[i + 1], m = Math.max(1, Math.ceil((a1 - a0) / 3)); for (let j = 0; j <= m; j++) { const x = a0 + ((a1 - a0) * j) / m, y = at(r, wx - x0 + x, k); if (j) g.lineTo(wx + x, y); else g.moveTo(wx + x, y); } } }
    g.strokeStyle = `rgb(${tone.soft})`; g.globalAlpha = a * 0.5 * k; g.lineWidth = (w.h / n) * 1.25; g.stroke();
    g.strokeStyle = `rgb(${tone.core})`; g.globalAlpha = a * k; g.lineWidth = line; g.stroke();
  }
  g.globalCompositeOperation = "source-over";
}
const halo = (g: G, x: number, y: number, r: number, c: string, a: number) => { if (a <= 0.004) return; const f = g.createRadialGradient(x, y, 0, x, y, r); f.addColorStop(0, `rgba(${c},${a})`); f.addColorStop(0.45, `rgba(${c},${a * 0.34})`); f.addColorStop(1, `rgba(${c},0)`); g.fillStyle = f; g.fillRect(x - r, y - r, r * 2, r * 2); };

export const drawUnion: Draw = (g, w, h, p, t) => {
  g.setLineDash([]); g.globalAlpha = 1; g.globalCompositeOperation = "source-over"; g.clearRect(0, 0, w, h);
  const still = t === 0 && p === 1, q = p * 5; const wide = w >= 1069; const names = english() ? ["HARE", "KRISHNA", "GAURANGA"] : ["ХАРЕ", "КРИШНА", "ГАУРАНГА"];
  const mid = h * (wide ? 0.36 : 0.235), W = Math.min(w, 1500), x0 = (w - W) / 2; const cap = wide ? Math.min(w * 0.6, 880) : w - 48;
  const rows = wide ? 64 : 40, big = word(names[2], cap, rows), unit = big.h * (wide ? 1.05 : 1.35);   // высота букв у «Харе» и «Кришна» одна
  const fit = (s: string) => { const c = word(s, 100, rows); return word(s, Math.min(cap, (100 * unit) / c.h), rows); }; const A = fit(names[0]), B = fit(names[1]);
  const join = smooth((q - 2.1) / 1.1), cover = smooth((q - 3) / 0.7), born = still ? 1 : smooth((q - 3.7) / 0.9);
  const gap = Math.max(unit * 1.25, h * (wide ? 0.13 : 0.115)), up = mid - gap / 2, down = mid + gap / 2;
  const f1 = smooth((q - 0.35) / 0.6) * (1 - smooth((q - 1.85) / 0.55)), f2 = smooth((q - 1.05) / 0.6) * (1 - smooth((q - 1.85) / 0.55));
  const in1 = smooth(q / 0.3), in2 = smooth((q - 0.75) / 0.35), amp = h * (wide ? 1.35 : 0.72) * (0.07 + 0.075 * join) * (1 - 0.25 * born);
  halo(g, w / 2, up + (mid - up) * join, h * (0.26 + 0.16 * join), GOLD.soft, 0.2 * in1 + 0.12 * cover + 0.1 * born); halo(g, w / 2, down + (mid - down) * join, h * 0.26, BLUE.soft, 0.26 * in2 * (1 - cover));
  if (!still) {
    strand(g, W, x0, B, (w - B.w) / 2, down + (mid - down) * join, amp * (1 - 0.45 * cover), f2, BLUE, in2 * (1 - cover), t, 2.2 - 1.6 * join);
    if (born < 0.02) strand(g, W, x0, A, (w - A.w) / 2, up + (mid - up) * join, amp * (1 + 0.15 * cover), f1, GOLD, in1, t, 0.6);
  }
  if (born >= 0.02) {
    if (born > 0.5) for (const [k, far] of [[1, 1.15], [-1, 1.15]]) strand(g, W, x0, big, 0, mid + k * big.h * far, amp * 0.42, 0, GOLD, 0.34 * smooth((born - 0.5) * 2), t * 0.7, 1.4 + k);
    strand(g, W, x0, big, (w - big.w) / 2, mid, amp, born, GOLD, 1, t, 0.6);
  }
};

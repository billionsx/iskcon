/**
 * Путешествие души с Земли до Голоки и сама Голока: Вриндаван и Маяпур.
 *
 * Слово владельца 28.12.2026: «визуализировать и анимировать путешествие души с планеты Земля до Голоки Дхамы согласно
 * Шримад Бхагаватам и Брихад Бхагаватамрита… две части — Мадхурья и Аударья». Порядок миров — ШБ 2.2.24–28,
 * «Брихад-Бхагаватамрита», часть 2, и ЧЧ Мадхья 21.50–54; слова каждой ступени лежат в original-extras.json.
 * Холсты рисуют только миры и свет: ни Божеств, ни личностей здесь нет.
 */
import { plant, sprig } from "./flora";
import { aloft, midair } from "./shade";
import { clamp, earth, glow, smooth, stamp, type Draw } from "./stage";

const TAU = Math.PI * 2; type G = CanvasRenderingContext2D; type RGB = [number, number, number];
const seeded = (s: number) => () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
const css = (c: RGB, a = 1) => `rgba(${c[0]},${c[1]},${c[2]},${(a < 0 ? 0 : a > 1 ? 1 : a).toFixed(3)})`;
const mix = (a: RGB, b: RGB, k: number): RGB => [0, 1, 2].map((i) => Math.round(a[i] + (b[i] - a[i]) * k)) as RGB;
const spark = (g: G, x: number, y: number, r: number, a: number) => { if (a <= 0.01 || r <= 0) return; g.globalAlpha = a > 1 ? 1 : a; g.drawImage(glow(), x - r, y - r, r * 2, r * 2); };
/** Мягкий свет любого цвета: оттиск на цвет, дальше только копия. */
const halo = (g: G, x: number, y: number, r: number, c: RGB, a: number) => { if (a <= 0.01 || r <= 0) return; const s = stamp("h" + c, 192, (q, n) => { const m = n / 2; const f = q.createRadialGradient(m, m, 0, m, m, m); f.addColorStop(0, css(c, 1)); f.addColorStop(0.35, css(c, 0.36)); f.addColorStop(0.7, css(c, 0.09)); f.addColorStop(1, css(c, 0)); q.fillStyle = f; q.fillRect(0, 0, n, n); }); g.globalAlpha = a > 1 ? 1 : a; g.drawImage(s, x - r, y - r, r * 2, r * 2); g.globalAlpha = 1; };
/** Планета: свет падает сверху слева, край тает в сиянии. */
const world = (g: G, x: number, y: number, r: number, lit: RGB, dark: RGB, a = 1) => {
  if (a <= 0.01 || r < 0.5) return; const big = r > 40; const s = stamp((big ? "W" : "w") + lit + dark, big ? 512 : 96, (q, n) => { const m = n / 2, R = m - 1; const f = q.createRadialGradient(m - R * 0.38, m - R * 0.44, R * 0.06, m, m, R); f.addColorStop(0, css(mix(lit, [255, 255, 255], 0.55))); f.addColorStop(0.32, css(lit)); f.addColorStop(1, css(dark)); q.fillStyle = f; q.beginPath(); q.arc(m, m, R, 0, TAU); q.fill(); });
  g.globalAlpha = a > 1 ? 1 : a; g.drawImage(s, x - r, y - r, r * 2, r * 2); g.globalAlpha = 1;
};
/** Река из бегущих искр по кривой. */
const stream = (g: G, at: (u: number) => [number, number], upTo: number, R: number, c: RGB, a: number, t: number) => {
  if (a <= 0.01 || upTo <= 0.01) return; g.globalCompositeOperation = "lighter"; for (let i = 0; i <= 13; i++) { const u = i / 13; if (u > upTo) break; const [x, y] = at(u); halo(g, x, y, R * 0.24, c, 0.3 * a); }
  for (let i = 0; i < 190; i++) { const v = (Math.sin(i * 91.7) + 1) / 2, k = (Math.sin(i * 47.3) + 1) / 2; const u = (i / 190 + t * (0.028 + 0.03 * k)) % 1; if (u > upTo) continue; const [x, y] = at(u); const off = (v - 0.5) * R * 0.1; const z = 0.8 + 1.5 * k * (1 - Math.abs(v - 0.5)); g.globalAlpha = a * (0.3 + 0.7 * k) * Math.min(1, u * 12, (1 - u) * 12 + (upTo < 1 ? 1 : 0)); g.fillStyle = css(mix(c, [255, 255, 255], 0.25 + 0.6 * k)); g.fillRect(x + off * 0.5, y + off, z, z); }
  g.globalAlpha = 1; g.globalCompositeOperation = "source-over";
};
/* ════ путешествие ════ */
const LAST = 13;   // ступеней в прежнем рисунке; первая ступень новой сцены — слова о пути, под ними та же Земля
interface Star { x: number; y: number; d: number; b: number }
let sky: Star[] | null = null, way: Star[] | null = null, wheel: { r: number; a: number; l: number; b: number }[] | null = null, abodes: Star[] | null = null, eggs: Star[] | null = null;
function seedAll() {
  if (sky) return; const rnd = seeded(2224); const st = (n: number, f: (i: number) => Star) => Array.from({ length: n }, (_, i) => f(i));
  sky = st(190, () => ({ x: rnd(), y: rnd(), d: 0.12 + rnd() * 0.5, b: rnd() }));
  way = st(760, () => { const u = rnd() * 2 - 1; const v = (rnd() + rnd() + rnd() - 1.5) * 0.34 * (1 - 0.4 * Math.abs(u)); return { x: u, y: v, d: rnd(), b: rnd() }; });
  wheel = Array.from({ length: 74 }, () => ({ r: 0.05 + Math.pow(rnd(), 0.8) * 1.15, a: rnd() * TAU, l: 0.3 + rnd() * 1.3, b: rnd() }));
  abodes = st(46, () => ({ x: rnd(), y: rnd(), d: Math.pow(rnd(), 1.7), b: rnd() }));
  eggs = st(26, () => ({ x: rnd(), y: rnd(), d: 0.2 + rnd() * 0.8, b: rnd() }));
}
const SHELL: RGB[] = [[150, 112, 74], [74, 132, 214], [240, 116, 48], [255, 206, 92], [196, 224, 236], [150, 128, 232], [255, 244, 224]];
/** Город на краю планеты: купола и шпили. */
const city = (g: G, x: number, y: number, R: number, c: RGB, a: number, t: number, seed: number) => {
  const rnd = seeded(seed); g.globalCompositeOperation = "lighter"; halo(g, x, y - R * 1.02, R * 0.95, c, 0.62 * a); g.globalCompositeOperation = "source-over"; g.globalAlpha = a;
  for (let j = -9; j <= 9; j++) {
    const an = -Math.PI / 2 + j * 0.082; const tall = R * (0.12 + 0.3 * Math.exp(-(j * j) / 16) + rnd() * 0.07), wd = R * (0.03 + rnd() * 0.018); g.save(); g.translate(x + Math.cos(an) * R * 0.985, y + Math.sin(an) * R * 0.985); g.rotate(an + Math.PI / 2);
    const f = g.createLinearGradient(0, 0, 0, -tall); f.addColorStop(0, css(mix(c, [40, 18, 2], 0.86))); f.addColorStop(1, css(mix(c, [255, 255, 255], 0.3 * rnd()))); g.fillStyle = f; g.fillRect(-wd, -tall * 0.6, wd * 2, tall * 0.62);
    g.beginPath(); g.moveTo(-wd * 1.16, -tall * 0.6); g.bezierCurveTo(-wd * 1.5, -tall * 0.82, -wd * 0.3, -tall * 0.88, 0, -tall * 1.06); g.bezierCurveTo(wd * 0.3, -tall * 0.88, wd * 1.5, -tall * 0.82, wd * 1.16, -tall * 0.6); g.fill();
    if (R > 60) { g.fillStyle = `rgba(255,246,206,${(0.6 + 0.3 * Math.sin(t * 1.3 + j)).toFixed(2)})`; g.fillRect(-wd * 0.3, -tall * 0.42, wd * 0.6, tall * 0.13); }
    g.restore();
  }
  g.globalAlpha = 1;
};
const waves = (g: G, w: number, y: number, h: number, a: number, t: number, c: RGB) => {
  if (a <= 0.01) return; const cols = w < 700 ? 58 : 120, rows = 13; g.fillStyle = css(c);
  for (let r = 0; r < rows; r++) { const z = r / (rows - 1); for (let i = 0; i < cols; i++) { const x = ((i + (r % 2) / 2) / cols - 0.5) * w * (1.05 + z * 0.5) + w / 2; const yy = y + (Math.pow(z, 1.5) - 0.4) * h + Math.sin(i * 0.36 + r * 0.8 - t * 1.5) * h * 0.035 * (0.5 + z); const k = 0.5 + 0.5 * Math.sin(i * 0.7 - r * 1.4 + t * 1.8); g.globalAlpha = a * (0.16 + 0.7 * k) * Math.sin((r + 0.7) / (rows + 0.4) * Math.PI); const s = 1 + 1.7 * z * k + 0.5; g.fillRect(x, yy, s, s); } }
  g.globalAlpha = 1;
};

export const drawJourney: Draw = (g, w, h, p, t) => {
  seedAll(); const still = t === 0 && p === 1; const q = still ? LAST - 0.5 : aloft(p); const wide = w > 760; const m = Math.min(w, h * 0.72);
  g.globalAlpha = 1; g.globalCompositeOperation = "source-over"; g.clearRect(0, 0, w, h);
  const cx = w / 2, cy = midair(w, h)[0]; const out = smooth((q - 5.1) / 0.8);   // out — душа уже за пределами вселенной
  /** Мир ступени k приходит сверху, стоит в середине своего шага и уходит вниз. */
  const at = (k: number, fn: (y: number, s: number, a: number) => void) => { const d = q - k - 0.5; if (d < -1 || d > 1) return; const e = Math.sign(d) * Math.pow(Math.abs(d), 2.6) * 1.1;   /* пока слова читают, мир стоит на месте и виден целиком */ fn(cy + e * h * 0.86, 1 - 0.28 * Math.abs(d), 1 - smooth((Math.abs(d) - 0.45) / 0.5)); };

  /* звёзды вселенной проходят тремя глубинами */
  if (out < 1) { g.fillStyle = "rgb(220,226,255)"; for (const s of sky!) { const y = ((s.y + q * s.d * 0.42) % 1.06) * h - h * 0.03; g.globalAlpha = (1 - out) * (0.25 + 0.65 * s.b) * (0.75 + 0.25 * Math.sin(t * 1.3 + s.x * 60)); const z = 0.7 + s.d * 2; g.fillRect(s.x * w, y, z, z); } }

  /* Земля: такой её видно в начале пути */
  if (q < 2) { const k = 1 / (1 + q * q * 2.4 + q * 0.5); const R = m * 0.4 * k; const y = cy + h * 0.03 + smooth(q / 1.9) * h * 0.42; halo(g, cx, y, R * 1.75, [70, 130, 255], 0.55 * (1 - smooth((q - 1.2) / 0.7))); earth(g, cx, y, R, 78 + q * 26 + t * 1.2, 1 - smooth((q - 1.3) / 0.6)); }

  /* Млечный Путь и Вайшванара, планета бога огня */
  const mw = smooth((q - 0.55) / 0.6) * (1 - smooth((q - 2.1) / 0.6));
  if (mw > 0.01) { const L = Math.max(w, h) * 0.75, ca = Math.cos(-1.05), sa = Math.sin(-1.05), oy = cy + (q - 1.5) * h * 0.4; g.globalCompositeOperation = "lighter"; for (let i = 0; i < way!.length; i++) { const s = way![i]; const x = cx + (s.x * ca - s.y * sa) * L, y = oy + (s.x * sa + s.y * ca) * L; g.globalAlpha = mw * (0.14 + 0.6 * s.b * s.b); g.fillStyle = s.d > 0.7 ? "rgb(255,220,176)" : s.d > 0.35 ? "rgb(206,212,255)" : "rgb(176,150,226)"; const z = 0.8 + 1.9 * s.b * s.d; g.fillRect(x, y, z, z); } g.globalCompositeOperation = "source-over"; }
  at(1, (y, s, a) => {
    const R = m * 0.15 * s; g.globalCompositeOperation = "lighter"; halo(g, cx, y, R * 3.4, [255, 112, 26], 0.75 * a);
    for (let i = 0; i < 84; i++) { const an = i * 2.39996, v = (i * 0.137 + t * (0.3 + (i % 5) * 0.07)) % 1; const l = R * (0.94 + v * 0.62); halo(g, cx + Math.cos(an) * l, y + Math.sin(an) * l * 0.98 - R * 0.3 * v * v, R * 0.3 * (1 - v * 0.75), i % 3 ? [255, 128, 34] : [255, 206, 110], a * 0.62 * Math.sin((v * 0.9 + 0.1) * Math.PI)); }
    g.globalCompositeOperation = "source-over"; world(g, cx, y, R, [255, 158, 58], [150, 34, 6], a); g.globalCompositeOperation = "lighter"; halo(g, cx, y, R * 1.25, [255, 150, 50], 0.4 * a); g.globalCompositeOperation = "source-over";
  });

  /* Шишумара: вся вселенная вращается вокруг одной оси */
  at(2, (y, _s, a) => {
    const R = Math.max(w, h * 0.7) * 0.5; const e = q - 2.5; g.lineCap = "round";
    for (const s of wheel!) { const r = s.r * R; const an = s.a + e * 1.5 + t * 0.06; g.globalAlpha = a * (0.18 + 0.6 * s.b); g.strokeStyle = s.b > 0.72 ? "rgb(255,226,160)" : s.b > 0.36 ? "rgb(188,204,255)" : "rgb(138,154,222)"; g.lineWidth = 0.7 + s.b * 1.2; g.beginPath(); g.arc(cx, y, r, an, an + s.l * a); g.stroke(); }
    g.globalAlpha = a * 0.5; const f = g.createLinearGradient(0, y - R * 0.8, 0, y + R * 0.8); f.addColorStop(0, "rgba(255,240,200,0)"); f.addColorStop(0.5, "rgba(255,240,200,1)"); f.addColorStop(1, "rgba(255,240,200,0)"); g.fillStyle = f; g.fillRect(cx - 0.6, y - R * 0.8, 1.2, R * 1.6);
    g.globalCompositeOperation = "lighter"; spark(g, cx, y, m * 0.09, a); spark(g, cx, y, m * 0.03, a); g.globalCompositeOperation = "source-over";
  });

  /* Махарлока: планета святых, над которой горят жертвенные огни */
  at(3, (y, s, a) => {
    const R = m * 0.2 * s; halo(g, cx, y, R * 2.3, [120, 196, 176], 0.5 * a); world(g, cx, y, R, [122, 206, 176], [10, 44, 58], a); g.globalCompositeOperation = "lighter";
    for (let i = 0; i < 15; i++) { const an = -Math.PI / 2 + (i - 7) * 0.17; const x = cx + Math.cos(an) * R, yy = y + Math.sin(an) * R; const fl = 1 + 0.2 * Math.sin(t * 5 + i * 1.7); spark(g, x, yy - R * 0.03 * fl, R * 0.13 * fl, a); for (let j = 0; j < 3; j++) { const u = (t * 0.22 + j / 3 + i * 0.13) % 1; spark(g, x + Math.cos(an) * u * R * 0.5, yy + Math.sin(an) * u * R * 0.5, R * 0.035, a * (1 - u)); } }
    g.globalCompositeOperation = "source-over";
  });

  /* Сатьялока: высшая планета вселенной на лотосе */
  at(4, (y, s, a) => {
    const R = m * 0.17 * s; halo(g, cx, y, R * 3, [255, 236, 206], 0.6 * a); plant(g, "lotus_pink", cx, y + R * 0.62, R * 4 * (0.4 + 0.6 * smooth((q - 3.9) / 0.7)), a, (smooth((q - 3.9) / 0.7) - 1) * 0.4, 0.42); world(g, cx, y, R, [255, 238, 210], [176, 120, 92], a);
    g.strokeStyle = "rgb(255,246,226)"; for (let i = 0; i < 3; i++) { g.globalAlpha = a * (0.5 - i * 0.14); g.lineWidth = 1; g.beginPath(); g.ellipse(cx, y, R * (1.5 + i * 0.32), R * (0.42 + i * 0.09), -0.2, 0, TAU); g.stroke(); const an = t * (0.5 - i * 0.1) + i * 2; spark(g, cx + Math.cos(an) * R * (1.5 + i * 0.32) * 0.98, y + Math.sin(an) * R * (0.42 + i * 0.09) - Math.cos(an) * R * 0.28, R * 0.12, a); }
  });

  /* оболочки: душа проходит их одну за другой, и вся вселенная остаётся внизу, одна из бесчисленных */
  if (q > 4.55 && q < 7.6) {
    const e = clamp((q - 4.65) / 1.35); const R = Math.exp(Math.log(Math.max(w, h) * 2.6) * (1 - e) + Math.log(m * 0.15) * e); const f = 0.62 + 0.85 * smooth(e / 0.62); const soul = h * 0.45; const y = soul - m * 0.16 * (1 - e) + R * f + Math.max(0, q - 6) * h * 0.34, a = smooth((q - 4.6) / 0.3) * (1 - smooth((q - 6.9) / 0.6));
    if (e > 0.55) { const b = smooth((e - 0.55) / 0.4) * a; for (const s of eggs!) { const r = m * 0.075 * s.d; const x = s.x * w, yy = ((s.y + t * 0.004 * s.d + (q - 6) * 0.22 * s.d + 1) % 1.1) * h; halo(g, x, yy, r * 1.5, [96, 122, 214], 0.3 * b); g.globalAlpha = b * (0.3 + 0.5 * s.d); g.strokeStyle = s.b > 0.5 ? "rgb(255,220,150)" : "rgb(170,190,255)"; g.lineWidth = 1; g.beginPath(); g.arc(x, yy, r, 0, TAU); g.stroke(); g.beginPath(); g.arc(x, yy, r * 0.82, 0, TAU); g.stroke(); } }
    g.globalAlpha = a; const inn = g.createRadialGradient(cx, y, 0, cx, y, R * 0.84); inn.addColorStop(0, "rgba(64,86,178,0.5)"); inn.addColorStop(0.5, "rgba(16,20,56,0.55)"); inn.addColorStop(1, "rgba(4,5,18,0.6)"); if (e > 0.3) { g.fillStyle = inn; g.beginPath(); g.arc(cx, y, R * 0.84, 0, TAU); g.fill(); }
    SHELL.forEach((c, i) => { const r = R * (0.85 + i * 0.026); const lw = Math.min(R * 0.021, h * 0.05); const over = soul - (y - r); const hit = Math.exp(-Math.pow(over / (h * 0.045), 2)); g.strokeStyle = css(c); g.lineWidth = lw; g.globalAlpha = a * (0.32 + 0.6 * hit); g.beginPath(); g.arc(cx, y, r, 0, TAU); g.stroke(); if (hit > 0.05 && e < 0.8) halo(g, cx, soul, m * 0.4, c, 0.6 * hit * a); });
    g.globalAlpha = 1;
  }

  /* река Вираджа: граница между мирами */
  at(6, (y, _s, a) => { halo(g, cx, y, Math.max(w, h) * 0.6, [58, 104, 220], 0.36 * a); waves(g, w, y, h * 0.3, a, t, [158, 196, 255]); });

  /* сияние Брахмана */
  const br = smooth((q - 6.75) / 0.6) * (1 - smooth((q - 8.05) / 0.7));
  if (br > 0.01) { const R = m * (0.4 + 0.12 * br); const f = g.createRadialGradient(cx, cy, 0, cx, cy, R); f.addColorStop(0, `rgba(255,255,250,${br.toFixed(3)})`); f.addColorStop(0.3, `rgba(255,246,218,${(0.86 * br).toFixed(3)})`); f.addColorStop(0.7, `rgba(226,206,164,${(0.32 * br).toFixed(3)})`); f.addColorStop(1, `rgba(120,110,120,0)`); g.globalAlpha = 1; g.fillStyle = f; g.fillRect(0, 0, w, h); }

  /* обитель Господа Шивы: серебряная планета, полумесяц, нить Ганги */
  at(8, (y, s, a) => {
    const R = m * 0.19 * s; halo(g, cx, y, R * 2.6, [176, 196, 236], 0.6 * a); world(g, cx, y, R, [214, 226, 246], [48, 58, 104], a); g.globalAlpha = a; g.fillStyle = "rgb(236,242,255)"; for (let i = -2; i <= 2; i++) { const an = -Math.PI / 2 + i * 0.24, b = R * (0.34 - Math.abs(i) * 0.07); const x = cx + Math.cos(an) * R * 0.95, yy = y + Math.sin(an) * R * 0.95; g.beginPath(); g.moveTo(x - b * 0.8, yy + b * 0.12); g.lineTo(x, yy - b); g.lineTo(x + b * 0.8, yy + b * 0.12); g.fill(); }
    const mx = cx + R * 0.02, my = y - R * 1.72, r = R * 0.26; g.save(); g.beginPath(); g.arc(mx, my, r, 0.12 * Math.PI, 0.88 * Math.PI); g.quadraticCurveTo(mx, my + r * 0.86, mx + r * Math.cos(0.12 * Math.PI), my + r * Math.sin(0.12 * Math.PI)); g.fillStyle = "rgb(255,250,232)"; g.fill(); g.restore(); g.globalCompositeOperation = "lighter"; spark(g, mx, my + r * 0.6, R * 0.7, a * 0.5);
    for (let i = 0; i < 34; i++) { const u = (i / 34 + t * 0.09) % 1; spark(g, cx + Math.sin(u * 7) * R * 0.12 * u, y - R * 1.28 + u * R * 1.9, R * 0.05, a * Math.sin(u * Math.PI) * 0.9); } g.globalCompositeOperation = "source-over";
  });

  /* духовное небо: бесчисленные планеты Вайкунтхи */
  const vk = smooth((q - 8.35) / 0.7) * (1 - 0.72 * smooth((q - 11.7) / 0.7));
  if (vk > 0.01) { halo(g, cx, cy, Math.max(w, h) * 0.8, [214, 160, 64], 0.3 * vk); for (const s of abodes!) { const y = ((s.y + (q - 8.5) * (0.1 + s.d * 0.34) + 1) % 1.14) * h - h * 0.07; const r = m * (0.012 + 0.07 * s.d * s.d); g.globalCompositeOperation = "lighter"; spark(g, s.x * w, y, r * 3.4, vk * 0.62); g.globalCompositeOperation = "source-over"; world(g, s.x * w, y, r, s.b > 0.7 ? [255, 206, 176] : s.b > 0.4 ? [250, 214, 128] : [206, 216, 255], s.b > 0.4 ? [150, 88, 18] : [84, 78, 170], vk * (0.45 + 0.55 * s.d)); } }
  at(9, (y, s, a) => { const R = m * 0.21 * s; g.globalCompositeOperation = "lighter"; halo(g, cx, y, R * 2.8, [255, 206, 104], 0.8 * a); g.globalCompositeOperation = "source-over"; world(g, cx, y, R, [255, 222, 138], [166, 96, 14], a); g.strokeStyle = "rgb(255,244,206)"; for (let i = 0; i < 4; i++) { g.globalAlpha = a * (0.6 - i * 0.12); g.lineWidth = 1.1; g.beginPath(); g.arc(cx, y, R * (1.14 + i * 0.13) + Math.sin(t * 0.8 + i) * R * 0.012, 0, TAU); g.stroke(); } g.globalAlpha = 1; });
  at(10, (y, s, a) => { const R = m * 0.25 * s, yy = y + R * 0.42; halo(g, cx, yy, R * 2.3, [255, 176, 92], 0.6 * a); world(g, cx, yy, R, [146, 176, 92], [38, 58, 28], a); city(g, cx, yy, R, [255, 196, 96], a, t, 108); });
  at(11, (y, s, a) => {
    const R = m * 0.25 * s, yy = y + R * 0.42; halo(g, cx, yy, R * 2.3, [110, 176, 255], 0.6 * a); world(g, cx, yy, R, [74, 146, 232], [10, 28, 92], a); city(g, cx, yy, R, [255, 222, 148], a, t, 16108);
    g.save(); g.beginPath(); g.arc(cx, yy, R, 0, TAU); g.clip(); for (let r = 0; r < 8; r++) { g.globalAlpha = a * (0.5 - r * 0.04); g.strokeStyle = "rgb(206,230,255)"; g.lineWidth = 1; g.beginPath(); for (let i = 0; i <= 30; i++) { const x = cx - R + (i / 30) * 2 * R, y1 = yy - R * 0.5 + r * R * 0.19 + Math.sin(i * 0.7 + r * 1.9 + t * 1.6) * R * 0.018; if (i) g.lineTo(x, y1); else g.moveTo(x, y1); } g.stroke(); } g.restore();
  });

  g.globalAlpha = 1; g.globalCompositeOperation = "source-over";
};

/* ════ дорога из святых имён ════
 * Слово владельца 28.12.2026: «Путь от планеты к планетам должен соединяться посредством повторения и слушания Маха Мантры
 * Харе Кришна». Сама мантра стоит над миром целиком, словами (visions.tsx), имя за именем; здесь — нить пути и душа. */
export const drawMantra: Draw = (g, w, h, p, t) => {
  seedAll(); const still = t === 0 && p === 1; const q = still ? LAST - 0.5 : aloft(p); const wide = w > 760, m = Math.min(w, h * 0.72), cx = w / 2, [cy, R] = midair(w, h); g.globalAlpha = 1; g.globalCompositeOperation = "source-over"; g.clearRect(0, 0, w, h);
  /* Голока: лотос с тысячью лепестков */
  if (q > 11.5) abode(g, cx, cy + R * 0.42 - (1 - smooth((q - 11.5) / 0.9)) * h * 0.6, R * 1.12, smooth((q - 11.7) / 1.3), smooth((q - 11.5) / 0.4), t);

  /* путь души: нить света поднимается мимо мира к следующему, и на каждое имя мантры от души расходится круг звука */
  const pts: [number, number, number][] = wide ? [[cx - R * 4.1, h * 0.58, 1.15], [cx - R * 0.95, cy + R * 1.2, 1.08], [cx + R * 1.3, cy + R * 0.66, 0.92], [cx + R * 1.34, cy - R * 0.55, 0.6], [w * 0.56, h * 0.2, 0.2]] : [[w * -0.06, h * 0.59, 1.05], [w * 0.36, cy + R * 1.24, 1], [cx + R * 1.14, cy + R * 0.7, 0.84], [cx + R * 1.16, cy - R * 0.56, 0.56], [w * 0.56, h * 0.24, 0.2]];
  const at = (u: number): [number, number, number] => { const s = clamp(u) * 4, i = Math.min(3, Math.floor(s)), k = s - i; const P = (n: number) => pts[Math.max(0, Math.min(4, n))]; const c = (a: number) => { const A = P(i - 1)[a], B = P(i)[a], C = P(i + 1)[a], D = P(i + 2)[a]; return 0.5 * (2 * B + (C - A) * k + (2 * A - 5 * B + 4 * C - D) * k * k + (3 * B - A - 3 * C + D) * k * k * k); }; return [c(0), c(1), c(2)]; };
  const live = smooth(p * 14.8 / 0.5 + 0.35), soulAt = 0.42, beat = 1 - (t / 0.8) % 1; const [sx, sy] = at(soulAt);
  g.globalCompositeOperation = "lighter"; for (let i = 0; i <= 90; i++) { const u = i / 90; const [x, y, s] = at(u); const pulse = 0.5 + 0.5 * Math.sin(u * 40 - t * 3.2); spark(g, x, y, m * 0.012 * s, live * (0.3 + 0.35 * pulse) * Math.min(1, u * 8, (1 - u) * 5)); }
  for (let i = 0; i < 3; i++) { const u = (1 - beat + i) / 3, r = m * (0.02 + 0.13 * u); g.globalAlpha = live * 0.55 * Math.pow(1 - u, 1.8); g.strokeStyle = "rgb(255,226,160)"; g.lineWidth = 1.3 * (1 - u) + 0.3; g.beginPath(); g.ellipse(sx, sy, r, r * 0.55, -0.32, 0, TAU); g.stroke(); }
  for (let i = 0; i < 16; i++) { const [x, y] = at(soulAt - i * 0.013); spark(g, x, y, m * 0.022 * (1 - i / 16), live * (1 - i / 16) * 0.7); } spark(g, sx, sy, m * 0.075 * (1 + 0.14 * beat), live * 0.9); spark(g, sx, sy, m * 0.024, live); g.globalAlpha = 1; g.globalCompositeOperation = "source-over";
};

/* ════ лотос из света ════
 * Слово владельца 28.12.2026: «Голока искусственная, а должна быть цветущей, красивой и сияющей». Образ — «Брахма-самхита» 5.2:
 * обитель Кришны подобна лотосу с тысячью лепестков; 5.56: деревья там — деревья желаний, а земля — из чинтамани. Лепестки
 * сложены из точек света, раскрываются от бутона и дышат; вокруг цветут рощи. */
type Tone = [RGB, RGB, RGB];   // сердцевина, лепесток, край
const ROSE: Tone = [[255, 238, 190], [255, 178, 196], [255, 120, 176]], AZURE: Tone = [[255, 236, 214], [176, 190, 255], [92, 128, 255]], GOLD: Tone = [[255, 250, 220], [255, 214, 120], [255, 164, 52]];
const RINGS = [[5, 0.4, 1.1], [8, 0.6, 0.82], [10, 0.8, 0.52], [12, 1, 0.24]] as const, EIGHT = [[8, 0.5, 0.95], [8, 1, 0.2]] as const;
const bloomPts = new Map<string, Float32Array>();
const petals = (kind: "full" | "eight") => {
  let P = bloomPts.get(kind); if (P) return P; const out: number[] = []; let seed = 77; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }; const eight = kind === "eight", per = eight ? 150 : 54;
  (eight ? EIGHT : RINGS).forEach(([n, L, phi], j) => { for (let i = 0; i < n; i++) { const a = ((i + (j % 2) * 0.5) / n) * TAU; for (let k = 0; k < per; k++) { const rim = k < per * 0.62, s0 = rim ? (k + 0.5) / (per * 0.62) : Math.sqrt(rnd()), u = rim ? Math.abs(s0 * 2 - 1) : 0, s = rim ? 1 - u : s0 * 0.96, v = rim ? (s0 < 0.5 ? -1 : 1) : (rnd() * 2 - 1) * 0.9; out.push(a, L, phi, s, v * (eight ? 0.36 : 0.27) * L * (1.25 - 0.25 * L) * Math.pow(Math.sin(Math.PI * Math.min(0.985, Math.pow(s, 0.82) * 0.97 + 0.02)), 0.8), rim ? 1 : 0.3, rnd()); } } });
  P = Float32Array.from(out); bloomPts.set(kind, P); return P;
};
const shades = new Map<Tone, string[]>();
const ramp = (tone: Tone) => { let c = shades.get(tone); if (!c) { c = Array.from({ length: 12 }, (_, i) => { const k = i / 11; return css(k < 0.45 ? mix(tone[0], tone[1], k / 0.45) : mix(tone[1], tone[2], (k - 0.45) / 0.55)); }); shades.set(tone, c); } return c; };
/** open: 0 — бутон, 1 — раскрыт. */
const lotus = (g: G, x: number, y: number, R: number, open: number, a: number, t: number, tone: Tone, kind: "full" | "eight" = "full") => {
  if (a <= 0.01 || R < 4) return; const P = petals(kind), C = ramp(tone), spin = t * 0.03, tilt = 0.6, breath = 0.03 * Math.sin(t * 0.6), q = Math.max(1, Math.min(2.1, R / 92)); g.globalCompositeOperation = "lighter";
  halo(g, x, y, R * 1.8, tone[2], 0.34 * a); halo(g, x, y - R * 0.12, R * 0.6, tone[0], 0.26 * a);
  for (let i = 0; i < P.length; i += 7) {
    const an = P[i] + spin, L = P[i + 1], s = P[i + 3], lat = P[i + 4] * (0.35 + 0.65 * open), phi = (P[i + 2] + breath) * open + 1.42 * (1 - open); const f = phi * (0.86 + 0.24 * s), rr = L * s * Math.cos(f) + 0.05, up = L * s * Math.sin(f) * 0.86 + lat * lat * 0.7; const ca = Math.cos(an), sa = Math.sin(an), z = rr * sa + lat * ca;
    const tw = 0.72 + 0.28 * Math.sin(t * 1.4 + P[i + 6] * 40), k = P[i + 5] * tw * (0.72 + 0.28 * z) * (0.62 + 0.38 * s); g.globalAlpha = a * (k > 1 ? 1 : k); g.fillStyle = C[Math.min(11, (s * 11.9) | 0)]; const d = q * (0.75 + 0.5 * P[i + 6]) * (1 + 0.16 * z); g.fillRect(x + (rr * ca - lat * sa) * R - d / 2, y + (z * tilt - up) * R - d / 2, d, d);
  }
  spark(g, x, y - R * 0.16 * open, R * 0.17, 0.8 * a * (0.5 + 0.5 * open)); g.globalAlpha = 1; g.globalCompositeOperation = "source-over";
};
/** Цветущее дерево желаний: лёгкая крона из точек света на тонком стволе. */
let crownPts: Float32Array | null = null;
const grove = (g: G, x: number, y: number, R: number, a: number, t: number, tone: Tone, id: number) => {
  if (a <= 0.01 || R < 3) return; if (!crownPts) { const o: number[] = []; for (let i = 0; i < 150; i++) { const an = i * 2.39996, q = Math.pow((i + 0.5) / 150, 0.7), lob = 1 + 0.2 * Math.sin(an * 5) + 0.12 * Math.sin(an * 3 + 1); o.push(Math.cos(an) * q * lob * 1.15, -0.78 + Math.sin(an) * q * lob * 0.6, (Math.sin(i * 91.7) + 1) / 2); } crownPts = Float32Array.from(o); }
  const C = ramp(tone), d = Math.max(0.8, R * 0.042); g.globalCompositeOperation = "lighter"; halo(g, x, y - R * 0.75, R * 1.7, tone[2], 0.3 * a);
  for (let i = 0; i < 16; i++) { const k = i / 16; g.fillStyle = C[4]; g.globalAlpha = a * 0.34; g.fillRect(x + Math.sin(k * 2 + id) * R * 0.08 * k + (i % 2 ? 1 : -1) * R * 0.03 * (1 - k) - d / 2, y - k * R * 0.6, d, d); }
  for (let i = 0; i < crownPts.length; i += 3) { const z = crownPts[i + 2]; g.globalAlpha = a * (0.26 + 0.6 * z * z) * (0.75 + 0.25 * Math.sin(t * 1.6 + z * 40 + id)); g.fillStyle = C[(z * 11.9) | 0]; const e = d * (0.6 + z); g.fillRect(x + (crownPts[i] * (id % 2 ? 1 : -1) + Math.sin(t * 0.6 + id) * 0.03) * R - e / 2, y + crownPts[i + 1] * R - e / 2, e, e); }
  g.globalAlpha = 1; g.globalCompositeOperation = "source-over";
};
/** Голока: лотос света, вокруг цветут рощи, лепестки тихо летят вверх. o — насколько открылась. */
const abode = (g: G, x: number, y: number, R: number, o: number, a: number, t: number) => {
  if (a <= 0.01) return; g.globalCompositeOperation = "lighter"; halo(g, x, y - R * 0.1, R * 2.4, [255, 176, 110], 0.42 * o * a); halo(g, x, y, R * 3.6, [214, 84, 150], 0.3 * o * a); g.globalCompositeOperation = "source-over";
  for (let i = 0; i < 9; i++) { const an = Math.PI * (1.06 + (i / 8) * 0.88), far = Math.abs(i - 4) / 4; grove(g, x + Math.cos(an) * R * 1.36, y + Math.sin(an) * R * 0.62, R * (0.24 + 0.1 * far), a * smooth(o * 2.2 - 0.6 - (1 - far) * 0.4) * 0.9, t, i % 2 ? ROSE : GOLD, i); }
  lotus(g, x, y, R, smooth(o * 1.15), a, t, ROSE); g.globalCompositeOperation = "lighter";
  for (let i = 0; i < 16; i++) { const u = (t * 0.05 + i / 16) % 1, an = i * 2.4 + t * 0.1; halo(g, x + Math.cos(an) * R * (0.5 + 0.7 * u), y + R * 0.2 - u * R * 1.5, R * 0.03, i % 2 ? [255, 190, 210] : [255, 226, 160], a * o * Math.sin(u * Math.PI)); } g.globalCompositeOperation = "source-over";
};

/* ════ Голока: две части ════ */
const PARTS = 9;
/** Вриндаван: лотос Гокулы, двенадцать лесов и Ямуна. */
const vrindavan = (g: G, x: number, y: number, R: number, a: number, t: number, grow: number) => {
  if (a <= 0.01) return; g.globalCompositeOperation = "lighter"; halo(g, x, y, R * 2.1, [58, 92, 240], 0.36 * a); g.globalCompositeOperation = "source-over";
  for (let i = 0; i < 12; i++) { const an = -Math.PI + (i / 12) * TAU + 0.26, o = clamp(grow * 14 - i); if (o > 0 && Math.sin(an) < 0.2) grove(g, x + Math.cos(an) * R * 1.16, y + Math.sin(an) * R * 0.6 + R * 0.1, R * 0.25 * (0.5 + 0.5 * o), a * o, t, i % 2 ? ROSE : AZURE, i); }
  lotus(g, x, y, R * 0.98, 0.35 + 0.65 * grow, a, t, AZURE);
  stream(g, (u) => [x + (u - 0.5) * R * 2.3, y + (Math.sin(u * 7.4 + 0.9) * 0.1 + 0.6) * R], grow, R, [86, 150, 255], a, t);
  g.globalAlpha = 1;
};
/** Маяпур: лотос о восьми лепестках, девять островов, вокруг — Ганга и Ямуна. made — сколько уже создано. */
const mayapur = (g: G, x: number, y: number, R: number, a: number, t: number, made: number) => {
  if (a <= 0.01) return; const T = 0.5; g.globalCompositeOperation = "lighter"; halo(g, x, y, R * 2.1, [255, 160, 56], 0.4 * a * (0.25 + 0.75 * made)); g.globalCompositeOperation = "source-over";
  const flow = clamp((made - 0.45) / 0.45); const kids = clamp(made / 0.6);
  lotus(g, x, y, R, smooth(kids * 1.1), a * smooth(kids / 0.15), t, GOLD, "eight");
  for (let i = 0; i < 9; i++) { const o = clamp(made * 11 - i); if (o <= 0) continue; const mid = i === 0, an = ((i - 1) / 8) * TAU + Math.PI / 8 + t * 0.03; const X = mid ? x : x + Math.cos(an) * R * 0.62, Y = mid ? y - R * 0.12 : y + Math.sin(an) * R * 0.62 * 0.44 - R * 0.1; g.globalCompositeOperation = "lighter"; spark(g, X, Y, R * (mid ? 0.2 : 0.12) * (0.6 + 0.4 * o), a * o * (0.8 + 0.2 * Math.sin(t * 1.4 + i))); g.globalCompositeOperation = "source-over"; }   // девять островов — девять огней
  const bank = (side: number) => (u: number): [number, number] => { const an = -Math.PI / 2 + side * u * Math.PI; const r = R * (1.2 + 0.03 * Math.sin(u * 13 + side)); return [x + Math.cos(an) * r, y + Math.sin(an) * r * T]; };
  stream(g, bank(-1), flow, R, [236, 232, 214], a, t); stream(g, bank(1), flow, R, [84, 136, 255], a, t + 9);
  if (made > 0.2) { g.globalCompositeOperation = "lighter"; for (let i = 0; i < 14; i++) { const an = t * (0.2 + (i % 4) * 0.05) + i * 1.9; const r = R * (0.4 + 0.5 * Math.abs(Math.sin(i * 3.1 + t * 0.21))); spark(g, x + Math.cos(an) * r, y + Math.sin(an) * r * T - R * 0.14 - R * 0.04 * Math.sin(t * 2 + i), R * 0.022, a * made); } g.globalCompositeOperation = "source-over"; }
  g.globalAlpha = 1;
};
export const drawGoloka: Draw = (g, w, h, p, t) => {
  seedAll(); const still = t === 0 && p === 1; const q = still ? 0.95 : p * (PARTS + 0.8); const wide = w > 760; g.globalAlpha = 1; g.globalCompositeOperation = "source-over"; g.clearRect(0, 0, w, h);
  const cx = w / 2, cy = h * (wide ? 0.4 : 0.41); const big = Math.min(w * 0.35, h * 0.2), half = Math.min(w * 0.19, h * 0.18); const gap = wide ? Math.min(w * 0.2, h * 0.42) : w * 0.245;
  const on = (from: number, to: number, s = 0.35) => smooth((q - from + s / 2) / s) * (1 - smooth((q - to + s / 2) / s));
  const split = smooth((q - 0.25) / 0.6); const V = on(1, 3), M = on(3, 4), pair = 1 - V - M; const tell = smooth((q - 4) / 0.4) * (1 - smooth((q - 8) / 0.4)); const one = smooth((q - 8.05) / 0.7);
  const nowV = on(4.05, 6), make = on(6, 8.1, 0.4);   // 4–5: миры исходят от Кришны; 6–7: Радхарани создаёт Маяпур
  halo(g, cx, cy, Math.max(w, h) * 0.6, [150, 84, 120], 0.22);
  for (const s of abodes!) { g.globalCompositeOperation = "lighter"; spark(g, s.x * w, ((s.y + t * 0.003 * s.d + p * 0.16 * s.d) % 1) * h, 1.2 + 4 * s.d, (0.3 + 0.3 * s.b) * Math.min(1, ((s.y + t * 0.003 * s.d + p * 0.16 * s.d) % 1) * 5)); } g.globalCompositeOperation = "source-over";

  if (split < 1) abode(g, cx, cy, big, 1, 1 - split, t);
  const apart = gap * (1 - one); const vx = cx - apart * (1 - V) * (1 - nowV), mx = cx + apart * (1 - M) * (1 - make); const rV = half + (big - half) * Math.max(V, nowV * 0.7, one), rM = half + (big - half) * Math.max(M, make, one);
  const aV = split * clamp(1 - M - make), aM = split * clamp(1 - V - tell + make); const made = q > 5.6 && q < 8.05 ? smooth((q - 6.05) / 1.25) : 1;
  if (nowV > 0.01) for (let i = 0; i < 46; i++) { const u = (t * 0.045 + i / 46) % 1; const an = i * 2.4; const r = big * (0.3 + u * 2.3); const X = cx + Math.cos(an) * r, Y = cy + Math.sin(an) * r * 0.72; const s = big * 0.03 + big * 0.075 * u; const k = nowV * Math.sin(u * Math.PI) * smooth((q - 4) / 0.8); halo(g, X, Y, s * 1.7, [110, 140, 236], 0.34 * k); g.globalAlpha = k * 0.85; g.strokeStyle = i % 3 ? "rgb(190,206,255)" : "rgb(255,220,150)"; g.lineWidth = 1; g.beginPath(); g.arc(X, Y, s, 0, TAU); g.stroke(); g.globalAlpha = 1; }
  if (one > 0) { vrindavan(g, vx, cy, rV, aV * (1 - 0.35 * one), t, 1); mayapur(g, mx, cy, rM * (1 - 0.32 * one), clamp(aM + one) * (0.6 + 0.4 * one), t, 1); g.globalCompositeOperation = "lighter"; halo(g, cx, cy, big * 2 * one, [255, 200, 150], 0.14 * one); g.globalCompositeOperation = "source-over"; }
  else { vrindavan(g, vx, cy, rV, aV, t, V > 0.02 ? smooth((q - 0.9) / 0.9) : 1); mayapur(g, mx, cy, rM, aM, t, made); }
  if (pair < 0) g.globalAlpha = 1;
};

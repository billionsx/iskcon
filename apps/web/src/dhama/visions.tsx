/**
 * Живые сцены: слово и стих, которые видно. Каждая рисует ровно то, о чём сказано, и больше ничего:
 * дерево с ветвями и плодами, два океана, капля на три мира, гирлянда на 108 бусин, звук, собирающийся
 * в Имя, холм из света, десять тысяч лет по точке на год. Лики и Божества здесь не рисуются.
 *
 * Все фигуры считаются один раз, на кадре только положение и свет. Текст — обычная вёрстка поверх:
 * нет холста или движение уменьшено — слова и ссылка на месте.
 */
import type { ReactNode } from "react";
import { Canvas, Pin, clamp, glow, smooth, step, type Draw } from "./stage";
import { typo } from "./canon";
import { SCRIPTURE_VOICE } from "../ui/voice";

/** Повторяемая случайность: фигура одинакова на каждом заходе. */
const seeded = (s: number) => () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
const TAU = Math.PI * 2;
const light = (g: CanvasRenderingContext2D, x: number, y: number, r: number, a = 1) => { if (a <= 0.01 || r <= 0) return; g.globalAlpha = a > 1 ? 1 : a; g.drawImage(glow(), x - r, y - r, r * 2, r * 2); };

/* ── дерево: ствол, ветви и веточки растут, на концах зажигаются плоды любви ── */
interface Twig { x0: number; y0: number; x1: number; y1: number; cx: number; cy: number; d: number; at: number; end: boolean }
let twigs: Twig[] | null = null;
function tree() {
  if (twigs) return twigs;
  const out: Twig[] = []; const rnd = seeded(108);
  const grow = (x: number, y: number, a: number, len: number, d: number, at: number) => {
    const bend = (rnd() - 0.5) * 0.5; const x1 = x + Math.cos(a) * len, y1 = y + Math.sin(a) * len;
    const end = d >= 8 || len < 0.02;
    out.push({ x0: x, y0: y, x1, y1, cx: x + Math.cos(a + bend) * len * 0.55, cy: y + Math.sin(a + bend) * len * 0.55, d, at, end });
    if (end) return;
    const n = d < 2 ? 3 : rnd() < 0.3 ? 3 : 2; const open = d === 0 ? 0.62 : 0.5;
    for (let i = 0; i < n; i++) {
      const s = n === 1 ? 0 : i / (n - 1) - 0.5;
      let to = a + s * open * 2 * (0.75 + rnd() * 0.5) + (rnd() - 0.5) * 0.24;
      to += (-Math.PI / 2 - to) * 0.06;   // ветви тянутся к свету
      grow(x1, y1, to, len * (0.7 + rnd() * 0.16), d + 1, at + 0.1 + rnd() * 0.02);
    }
  };
  grow(0, 0, -Math.PI / 2, 0.25, 0, 0);
  return (twigs = out);
}
const drawTree: Draw = (g, w, h, p, t) => {
  g.clearRect(0, 0, w, h);
  const wide = w > 760; const u = wide ? h * 0.78 : Math.min(w * 0.92, h * 0.62); const ox = w / 2, oy = wide ? h * 0.96 : h * 0.66;
  const life = p * 1.5; const ripe = smooth((p - 0.42) / 0.42);
  g.globalAlpha = 1; g.globalCompositeOperation = "source-over"; g.lineCap = "round";
  const T = tree(); const sway = (y: number) => Math.sin(t * 0.5 + y * 3) * 0.006 * -y;
  for (let d = 0; d <= 8; d++) {
    g.lineWidth = Math.max(0.7, u * 0.03 * Math.pow(0.62, d)); g.strokeStyle = d < 3 ? "rgb(176,132,52)" : d < 6 ? "rgb(204,162,76)" : "rgb(232,198,118)"; g.beginPath();
    for (const b of T) {
      if (b.d !== d) continue; const k = clamp((life - b.at) / 0.16); if (k <= 0) continue;
      const x0 = b.x0 + sway(b.y0), x1 = b.x1 + sway(b.y1);
      g.moveTo(ox + x0 * u, oy + b.y0 * u);
      if (k >= 1) g.quadraticCurveTo(ox + b.cx * u, oy + b.cy * u, ox + x1 * u, oy + b.y1 * u);
      else g.lineTo(ox + (x0 + (x1 - x0) * k) * u, oy + (b.y0 + (b.y1 - b.y0) * k) * u);
    }
    g.stroke();
  }
  g.globalCompositeOperation = "lighter"; let i = 0;
  for (const b of T) {
    if (!b.end) continue; i++;
    const born = clamp((life - b.at - 0.1) / 0.2); if (born <= 0) continue;
    const beat = 0.75 + 0.25 * Math.sin(t * 1.3 + i * 1.7); const r = u * (0.011 + 0.03 * ripe * ((i * 37) % 10) / 10);
    light(g, ox + (b.x1 + sway(b.y1)) * u, oy + b.y1 * u, r * 1.5, born * (0.35 + 0.6 * ripe) * beat);
    if (i % 9 === 0 && ripe > 0.3) {   // плоды раздаются: часть света тихо опускается к зрителю
      const f = (t * 0.07 + (i % 97) / 97) % 1; light(g, ox + (b.x1 + Math.sin(f * 5 + i) * 0.03) * u, oy + (b.y1 + f * (0.1 - b.y1)) * u, u * 0.013, ripe * Math.sin(f * Math.PI) * 0.8);
    }
  }
  light(g, ox, oy - u * 0.55, u * 0.9, 0.1 * ripe);
  g.globalAlpha = 1; g.globalCompositeOperation = "source-over";
};

/* ── два океана: синий и золотой идут навстречу и смешиваются ── */
const drawOceans: Draw = (g, w, h, p, t) => {
  g.clearRect(0, 0, w, h);
  const small = w < 700; const cols = small ? 46 : 110, rows = small ? 34 : 36;
  const meet = smooth((p - 0.06) / 0.5), blend = smooth((p - 0.42) / 0.46); const top = h * 0.2, bot = h * 0.86;
  for (let r = 0; r < rows; r++) {
    const d = r / (rows - 1); const y0 = top + (bot - top) * Math.pow(d, 1.5); const sx = 0.62 + 0.9 * d; const q = (small ? 1.2 : 1.1) + 2 * d;
    for (let c = 0; c < cols; c++) {
      const u = (c / (cols - 1) - 0.5) * 2; const x = w / 2 + u * w * 0.6 * sx; if (x < -4 || x > w + 4) continue;
      const side = u < 0 ? -1 : 1; const gap = clamp((Math.abs(u) - (1 - meet) * 0.5) / 0.12); if (gap <= 0) continue;
      const a = Math.sin(u * 5 + d * 6 - t * 0.9), b = Math.sin(-u * 5 + d * 6 - t * 0.9);
      const own = side < 0 ? a : b; const both = (a + b) * 0.5; const z = own + (both - own) * blend;
      const crest = Math.exp(-Math.pow(u / 0.2, 2)) * meet * (1 - 0.5 * blend);
      const y = y0 - (z * 0.028 + crest * 0.085) * h * (0.4 + d);
      const mix = clamp(0.5 + u / (0.06 + 1.9 * blend) * 0.5 + (blend > 0 ? Math.sin(u * 9 + d * 11 + t * 0.6) * 0.34 * blend : 0));   // 0 — синий, 1 — золотой
      const pearl = blend * (1 - Math.abs(mix - 0.5) * 2) * 0.7 + crest * 0.45;
      const R = 74 + (244 - 74) * mix, G = 116 + (200 - 116) * mix, B = 246 + (92 - 246) * mix;
      const k = clamp(0.3 + 0.32 * (z + 1) * 0.5 + crest * 0.5 + 0.18 * blend) * Math.min(1, d * 3 + 0.14) * gap;
      g.fillStyle = `rgba(${(R + (255 - R) * pearl) | 0},${(G + (250 - G) * pearl) | 0},${(B + (236 - B) * pearl) | 0},${k.toFixed(2)})`;
      const s = q * (0.75 + 0.6 * k); g.fillRect(x - s / 2, y - s / 2, s, s);
    }
  }
  g.globalCompositeOperation = "lighter"; light(g, w / 2, h * 0.42, Math.min(w, h) * 0.6, 0.22 * blend); g.globalAlpha = 1; g.globalCompositeOperation = "source-over";
};

/* ── капля: падает, и свет заполняет один мир, второй, третий ── */
const drawDrop: Draw = (g, w, h, p, t) => {
  g.clearRect(0, 0, w, h);
  const rx = Math.min(w * 0.46, h * 0.5), ry = rx * 0.25; const cx = w / 2; const Y = [0.3, 0.47, 0.64].map((k) => k * h);
  const small = w < 700; const rings = small ? 17 : 22;
  g.globalCompositeOperation = "source-over";
  Y.forEach((cy, m) => {
    const fill = clamp((p - 0.2 - m * 0.23) / 0.24); const front = fill * 1.12;
    for (let r = 1; r <= rings; r++) {
      const k = r / rings; const n = Math.round(6 + k * (small ? 62 : 96));
      const on = k < front; const edge = Math.exp(-Math.pow((k - front) / 0.07, 2)) * (fill > 0 && fill < 1 ? 1 : 0);
      const wave = Math.sin(k * 26 - t * 3.2) * (on ? 1 : 0); const lift = (edge * 0.11 + wave * 0.013) * rx;
      const a = on ? 0.62 + 0.26 * wave : 0.2; const s = (small ? 1.5 : 1.9) * (on ? 1.15 : 0.9) + edge * 1.6;
      g.fillStyle = edge > 0.3 ? `rgba(255,246,214,${(0.5 + 0.5 * edge).toFixed(2)})` : on ? `rgba(240,204,108,${a.toFixed(2)})` : `rgba(126,134,168,${a})`;
      for (let i = 0; i < n; i++) { const f = (i / n) * TAU + m * 0.4 + r * 0.7 + t * 0.03; g.fillRect(cx + Math.cos(f) * rx * k - s / 2, cy + Math.sin(f) * ry * k - lift - s / 2, s, s); }
    }
  });
  g.globalCompositeOperation = "lighter";
  Y.forEach((cy, m) => {   // свет переливается через край в следующий мир
    if (m === 2) return; const run = clamp((p - 0.2 - m * 0.23 - 0.16) / 0.1); if (run <= 0) return;
    for (let i = 0; i < 26; i++) { const f = (i / 26) * Math.PI + 0.06; const fall = (t * 0.5 + (i * 0.37) % 1) % 1; light(g, cx + Math.cos(f) * rx * 0.99, cy + Math.sin(f) * ry + fall * (Y[m + 1] - cy) * 0.94, rx * 0.022, run * Math.sin(fall * Math.PI) * 0.75); }
  });
  const fall = clamp(p / 0.2); if (fall < 1) { const y = h * 0.02 + (Y[0] - h * 0.02) * fall * fall; light(g, cx, y, rx * 0.16, 1); light(g, cx, y - rx * 0.08, rx * 0.08, 0.6); light(g, cx, y - rx * 0.16, rx * 0.05, 0.35); }
  else light(g, cx, Y[0], rx * (0.2 + 0.5 * smooth((p - 0.2) / 0.3)), 0.4);
  g.globalAlpha = 1; g.globalCompositeOperation = "source-over";
};

/* ── гирлянда: 108 бусин, и каждая загорается с повторением Имени ── */
let bead: [HTMLCanvasElement, HTMLCanvasElement] | null = null;
function beads() {
  if (bead) return bead;
  const make = (a: string, b: string, c: string) => { const e = document.createElement("canvas"); e.width = e.height = 64; const g = e.getContext("2d"); if (g) { const f = g.createRadialGradient(24, 20, 2, 32, 32, 31); f.addColorStop(0, a); f.addColorStop(0.45, b); f.addColorStop(1, c); g.fillStyle = f; g.beginPath(); g.arc(32, 32, 31, 0, TAU); g.fill(); } return e; };
  return (bead = [make("rgb(122,96,62)", "rgb(74,54,32)", "rgb(26,18,10)"), make("rgb(255,248,220)", "rgb(240,196,88)", "rgb(146,98,20)")]);
}
const drawGarland: Draw = (g, w, h, p, t) => {
  g.clearRect(0, 0, w, h);
  const small = w < 700; const [dark, gold] = beads(); const rx = small ? w * 0.455 : Math.min(w * 0.4, h * 0.72), ry = small ? h * 0.36 : h * 0.4; const cx = w / 2, cy = h * 0.5;
  const len = Math.PI * (3 * (rx + ry) - Math.sqrt((3 * rx + ry) * (rx + 3 * ry))); const size = (len / 109) * 0.98; const lit = p * 1.12 * 108;
  // бусины стоят через равные промежутки, а не гуще на изгибах
  let f = Math.PI / 2 + p * 0.5; const gapA = TAU / 720; let run = 0, k = 0;
  g.globalCompositeOperation = "source-over";
  for (let s = 0; s < 760 && k < 109; s++) {
    const x = Math.cos(f) * rx, y = Math.sin(f) * ry;
    if (run <= 0) {
      const on = clamp(lit - k); const head = k === 0; const r = size * (head ? 0.86 : 0.5) * (1 + 0.12 * Math.exp(-Math.pow((lit - k) / 2.2, 2)));
      const wob = Math.sin(t * 0.8 + k * 0.4) * h * 0.0016;
      g.globalAlpha = 1; g.drawImage(on > 0.5 || head ? gold : dark, cx + x - r, cy + y - r + wob, r * 2, r * 2);
      run = size * (head ? 1.4 : 1); k++;
    }
    const nx = Math.cos(f + gapA) * rx, ny = Math.sin(f + gapA) * ry; run -= Math.hypot(nx - x, ny - y); f += gapA;
  }
  g.globalCompositeOperation = "lighter";
  const a = Math.PI / 2 + p * 0.5 + Math.min(1, lit / 108) * TAU; light(g, cx + Math.cos(a) * rx, cy + Math.sin(a) * ry, size * 3.4, lit < 109 ? 0.9 : 0);
  light(g, cx, cy, Math.max(rx, ry) * 1.2, 0.05 + 0.13 * smooth(p));
  g.globalAlpha = 1; g.globalCompositeOperation = "source-over";
};

/* ── Имя: звуковая волна собирается в слово «Кришна» ── */
let glyphs: { x: number; y: number; s: number }[] | null = null;
function letters() {
  if (glyphs) return glyphs;
  const c = document.createElement("canvas"); c.width = 640; c.height = 200; const g = c.getContext("2d", { willReadFrequently: true }); const all: { x: number; y: number; s: number }[] = [];
  if (g) {
    g.fillStyle = "rgb(255,255,255)"; g.textAlign = "center"; g.textBaseline = "middle"; g.font = "700 172px Georgia, 'Times New Roman', serif"; g.fillText("Кришна", 320, 104, 630);
    const d = g.getImageData(0, 0, 640, 200).data;
    for (let y = 0; y < 200; y += 4) for (let x = 0; x < 640; x += 4) if (d[(y * 640 + x) * 4 + 3] > 120) all.push({ x: (x - 320) / 320, y: (y - 100) / 320, s: 0 });
  }
  const rnd = seeded(16); all.forEach((q) => { q.s = rnd(); }); all.sort((a, b) => a.x - b.x || a.s - b.s);
  return (glyphs = all);
}
const drawName: Draw = (g, w, h, p, t) => {
  g.clearRect(0, 0, w, h);
  const L = letters(); const n = L.length; const half = Math.min(w * 0.45, 560), cx = w / 2, cy = h * (w > 760 ? 0.36 : 0.33); const dot = Math.max(1.5, half / 118);
  const shine = smooth((p - 0.66) / 0.22);
  g.globalCompositeOperation = "source-over";
  for (let i = 0; i < n; i++) {
    const q = L[i]; const u = (i / (n - 1) - 0.5) * 2; const k = smooth((p * 1.75 - 0.32 - (q.x + 1) * 0.22 - q.s * 0.12) / 0.42);
    const env = Math.pow(Math.cos(u * 1.45), 2); const band = (q.s - 0.5) * 2;
    const wy = (Math.sin(u * 13 - t * 3.4) * 0.6 + Math.sin(u * 29 + t * 2.3) * 0.28) * env * band * half * 0.42; const wx = u * w * 0.56;
    const arc = Math.sin(k * Math.PI) * (q.s - 0.5) * half * 0.5;
    const x = cx + wx + (q.x * half - wx) * k, y = cy + wy + (q.y * half - wy) * k + arc; const a = 0.4 + 0.5 * k + 0.1 * Math.sin(t * 2 + i);
    g.fillStyle = k > 0.96 && shine > 0.4 ? `rgba(255,236,172,${a.toFixed(2)})` : `rgba(${(168 + 76 * k) | 0},${(178 + 34 * k) | 0},${(214 - 92 * k) | 0},${a.toFixed(2)})`;
    g.fillRect(x - dot / 2, y - dot / 2, dot, dot);
  }
  g.globalCompositeOperation = "lighter"; light(g, cx, cy, half * 1.25, 0.26 * shine); g.globalAlpha = 1; g.globalCompositeOperation = "source-over";
};

/* ── Говардхан: холм из огней, над которым всходит свет ── */
let hill: Float32Array | null = null;
function slope() {
  if (hill) return hill;
  const rnd = seeded(7); const out: number[] = [];
  const peak = (x: number, z: number, px: number, pz: number, sx: number, sz: number, a: number) => a * Math.exp(-Math.pow((x - px) / sx, 2) - Math.pow((z - pz) / sz, 2));
  for (let i = 0; i < 4200; i++) {
    const x = (rnd() - 0.5) * 2.5, z = (rnd() - 0.5) * 1.3;
    const y = peak(x, z, -0.12, 0, 0.42, 0.34, 0.6) + peak(x, z, 0.5, 0.1, 0.34, 0.3, 0.38) + peak(x, z, -0.72, 0.06, 0.34, 0.3, 0.3) + Math.sin(x * 11 + z * 7) * 0.012 + Math.sin(x * 23 - z * 17) * 0.008;
    out.push(x, y, z, rnd());
  }
  return (hill = Float32Array.from(out));
}
const drawHill: Draw = (g, w, h, p, t) => {
  g.clearRect(0, 0, w, h);
  const H = slope(); const u = Math.min(w * 0.62, h * 0.62); const cx = w / 2, cy = h * (w > 760 ? 0.6 : 0.5); const a = -0.5 + smooth(p) * 1; const c = Math.cos(a), s = Math.sin(a);
  const rise = smooth((p - 0.04) / 0.5), dawn = smooth((p - 0.2) / 0.6); const small = w < 700;
  g.globalCompositeOperation = "lighter"; light(g, cx, cy - u * (0.1 + 0.62 * dawn), u * (0.7 + 0.6 * dawn), 0.75 * dawn); g.globalAlpha = 1; g.globalCompositeOperation = "source-over";
  for (let i = 0; i < H.length; i += small ? 8 : 4) {
    const x = H[i] * c - H[i + 2] * s, z = H[i] * s + H[i + 2] * c; const y = H[i + 1] * rise; const f = 1 / (1 + z * 0.32);
    const X = cx + x * u * f, Y = cy + (0.2 * f + z * 0.1 - y * f * 0.94) * u; if (X < 0 || X > w) continue;
    const hgt = clamp(H[i + 1] / 0.6); const tw = 0.7 + 0.3 * Math.sin(t * 1.4 + H[i + 3] * 40); const warm = clamp(hgt * 0.75 + dawn * 0.5 - 0.15);
    const k = clamp((0.28 + 0.5 * hgt * dawn + 0.22 * (1 - z)) * tw); const q = (small ? 1.7 : 1.9) * f * (0.8 + 0.5 * hgt);
    g.fillStyle = `rgba(${(78 + 170 * warm) | 0},${(138 + 72 * warm) | 0},${(104 + 8 * warm) | 0},${k.toFixed(2)})`; g.fillRect(X - q / 2, Y - q / 2, q, q);
  }
  g.globalCompositeOperation = "lighter";
  for (let i = 0; i < 18; i++) {   // слёзы: капли света опускаются на камень
    const f = (t * 0.16 + i / 18) % 1; const x = Math.sin(i * 12.9) * 0.62; light(g, cx + x * u * 0.9, cy - u * (0.95 - f * (0.62 + 0.2 * Math.abs(x))), u * 0.016, dawn * Math.sin(f * Math.PI) * 0.9);
  }
  g.globalAlpha = 1; g.globalCompositeOperation = "source-over";
};

/* ── десять тысяч лет: точка — год; сначала виден один огонь, потом весь простор впереди ── */
const drawYears: Draw = (g, w, h, p, t) => {
  g.clearRect(0, 0, w, h);
  const wide = w > h; const cols = wide ? 160 : 80, rows = Math.ceil(10000 / cols); const past = new Date().getFullYear() - 1486;
  const box = wide ? { x: w * 0.06, y: h * 0.13, w: w * 0.88 } : { x: w * 0.05, y: h * 0.1, w: w * 0.9 }; const cell = Math.min(box.w / cols, (h * (wide ? 0.44 : 0.5)) / rows); const left = (w - cell * cols) / 2;
  const back = smooth((p - 0.12) / 0.62); const zoom = Math.exp(Math.log(26) * (1 - back)); const fx = ((past - 0.5) % cols) * cell, fy = Math.floor(past / cols) * cell;
  const X = (x: number) => { const near = w / 2 + (x - fx) * zoom; return back >= 1 ? left + x : near + (left + x - near) * back; }; const Yy = (y: number) => { const near = h * 0.34 + (y - fy) * zoom; return back >= 1 ? box.y + y : near + (box.y + y - near) * back; };
  const s = Math.max(1, cell * 0.56 * Math.pow(zoom, 0.72));
  const paint = (from: number, to: number, style: string) => { g.fillStyle = style; for (let i = from; i < to; i++) { const x = X((i % cols + 0.5) * cell), y = Yy((Math.floor(i / cols) + 0.5) * cell); if (x < -s || x > w + s || y < -s || y > h * 0.66) continue; if (s > 3.4) { g.beginPath(); g.arc(x, y, s / 2, 0, TAU); g.fill(); } else g.fillRect(x - s / 2, y - s / 2, s, s); } };
  g.globalCompositeOperation = "source-over"; paint(past, 10000, `rgba(140,146,170,${(0.3 + 0.12 * back).toFixed(2)})`); paint(0, past, "rgb(244,208,112)");
  g.globalCompositeOperation = "lighter"; light(g, X(((past - 1) % cols + 0.5) * cell), Yy((Math.floor((past - 1) / cols) + 0.5) * cell), Math.max(9, s * 2.4) * (1 + 0.1 * Math.sin(t * 2.4)), 1); g.globalAlpha = 1; g.globalCompositeOperation = "source-over";
};

const SCENES = { tree: drawTree, oceans: drawOceans, drop: drawDrop, garland: drawGarland, name: drawName, hill: drawHill, years: drawYears };
export type VisionFx = keyof typeof SCENES;
export interface VisionPart { text: string; sign?: string | null; own?: boolean; key?: string }

/** Сцена: одна мысль на шаг. Одинокий стих идёт по предложениям, ссылка стоит всё время. */
export function Vision({ fx, parts, legend, source, lit }: { fx: VisionFx; parts: VisionPart[]; legend?: string; source: (sign: string) => ReactNode; lit: (text: string, key?: string) => ReactNode }) {
  const only = parts.length === 1 ? parts[0] : null;
  const lines = only ? (only.text.match(/[^.!?]+(?:[.!?]+[»“]*)+/g) ?? [only.text]).map((x) => x.trim()) : null;
  const n = lines ? lines.length : parts.length;
  return (
    <Pin len={2.4 + n * 0.7} steps={n} className={`mds-vision is-${fx}`}>
      <Canvas draw={SCENES[fx] ?? drawHill} className="mds-canvas-full" />
      <figure>
        <div className="mds-steps">
          {lines ? lines.map((x, k) => <blockquote key={k} {...step(k)} style={{ ...SCRIPTURE_VOICE, hyphens: "manual" }}>{typo(x)}</blockquote>)
            : parts.map((x, k) => (
              <div key={k} {...step(k)}>
                <blockquote className={x.own ? "own" : undefined} style={x.own ? undefined : { ...SCRIPTURE_VOICE, hyphens: "manual" }}>{lit(typo(x.text), x.key && typo(x.key))}</blockquote>
                {x.sign && (x.own ? <div className="mds-by">{x.sign}</div> : source(x.sign))}
              </div>
            ))}
        </div>
        {only?.sign && source(only.sign)}
        {legend && <small>{typo(legend)}</small>}
      </figure>
    </Pin>
  );
}

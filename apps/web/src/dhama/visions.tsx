/**
 * Живые сцены: слово и стих, которые видно. Каждая рисует ровно то, о чём сказано, и больше ничего:
 * дерево с ветвями и плодами, два океана, капля на три мира, гирлянда на 108 бусин, звук, собирающийся
 * в Имя, холм из света, десять тысяч лет по точке на год. Через страницу идёт красная нить: ожидание
 * мудрецов, скрытое воплощение, дхарма по всей земле, четыре сампрадаи в одной, все листья дерева вместе.
 * Лики и Божества здесь не рисуются.
 *
 * Все фигуры считаются один раз, на кадре только положение и свет. Текст — обычная вёрстка поверх:
 * нет холста или движение уменьшено — слова и ссылка на месте.
 */
import { easel } from "./gauge";
import { useEffect, useRef, type CSSProperties, type ReactNode } from "react";
import { mind, say } from "./dasa";
import { english, t as word } from "./lang";
import { LEAVES, plant, shoot, sprig } from "./flora";
import { WORLDS, drawJourney, dropPlates, plate } from "./ascent";
import mala from "./worlds/mala.webp"; import holyCut from "./worlds/holy.webp"; import diyaPlate from "./worlds/diya.webp"; import flameSheet from "./worlds/flame.webp";
import { film } from "./film"; import { drawPillars, drawSeed, drawVoyage } from "./gift";
import { Canvas, earth, Pin, calm, clamp, glow, smooth, stamp, step, type Draw, sky } from "./stage";
import { hotIn, typo, wholePlace } from "./canon";
import { twin } from "./ocean"; import { PLATES, flatPlate, streams } from "./plates"; import { ROUNDS, SHADES, rounds, type Shade } from "./shade";
import { SCRIPTURE_VOICE } from "../ui/voice";

/** Повторяемая случайность: фигура одинакова на каждом заходе. */
const seeded = (s: number) => () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
const TAU = Math.PI * 2;
const light = (g: CanvasRenderingContext2D, x: number, y: number, r: number, a = 1) => { if (a <= 0.01 || r <= 0) return; g.globalAlpha = a > 1 ? 1 : a; g.drawImage(glow(), x - r, y - r, r * 2, r * 2); };

const sheets = new Map<string, HTMLImageElement | null>();
/** Готовая картинка сцены: просится один раз; пока не пришла, сцена светит ореолом. */
const sprite = (src: string) => { const x = sheets.get(src); if (x !== undefined) return x; sheets.set(src, null); if (typeof Image === "undefined") return null; const im = new Image(); im.decoding = "async"; im.onload = () => { sheets.set(src, im); window.dispatchEvent(new Event("mds-flora")); }; im.onerror = () => { sheets.delete(src); }; im.src = src; return null; };

/** Ровный тёплый ореол для больших площадей: без белой сердцевины, которая на чёрном даёт серое пятно. */
let mist: HTMLCanvasElement | null = null;
function haze() {
  if (mist) return mist;
  mist = easel(); mist.width = mist.height = 256; const g = mist.getContext("2d");
  if (g) { const f = g.createRadialGradient(128, 128, 0, 128, 128, 128); for (let i = 0; i <= 12; i++) { const k = i / 12; f.addColorStop(k, `rgba(255,206,98,${(Math.pow(1 - k, 2.4)).toFixed(3)})`); } g.fillStyle = f; g.fillRect(0, 0, 256, 256); }
  return mist;
}
const aura = (g: CanvasRenderingContext2D, x: number, y: number, r: number, a: number) => { if (a <= 0.004 || r <= 0) return; g.globalAlpha = a > 1 ? 1 : a; g.drawImage(haze(), x - r, y - r, r * 2, r * 2); };

/* Красная нить: одна линия света, которая проходит через пять сцен о том, что Лила идёт сейчас. */
const RED = "rgb(232,58,44)", EMBER = "rgba(255,92,64,0.28)";
const thread = (g: CanvasRenderingContext2D, w: number, path: () => void) => {
  g.globalAlpha = 1; g.globalCompositeOperation = "lighter"; g.lineCap = g.lineJoin = "round";
  g.strokeStyle = EMBER; g.lineWidth = w * 4.2; g.beginPath(); path(); g.stroke();
  g.globalCompositeOperation = "source-over"; g.strokeStyle = RED; g.lineWidth = w; g.beginPath(); path(); g.stroke();
};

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
      const s = i / (n - 1) - 0.5;
      let to = a + s * open * 2 * (0.75 + rnd() * 0.5) + (rnd() - 0.5) * 0.24;
      to += (-Math.PI / 2 - to) * 0.15;   // ветви тянутся к свету
      grow(x1, y1, to, len * (0.7 + rnd() * 0.16), d + 1, at + 0.1 + rnd() * 0.02);
    }
  };
  grow(0, 0, -Math.PI / 2, 0.25, 0, 0);
  return (twigs = out);
}
/** Древо складывается из точек света, как холм Говардхан, который владельцу понравился. Слово владельца 28.12.2026 о прежнем:
 *  «Наляписто»: ни наклеенных листьев, ни россыпи цветов — ствол, ветви, лёгкая крона и несколько плодов любви. */
let motes: Float32Array | null = null, fruit: Twig[] = [], tall = 1, span = 1;
function canopy() {
  if (motes) return motes; const T = tree(), rnd = seeded(41), out: number[] = []; const put = (x: number, y: number, at: number, kind: number) => out.push(x, y, at, kind, rnd());
  for (const b of T) {
    const thick = 0.026 * Math.pow(0.6, b.d), n = Math.max(2, Math.round((b.d < 2 ? 300 : b.d < 4 ? 42 : b.d < 6 ? 9 : 2) * Math.hypot(b.x1 - b.x0, b.y1 - b.y0) / (b.d < 2 ? 0.25 : b.d < 4 ? 0.12 : 0.06)));
    for (let i = 0; i < n; i++) { const k = (i + rnd()) / n, j = 1 - k, o = (rnd() - 0.5) * 2 * thick * (b.d ? 1 : 1 + 0.7 * j * j); put(j * j * b.x0 + 2 * j * k * b.cx + k * k * b.x1 + o, j * j * b.y0 + 2 * j * k * b.cy + k * k * b.y1, b.at + 0.12 * k, b.d); }
    if (b.d >= 6 && rnd() < 0.55) for (let i = 0; i < 3; i++) { const a = rnd() * TAU, q = Math.sqrt(rnd()) * 0.06; put(b.x1 + Math.cos(a) * q, b.y1 + Math.sin(a) * q * 0.8, b.at + 0.18 + rnd() * 0.12, 9); }
  }
  tall = T.reduce((m, b) => Math.max(m, -b.y1), 0.1) + 0.05; span = T.reduce((m, b) => Math.max(m, Math.abs(b.x1)), 0.1) + 0.05; for (const b of T) if (b.d >= 5 && Math.abs(b.x1) < span * 0.78 && fruit.every((o) => Math.hypot(o.x1 - b.x1, o.y1 - b.y1) > 0.19)) fruit.push(b);
  return (motes = Float32Array.from(out));
}
const drawTree: Draw = (g, w, h, p, t) => {
  g.globalAlpha = 1; g.globalCompositeOperation = "source-over"; g.clearRect(0, 0, w, h);
  const M = canopy(), wide = w >= 735, oy = h * 0.6, u = Math.min((oy - Math.max(h * 0.11, 78)) / tall, (w * 0.46) / span), ox = w / 2; const life = 0.22 + p * 1.7, ripe = smooth((p - 0.34) / 0.4), q0 = wide ? 1.95 : 1.6;
  g.globalCompositeOperation = "lighter"; aura(g, ox, oy - u * tall * 0.6, u * 0.95, 0.12 + 0.3 * ripe); g.save(); g.translate(ox, oy); g.scale(1, 0.12); aura(g, 0, 0, u * 0.6, 0.4 * smooth(life / 0.5)); g.restore(); g.globalCompositeOperation = "source-over";
  for (let i = 0; i < M.length; i += 5) {
    const k = smooth((life - M[i + 2]) / 0.16); if (k <= 0) continue; const x = M[i], y = M[i + 1], d = M[i + 3], z = M[i + 4], leaf = d > 8; const sway = Math.sin(t * 0.5 + y * 2.6 + (leaf ? z * 4 : 0)) * (leaf ? 0.012 : 0.007) * -y; const tw = 0.74 + 0.26 * Math.sin(t * 1.5 + z * 40);
    const s = q0 * (leaf ? 0.8 + 0.9 * z : 1.05), warm = leaf ? clamp(0.15 + z * 0.5 + ripe * 0.5) : clamp(0.55 + 0.45 * z); g.fillStyle = leaf ? `rgba(${(108 + 147 * warm) | 0},${(182 + 44 * warm) | 0},${(112 + 34 * warm) | 0},${clamp(k * tw * (0.72 + 0.42 * z)).toFixed(2)})` : `rgba(${(176 + 78 * warm) | 0},${(124 + 84 * warm) | 0},${(62 + 72 * warm) | 0},${clamp(k * (0.66 + 0.42 * z)).toFixed(2)})`;
    g.fillRect(ox + (x + sway) * u - s / 2, oy + (y * (0.9 + 0.1 * k)) * u - s / 2, s, s);
  }
  g.globalCompositeOperation = "lighter"; fruit.forEach((b, i) => {   // плоды любви: свет некоторых тихо опускается к людям
    const o = smooth((ripe - (i % 7) * 0.09) / 0.4); if (o <= 0) return; const x = ox + b.x1 * u, y = oy + b.y1 * u; light(g, x, y, u * 0.05 * (0.6 + 0.4 * o), o * (0.8 + 0.2 * Math.sin(t * 1.3 + i * 1.7)));
    if (i % 2) return; const f = (t * 0.055 + i * 0.137) % 1; light(g, x + Math.sin(f * 4 + i) * u * 0.03, y + f * (oy - y), u * 0.014, o * Math.sin(f * Math.PI) * 0.9);
  });
  g.globalAlpha = 1; g.globalCompositeOperation = "source-over";
};

/* ── два океана: синий и золотой идут навстречу и смешиваются ── */
const drawOceans: Draw = (g, w, h, p, t) => {
  g.clearRect(0, 0, w, h);
  const small = w < 735; const cols = small ? 66 : 128, rows = small ? 48 : 44;
  const meet = smooth((p - 0.06) / 0.5), blend = smooth((p - 0.42) / 0.46); const top = h * 0.27, bot = h * 0.9;
  for (let r = 0; r < rows; r++) {
    const d = r / (rows - 1); const y0 = top + (bot - top) * Math.pow(d, 1.5); const sx = 0.62 + 0.9 * d; const q = (small ? 1.5 : 1.4) + 1.9 * d;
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
      const k = clamp(0.46 + 0.4 * (z + 1) * 0.5 + crest * 0.5 + 0.2 * blend) * Math.min(1, d * 3 + 0.2) * gap;
      g.fillStyle = `rgba(${(R + (255 - R) * pearl) | 0},${(G + (250 - G) * pearl) | 0},${(B + (236 - B) * pearl) | 0},${k.toFixed(2)})`;
      const s = q * (0.75 + 0.6 * k); g.fillRect(x - s / 2, y - s / 2, s, s);
    }
  }
  g.globalCompositeOperation = "lighter"; aura(g, w / 2, h * 0.42, Math.min(w, h) * 0.75, 0.34 * blend); g.globalAlpha = 1; g.globalCompositeOperation = "source-over";
};

/* ── капля нектара, которая затопляет три мира ── «Три мира не показаны» (снимок владельца 28.12.2026): высшие, средние и низшие
 * планеты стоят одна под другой с первого кадра; капля падает мимо них, и золотой нектар поднимается снизу и заполняет все три. */
const nectar = new Map<string, HTMLCanvasElement>();
function golden(src: string, im: HTMLCanvasElement) {   // тот же мир, но весь из золотого света
  let c = nectar.get(src); if (c) return c; c = easel(); c.width = c.height = 640; const g = c.getContext("2d"); if (!g) return c; g.drawImage(im, 0, 0, 640, 640); g.globalCompositeOperation = "color"; g.fillStyle = "rgb(238,152,52)"; g.fillRect(0, 0, 640, 640); g.globalCompositeOperation = "soft-light"; const f = g.createRadialGradient(270, 250, 20, 320, 320, 300); f.addColorStop(0, "rgb(255,246,214)"); f.addColorStop(1, "rgb(196,140,60)"); g.fillStyle = f; g.fillRect(0, 0, 640, 640); g.globalCompositeOperation = "destination-in"; g.drawImage(im, 0, 0, 640, 640); nectar.set(src, c); return c;
}
const drawDrop: Draw = (g, w, h, p, t) => {
  g.globalAlpha = 1; g.globalCompositeOperation = "source-over"; g.clearRect(0, 0, w, h); const wide = w >= 735, top = wide ? 58 : 56, bot = wide ? h - 14 : h * 0.62, box = bot - top, r = Math.min(box * 0.138, w * 0.17), under = wide && w * 0.665 + r * 1.42 + 190 > w, cx = under ? w * 0.71 : wide ? w * 0.665 : w * 0.38, gap = (box - r * 6) / 4, Y = [0, 1, 2].map((i) => top + gap + r + i * (r * 2 + gap)); const fall = clamp(p / 0.24), rise = smooth((p - 0.25) / 0.52), level = bot - gap * 0.2 - rise * (box + 10), end = smooth((p - 0.72) / 0.2);
  for (const s of DUST) { g.globalAlpha = 0.12 + 0.5 * s.b * s.b; g.fillStyle = "rgb(214,222,255)"; const z = 0.5 + s.b * 0.8, x = wide ? w * (0.44 + 0.56 * s.x) : s.x * w; g.beginPath(); g.arc(x, top + s.y * box, z, 0, TAU); g.fill(); }
  const edge = (x: number) => level + Math.sin(x * 0.03 + t * 1.5) * r * 0.035 + Math.sin(x * 0.071 - t * 2.1) * r * 0.018;
  if (rise > 0) { const wd = r * 4.4, f = g.createRadialGradient(0, 0, 0, 0, 0, wd); f.addColorStop(0, `rgba(226,150,44,${(0.3 * rise).toFixed(3)})`); f.addColorStop(1, "rgba(226,150,44,0)"); g.save(); g.beginPath(); g.moveTo(cx - wd, bot + 20); for (let x = cx - wd; x <= cx + wd; x += 8) g.lineTo(x, edge(x)); g.lineTo(cx + wd, bot + 20); g.closePath(); g.clip(); g.globalAlpha = 1; g.translate(cx, bot); g.scale(1, (box * 1.05) / wd); g.fillStyle = f; g.fillRect(-wd, -wd, wd * 2, wd * 2); g.restore(); }
  /* капля падает за мирами и освещает край каждого */
  if (fall > 0 && fall < 1) { const y = top - 10 + (bot - top) * Math.pow(fall, 1.7), R = r * 0.13; g.globalCompositeOperation = "lighter"; aura(g, cx, y, r * 1.7, 0.6); for (let i = 1; i < 14; i++) light(g, cx, y - i * r * 0.11, R * (1.5 - i * 0.09), 0.5 * (1 - i / 14)); light(g, cx, y, R * 3, 1); g.globalCompositeOperation = "source-over"; }
  [WORLDS.upper, WORLDS.middle, WORLDS.lower].forEach((src, i) => {
    const im = plate(src), y = Y[i], z = r * 1.32, full = smooth((y + r - level) / (r * 2)); g.globalCompositeOperation = "lighter"; aura(g, cx, y, r * (1.9 + 0.25 * end), 0.08 + 0.5 * full + 0.14 * end * (0.8 + 0.2 * Math.sin(t * 1.1 + i))); g.globalCompositeOperation = "source-over";
    if (im) {
      g.globalAlpha = 0.62; g.drawImage(im, cx - z, y - z, z * 2, z * 2);
      if (level < y + z) { g.save(); g.beginPath(); g.moveTo(cx - z, y + z); for (let x = cx - z; x <= cx + z + 5; x += 5) g.lineTo(x, Math.max(y - z, edge(x))); g.lineTo(cx + z + 5, y + z); g.closePath(); g.clip(); g.globalAlpha = 1; g.drawImage(golden(src, im), cx - z, y - z, z * 2, z * 2); g.restore(); }
    }
    g.globalAlpha = 0.78 + 0.22 * full; g.fillStyle = full > 0.5 ? "rgb(255,222,150)" : "rgb(208,212,224)"; g.textAlign = under ? "center" : "left"; g.textBaseline = "middle"; g.font = `600 ${wide ? 21 : 16}px ${face()}`; g.fillText(word(["Высшие планеты", "Средние планеты", "Низшие планеты"][i]), under ? cx : cx + r * 1.42, under ? y + r + gap * 0.5 : y);   // на iPad стоя имя мира под ним: сбоку ему нет места
  });
  if (rise > 0 && rise < 1) { g.globalCompositeOperation = "lighter"; const wd = r * 4.2; for (let i = 0; i <= 44; i++) { const u = i / 44 - 0.5, x = cx + u * 2 * wd; light(g, x, edge(x), r * 0.13, 0.5 * Math.pow(Math.cos(u * Math.PI), 1.5) * (0.7 + 0.3 * Math.sin(t * 3 + i * 1.9))); } }
  g.globalAlpha = 1; g.globalCompositeOperation = "source-over";
};
const DUST = (() => { const r = seeded(63); return Array.from({ length: 110 }, () => ({ x: r(), y: r(), b: r() })); })();
let facing = ""; const face = () => facing || (facing = (typeof document !== "undefined" && getComputedStyle(document.documentElement).getPropertyValue("--font-display")) || "system-ui, sans-serif");

/* ── гирлянда: 108 бусин, и каждая загорается с повторением Имени ── */
/** Чётки из туласи: шестнадцать поворотов одной точёной бусины под одним светом (tools/dhama/film/mala.py). Не нарисованы, а сняты в объёме:
 *  «Полностью руководствуйся опытом Apple.com», «Говардхан и глобус остаются, рисованное уходит» (владелец, 28.12.2026). */
const drawGarland: Draw = (g, w, h, p, t) => {
  g.globalAlpha = 1; g.globalCompositeOperation = "source-over"; g.clearRect(0, 0, w, h); const sheet = sprite(mala), cell = sheet ? sheet.naturalWidth / 4 : 0;
  const small = w < 735, cap = small ? 46 : 0, rx = small ? w / 2 - 34 : Math.min(w * 0.4, h * 0.72), ry = small ? (h - cap) / 2 - 34 : h * 0.41, cx = w / 2, cy = (h + cap) / 2;   // телефон: поля от краёв и от шапки одинаковые, сияние не обрезано
  const len = Math.PI * (3 * (rx + ry) - Math.sqrt((3 * rx + ry) * (rx + 3 * ry))), size = len / 108.75, lit = p * 1.12 * 108, HEAD = 1.5;
  // бусины стоят через равные промежутки, а не гуще на изгибах; круг замыкается ровно на головной бусине внизу
  let f = Math.PI / 2, k = 0, run = 0, hx = 0, hy = 0; const bit = TAU / 4320, all: [number, number, number, number][] = []; aura(g, cx, cy, Math.max(rx, ry) * 1.1, 0.05 + 0.13 * smooth(p));
  for (let s = 0; s < 4320 && k < 109; s++) {
    const x = Math.cos(f) * rx, y = Math.sin(f) * ry, nx = Math.cos(f + bit) * rx, ny = Math.sin(f + bit) * ry;
    if (run <= 0) { all.push([cx + x, cy + y, Math.atan2(ny - y, nx - x), k]); run += k === 0 || k === 108 ? size * (0.5 + HEAD / 2) : size; k++; }
    run -= Math.hypot(nx - x, ny - y); f += bit;
  }
  if (sheet) for (const [x, y, a, n] of all) {
    const on = n === 0 ? 1 : smooth(lit - n + 0.5), now = Math.exp(-Math.pow((lit - n) / 1.6, 2)), sway = Math.sin(t * 0.7 + n * 0.12) * h * 0.0012, r = (size / 1.13) * 0.8 * (n === 0 ? HEAD : 1) * (1 + 0.1 * now); const q = ((Math.round(a / (Math.PI / 16)) % 16) + 16) % 16, sx = (q % 4) * cell, sy = Math.floor(q / 4) * cell;
    g.globalCompositeOperation = "source-over"; g.globalAlpha = 0.3 + 0.7 * on; g.drawImage(sheet, sx, sy, cell, cell, x - r, y - r + sway, r * 2, r * 2); g.globalCompositeOperation = "lighter"; const warm = 0.22 * on + 0.75 * now; if (warm > 0.02) { g.globalAlpha = Math.min(1, warm); g.drawImage(sheet, sx, sy, cell, cell, x - r, y - r + sway, r * 2, r * 2); }
  }
  for (const [x, y, , n] of all) if (n <= lit) { hx = x; hy = y; }
  g.globalCompositeOperation = "lighter"; light(g, hx, hy, size * 3.4, lit < 109 ? 0.55 : 0); g.globalAlpha = 1; g.globalCompositeOperation = "source-over";
};

/* ── Святое имя: сначала звук, из него — надпись «Харе Кришна», а из неё открываются Они Сами ──
 * Слова владельца 28.12.2026: «Вначале звук, потом имя Кришны, а затем форма Его», «Криво вырезан Кришна. Лучше сделать надпись
 * Харе Кришна из вибрации и затем Радху и Кришну наших». Звук — десятки тонких струн; там, где проходит буква, струна
 * успокаивается и светится, и имя складывается из самой вибрации. Потом имя уходит в свет, и сквозь свет проступает
 * фотография Радхи и Кришны Махабхава Дхамы (5 октября 2026): не перерисована, убран только фон (tools/dhama/cut_out.py). */
const ROWS = 58, COLS = 260;
let sung: { key: string; on: Uint8Array; font: number; W: number; H: number; lines: string[] } | null = null;
/** Где на струнах лежат буквы: слово рисуется один раз на свой холст и читается по клеткам. */
function letters(W: number, two: boolean) {
  const en = english(), key = `${W | 0}${two}${en}`; if (sung?.key === key) return sung; const lines = en ? (two ? ["Hare", "Krishna"] : ["Hare Krishna"]) : two ? ["Харе", "Кришна"] : ["Харе Кришна"]; const c = easel(); const w = (c.width = 900); const g = c.getContext("2d", { willReadFrequently: true })!;
  const face = (n: number) => `400 ${n}px Georgia, "Times New Roman", serif`; g.font = face(100); const font = (100 * w * 0.985) / Math.max(...lines.map((x) => g.measureText(x).width)); const h = (c.height = Math.round(font * (two ? 2.02 : 1.16)));
  g.font = face(font); g.textAlign = "center"; g.textBaseline = "middle"; lines.forEach((x, i) => g.fillText(x, w / 2, font * (0.57 + i * 0.95)));
  const on = new Uint8Array(ROWS * COLS); const d = g.getImageData(0, 0, w, h).data; for (let r = 0; r < ROWS; r++) for (let k = 0; k < COLS; k++) on[r * COLS + k] = d[((Math.floor(((r + 0.5) / ROWS) * h) * w + Math.floor(((k + 0.5) / COLS) * w)) << 2) + 3] > 120 ? 1 : 0;
  return (sung = { key, on, font: (font * W) / w, W, H: (h * W) / w, lines });
}
const drawName: Draw = (g, w, h, p, t) => {
  g.globalAlpha = 1; g.globalCompositeOperation = "source-over"; g.clearRect(0, 0, w, h); const holy = sprite(holyCut); const wide = w >= 735 && window.innerWidth > window.innerHeight, q = p * 3.8; const cx = wide ? w * 0.7 : w / 2, W = wide ? Math.min(w * 0.4, 620) : w * 0.84, S = letters(W, true);
  const top = wide ? 58 : 60, low = wide ? h : h * 0.6, tall = wide ? (h - top) * 0.97 : low - top, fat = holy ? (tall * holy.naturalWidth) / holy.naturalHeight : 0, cy = wide ? h * 0.5 : (top + low) / 2;
  const K = smooth((q - 0.42) / 0.85), full = smooth((q - 1.02) / 0.5), F = smooth((q - 1.96) / 0.5), him = smooth((q - 2.04) / 0.66), amp = S.H * 0.2, step = S.H / ROWS, x0 = cx - W / 2, y0 = cy - S.H / 2;
  g.globalCompositeOperation = "lighter"; aura(g, cx, cy, W * (0.62 + 0.3 * F), 0.12 + 0.3 * K); aura(g, cx, cy, W * 0.95, 0.95 * Math.sin(Math.PI * clamp((q - 1.9) / 0.95))); g.globalCompositeOperation = "source-over";
  if (F < 1) {
    const live = 1 - F, reach = W * (wide ? 0.56 : 0.58); const env = (u: number) => Math.pow(Math.cos(clamp(Math.abs(u), 0, 1) * Math.PI * 0.5), 1.4);
    const sway = (u: number, r: number) => { const e = env(u); return (Math.sin(u * 8 - t * 2.4 + r * 0.05) * 0.62 + Math.sin(u * 17 + t * 1.9 - r * 0.09) * 0.27 + Math.sin(u * 31 - t * 3.7) * 0.11) * e; };
    const calm = 1 - K, ripple = 0.018 + 0.982 * calm; const Y = (u: number, r: number) => { const v = r / (ROWS - 1) - 0.5; return cy + v * S.H * (0.34 + 0.66 * K) * (calm * env(u) + K) + sway(u, r) * amp * ripple * (0.7 + 0.6 * Math.abs(v)); };
    const hue = g.createLinearGradient(cx - reach, 0, cx + reach, 0); hue.addColorStop(0, "rgba(150,176,255,0)"); hue.addColorStop(0.2, "rgb(160,184,255)"); hue.addColorStop(0.5, "rgb(255,236,190)"); hue.addColorStop(0.8, "rgb(160,184,255)"); hue.addColorStop(1, "rgba(150,176,255,0)");
    if (K < 0.995) { g.strokeStyle = hue; g.lineWidth = 1; g.globalAlpha = 0.5 * calm * live + 0.05; for (let r = 0; r < ROWS; r += 2) { g.beginPath(); for (let i = 0; i <= 120; i++) { const u = (i / 120 - 0.5) * 2; const x = cx + u * reach, y = Y(u, r); if (i) g.lineTo(x, y); else g.moveTo(x, y); } g.stroke(); } }
    const gold = g.createLinearGradient(0, y0, 0, y0 + S.H); gold.addColorStop(0, "rgb(255,246,214)"); gold.addColorStop(0.5, "rgb(248,216,136)"); gold.addColorStop(1, "rgb(214,160,72)");
    if (K > 0.02 && full < 1) {   // буква — это струны, которые здесь звучат в полный голос
      g.strokeStyle = gold; g.lineCap = "butt"; g.lineWidth = 0.8 + step * 0.72 * K; g.globalAlpha = smooth(K / 0.5) * (1 - full) * live; g.beginPath(); const uw = 2 / COLS, half = W / 2 / reach;
      for (let r = 0; r < ROWS; r++) { let pen = false; for (let k = 0; k <= COLS; k++) { const hit = k < COLS && S.on[r * COLS + k]; if (!hit && !pen) continue; const u = (k * uw - 1) * half, x = cx + u * reach, y = Y(u, r); if (!pen) { g.moveTo(x, y); pen = true; } else g.lineTo(x, y); if (!hit) pen = false; } }
      g.stroke();
    }
    if (full > 0) { g.fillStyle = gold; g.globalAlpha = full * live; g.textAlign = "center"; g.textBaseline = "middle"; g.font = `400 ${S.font}px Georgia, "Times New Roman", serif`; S.lines.forEach((x, i) => g.fillText(x, cx, y0 + S.font * (0.57 + i * 0.95) + Math.sin(t * 1.1 + i) * S.H * 0.004)); }
  }
  if (him > 0 && holy) { const z = 1.035 - 0.035 * him, H = tall * z, Wd = fat * z; g.globalAlpha = him; g.drawImage(holy, cx - Wd / 2, top - (H - tall) / 2, Wd, H); }
  const veil = Math.sin(Math.PI * clamp((q - 1.9) / 1.0)); if (veil > 0) { g.globalCompositeOperation = "lighter"; aura(g, cx, cy, W * 0.7, 0.5 * veil); }
  g.globalAlpha = 1; g.globalCompositeOperation = "source-over";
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
  const H = slope(), slim = w < 735 || h > w; const u = Math.min(w * (slim ? 0.8 : 0.5), h * 0.62); const cx = w / 2, cy = h * (w >= 735 ? 0.6 : 0.52); const a = -0.5 + smooth(p) * 1; const c = Math.cos(a), s = Math.sin(a);
  const rise = (slim ? 1.5 : 1) * (0.5 + 0.5 * smooth((p - 0.02) / 0.45)), dawn = smooth((p - 0.2) / 0.6); const small = w < 735;
  const mid = cx + u * 0.625 * c * (1 / (1 - 0.4 * s) - 1 / (1 + 0.4 * s));   // ближний склон в перспективе длиннее: сдвиг держит холм ровно посередине, под светом
  g.globalCompositeOperation = "lighter"; aura(g, cx, cy - u * (0.1 + 0.2 * dawn), u * (0.6 + 0.16 * dawn), 0.16 + 0.84 * dawn); g.globalAlpha = 1; g.globalCompositeOperation = "source-over";
  for (let i = 0; i < H.length; i += 4) {
    const x = H[i] * c - H[i + 2] * s, z = H[i] * s + H[i + 2] * c; const y = H[i + 1] * rise; const f = 1 / (1 + z * 0.32);
    const X = mid + x * u * f, Y = cy + (0.2 * f + z * 0.1 - y * f * 0.94) * u; if (X < 0 || X > w) continue;
    const hgt = clamp(H[i + 1] / 0.6); const tw = 0.7 + 0.3 * Math.sin(t * 1.4 + H[i + 3] * 40); const warm = clamp(hgt * 0.75 + dawn * 0.5 - 0.15);
    const k = clamp((0.66 + 0.5 * hgt * (0.5 + 0.5 * dawn) + 0.24 * (1 - z)) * tw); const q = (small ? 2 : 2.3) * f * (0.84 + 0.5 * hgt) * (H[i + 3] > 0.965 ? 1.7 : 1);
    g.fillStyle = `rgba(${(92 + 163 * warm) | 0},${(172 + 52 * warm) | 0},${(116 + 20 * warm) | 0},${k.toFixed(2)})`; g.fillRect(X - q / 2, Y - q / 2, q, q);
  }
  g.globalCompositeOperation = "lighter";
  for (let i = 0; i < 18; i++) {   // слёзы: капли света опускаются на камень
    const f = (t * 0.16 + i / 18) % 1; const x = Math.sin(i * 12.9) * 0.62; light(g, cx + x * u * 0.9, cy - u * (0.95 - f * (0.62 + 0.2 * Math.abs(x))), u * 0.016, dawn * Math.sin(f * Math.PI) * 0.9);
  }
  g.globalAlpha = 1; g.globalCompositeOperation = "source-over";
};

/* ── десять тысяч лет: точка — год; сначала виден один огонь, потом весь простор впереди ── */
const drawYears: Draw = (g, w, h, p, t) => {   // одна линия времени: сперва видны прошедшие годы, потом взгляд отходит, и видно, как мало прошло
  g.globalAlpha = 1; g.globalCompositeOperation = "source-over"; g.clearRect(0, 0, w, h); const big = w >= 735, m = big ? Math.max(w * 0.0625, (w - 1260) / 2) : 24, L = w - 2 * m, past = new Date().getFullYear() - 1486, k = smooth((p - 0.3) / 0.42), span = 640 * Math.pow(10000 / 640, k), X = (y: number) => m + (y / span) * L, y0 = h * (big ? 0.44 : 0.4), grow = smooth(p / 0.24), lit = X(past * grow);
  const face = (n: number, b: number) => `${b} ${n}px -apple-system, BlinkMacSystemFont, "SF Pro Display", "Inter", "Helvetica Neue", sans-serif`, year = (n: number) => { const s = Math.round(n), x = s >= 10000 ? (english() ? "10,000" : "10\u00a0000") : english() ? s.toLocaleString("en-US") : s >= 1000 ? `${Math.floor(s / 1000)}\u00a0${String(s % 1000).padStart(3, "0")}` : String(s); if (english()) return `${x} years`; const a = s % 100, c = s % 10; return `${x}\u00a0${a > 10 && a < 15 ? "лет" : c === 1 ? "год" : c > 1 && c < 5 ? "года" : "лет"}`; };
  g.lineCap = "round"; g.textBaseline = "alphabetic"; g.textAlign = "left"; g.strokeStyle = "rgb(66,66,69)"; g.lineWidth = 3; g.beginPath(); g.moveTo(m, y0); g.lineTo(m + L, y0); g.stroke();
  for (const [d, tall, a] of [[100, 8, 1 - smooth(k * 2.2)], [1000, 12, smooth((k - 0.35) / 0.4)]] as const) { if (a < 0.02) continue; g.globalAlpha = a; g.lineWidth = 1.5; g.strokeStyle = "rgb(110,110,115)"; g.beginPath(); for (let y = d; X(y) <= m + L + 1; y += d) { g.moveTo(X(y), y0 + 12); g.lineTo(X(y), y0 + 12 + tall); } g.stroke(); } g.globalAlpha = 1;
  const c = g.createLinearGradient(m, 0, Math.max(lit, m + 1), 0); c.addColorStop(0, "rgb(176,126,44)"); c.addColorStop(1, "rgb(255,220,132)"); g.strokeStyle = c; g.lineWidth = 5; g.beginPath(); g.moveTo(m, y0); g.lineTo(Math.max(lit, m + 0.1), y0); g.stroke(); g.globalCompositeOperation = "lighter"; const r = 46 + 4 * Math.sin(t * 1.6), s = glow(); g.drawImage(s, lit - r, y0 - r, r * 2, r * 2); g.globalCompositeOperation = "source-over"; g.fillStyle = "rgb(255,248,226)"; g.beginPath(); g.arc(lit, y0, 5, 0, TAU); g.fill();
  const size = big ? Math.min(120, w * 0.075) : Math.min(60, w * 0.148), show = k < 0.02 ? past * grow : past * Math.pow(10000 / past, k); g.fillStyle = "rgb(245,245,247)"; g.font = face(size, 600); if (big) g.textAlign = "center"; g.fillText(year(show), big ? w / 2 : m - size * 0.03, y0 - (big ? 58 : 44)); g.textAlign = "left";
  g.font = face(14, 400); g.fillStyle = "rgb(134,134,139)"; g.fillText("1486", m, y0 + 46); const now = String(1486 + past), at = Math.min(m + L - g.measureText(now).width, Math.max(m + 48, lit - g.measureText(now).width / 2)); g.globalAlpha = smooth((grow - 0.8) / 0.2); g.fillStyle = "rgb(244,214,122)"; g.fillText(now, at, y0 + 46); g.globalAlpha = 1; g.textAlign = "left";
};

/* ── мудрецы ждут: сотни огней сидят кругом, нить нисходит в середину, и они зажигаются один за другим ── */
let seats: { a: number; k: number; j: number }[] | null = null;
const drawWait: Draw = (g, w, h, p, t) => {
  g.clearRect(0, 0, w, h);
  if (!seats) { seats = []; const rnd = seeded(41); for (let r = 1; r <= 8; r++) { const n = 10 + r * 9; for (let i = 0; i < n; i++) seats.push({ a: ((i + (r % 2) * 0.5) / n) * TAU, k: 0.16 + (r / 8) * 0.84, j: rnd() }); } }
  const rx = Math.min(w * 0.48, h * 0.56), ry = rx * 0.4; const cx = w / 2, cy = h * (w >= 735 ? 0.42 : 0.4);
  const come = smooth(p / 0.34), reach = clamp((p - 0.3) / 0.52) * 1.15; const top = -h * 0.05; const y1 = top + (cy - top) * come;
  g.globalCompositeOperation = "lighter"; aura(g, cx, cy, rx * 1.05, 0.34 * smooth(reach));
  g.lineWidth = 1;
  for (const s of seats) {   // от сердца круга к каждому тянется своя тонкая нить
    const on = clamp((reach - s.k) / 0.1); if (on <= 0) continue; const x = cx + Math.cos(s.a) * rx * s.k, y = cy + Math.sin(s.a) * ry * s.k;
    g.globalAlpha = 0.2 * on; g.strokeStyle = RED; g.beginPath(); g.moveTo(cx, cy); g.quadraticCurveTo((cx + x) / 2, (cy + y) / 2 - rx * 0.2 * s.k, x, y); g.stroke();
  }
  for (const s of seats) {
    const on = clamp((reach - s.k) / 0.1); const x = cx + Math.cos(s.a) * rx * s.k, y = cy + Math.sin(s.a) * ry * s.k; const near = 0.75 + 0.35 * Math.sin(s.a);
    const beat = 0.82 + 0.18 * Math.sin(t * (1.1 + s.j) + s.j * 30); const r = rx * 0.013 * near;
    g.globalCompositeOperation = "source-over"; g.globalAlpha = (0.62 + 0.3 * on) * beat; g.fillStyle = on > 0.5 ? "rgb(255,226,152)" : "rgb(150,160,198)"; g.beginPath(); g.ellipse(x, y - r * 0.6, r * 0.72, r * 1.15, 0, 0, TAU); g.fill();
    g.globalCompositeOperation = "lighter"; light(g, x, y - r, r * 4.2, on * 0.5 * beat);
  }
  thread(g, Math.max(1.6, rx * 0.007), () => { g.moveTo(cx, top); for (let i = 1; i <= 24; i++) { const k = i / 24; g.lineTo(cx + Math.sin(k * 7 - t * 0.9) * rx * 0.03 * (1 - k * come), top + (y1 - top) * k); } });
  g.globalCompositeOperation = "lighter"; light(g, cx, y1, rx * (0.09 + 0.1 * smooth((p - 0.3) / 0.3)), 1); g.globalAlpha = 1; g.globalCompositeOperation = "source-over";
};

/* ── скрытое воплощение: тёмный круг закрыл солнце, и вокруг него проступает золотая корона; красная кайма — нить ── */
let rays: { a: number; l: number; b: number }[] | null = null;
const drawHidden: Draw = (g, w, h, p, t) => {
  g.clearRect(0, 0, w, h);
  if (!rays) { rays = []; const rnd = seeded(77); for (let i = 0; i < 340; i++) rays.push({ a: rnd() * TAU, l: 0.25 + Math.pow(rnd(), 2.2) * 1.15, b: rnd() }); }
  const R = Math.min(w * 0.25, h * 0.17), cx = w / 2, cy = h * (w >= 735 ? 0.4 : 0.36); const crown = smooth((p - 0.24) / 0.46), hem = clamp(p / 0.3), jewel = smooth((p - 0.66) / 0.14);
  g.globalCompositeOperation = "lighter";
  const blue = g.createRadialGradient(cx, cy, R * 0.9, cx, cy, R * 2); const bl = 0.34 * (1 - 0.7 * crown); blue.addColorStop(0, `rgba(84,118,246,${bl.toFixed(3)})`); blue.addColorStop(1, "rgba(30,50,160,0)"); g.fillStyle = blue; g.fillRect(0, 0, w, h);
  aura(g, cx, cy, R * (1.5 + 2.5 * crown), 0.95 * crown);
  for (const r of rays) {
    const l = R * r.l * crown * (0.92 + 0.08 * Math.sin(t * (0.5 + r.b) + r.b * 40)); if (l < 1) continue; const a = r.a + Math.sin(t * 0.13 + r.b * 9) * 0.02; const c = Math.cos(a), s = Math.sin(a);
    g.globalAlpha = (0.1 + 0.32 * r.b) * crown; g.strokeStyle = "rgb(255,222,150)"; g.lineWidth = R * (0.006 + 0.012 * r.b); g.beginPath(); g.moveTo(cx + c * R * 0.98, cy + s * R * 0.98); g.quadraticCurveTo(cx + c * (R + l * 0.6) - s * l * 0.07, cy + s * (R + l * 0.6) + c * l * 0.07, cx + c * (R + l), cy + s * (R + l)); g.stroke();
  }
  g.globalAlpha = 1; g.globalCompositeOperation = "source-over"; g.fillStyle = "rgb(0,0,0)"; g.beginPath(); g.arc(cx, cy, R, 0, TAU); g.fill();
  const lw = Math.max(1.6, R * 0.016); const down = clamp(hem / 0.4), round = clamp((hem - 0.4) / 0.6);
  thread(g, lw, () => { g.moveTo(cx, -10); g.lineTo(cx, -10 + (cy - R + 10) * down); if (round > 0) { g.arc(cx, cy, R, -Math.PI / 2, -Math.PI / 2 + TAU * round); } });
  if (jewel > 0) { g.globalCompositeOperation = "lighter"; const a = -0.72; light(g, cx + Math.cos(a) * R, cy + Math.sin(a) * R, R * 0.75 * jewel * (1 + 0.04 * Math.sin(t * 2)), 1); light(g, cx + Math.cos(a) * R, cy + Math.sin(a) * R, R * 0.28 * jewel, 1); }
  g.globalAlpha = 1; g.globalCompositeOperation = "source-over";
};

/* ── дхарма по всей земле: свет уходит за край планеты, а огни загораются по ней от одного места. Дважды: синий, потом золотой ── */
let lamps: { a: number; d: number; b: number }[] | null = null;
const drawDharma: Draw = (g, w, h, p, t) => {
  g.clearRect(0, 0, w, h);
  if (!lamps) { lamps = []; const rnd = seeded(19); for (let i = 0; i < 620; i++) lamps.push({ a: (rnd() - 0.5) * 2, d: Math.pow(rnd(), 1.5), b: rnd() }); }
  const wide = w >= 735; const R = wide ? w * 0.78 : w * 1.02, cx = w / 2, crest = h * (wide ? 0.34 : 0.33), cy = crest + R; const half = Math.asin(Math.min(1, (w * 0.56) / R));
  const one = clamp(p / 0.44), two = clamp((p - 0.5) / 0.44);
  const go = (k: number) => smooth(k / 0.36), run = (k: number) => clamp((k - 0.3) / 0.62) * 1.25; const a1 = -0.34 * half, a2 = 0.34 * half;
  const body = g.createLinearGradient(0, crest, 0, crest + h * 0.34); body.addColorStop(0, "rgb(20,23,38)"); body.addColorStop(1, "rgb(0,0,0)");
  const sun = (k: number, a: number, gold: boolean) => {
    if (k <= 0 || go(k) >= 1) return; const s = go(k); const x = cx + Math.sin(a) * R, y0 = h * 0.12, y1 = cy - Math.cos(a) * R + R * 0.03; const y = y0 + (y1 - y0) * s; const r = Math.min(w, h) * 0.1;
    g.globalCompositeOperation = "lighter"; g.globalAlpha = clamp(k / 0.05);
    if (gold) { aura(g, x, y, r * 2.4, 0.7); light(g, x, y, r, 1); } else { const f = g.createRadialGradient(x, y, 0, x, y, r * 2); f.addColorStop(0, "rgba(236,241,255,1)"); f.addColorStop(0.1, "rgba(150,176,255,0.85)"); f.addColorStop(0.36, "rgba(72,104,238,0.26)"); f.addColorStop(1, "rgba(40,66,200,0)"); g.fillStyle = f; g.fillRect(x - r * 2, y - r * 2, r * 4, r * 4); }
    g.globalAlpha = 1; g.globalCompositeOperation = "source-over";
  };
  sun(one, a1, false); sun(two, a2, true);
  const day = Math.max(smooth(run(one)) * 0.55, smooth(run(two)));   // кромка воздуха светлеет вместе с огнями
  const rim = g.createRadialGradient(cx, cy, R * 0.985, cx, cy, R * 1.09); const gold = smooth(run(two)); const tone = `${(96 + 154 * gold) | 0},${(130 + 74 * gold) | 0},${(246 - 138 * gold) | 0}`;
  rim.addColorStop(0, `rgba(${tone},0)`); rim.addColorStop(0.15, `rgba(${tone},${(0.26 + 0.3 * day).toFixed(3)})`); rim.addColorStop(1, `rgba(${tone},0)`); g.fillStyle = rim; g.fillRect(0, 0, w, h);
  g.fillStyle = body; g.beginPath(); g.arc(cx, cy, R, 0, TAU); g.fill();
  g.globalCompositeOperation = "lighter";
  for (const s of lamps) {
    const a = s.a * half; const d = R * (0.012 + s.d * 0.3); const x = cx + Math.sin(a) * (R - d), y = cy - Math.cos(a) * (R - d); if (y > h * 0.72) continue;
    const q1 = clamp((run(one) - Math.abs(a - a1) / (half * 1.34) - s.d * 0.12) / 0.08), q2 = clamp((run(two) - Math.abs(a - a2) / (half * 1.34) - s.d * 0.12) / 0.08); if (q1 <= 0 && q2 <= 0) { g.globalAlpha = 0.34 * (0.5 + 0.5 * s.b); g.fillStyle = "rgb(126,138,180)"; g.fillRect(x - 0.8, y - 0.8, 1.6, 1.6); continue; }   // ждущие огни видны с самого начала
    const tw = 0.7 + 0.3 * Math.sin(t * (0.8 + s.b) + s.b * 50); const sz = (wide ? 2.1 : 1.8) * (0.8 + s.b * 0.7);
    g.globalAlpha = (q2 > 0 ? 0.9 : 0.75) * Math.max(q1, q2) * tw; g.fillStyle = q2 > 0.5 ? "rgb(255,212,118)" : "rgb(140,166,255)"; g.fillRect(x - sz / 2, y - sz / 2, sz, sz); if (s.b > 0.72) light(g, x, y, sz * 4, q2 * 0.7 * tw);
  }
  const span1 = clamp(run(one)), span2 = clamp(run(two)); const at = (a: number) => a - Math.PI / 2;
  if (span2 > 0) thread(g, wide ? 2.4 : 1.9, () => { g.arc(cx, cy, R, at(Math.max(-half * 1.1, a2 - half * 1.6 * span2)), at(Math.min(half * 1.1, a2 + half * 1.6 * span2))); });
  else if (span1 > 0) thread(g, wide ? 2 : 1.6, () => { g.arc(cx, cy, R, at(Math.max(-half * 1.1, a1 - half * 1.6 * span1)), at(Math.min(half * 1.1, a1 + half * 1.6 * span1))); });
  g.globalAlpha = 1; g.globalCompositeOperation = "source-over";
};

/* ── четыре сампрадаи: четыре нити сходятся, свиваются и дальше идут одной ── */
const HUES = ["214,226,255", "255,196,96", "246,150,170", "150,214,190"];
const silk = (g: CanvasRenderingContext2D, pts: [number, number][]) => { g.beginPath(); g.moveTo(pts[0][0], pts[0][1]); for (let k = 1; k < pts.length - 1; k++) g.quadraticCurveTo(pts[k][0], pts[k][1], (pts[k][0] + pts[k + 1][0]) / 2, (pts[k][1] + pts[k + 1][1]) / 2); };
/** Четыре реки света из тонких шёлковых нитей сходятся в одну золотую. Нить гладкая, концов у неё не видно. */
const drawBraid: Draw = (g, w, h, p, t) => {
  g.globalAlpha = 1; g.globalCompositeOperation = "source-over"; g.clearRect(0, 0, w, h);
  const wide = w >= 735, cx = w / 2, top = -h * 0.04, knot = h * (wide ? 0.4 : 0.4), end = h * (wide ? 0.9 : 0.8), m = Math.min(w, h), n = 40; const step = p * 6, one = smooth((p - 0.72) / 0.18); g.lineCap = g.lineJoin = "round";
  g.globalCompositeOperation = "lighter"; aura(g, cx, knot, m * (0.42 + 0.06 * one), 0.12 + 0.42 * one);
  for (let i = 0; i < 4; i++) {
    const hot = Math.max(0, 1 - Math.abs(step - 1.5 - i) / 0.85), on = Math.max(0.5 + 0.16 * smooth((step - 1 - i) / 0.5), 0.5 + 0.5 * smooth(hot), one * 0.9); const x0 = w * (wide ? 0.16 + 0.68 * (i / 3) : 0.05 + 0.9 * (i / 3)), band = m * (0.15 + 0.05 * hot);
    const at = (y: number, f: number): number => { const s = smooth((y - top) / (knot - top)), a = smooth((y - knot * 0.8) / (knot * 0.36)); const tw = a * m * (0.052 - 0.026 * smooth((y - knot) / (end - knot))); return x0 + (cx - x0) * s + Math.sin((y / h) * 9 - t * 0.42 + i * 1.571) * tw + f * band * (1 - 0.84 * s) + Math.sin((y / h) * 7.5 + f * 4.2 + t * 0.55 + i * 2.1) * band * (0.2 - 0.13 * s) + Math.sin((y / h) * 3 + t * 0.3 + i) * m * 0.012 * (1 - s); };
    const [r0, g0, b0] = HUES[i].split(",").map(Number); const mix = (k: number, a: number) => `rgba(${Math.round(r0 + (255 - r0) * k)},${Math.round(g0 + (206 - g0) * k)},${Math.round(b0 + (118 - b0) * k)},${a.toFixed(3)})`;
    const ink = (a: number) => { const q = g.createLinearGradient(0, top, 0, end); q.addColorStop(0, mix(one * 0.35, a * 0.5)); q.addColorStop(0.3, mix(one * 0.45, a)); q.addColorStop((knot - top) / (end - top), mix(0.35 + 0.65 * one, a)); q.addColorStop(0.74, mix(0.8 + 0.2 * one, a * (0.42 + 0.58 * one))); q.addColorStop(1, mix(1, 0)); return q; };
    const path = (f: number) => Array.from({ length: n + 1 }, (_, k): [number, number] => { const y = top + (end - top) * (k / n); return [at(y, f), y]; });
    g.strokeStyle = ink(0.05 * on); for (const [f, lw] of [[0, 0.9], [0, 0.45]] as const) { g.lineWidth = band * lw; silk(g, path(f)); g.stroke(); }
    const dim = ink(0.42 * on), lit = ink(0.95 * on); for (let j = 0; j < 9; j++) { const f = (j - 4) / 8; const core = j === 4 || j === 1 || j === 6; g.strokeStyle = core ? lit : dim; g.lineWidth = core ? 1.5 + 0.7 * hot : 0.9; silk(g, path(f)); g.stroke(); }
    for (let j = 0; j < 4; j++) { const u = (t * 0.05 + j * 0.25 + i * 0.09) % 1, y = top + (end - top) * u; light(g, at(y, (j - 1.5) / 5), y, m * (0.012 + 0.012 * on), on * Math.sin(u * Math.PI)); }
  }
  light(g, cx, knot, m * (0.1 + 0.09 * one), 0.25 + 0.65 * one);
  g.globalAlpha = 1; g.globalCompositeOperation = "source-over";
};

/* ── все листья одного дерева: разрозненные листья слетаются на ветви одного живого древа, и нить соединяет их от корня ──
 * Древо стоит целиком: ствол, все ветви и крона, вокруг него воздух. Ствол с ветвями рисуется один раз на свой холст. */
interface Limb { P: number[]; d: number; w0: number; w1: number; at: number; len: number; up: number }
interface Leafy { x: number; y: number; a: number; s: number; b: number; f: number; sx: number; sy: number; near: number }
let oak: { limbs: Limb[]; leaf: Leafy[]; tips: number[][]; x: number; y: number } | null = null, bark: { key: string; c: HTMLCanvasElement } | null = null;
function grown() {
  if (oak) return oak; const limbs: Limb[] = [], leaf: Leafy[] = [], tips: number[][] = [], rnd = seeded(1790);   /* зерно выбрано перебором: крона ровная с обеих сторон */
  const grow = (x: number, y: number, a: number, len: number, w0: number, d: number, at: number, up: number) => {
    const P: number[] = [], n = 9, turn = (rnd() - 0.5) * (d ? 0.5 : 0.12); let X = x, Y = y, A = a; const w1 = w0 * (d ? 0.62 : 0.66);
    for (let i = 0; i <= n; i++) { P.push(X, Y); A += turn / n + (d ? (-Math.PI / 2 - A) * (d === 1 ? 0.035 : 0.026) : 0); X += (Math.cos(A) * len) / n; Y += (Math.sin(A) * len) / n; } const ex = P[n * 2], ey = P[n * 2 + 1]; const me = limbs.push({ P, d, w0, w1, at, len, up }) - 1;
    if (d >= 3) { const c = d === 3 ? 3 : 6; for (let i = 0; i < c; i++) { const k = 0.25 + (0.8 * (i + rnd() * 0.6)) / c, j = Math.min(n - 1, Math.floor(k * n)); const side = i % 2 ? 1 : -1; leaf.push({ x: P[j * 2], y: P[j * 2 + 1], a: A + side * (0.5 + rnd() * 0.9), s: 0.046 + 0.03 * rnd(), b: rnd(), f: rnd(), sx: rnd() * 1.16 - 0.08, sy: rnd() * 0.96 - 0.06, near: rnd() }); } }
    if (d >= 5) { tips.push([ex, ey]); return; }
    const kids = d === 0 ? 5 : d < 3 ? (rnd() < 0.6 ? 3 : 2) : 2, open = d === 0 ? 1 : d === 1 ? 0.62 : 0.56;
    for (let i = 0; i < kids; i++) { const s = kids > 1 ? i / (kids - 1) - 0.5 : 0; const k = d === 0 ? n - (i === 0 || i === kids - 1 ? 2 : 0) : n; grow(P[k * 2], P[k * 2 + 1], A + s * open * 2 + (rnd() - 0.5) * 0.2, len * (d === 0 ? 0.74 : 0.76 + rnd() * 0.12), w1 * (d === 0 ? 0.66 : 0.8), d + 1, at + len, me); }
  };
  grow(0, 0, -Math.PI / 2 + 0.02, 0.3, 0.085, 0, 0, -1); const x = leaf.reduce((m, l) => Math.max(m, Math.abs(l.x)), 0) + 0.07, y = leaf.reduce((m, l) => Math.max(m, -l.y), 0) + 0.07; leaf.sort((p, q) => p.near - q.near);
  return (oak = { limbs, leaf, tips, x, y });
}
function trunk(u: number, d: number) {
  const key = `${u | 0}x${d}`; if (bark?.key === key) return bark.c; const T = grown(), c = easel(); c.width = Math.ceil((T.x * 2 + 0.1) * u * d); c.height = Math.ceil((T.y + 0.16) * u * d); const g = c.getContext("2d")!; g.setTransform(u * d, 0, 0, u * d, c.width / 2, (T.y + 0.05) * u * d);
  const tone: [string, string, string] = ["rgb(44,30,20)", "rgb(112,80,52)", "rgb(186,146,100)"];
  for (const [a, l] of [[2.5, 0.16], [0.62, 0.17], [2.95, 0.12], [0.2, 0.13], [1.5, 0.05]]) shoot(g, [0, -0.05, Math.cos(a) * l * 0.4, Math.sin(a) * l * 0.18 - 0.012, Math.cos(a) * l * 0.75, Math.sin(a) * l * 0.32, Math.cos(a) * l, Math.sin(a) * l * 0.4 + 0.004], (i, n) => 0.05 * (1 - (0.86 * i) / (n - 1)), tone);   // корни
  for (const b of [...T.limbs].sort((p, q) => q.d - p.d)) shoot(g, b.P, (i, n) => { const k = i / (n - 1); return (b.w0 + (b.w1 - b.w0) * k) * (b.d ? 1 : 1 + 0.55 * Math.pow(1 - k, 4)); }, tone);
  bark = { key, c }; return c;
}
const drawOne: Draw = (g, w, h, p, t) => {
  g.globalAlpha = 1; g.globalCompositeOperation = "source-over"; g.clearRect(0, 0, w, h); const T = grown(), low = h * 0.572, crown = Math.max(62, h * 0.075), u = Math.min((low - crown) / T.y, (w * 0.485) / T.x), oy = w < 735 ? (low + crown + u * T.y) / 2 : low, ox = w / 2; const warm = smooth((p - 0.46) / 0.36), stand = smooth((p + 0.06) / 0.2);
  g.globalCompositeOperation = "lighter"; aura(g, ox, oy - u * T.y * 0.6, u * 1.12, 0.16 + 0.42 * warm); g.save(); g.translate(ox, oy); g.scale(1, 0.13); aura(g, 0, 0, u * 0.62, 0.34 + 0.4 * warm); g.restore(); g.globalCompositeOperation = "source-over";
  const d = Math.min(2, window.devicePixelRatio || 1), c = trunk(u, d); g.globalAlpha = 0.42 + 0.58 * stand; g.drawImage(c, ox - c.width / d / 2, oy - (T.y + 0.05) * u, c.width / d, c.height / d); g.globalAlpha = 1;
  const wind = clamp((p - 0.4) / 0.44), far = 1.35 * wind;   // нить поднимается от корня и расходится по всем ветвям
  const leafs = (from: number, to: number) => { for (let i = Math.floor(T.leaf.length * from); i < T.leaf.length * to; i++) {
    const l = T.leaf[i], k = smooth((p * 1.7 + 0.04 - l.b * 0.5) / 0.46), S = l.s * u * (0.86 + 0.14 * k); const sway = Math.sin(t * 0.6 + l.x * 5 + l.b * 5) * 0.006 * (0.5 - l.y), X1 = ox + (l.x + sway) * u, Y1 = oy + l.y * u; const X0 = l.sx * w + Math.sin(t * 0.4 + l.b * 20) * 10, Y0 = l.sy * oy + Math.cos(t * 0.33 + l.b * 30) * 9, arc = Math.sin(k * Math.PI);
    const x = X0 + (X1 - X0) * k + arc * (l.f - 0.5) * w * 0.05, y = Y0 + (Y1 - Y0) * k - arc * h * 0.05; const a = l.a + (1 - k) * (t * 0.35 * (l.f > 0.5 ? 1 : -1) + l.f * 6) + Math.sin(t * 0.8 + l.b * 30) * 0.06, dim = (0.5 + 0.5 * l.near) * clamp((y - 34) / 50) * (0.62 + 0.38 * k); if (dim < 0.02) continue;
    sprig(g, l.f < 0.14 ? "young" : LEAVES[Math.floor(l.f * 2.99)], x, y, S, a, dim, (0.7 + 0.3 * Math.sin(l.b * 9 + t * 0.4 * (1.4 - k))) * (l.b > 0.5 ? 1 : -1));
  } };
  leafs(0, 0.55);
  if (wind > 0) thread(g, Math.max(1.1, u * 0.0036), () => { for (const b of T.limbs) { if (b.d > 3) continue; const k = clamp((far - b.at) / b.len); if (k <= 0) continue; const n = b.P.length / 2 - 1, m = Math.max(1, Math.ceil(n * k)); g.moveTo(ox + b.P[0] * u, oy + b.P[1] * u); for (let i = 1; i <= m; i++) { const f = i === m ? n * k - (m - 1) : 1; g.lineTo(ox + (b.P[i * 2 - 2] + (b.P[i * 2] - b.P[i * 2 - 2]) * f) * u, oy + (b.P[i * 2 - 1] + (b.P[i * 2 + 1] - b.P[i * 2 - 1]) * f) * u); } } });
  g.globalAlpha = 1; g.globalCompositeOperation = "source-over"; leafs(0.55, 1);
  g.globalCompositeOperation = "lighter"; T.tips.forEach(([x, y], i) => { if (i % 9) return; const o = smooth((p - 0.6 - ((i / 9) % 8) * 0.02) / 0.2); if (o > 0) light(g, ox + x * u, oy + y * u, u * 0.036 * (0.7 + 0.3 * o), o * (0.72 + 0.28 * Math.sin(t * 1.2 + i))); });
  g.globalAlpha = 1; g.globalCompositeOperation = "source-over";
};

/* ── светильники: от одного огня загораются остальные, и нить света связывает каждого с тем, от кого он принял огонь ── */
/** Огонь и светильник посчитаны заранее (tools/dhama/fire.py): 32 кадра одного дыхания пламени, замкнутых в кольцо, и латунная чаша с гхи.
 *  У каждого огня свой ход и своя фаза, соседние кадры перетекают один в другой, а свет на чаше дышит вместе с пламенем. */
const FW = 144, FH = 320;
const burn = (g: CanvasRenderingContext2D, x: number, y: number, H: number, t: number, id: number, a: number) => {
  const s = sprite(flameSheet); if (!s || a <= 0.01) return; const pace = 0.52 + 0.07 * Math.sin(id * 5.1), f = (((t * pace + 0.05 * Math.sin(t * 0.9 + id) + id * 0.37) % 1) + 1) * 32, k = f % 1, W = (H * FW) / FH; const frame = (n: number, o: number) => { n %= 32; g.globalAlpha = a * o; g.drawImage(s, (n % 8) * FW, Math.floor(n / 8) * FH, FW, FH, x - W / 2, y - H, W, H); }; frame(Math.floor(f), 1 - k); frame(Math.floor(f) + 1, k);
};
const breath = (t: number, id: number) => 0.92 + 0.05 * Math.sin(t * 5.3 + id * 3.1) * Math.sin(t * 1.1 + id) + 0.03 * Math.sin(t * 9.7 + id * 1.7);
const drawLamps: Draw = (g, w, h, p, t) => {   // один большой огонь; от него по одному загораются восемь малых — и только тогда становятся видны
  g.globalAlpha = 1; g.globalCompositeOperation = "source-over"; g.clearRect(0, 0, w, h);
  const wide = w >= 735; const U = Math.min(w, h * (wide ? 1.15 : 0.92)); const cx = w / 2, cy = wide ? h * 0.56 : Math.min(h * 0.56, 24 + h * 0.35 + U * 0.12), S0 = U * (wide ? 0.27 : 0.3), q = p * 1.1;   // телефон: круг огней стоит посередине между шапкой и словами
  const at = (i: number) => { const n = Math.ceil(i / 2), k = i % 2 ? -1 : 1; return i ? { x: cx + k * U * (0.085 + 0.082 * n), y: cy - U * (0.2 - 0.012 * n * n), S: S0 * (0.3 + 0.035 * n), on: smooth((q - 0.1 - i * 0.092) / 0.07) } : { x: cx, y: cy, S: S0, on: 1 }; };
  g.globalCompositeOperation = "lighter"; aura(g, cx, cy - S0 * 0.5, U * (0.42 + 0.22 * p), 0.36 + 0.2 * p); g.save(); g.translate(cx, cy + S0 * 0.42); g.scale(1, 0.16); aura(g, 0, 0, U * 0.42, 0.55); g.restore();
  for (let i = 1; i <= 8; i++) {   // искра несёт огонь к следующему светильнику
    const k = (q - 0.03 - i * 0.092) / 0.085; if (k <= 0 || k >= 1) continue; const l = at(i), e = smooth(k), x0 = cx, y0 = cy - S0 * 0.78, x1 = l.x, y1 = l.y - l.S * 0.4, my = Math.min(y0, y1) - U * 0.07; const f = 1 - e;
    light(g, f * f * x0 + 2 * f * e * (x0 + x1) / 2 + e * e * x1, f * f * y0 + 2 * f * e * my + e * e * y1, U * 0.028, Math.sin(Math.min(1, k * 1.3) * Math.PI * 0.7) + 0.2);
  }
  for (let i = 8; i >= 0; i--) {
    const l = at(i), S = l.S, W = S * 1.1; if (l.on <= 0.01) continue; const br = breath(t, i * 2.7), cup = sprite(diyaPlate), H = S * 1.16 * (0.35 + 0.65 * l.on);
    g.globalCompositeOperation = "lighter"; g.save(); g.translate(l.x, l.y + W * 0.24); g.scale(1, 0.2); aura(g, 0, 0, W * 0.95, 0.5 * l.on * br); g.restore(); g.globalCompositeOperation = "source-over"; if (cup) { g.globalAlpha = l.on; g.drawImage(cup, l.x - W / 2, l.y - W * 0.3, W, (W * 620) / 900); }
    g.globalCompositeOperation = "lighter"; aura(g, l.x, l.y - H * 0.5, S * (i ? 1.5 : 1.7), 0.5 * l.on * br); aura(g, l.x, l.y - H * 0.42, S * 0.55, 0.42 * l.on * br); burn(g, l.x, l.y + H * 0.045, H, t, i * 2.7, l.on);
  }
  g.globalAlpha = 1; g.globalCompositeOperation = "source-over";
};

/* ── парампара: 32 камня на красной нити идут волнами; каждая волна выше прежней, и последний камень венчает нить ── */
const CREST = [[1.7, 0.3], [3.5, 0.38], [5.3, 0.46]] as const;   // середина и высота трёх волн; четвёртая — беспрецедентная, у неё своя природа
const swell = (x: number) => CREST.reduce((s, [c, a]) => s + a * Math.exp(-Math.pow((x - c) / 0.62, 2)), 0) + 0.03 * Math.sin(x * 5.2);
/** Камни нити — ачарьи. Слово владельца 28.12.2026: «Лучше в этой шкале показывать подписи ачарьев». */
const SEERS: [number, string][] = [[0.8, "Гауранга\nМахапрабху"], [1.4, "Шрила Рупа\nГосвами"], [2, "Шрила Рагхунатха дас\nи Шрила Джива\nГосвами"], [2.6, "Шрила Кришнадаса\nКавираджа Госвами"], [3.2, "Шрила Шринивас\nАчарья"], [3.8, "Шрила Нароттам дас\nТхакур"], [5, "Шрила Вишванатха\nЧакраварти Тхакур"], [5.6, "Шрила Баладева\nВидьябхушана и Шрила\nДжаганнатха дас Бабаджи"], [6.1, "Шрила Бхактивинода\nТхакур"], [6.55, "Шрила Гаура Кишора\nдас Бабаджи"], [7, "Шрила\nБхактисиддханта\nСарасвати Тхакур\nПрабхупада"], [7.5, "Шрила\nПрабхупада"]];
/** На широком экране последние камни стоят просторнее: имена не касаются ни друг друга, ни соседних камней. */
const ROOMY: Record<number, number> = { 6: 4.7, 7: 5.24, 8: 5.72, 9: 6.22 };
const TIDES: [number, string][] = [[1.7, "Первая\nволна"], [3.5, "Вторая\nволна"], [5.3, "Третья\nволна"], [7.5, "Беспрецедентная\nволна"]];
const gem = () => stamp("gem", 256, (g) => {   // огранённый камень: площадка, короны граней и блики
  const P = (n: number, r: number, turn: number) => Array.from({ length: n }, (_, i) => { const a = (i / n) * TAU + turn; return [128 + Math.cos(a) * r, 128 + Math.sin(a) * r] as const; }); const rim = P(8, 118, TAU / 16), mid = P(8, 84, 0), table = P(8, 56, TAU / 16);
  const face = (q: (readonly [number, number])[], a: number) => { const [cx, cy] = q.reduce((s, x) => [s[0] + x[0] / q.length, s[1] + x[1] / q.length], [0, 0]); const l = 0.5 + 0.5 * Math.cos(Math.atan2(cy - 128, cx - 128) + 2.25 + a); g.fillStyle = `rgb(${Math.round(150 + 105 * l)},${Math.round(84 + 150 * l)},${Math.round(16 + 176 * l * l)})`; g.beginPath(); q.forEach((x, i) => (i ? g.lineTo(x[0], x[1]) : g.moveTo(x[0], x[1]))); g.closePath(); g.fill(); g.strokeStyle = "rgba(255,240,200,0.35)"; g.lineWidth = 1; g.stroke(); };
  for (let i = 0; i < 8; i++) { const j = (i + 1) % 8; face([rim[i], rim[j], mid[j]], 0.4); face([mid[j], rim[i], mid[i]], -0.9); face([mid[i], table[i], mid[j]], 1.3); face([table[i], table[j], mid[j]], 0.1); }
  const f = g.createLinearGradient(84, 76, 172, 180); f.addColorStop(0, "rgb(255,252,232)"); f.addColorStop(0.45, "rgb(255,216,120)"); f.addColorStop(0.55, "rgb(224,150,44)"); f.addColorStop(1, "rgb(255,232,164)"); g.fillStyle = f; g.beginPath(); table.forEach((x, i) => (i ? g.lineTo(x[0], x[1]) : g.moveTo(x[0], x[1]))); g.closePath(); g.fill();
});
const EYE = [1.15, 1.7, 2.75, 3.4, 3.6, 5.3, 7.35, 7.35, 7.35, 4.4];   // куда смотрит каждый шаг; в конце видна вся нить
/** Беспрецедентная волна. Слово владельца 28.12.2026: «Беспрецедентная волна должна значительно отличаться от всех остальных.
 *  Потому что вклад Шрилы Прабхупады потрясающий». Прежние волны — гребни одной нити. Эта поднимается во весь экран: тело из
 *  света и струй, лучи от камня, брызги летят во все стороны. Свет прежних ачарьев по нити вливается в неё, и в конце все волны стоят внутри её сияния. */
const climb = (d: number) => (d < 0 ? Math.exp(-Math.pow(-d / 0.56, 1.55)) : 1);
const beams = () => stamp("beams", 512, (g) => { const rnd = seeded(32); g.translate(256, 256); g.globalCompositeOperation = "lighter"; for (let j = 0; j < 46; j++) { const a = (j / 46) * TAU + rnd() * 0.1, half = 0.012 + rnd() * 0.045, len = 150 + rnd() * 104; const f = g.createRadialGradient(0, 0, 10, 0, 0, len); f.addColorStop(0, `rgba(255,226,150,${(0.12 + rnd() * 0.16).toFixed(3)})`); f.addColorStop(0.45, "rgba(255,190,84,0.06)"); f.addColorStop(1, "rgba(255,170,60,0)"); g.fillStyle = f; g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, len, a - half, a + half); g.closePath(); g.fill(); } });
const SPRAY = (() => { const rnd = seeded(1965); return Array.from({ length: 84 }, () => ({ at: rnd(), side: rnd() * 2 - 1, up: 0.3 + rnd() * 0.7, r: 0.5 + rnd() * rnd() * 1.6, v: 0.7 + rnd() * 0.6 })); })();
const drawWaves: Draw = (g, w, h, p, t) => {
  g.globalAlpha = 1; g.globalCompositeOperation = "source-over"; g.clearRect(0, 0, w, h); const wide = w >= 735; const q = Math.min(8.999, Math.max(0, (p - 0.05) / 0.95) * 9.75), i = Math.floor(q), k = smooth(((q - i) - 0.74) / 0.26), back = smooth((p - 0.9) / 0.09), G = smooth((p - 0.61) / 0.15);
  const eye = EYE[i] + (EYE[i + 1] - EYE[i]) * k, u0 = wide ? Math.min(w * 0.2, h * 0.34) : w * 0.46, unit = u0 + (w * (wide ? 0.085 : 0.112) - u0) * back; const base = h * ((wide ? 0.46 : 0.345) + (wide ? 0.035 : 0.075) * G), rise = h * (wide ? 0.4 : 0.32) * (1 - 0.6 * back);
  const X = (x: number) => w / 2 + (x - eye) * unit, gx = X(7.5), gw = w * (wide ? 0.3 : 0.52) * (1 - 0.42 * back), top = h * (wide ? 0.2 : 0.24), gh = (base - top) * G, ro = gh * (wide ? 0.27 : 0.25), Cy = base - gh + ro;
  const hum = (x: number) => Math.sin(t * 0.5 + x * 1.3) * h * 0.005, Y = (x: number) => { const sx = X(x); return base - swell(x) * rise * (1 - 0.7 * G * smooth((sx - gx + gw) / gw)) - (sx < gx + 1 ? gh * climb((sx - gx) / gw) : 0) + hum(x) * (1 - G * climb((sx - gx) / gw)); }; const lit = (x: number) => (p > 0.97 ? 1 : smooth((eye + 0.75 - x) / 0.7)), cy = Y(7.5);
  /* гребень закручивается вперёд: точка завитка на радиусе r под углом a от вершины; лицо волны — вогнутая дуга под ним */
  const cx1 = (a: number, z: number) => gx + Math.sin(a) * z * (a < 0 ? 0.12 : 1.34), cy1 = (a: number, z: number) => Cy - Math.cos(a) * z; const IN = 0.56, xl = gx - ro * IN * 0.12, xr = gx + (Math.min(w * 1.04, gx + gw * 1.05) - gx) * G;
  g.globalCompositeOperation = "lighter"; for (const [c, a] of CREST) { const x = X(c); if (x > -w * 0.6 && x < w * 1.6) aura(g, x, Y(c) + unit * 0.1, Math.max(unit, w * 0.12) * (0.9 + a), (0.14 + 0.46 * a) * lit(c)); }
  if (G > 0.01) {   // небо светлеет, от камня расходятся лучи
    const R = Math.min(w * 0.6, h * 0.25); aura(g, gx, cy + gh * 0.2, R * 1.1, 0.5 * G); aura(g, gx - gw * 0.4, base, R * 1.5, 0.36 * G);
    for (const [v, a, m] of [[0.03, 0.62, 1.2], [-0.021, 0.45, 0.95]] as const) { g.save(); g.translate(gx, cy); g.rotate(t * v); g.globalAlpha = a * G * G; const z = R * m; g.drawImage(beams(), -z, -z, z * 2, z * 2); g.restore(); }
  }
  // свет под нитью — тело прежних волн
  const l0 = eye - (w / 2 + 40) / unit, l1 = eye + (w / 2 + 40) / unit, ls = G > 0.01 ? Math.min(l1, 7.5) : l1; const n = 120; g.globalAlpha = 1; g.globalCompositeOperation = "source-over"; const under = g.createLinearGradient(0, base - rise * 0.7, 0, base + h * 0.16); under.addColorStop(0, "rgba(236,170,62,0.30)"); under.addColorStop(0.55, "rgba(150,84,20,0.13)"); under.addColorStop(1, "rgba(0,0,0,0)");
  for (let layer = 0; layer < 3; layer++) { g.globalAlpha = (0.75 - layer * 0.18) * (1 - 0.5 * G); g.fillStyle = under; g.beginPath(); g.moveTo(X(l0), base + h * 0.2); for (let j = 0; j <= n; j++) { const x = l0 + ((ls - l0) * j) / n; g.lineTo(X(x), Math.max(Y(x), base - rise * 0.7) + layer * Math.max(unit * 0.1, 7) + Math.sin(x * 4 + t * (0.6 + layer * 0.2) + layer * 2) * unit * 0.022); } if (G > 0.01 && ls >= 7.5) { for (let j = 1; j <= 16; j++) { const f = (j / 16) * Math.PI / 2, x = xr - (xr - xl) * Math.cos(f); if (x > X(ls)) g.lineTo(x, Math.max(base - rise * 0.7, Cy + (base - Cy) * Math.sin(f))); } g.lineTo(xr, base + h * 0.2); }   /* под камнем свет кончается по лицу волны, а не отвесной чертой */ g.lineTo(X(ls), base + h * 0.2); g.closePath(); g.fill(); }
  const line = () => { for (let j = 0; j <= n; j++) { const x = l0 + ((ls - l0) * j) / n; if (j) g.lineTo(X(x), Y(x)); else g.moveTo(X(x), Y(x)); } };
  if (G > 0.01) {
    /* тело беспрецедентной волны: спина, завиток и лицо одной формой; свет идёт сквозь воду сверху */
    const sea = g.createLinearGradient(0, cy, 0, base + h * 0.14); sea.addColorStop(0, "rgba(255,240,196,0.92)"); sea.addColorStop(0.12, "rgba(255,205,104,0.7)"); sea.addColorStop(0.42, "rgba(206,120,28,0.42)"); sea.addColorStop(0.72, "rgba(120,58,10,0.26)"); sea.addColorStop(1, "rgba(0,0,0,0)");
    g.globalAlpha = 1; g.fillStyle = sea; g.beginPath(); g.moveTo(-20, base + h * 0.2); for (let j = 0; j <= 50; j++) { const sx = -20 + ((gx + 20) * j) / 50; g.lineTo(sx, base - gh * climb((sx - gx) / gw)); }
    const tip = 1.92 + 0.07 * Math.sin(t * 0.7); for (let j = 1; j <= 18; j++) { const a = (tip * j) / 18; g.lineTo(cx1(a, ro * (1 - 0.05 * a)), cy1(a, ro * (1 - 0.05 * a))); }
    for (let j = 0; j <= 22; j++) { const a = tip - (tip + Math.PI / 2) * (j / 22), z = ro * (IN + (0.9 - IN) * Math.pow(Math.max(0, a / tip), 3)); g.lineTo(cx1(a, z), cy1(a, z)); }
    for (let j = 1; j <= 24; j++) { const f = (j / 24) * Math.PI / 2; g.lineTo(xr - (xr - xl) * Math.cos(f), Cy + (base - Cy) * Math.sin(f)); } g.lineTo(Math.max(xr, w + 20), base); g.lineTo(Math.max(xr, w + 20), base + h * 0.2); g.closePath(); g.fill();
    /* струи: вода поднимается по спине, переходит через гребень и уходит в завиток */
    g.globalCompositeOperation = "lighter"; g.lineCap = g.lineJoin = "round"; const N = 11;
    for (let m = 0; m <= N; m++) { const s = m / N, z = ro * (1 - s * (1 - IN)); g.globalAlpha = G * (0.6 * Math.pow(1 - s, 1.3) + 0.1) * (0.8 + 0.2 * Math.sin(t * 0.8 + m * 1.7)); g.strokeStyle = m % 3 ? "rgb(255,196,96)" : "rgb(255,240,200)"; g.lineWidth = m ? (m % 3 ? 0.8 : 1.3) : 1.8; g.beginPath(); const foot = base + s * h * 0.075, H = foot - (Cy - z);
      for (let j = 0; j <= 48; j++) { const sx = -20 + ((gx + 20) * j) / 48, d = (sx - gx) / gw; const y = foot - H * climb(d * (1 + s * 0.5)) + Math.sin(sx * 0.02 + t * 0.9 - m * 0.6) * (1 + 4 * s) * (1 - climb(d)); if (j) g.lineTo(sx, y); else g.moveTo(sx, y); }
      const end = 1.9 + 0.5 * s; for (let j = 1; j <= 16; j++) { const a = (end * j) / 16; g.lineTo(cx1(a, z * (1 - 0.05 * a)), cy1(a, z * (1 - 0.05 * a))); } g.stroke(); }
    for (let m = 0; m < 9; m++) { const s = m / 9, x0 = xl - s * ro * 0.55, y0 = Cy + s * ro * 0.5; g.globalAlpha = G * (0.34 - 0.24 * s) * (0.75 + 0.25 * Math.sin(t * 1.1 - m)); g.strokeStyle = "rgb(255,206,120)"; g.lineWidth = m ? 0.9 : 1.6; g.beginPath(); for (let j = 0; j <= 26; j++) { const f = (j / 26) * Math.PI / 2, x = xr - (xr - x0) * Math.cos(f), y = y0 + (base + s * h * 0.05 - y0) * Math.sin(f); if (j) g.lineTo(x, y); else g.moveTo(x, y); } if (xr < w) g.lineTo(w + 20, base + s * h * 0.05); g.stroke(); }
    g.globalCompositeOperation = "source-over";
  }
  thread(g, Math.max(1.4, unit * 0.011), line); if (G > 0.01 && xr < w) { g.save(); thread(g, 1.6, () => { g.moveTo(xr, base); for (let sx = xr + 8; sx < w + 30; sx += 8) g.lineTo(sx, base + Math.sin(t * 0.5 + sx * 0.03) * 2); }); g.restore(); }
  if (G > 0.01) {   // гребень раскаляется, свет прежних волн бежит по нити в беспрецедентную, с завитка летят брызги
    const hot = g.createLinearGradient(gx - gw * 1.1, 0, gx, 0); hot.addColorStop(0, "rgba(255,206,110,0)"); hot.addColorStop(1, `rgba(255,244,210,${G.toFixed(3)})`); g.globalCompositeOperation = "lighter"; g.globalAlpha = 1; g.strokeStyle = hot; g.lineWidth = 2.4; g.beginPath(); line(); g.stroke(); g.globalAlpha = 0.22; g.lineWidth = 12; g.stroke();
    g.globalAlpha = G; g.strokeStyle = "rgb(255,242,206)"; g.lineWidth = 2.4; g.beginPath(); for (let j = 0; j <= 20; j++) { const a = (1.95 * j) / 20, z = ro * (1 - 0.05 * a); if (j) g.lineTo(cx1(a, z), cy1(a, z)); else g.moveTo(cx1(a, z), cy1(a, z)); } g.stroke(); g.globalAlpha = 0.2 * G; g.lineWidth = 11; g.stroke();
    for (let j = 0; j < 9; j++) { const f = (t * 0.075 + j / 9) % 1, x = 0.3 + 7.2 * Math.pow(f, 0.8), sx = X(x); if (sx > -20 && sx < w + 20) light(g, sx, Y(x), 7 + 8 * f, G * 0.8 * smooth(f * 6)); }
    SPRAY.forEach((s, j) => { const f = (s.at + t * 0.085 * s.v) % 1, a = 0.25 + ((j * 0.37) % 1) * 1.7, ox = cx1(a, ro), oy = cy1(a, ro); const sx = ox + (0.25 + Math.abs(s.side)) * (j % 4 ? 1 : -1) * w * 0.5 * Math.pow(f, 0.85), y = oy - s.up * h * 0.13 * Math.sin(Math.min(1, f * 1.5) * Math.PI * 0.7) + f * f * h * 0.26; if (sx < -10 || sx > w + 10) return; light(g, sx, y, (1.8 + 3.2 * s.r) * (1 - f * 0.35), G * smooth(f * 9) * smooth((1 - f) * 2.6) * (0.7 + 0.3 * Math.sin(t * 3 + s.at * 60))); });
    for (let j = 0; j < 7; j++) light(g, cx1(1.94, ro * (0.9 - j * 0.045)) + Math.sin(t + j) * 2, cy1(1.94, ro * (0.9 - j * 0.045)), ro * (0.09 + 0.03 * Math.sin(t * 2 + j * 2)), G * 0.7);
    g.globalCompositeOperation = "source-over";
  }
  const seat = (j: number) => (wide && ROOMY[j]) || SEERS[j][0];
  SEERS.forEach((_, j) => {
    const x = seat(j), sx = X(x); if (sx < -unit || sx > w + unit) return; const last = j === SEERS.length - 1, head = j === 0 || j === 4, on = lit(x); const r = Math.max(unit * (last ? 0.16 : head ? 0.075 : 0.055), Math.min(w, 620) * (last ? 0.05 + 0.014 * G : head ? 0.024 : 0.018)) * (0.8 + 0.2 * on), y = Y(x); g.globalCompositeOperation = "lighter"; light(g, sx, y, r * (last ? 3.4 + G : 3.2), on * (last ? 0.9 : 0.5) * (0.9 + 0.1 * Math.sin(t * 1.6 + j))); g.globalCompositeOperation = "source-over";
    if (on < 0.98) { g.globalAlpha = 1 - on * on; g.fillStyle = "rgb(8,7,6)"; g.beginPath(); g.arc(sx, y, r * 0.94, 0, TAU); g.fill(); } g.save(); g.translate(sx, y); g.rotate(Math.sin(t * 0.3 + j) * 0.12); g.globalAlpha = 0.3 + 0.7 * on; g.drawImage(gem(), -r, -r, r * 2, r * 2); g.restore(); g.globalAlpha = 1;
    if (on > 0.4) { const f = Math.pow(Math.max(0, Math.sin(t * 0.9 + j * 2.3)), 14); g.globalCompositeOperation = "lighter"; light(g, sx - r * 0.35, y - r * 0.4, r * (0.9 + f), 0.55 + 0.45 * f); g.globalCompositeOperation = "source-over"; }
  });
  /* подписи: имя над своим камнем, соседние — на двух высотах, чтобы не теснились; у края экрана имя тает */
  const write = (name: string, x: number, y: number, f: number, a: number, color: string, al: CanvasTextAlign = "center") => { if (a < 0.02) return; const L = name.split("\n"); g.font = `600 ${f}px ${face()}`; g.textAlign = al; g.textBaseline = "alphabetic"; g.globalAlpha = a; g.lineJoin = "round"; g.strokeStyle = "rgba(0,0,0,0.75)"; g.lineWidth = 4; L.forEach((q, i) => g.strokeText(q, x, y - (L.length - 1 - i) * f * 1.24)); g.fillStyle = color; L.forEach((q, i) => g.fillText(q, x, y - (L.length - 1 - i) * f * 1.24)); g.globalAlpha = 1; };
  const px = wide ? 14 : 12, taken: number[][] = []; const crown = X(7.5), cw = Math.min(w, 620) * 0.08; if (G > 0.02) taken.push([crown - cw - (wide ? 130 : 104), cy - (wide ? 50 : 46), crown + cw, cy + 4]); { const sx = X(7), y = Y(7); if (lit(7) > 0.02) taken.push([sx - (wide ? 134 : 118), y - (wide ? 62 : 52), sx, y + 2]); }
  [...SEERS.keys()].sort((a, b) => Math.abs(seat(a) - eye) - Math.abs(seat(b) - eye)).forEach((j) => {   // ближние к взгляду имена встают первыми; если соседу не хватает места, он ждёт своей очереди
    const x = seat(j), ru = SEERS[j][1], name = word(ru), sx = X(x), y = Y(x); if (j === SEERS.length - 1) { write(name, crown - cw, y - (wide ? 6 : 14), wide ? 22 : 17, G * (1 - back) * smooth((G - 0.5) / 0.4), "rgb(255,232,178)", "right"); return; }
    if (j === SEERS.length - 2) { const a = lit(x) * smooth((sx - (wide ? 134 : 128)) / 16) * (1 - back); write(name, sx - (wide ? 16 : 13), y - (wide ? 4 : 2), px, a, "rgb(245,245,247)", "right"); return; }   // у крутого гребня имя стоит слева от камня
    if (j === SEERS.length - 3 && G > 0.02 && !wide) { write(name, sx, y + px * 2.9 + (wide ? 8 : 6), px, lit(x) * smooth((sx - 62) / 20) * (1 - back), "rgb(245,245,247)"); return; }   // а у подножия гребня — под нитью
    const L = name.split("\n"); g.font = `600 ${px}px ${face()}`; const half = Math.max(...L.map((q) => g.measureText(q).width)) / 2, near = smooth((Math.min(sx, w - sx) - half - 4) / 26) * (1 - back) * lit(x) * smooth((h * 0.52 - y) / 14); if (near < 0.02) return; const tallness = L.length * px * 1.24; let hi = Math.max(24, Math.round(Math.max(unit * (j === 0 || j === 4 ? 0.075 : 0.055), Math.min(w, 620) * 0.024) + 11)); const over = (d: number) => { for (let k = -6; k <= 6; k++) { const q = Y((sx + (half + 4) * (k / 6) - sx) / unit + x); if (Math.abs(k) > 1 && q < y - d + 12 && q > y - d - tallness - 4) return true; } return false; }; const hit = (d: number) => over(d) || taken.some((q) => sx - half - 6 < q[2] && sx + half + 6 > q[0] && y - d - tallness < q[3] && y - d + 5 > q[1]); while (hi < 96 && hit(hi)) hi += 12; if (hit(hi) || y - hi - tallness < 58) return; taken.push([sx - half, y - hi - tallness, sx + half, y - hi + 5]);
    g.globalAlpha = near * 0.5; g.fillStyle = "rgb(255,214,140)"; g.fillRect(sx - 0.5, y - hi + 6, 1, Math.max(0, hi - 16)); write(name, sx, y - hi, px, near, "rgb(245,245,247)");
  });
  if (back > 0.02) { TIDES.forEach(([x, name], j) => write(word(name), clamp(X(x), 44, w - (wide ? 90 : 62)), j === 3 ? cy - Math.min(w, 620) * 0.09 : Y(x) - 22, wide ? 15 : 12, back, j === 3 ? "rgb(255,226,160)" : "rgb(245,245,247)")); }
  if (G > 0.3) { const a = smooth((G - 0.3) / 0.5), from = Math.min(Math.max(xr, gx + gw * 0.4), w * 0.94); g.globalCompositeOperation = "lighter"; for (let j = 0; j < 4; j++) { const f = (t * 0.12 + j / 4) % 1; light(g, from + (w + 20 - from) * f, base + Math.sin(t * 0.5 + (from + (w + 20 - from) * f) * 0.03) * 2, 8 * (0.7 + 0.3 * f), a * Math.min(1, f * 6)); } g.globalCompositeOperation = "source-over"; write(word("и дальше"), w - (wide ? 40 : 14), base - 16, wide ? 15 : 13, a, "rgb(255,214,140)", "right"); }
  g.globalAlpha = 1;
};

/* ── спутники: вокруг одного солнца идут звёзды и светят его светом; кто-то срывается, но его место в узоре горит навсегда ── */
let orbit: { r: number; a: number; s: number; f: number; fall: number }[] | null = null;
const drawStars: Draw = (g, w, h, p, t) => {
  g.globalAlpha = 1; g.globalCompositeOperation = "source-over"; g.clearRect(0, 0, w, h); if (!orbit) { const rnd = seeded(108); orbit = []; [9, 15, 22, 30].forEach((n, k) => { for (let i = 0; i < n; i++) orbit!.push({ r: 0.32 + k * 0.215 + (rnd() - 0.5) * 0.05, a: (i / n) * TAU + rnd() * 0.18, s: 0.55 + rnd() * 0.75, f: rnd() * 10, fall: k > 0 && (i * 7 + k * 3) % 11 === 4 ? 0.36 + rnd() * 0.16 : 0 }); }); }
  const wide = w >= 735, R = wide ? Math.min(w * 0.42, h * 0.62) : w * 0.5, cx = w / 2, cy = h * (wide ? 0.4 : 0.32), tilt = 0.52; const come = smooth(p / 0.16); const place = (o: { r: number; a: number }): [number, number, number] => { const a = o.a + t * 0.02 * (1.2 - o.r) + p * 0.7; return [cx + Math.cos(a) * o.r * R, cy + Math.sin(a) * o.r * R * tilt, Math.sin(a)]; };
  g.globalCompositeOperation = "lighter"; aura(g, cx, cy, R * 1.25, 0.34);
  g.lineWidth = 1; g.strokeStyle = "rgb(255,214,140)"; for (let k = 0; k < 4; k++) { g.globalAlpha = 0.1 * come; g.beginPath(); g.ellipse(cx, cy, (0.32 + k * 0.215) * R, (0.32 + k * 0.215) * R * tilt, 0, 0, TAU); g.stroke(); }
  const dot = (o: NonNullable<typeof orbit>[number]) => {
    const [x, y, z] = place(o); const born = smooth((p * 5.2 + come * 0.4 - o.r * 0.9) / 0.4); const d = 0.72 + 0.28 * z, r = R * 0.017 * o.s * d; const gone = o.fall ? smooth((p - o.fall) / 0.12) : 0, back = o.fall ? smooth((p - 0.62) / 0.16) : 0; const beat = 0.82 + 0.18 * Math.sin(t * 1.2 + o.f * 3);
    g.strokeStyle = "rgb(255,206,120)"; g.globalAlpha = 0.09 * born * (1 - gone * (1 - back)); g.beginPath(); g.moveTo(cx, cy); g.lineTo(x, y); g.stroke();
    if (gone > 0) {   // место спутника остаётся: тонкое золотое кольцо, которое снова наполняется светом
      g.globalAlpha = 0.85 * gone; g.strokeStyle = "rgb(255,220,150)"; g.lineWidth = Math.max(1, r * 0.3); g.beginPath(); g.arc(x, y, r * 2, 0, TAU); g.stroke(); g.lineWidth = 1;
      const f = (p - o.fall) / 0.2; if (f > 0 && f < 1) { const fy = y + f * f * h * 0.34, fx = x + (x - cx) * 0.12 * f; for (let i = 0; i < 9; i++) { const u = Math.max(0, f - i * 0.02); light(g, x + (x - cx) * 0.12 * u, y + u * u * h * 0.34, r * (2.6 - i * 0.22), (1 - f) * (1 - i / 9) * 0.7); } light(g, fx, fy, r * 3.2, 1 - f); }
    }
    const a = born * (1 - gone * (1 - back)) * beat; light(g, x, y, r * 5.2, a * 0.75); light(g, x, y, r * 2, a);
  };
  orbit.filter((o) => place(o)[2] < 0).forEach(dot);
  light(g, cx, cy, R * 0.34, 0.9); light(g, cx, cy, R * 0.16, 1); g.globalCompositeOperation = "source-over"; const s = g.createRadialGradient(cx, cy, 0, cx, cy, R * 0.1); s.addColorStop(0, "rgb(255,253,244)"); s.addColorStop(0.7, "rgb(255,236,180)"); s.addColorStop(1, "rgba(255,206,110,0)"); g.fillStyle = s; g.fillRect(cx - R * 0.1, cy - R * 0.1, R * 0.2, R * 0.2); g.globalCompositeOperation = "lighter";
  orbit.filter((o) => place(o)[2] >= 0).forEach(dot);
  g.globalAlpha = 1; g.globalCompositeOperation = "source-over";
};

/* ── «в Моём сердце — в их сердце»: синий свет и золотой; в каждом живёт малый свет другого, и оба дышат одним дыханием ── */
const orb = (key: string, [a, b, c]: [string, string, string]) => stamp("orb-" + key, 512, (g) => {
  const f = g.createRadialGradient(256, 256, 0, 256, 256, 256); f.addColorStop(0, `rgba(${a},0.95)`); f.addColorStop(0.07, `rgba(${a},0.72)`); f.addColorStop(0.17, `rgba(${b},0.46)`); f.addColorStop(0.4, `rgba(${b},0.2)`); f.addColorStop(0.7, `rgba(${c},0.08)`); f.addColorStop(1, `rgba(${c},0)`); g.fillStyle = f; g.fillRect(0, 0, 512, 512);
});
const drawHeart: Draw = (g, w, h, p, t) => {
  g.globalAlpha = 1; g.globalCompositeOperation = "source-over"; g.clearRect(0, 0, w, h); const wide = w >= 735, m = wide ? Math.min(w, h * 0.5) : Math.min(w * 1.08, h * 0.62), cx = w / 2, cy = h * 0.37; const near = smooth(p / 0.42), beat = 0.5 + 0.5 * Math.sin(t * 1.5), turn = -0.5 + p * 2.4 + t * 0.06; const d = m * (0.33 - 0.11 * near), R = m * 0.28;
  const blue = orb("blue", ["226,240,255", "92,150,255", "40,70,220"]), gold = orb("gold", ["255,250,226", "255,196,92", "214,116,24"]); const put = (s: CanvasImageSource, x: number, y: number, r: number, a: number, spin = 0) => { g.save(); g.globalAlpha = a; g.translate(x, y); g.rotate(spin); g.drawImage(s, -r, -r, r * 2, r * 2); g.restore(); };
  const ax = cx - Math.cos(turn) * d, ay = cy - Math.sin(turn) * d * 0.42, bx = cx + Math.cos(turn) * d, by = cy + Math.sin(turn) * d * 0.42;
  g.globalCompositeOperation = "screen"; for (const [k, a] of [[1.6, 0.55], [0.95, 0.9]]) { put(blue, ax, ay, R * k * (1.02 + 0.03 * beat), a, t * 0.05); put(gold, bx, by, R * k * (1.05 - 0.03 * beat), a, -t * 0.05); }
  // малый свет другого — в самой середине каждого
  const live = smooth((p - 0.06) / 0.3); put(gold, ax, ay, R * 0.3 * (1 + 0.06 * beat), live * 0.9, t * 0.2); put(blue, bx, by, R * 0.3 * (1.06 - 0.06 * beat), live * 0.9, -t * 0.2); g.globalCompositeOperation = "lighter"; light(g, ax, ay, R * 0.07, live * 0.8); light(g, bx, by, R * 0.05, live * 0.6);
  // искры идут от сердца к сердцу и обратно, не прерываясь
  for (let i = 0; i < 26; i++) { const back = i % 2, u = (t * 0.11 + i / 26) % 1, s = smooth(u), k = Math.sin(u * Math.PI) * (((i * 37) % 13) / 13 - 0.5) * m * 0.5; const x0 = back ? bx : ax, y0 = back ? by : ay, x1 = back ? ax : bx, y1 = back ? ay : by; const l = Math.hypot(x1 - x0, y1 - y0) || 1; light(g, x0 + (x1 - x0) * s - ((y1 - y0) / l) * k, y0 + (y1 - y0) * s + ((x1 - x0) / l) * k * 0.7 + (back ? 1 : -1) * Math.sin(u * Math.PI) * m * 0.07, m * (0.008 + 0.007 * ((i * 11) % 5) / 5), live * Math.sin(u * Math.PI) * 0.85); }
  g.globalAlpha = 1; g.globalCompositeOperation = "source-over";
};


/* ── лианы первого экрана ──
 * Слово владельца 28.12.2026: «Сейчас начало презентации стало скучным, нужно вернуть лианы в начало куда-то». Живая арка: лианы
 * поднимаются с двух сторон, смыкаются над словами и расцветают (ЧЧ Мадхья 19.151–155). Слова стоят в просвете и на рисунок не
 * заходят. Лиана ступеней бхакти в шестой части — другая: там одна лиана растёт из семени по шестнадцати ступеням. */
interface Vine { x: Float32Array; y: Float32Array; a: Float32Array; len: number; from: number; dur: number; thick: number; size: number; far: number; leaf: { i: number; side: number; k: number; t: number; f: number; b: number }[] }
const ARCH: [number, number, number, number, number, ...[number, number][]][] = [   // начало, длительность, толщина, лист, даль, затем точки в долях экрана
  [0, 0.5, 0.62, 0.72, 1, [0.17, 1.12], [0.115, 0.93], [0.15, 0.74], [0.085, 0.55], [0.125, 0.36], [0.075, 0.2], [0.15, 0.06], [0.23, -0.05]],
  [0.02, 0.62, 1, 1, 0, [0.03, 1.12], [0.085, 0.9], [0.028, 0.68], [0.092, 0.46], [0.045, 0.27], [0.12, 0.115], [0.25, 0.085], [0.37, 0.035], [0.47, 0.062]],
  [0.2, 0.5, 0.6, 0.8, 0, [-0.03, 0.42], [0.05, 0.33], [0.13, 0.245], [0.2, 0.2], [0.265, 0.235], [0.285, 0.3]],
  [0.3, 0.45, 0.5, 0.7, 0, [0.31, -0.05], [0.325, 0.06], [0.375, 0.13], [0.365, 0.2]],
];
const VEIL: typeof ARCH = [   // телефон: полог над словами
  [0, 0.5, 0.62, 0.74, 1, [-0.06, 0.02], [0.14, 0.07], [0.3, 0.025], [0.47, 0.08], [0.6, 0.06]],
  [0.02, 0.6, 1, 1, 0, [-0.06, 0.5], [0.07, 0.43], [0.025, 0.33], [0.12, 0.24], [0.08, 0.15], [0.24, 0.095], [0.42, 0.125], [0.52, 0.1]],
  [0.2, 0.5, 0.66, 0.84, 0, [-0.05, 0.2], [0.12, 0.17], [0.23, 0.205], [0.27, 0.28], [0.22, 0.335]],
  [0.3, 0.45, 0.5, 0.74, 0, [0.4, -0.02], [0.37, 0.09], [0.43, 0.17], [0.4, 0.24]],
];
let arch: { key: string; U: number; all: Vine[] } | null = null;
function vines(w: number, h: number) {
  const key = `${w | 0}x${h | 0}`; if (arch?.key === key) return arch; const wide = w >= 735, U = wide ? Math.min(h, w * 0.62) : Math.min(w * 1.35, h * 0.86), rnd = seeded(151); const all: Vine[] = [];
  for (const row of wide ? ARCH : VEIL) for (const m of [0, 1]) {
    const [from, dur, thick, size, far, ...P] = row; const Q = P.map(([x, y], i): [number, number] => [(m ? 1 - x : x) * w + (i && m ? (rnd() - 0.5) * U * 0.035 : 0), y * h + (i && m ? (rnd() - 0.5) * U * 0.05 : 0)]);
    const N = 26 * (Q.length - 1), x = new Float32Array(N + 1), y = new Float32Array(N + 1), a = new Float32Array(N + 1); let len = 0;
    for (let i = 0; i <= N; i++) { const s = Math.min(Q.length - 1.0001, i / 26), j = Math.floor(s), k = s - j; const G = (n: number) => Q[Math.max(0, Math.min(Q.length - 1, n))]; const c = (d: 0 | 1) => { const A = G(j - 1)[d], B = G(j)[d], C = G(j + 1)[d], D = G(j + 2)[d]; return 0.5 * (2 * B + (C - A) * k + (2 * A - 5 * B + 4 * C - D) * k * k + (3 * B - A - 3 * C + D) * k * k * k); }; x[i] = c(0); y[i] = c(1); if (i) len += Math.hypot(x[i] - x[i - 1], y[i] - y[i - 1]); }
    for (let i = 0; i <= N; i++) { const p = Math.max(0, i - 1), q = Math.min(N, i + 1); a[i] = Math.atan2(y[q] - y[p], x[q] - x[p]); }
    const L = U * 0.088 * size, gap = Math.max(1.4, (N * L * 0.36) / len); const leaf: Vine["leaf"] = []; for (let i = 2 + rnd() * 2, n = 0; i < N - 1; i += gap * (0.75 + rnd() * 0.5), n++) leaf.push({ i, side: n % 2 ? 1 : -1, k: 0.66 + rnd() * 0.56, t: rnd(), f: rnd(), b: rnd() });
    all.push({ x, y, a, len, from: from + m * 0.03, dur, thick, size, far, leaf });
  }
  return (arch = { key, U, all });
}
const BARK: [string, string, string] = ["rgb(50,54,32)", "rgb(112,114,70)", "rgb(178,178,130)"];
const drawVines: Draw = (g, w, h, p, t) => {
  g.globalAlpha = 1; g.globalCompositeOperation = "source-over"; g.clearRect(0, 0, w, h); const { U, all } = vines(w, h), wide = w >= 735; const grow = p * 1.32, sun = smooth(p / 0.5);
  g.globalCompositeOperation = "lighter"; aura(g, w / 2, wide ? h * 0.02 : h * 0.12, U * (0.62 + 0.12 * sun), 0.2 + 0.26 * sun); aura(g, w * 0.1, h * 0.16, U * 0.42, 0.16 * sun); aura(g, w * 0.9, h * 0.16, U * 0.42, 0.16 * sun); g.globalCompositeOperation = "source-over";
  for (const far of [1, 0]) for (const v of all) {
    if (v.far !== far) continue; const N = v.x.length - 1, tip = N * smooth((grow - v.from) / v.dur); if (tip < 1.5) continue; const dim = far ? 0.5 : 1, L = U * 0.088 * v.size;
    const sw = (i: number) => Math.sin(t * 0.55 + i * 0.05 + v.from * 40) * U * 0.0035 * Math.min(1, i / 26), X = (i: number) => { const j = Math.min(N - 1, i | 0), k = i - j; return v.x[j] + (v.x[j + 1] - v.x[j]) * k + sw(i); }, Y = (i: number) => { const j = Math.min(N - 1, i | 0), k = i - j; return v.y[j] + (v.y[j + 1] - v.y[j]) * k; }; const per = v.len / N;
    const n = Math.max(6, Math.min(70, Math.round(tip / 1.6))), pts: number[] = []; for (let i = 0; i <= n; i++) { const s = (tip * i) / n; pts.push(X(s), Y(s)); }
    shoot(g, pts, (i) => U * 0.0125 * v.thick * (0.16 + 0.84 * Math.pow(clamp((tip * (1 - i / n) * per) / (U * 0.75)), 0.62)) * (1 + 0.06 * Math.sin(i * 1.7)), BARK, dim);
    const one = (q: Vine["leaf"][number], id: number) => {
      const d = ((tip - q.i) * per) / L; if (d <= 0.05) return; const k = smooth(d / 2.4), x = X(q.i), y = Y(q.i), a0 = v.a[Math.min(N, q.i | 0)]; const S = L * q.k * (0.14 + 0.86 * k); const wave = Math.sin(t * 0.7 + id * 1.7 + v.from * 9) * 0.05 + Math.sin(t * 0.31 + id) * 0.035; const a = a0 + q.side * (0.35 + (0.72 + q.t * 0.5) * k) + wave;
      const px = x + Math.cos(a - q.side * 0.3) * S * 0.2, py = y + Math.sin(a - q.side * 0.3) * S * 0.2; if (S > 9) shoot(g, [x, y, (x + px) / 2, (y + py) / 2 - S * 0.02, px, py], () => Math.max(1, S * 0.042), ["rgb(62,70,38)", "rgb(122,130,78)", "rgb(178,182,126)"], dim);
      const open = (0.24 + 0.76 * k) * (0.84 + 0.16 * Math.sin(q.t * 9 + t * 0.45)) * q.side, fresh = 1 - smooth((d - 1.4) / 2.6); if (fresh < 1) sprig(g, LEAVES[Math.floor(q.f * 2.99)], px, py, S, a + q.side * 0.14 * k, dim, open); if (fresh > 0.01) sprig(g, "young", px, py, S * 0.94, a + q.side * 0.14 * k, dim * fresh, open);
    };
    v.leaf.forEach((q, i) => { if (q.b < 0.5) one(q, i); }); v.leaf.forEach((q, i) => { if (q.b >= 0.5) one(q, i); });
    v.leaf.forEach((q, i) => {   // цветы раскрываются там, где лиана уже окрепла
      if (i % 5 !== 2) return; const d = ((tip - q.i) * per) / L, b = clamp((d - 2.2) / 5) * smooth((grow - 0.3 - q.t * 0.25) / 0.3); if (b <= 0.02) return; const wake = smooth((b - 0.25) / 0.6), S = L * (0.74 + 0.34 * q.f), x0 = X(q.i), y0 = Y(q.i), a = v.a[q.i | 0] - q.side * 1.25, x = x0 + Math.cos(a) * L * 0.42, y = y0 + Math.sin(a) * L * 0.42 + S * 0.05; const sway = Math.sin(t * 0.6 + i * 2.1) * 0.05;
      shoot(g, [x0, y0, (x0 + x) / 2, (y0 + y) / 2 - L * 0.04, x, y], () => Math.max(1, L * 0.035), ["rgb(74,86,42)", "rgb(142,156,86)", "rgb(196,204,144)"], dim * b); if (wake < 1) sprig(g, "bud", x, y, S * 0.6, a + sway, dim * smooth(b / 0.2) * (1 - smooth((wake - 0.45) / 0.55)), 1);
      if (wake > 0) { plant(g, "flower", x, y, S * (0.36 + 0.64 * wake), dim * smooth(wake / 0.5), q.t * 6 + sway - (1 - wake) * 0.7, 0.8 + 0.18 * q.k); if (!far) { g.globalCompositeOperation = "lighter"; light(g, x, y, S * 0.8, 0.12 * wake); g.globalCompositeOperation = "source-over"; } }
    });
    if (tip < N - 0.5 || p < 1) { const a = v.a[Math.min(N, tip | 0)], x = X(Math.min(N - 0.01, tip)), y = Y(Math.min(N - 0.01, tip)); sprig(g, "young", x, y, L * 0.56, a - 0.34 + Math.sin(t * 0.8) * 0.05, dim, -0.6); sprig(g, "young", x, y, L * 0.48, a + 0.4, dim, 0.56); }
  }
  g.globalCompositeOperation = "lighter"; for (let i = 0; i < 22; i++) { const u = (t * (0.018 + (i % 5) * 0.004) + i * 0.137) % 1, x = w * (((i * 0.618) % 1) + 0.02 * Math.sin(t * 0.3 + i)), y = h * (wide ? 1.02 - u * 1.05 : 0.5 - u * 0.5); light(g, x, y, U * (0.004 + 0.004 * (i % 3)), 0.55 * sun * Math.sin(u * Math.PI)); }   // пыльца в свете
  if (wide) { g.globalAlpha = 1; g.globalCompositeOperation = "destination-out"; const f = g.createLinearGradient(0, h * 0.8, 0, h); f.addColorStop(0, "rgba(0,0,0,0)"); f.addColorStop(1, "rgba(0,0,0,1)"); g.fillStyle = f; g.fillRect(0, h * 0.8, w, h * 0.2 + 1); }   // внизу лианы тают: при прокрутке нет прямого среза
  g.globalAlpha = 1; g.globalCompositeOperation = "source-over";
};

/** «Лучшее, что можно сделать для Господа» (ЧЧ Мадхья 20.6, комментарий): одно зажжённое сердце передаёт свет соседнему, то —
 *  следующему, и вот светится весь мир душ. Место — начало рассказа о Шриле Прабхупаде (слово владельца 28.12.2026). */
interface Soul { x: number; y: number; r: number; z: number; q: number; f: number }
const SOULS: Soul[] = (() => { const rnd = seeded(206), all: Soul[] = []; const N = 210; for (let i = 0; i < N; i++) { const r = i ? Math.sqrt((i + 0.4) / N) : 0, a = i * 2.39996 + (i ? (rnd() - 0.5) * 0.2 : 0); const k = i ? 0.94 + rnd() * 0.12 : 0; const x = Math.cos(a) * r * k, y = Math.sin(a) * r * k; let q = 0, best = 9; for (let j = 0; j < i; j++) { if (all[j].r > r - 0.03) continue; const d = Math.hypot(all[j].x - x, all[j].y - y); if (d < best) { best = d; q = j; } } all.push({ x, y, r, z: 0.62 + 0.5 * (y * 0.5 + 0.5), q, f: rnd() }); } return all; })();
const drawSouls: Draw = (g, w, h, p, t) => {
  g.globalAlpha = 1; g.globalCompositeOperation = "source-over"; g.clearRect(0, 0, w, h); const wide = w >= 735, R = wide ? Math.min(w * 0.4, h * 0.86) : w * 0.47, cx = w / 2, cy = h * (wide ? 0.38 : 0.385), k = wide ? 0.38 : 0.7, u = R * (wide ? 0.0115 : 0.0155); const front = 0.02 + 1.2 * Math.pow(p, 1.25);
  const X = (s: Soul) => cx + s.x * R, Y = (s: Soul) => cy + s.y * R * k - Math.sin(t * 0.5 + s.f * 6.3 + s.x * 3) * u * 0.55; const lit = (s: Soul) => smooth((front - s.r - s.f * 0.05) / 0.06);
  g.globalCompositeOperation = "lighter"; const all = smooth(front); g.save(); g.translate(cx, cy); g.scale(1, k * 1.25); light(g, 0, 0, R * (0.2 + 1.15 * Math.min(1, front)), 0.16 + 0.22 * all); g.restore(); light(g, cx, cy, R * 0.24, 0.35);
  for (const s of SOULS) {
    const x = X(s), y = Y(s), z = u * s.z, on = lit(s); if (on < 1) { g.globalAlpha = 0.46 * (1 - on); g.fillStyle = "rgb(150,112,74)"; g.beginPath(); g.arc(x, y, z * 0.62, 0, TAU); g.fill(); }
    const go = clamp((front - s.r - s.f * 0.05 + 0.1) / 0.12); if (s.r > 0 && go > 0 && go < 1) { const b = SOULS[s.q], e = go * go * (3 - 2 * go), bx = X(b), by = Y(b), up = Math.hypot(x - bx, y - by) * 0.5; for (let j = 0; j < 5; j++) { const v = Math.max(0, e - j * 0.07); light(g, bx + (x - bx) * v, by + (y - by) * v - up * 4 * v * (1 - v) * 0.6, z * (1.5 - j * 0.2), Math.sin(go * Math.PI) * (0.9 - j * 0.16)); } }
    if (on <= 0.01) continue; const beat = 0.86 + 0.14 * Math.sin(t * 1.3 + s.f * 20), first = s.r === 0 ? 2.5 : 1, flare = 1 + 1.4 * on * (1 - on); light(g, x, y, z * 4.2 * first * flare, on * 0.42 * beat); light(g, x, y, z * 1.75 * first * flare, on);
    g.globalAlpha = on * 0.95; g.fillStyle = "rgb(255,247,226)"; g.beginPath(); g.arc(x, y, z * 0.5 * first, 0, TAU); g.fill();
  }
  g.globalAlpha = 1; g.globalCompositeOperation = "source-over";
};

drawDrop.drop = () => { nectar.forEach((c) => { c.width = c.height = 1; }); nectar.clear(); dropPlates(); };
/** Голока Дхама: тысячелепестковый лотос раскрывается розовым, потом золотеет — Навадвипа, — и в конце золото обнимает розовую сердцевину:
 *  «два проявления одной истины». Кадры сняты с настоящим светом. Середина превращения (55–117) ждёт своих кадров: розовое переходит в золотое наплывом. */
const LOTUS = [...Array.from({ length: 55 }, (_, i) => i), ...Array.from({ length: 42 }, (_, i) => 118 + i)];
const lotusTime = (p: number) => (p < 0.29 ? (p / 0.29) * 54 : p < 0.4 ? 54 + smooth((p - 0.29) / 0.11) : 55 + ((p - 0.4) / 0.6) * 41) / 96;
const drawGoloka = film("goloka", LOTUS, lotusTime, (w, h) => { const land = window.innerWidth > window.innerHeight; if (w >= 735 && land) { const s = Math.min(h * 1.02, w * 0.51); return [w * 0.738 - s / 2, h * 0.52 - s / 2, s]; } if (w >= 735) { const s = Math.min(w * 1.02, h * 1.2); return [(w - s) / 2, h * 0.54 - s / 2, s]; } const s = Math.min(w * 1.04, h * 0.72); return [(w - s) / 2, h * 0.285 - s / 2, s]; });
/** Простой холст: та же Земля и те же пути, когда видеопроцессор сцене не по силам. */
const drawOrbit: Draw = (g, w, h, p, t) => {
  g.clearRect(0, 0, w, h); const wide = w >= 735 && window.innerWidth > window.innerHeight, R = wide ? Math.min(w * 0.225, h * 0.39) : Math.min(w * 0.425, h * 0.26), cx = w * (wide ? 0.735 : 0.5), cy = h * (wide ? 0.52 : 0.325), n = rounds(p); earth(g, cx, cy, R, 82, 1); g.lineWidth = 1.4; g.globalCompositeOperation = "lighter";
  for (let k = 0; k < n; k++) { const go = clamp(n - k), a = 0.14 + 0.84 * ((k * 5 / 14 + 0.3) % 1), az = k * 2.4 + t * 0.012; let was: [number, number] | null = null; for (let j = 0; j <= 90 * go; j++) { const f = (j / 90) * TAU, x = Math.cos(f), y = Math.sin(f) * Math.sin(a), z = Math.sin(f) * Math.cos(a), X = x * Math.cos(az) + z * Math.sin(az), Z = z * Math.cos(az) - x * Math.sin(az), at: [number, number] = [cx + X * R * 1.06, cy - y * R * 1.06], show = Z > 0 || Math.hypot(X, y) * 1.06 > 1; if (was && show) { g.strokeStyle = `rgba(255,206,110,${Z > 0 ? 0.85 : 0.3})`; g.beginPath(); g.moveTo(was[0], was[1]); g.lineTo(at[0], at[1]); g.stroke(); } was = at; } }
  g.globalCompositeOperation = "source-over";
};
const FLATS: Record<string, Draw> = Object.fromEntries(Object.keys(PLATES).map((x) => [x, flatPlate(x)]));
/** Без рисунка: крупная мысль на чистом экране. */
const drawPlain: Draw = (g, w, h) => { g.clearRect(0, 0, w, h); };
export const SCENES = { plain: drawPlain, orbit: drawOrbit, vines: drawVines, souls: drawSouls, journey: drawJourney, goloka: drawGoloka, wait: drawWait, hidden: drawHidden, dharma: drawDharma, braid: drawBraid, one: drawOne, tree: drawTree, oceans: drawOceans, drop: drawDrop, garland: drawGarland, name: drawName, hill: drawHill, years: drawYears, lamps: drawLamps, waves: drawWaves, stars: drawStars, heart: drawHeart, voyage: drawVoyage, seed: drawSeed, pillars: drawPillars, dawn: drawPillars, lotuses: drawPillars, };
/** Сколько действия проходит на входе: сцена встаёт уже живой, а не пустой. */
const LEAD: Partial<Record<keyof typeof SCENES, number>> = { orbit: 0.08, vines: 0.34, souls: 0.1, wait: 0.12, hidden: 0.42, dharma: 0.2, braid: 0.12, one: 0.06, tree: 0.08, oceans: 0.12, drop: 0.16, garland: 0.1, name: 0.12, hill: 0.42, years: 0.22, lamps: 0.16, waves: 0.05, stars: 0.12, heart: 0.2, voyage: 0.04, seed: 0.06, pillars: 0.08, dawn: 0.08, lotuses: 0.08, };
/** Где кончается рисунок сцены, в долях её холста: [телефон, широкий экран]. Слово владельца 28.12.2026 о древе и светильниках:
 *  «Наляписто» — слова лежали на рисунке. Теперь на экране один образ, а под ним слова: холст растягивается так, чтобы
 *  этот край пришёлся ровно над первой строкой, сколько бы строк ни было и какой бы ни был телефон. */
const FOOT: Partial<Record<keyof typeof SCENES, [number, number]>> = { orbit: [0.62, 1], vines: [0.56, 1], souls: [0.66, 0.68], wait: [0.62, 1], waves: [0.5, 0.52], tree: [0.61, 1], one: [0.61, 1], lamps: [0.7, 0.7], drop: [0.62, 1], hill: [0.62, 0.68], oceans: [0.84, 0.84], heart: [0.64, 0.64], journey: [0.6, 1], goloka: [0.56, 1], name: [0.6, 1], voyage: [0.6, 1], seed: [0.58, 1], pillars: [0.6, 1], dawn: [0.64, 1], lotuses: [0.6, 1], };
/** Картины, которые на iPad стоя встают над словами, а лёжа и на Маке — рядом с ними. */
const UPRIGHT = new Set<string>(["orbit", "wait", "pillars", "seed", "drop", "dawn", "tree", "one", "journey", "lotuses"]);
export type VisionFx = keyof typeof SCENES;
/** Репетиция: первый раз видеопроцессор собирает каждый приём рисунка заново, и на этот миг страница замирала посреди листания.
 *  Поэтому сцены страницы заранее, пока читают первый экран, по разу рисуются на невидимом холсте — по одной и только в покое. */
export function rehearseScenes(draws: Draw[], w: number, h: number, quiet: () => boolean) {
  const c = easel(); c.width = Math.round(w * 0.5); c.height = Math.round(h * 0.5); const g = c.getContext("2d"); if (!g) return () => { /* нечего снимать */ };
  c.setAttribute("aria-hidden", "true"); c.style.cssText = "position:fixed;left:0;top:0;width:2px;height:2px;opacity:0.01;pointer-events:none;z-index:-1"; document.body.appendChild(c);
  const list = draws.flatMap((d) => [0.3, 0.72, 0.98].map((p) => [d, p] as const)); let i = 0, at = 0; const end = () => { clearTimeout(at); c.remove(); c.width = c.height = 1; };
  // по нескольку рисунков за раз, пока шаг короче шести тысячных: вся репетиция укладывается в первые три секунды на первом экране
  const next = () => { if (i >= list.length) { end(); return; } if (quiet()) { const from = performance.now(); do { const [d, p] = list[i++]; g.setTransform(0.5, 0, 0, 0.5, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = "source-over"; g.clearRect(0, 0, w, h); g.save(); try { d(g, w, h, p, 3); } catch { /* сцена без репетиции */ } g.restore(); } while (i < list.length && performance.now() - from < 6); } at = window.setTimeout(next, 40); };
  at = window.setTimeout(next, 0); return end;
}
/** Чем рисуют сцены этой страницы на простом холсте. Фильм Голоки на репетицию не идёт: его кадры грузятся, когда он близко. */
export const flatDraws = (fx: string[]) => [...new Set(fx)].filter((x) => x in SCENES && !(x in SHADES) && !(x in PLATES) && x !== "oceans" && x !== "braid" && x !== "goloka" && x !== "plain").map((x) => SCENES[x as VisionFx]);
export interface VisionPart { text: string; sign?: string | null; own?: boolean; key?: string; note?: string; name?: string; count?: boolean; eyebrow?: string; honor?: string; img?: string; ar?: [number, number]; alt?: string; who?: { name: string; sign: string; img?: string } }   // honor — полный титул мелкой строкой над именем; name — имя места или мира над словами, who — кто там живёт

/** «1 раз», «2 раза», «14 раз». */
const ROUND_WORDS = () => (english() ? "# time|# times|# times" : "#\u00a0раз|#\u00a0раза|#\u00a0раз");
/** Английская ссылка разбита чертами на книгу, место и примечание; в одной строке остаются книга и место. */
const flat = (s: string) => { const x = s.split("|").filter((y) => !/^~/.test(y)).join(", "); return english() ? x : wholePlace(x); };

/** Сцена: одна мысль на шаг. Одинокий стих стоит целиком, а свет идёт по его предложениям: текст не прыгает. */
export function Vision({ fx, parts, legend, chapter, part, source, lit }: { fx: VisionFx; parts: VisionPart[]; legend?: string; chapter?: string; part?: number; source: (sign: string) => ReactNode; lit: (text: string, key?: string) => ReactNode }) {
  const only = parts.length === 1 && !parts[0].eyebrow ? parts[0] : null;   // слова с именем части стоят как есть, не построчно
  const lines = only ? (only.text.match(/[^.!?]+(?:[.!?]+[»“”’]*)+/g) ?? [only.text]).map((x) => x.trim()) : null;
  const n = lines ? lines.length : parts.length; const fig = useRef<HTMLElement>(null); const foot = FOOT[fx] ?? [0.6, 0.6];
  useEffect(() => {   // --room — от верха экрана до первой строки: столько места у рисунка
    const f = fig.current, st = f?.closest<HTMLElement>(".mds-stage"); if (!f || !st || typeof ResizeObserver === "undefined") return;
    const pin = st.closest(".mds-pin"), list = [...f.querySelectorAll<HTMLElement>(".mds-step")];
    const on = () => {   // слова стоят у нижнего поля; чем их меньше, тем больше места рисунку: «Пустые места!!!!!» (владелец, 28.12.2026)
      const top = f.offsetTop + parseFloat(getComputedStyle(f).paddingTop); st.style.setProperty("--room", `${Math.round(top)}px`); if (!pin) return;
      const aside = fx === "garland" || fx === "plain" || f.offsetTop < 2 || calm(), box = f.querySelector<HTMLElement>(".mds-steps"), full = st.clientHeight; if (aside || !box || list.length < 2) { sky.delete(pin); st.style.removeProperty("--sky"); return; }
      const ends = list.map((x) => top + (x.querySelector(".mds-vision-pic") ? 0 : Math.max(0, box.offsetHeight - x.offsetHeight))), most = Math.max(...ends), k = full && st.clientWidth >= 735 ? (full > st.clientWidth && foot[1] === 1 && UPRIGHT.has(fx) ? foot[0] : foot[1]) : foot[0], tall = Math.min(full * 1.4, most / k); st.style.setProperty("--sky", `${Math.round(most)}px`); sky.set(pin, ends.map((y) => Math.min(1, y / k / tall)));
    }; const ro = new ResizeObserver(on); ro.observe(f); ro.observe(st); list.forEach((x) => ro.observe(x)); on(); return () => ro.disconnect();
  }, []);
  return (
    <Pin len={fx === "plain" ? 1 + (n + 0.15) * 0.8 : 1.8 + n * (n > 6 ? 0.84 : 0.88)} steps={n} className={`mds-vision is-${fx}`} chapter={chapter && typo(chapter)} part={part} style={{ "--foot": foot[0], "--foot-w": foot[1], "--foot-p": foot[1] === 1 && UPRIGHT.has(fx) ? foot[0] : foot[1] } as CSSProperties}>
      {fx !== "plain" && <Canvas draw={PLATES[fx] ? FLATS[fx] : SCENES[fx] ?? drawHill} shade={fx === "oceans" ? twin : fx === "braid" ? streams : PLATES[fx] ?? (SHADES as Partial<Record<string, Shade>>)[fx]} lead={LEAD[fx] ?? 0} className="mds-canvas-full" />}
      <figure ref={fig}>
        <div className={lines ? undefined : "mds-steps"}>
          {lines ? <blockquote className="mds-lines" style={{ ...SCRIPTURE_VOICE, hyphens: "manual" }}>{lines.map((x, k) => <span key={k} data-step={k} className={k ? undefined : "on"}>{typo(x)} </span>)}</blockquote>
            : parts.map((x, k) => (
              <div key={k} {...step(k)}>
                {x.img && <img className="mds-vision-pic" src={x.img} alt={x.alt ?? ""} width={x.ar?.[0]} height={x.ar?.[1]} style={{ "--ar": x.ar ? x.ar[0] / x.ar[1] : 1 } as CSSProperties} loading="lazy" decoding="async" />}
                {x.eyebrow && <h2 className="mds-eyebrow">{typo(x.eyebrow)}</h2>}{x.count && <h3 className="mds-rounds" data-rounds={ROUND_WORDS()}>{ROUND_WORDS().split("|")[2].replace("#", String(ROUNDS))}</h3>}{x.name && <h3>{typo(x.name).replace(/\u00a0(?![—–])/g, " ")}</h3>}
                <blockquote className={x.own ? "own" : x.text.length > 260 ? "long" : undefined} style={x.own ? undefined : { ...SCRIPTURE_VOICE, hyphens: "manual" }}>{x.own ? mind(x.text) : lit(typo(x.text), hotIn(typo(x.text), x.key))}</blockquote>
                {x.honor && <p className="mds-honor">{typo(x.honor)}</p>}{x.sign && (x.own ? <div className="mds-by">{say(x.sign)}</div> : source(x.sign))}
                {x.who && <div className="mds-dwell">{x.who.img && <img src={x.who.img} alt="" loading="lazy" decoding="async" />}<p><small>{typo("Кто здесь обитает")}</small><b>{typo(x.who.name)}</b><cite>{typo(flat(x.who.sign))}</cite></p></div>}
                {x.note && <p className="mds-vision-note">{typo(x.note)}</p>}
              </div>
            ))}
        </div>
        {only?.sign && source(only.sign)}
        {legend && <small>{typo(legend)}</small>}
      </figure>
    </Pin>
  );
}

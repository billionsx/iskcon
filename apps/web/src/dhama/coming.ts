/**
 * Сцены Его прихода и возвращения домой.
 *
 * Слова владельца 28.12.2026: «Гауранга Махапрабху перед тем, как пришел в эту вселенную, предупредил все высшие существа, что он придет»;
 * «Кришна в Кали-югу пришел не один, а он пришел со всеми своими спутниками»; «Важно не то, что просто имя Гауранга вошло в сердце, а то,
 * что оно было получено от духовного учителя»; «Шрила Прабхупада в своих книгах доносит всего два смысла»; «вернуться за одну жизнь на
 * Голоку … и войти в ту лилу Кришны, которая сейчас происходит». На экране один образ из света, слова стоят рядом. Лиц и обликов нет:
 * кого имя назвало, того показывает огонь.
 */
import { easel } from "./gauge";
import { plant } from "./flora";
import { english } from "./lang";
import { clamp, glow, smooth, stamp, type Draw } from "./stage";

type G = CanvasRenderingContext2D;
const TAU = Math.PI * 2;
const seeded = (s: number) => () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
const calm = (g: G) => { g.globalAlpha = 1; g.globalCompositeOperation = "source-over"; };
const light = (g: G, x: number, y: number, r: number, a = 1) => { if (a <= 0.01 || r <= 0) return; g.globalAlpha = a > 1 ? 1 : a; g.drawImage(glow(), x - r, y - r, r * 2, r * 2); };
/** Ровный ореол заданного цвета: тёплый, синий, лунный. */
const halo = (g: G, tone: "gold" | "blue" | "moon", x: number, y: number, r: number, a: number) => {
  if (a <= 0.004 || r <= 0) return; const C = { gold: [255, 182, 92], blue: [70, 120, 255], moon: [190, 212, 255] }[tone];
  const s = stamp(`halo-${tone}`, 256, (q, n) => { const m = n / 2, f = q.createRadialGradient(m, m, 0, m, m, m); for (let i = 0; i <= 12; i++) f.addColorStop(i / 12, `rgba(${C.join(",")},${Math.pow(1 - i / 12, 2.3).toFixed(3)})`); q.fillStyle = f; q.fillRect(0, 0, n, n); });
  g.globalAlpha = a > 1 ? 1 : a; g.drawImage(s, x - r, y - r, r * 2, r * 2);
};
/** Живой огонь заданного цвета: белая сердцевина и цветное сияние. */
const spark = (g: G, tone: "gold" | "blue" | "moon", x: number, y: number, r: number, a = 1) => { if (a <= 0.01) return; halo(g, tone, x, y, r * 4.2, 0.55 * a); halo(g, tone, x, y, r * 1.9, 0.9 * a); const c = tone === "blue" ? "226,236,255" : tone === "gold" ? "255,247,226" : "244,247,255"; const s = stamp(`core-${tone}`, 128, (q, n) => { const m = n / 2, f = q.createRadialGradient(m, m, 0, m, m, m); f.addColorStop(0, `rgb(${c})`); f.addColorStop(0.3, `rgba(${c},0.96)`); f.addColorStop(0.52, `rgba(${c},0.5)`); f.addColorStop(0.76, `rgba(${c},0.12)`); f.addColorStop(1, `rgba(${c},0)`); q.fillStyle = f; q.fillRect(0, 0, n, n); }); g.globalAlpha = a > 1 ? 1 : a; g.drawImage(s, x - r * 0.8, y - r * 0.8, r * 1.6, r * 1.6); };

const kept = new Map<string, { key: string; c: HTMLCanvasElement }>();
function once(name: string, w: number, h: number, draw: (g: G) => void, k = 1) {
  const key = `${w | 0}x${h | 0}`, x = kept.get(name); if (x?.key === key) return x.c; const c = x?.c ?? easel(); c.width = Math.max(1, Math.round(w * k)); c.height = Math.max(1, Math.round(h * k)); const g = c.getContext("2d");
  if (g) { g.setTransform(k, 0, 0, k, 0, 0); draw(g); } kept.set(name, { key, c }); return c;
}
const give = (...names: string[]) => () => { for (const n of names) { const x = kept.get(n); if (x) { x.c.width = x.c.height = 1; kept.delete(n); } } };
/** Номер шага: столько же считает MahabhavaShow, когда меняет слова. */
const at = (p: number, n: number) => p * (n + 0.8);
const STARS = (() => { const r = seeded(1486); return Array.from({ length: 150 }, () => ({ x: r(), y: r(), b: 0.2 + r() * 0.8, q: r() })); })();
const stars = (g: G, w: number, low: number, a: number, t: number) => { g.fillStyle = "rgb(226,232,255)"; for (const s of STARS) { const z = 0.7 + s.b, y = s.y * low; g.globalAlpha = a * s.b * (0.72 + 0.28 * Math.sin(t * 1.1 + s.q * 40)) * clamp((low - y) / 90); g.fillRect(s.x * w - z / 2, y - z / 2, z, z); } };

/* ── Навадвипа: девять островов, лотос из восьми лепестков с Антардвипой в сердцевине («Шри Навадвипа-дхама-махатмья», 3 и 5) ──
 * Порядок парикрамы: Антардвипа, Симантадвипа, Годрумадвипа, Мадхьядвипа, за Гангой Коладвипа, Ритудвипа, Джахнудвипа, Модадрумадвипа, Рудрадвипа. */
export const ISLES = 13;
/** На каком шаге загорается остров: 0 — Антардвипа, дальше лепестки по кругу. */
const DAWN = [2, 3, 4, 5, 6, 7, 8, 9, 10];
const petal = (q: G, x: number, y: number, W: number, H: number) => { q.beginPath(); q.moveTo(x, y); q.bezierCurveTo(x - W * 0.62, y - H * 0.3, x - W * 0.56, y - H * 0.78, x, y - H); q.bezierCurveTo(x + W * 0.56, y - H * 0.78, x + W * 0.62, y - H * 0.3, x, y); q.closePath(); };
/** Лепесток: 0 — ночной, 1 — тёплый, где весть уже принята, 2 — горящий. */
const leaf = (tone: 0 | 1 | 2, W: number, H: number) => once(`isle${tone}`, W * 1.3, H * 1.1, (q) => {
  const x = W * 0.65, y = H * 1.04; petal(q, x, y, W, H); const f = q.createLinearGradient(0, y, 0, y - H), lit = tone > 0;
  if (tone === 1) { f.addColorStop(0, "rgb(98,62,40)"); f.addColorStop(0.45, "rgb(148,100,64)"); f.addColorStop(0.82, "rgb(196,148,100)"); f.addColorStop(1, "rgb(230,194,148)"); } else if (lit) { f.addColorStop(0, "rgb(236,152,72)"); f.addColorStop(0.4, "rgb(244,172,92)"); f.addColorStop(0.8, "rgb(255,212,152)"); f.addColorStop(1, "rgb(255,240,212)"); } else { f.addColorStop(0, "rgb(26,38,58)"); f.addColorStop(0.55, "rgb(20,30,48)"); f.addColorStop(1, "rgb(40,56,84)"); }
  q.fillStyle = f; q.fill(); q.save(); q.clip();
  const side = q.createLinearGradient(x - W * 0.5, 0, x + W * 0.5, 0); side.addColorStop(0, "rgba(0,0,0,0.34)"); side.addColorStop(0.36, "rgba(0,0,0,0)"); side.addColorStop(0.5, `rgba(255,255,255,${lit ? 0.2 : 0.05})`); side.addColorStop(0.64, "rgba(0,0,0,0)"); side.addColorStop(1, "rgba(0,0,0,0.34)"); q.fillStyle = side; q.fillRect(0, 0, W * 1.3, H * 1.1);
  q.lineWidth = 0.8; for (let i = -5; i <= 5; i++) { const k = i / 5.6; q.strokeStyle = lit ? "rgba(150,74,24,0.16)" : "rgba(150,180,230,0.09)"; q.beginPath(); q.moveTo(x, y); q.bezierCurveTo(x + k * W * 0.6, y - H * 0.34, x + k * W * 0.56, y - H * 0.76, x + k * W * 0.05, y - H * 0.985); q.stroke(); }
  q.restore(); petal(q, x, y, W, H); q.lineWidth = 1.1; q.strokeStyle = tone === 1 ? "rgba(255,206,148,0.4)" : lit ? "rgba(255,246,224,0.7)" : "rgba(132,164,220,0.32)"; q.stroke();
}, 2);
export const drawIsles: Draw = (g, w, h, p, t) => {
  calm(g); g.clearRect(0, 0, w, h); const wide = w > 700, foot = wide ? h : h * 0.6, q = at(p, ISLES), cx = w / 2, cy = foot * (wide ? 0.55 : 0.58), R = Math.min(w * 0.455, foot * (wide ? 0.5 : 0.56)), k = 0.66, H = R * 0.72, W = R * 0.6; const all = smooth((q - 11.9) / 0.9);
  stars(g, w, foot * 0.36, 0.5, t);
  // тёмная вода: круги расходятся от лотоса и держат отблеск зажжённых островов
  g.save(); g.translate(cx, cy); g.scale(1, k); let sum = 0; const lit = DAWN.map((s) => { const x = smooth((q - s + 0.1) / 0.5); sum += x; return x; }); const glowing = sum / 9;
  g.globalCompositeOperation = "screen"; halo(g, "blue", 0, 0, R * 1.5, 0.2); halo(g, "gold", 0, 0, R * 1.35, 0.06 + 0.3 * glowing + 0.2 * all); g.lineWidth = 1.2; for (let i = 0; i < 6; i++) { const u = (t * 0.035 + i / 6) % 1, r = R * (0.86 + u * 0.62); g.globalAlpha = 0.2 * Math.sin(u * Math.PI); g.strokeStyle = glowing > 0.5 ? "rgb(255,206,140)" : "rgb(130,164,230)"; g.beginPath(); g.arc(0, 0, r, 0, TAU); g.stroke(); } g.globalCompositeOperation = "source-over";
  const dark = leaf(0, W, H), warm = leaf(1, W, H), gold = leaf(2, W, H), pw = W * 1.3, ph = H * 1.1;
  // дальние лепестки ложатся первыми, ближние — поверх
  const order = [8, 1, 7, 2, 6, 3, 5, 4]; for (const i of order) {
    const a = ((i - 1) * 45 + 22.5) * (Math.PI / 180), on = lit[i], now = on * (1 - smooth((q - DAWN[i] - 0.95) / 0.4)); g.save(); g.rotate(a); const y = -R * 0.24 - R * 0.012 * Math.sin(t * 0.8 + i * 2);
    g.globalAlpha = 1; g.drawImage(on < 0.99 ? dark : warm, -pw / 2, y - H * 1.04, pw, ph); if (on > 0.01 && on < 0.99) { g.globalAlpha = on; g.drawImage(warm, -pw / 2, y - H * 1.04, pw, ph); } const v = Math.max(now, all) * (0.95 + 0.05 * Math.sin(t * 1.2 + i)); if (v > 0.01) { g.globalAlpha = v; g.drawImage(gold, -pw / 2, y - H * 1.04, pw, ph); } g.restore();
  }
  { const on = lit[0], now = Math.max(0, on * (1 - smooth((q - 2.95) / 0.4)), all), r = R * 0.235; g.globalAlpha = 1; const f = g.createRadialGradient(0, -r * 0.2, 0, 0, 0, r); const mix = (a: number[], b: number[]) => `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * on)).join(",")})`; f.addColorStop(0, mix([44, 60, 90], [214, 168, 118])); f.addColorStop(1, mix([22, 32, 50], [140, 94, 58])); g.fillStyle = f; g.beginPath(); g.arc(0, 0, r, 0, TAU); g.fill(); g.lineWidth = 1.2; g.strokeStyle = "rgba(140,172,226,0.4)"; g.stroke();
    if (now > 0.01) { const b = g.createRadialGradient(0, -r * 0.2, 0, 0, 0, r); b.addColorStop(0, "rgb(255,250,232)"); b.addColorStop(0.6, "rgb(255,214,142)"); b.addColorStop(1, "rgb(240,168,84)"); g.globalAlpha = now; g.fillStyle = b; g.beginPath(); g.arc(0, 0, r, 0, TAU); g.fill(); }
    g.fillStyle = on > 0.5 ? "rgb(150,84,30)" : "rgb(126,156,210)"; for (let i = 0; i < 16; i++) { const a = i * 2.4, d = r * 0.8 * Math.sqrt((i + 0.5) / 16); g.globalAlpha = 0.42; g.beginPath(); g.arc(Math.cos(a) * d, Math.sin(a) * d, r * 0.045, 0, TAU); g.fill(); } }
  g.restore();
  // к кому Он пришёл: над островом стоит малый огонь, к нему сходит золотой
  g.globalCompositeOperation = "screen";
  for (let i = 0; i < 9; i++) {
    const on = lit[i]; if (on <= 0.01) continue; const a = i ? ((i - 1) * 45 + 22.5) * (Math.PI / 180) : 0, d = i ? R * 0.62 : 0, x = cx + Math.sin(a) * d, y = cy - Math.cos(a) * d * k; const near = on * (1 - smooth((q - DAWN[i] - 0.95) / 0.4)), come = smooth((q - DAWN[i]) / 0.55), U = R * 0.045;
    halo(g, "gold", x, y, R * 0.42, 0.2 * Math.max(near, all * 0.5)); spark(g, "moon", x + U * 1.5 * near, y + U * 0.2, U * 0.42, (0.5 + 0.5 * near) * (1 - all)); if (near > 0.01) { const up = (1 - come) * R * 0.75; halo(g, "gold", x - U, y - U * 2 - up, U * 7, 0.3 * near); spark(g, "gold", x - U, y - U * 2 - up, U, near); }
  }
  // весть обходит вселенную, и вот Он приходит Сам
  const news = smooth((q - 0.9) / 0.3) * (1 - smooth((q - 2.1) / 0.4)); if (news > 0.01) for (let i = 0; i < 3; i++) { const a = t * 0.5 + i * 2.1, x = cx + Math.cos(a) * R * 1.02, y = cy - foot * 0.18 + Math.sin(a) * R * 0.34; for (let j = 0; j < 7; j++) { const b = a - j * 0.05; light(g, cx + Math.cos(b) * R * 1.02, cy - foot * 0.18 + Math.sin(b) * R * 0.34, R * 0.03 * (1 - j * 0.1), news * (0.7 - j * 0.09)); } spark(g, "gold", x, y, R * 0.018, news); }
  if (all > 0) { const y = cy - R * 0.1 - (1 - all) * foot * 0.5; for (let i = 0; i < 9; i++) halo(g, "gold", cx, y - i * foot * 0.052, R * (0.3 - i * 0.02), 0.14 * all * (1 - i / 9)); halo(g, "gold", cx, y, R * 0.8, 0.34 * all); spark(g, "gold", cx, y, R * 0.075, all); for (let i = 0; i < 26; i++) { const u = (t * (0.05 + (i % 5) * 0.008) + i * 0.137) % 1, a = i * 2.4; light(g, cx + Math.cos(a) * R * (0.12 + u * 0.95), cy + Math.sin(a) * R * k * (0.12 + u * 0.95) - u * R * 0.16, R * 0.016, all * Math.sin(u * Math.PI) * 0.8); } }
  calm(g);
};
drawIsles.drop = give("isle0", "isle1", "isle2");

/* ── два прихода, один круг: спутники Голоки нисходят во Врадж, потом в Навадвипу ── */
const COMPANY = (() => { const r = seeded(1008), N = 54; return Array.from({ length: N }, (_, i) => { const ring = i < 8 ? 0 : i < 26 ? 1 : 2, n = [8, 18, 28][ring], j = ring === 0 ? i : ring === 1 ? i - 8 : i - 26; return { a: (j / n) * TAU + ring * 0.2, d: [0.34, 0.64, 0.95][ring] + (r() - 0.5) * 0.05, f: r(), z: 0.8 + r() * 0.5 }; }).sort((a, b) => Math.sin(a.a) * a.d - Math.sin(b.a) * b.d); })();
export const TWICE = 7;
export const drawTwice: Draw = (g, w, h, p, t) => {
  calm(g); g.clearRect(0, 0, w, h); const wide = w > 760, foot = h * (wide ? 0.62 : 0.6), q = at(p, TWICE), cx = w / 2, cy = foot * (wide ? 0.56 : 0.62), R = Math.min(w * (wide ? 0.34 : 0.455), foot * 0.9), k = wide ? 0.34 : 0.36, U = R * 0.024; stars(g, w, foot * 0.7, 0.6, t);
  const down = clamp(q / 0.8 + 0.25), rise = smooth((q - 1.76) / 0.3), again = clamp((q - 2.04) / 0.6), gold = smooth((q - 1.98) / 0.24); const pair = smooth((q - 3.95) / 0.3);
  g.globalCompositeOperation = "screen"; g.save(); g.translate(cx, cy); g.scale(1, k); halo(g, "blue", 0, 0, R * 1.5, 0.3 * (1 - gold) * smooth(down)); halo(g, "gold", 0, 0, R * 1.6, (0.12 * (1 - gold) + 0.5 * gold * smooth(again * 1.4)) * (1 - rise * (1 - gold))); g.restore();
  // дом, откуда Они приходят: сияние вверху
  halo(g, "gold", cx, -foot * 0.06, R * 0.95, 0.34 + 0.2 * rise * (1 - smooth(again))); const turn = t * 0.045;
  COMPANY.forEach((c, i) => {
    const e1 = smooth(down * 1.7 - c.f * 0.45 - 0.05), e2 = smooth(again * 1.7 - c.f * 0.45), here = gold > 0.5 ? e2 : e1 * (1 - rise); const a = c.a + turn, x = cx + Math.cos(a) * c.d * R * (0.25 + 0.75 * here), y1 = cy + Math.sin(a) * c.d * R * k, y0 = -foot * 0.04, y = y0 + (y1 - y0) * here; if (here <= 0.003) return;
    const beat = 0.84 + 0.16 * Math.sin(t * 1.3 + c.f * 20), z = U * c.z * (0.8 + 0.3 * (Math.sin(a) * 0.5 + 0.5)); const call = pair && (i % 9 === Math.floor(q) % 9) ? 1 + 0.7 * pair : 1; spark(g, gold > 0.5 ? "gold" : "moon", x, y, z * call, clamp(here * 3) * beat); if (here < 0.96) for (let j = 1; j < 5; j++) halo(g, gold > 0.5 ? "gold" : "moon", x, y - j * z * 2.4 * (1 - here) * 2, z * (2.2 - j * 0.3), 0.3 * (1 - j / 5));
  });
  // Он Сам: во Врадже — синий свет и золотой свет рядом, в Навадвипе — один золотой
  const e = smooth(down * 1.4) * (1 - rise), y = cy - R * 0.05, off = R * 0.055; if (e > 0.01) { const Y = -foot * 0.04 + (y + foot * 0.04) * e; halo(g, "blue", cx - off, Y, R * 0.42, 0.8 * e); spark(g, "blue", cx - off, Y, U * 2.3, e); halo(g, "gold", cx + off, Y, R * 0.3, 0.55 * e); spark(g, "gold", cx + off, Y, U * 1.9, e); }
  const o = smooth(again * 1.5); if (o > 0.01) { const Y = -foot * 0.04 + (y + foot * 0.04) * o; halo(g, "gold", cx, Y, R * 0.6, 0.9 * o); halo(g, "blue", cx, Y, R * 0.13, 0.5 * o); spark(g, "gold", cx, Y, U * 2.9, o); }
  calm(g);
};

/* ── имя, полученное от духовного учителя ── */
let nameFace = ""; const face = () => nameFace || (nameFace = (typeof document !== "undefined" && getComputedStyle(document.documentElement).getPropertyValue("--font-display")) || "system-ui, sans-serif");
export const SPARK = 5;
export const drawSpark: Draw = (g, w, h, p, t) => {
  calm(g); g.clearRect(0, 0, w, h); const wide = w > 760, foot = h * (wide ? 0.62 : 0.6), q = at(p, SPARK), S = Math.min(w * (wide ? 0.24 : 0.3), foot * 0.6), cx = w / 2, x0 = cx - S, y0 = foot * 0.5, x1 = cx + S, y1 = foot * 0.67, U = S * 0.062; stars(g, w, foot * 0.8, 0.4, t);
  const go = clamp((q - 0.1) / 0.8), got = smooth((go - 0.86) / 0.14), own = smooth((q - 1.9) / 0.8), hear = smooth((q - 2.9) / 0.3), last = smooth((q - 3.95) / 0.5), beat = 1 + 0.03 * Math.sin(t * 1.4);
  const P = (u: number): [number, number] => [x0 + (x1 - x0) * u, y0 + (y1 - y0) * u - Math.sin(u * Math.PI) * foot * 0.17];
  g.globalCompositeOperation = "screen";
  // сердце учителя горит ровно и не гаснет, сколько бы ни отдало
  halo(g, "gold", x0, y0, Math.min(S * 1.05, foot * 0.4) * beat, 0.62); halo(g, "gold", x0, y0, S * 0.42 * beat, 0.8); spark(g, "gold", x0, y0, U * 2 * beat, 1);
  // сердце ученика: сперва малая искра, потом то же пламя
  halo(g, "moon", x1, y1, S * 0.24, 0.4 * (1 - got)); spark(g, "moon", x1, y1, U * 0.5, 0.7 * (1 - got)); halo(g, "gold", x1, y1, S * (0.3 + 0.5 * own) * beat, 0.7 * got); spark(g, "gold", x1, y1, U * (0.7 + 0.75 * own), got);
  if (hear > 0) for (let i = 0; i < 12; i++) { const u = (t * 0.11 + i / 12) % 1, [x, y] = P(u); spark(g, "gold", x, y, U * 0.2, hear * Math.sin(u * Math.PI) * 0.9); }   // лекции: слушание не прерывается
  if (last > 0) { const x = x1 + S * (wide ? 0.36 : 0.3) * smooth(last), y = y1 - S * (wide ? 0.1 : 0.34); halo(g, "blue", x, y, S * 0.5, 0.8 * last); spark(g, "blue", x, y, U * 1.25, last); }   // так он встретит Кришну
  // имя идёт от сердца к сердцу
  const show = smooth(q / 0.16 + 0.35) * (1 - smooth((go - 0.8) / 0.2)); if (show > 0.01) { const e = go * go * (3 - 2 * go), [x, y] = P(0.18 + e * 0.82), px = S * (0.27 - 0.13 * smooth((go - 0.55) / 0.45)); halo(g, "gold", x, y, px * 2.6, 0.42 * show); g.globalCompositeOperation = "source-over"; g.globalAlpha = show; g.fillStyle = "rgb(255,240,206)"; g.textAlign = "center"; g.textBaseline = "middle"; g.font = `600 ${px}px ${face()}`; g.fillText(english() ? "Gaurāṅga" : "Гауранга", x, y); }
  calm(g);
};

/* ── множество страниц сходится в две строки ── */
export const LINES = 5;
export const drawLines: Draw = (g, w, h, p, t) => {
  calm(g); g.clearRect(0, 0, w, h); const wide = w > 760, foot = h * (wide ? 0.6 : 0.56), q = at(p, LINES), W = Math.min(w * (wide ? 0.46 : 0.8), foot * 1.25), cx = w / 2, top = foot * 0.16, H = foot * 0.68, y1 = foot * 0.4, y2 = foot * 0.62;
  const line = once("line", W, 9, (c) => { const f = c.createLinearGradient(0, 0, W, 0); f.addColorStop(0, "rgba(255,214,140,0)"); f.addColorStop(0.12, "rgba(255,206,128,0.9)"); f.addColorStop(0.5, "rgb(255,246,222)"); f.addColorStop(0.88, "rgba(255,206,128,0.9)"); f.addColorStop(1, "rgba(255,214,140,0)"); c.fillStyle = f; c.fillRect(0, 3.6, W, 1.8); }, 2);
  const one = smooth((q - 0.75) / 0.6), two = smooth((q - 2.72) / 0.5), N = 84; g.globalCompositeOperation = "screen";
  halo(g, "gold", cx, foot * 0.5, W * 0.62, 0.16 * (1 - one)); const along = (y: number, a: number) => { g.save(); g.translate(cx, y); g.scale(1, 0.24); halo(g, "gold", 0, 0, W * 0.66, a); g.restore(); }; along(y1, 0.5 * one * (1 - 0.35 * two)); along(y2, 0.56 * two);
  for (let i = 0; i < N; i++) {
    const u = i / (N - 1), f = (i * 0.618) % 1, book = Math.floor(i / 7), shift = Math.sin(book * 2.7) * W * 0.022, y0 = top + u * H + (book % 2) * 1.2, half = i % 2, home = half ? y2 : y1, e = half ? smooth(two * 1.5 - f * 0.5) : smooth(one * 1.5 - f * 0.5), rest = half ? 1 - one * 0.93 * (1 - two) : 1; const y = y0 + (home - y0) * e + Math.sin(t * 0.7 + i * 0.4) * 0.8 * (1 - e), a = (0.2 + 0.2 * f) * rest * (1 - e * 0.55);
    g.globalAlpha = a; g.drawImage(line, cx - W / 2 + shift * (1 - e), y - 4.5, W, 9);
  }
  const beam = (y: number, a: number) => { if (a <= 0.01) return; g.globalAlpha = a; for (let i = 0; i < 3; i++) g.drawImage(line, cx - W / 2, y - 4.5, W, 9); const x = cx + Math.sin(t * 0.5) * W * 0.34; halo(g, "gold", x, y, W * 0.09, 0.5 * a); }; beam(y1, one * (1 - 0.35 * two)); beam(y2, two);
  calm(g);
};
drawLines.drop = give("line");

/* ── домой и обратно: свет, расцветший на Голоке, возвращается туда, где идёт Лила ── */
const RIM = (() => { const r = seeded(1977); return Array.from({ length: 90 }, () => ({ u: (r() - 0.5) * 2, d: Math.pow(r(), 1.7), f: r(), z: 0.6 + r() * 0.8 })); })();
/** Цветение вокруг Голоки: два венка, дальние цветы мельче и тише. */
const BLOOM = (() => { const r = seeded(51), out: { a: number; d: number; z: number; way: number }[] = []; for (const [n, d, z, way] of [[13, 0.72, 0.25, 1], [21, 1.04, 0.2, -1]] as const) for (let i = 0; i < n; i++) out.push({ a: (i / n) * TAU + (r() - 0.5) * 0.16, d: d + (r() - 0.5) * 0.09, z: z * (0.82 + r() * 0.4), way }); return out.sort((a, b) => Math.sin(a.a) - Math.sin(b.a)); })();
export const RETURN = 7;
export const drawReturn: Draw = (g, w, h, p, t) => {
  calm(g); g.clearRect(0, 0, w, h); const wide = w > 760, foot = h * (wide ? 0.6 : 0.57), q = at(p, RETURN), cx = w / 2, R = wide ? w * 0.82 : w * 1.35, top = foot * 0.86, cy = top + R, U = Math.min(foot * 0.25, w * (wide ? 0.11 : 0.24)), gy = foot * (wide ? 0.37 : 0.4); stars(g, w, top, 0.7, t);
  const come = smooth((q - 3.9) / 1.7), join = smooth((q - 5.75) / 0.6), oh = foot * 0.62;
  const land = once("home", w, oh, (c) => { const y = cy - (top - foot * 0.16); const air = c.createRadialGradient(cx, y, R * 0.985, cx, y, R + foot * 0.15); air.addColorStop(0, "rgba(120,170,255,0.55)"); air.addColorStop(0.18, "rgba(96,146,240,0.26)"); air.addColorStop(0.5, "rgba(70,110,210,0.08)"); air.addColorStop(1, "rgba(60,90,190,0)"); c.fillStyle = air; c.fillRect(0, 0, w, oh); c.beginPath(); c.arc(cx, y, R, 0, TAU); const e = c.createRadialGradient(cx, y, R - foot * 0.34, cx, y, R); e.addColorStop(0, "rgb(0,0,0)"); e.addColorStop(0.6, "rgb(5,9,16)"); e.addColorStop(0.93, "rgb(16,28,40)"); e.addColorStop(1, "rgb(70,104,140)"); c.fillStyle = e; c.fill(); c.globalCompositeOperation = "destination-in"; const m = c.createLinearGradient(0, 0, 0, oh); m.addColorStop(0, "#000"); m.addColorStop(0.5, "#000"); m.addColorStop(0.85, "rgba(0,0,0,0)"); c.fillStyle = m; c.fillRect(0, 0, w, oh); }, Math.min(2, 2400 / w));
  g.globalAlpha = 1; g.drawImage(land, 0, top - foot * 0.16, w, oh);
  g.globalCompositeOperation = "screen"; const span = Math.asin(Math.min(1, (w * 0.4) / R)); for (const s of RIM) { const a = s.u * span, r = R - 3 - s.d * foot * 0.1, x = cx + Math.sin(a) * r, y = cy - Math.cos(a) * r, wave = smooth((join * 1.5 - Math.abs(s.u) * 0.9) / 0.4); spark(g, "gold", x, y, U * 0.011 * s.z * (1 + 0.7 * wave), (0.3 + 0.55 * wave) * (0.8 + 0.2 * Math.sin(t * 1.4 + s.f * 30)) * (1 - s.d * 0.4)); }
  halo(g, "gold", cx, top + 6, U * 2.6, 0.5 * join);
  // Голока цветёт и не меркнет
  halo(g, "gold", cx, gy, U * 2.1, 0.55); halo(g, "gold", cx, gy, U * 1.05, 0.5); g.globalCompositeOperation = "source-over"; for (const f of BLOOM) { const a = f.a + t * 0.02 * f.way, x = cx + Math.cos(a) * U * f.d * 1.5, y = gy + Math.sin(a) * U * f.d * 0.62, far = 0.72 + 0.28 * (Math.sin(a) * 0.5 + 0.5); plant(g, "flower", x, y, U * f.z * far, 0.94, f.a * 3 + Math.sin(t * 0.5 + f.a) * 0.08, 0.5 + 0.42 * far); }
  g.globalCompositeOperation = "screen"; const know = smooth((q - 1.9) / 0.6); halo(g, "blue", cx - U * 0.13, gy, U * 0.42, 0.7 * (1 - know)); spark(g, "blue", cx - U * 0.13, gy, U * 0.07, 1 - know); halo(g, "gold", cx + U * 0.13 * (1 - know), gy, U * (0.4 + 0.3 * know), 0.8); spark(g, "gold", cx + U * 0.13 * (1 - know), gy, U * (0.065 + 0.03 * know), 1);   // двое и Один
  const y = gy + (top - gy) * come, x = cx + Math.sin(come * Math.PI) * U * 1.1; if (come > 0.005 && join < 1) { for (let i = 1; i < 10; i++) { const c = Math.max(0, come - i * 0.022), Y = gy + (top - gy) * c, X = cx + Math.sin(c * Math.PI) * U * 1.1; halo(g, "gold", X, Y, U * (0.15 - i * 0.011), 0.6 * (1 - i / 10) * (1 - join)); } halo(g, "gold", x, y, U * 0.6, 0.6 * (1 - join)); spark(g, "gold", x, y, U * 0.055, 1 - join * 0.4); }
  calm(g);
};
drawReturn.drop = give("home");

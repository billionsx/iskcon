/**
 * Сцены рассказа о Шриле Прабхупаде: храм Радха Дамодар, плавание, семя премы, четыре опоры дхармы.
 *
 * Слово владельца 28.12.2026: «Нужно сказать также про прему высшего порядка, которая есть у Прабхупады и он дал ее в форме
 * семечка. Теперь это семечко дает плоды». На экране один образ, слова стоят под ним. Кадр собирается из готовых пятен света
 * и рисунков живой флоры: фигуры посчитаны один раз, видеопроцессору почти нечего делать.
 */
import { easel } from "./gauge";
import { LEAVES, plant, shoot, sprig } from "./flora";
import { english } from "./lang";
import { clamp, glow, smooth, stamp, type Draw } from "./stage";

type G = CanvasRenderingContext2D;
const TAU = Math.PI * 2;
const seeded = (s: number) => () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
const light = (g: G, x: number, y: number, r: number, a = 1) => { if (a <= 0.01 || r <= 0) return; g.globalAlpha = a > 1 ? 1 : a; g.drawImage(glow(), x - r, y - r, r * 2, r * 2); };
/** Ровный тёплый ореол без белой середины. */
const mist = (g: G, x: number, y: number, r: number, a: number) => { if (a <= 0.004 || r <= 0) return; const s = stamp("gift-mist", 256, (q, n) => { const m = n / 2, f = q.createRadialGradient(m, m, 0, m, m, m); for (let i = 0; i <= 12; i++) f.addColorStop(i / 12, `rgba(255,190,100,${Math.pow(1 - i / 12, 2.3).toFixed(3)})`); q.fillStyle = f; q.fillRect(0, 0, n, n); }); g.globalAlpha = a > 1 ? 1 : a; g.drawImage(s, x - r, y - r, r * 2, r * 2); };
const calm = (g: G) => { g.globalAlpha = 1; g.globalCompositeOperation = "source-over"; };

/** Рисунок под размер сцены: считается один раз, на кадре только копия. */
const kept = new Map<string, { key: string; c: HTMLCanvasElement }>();
function once(name: string, w: number, h: number, draw: (g: G) => void, k = 1) {
  const key = `${w | 0}x${h | 0}`, x = kept.get(name); if (x?.key === key) return x.c; const c = x?.c ?? easel(); c.width = Math.max(1, Math.round(w * k)); c.height = Math.max(1, Math.round(h * k)); const g = c.getContext("2d");
  if (g) { g.setTransform(k, 0, 0, k, 0, 0); draw(g); } kept.set(name, { key, c }); return c;
}
/** Сцена осталась далеко позади: её заготовки отдают память. */
const give = (...names: string[]) => () => { for (const n of names) { const x = kept.get(n); if (x) { x.c.width = x.c.height = 1; kept.delete(n); } } };

const SKY = (() => { const r = seeded(1542); return Array.from({ length: 170 }, () => ({ a: r() * TAU, d: Math.sqrt(r()), b: 0.25 + r() * 0.75, q: r() })); })();
/** Небо медленно поворачивается вокруг точки над сценой: так видно, что проходят годы. */
const sky = (g: G, cx: number, cy: number, R: number, turn: number, a: number, low: number, t: number) => {
  g.fillStyle = "rgb(226,232,255)"; for (const s of SKY) { const y = cy + Math.sin(s.a + turn) * s.d * R; if (y > low) continue; const x = cx + Math.cos(s.a + turn) * s.d * R; const z = 0.7 + s.b * 1.1; g.globalAlpha = a * s.b * (0.75 + 0.25 * Math.sin(t * 1.2 + s.q * 40)) * clamp((low - y) / 60); g.fillRect(x - z / 2, y - z / 2, z, z); }
};

/* ── Радха Дамодар: из одних и тех же дверей ── */
/** Проём храма: фестончатая арка, как во вриндаванских храмах. */
const arch = (g: G, x: number, base: number, W: number, H: number) => {
  const w = W / 2, s = H * 0.56, c = 4; g.beginPath(); g.moveTo(x - w, base); g.lineTo(x - w, base - s); const P = (k: number): [number, number] => { const a = Math.PI * (1 - k); const lift = Math.pow(Math.sin(a), 0.86); return [x + Math.cos(a) * w, base - s - lift * (H - s)]; };
  for (let i = 0; i < c * 2; i++) { const [x0, y0] = P(i / (c * 2)), [x1, y1] = P((i + 1) / (c * 2)); const mx = (x0 + x1) / 2, my = (y0 + y1) / 2, nx = mx - x, ny = my - (base - s), l = Math.hypot(nx, ny) || 1, o = Math.hypot(x1 - x0, y1 - y0) * 0.42; g.quadraticCurveTo(mx + (nx / l) * o, my + (ny / l) * o, x1, y1); }
  g.lineTo(x + w, base); g.closePath();
};
export const drawDamodar: Draw = (g, w, h, p, t) => {
  calm(g); g.clearRect(0, 0, w, h); const wide = w >= 735, foot = h * (wide ? 0.62 : 0.6), H = foot * (wide ? 0.6 : 0.5), W = H * 0.56, cx = w / 2, base = foot * 0.86;
  const years = smooth((p - 0.46) / 0.22), open = smooth(p / 0.16), breath = 1 + 0.018 * Math.sin(t * 1.1);
  sky(g, cx, base, Math.max(w, foot) * 0.78, 0.2 + p * 0.25 + years * 1.5, 0.75, base - 4, t);
  const box = W * 3.8, tall = H * 1.7, up = H * 1.2, art = once("damodar", box, tall, (q) => {
    const x = box / 2, b = up, mix = (p0: number[], p1: number[], k: number, z = 1) => `rgb(${p0.map((v, i) => Math.round((v + (p1[i] - v) * k) * z)).join(",")})`, dark = [34, 21, 13], warm = [206, 126, 54];
    const wall = q.createRadialGradient(x, b - H * 0.45, W * 0.3, x, b - H * 0.45, W * 1.75); wall.addColorStop(0, "rgba(104,64,30,0.7)"); wall.addColorStop(0.45, "rgba(52,31,17,0.5)"); wall.addColorStop(1, "rgba(16,10,6,0)"); q.fillStyle = wall; q.fillRect(0, 0, box, b);
    // пол: свет ложится на каменные плиты и гаснет к зрителю
    q.save(); q.beginPath(); q.moveTo(x - W * 0.62, b); q.lineTo(x + W * 0.62, b); q.lineTo(x + W * 1.5, tall); q.lineTo(x - W * 1.5, tall); q.closePath(); q.clip(); const f = q.createLinearGradient(0, b, 0, tall); f.addColorStop(0, "rgba(226,146,70,0.62)"); f.addColorStop(0.5, "rgba(150,84,36,0.24)"); f.addColorStop(1, "rgba(90,46,18,0)"); q.fillStyle = f; q.fillRect(0, b, box, tall - b); const m = q.createRadialGradient(x, b, 0, x, b, W * 0.62); m.addColorStop(0, "rgba(255,214,142,0.6)"); m.addColorStop(1, "rgba(255,190,110,0)"); q.fillStyle = m; q.fillRect(0, b, box, tall - b); q.strokeStyle = "rgba(30,16,8,0.4)"; q.lineWidth = 1; for (const k of [0.1, 0.26, 0.5]) { const y = b + (tall - b) * k; q.beginPath(); q.moveTo(0, y); q.lineTo(box, y); q.stroke(); } q.restore();
    // анфилада: арка за аркой, каждая дальше и светлее, как в старых храмах Вриндавана
    const N = 6; for (let i = 0; i < N; i++) {
      const k = i / (N - 1), z = (i ? 1.2 - i * 0.135 : 1.32), wd = W * z, hg = H * (1.02 + (z - 1) * 0.62), y = b - (i > 1 ? (i - 1) * H * 0.014 : 0); arch(q, x, y, wd, hg); const g0 = q.createRadialGradient(x, y - hg * 0.38, wd * 0.12, x, y - hg * 0.38, hg * 0.78), lit = Math.pow(k, 1.5); g0.addColorStop(0, mix(dark, warm, lit, 1.22)); g0.addColorStop(0.55, mix(dark, warm, lit, 0.94)); g0.addColorStop(1, mix(dark, warm, lit, 0.5)); q.fillStyle = g0; q.fill();
      q.save(); q.clip(); q.shadowColor = `rgba(12,6,3,${0.85 - 0.35 * k})`; q.shadowBlur = W * 0.16; q.lineWidth = W * 0.05; q.strokeStyle = `rgba(14,8,4,${0.7 - 0.4 * k})`; arch(q, x, y, wd * 1.03, hg * 1.015); q.stroke(); q.restore();   // тень в глубине проёма
      arch(q, x, y, wd, hg); q.lineWidth = i ? 1.3 : 0.8; q.strokeStyle = `rgba(255,${200 + 30 * k | 0},${130 + 60 * k | 0},${0.12 + 0.42 * k})`; q.stroke();   // светлая грань камня
    }
    const y = b - H * 0.056, wd = W * 0.42, hg = H * 0.74; arch(q, x, y, wd, hg); const g1 = q.createRadialGradient(x, y - hg * 0.4, 0, x, y - hg * 0.4, hg * 0.72); g1.addColorStop(0, "rgb(255,238,194)"); g1.addColorStop(0.34, "rgb(255,208,128)"); g1.addColorStop(0.75, "rgb(240,158,72)"); g1.addColorStop(1, "rgb(196,108,42)"); q.fillStyle = g1; q.fill();
    q.globalCompositeOperation = "destination-in"; const e = q.createLinearGradient(0, 0, box, 0); e.addColorStop(0, "rgba(0,0,0,0)"); e.addColorStop(0.24, "#000"); e.addColorStop(0.76, "#000"); e.addColorStop(1, "rgba(0,0,0,0)"); q.fillStyle = e; q.fillRect(0, 0, box, tall);
  }, 2);
  g.globalAlpha = 0.4 + 0.6 * open; g.drawImage(art, cx - box / 2, base - up, box, tall);
  g.globalCompositeOperation = "lighter"; mist(g, cx, base - H * 0.38, H * 0.95 * breath, 0.16 + 0.26 * open); mist(g, cx, base - H * 0.36, H * 0.34 * breath, 0.3 * open);
  // трое выходят и несут прему миру: Шринивас Ачарья, Нароттам дас Тхакур, Шьямананда
  const go = clamp((p - 0.12) / 0.3), way = Math.min(w * 0.46, foot * 0.95); [-1, 0, 1].forEach((d, i) => { const k = clamp(go * 1.5 - i * 0.22); if (k <= 0 || k >= 1) return; const e = smooth(k); const x = cx + (d || 0.32) * way * e * (d ? 1 : 0.9), y = base - H * 0.12 + H * 0.2 * Math.sin(e * Math.PI) * -1 + H * 0.2 * e * (d ? 1 : -2.6); const a = Math.sin(Math.PI * Math.min(1, k * 1.02)); light(g, x, y, H * 0.13, a * 0.8); light(g, x, y, H * 0.035, a); });
  // и через четыреста лет из тех же дверей выходит один, и свет от него — на весь мир
  const one = clamp((p - 0.7) / 0.28), e = smooth(one); if (one > 0) { const x = cx + w * 0.4 * e, y = base - H * 0.16 - foot * 0.52 * Math.sin(e * Math.PI * 0.62), r = H * (0.05 + 0.09 * e); for (let i = 7; i >= 0; i--) { const f = Math.max(0, e - i * 0.028), X = cx + w * 0.4 * f, Y = base - H * 0.16 - foot * 0.52 * Math.sin(f * Math.PI * 0.62); light(g, X, Y, r * (1.2 - i * 0.1), smooth(one / 0.12) * (i ? 0.26 - i * 0.03 : 1)); } light(g, x, y, r * 5, 0.34 * e); }
  calm(g);
};

/* ── плавание: простой вид для браузера без шейдеров ── */
export const drawVoyage: Draw = (g, w, h, p, t) => {
  calm(g); g.clearRect(0, 0, w, h); const low = h * (w >= 735 ? 0.44 : 0.4); sky(g, w / 2, low, Math.max(w, h) * 0.7, 0.4 + p * 0.1, 0.7, low - 6, t); const mx = w * 0.62, my = low * 0.48; g.globalCompositeOperation = "lighter"; light(g, mx, my, h * 0.3, 0.3); light(g, mx, my, h * 0.05, 1); g.globalCompositeOperation = "source-over";
  g.fillStyle = "rgb(120,140,190)"; for (let i = 0; i < 260; i++) { const k = i / 260, y = low + k * k * h * 0.2, z = 1 + k * 3, x = mx + Math.sin(i * 12.9898) * w * (0.05 + k * 0.42) + Math.sin(t * 0.8 + i) * 6; g.globalAlpha = 0.5 * (1 - k) * (0.5 + 0.5 * Math.sin(t * 2 + i * 1.7)); g.fillRect(x, y, 6 + k * 26, z); }
  const S = Math.min(w * 0.3, h * 0.22), x = w * (0.2 + 0.36 * p), y = low + 2 + Math.sin(t * 0.7) * 2; g.globalAlpha = 1; g.fillStyle = "rgb(12,14,20)"; g.fillRect(x - S / 2, y - S * 0.1, S, S * 0.1); g.fillRect(x - S * 0.4, y - S * 0.24, S * 0.16, S * 0.15); g.fillRect(x - S * 0.34, y - S * 0.34, S * 0.05, S * 0.11); g.fillRect(x + S * 0.12, y - S * 0.32, S * 0.014, S * 0.22); g.globalCompositeOperation = "lighter"; light(g, x - S * 0.32, y - S * 0.17, S * 0.05, 1); light(g, x - S * 0.32, y - S * 0.17, S * 0.2, 0.3); calm(g);
};

/* ── семя премы: одно семя света падает на землю, и цветёт весь её край ── */
interface Bloom { u: number; k: number; lean: number; f: number; q: number }
const BED: Bloom[] = (() => { const r = seeded(1966), out: Bloom[] = []; const N = 25; for (let i = 0; i < N; i++) { const s = (i / (N - 1) - 0.5) * 2; const u = s * (0.86 + 0.14 * Math.abs(s)) + (r() - 0.5) * 0.045; out.push({ u, k: (0.72 + r() * 0.5) * (1 - 0.5 * Math.abs(u)), lean: (r() - 0.5) * 0.5 + u * 0.18, f: r(), q: r() }); } return out.sort((a, b) => Math.abs(b.u) - Math.abs(a.u)); })();
const STEM: [string, string, string] = ["rgb(48,62,34)", "rgb(104,124,70)", "rgb(176,188,130)"];
export const drawSeed: Draw = (g, w, h, p, t) => {
  calm(g); g.clearRect(0, 0, w, h); const wide = w >= 735, foot = h * (wide ? 0.6 : 0.56), R = wide ? w * 0.82 : w * 1.35, cx = w / 2, top = foot * (wide ? 0.8 : 0.82), cy = top + R, U = wide ? Math.min(foot * 0.46, w * 0.15) : Math.min(foot * 0.38, w * 0.31);
  sky(g, cx, top, Math.max(w, foot), 0.1 + p * 0.12, 0.55, top - 3, t);
  // земля: тёмная, с тонким живым краем; слова потом стоят на её тёмном теле
  const ow = w, oh = Math.ceil(foot * 0.62 + (h - foot) * 0.5), oy = top - foot * 0.16; const land = once("earth", ow, oh, (q) => {
    const y = cy - oy; const air = q.createRadialGradient(cx, y, R * 0.985, cx, y, R + foot * 0.15); air.addColorStop(0, "rgba(120,170,255,0.5)"); air.addColorStop(0.18, "rgba(96,146,240,0.24)"); air.addColorStop(0.5, "rgba(70,110,210,0.07)"); air.addColorStop(1, "rgba(60,90,190,0)"); q.fillStyle = air; q.fillRect(0, 0, ow, oh);
    q.beginPath(); q.arc(cx, y, R, 0, TAU); const e = q.createRadialGradient(cx, y, R - foot * 0.34, cx, y, R); e.addColorStop(0, "rgb(0,0,0)"); e.addColorStop(0.6, "rgb(5,9,16)"); e.addColorStop(0.93, "rgb(16,28,40)"); e.addColorStop(1, "rgb(64,98,132)"); q.fillStyle = e; q.fill();
    q.globalCompositeOperation = "destination-in"; const m = q.createLinearGradient(0, 0, 0, oh); m.addColorStop(0, "#000"); m.addColorStop(0.55, "#000"); m.addColorStop(1, "rgba(0,0,0,0)"); q.fillStyle = m; q.fillRect(0, 0, ow, oh);
  }, Math.min(2, 2400 / w)); g.globalAlpha = 1; g.drawImage(land, 0, oy, ow, oh);
  const fall = clamp(p / 0.2), hit = smooth((p - 0.18) / 0.08), front = clamp((p - 0.2) / 0.5) * 1.25, half = wide ? Math.asin(Math.min(1, (w * 0.36) / R)) : Math.asin(Math.min(1, (w * 0.36) / R));
  const at = (u: number, up = 0): [number, number] => { const a = u * half; return [cx + Math.sin(a) * (R + up), cy - Math.cos(a) * (R + up)]; };
  g.globalCompositeOperation = "lighter"; const sun = smooth(front); mist(g, cx, top, U * (1.1 + 1.6 * sun), 0.5 * hit); for (let i = -5; i <= 5; i++) { const u = i / 5.4, on = smooth((front - Math.abs(u)) / 0.16); const [x, y] = at(u); mist(g, x, y, U * 0.8, 0.3 * on); }
  if (fall < 1 || hit < 1) { const e = fall * fall, y = foot * 0.04 + (top - foot * 0.04) * e, r = U * 0.075; for (let i = 6; i > 0; i--) light(g, cx, y - i * U * 0.075 * e, r * (1 - i * 0.12), 0.5 - i * 0.07); light(g, cx, y, r * 4, 0.55 * (1 - hit)); light(g, cx, y, r * 1.5, 1 - hit * 0.6); }
  g.globalCompositeOperation = "source-over";
  for (let i = 0; i < BED.length; i++) {
    const b = BED[i], d = front - Math.abs(b.u); if (d <= 0) continue; const k = smooth(d / 0.3), wake = smooth((d - 0.14) / 0.22), S = U * b.k, [x0, y0] = at(b.u, -2), a = b.u * half + b.lean * 0.55 + Math.sin(t * 0.6 + b.f * 9) * 0.025, H = S * 0.8 * k; const bend = b.lean * S * 0.24, x1 = x0 + Math.sin(a) * H, y1 = y0 - Math.cos(a) * H, mx = (x0 + x1) / 2 - bend * Math.cos(a), my = (y0 + y1) / 2;
    const pts: number[] = []; for (let j = 0; j <= 7; j++) { const s = j / 7, n = 1 - s; pts.push(n * n * x0 + 2 * n * s * mx + s * s * x1, n * n * y0 + 2 * n * s * my + s * s * y1); } shoot(g, pts, (j) => Math.max(1.1, S * 0.034 * (1 - j * 0.07)), STEM);
    for (const [q, side] of [[0.08, -1], [0.14, 1], [0.34, -1], [0.55, 1]] as const) { const j = Math.round(q * 7) * 2, L = S * (0.44 - q * 0.22) * smooth((k - q * 0.6) / 0.5); if (L > 1) sprig(g, LEAVES[(i + (side > 0 ? 0 : 1)) % 3], pts[j], pts[j + 1], L, a - Math.PI / 2 + side * (0.95 + b.q * 0.25) + Math.sin(t * 0.7 + i) * 0.03, 1, side); }
    if (wake < 1) sprig(g, "bud", x1, y1, S * 0.36 * k * (1 - 0.5 * smooth(wake / 0.3)), a - Math.PI / 2, 1 - smooth((wake - 0.06) / 0.22)); if (wake > 0) plant(g, "flower", x1, y1, S * (0.16 + 0.48 * wake), smooth((wake - 0.04) / 0.2), b.f * 6 + (1 - wake) * -0.8, 0.86);
  }
  // раскрывшись, каждый цветок сам отдаёт семена света дальше
  const give = smooth((p - 0.66) / 0.2); if (give > 0) { g.globalCompositeOperation = "lighter"; for (let i = 0; i < 46; i++) { const b = BED[i % BED.length], u = (t * (0.05 + (i % 7) * 0.006) + i * 0.137) % 1, S = U * b.k, [x, y] = at(b.u, S * 0.95), go = Math.sin(u * Math.PI); const X = x + (Math.sin(i * 7.1) * 0.5 + b.u) * U * 0.9 * u, Y = y - U * 1.05 * u - Math.sin(t + i) * 3; light(g, X, Y, U * (0.02 + 0.012 * (i % 3)), give * go * 0.95); } }
  calm(g);
};

/* ── четыре опоры дхармы (ШБ 1.17.24) ── */
const FOUR = { ru: ["аскетизм", "чистота", "милосердие", "правдивость"], en: ["austerity", "cleanliness", "mercy", "truthfulness"] };
export const drawPillars: Draw = (g, w, h, p, t) => {
  calm(g); g.clearRect(0, 0, w, h); const wide = w >= 735, foot = h * (wide ? 0.62 : 0.6), span = Math.min(w * (wide ? 0.62 : 0.94), foot * 1.5), cx = w / 2, base = foot * 0.82, H = Math.min(foot * 0.58, span * 0.72), W = span * 0.082, topY = base - H;
  const make = (on: boolean) => once(on ? "pillar1" : "pillar0", W * 2.6, H + W, (q) => {   // ствол с каннелюрами, база и капитель
    const x = W * 1.3; const body = q.createLinearGradient(x - W / 2, 0, x + W / 2, 0); const C = on ? ["rgb(92,58,22)", "rgb(255,236,186)", "rgb(238,186,96)", "rgb(96,56,20)"] : ["rgb(16,17,21)", "rgb(74,77,88)", "rgb(48,50,58)", "rgb(13,14,17)"]; body.addColorStop(0, C[0]); body.addColorStop(0.34, C[1]); body.addColorStop(0.62, C[2]); body.addColorStop(1, C[3]);
    q.fillStyle = body; q.beginPath(); q.moveTo(x - W * 0.42, W * 0.7); q.quadraticCurveTo(x - W * 0.52, H * 0.6, x - W * 0.5, H - W * 0.1); q.lineTo(x + W * 0.5, H - W * 0.1); q.quadraticCurveTo(x + W * 0.52, H * 0.6, x + W * 0.42, W * 0.7); q.closePath(); q.fill();
    q.globalAlpha = on ? 0.2 : 0.34; q.fillStyle = on ? "rgb(110,64,20)" : "rgb(8,8,10)"; for (let i = -3; i <= 3; i++) { const f = i / 3.6, X = x + Math.sin(f * 1.35) * W * 0.44; q.fillRect(X - W * 0.018, W * 0.78, W * 0.036, H - W * 1.1); } q.globalAlpha = 1;
    const slab = (y: number, k: number, d: number) => { const f = q.createLinearGradient(x - W * k, 0, x + W * k, 0); f.addColorStop(0, C[0]); f.addColorStop(0.36, C[1]); f.addColorStop(1, C[3]); q.fillStyle = f; q.beginPath(); q.roundRect(x - W * k, y, W * k * 2, d, d * 0.42); q.fill(); }; slab(W * 0.46, 0.54, W * 0.22); slab(W * 0.16, 0.7, W * 0.34); slab(H - W * 0.22, 0.6, W * 0.2); slab(H - W * 0.06, 0.74, W * 0.26);
  }, 2);
  const dim = smooth((p - 0.26) / 0.18), back = (i: number) => smooth((p - 0.62 - i * 0.055) / 0.09); const lit = [0, 1, 2, 3].map((i) => (i === 3 ? 1 - 0.45 * dim * (1 - back(0)) : clamp(1 - dim + back(i)))), all = (lit[0] + lit[1] + lit[2] + lit[3]) / 4;
  g.globalCompositeOperation = "lighter"; mist(g, cx, base - H * 0.45, span * 0.72, 0.1 + 0.3 * all); g.globalCompositeOperation = "source-over";
  // земля, которую держит дхарма: ровный светлый край над четырьмя опорами
  const k = 0.35 + 0.65 * all, beam = once("beam", span * 1.12, W * 1.5, (q) => { const L = span * 1.12, f = q.createLinearGradient(0, 0, L, 0); f.addColorStop(0, "rgba(255,226,160,0)"); f.addColorStop(0.12, "rgb(214,160,80)"); f.addColorStop(0.5, "rgb(255,242,204)"); f.addColorStop(0.88, "rgb(214,160,80)"); f.addColorStop(1, "rgba(255,226,160,0)"); q.fillStyle = f; q.beginPath(); q.roundRect(0, W * 0.5, L, W * 0.42, W * 0.2); q.fill(); }, 2); g.globalAlpha = k; const tilt = Math.sin(t * 0.9) * 0.002 * (1 - all) * 4 + 0.012 * (1 - all); g.save(); g.translate(cx, topY); g.rotate(tilt); g.drawImage(beam, -span * 0.56, -W * 0.84, span * 1.12, W * 1.5); g.restore();
  const names = english() ? FOUR.en : FOUR.ru, px = wide ? 17 : Math.min(13, w * 0.033); g.textAlign = "center"; g.textBaseline = "top"; g.font = `500 ${px}px -apple-system, BlinkMacSystemFont, "SF Pro Text", "Helvetica Neue", sans-serif`;
  for (let i = 0; i < 4; i++) {
    const x = cx + (i - 1.5) * span * 0.245, on = lit[i], bw = W * 2.6, bh = H + W; g.globalAlpha = 1; g.drawImage(make(false), x - bw / 2, topY, bw, bh); g.globalAlpha = on; g.drawImage(make(true), x - bw / 2, topY, bw, bh);
    g.globalCompositeOperation = "lighter"; mist(g, x, base - H * 0.5, H * 0.5, 0.2 * on); mist(g, x, base + W * 0.2, W * 1.9, 0.34 * on); g.globalCompositeOperation = "source-over"; g.globalAlpha = 0.46 + 0.54 * on; g.fillStyle = "rgb(245,245,247)"; g.fillText(names[i], x, base + W * 0.62);
  }
  calm(g);
};
drawDamodar.drop = give("damodar"); drawSeed.drop = give("earth"); drawPillars.drop = give("pillar0", "pillar1", "beam");

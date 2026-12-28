/**
 * Голока: Вриндаван и Маяпур. Путь души до неё — в ascent.tsx.
 *
 * Слово владельца 28.12.2026: «визуализировать и анимировать путешествие души с планеты Земля до Голоки Дхамы согласно
 * Шримад Бхагаватам и Брихад Бхагаватамрита… две части — Мадхурья и Аударья». Порядок миров — ШБ 2.2.24–28,
 * «Брихад-Бхагаватамрита», часть 2, и ЧЧ Мадхья 21.50–54; слова каждой ступени лежат в original-extras.json.
 * Холсты рисуют только миры и свет: ни Божеств, ни личностей здесь нет.
 */
import { sprig } from "./flora";
import { clamp, glow, smooth, stamp, type Draw } from "./stage";

const TAU = Math.PI * 2; type G = CanvasRenderingContext2D; type RGB = [number, number, number];
const seeded = (s: number) => () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
const css = (c: RGB, a = 1) => `rgba(${c[0]},${c[1]},${c[2]},${(a < 0 ? 0 : a > 1 ? 1 : a).toFixed(3)})`;
const mix = (a: RGB, b: RGB, k: number): RGB => [0, 1, 2].map((i) => Math.round(a[i] + (b[i] - a[i]) * k)) as RGB;
const spark = (g: G, x: number, y: number, r: number, a: number) => { if (a <= 0.01 || r <= 0) return; g.globalAlpha = a > 1 ? 1 : a; g.drawImage(glow(), x - r, y - r, r * 2, r * 2); };
/** Мягкий свет любого цвета: оттиск на цвет, дальше только копия. */
const halo = (g: G, x: number, y: number, r: number, c: RGB, a: number) => { if (a <= 0.01 || r <= 0) return; const s = stamp("h" + c, 192, (q, n) => { const m = n / 2; const f = q.createRadialGradient(m, m, 0, m, m, m); f.addColorStop(0, css(c, 1)); f.addColorStop(0.35, css(c, 0.36)); f.addColorStop(0.7, css(c, 0.09)); f.addColorStop(1, css(c, 0)); q.fillStyle = f; q.fillRect(0, 0, n, n); }); g.globalAlpha = a > 1 ? 1 : a; g.drawImage(s, x - r, y - r, r * 2, r * 2); g.globalAlpha = 1; };
/** Река из бегущих искр по кривой. */
const stream = (g: G, at: (u: number) => [number, number], upTo: number, R: number, c: RGB, a: number, t: number) => {
  if (a <= 0.01 || upTo <= 0.01) return; g.globalCompositeOperation = "lighter"; for (let i = 0; i <= 13; i++) { const u = i / 13; if (u > upTo) break; const [x, y] = at(u); halo(g, x, y, R * 0.24, c, 0.3 * a); }
  for (let i = 0; i < 190; i++) { const v = (Math.sin(i * 91.7) + 1) / 2, k = (Math.sin(i * 47.3) + 1) / 2; const u = (i / 190 + t * (0.028 + 0.03 * k)) % 1; if (u > upTo) continue; const [x, y] = at(u); const off = (v - 0.5) * R * 0.1; const z = 0.8 + 1.5 * k * (1 - Math.abs(v - 0.5)); g.globalAlpha = a * (0.3 + 0.7 * k) * Math.min(1, u * 12, (1 - u) * 12 + (upTo < 1 ? 1 : 0)); g.fillStyle = css(mix(c, [255, 255, 255], 0.25 + 0.6 * k)); g.fillRect(x + off * 0.5, y + off, z, z); }
  g.globalAlpha = 1; g.globalCompositeOperation = "source-over";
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
const abodes = (() => { const rnd = seeded(2224); return Array.from({ length: 46 }, () => ({ x: rnd(), y: rnd(), d: Math.pow(rnd(), 1.7), b: rnd() })); })();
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
  const still = t === 0 && p === 1; const q = still ? 0.95 : p * (PARTS + 0.8); const wide = w > 760; g.globalAlpha = 1; g.globalCompositeOperation = "source-over"; g.clearRect(0, 0, w, h);
  const cx = w / 2, cy = h * (wide ? 0.4 : 0.41); const big = Math.min(w * 0.35, h * 0.2), half = Math.min(w * 0.19, h * 0.18); const gap = wide ? Math.min(w * 0.2, h * 0.42) : w * 0.245;
  const on = (from: number, to: number, s = 0.35) => smooth((q - from + s / 2) / s) * (1 - smooth((q - to + s / 2) / s));
  const split = smooth((q - 0.25) / 0.6); const V = on(1, 3), M = on(3, 4), pair = 1 - V - M; const tell = smooth((q - 4) / 0.4) * (1 - smooth((q - 8) / 0.4)); const one = smooth((q - 8.05) / 0.7);
  const nowV = on(4.05, 6), make = on(6, 8.1, 0.4);   // 4–5: миры исходят от Кришны; 6–7: Радхарани создаёт Маяпур
  halo(g, cx, cy, Math.max(w, h) * 0.6, [150, 84, 120], 0.22);
  for (const s of abodes) { g.globalCompositeOperation = "lighter"; spark(g, s.x * w, ((s.y + t * 0.003 * s.d + p * 0.16 * s.d) % 1) * h, 1.2 + 4 * s.d, (0.3 + 0.3 * s.b) * Math.min(1, ((s.y + t * 0.003 * s.d + p * 0.16 * s.d) % 1) * 5)); } g.globalCompositeOperation = "source-over";

  if (split < 1) abode(g, cx, cy, big, 1, 1 - split, t);
  const apart = gap * (1 - one); const vx = cx - apart * (1 - V) * (1 - nowV), mx = cx + apart * (1 - M) * (1 - make); const rV = half + (big - half) * Math.max(V, nowV * 0.7, one), rM = half + (big - half) * Math.max(M, make, one);
  const aV = split * clamp(1 - M - make), aM = split * clamp(1 - V - tell + make); const made = q > 5.6 && q < 8.05 ? smooth((q - 6.05) / 1.25) : 1;
  if (nowV > 0.01) for (let i = 0; i < 46; i++) { const u = (t * 0.045 + i / 46) % 1; const an = i * 2.4; const r = big * (0.3 + u * 2.3); const X = cx + Math.cos(an) * r, Y = cy + Math.sin(an) * r * 0.72; const s = big * 0.03 + big * 0.075 * u; const k = nowV * Math.sin(u * Math.PI) * smooth((q - 4) / 0.8); halo(g, X, Y, s * 1.7, [110, 140, 236], 0.34 * k); g.globalAlpha = k * 0.85; g.strokeStyle = i % 3 ? "rgb(190,206,255)" : "rgb(255,220,150)"; g.lineWidth = 1; g.beginPath(); g.arc(X, Y, s, 0, TAU); g.stroke(); g.globalAlpha = 1; }
  if (one > 0) { vrindavan(g, vx, cy, rV, aV * (1 - 0.35 * one), t, 1); mayapur(g, mx, cy, rM * (1 - 0.32 * one), clamp(aM + one) * (0.6 + 0.4 * one), t, 1); g.globalCompositeOperation = "lighter"; halo(g, cx, cy, big * 2 * one, [255, 200, 150], 0.14 * one); g.globalCompositeOperation = "source-over"; }
  else { vrindavan(g, vx, cy, rV, aV, t, V > 0.02 ? smooth((q - 0.9) / 0.9) : 1); mayapur(g, mx, cy, rM, aM, t, made); }
  if (pair < 0) g.globalAlpha = 1;
};

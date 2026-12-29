/**
 * Раджастанская лиана: рисунок. Ничего не знает о странице: получает кисть, размеры и длину выросшего стебля.
 *
 * Просьба владельца 29.12.2026: «На протяжении всей презентации с боку сделай в стиле раджастанском лианы, которые ползут
 * анимировано аккуратно и очень очень стильно».
 *
 * Построение взято у бордюров раджастанских миниатюр и росписей («бел», вьющийся побег): стебель идёт мягкой волной, в каждом её
 * изгибе завиток, в сердце завитка цветок; листья двухтонные, с тонкой жилкой, как их пишут тонкой кистью по золоту. Рисунок свой.
 * Семья та же, что у лианы бхакти и лиан бимба: белый пятилепестковый цветок, бутон лотоса и плод бимба, но всё приглушено золотом.
 *
 * Весь рост — одно число tip: сколько точек стебля уже выросло. Одинаковый tip всегда даёт одинаковый рисунок, поэтому выросшую
 * часть можно нарисовать один раз и больше не трогать (WAKE — на сколько точек позади кончика ещё что-то раскрывается).
 */
export type G = CanvasRenderingContext2D;
/** w — ширина полосы; half — длина одного изгиба; lean — тонкая лиана для iPhone: без завитков, только волна, листья и мелкие цветы. */
export interface Bel { w: number; len: number; half: number; n: number; lean: boolean; seed: number; wake: number }

const TAU = Math.PI * 2, clamp = (x: number, a = 0, b = 1) => (x < a ? a : x > b ? b : x);
const ease = (x: number) => { const t = clamp(x); return 1 - (1 - t) * (1 - t) * (1 - t); }, soft = (x: number) => { const t = clamp(x); return t * t * (3 - 2 * t); };
const rnd = (n: number) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

/* краски: мягкое золото, как стёртая позолота; ivory — лепестки, madder — плод бимба (марена, а не алый) */
const GOLD = "rgb(178,139,76)", LIGHT = "rgb(222,188,122)", DEEP = "rgb(112,82,40)", IVORY = "rgb(236,216,172)", CREAM = "rgb(202,172,116)", MADDER = "rgb(150,58,42)", ROSE = "rgb(206,122,92)", LINE = "rgba(48,32,12,0.85)";

/** Мера лианы для промежутка длиной len: целое число изгибов, чтобы она начиналась и кончалась завершённо. */
export function bel(w: number, len: number, lean: boolean, seed: number): Bel {
  const want = lean ? w * 2.5 : w * 0.98, n = Math.max(2, Math.round(len / want)); const half = len / n;
  return { w, len, half, n, lean, seed, wake: half * 2.6 };
}
/** Ось стебля. s у изгиба k: в какую сторону он выгнут. */
const bend = (b: Bel) => b.w * (b.lean ? 0.2 : 0.29), mid = (b: Bel) => b.w * 0.5;
export function axis(b: Bel, y: number): number {
  const a = bend(b) * soft(y / (b.half * 0.8)) * soft((b.len - y) / (b.half * 0.55)); return mid(b) + a * Math.sin((y / b.half) * Math.PI) * (b.seed % 2 ? -1 : 1);
}
const side = (b: Bel, k: number) => (k % 2 ? -1 : 1) * (b.seed % 2 ? -1 : 1);
const slope = (b: Bel, y: number) => (axis(b, y + 1) - axis(b, y - 1)) / 2;

/** Лента переменной толщины: тело и тонкий светлый край. */
function ribbon(g: G, p: number[], wide: (i: number, n: number) => number, body: string, edge: string | null) {
  const n = p.length / 2; if (n < 2) return; const L: number[] = [], R: number[] = [];
  for (let i = 0; i < n; i++) {
    const a = Math.max(0, i - 1) * 2, c = Math.min(n - 1, i + 1) * 2, dx = p[c] - p[a], dy = p[c + 1] - p[a + 1], d = Math.hypot(dx, dy) || 1, h = wide(i, n) / 2;
    L.push(p[i * 2] - (dy / d) * h, p[i * 2 + 1] + (dx / d) * h); R.push(p[i * 2] + (dy / d) * h, p[i * 2 + 1] - (dx / d) * h);
  }
  g.beginPath(); g.moveTo(L[0], L[1]); for (let i = 2; i < L.length; i += 2) g.lineTo(L[i], L[i + 1]); for (let i = R.length - 2; i >= 0; i -= 2) g.lineTo(R[i], R[i + 1]); g.closePath(); g.fillStyle = body; g.fill();
  if (edge) { g.beginPath(); g.moveTo(L[0], L[1]); for (let i = 2; i < L.length; i += 2) g.lineTo(L[i], L[i + 1]); g.strokeStyle = edge; g.lineWidth = Math.max(0.4, wide(n >> 1, n) * 0.3); g.stroke(); }
}
/** Лист: растёт из точки, изогнут как сабля, две стороны разного тона, жилка тонкой кистью. o — раскрытие. */
function leaf(g: G, x: number, y: number, len: number, ang: number, curl: number, o: number, fine: boolean) {
  if (o <= 0.02) return; const e = ease(o), l = len * (0.25 + 0.75 * e), h = l * (0.07 + 0.125 * e), c = l * curl * 0.42;
  g.save(); g.translate(x, y); g.rotate(ang);
  const tip = () => [l, c * 1.25] as const, [tx, ty] = tip();
  g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(l * 0.18, -h * 1.15, l * 0.62, -h * 1.25 + c * 0.35, tx, ty); g.quadraticCurveTo(l * 0.52, c * 0.3, 0, 0); g.fillStyle = LIGHT; g.fill();
  g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(l * 0.14, h * 1.0, l * 0.6, h * 1.2 + c * 0.6, tx, ty); g.quadraticCurveTo(l * 0.52, c * 0.3, 0, 0); g.fillStyle = GOLD; g.fill();
  if (fine) {
    g.strokeStyle = LINE; g.lineWidth = 0.55; g.beginPath(); g.moveTo(l * 0.06, 0); g.quadraticCurveTo(l * 0.52, c * 0.3, l * 0.9, c * 1.02); g.stroke();
  }
  g.restore();
}
/** Лепесток вдоль оси x. */
function petal(g: G, l: number, h: number, fill: string, dark: string | null) {
  g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(l * 0.2, -h * 1.05, l * 0.82, -h * 1.05, l, 0); g.bezierCurveTo(l * 0.82, h * 1.05, l * 0.2, h * 1.05, 0, 0); g.fillStyle = fill; g.fill();
  if (dark) { g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(l * 0.45, h * 0.35, l * 0.96, 0); g.bezierCurveTo(l * 0.82, h * 1.05, l * 0.2, h * 1.05, 0, 0); g.fillStyle = dark; g.fill(); }
}
/** Раскрытый цветок: пять лепестков, как у лианы бхакти. */
function bloom(g: G, x: number, y: number, r: number, turn: number, o: number, fine: boolean) {
  if (o <= 0.02) return; const e = ease(o); g.save(); g.translate(x, y); g.rotate(turn - (1 - e) * 0.9);
  if (fine) for (let i = 0; i < 5; i++) { g.save(); g.rotate(((i + 0.5) / 5) * TAU); petal(g, r * 0.86 * e, r * 0.16 * e, GOLD, null); g.restore(); }
  for (let i = 0; i < 5; i++) { g.save(); g.rotate((i / 5) * TAU); petal(g, r * (0.3 + 0.7 * e), r * (0.12 + 0.2 * e), IVORY, fine ? CREAM : null); if (fine) { g.strokeStyle = "rgba(120,84,38,0.7)"; g.lineWidth = 0.4; g.beginPath(); g.moveTo(r * 0.24, 0); g.lineTo(r * 0.7 * e, 0); g.stroke(); } g.restore(); }
  g.beginPath(); g.arc(0, 0, r * 0.17, 0, TAU); g.fillStyle = DEEP; g.fill(); g.beginPath(); g.arc(0, 0, r * 0.1, 0, TAU); g.fillStyle = LIGHT; g.fill(); g.restore();
}
/** Лотос сбоку: чашечка и веер лепестков; o раскрывает веер. */
function lotus(g: G, x: number, y: number, r: number, ang: number, o: number, fine: boolean) {
  if (o <= 0.02) return; const e = ease(o), fan = 0.16 + 0.98 * e; g.save(); g.translate(x, y); g.rotate(ang); g.translate(-r * 0.55, 0);
  const row = [[-1, 0.86, CREAM], [1, 0.86, CREAM], [-0.52, 1, IVORY], [0.52, 1, IVORY], [0, 1.08, IVORY]] as const;
  for (const [k, z, c] of row) { g.save(); g.rotate(k * fan); petal(g, r * 1.3 * z * (0.45 + 0.55 * e), r * 0.27 * (0.6 + 0.4 * e), c, fine ? (c === IVORY ? CREAM : GOLD) : null); if (fine) { g.strokeStyle = "rgba(120,84,38,0.6)"; g.lineWidth = 0.4; g.beginPath(); g.moveTo(r * 0.3, 0); g.lineTo(r * 1.0 * z * (0.45 + 0.55 * e), 0); g.stroke(); } g.restore(); }
  for (const k of [-1, 1]) { g.save(); g.rotate(k * (0.5 + 0.75 * e)); petal(g, r * 0.62, r * 0.14, GOLD, null); g.restore(); }
  g.beginPath(); g.arc(0, 0, r * 0.15, 0, TAU); g.fillStyle = GOLD; g.fill(); g.restore();
}
/** Плод бимба на черешке. */
function bimba(g: G, x: number, y: number, r: number, ang: number, o: number, fine: boolean) {
  if (o <= 0.02) return; const e = ease(o); g.save(); g.translate(x, y); g.rotate(ang); const l = r * 1.7 * (0.35 + 0.65 * e), h = r * 0.46 * (0.4 + 0.6 * e); g.translate(-l * 0.4, 0);
  g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(l * 0.1, -h * 1.35, l * 0.86, -h * 1.3, l, 0); g.bezierCurveTo(l * 0.86, h * 1.3, l * 0.1, h * 1.35, 0, 0); g.fillStyle = MADDER; g.fill();
  if (fine) { g.beginPath(); g.moveTo(l * 0.2, -h * 0.5); g.quadraticCurveTo(l * 0.5, -h * 0.86, l * 0.8, -h * 0.4); g.strokeStyle = ROSE; g.lineWidth = Math.max(0.5, h * 0.2); g.lineCap = "round"; g.stroke(); }
  for (const k of [-0.75, 0, 0.75]) { g.save(); g.rotate(k); petal(g, r * 0.5, r * 0.12, LIGHT, null); g.restore(); } g.restore();
}

/** Завиток в изгибе k: точки спирали от стебля к сердцу. Считается один раз на меру и сторону. */
const curls = new Map<string, number[]>();
function curl(b: Bel, k: number): number[] {
  const key = `${b.w}|${b.half.toFixed(2)}|${b.len.toFixed(1)}|${b.seed % 2}|${k}`; let p = curls.get(key); if (p) return p; if (curls.size > 400) curls.clear(); p = [];
  // побег отходит внутрь изгиба и вьётся в ту же сторону, что и стебель, только круче: так он нигде не ломается
  const s = side(b, k), y0 = (k + 0.1) * b.half, cx = mid(b) - s * b.w * 0.075, cy = (k + 0.56) * b.half, R = b.w * 0.292, N = 64, turn = TAU * 1.3, from = -0.62;
  for (let i = 0; i <= N; i++) {
    const t = i / N, a = from + turn * t, r = R * Math.pow(1 - t, 0.5) * (1 - 0.12 * t), sx = cx + s * Math.cos(a) * r, sy = cy + Math.sin(a) * r, m = soft(t / 0.17), yy = y0 + t * b.half * 2.1;
    p.push(axis(b, yy) * (1 - m) + sx * m, yy * (1 - m) + sy * m);
  }
  curls.set(key, p); return p;
}

/** Нарисовать всё, что попадает между y1 и y2, при выросшем стебле tip. Полоса начинается в (0, 0), лиана растёт вниз. */
export function drawBel(g: G, b: Bel, tip: number, y1: number, y2: number) {
  const { half, len, n, w } = b, fine = w >= 30, thick = b.lean ? clamp(w * 0.062, 0.9, 1.5) : clamp(w * 0.022, 1, 2), end = Math.min(len, tip); if (end <= 2 || y1 > end + half) return;
  const k1 = Math.max(0, Math.floor(y1 / half) - 2), k2 = Math.min(n - 1, Math.ceil(y2 / half) + 1), at = (y: number, over: number) => clamp((tip - y) / over);
  g.lineCap = "round"; g.lineJoin = "round";
  // завитки позади стебля
  if (!b.lean) for (let k = Math.max(1, k1); k <= k2; k++) {
    if (k === n - 1 && n > 2) continue; const p = curl(b, k), y0 = p[1], o = at(y0, half * 1.7); if (o <= 0) continue; const s = side(b, k), N = p.length / 2, m = Math.max(2, Math.round(N * soft(o * 1.05))), q = p.slice(0, m * 2);
    ribbon(g, q, (i, c) => thick * (0.95 - 0.5 * (i / N)) * clamp((c - i) / 7, 0.2, 1), GOLD, fine ? LIGHT : null);
    const put = (t: number, l: number, off: number, cv: number) => { const i = Math.round(t * (N - 1)); if (i + 1 >= m) return; const a = Math.atan2(p[i * 2 + 3] - p[i * 2 + 1], p[i * 2 + 2] - p[i * 2]); leaf(g, p[i * 2], p[i * 2 + 1], w * l, a + s * off, s * cv, clamp((soft(o * 1.05) - t) / 0.34), fine); };
    put(0.27, 0.2, -0.5, 0.9); put(0.41, 0.19, -0.56, 0.95); put(0.55, 0.16, -0.62, 0.95); put(0.35, 0.12, 0.7, -0.8); put(0.49, 0.1, 0.75, -0.8);
    const ex = p[N * 2 - 2], ey = p[N * 2 - 1], op = at(y0 + half * 1.25, half * 1.2), kind = (k + b.seed) % 4, a = Math.atan2(ey - p[N * 2 - 7], ex - p[N * 2 - 8]);
    if (kind === 0 || kind === 2) bloom(g, ex, ey, w * 0.165, k, op, fine); else if (kind === 1) lotus(g, ex, ey, w * 0.135, a, op, fine); else bimba(g, ex, ey, w * 0.13, a, op, fine);
  }
  // стебель
  const from = Math.max(0, y1 - 8), to = Math.min(end, y2 + 8), p: number[] = []; if (to > from) { const st = b.lean ? 3 : 4; for (let y = from; y < to; y += st) p.push(axis(b, y), y); p.push(axis(b, to), to); ribbon(g, p, (i) => { const y = p[i * 2 + 1]; return Math.max(0.35, thick * Math.pow(clamp((end - y) / (half * 1.2)), 0.55) * (0.35 + 0.65 * clamp(y / (half * 0.7)))); }, GOLD, fine ? LIGHT : null); }
  // листья и цветы на стебле
  for (let k = k1; k <= k2; k++) {
    const s = side(b, k), y = (k + 0.5) * half, a = Math.PI / 2; const dir = (yy: number) => Math.atan2(1, slope(b, yy));
    if (b.lean) {
      const L = Math.min(w * 0.52, half * 0.3), a1 = y - half * 0.26, a2 = y + half * 0.12, a3 = y + half * 0.36;
      leaf(g, axis(b, a1), a1, L, dir(a1) + s * 0.62, -s * 0.7, at(a1, half * 0.9), fine); leaf(g, axis(b, a2), a2, L * 0.92, dir(a2) - s * 0.66, s * 0.7, at(a2, half * 0.9), fine);
      if (k < n - 1) { const f = (k + b.seed) % 4, yy = a3, ax = axis(b, yy), ang = dir(yy) + s * 0.9, hx = ax + Math.cos(ang) * w * 0.2, hy = yy + Math.sin(ang) * w * 0.2, o = at(yy, half * 1.3);
        if (f === 0) { twig(g, ax, yy, hx, hy, o, thick); bloom(g, hx, hy, w * 0.2, k, clamp(o * 1.6 - 0.6), fine); } else if (f === 2) { twig(g, ax, yy, hx, hy, o, thick); bimba(g, hx, hy, w * 0.17, ang, clamp(o * 1.6 - 0.6), fine); } else leaf(g, ax, yy, L * 0.7, dir(yy) + s * 0.6, -s * 0.7, at(yy, half * 0.9), fine); }
    } else {
      const a1 = y - half * 0.12, a2 = y + half * 0.2; leaf(g, axis(b, a1), a1, w * 0.23, dir(a1) - s * 0.42, s * 0.9, at(a1, half), fine); leaf(g, axis(b, a2), a2, w * 0.19, dir(a2) - s * 0.4, s * 0.8, at(a2, half), fine);
      void a;
    }
  }
  // начало: два малых листа; конец: бутон лотоса
  if (y1 < half) { const y = half * 0.12; leaf(g, axis(b, y), y, w * (b.lean ? 0.42 : 0.17), Math.PI / 2 - 0.7, 0.6, at(y, half), fine); leaf(g, axis(b, y), y, w * (b.lean ? 0.42 : 0.17), Math.PI / 2 + 0.7, -0.6, at(y, half), fine); }
  if (y2 > len - half) { const o = clamp((tip - len) / (half * 0.9) + 0.1); if (tip >= len - 1) lotus(g, axis(b, len), len + w * (b.lean ? 0.1 : 0.04), w * (b.lean ? 0.24 : 0.125), Math.PI / 2, o, fine); }
}
function twig(g: G, x: number, y: number, tx: number, ty: number, o: number, t: number) { const e = ease(o * 1.8); if (e <= 0.05) return; g.strokeStyle = GOLD; g.lineWidth = t * 0.7; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (tx - x) * e, y + (ty - y) * e); g.stroke(); }
/** Сколько места нужно лиане ниже её длины: под бутон. */
export const TAIL = 0.42;

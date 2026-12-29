/**
 * Земля и настоящий путь Шрилы Прабхупады по ней: счёт сцены «Путешествия» (trip.tsx), без вёрстки.
 *
 * Ход сцены p (0…1) идёт по переездам. Долгий перелёт занимает больше прокрутки, короткая дорога меньше. Камера заранее сглажена и зависит
 * только от хода: листай вперёд или назад, картина та же, и Земля видеопроцессора стоит точно под линиями холста.
 * Плотные места видны ближе: камера подходит к Земле, но край планеты остаётся на месте, обрезать нечего.
 */
import { PLACES, ROAD } from "./travelsData";

const TAU = Math.PI * 2, DEG = Math.PI / 180;
const cl = (x: number, a = 0, b = 1) => (x < a ? a : x > b ? b : x);
const sm = (x: number) => { const k = cl(x); return k * k * (3 - 2 * k); };
type V = [number, number, number];
const vec = (la: number, lo: number): V => { const a = la * DEG, b = lo * DEG; return [Math.cos(a) * Math.cos(b), Math.sin(a), Math.cos(a) * Math.sin(b)]; };
const dot = (a: V, b: V) => cl(a[0] * b[0] + a[1] * b[1] + a[2] * b[2], -1, 1);

/** Один переезд. at и to — где он стоит в ходе пути (0…1); pts — точки дороги, x y z высота. */
export interface Leg { from: number; to: number; year: number; month: number; day: number; loose: boolean; mode: number; far: number; pts: Float32Array; a: number; b: number; twin: boolean }
export const END = 0.88;   // после этой доли хода весь путь пройден и стоят слова «14 раз»
let made: Trip | null = null;
export interface Trip { legs: Leg[]; years: number[]; start: Map<number, number>; cam: Float32Array; N: number; first: number; places: number }

/** Точки дороги по дуге большого круга; самолёт идёт невысокой дугой, остальные лежат на поверхности. */
const run = (stops: V[], lift: boolean, wave: boolean) => {
  const out: number[] = []; stops.slice(1).forEach((q, i) => {
    const p = stops[i], w = Math.acos(dot(p, q)), n = Math.max(2, Math.ceil(w / DEG / (wave ? 0.6 : 3))), s = Math.sin(w), top = lift ? Math.min(0.022, w * 0.03) : 0; let side: V = [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]]; const L = Math.hypot(...side) || 1; side = [side[0] / L, side[1] / L, side[2] / L];
    for (let k = i ? 1 : 0; k <= n; k++) {
      const f = k / n, a = s < 1e-6 ? 1 - f : Math.sin((1 - f) * w) / s, b = s < 1e-6 ? f : Math.sin(f * w) / s, sway = wave ? Math.sin(f * w * 95) * 0.0045 * Math.min(1, f * n * 0.2, (1 - f) * n * 0.2) : 0;   // корабль идёт волной
      out.push(p[0] * a + q[0] * b + side[0] * sway, p[1] * a + q[1] * b + side[1] * sway, p[2] * a + q[2] * b + side[2] * sway, 1 + top * Math.sin(f * Math.PI));
    }
  }); return Float32Array.from(out);
};

export function trip(): Trip {
  if (made) return made; const rows = ROAD.map((x) => { const [who, when, how, via] = x.split(" "); return { at: parseInt(who, 10), loose: who.endsWith("m"), year: 1900 + Number(when.slice(0, 2)), month: Number(when.slice(2, 4)), day: Number(when.slice(4)), mode: Number(how), via: via ? via.split(".").map(Number) : [] }; });
  const spot = (k: number) => vec(PLACES[k][2], PLACES[k][3]), legs: Leg[] = [], known = new Set<string>(); let sum = 0; const cost: number[] = [], look: [number, number, number][] = []; let lon = PLACES[rows[0].at][3]; const first = lon;
  for (let i = 1; i < rows.length; i++) {
    const r = rows[i], from = rows[i - 1].at, road = [from, ...r.via, r.at], pts = road.map(spot); const far = pts.slice(1).reduce((s, q, k) => s + Math.acos(dot(pts[k], q)), 0) / DEG; const key = [from, r.at].sort((x, y) => x - y).join() + r.via.join();
    if (r.year === 1967 && rows[i - 1].year === 1965) { legs.push({ from, to: from, year: 1966, month: 0, day: 0, loose: true, mode: 0, far: 0, pts: new Float32Array(0), a: 0, b: 0, twin: true }); cost.push(2.4); look.push([lon, PLACES[from][2], 26]); }   // весь 1966 год — Нью-Йорк
    legs.push({ from, to: r.at, year: r.year, month: r.month, day: r.day, loose: r.loose, mode: r.mode, far, pts: run(pts, r.mode === 2 || (r.mode === 0 && far > 6), r.mode === 1), a: 0, b: 0, twin: known.has(key) }); known.add(key);
    cost.push(0.7 + 2.3 * Math.sqrt(far / 180) + (r.mode === 1 ? 0.9 : 0) + (rows[i - 1].year !== r.year ? 0.8 : 0));
    for (let k = 1; k < road.length; k++) lon += ((PLACES[road[k]][3] - PLACES[road[k - 1]][3] + 540) % 360) - 180; look.push([lon, PLACES[r.at][2], far]);
  }
  sum = cost.reduce((s, x) => s + x, 0); let run0 = 0; const start = new Map<number, number>(); legs.forEach((l, i) => { l.a = run0 / sum; run0 += cost[i]; l.b = run0 / sum; if (!start.has(l.year)) start.set(l.year, l.a); });
  // камера: цель на каждом переезде, потом мягкое сглаживание по ходу. Долгота развёрнута: Земля не прыгает через линию дат
  const N = 1600, raw = new Float32Array(N * 3), cam = new Float32Array(N * 3); let j = 0; const wide = (d: number) => Math.log(d > 34 ? 7 : d > 16 ? 1.1 : 0.42);
  for (let k = 0; k < N; k++) {
    const u = k / (N - 1); while (j < legs.length - 1 && u > legs[j].b) j++; const l = legs[j], f = sm((u - l.a) / Math.max(1e-6, l.b - l.a)), was = j ? look[j - 1] : [first, PLACES[rows[0].at][2], 40], now = look[j]; const span = Math.max(now[2], (look[j + 1]?.[2] ?? 0) * 0.55, was[2] * 0.4);
    raw[k * 3] = was[0] + (now[0] - was[0]) * f; raw[k * 3 + 1] = was[1] + (now[1] - was[1]) * f; raw[k * 3 + 2] = wide(span);
  }
  const blur = (c: number, half: number) => { for (let k = 0; k < N; k++) { let s = 0, w = 0; for (let d = -half * 2; d <= half * 2; d++) { const q = cl(k + d, 0, N - 1), g = Math.exp(-(d * d) / (half * half)); s += raw[q * 3 + c] * g; w += g; } cam[k * 3 + c] = s / w; } };
  blur(0, 7); blur(1, 11); blur(2, 16);
  return (made = { legs, years: [...start.keys()], start, cam, N, first, places: new Set(rows.map((r) => r.at)).size });
}

/** Взгляд: долгота и широта к зрителю (в радианах) и 1/расстояние камеры (0 — издали, вся половина Земли). */
export function gaze(p: number): { lon: number; lat: number; near: number; go: number; fin: number } {
  const T = trip(), go = cl(p / END), fin = sm(((p - END) / (1 - END)) * 3), x = go * (T.N - 1), i = Math.min(T.N - 2, x | 0), f = x - i, at = (c: number) => T.cam[i * 3 + c] + (T.cam[i * 3 + 3 + c] - T.cam[i * 3 + c]) * f;
  const gap = Math.exp(at(2)), close = 1 / (1 + gap), near = close * (1 - fin), k = sm((close - 0.3) / 0.35), lat = at(1) * (0.55 + 0.4 * k);
  return { lon: (at(0) + 40 * sm((p - END) / (1 - END))) * DEG, lat: (lat + (14 - lat) * fin) * DEG, near, go, fin };
}
export const legAt = (go: number) => { const L = trip().legs; let a = 0, b = L.length - 1; while (a < b) { const m = (a + b) >> 1; if (go > L[m].b) a = m + 1; else b = m; } return a; };

/** Где на сцене стоит планета: слова сами говорят, докуда им нужно место (room — верх слов на телефоне). */
export interface Room { now: number; end: number; bar: number }
export function globeAt(w: number, h: number, fin: number, room: Room): [number, number, number] {
  if (w >= 735 && w > h) return [w * 0.7, h * 0.525, Math.min(w * 0.262, h * 0.405)];
  const low = room.now + (Math.min(room.end, room.now) - room.now) * fin, top = room.bar, R = Math.min(w * 0.43, (low - top) / 2.24, w >= 735 ? h * 0.27 : h); return [w / 2, (top + low) / 2, Math.max(40, R)];
}

/** Рисунок пути поверх Земли. Пройденное тонкое и тихое, нынешний год заметнее, нынешний переезд сияет. */
export function drawRoad(g: CanvasRenderingContext2D, w: number, h: number, p: number, room: Room, spark: HTMLCanvasElement) {
  const T = trip(), { lon, lat, near, go, fin } = gaze(p), [cx, cy, R] = globeAt(w, h, fin, room), c = Math.cos(lon), s = Math.sin(lon), d = Math.cos(lat), e = Math.sin(lat), rim = near, S = near > 0.001 ? Math.sqrt(1 / (near * near) - 1) : 0, D = near > 0.001 ? 1 / near : 0; let X = 0, Y = 0;
  /** Точка Земли на экране: 1 — видна, 0 — за краем. */
  const put = (x: number, y: number, z: number, up: number) => {
    const q = x * c + z * s; let a = (z * c - x * s) * up, b = (y * d - q * e) * up; const v = (y * e + q * d) * up; if (S) { const k = S / (D - v); a *= k; b *= k; } X = cx + a * R; Y = cy - b * R; return v > rim ? 1 : 0;   // за краем планеты линии нет: путь лежит на Земле, а не висит обручем
  };
  /** Линия от начала до доли f; кончик остаётся в X, Y. */
  const trace = (l: Leg, f: number, from = 0) => {
    const P = l.pts, n = P.length / 4 - 1; if (n < 1) return false; const end = n * f, i0 = Math.floor(n * from), last = Math.ceil(end); let pen = false, shown = false;
    for (let i = i0; i <= last; i++) { const o = i * 4; let x = P[o], y = P[o + 1], z = P[o + 2], u = P[o + 3]; if (i > end) { const k = end - (i - 1), m = o - 4; x = P[m] + (x - P[m]) * k; y = P[m + 1] + (y - P[m + 1]) * k; z = P[m + 2] + (z - P[m + 2]) * k; u = P[m + 3] + (u - P[m + 3]) * k; } shown = !!put(x, y, z, u); if (shown) { if (pen) g.lineTo(X, Y); else g.moveTo(X, Y); } pen = shown; }
    return shown;
  };
  const cur = legAt(go), L = T.legs, now = L[cur], size = Math.max(0.8, R / 330); g.lineCap = "round"; g.lineJoin = "round"; g.globalCompositeOperation = "source-over";
  const DASH: Record<number, number[]> = { 1: [], 2: [], 0: [], 3: [5 * size, 3.4 * size], 4: [0.1, 3.6 * size], 5: [0.1, 3.6 * size] };
  const pass = (test: (l: Leg, i: number) => boolean, color: string, width: number) => { for (const kind of [0, 3, 4]) { g.beginPath(); let any = false; for (let i = 0; i < L.length && (i < cur || fin > 0); i++) { const l = L[i]; if ((l.mode === 3 ? 3 : l.mode > 3 ? 4 : 0) !== kind || !l.pts.length || !test(l, i)) continue; any = true; trace(l, 1); } if (any) { g.setLineDash(DASH[kind]); g.strokeStyle = color; g.lineWidth = kind === 4 ? width * 1.5 : width; g.stroke(); } } };
  const old = 0.24 + 0.3 * fin; pass((l) => !l.twin && (l.year !== now.year || fin > 0), `rgba(255,205,120,${old.toFixed(3)})`, 1 * size); if (fin < 1) pass((l) => l.year === now.year, `rgba(255,220,150,${(0.62 * (1 - fin)).toFixed(3)})`, 1.35 * size);
  g.setLineDash([]);
  const seen = new Set<number>(); g.fillStyle = "rgba(255,226,166,0.9)"; g.beginPath(); for (let i = 0; i <= cur; i++) for (const k of [L[i].from, i < cur || fin > 0 ? L[i].to : L[i].from]) { if (seen.has(k)) continue; seen.add(k); const v = vecs(k); if (put(v[0], v[1], v[2], 1) && inside(X - cx, Y - cy, R)) { const r = 1.5 * size; g.moveTo(X + r, Y); g.arc(X, Y, r, 0, 7); } } g.fill();
  if (fin < 1 && go > 0) {   // нынешний переезд: свет, яркая нить и её кончик
    const f = sm((go - now.a) / Math.max(1e-6, (now.b - now.a) * 0.82)), a = 1 - fin; g.globalCompositeOperation = "lighter"; if (now.pts.length) {
      g.setLineDash([]); g.beginPath(); trace(now, f); g.strokeStyle = `rgba(255,170,60,${(0.2 * a).toFixed(3)})`; g.lineWidth = 9 * size; g.stroke(); g.setLineDash(DASH[now.mode]); g.strokeStyle = `rgba(255,236,190,${a.toFixed(3)})`; g.lineWidth = (now.mode > 3 ? 3.4 : now.mode === 1 ? 2.6 : 2.2) * size; g.stroke(); g.setLineDash([]);
    }
    // 1966 год без дороги: огонёк стоит в самом Нью-Йорке, а не там, где осталось последнее перо
    const v = vecs(now.to), b = now.b > now.a ? sm((f - 0.86) / 0.14) : 0; if (now.pts.length ? trace0(now, f) : put(v[0], v[1], v[2], 1)) { const r = (now.pts.length ? 15 : 20) * size; g.globalAlpha = a; g.drawImage(spark, X - r, Y - r, r * 2, r * 2); }
    if (b > 0 && now.pts.length && put(v[0], v[1], v[2], 1)) { g.globalAlpha = a * (1 - b * 0.55); g.strokeStyle = "rgb(255,226,160)"; g.lineWidth = 1.4 * size; g.beginPath(); g.arc(X, Y, (3 + 9 * b) * size, 0, 7); g.stroke(); } g.globalAlpha = 1; g.globalCompositeOperation = "source-over";
  }
  function trace0(l: Leg, f: number) { const P = l.pts, n = P.length / 4 - 1, x = n * f, i = Math.min(n - 1, x | 0), k = x - i, o = i * 4, m = (q: number) => P[o + q] + (P[o + 4 + q] - P[o + q]) * k; return put(m(0), m(1), m(2), m(3)); }
}
const inside = (x: number, y: number, R: number) => x * x + y * y < R * R * 1.001;
const spots: V[] = []; const vecs = (k: number) => (spots[k] ??= vec(PLACES[k][2], PLACES[k][3]));
export { TAU };

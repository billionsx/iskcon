/**
 * Путешествие души: от Земли до Голоки по дороге из маха-мантры.
 *
 * Слова владельца 28.12.2026: «Визуализация очень низкого качества, это не Apple», «При визуализации планетных систем нужно
 * отображать там, кто там обитает. И путь идёт маха-мантрой». Миры посчитаны заранее как настоящие шары под одним светом
 * (tools/dhama/worlds.py) и лежат картинками с запасом точек. Дорога — сама мантра: её слова идут витком вокруг каждого мира
 * и загораются по порядку, пока душа поднимается. Мантра читается сверху вниз: верхняя дуга — «Харе Кришна…», нижняя — «Харе Рама…». Кто живёт
 * на каждой планете, говорят слова рядом (visions.tsx); личностей холст не рисует.
 */
import { easel } from "./gauge";
import { clamp, glow, smooth, stamp, type Draw } from "./stage";
import { t as word, tongue } from "./lang";
import { clusters } from "./type";
import earth from "./worlds/earth.webp"; import fire from "./worlds/fire.webp"; import wheel from "./worlds/wheel.webp"; import mahar from "./worlds/mahar.webp"; import satya from "./worlds/satya.webp"; import egg from "./worlds/egg.webp"; import river from "./worlds/river.webp"; import light from "./worlds/light.webp"; import shiva from "./worlds/shiva.webp"; import vaikuntha from "./worlds/vaikuntha.webp"; import ayodhya from "./worlds/ayodhya.webp"; import dvaraka from "./worlds/dvaraka.webp"; import goloka from "./worlds/goloka.webp"; import lower from "./worlds/lower.webp";

type G = CanvasRenderingContext2D; const TAU = Math.PI * 2;
/** Мир: картинка, во сколько раз она шире самого шара, величина в кадре, цвет сияния. */
interface Stop { src: string; pad: number; size: number; air: string }
const STOPS: Stop[] = [
  { src: earth, pad: 1.32, size: 1, air: "70,130,255" }, { src: fire, pad: 1.5, size: 0.86, air: "255,140,40" }, { src: wheel, pad: 1, size: 1.62, air: "90,110,220" }, { src: mahar, pad: 1.32, size: 1, air: "90,210,190" }, { src: satya, pad: 1.32, size: 1, air: "255,214,160" },
  { src: egg, pad: 1.16, size: 0.98, air: "150,130,220" }, { src: river, pad: 1, size: 2.05, air: "255,214,160" }, { src: light, pad: 1, size: 2.1, air: "255,200,130" }, { src: shiva, pad: 1.32, size: 1, air: "130,180,255" }, { src: vaikuntha, pad: 1.32, size: 1.04, air: "255,196,110" }, { src: ayodhya, pad: 1.32, size: 1, air: "255,206,130" }, { src: dvaraka, pad: 1.32, size: 1, air: "110,176,255" }, { src: goloka, pad: 1.32, size: 1.06, air: "255,160,170" },
];
export const WORLDS = { upper: satya, middle: earth, lower };
const got = new Map<string, HTMLCanvasElement | null>(); let turn: Promise<unknown> = Promise.resolve();
/** Картинка мира: просится один раз и сразу ложится на холст нужной величины, на телефоне меньшей: память занимает только то,
 *  что видно. Пока её нет, на её месте ровное сияние. */
export function plate(src: string) {
  const x = got.get(src); if (x !== undefined) return x; got.set(src, null); if (typeof Image === "undefined") return null; const im = new Image(); im.decoding = "async";
  const lay = () => { const n = window.innerWidth >= 735 ? im.naturalWidth : 640, c = easel(); c.width = c.height = n; const g = c.getContext("2d"); if (!g) return; g.imageSmoothingQuality = "medium"; g.drawImage(im, 0, 0, n, n); im.onerror = null; im.src = ""; got.set(src, c); window.dispatchEvent(new Event("mds-flora")); };
  // снимок сперва разбирается в стороне, и миры ложатся на холсты по одному: иначе вход в сцену стоял до 0,17 с (замер 31.12.2026)
  im.onload = () => { turn = turn.then(() => im.decode().catch(() => { /* ляжет как есть */ })).then(() => { if (got.get(src) === null) lay(); return new Promise((ok) => { setTimeout(ok, 40); }); }); }; im.onerror = () => { if (!got.get(src)) got.delete(src); }; im.src = src; return null;
}
/** Миры, которые уже позади, отдают память; понадобятся снова — придут из запаса браузера. */
export const dropPlates = () => { for (const [k, c] of got) if (c) { c.width = c.height = 1; got.delete(k); } };
const spark = (g: G, x: number, y: number, r: number, a: number) => { if (a <= 0.01 || r <= 0) return; g.globalAlpha = a > 1 ? 1 : a; g.drawImage(glow(), x - r, y - r, r * 2, r * 2); };
export const halo = (g: G, x: number, y: number, r: number, c: string, a: number) => { if (a <= 0.01 || r <= 0) return; const s = stamp("air" + c, 256, (q, n) => { const m = n / 2, f = q.createRadialGradient(m, m, 0, m, m, m); for (let i = 0; i <= 12; i++) { const k = i / 12; f.addColorStop(k, `rgba(${c},${Math.pow(1 - k, 2.2).toFixed(3)})`); } q.fillStyle = f; q.fillRect(0, 0, n, n); }); g.globalAlpha = a > 1 ? 1 : a; g.drawImage(s, x - r, y - r, r * 2, r * 2); };
const seeded = (s: number) => () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
const STARS = (() => { const r = seeded(108); return Array.from({ length: 260 }, () => ({ x: r(), y: r(), d: 0.15 + r() * r() * 0.85, b: r(), c: r() })); })();
const FAR = (() => { const r = seeded(29); return Array.from({ length: 15 }, () => ({ x: r(), y: r(), d: 0.25 + r() * 0.75, k: (r() * 4) | 0 })); })();
/** Половины мантры: верхняя дуга, потом нижняя. */
const ROAD = ["Харе Кришна Харе Кришна Кришна Кришна Харе Харе", "Харе Рама Харе Рама Рама Рама Харе Харе"];
const EDGE = 1.08;   // до какого угла виток виден спереди: дуга пологая, слова на ней не ломаются
/** Строка витка: буквы на своих местах и слова целиком — слово загорается и гаснет только всё сразу. */
interface Row { f: number; from: number; len: number; names: { x0: number; x1: number; s: number }[]; art: [HTMLCanvasElement, HTMLCanvasElement] }
let road: { key: string; rows: Row[][]; f: number; tab: Float32Array; L: number; W: number; H: number; mid: number } | null = null;
/** Слова дороги. Слово владельца 28.12.2026: «Режется махамантра». На телефоне половина мантры — две строки по четыре
 *  имени, обе видны одновременно; на широком экране вся половина видна сразу; строка рисуется один раз, тихой и зажжённой, дальше только копируется по словам. */
function letters(g: G, A: number, B: number, lift: number, most: number, two: boolean) {
  const key = `${A | 0}|${B | 0}|${lift | 0}|${most}|${two}|${tongue()}`; if (road?.key === key) return road; const halves = ROAD.map((x) => { const q = word(x).split(" "); return two ? [q.slice(0, 4), q.slice(4)] : [q]; }); const n = 160, tab = new Float32Array(n + 1); const pt = (a: number) => [A * Math.sin(a), B * Math.cos(a) - (lift * (a + EDGE)) / (2 * EDGE)]; for (let i = 1; i <= n; i++) { const [x0, y0] = pt(-EDGE + (2 * EDGE * (i - 1)) / n), [x1, y1] = pt(-EDGE + (2 * EDGE * i) / n); tab[i] = tab[i - 1] + Math.hypot(x1 - x0, y1 - y0); }
  const L = tab[n], face = (typeof document !== "undefined" && getComputedStyle(document.documentElement).getPropertyValue("--font-display")) || "system-ui, sans-serif", font = (f: number) => `600 ${f}px ${face}`; g.font = font(100);
  const f = Math.min(most, ...halves.flat().map((x) => (L * 0.97 * 100) / g.measureText(x.join(" ")).width)); g.font = font(f); const d = Math.min(2, window.devicePixelRatio || 1), W = 2 * A + f * 3, mid = f * 1.6 + lift, H = B + mid + f * 1.6;
  const angle = (s: number) => { let i = 1; while (i < n && tab[i] < s) i++; const k = (s - tab[i - 1]) / Math.max(1e-3, tab[i] - tab[i - 1]); return -EDGE + (2 * EDGE * (i - 1 + k)) / n; };
  const rows = halves.map((h) => h.map((names): Row => {
    const text = names.join(" "), len = g.measureText(text).width, from = (L - len) / 2, gap = g.measureText(" ").width; let at = 0; const cut = (s: number) => W / 2 + A * Math.sin(angle(s)); const marks = names.map((x) => { const a = from + g.measureText(text.slice(0, at)).width, b = a + g.measureText(x).width; at += x.length + 1; return { x0: cut(a - gap / 2), x1: cut(b + gap / 2), s: (a + b) / 2 }; }); marks[0].x0 = 0; marks[marks.length - 1].x1 = W;
    const make = (color: string) => { const c = easel(); c.width = Math.ceil(W * d); c.height = Math.ceil(H * d); const e = c.getContext("2d")!; e.scale(d, d); e.font = font(f); e.textAlign = "center"; e.textBaseline = "alphabetic"; e.fillStyle = color; if (two) e.fillText(text, W / 2, mid + f * 0.34); else clusters(text).forEach(([x, i]) => { if (x === " ") return; const a = angle(from + g.measureText(text.slice(0, i)).width + g.measureText(x).width / 2), [px, py] = pt(a); e.save(); e.translate(W / 2 + px, mid + py); e.rotate(Math.atan2(-B * Math.sin(a) - lift / (2 * EDGE), A * Math.cos(a))); e.fillText(x, 0, f * 0.34); e.restore(); }); return c; };
    return { f, from, len, names: marks, art: [make("rgb(206,212,232)"), make("rgb(255,214,134)")] };
  }));
  return (road = { key, rows, f, tab, L, W, H, mid });
}
const LAST = STOPS.length - 1;
/** Ход сцены по ступеням: на −1…0 стоят слова о пути, под ними та же Земля. */
const STEPS = 14, aloft = (p: number) => p * (STEPS + 0.8) - 1;
export const drawJourney: Draw = (g, w, h, p, t) => {
  g.globalAlpha = 1; g.globalCompositeOperation = "source-over"; g.clearRect(0, 0, w, h); const wide = w >= 735 && window.innerWidth > window.innerHeight, still = t === 0 && p === 1; const j = still ? LAST + 0.86 : clamp(aloft(p), 0, LAST + 0.999);
  const top = wide ? 52 : 66, bot = wide ? h : h * 0.6 - 18, box = bot - top, cx = wide ? w * 0.705 : w / 2, most = wide ? 27 : Math.min(h < 640 ? 16 : 19, Math.max(1, box / 10)), A = wide ? Math.min(w * 0.225, Math.min(box * 0.226, w * 0.14) * 1.86) : w * 0.465, B = wide ? A * 0.2 : 0;
  const wideRadius = Math.min(box * 0.226, w * 0.14), lift = wide ? wideRadius * 0.16 : 0;
  const R = letters(g, A, B, lift, most, !wide);
  // Узкая сцена: две неподвижные пары строк. При смене мира движется только планета.
  const line = R.f * 1.5, cy = (top + bot) / 2;
  const r = wide ? wideRadius : Math.max(0, Math.min(w * 0.255, (box / 2 - 2.5 * line) / 1.06));
  // На узком экране центр смещается ровно на свободную часть радиуса.
  // При смене миров |Yk - cy| + радиус шара не превышает 1.06 * r.
  const S = wide ? box * 1.08 : r * 1.06;
  const n0 = Math.floor(j + 0.2), cam = Math.min(LAST, n0 < 1 ? 0 : n0 - 1 + smooth((j - n0 + 0.2) / 0.4)); const Yk = (k: number) => cy - (k - cam) * S, many = wide ? 1 : 2; const out = smooth((cam - 5.6) / 1.2);
  /* небо: звёзды трёх глубин медленно уходят вниз; за пределами вселенной их сменяет тёплый свет и дальние планеты духовного неба */
  for (const s of STARS) { const y = ((s.y + cam * s.d * 0.3) % 1) * (bot + 40) - 20, x = s.x * w; const a = (0.16 + 0.8 * s.b * s.b) * (0.8 + 0.2 * Math.sin(t * (0.6 + s.c) + s.x * 90)) * (1 - 0.65 * out) * (wide ? 0.35 + 0.65 * smooth((x / w - 0.3) / 0.2) : 1); g.globalAlpha = a; g.fillStyle = s.c > 0.8 ? "rgb(255,214,170)" : s.c > 0.5 ? "rgb(196,214,255)" : "rgb(255,255,255)"; const z = 0.4 + s.d * 0.8 * (0.4 + s.b); g.fillRect(x - z, y - z, z * 2, z * 2); }
  g.globalCompositeOperation = "lighter"; if (out > 0) { halo(g, cx, cy, Math.max(box, w * 0.5), "150,92,70", 0.34 * out); halo(g, cx - A * 0.8, cy + box * 0.3, box * 0.6, "70,60,150", 0.3 * out); } g.globalCompositeOperation = "source-over";
  const sky = smooth((cam - 7.7) / 0.8); if (sky > 0) for (const s of FAR) { const im = plate([vaikuntha, ayodhya, dvaraka, goloka][s.k]); if (!im) continue; const y = top + (((s.y + cam * s.d * 0.22) % 1) * 1.2 - 0.1) * box, z = r * (0.05 + 0.13 * s.d * s.d), x = wide ? w * (0.46 + 0.54 * s.x) : s.x * w; g.globalAlpha = sky * (0.25 + 0.45 * s.d) * smooth((y - top) / 60) * smooth((bot - y) / 60); g.drawImage(im, x - z * 1.32, y - z * 1.32, z * 2.64, z * 2.64); }
  /* где сейчас душа: виток спереди внизу, за миром, виток спереди вверху, переход к следующему миру */
  const n = Math.min(LAST, Math.max(0, Math.floor(j + 0.12))), f = j - n; const v1 = clamp((f - 0.08) / 0.32), v2 = clamp((f - 0.48) / 0.34);
  const baseline = (k: number, u: number, i: number) => wide
    ? Yk(k) + (u ? r * 1.1 : -r * 1.5)
    : cy + (u ? 1 : -1) * (r * 1.06 + line * (u ? 1 + i : 2 - i));
  const front = (u: number, v: number): [number, number, number] => { const i = Math.min(many - 1, Math.floor(v * many)), e = v * many - i, row = R.rows[u][i], s = row.from + e * row.len; let m = 1; while (m < 160 && R.tab[m] < s) m++; const c = (s - R.tab[m - 1]) / Math.max(1e-3, R.tab[m] - R.tab[m - 1]), q = -EDGE + (2 * EDGE * (m - 1 + c)) / 160; return [cx + A * Math.sin(q), baseline(n, u, i) + B * Math.cos(q) - (lift * (q + EDGE)) / (2 * EDGE), Math.min(1, e * 9, (1 - e) * 9)]; };
  const seen = [n - 1, n, n + 1, n + 2].filter((k) => k >= 0 && k <= LAST && Math.abs(k - cam) < 1.25); for (let k = Math.max(0, n - 1); k <= Math.min(LAST, n + 2); k++) plate(STOPS[k].src);
  const veil = (k: number) => 1 - smooth((Math.abs(k - cam) - 0.45) / (wide ? 0.75 : 0.55));
  const up2 = f >= 0.44, soul = front(up2 ? 1 : 0, up2 ? v2 : v1), on = soul[2]; soul[1] += R.f * (wide ? 1.05 : 0.76);   // огонь души идёт под строкой: ни один слог имени он не закрывает
  //   // за миром душа скрыта: сама дорога — имена, и линий поверх них нет
  const me = () => { g.globalCompositeOperation = "lighter"; if (!wide) { spark(g, soul[0], soul[1], R.f * 0.36, on); return; } const beat = (t * 0.9) % 1; for (let i = 0; i < 2; i++) { const e = (beat + i / 2) % 1; g.globalAlpha = on * 0.5 * (1 - e) * (1 - e); g.strokeStyle = "rgb(255,226,170)"; g.lineWidth = 1.2; g.beginPath(); g.ellipse(soul[0], soul[1], r * (0.05 + 0.2 * e), r * (0.02 + 0.08 * e), 0, 0, TAU); g.stroke(); } spark(g, soul[0], soul[1], r * 0.2, 0.75 * on); spark(g, soul[0], soul[1], r * 0.075, on); g.globalCompositeOperation = "source-over"; };
  for (const k of seen) {
    const s = STOPS[k], a = veil(k), y = Yk(k), z = r * s.size * Math.max(0, 1 - (wide ? 0.1 : 1) * Math.abs(k - cam)), im = plate(s.src); if (a <= 0) continue; g.globalCompositeOperation = "lighter"; halo(g, cx, y, z * (k === 6 || k === 7 ? 1.2 : 2.3), s.air, 0.32 * a * (im ? 1 : 1.6)); g.globalCompositeOperation = "source-over"; if (!im) continue;
    g.globalAlpha = a; const q = z * s.pad; if (k === 5) { const m = smooth((f - 0.35) / 0.5) * (n === 5 ? 1 : n > 5 ? 1 : 0); if (m > 0) for (let i = 0; i < 9; i++) { const e = i * 2.4, d = z * (1.55 + 0.42 * ((i * 0.618) % 1)), o = z * (0.1 + 0.1 * ((i * 0.37) % 1)); g.globalAlpha = a * m * 0.6; g.drawImage(im, cx + Math.cos(e) * d - o, y + Math.sin(e) * d * 0.86 - o, o * 2, o * 2); } g.globalAlpha = a; }
    if (k === 2) { g.save(); g.translate(cx, y); g.rotate(-0.24); g.scale(1, 0.62); g.rotate(-t * 0.035 - cam * 0.5); g.drawImage(im, -q, -q, q * 2, q * 2); g.restore(); g.globalCompositeOperation = "lighter"; spark(g, cx, y, r * 0.3, a * (0.8 + 0.2 * Math.sin(t))); g.globalCompositeOperation = "source-over"; }
    else if (k === 7) { const b = 1 + 0.03 * Math.sin(t * 0.7); g.save(); g.translate(cx, y); g.rotate(t * 0.012); g.drawImage(im, -q * b, -q * b, q * 2 * b, q * 2 * b); g.rotate(-t * 0.03 + 1); g.globalAlpha = a * 0.5; g.globalCompositeOperation = "lighter"; g.drawImage(im, -q, -q, q * 2, q * 2); g.restore(); }
    else g.drawImage(im, cx - q, y - q, q * 2, q * 2);
    if (k === 1) { g.globalCompositeOperation = "lighter"; halo(g, cx, y, z * (1.5 + 0.06 * Math.sin(t * 1.7)), s.air, a * (0.3 + 0.08 * Math.sin(t * 2.3))); g.globalCompositeOperation = "source-over"; }
    if (k === 4 || k === 9) {   // воздушные корабли: ШБ 2.2.26 и 2.9.13
      g.globalCompositeOperation = "lighter"; for (let i = 0; i < 7; i++) { const e = t * (0.16 + 0.02 * i) + i * 2.4, d = z * (1.16 + 0.07 * i), ti = Math.sin(i * 1.9) * 0.5; const P = (o: number): [number, number, number] => [Math.cos(e - o) * d, Math.sin(e - o) * d * 0.3 + Math.cos(e - o) * d * ti * 0.5, Math.sin(e - o)]; const [x, yy, zz] = P(0); if (zz < 0 && Math.hypot(x, yy) < z) continue; for (let m = 7; m > 0; m--) { const [bx, by] = P(m * 0.028); spark(g, cx + bx, y + by, z * 0.022 * (1 - m / 9), a * 0.4 * (1 - m / 8)); } spark(g, cx + x, y + yy, z * 0.05, a * 0.9); } g.globalCompositeOperation = "source-over";
    }
  }
  /* сама дорога: имена стоят спереди целиком; зажжено то, что душа уже пропела. У края кадра строка гаснет вся, раньше, чем её срежет */
  for (const k of wide ? seen : [n]) for (const u of [0, 1]) R.rows[u].forEach((row, i) => {
    if (STOPS[k].src === light) return;   // у сияния Брахмана маха-мантры нет (слово владельца 01.01.2027)
    const y = baseline(k, u, i), sung = (k < n ? 1 : k > n ? 0 : u ? v2 : v1) * many, v = clamp(sung - i), a = wide
      ? veil(k) * smooth((y - lift - R.f * 0.5 - top) / 20) * smooth((bot - (y + B + R.f * 0.5)) / 20)
      : 1;
    if (a <= 0.02) return;
    const x0 = cx - R.W / 2, y0 = y - R.mid, z = row.art[0].width / R.W, head = row.from + v * row.len;
    for (const m of row.names) { const lit = v >= 1 ? 1 : v <= 0 ? 0 : smooth((head - m.s) / (R.f * 1.6) + 0.5), copy = (im: HTMLCanvasElement, o: number) => { if (o <= 0.01) return; g.globalAlpha = o; g.drawImage(im, m.x0 * z, 0, (m.x1 - m.x0) * z, im.height, x0 + m.x0, y0, m.x1 - m.x0, R.H); }; copy(row.art[0], a * (wide ? 0.62 : 0.88) * (1 - lit)); copy(row.art[1], a * lit); }
  });
  if (on > 0.01) me(); g.globalAlpha = 1; g.globalCompositeOperation = "source-over";
};
drawJourney.drop = () => { dropPlates(); road?.rows.flat().forEach((x) => x.art.forEach((c) => { c.width = c.height = 1; })); road = null; };

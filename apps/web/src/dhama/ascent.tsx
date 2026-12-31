/** «Путь домой»: планеты без строк поверх неба. Подписи и источники остаются в Vision. */
import { easel } from "./gauge";
import { clamp, glow, smooth, stamp, type Draw } from "./stage";
import earth from "./worlds/earth.webp"; import fire from "./worlds/fire.webp"; import wheel from "./worlds/wheel.webp"; import mahar from "./worlds/mahar.webp"; import satya from "./worlds/satya.webp"; import egg from "./worlds/egg.webp"; import river from "./worlds/river.webp"; import light from "./worlds/light.webp"; import shiva from "./worlds/shiva.webp"; import vaikuntha from "./worlds/vaikuntha.webp"; import ayodhya from "./worlds/ayodhya.webp"; import dvaraka from "./worlds/dvaraka.webp"; import goloka from "./worlds/goloka.webp"; import lower from "./worlds/lower.webp";

type G = CanvasRenderingContext2D;
/** Мир: картинка, во сколько раз она шире самого шара, величина в кадре, цвет сияния. */
interface Stop { src: string; pad: number; size: number; air: string }
const STOPS: Stop[] = [
  { src: earth, pad: 1.32, size: 1, air: "70,130,255" }, { src: fire, pad: 1.5, size: 0.86, air: "255,140,40" }, { src: wheel, pad: 1, size: 1.08, air: "90,110,220" }, { src: mahar, pad: 1.32, size: 1, air: "90,210,190" }, { src: satya, pad: 1.32, size: 1, air: "255,214,160" },
  { src: egg, pad: 1.16, size: 0.98, air: "150,130,220" }, { src: river, pad: 1, size: 2.05, air: "255,214,160" }, { src: light, pad: 1, size: 2.1, air: "255,200,130" }, { src: shiva, pad: 1.32, size: 1, air: "130,180,255" }, { src: vaikuntha, pad: 1.32, size: 1.04, air: "255,196,110" }, { src: ayodhya, pad: 1.32, size: 1, air: "255,206,130" }, { src: dvaraka, pad: 1.32, size: 1, air: "110,176,255" }, { src: goloka, pad: 1.32, size: 1.06, air: "255,160,170" },
];
export const WORLDS = { upper: satya, middle: earth, lower };
const got = new Map<string, HTMLCanvasElement | null>(); let turn: Promise<unknown> = Promise.resolve();
/** Картинка мира: просится один раз и сразу ложится на холст нужной величины, на телефоне меньшей: память занимает только то,
 *  что видно. Пока её нет, на её месте ровное сияние. */
export function plate(src: string) {
  const x = got.get(src); if (x !== undefined) return x; got.set(src, null); if (typeof Image === "undefined") return null; const im = new Image(); im.decoding = "async";
  const lay = () => { const n = window.innerWidth >= 735 ? im.naturalWidth : Math.min(im.naturalWidth, Math.max(640, Math.ceil(window.innerWidth * Math.min(window.devicePixelRatio || 1, 2) * 1.12))), c = easel(); c.width = c.height = n; const g = c.getContext("2d"); if (!g) return; g.imageSmoothingQuality = "high"; g.drawImage(im, 0, 0, n, n); im.onerror = null; im.src = ""; got.set(src, c); window.dispatchEvent(new Event("mds-flora")); };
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
const LAST = STOPS.length - 1;
/** Ход сцены по ступеням: на −1…0 стоят слова о пути, под ними та же Земля. */
const STEPS = 14, aloft = (p: number) => p * (STEPS + 0.8) - 1;
export const drawJourney: Draw = (g, w, h, p, t) => {
  g.globalAlpha = 1; g.globalCompositeOperation = "source-over"; g.clearRect(0, 0, w, h); const wide = w >= 735 && window.innerWidth > window.innerHeight, still = t === 0 && p === 1; const j = still ? LAST + 0.86 : clamp(aloft(p), 0, LAST + 0.999);
  // Высота меняется при сворачивании панелей Safari и при смене подписи.
  const top = wide ? 52 : 66, bot = wide ? h : h * (still ? 1 : 0.6) - 18;
  const box = Math.max(0, bot - top), cy = top + box / 2, cx = wide ? w * 0.746 : w / 2;
  const r = Math.min(w * (wide ? 0.204 : 0.414), box * 0.435);
  if (!r) return;
  const S = r * 1.06;
  g.save();
  const n0 = Math.floor(j + 0.2), cam = Math.min(LAST, n0 < 1 ? 0 : n0 - 1 + smooth((j - n0 + 0.2) / 0.4)); const Yk = (k: number) => cy - (k - cam) * S; const out = smooth((cam - 5.6) / 1.2);
  /* небо: звёзды трёх глубин медленно уходят вниз; за пределами вселенной их сменяет тёплый свет и дальние планеты духовного неба */
  for (const s of STARS) { const y = ((s.y + cam * s.d * 0.3) % 1) * (bot + 40) - 20, x = s.x * w; const a = (0.16 + 0.8 * s.b * s.b) * (0.8 + 0.2 * Math.sin(t * (0.6 + s.c) + s.x * 90)) * (1 - 0.65 * out) * (wide ? 0.35 + 0.65 * smooth((x / w - 0.3) / 0.2) : 1); g.globalAlpha = a; g.fillStyle = s.c > 0.8 ? "rgb(255,214,170)" : s.c > 0.5 ? "rgb(196,214,255)" : "rgb(255,255,255)"; const z = 0.4 + s.d * 0.8 * (0.4 + s.b); g.fillRect(x - z, y - z, z * 2, z * 2); }
  g.globalCompositeOperation = "lighter"; if (out > 0) { halo(g, cx, cy, Math.max(box, w * 0.5), "150,92,70", 0.34 * out); halo(g, cx - r * 0.75, cy + box * 0.3, box * 0.6, "70,60,150", 0.3 * out); } g.globalCompositeOperation = "source-over";
  // При быстром переходе в первую очередь загружается ближайший мир.
  plate(STOPS[Math.round(cam)].src);
  const sky = smooth((cam - 7.7) / 0.8); if (sky > 0) for (const s of FAR) { const im = plate([vaikuntha, ayodhya, dvaraka, goloka][s.k]); if (!im) continue; const y = top + (((s.y + cam * s.d * 0.22) % 1) * 1.2 - 0.1) * box, z = r * (0.05 + 0.13 * s.d * s.d), x = wide ? w * (0.55 + 0.45 * s.x) : s.x * w; g.globalAlpha = sky * (0.25 + 0.45 * s.d) * smooth((y - top) / 60) * smooth((bot - y) / 60); g.drawImage(im, x - z * 1.32, y - z * 1.32, z * 2.64, z * 2.64); }
  const n = Math.min(LAST, Math.max(0, Math.floor(j + 0.12))), f = j - n;
  const seen = [n - 1, n, n + 1, n + 2].filter((k) => k >= 0 && k <= LAST && Math.abs(k - cam) < 1.25);
  for (let k = Math.max(0, n - 1); k <= Math.min(LAST, n + 2); k++) plate(STOPS[k].src);
  const veil = (k: number) => 1 - smooth((Math.abs(k - cam) - 0.45) / (wide ? 0.75 : 0.55));
  // Туманности остаются под рисунком, не под подписью.
  if (wide) { g.beginPath(); g.rect(w * 0.5, 0, w * 0.5, h); g.clip(); }
  for (const k of seen) {
    const s = STOPS[k], a = veil(k), y = Yk(k), z = r * s.size * Math.max(0, 1 - Math.abs(k - cam)), im = plate(s.src); if (a <= 0) continue; g.globalCompositeOperation = "lighter"; halo(g, cx, y, z * (k === 6 || k === 7 ? 1.2 : 1.62), s.air, 0.2 * a * (im ? 1 : 1.6)); g.globalCompositeOperation = "source-over"; if (!im) continue;
    g.globalAlpha = a; const q = z * s.pad; if (k === 5) { const m = smooth((f - 0.35) / 0.5) * (n === 5 ? 1 : n > 5 ? 1 : 0); if (m > 0) for (let i = 0; i < 9; i++) { const e = i * 2.4, d = z * (1.55 + 0.42 * ((i * 0.618) % 1)), o = z * (0.1 + 0.1 * ((i * 0.37) % 1)); g.globalAlpha = a * m * 0.6; g.drawImage(im, cx + Math.cos(e) * d - o, y + Math.sin(e) * d * 0.86 - o, o * 2, o * 2); } g.globalAlpha = a; }
    if (k === 2) { g.save(); g.translate(cx, y); g.rotate(-0.24); g.scale(1, 0.62); g.rotate(-t * 0.035 - cam * 0.5); g.drawImage(im, -q, -q, q * 2, q * 2); g.restore(); g.globalCompositeOperation = "lighter"; spark(g, cx, y, r * 0.3, a * (0.8 + 0.2 * Math.sin(t))); g.globalCompositeOperation = "source-over"; }
    else if (k === 7) { const b = 1 + 0.03 * Math.sin(t * 0.7); g.save(); g.translate(cx, y); g.rotate(t * 0.012); g.drawImage(im, -q * b, -q * b, q * 2 * b, q * 2 * b); g.rotate(-t * 0.03 + 1); g.globalAlpha = a * 0.5; g.globalCompositeOperation = "lighter"; g.drawImage(im, -q, -q, q * 2, q * 2); g.restore(); }
    else g.drawImage(im, cx - q, y - q, q * 2, q * 2);
    // Направление света соответствует рельефу: верхний левый край освещён, нижний правый в тени.
    if (k === 0 || k === 3 || k === 4 || k >= 8) {
      const shade = stamp("journey-limb", 384, (ctx, side) => {
        const m = side / 2;
        const light = ctx.createLinearGradient(0.24 * m, 0.35 * m, 1.76 * m, 1.65 * m);
        light.addColorStop(0, "rgba(226,241,255,0.09)");
        light.addColorStop(0.4, "rgba(226,241,255,0)");
        light.addColorStop(0.6, "rgba(1,5,14,0)");
        light.addColorStop(0.92, "rgba(1,5,14,0.28)");
        light.addColorStop(1, "rgba(1,5,14,0.16)");
        ctx.fillStyle = light; ctx.beginPath(); ctx.arc(m, m, m, 0, Math.PI * 2); ctx.fill();
      });
      g.globalAlpha = a; g.drawImage(shade, cx - z, y - z, z * 2, z * 2);
    }
    if (k === 1) { g.globalCompositeOperation = "lighter"; halo(g, cx, y, z * (1.5 + 0.06 * Math.sin(t * 1.7)), s.air, a * (0.3 + 0.08 * Math.sin(t * 2.3))); g.globalCompositeOperation = "source-over"; }
    if (k === 4 || k === 9) {   // воздушные корабли: ШБ 2.2.26 и 2.9.13
      g.globalCompositeOperation = "lighter"; for (let i = 0; i < 7; i++) { const e = t * (0.16 + 0.02 * i) + i * 2.4, d = z * (1.16 + 0.07 * i), ti = Math.sin(i * 1.9) * 0.5; const P = (o: number): [number, number, number] => [Math.cos(e - o) * d, Math.sin(e - o) * d * 0.3 + Math.cos(e - o) * d * ti * 0.5, Math.sin(e - o)]; const [x, yy, zz] = P(0); if (zz < 0 && Math.hypot(x, yy) < z) continue; for (let m = 7; m > 0; m--) { const [bx, by] = P(m * 0.028); spark(g, cx + bx, y + by, z * 0.022 * (1 - m / 9), a * 0.4 * (1 - m / 8)); } spark(g, cx + x, y + yy, z * 0.05, a * 0.9); } g.globalCompositeOperation = "source-over";
    }
  }
  // Точка света описывает дугу на пути к следующему миру; в статичном режиме движения нет.
  const u = clamp((f - 0.05) / 0.72);
  if (!still && u > 0 && u < 1) {
    const angle = Math.PI * (0.96 - u * 0.92);
    const x = cx + 1.09 * r * Math.sin(angle), y = cy - 1.09 * r * Math.cos(angle);
    const a = Math.sin(Math.PI * u);
    g.globalCompositeOperation = "lighter";
    spark(g, x, y, r * 0.085, a * 0.55);
    spark(g, x, y, r * 0.026, a);
  }
  g.restore();
};
drawJourney.drop = dropPlates;

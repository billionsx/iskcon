/**
 * Закреплённые сцены презентации: экран стоит, а прокрутка ведёт действие.
 *
 * Ход сцены (0…1) считает один слушатель в MahabhavaShow: пишет его в --p и в progress, а у сцен
 * с шагами (data-steps) ставит классы on/past. Холсты рисуют только пока сцена в кадре.
 * Запасной вид: при «уменьшении движения» сцена не закрепляется, все шаги стоят подряд, холст — один кадр.
 */
import { english, t } from "./lang";
import { useCallback, useEffect, useRef, useState, type CSSProperties, type ReactNode, type RefObject } from "react";
import { CITIES, LAND, LAND_N } from "./globeData";
import { SHADES, globe, studio, type Shade } from "./shade";

/** Ход закреплённой сцены — для холстов, чтобы не читать стили на каждом кадре. */
export const progress = new WeakMap<Element, number>();
/** Вход сцены: 0 — её верх у нижнего края экрана, 1 — сцена заняла экран. */
export const entry = new WeakMap<Element, number>();
export const calm = () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const vars = (o: Record<string, string | number>) => o as unknown as CSSProperties;
export const clamp = (x: number, a = 0, b = 1) => (x < a ? a : x > b ? b : x);
export const smooth = (x: number) => { const k = clamp(x); return k * k * (3 - 2 * k); };

/** Шаги закреплённой сцены: на экране один, остальные ждут; при уменьшении движения стоят подряд. */
export const step = (k: number) => ({ "data-step": k, className: "mds-step" + (k === 0 ? " on" : "") });

/** Сцена длиной len экранов; внутри — неподвижный экран. */
export function Pin({ len, steps, className, label, chapter, style, children }: { len: number; steps?: number; className?: string; label?: string; chapter?: string; style?: CSSProperties; children: ReactNode }) {
  return (
    <section className={"mds-pin" + (className ? ` ${className}` : "")} data-p="pin" data-steps={steps} data-ch={chapter} aria-label={label} style={{ ...vars({ "--len": len, "--n": steps ?? 1 }), ...style }}>
      <div className="mds-stage">{children}</div>
    </section>
  );
}

export type Draw = (g: CanvasRenderingContext2D, w: number, h: number, p: number, t: number) => void;

/** Плотность холста под силу телефону. Кадры не успевают — рисунок становится легче. Если это не помогло, дело не в рисунке:
 *  в режиме энергосбережения iPhone сам держит 30 кадров, — и чёткость возвращается. worn — тяжело даже на самой лёгкой ступени. */
const pace = (max: number) => {
  let n = 0, sum = 0, late = 0, from = -1, was = 0, rest = 0, long = 0; const me = { g: 0, worn: 0, tick(gap: number) {
    if (gap < 120) long = 0; else if (++long < 3) return;   // одна долгая пауза — вкладка просыпалась, три подряд — сцена не по силам
    n++; sum += gap; if (gap > 24) late++; if (n < 22 && sum < 900) return; const avg = sum / n, bad = late > n * 0.38; n = sum = late = 0; if (rest) rest--;
    if (from >= 0) { if (avg < was * 0.84) from = -1; else if (me.g < max && me.g - from < 2) { me.g++; return; } else { me.g = from; from = -1; rest = 24; return; } }
    if (bad && !rest && me.g < max) { from = me.g; was = avg; me.g++; }
    me.worn = avg > 56 && (rest > 0 || me.g === max) ? me.worn + 1 : 0;
  } }; return me;
};
const GRADES = [2, 1.5, 1.15, 0.9], flats = pace(GRADES.length - 1); let first = true;   // широкий экран начинает с полутора точек: на четыре миллиона точек за кадр у ноутбука уходит вся сила, а глаз разницы в мягком свете не видит
/** Холст сцены: рисует только в кадре; пока страница стоит — через кадр; без движения — один спокойный кадр.
 *  Память берёт, только когда подходит к экрану, и отдаёт, когда уходит: телефон не держит два десятка полных холстов. */
/** lead — доля действия, которая проходит, пока сцена въезжает в экран. Слово владельца 28.12.2026: «Некрасиво, когда
 *  до анимации виден просто пустой экран»: к мигу, когда сцена встала, на ней уже есть что видеть. */
export function Canvas({ draw, className, lead = 0, shade }: { draw: Draw; className?: string; lead?: number; shade?: Shade }) {
  const [flat, setFlat] = useState(false); const toFlat = useCallback(() => setFlat(true), []);
  return shade && !flat ? <Glass shade={shade} className={className} lead={lead} onFlat={toFlat} /> : <Flat draw={draw} className={className} lead={lead} />;
}
/** Сцена видеопроцессора. Холст один на всю страницу (studio в shade.ts): сцена берёт его, когда подходит к экрану, следующая
 *  забирает себе. Не вышло — onFlat, и сцену рисует прежний холст. */
let owner: object | null = null;
function Glass({ shade, className, lead, onFlat }: { shade: Shade; className?: string; lead: number; onFlat: () => void }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const box = ref.current; if (!box) return; const pin = box.closest("[data-p]"), still = calm(), me = {};
    const aim = () => { const q = (pin && progress.get(pin)) ?? 0; return lead ? lead * smooth((pin && entry.get(pin)) ?? 0) + (1 - lead) * q : q; };
    let raf = 0, shown = false, p = -1, last = 0, odd = false, w = 0, h = 0, H = 0, top = 0, made = -1, bye: (() => void) | null = null, done = false; const STEPS = [1, 0.8, 0.62, 0.48], beat = pace(STEPS.length - 1);
    const st = () => studio();
    // over — небо сцены идёт во весь экран, от края до края, а мир стоит на своём месте: ни звёзды, ни сияние не обрываются линией
    const size = (c: HTMLCanvasElement) => { w = box.clientWidth; h = box.clientHeight; if (!w || !h) return; made = beat.g; const all = shade.over && !still ? box.closest<HTMLElement>(".mds-stage") : null; top = all ? box.offsetTop : 0; H = all ? all.clientHeight : h; if (all) { c.style.bottom = "auto"; c.style.top = `${-top}px`; c.style.height = `${H}px`; } const d = Math.min(shade.scale, window.devicePixelRatio || 1) * STEPS[made] * (w > 1100 ? 0.75 : 1); const W = Math.max(1, Math.round(w * d)), V = Math.max(1, Math.round(H * d)); if (c.width !== W) c.width = W; if (c.height !== V) c.height = V; };
    const take = (c: HTMLCanvasElement) => { if (owner === me) return; owner = me; c.style.cssText = "position:absolute;inset:0;width:100%;height:100%;opacity:0"; box.appendChild(c); made = -1; requestAnimationFrame(() => { if (owner === me) c.style.transition = "opacity 0.5s"; }); };
    const once = () => { const s = st(); if (!s?.ready(shade)) return; take(s.canvas); if (made < 0) size(s.canvas); if (!w) return; s.paint(shade, w, H, still ? 1 : p < 0 ? (p = aim()) : p, still ? 20 : performance.now() / 1000, top, h); if (still) keep(s.canvas); else s.canvas.style.opacity = "1"; };
    const keep = (c: HTMLCanvasElement) => { const q = document.createElement("canvas"); q.width = c.width; q.height = c.height; q.style.cssText = "position:absolute;inset:0;width:100%;height:100%"; q.getContext("2d")?.drawImage(c, 0, 0); box.replaceChildren(q); owner = null; done = true; };   // без движения сцене хватает одного снимка
    const tick = (now: number) => {
      raf = 0; if (!shown) return; raf = requestAnimationFrame(tick); const s = st(); if (!s || s.dead()) { onFlat(); return; } if (!s.ready(shade)) return; const gap = last ? now - last : 16.7; last = now; const to = aim(), from = p; const f = Math.min(4, gap / 16.7), far = to - p;
      p = p < 0 || Math.abs(far) > 0.5 ? to : p + clamp(far * (1 - Math.pow(0.88, f)), -0.011 * f, 0.011 * f); if (Math.abs(to - p) < 0.00005) p = to;
      odd = !odd; if (p === from && odd && made === beat.g && owner === me) return;
      beat.tick(gap); if (beat.worn > 3) { onFlat(); return; } if (owner === me && made !== beat.g) size(s.canvas); once();
    };
    const io = new IntersectionObserver((es) => { if (!es[es.length - 1].isIntersecting) return; const s = st(); if (!s || s.dead()) { onFlat(); return; } bye ??= s.on(() => { if (s.dead()) onFlat(); else if (still && !done && box.isConnected) once(); }); s.want(shade); if (still && !done) once(); }, { rootMargin: "120% 0px" });
    const eye = new IntersectionObserver((es) => { shown = es[es.length - 1].isIntersecting && !still; if (shown && !raf) { last = 0; raf = requestAnimationFrame(tick); } else if (!shown && owner === me) { owner = null; const c = st()?.canvas; if (c) { c.remove(); c.width = c.height = 1; } } }, { rootMargin: "12% 0px" });
    const ro = new ResizeObserver(() => { const s = st(); if (!s || owner !== me || made < 0 || (box.clientWidth === w && box.clientHeight === h)) return; size(s.canvas); once(); });
    io.observe(box); eye.observe(box); ro.observe(box);
    return () => { io.disconnect(); eye.disconnect(); ro.disconnect(); bye?.(); cancelAnimationFrame(raf); if (owner === me) { owner = null; st()?.canvas.remove(); } };
  }, [shade, lead, onFlat]);
  return <div ref={ref} className={"mds-canvas" + (className ? ` ${className}` : "")} aria-hidden />;
}
function Flat({ draw, className, lead }: { draw: Draw; className?: string; lead: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current; const g = c?.getContext("2d"); if (!c || !g) return;
    const pin = c.closest("[data-p]"); const still = calm(); const now0 = () => { const q = (pin && progress.get(pin)) ?? 0; return lead ? lead * smooth((pin && entry.get(pin)) ?? 0) + (1 - lead) * q : q; };
    let raf = 0, seen = false, p = -1, w = 0, h = 0, made = -1, last = 0, odd = false;
    const size = () => {
      w = c.clientWidth; h = c.clientHeight; if (!w || !h) return; if (first) { first = false; if (w > 1100) flats.g = 1; } made = flats.g;
      const d = Math.min(GRADES[still ? 0 : made], window.devicePixelRatio || 1);
      c.width = Math.max(1, Math.round(w * d)); c.height = Math.max(1, Math.round(h * d)); g.setTransform(d, 0, 0, d, 0, 0);
    };
    const free = () => { c.width = c.height = 1; made = -1; };
    const tick = (now: number) => {
      raf = 0; if (!seen) return; raf = requestAnimationFrame(tick);
      const gap = last ? now - last : 16.7; last = now;
      const to = now0(); const from = p;
      const f = Math.min(4, gap / 16.7), far = to - p;
      p = p < 0 || Math.abs(far) > 0.5 ? to : p + clamp(far * (1 - Math.pow(0.88, f)), -0.011 * f, 0.011 * f);   // ход догоняет палец плавно и не прыгает на быстром свайпе (слово владельца 28.12.2026)
      if (Math.abs(to - p) < 0.00005) p = to;
      odd = !odd; if (p === from && odd && made === flats.g) return;   // страница стоит: живому свету хватает половины кадров
      flats.tick(gap); if (made !== flats.g) size();
      draw(g, w, h, p, now / 1000);
    };
    const io = new IntersectionObserver((es) => {
      const near = es[es.length - 1].isIntersecting;
      if (still) { if (near && made < 0) { size(); draw(g, w, h, 1, 0); } return; }
      seen = near; if (!near) { free(); return; }
      last = 0; if (made < 0) { size(); p = now0(); draw(g, w, h, p, performance.now() / 1000); } if (!raf) raf = requestAnimationFrame(tick);
    }, { rootMargin: "25% 0px" });
    const ro = new ResizeObserver(() => { if (made < 0 || (c.clientWidth === w && c.clientHeight === h)) return; size(); draw(g, w, h, still ? 1 : Math.max(0, p), still ? 0 : performance.now() / 1000); });
    const grown = () => { if (still && made >= 0) draw(g, w, h, 1, 0); }; window.addEventListener("mds-flora", grown);   // сцена в покое дорисует листву, когда файл пришёл
    ro.observe(c); io.observe(c);
    return () => { window.removeEventListener("mds-flora", grown); io.disconnect(); ro.disconnect(); cancelAnimationFrame(raf); };
  }, [draw, lead]);
  return <canvas ref={ref} width={1} height={1} className={"mds-canvas" + (className ? ` ${className}` : "")} aria-hidden />;
}

/** Готовые кусочки света и форм: рисуются один раз, дальше только копируются — градиент на каждом кадре дорог. */
const stamps = new Map<string, HTMLCanvasElement>();
export function stamp(key: string, size: number, make: (g: CanvasRenderingContext2D, n: number) => void) {
  let c = stamps.get(key); if (c) return c;
  c = document.createElement("canvas"); c.width = c.height = size; const g = c.getContext("2d"); if (g) make(g, size); stamps.set(key, c); return c;
}

/* ── волна: поле огней, которое поднимается от ряби до гребня ── */
const RAMP = Array.from({ length: 24 }, (_, i) => {
  const k = i / 23; const mix = (a: number, b: number, x: number) => Math.round(a + (b - a) * x);
  const [r, gr, b] = k < 0.6 ? [mix(172, 240, k / 0.6), mix(136, 204, k / 0.6), mix(62, 104, k / 0.6)] : [mix(240, 255, (k - 0.6) / 0.4), mix(204, 247, (k - 0.6) / 0.4), mix(104, 222, (k - 0.6) / 0.4)];
  return `rgba(${r},${gr},${b},${(0.34 + 0.66 * k).toFixed(3)})`;
});
const drawWave: Draw = (g, w, h, p, t) => {
  g.clearRect(0, 0, w, h);
  const small = w < 700; const cols = small ? 44 : 104; const rows = small ? 34 : 38;
  const rise = 0.22 + 0.78 * smooth((p - 0.12) / 0.74); const top = h * 0.5; const at = 0.02 + 0.78 * smooth((p - 0.1) / 0.8);
  let last = -1;
  for (let r = 0; r < rows; r++) {
    const d = r / (rows - 1); const y0 = top + (h * 1.04 - top) * Math.pow(d, 1.55); const sx = 0.62 + 1.25 * d;
    const crest = Math.exp(-Math.pow((d - at) / 0.2, 2)) * rise; const amp = h * (0.035 + 0.115 * d) * (0.35 + rise);
    const dot = (small ? 1.1 : 1) + 1.9 * d;
    for (let c = 0; c < cols; c++) {
      const u = (c / (cols - 1) - 0.5) * 2;
      const roll = Math.sin(u * 2.5 + d * 5 - t * 0.55) * 0.5 + Math.sin(u * 1.2 - d * 7.5 - t * 0.8) * 0.36 + Math.sin(u * 5.2 + d * 3 + t * 0.35) * 0.14;
      const bow = 1 - 0.55 * u * u;   // гребень выше к середине
      const z = roll * (0.3 + 0.7 * rise) + crest * 1.9 * bow;
      const x = w / 2 + u * w * 0.62 * sx; if (x < -4 || x > w + 4) continue;
      const k = clamp((0.4 + 0.1 * rise) * (0.55 + 0.45 * roll) + crest * bow * 0.95) * (0.35 + 0.65 * Math.min(1, d * 2.4 + 0.1));
      const s = Math.min(23, Math.floor(k * 24)); if (s !== last) { g.fillStyle = RAMP[s]; last = s; }
      const q = dot * (0.8 + 0.7 * k); const y = y0 - z * amp;
      if (q < 1.9) g.fillRect(x - q / 2, y - q / 2, q, q); else { g.beginPath(); g.arc(x, y, q * 0.56, 0, 7); g.fill(); }
    }
  }
};
export const WaveCanvas = () => <Canvas draw={drawWave} lead={0.3} className="mds-canvas-wave" />;

/* ── глобус: от Маяпура свет расходится по городам, где есть храмы и центры ── */
const DEG = Math.PI / 180; const MAYAPUR = [23.42 * DEG, 88.39 * DEG];
let geo: { land: Float32Array; city: Float32Array } | null = null;
const vec = (la: number, lo: number) => [Math.cos(la) * Math.cos(lo), Math.sin(la), Math.cos(la) * Math.sin(lo)];
function points() {
  if (geo) return geo;
  const m = vec(MAYAPUR[0], MAYAPUR[1]); const far = (v: number[]) => Math.acos(clamp(v[0] * m[0] + v[1] * m[1] + v[2] * m[2], -1, 1));
  const bits = atob(LAND); const land: number[] = []; const G = Math.PI * (3 - Math.sqrt(5));
  for (let i = 0; i < LAND_N; i++) {
    if (!(bits.charCodeAt(i >> 3) & (1 << (i & 7)))) continue;
    const y = 1 - (2 * (i + 0.5)) / LAND_N; const r = Math.sqrt(1 - y * y); const v = [Math.cos(i * G) * r, y, Math.sin(i * G) * r];
    land.push(v[0], v[1], v[2], far(v));
  }
  const raw = atob(CITIES); const city: number[] = []; const u16 = (k: number) => raw.charCodeAt(k) | (raw.charCodeAt(k + 1) << 8);
  for (let k = 0; k + 3 < raw.length; k += 4) { const v = vec((u16(k) / 2 - 90) * DEG, (u16(k + 2) / 2 - 180) * DEG); city.push(v[0], v[1], v[2], far(v)); }
  geo = { land: Float32Array.from(land), city: Float32Array.from(city) };
  return geo;
}
let spark: HTMLCanvasElement | null = null;
export function glow() {
  if (spark) return spark;
  spark = document.createElement("canvas"); spark.width = spark.height = 64; const g = spark.getContext("2d");
  if (g) { const f = g.createRadialGradient(32, 32, 0, 32, 32, 32); f.addColorStop(0, "rgba(255,250,230,1)"); f.addColorStop(0.14, "rgba(255,226,140,0.95)"); f.addColorStop(0.4, "rgba(232,184,60,0.28)"); f.addColorStop(1, "rgba(210,170,27,0)"); g.fillStyle = f; g.fillRect(0, 0, 64, 64); }
  return spark;
}
const drawGlobe: Draw = (g, w, h, p, t) => {
  g.clearRect(0, 0, w, h);
  const { land, city } = points(); const R = Math.min(w, h) * 0.44; const cx = w / 2; const cy = h / 2;
  const turn = smooth((p - 0.06) / 0.86) * 2 * Math.PI; const l0 = MAYAPUR[1] - turn + Math.sin(t * 0.25) * 0.03; const f0 = 20 * DEG;
  const front = p < 0.02 ? 0.03 : Math.min(Math.PI + 0.3, 0.05 + turn * 1.18);
  const cl = Math.cos(l0), sl = Math.sin(l0), cf = Math.cos(f0), sf = Math.sin(f0);
  const air = g.createRadialGradient(cx, cy, R * 0.9, cx, cy, R * 1.14); const lit = smooth(front / Math.PI);
  air.addColorStop(0, "rgba(244,214,122,0)"); air.addColorStop(0.36, `rgba(244,214,122,${(0.05 + 0.2 * lit).toFixed(3)})`); air.addColorStop(1, "rgba(244,214,122,0)");
  g.fillStyle = air; g.fillRect(0, 0, w, h);
  g.fillStyle = "rgb(6,6,8)"; g.beginPath(); g.arc(cx, cy, R, 0, 7); g.fill();
  const dot = Math.max(1.3, R / 170);
  for (let i = 0; i < land.length; i += 4) {
    const a = land[i], y = land[i + 1], b = land[i + 2]; const z1 = a * cl + b * sl; const zz = y * sf + z1 * cf; if (zz < 0.02) continue;
    const x = b * cl - a * sl; const yy = y * cf - z1 * sf; const edge = Math.abs(land[i + 3] - front) < 0.12; const on = land[i + 3] < front;
    const k = 0.24 + 0.56 * zz; g.fillStyle = edge ? `rgba(255,236,176,${(0.55 + 0.4 * zz).toFixed(2)})` : on ? `rgba(206,176,104,${k.toFixed(2)})` : `rgba(150,152,166,${(k * 0.78).toFixed(2)})`;
    g.fillRect(cx + x * R - dot / 2, cy - yy * R - dot / 2, dot, dot);
  }
  const s = glow(); g.globalCompositeOperation = "lighter";
  for (let i = city.length - 4; i >= 0; i -= 4) {
    const q = clamp((front - city[i + 3]) / 0.1); if (q <= 0 && i) continue;
    const a = city[i], y = city[i + 1], b = city[i + 2]; const z1 = a * cl + b * sl; const zz = y * sf + z1 * cf; if (zz < 0.03) continue;
    const pop = 1 + 1.4 * Math.exp(-Math.pow((front - city[i + 3] - 0.06) / 0.09, 2)); const home = i === 0;
    const r = R * (home ? 0.13 + 0.015 * Math.sin(t * 2) : 0.036 * pop); g.globalAlpha = home ? 1 : (0.35 + 0.65 * zz) * q;
    g.drawImage(s, cx + (b * cl - a * sl) * R - r, cy - (y * cf - z1 * sf) * R - r, r * 2, r * 2);
  }
  g.globalAlpha = 1; g.globalCompositeOperation = "source-over";
};
/** Земля точками суши: долгота повёрнута к зрителю. Для путешествия души. */
export function earth(g: CanvasRenderingContext2D, cx: number, cy: number, R: number, lon: number, a: number) {
  if (a <= 0.01 || R < 2) return;
  const disc = globe(82, 14); if (disc) { g.globalAlpha = a; g.drawImage(disc, cx - R, cy - R, R * 2, R * 2); g.globalAlpha = 1; return; }   // снимок Земли; пока он не пришёл — точки суши
  const { land } = points(); const l0 = lon * DEG, cl = Math.cos(l0), sl = Math.sin(l0), cf = Math.cos(18 * DEG), sf = Math.sin(18 * DEG);
  g.globalAlpha = a; const sea = g.createRadialGradient(cx - R * 0.4, cy - R * 0.45, R * 0.1, cx, cy, R); sea.addColorStop(0, "rgb(58,112,206)"); sea.addColorStop(0.55, "rgb(16,46,122)"); sea.addColorStop(1, "rgb(4,10,38)"); g.fillStyle = sea; g.beginPath(); g.arc(cx, cy, R, 0, 7); g.fill();
  const dot = Math.max(1, R / 74), skip = R < 70 ? 12 : 4;
  for (let i = 0; i < land.length; i += skip) { const v = land[i], y = land[i + 1], b = land[i + 2]; const z1 = v * cl + b * sl; const zz = y * sf + z1 * cf; if (zz < 0.02) continue; const x = b * cl - v * sl; const yy = y * cf - z1 * sf; g.fillStyle = `rgba(${Math.round(120 + 90 * zz)},${Math.round(176 + 56 * zz)},${Math.round(120 + 20 * zz)},${(0.25 + 0.7 * zz).toFixed(2)})`; g.fillRect(cx + x * R - dot / 2, cy - yy * R - dot / 2, dot, dot); }
  g.globalAlpha = 1;
}
export const GlobeCanvas = () => <Canvas draw={drawGlobe} shade={SHADES.globe} lead={0.14} className="mds-canvas-globe" />;

/** Река имён: ряды имён плывут навстречу друг другу вслед за прокруткой. Полный список стоит ниже. */
export function River({ names }: { names: string[] }) {
  const rows = 5; const per = Math.ceil(names.length / rows);
  return (
    <div className="mds-river" data-p aria-hidden>{Array.from({ length: rows }, (_, r) => (
      <div key={r} style={vars({ "--k": r % 2 ? -1 : 1 })}>{names.slice(r * per, r * per + per).map((x, i) => <span key={i}>{x}</span>)}</div>
    ))}</div>
  );
}

/** Живая обложка: несколько беззвучных секунд ролика, пока он в кадре. Нет петли, движение уменьшено или
 *  включена экономия трафика — остаётся обычный кадр. Сам ролик со звуком открывается по нажатию. */
export function Loop({ src }: { src: string }) {
  const ref = useRef<HTMLVideoElement>(null);
  const [live, setLive] = useState(false);
  useEffect(() => {
    const v = ref.current; const net = (navigator as unknown as { connection?: { saveData?: boolean } }).connection;
    if (!v || calm() || net?.saveData || !("IntersectionObserver" in window)) return;
    v.muted = true; v.defaultMuted = true;   // iOS запускает сам только то, что беззвучно и по свойству, и по разметке
    const io = new IntersectionObserver((es) => {
      if (es[es.length - 1].isIntersecting) { if (!v.src) v.src = src.replace(/^\/media\//, "/media/loops/"); v.play().catch(() => { /* не дали запустить — стоит кадр */ }); } else v.pause();
    }, { threshold: 0.3 });
    io.observe(v);
    return () => { io.disconnect(); v.pause(); };
  }, [src]);
  return <video ref={ref} className={"mds-loop" + (live ? " on" : "")} muted loop playsInline preload="none" tabIndex={-1} aria-hidden onPlaying={() => setLive(true)} onError={() => setLive(false)} />;
}

/** Шапка и меню. Имя слева, справа две черты, которые складываются в крест. Меню — весь экран: главы крупно,
 *  одна под другой, текущая горит золотом. Главы — заголовки самой страницы, прочитанные с неё же. */
export function Menu({ name, root, onBack, onLang }: { name: string; root: RefObject<HTMLDivElement>; onBack?: () => void; onLang: () => void }) {
  const [list, setList] = useState<{ el: HTMLElement; title: string; now: boolean; part: boolean }[]>([]);
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLElement>(null);
  const show = () => {
    const el = root.current; if (!el) return;
    const every = [...el.querySelectorAll<HTMLElement>("[data-ch]")], path = every.filter((x) => x.matches(".mds-bridge, .mds-after")); const all = path.length ? path : every;   /* меню повторяет путь страницы: части по порядку */ const line = el.clientHeight * 0.4;
    const now = all.reduce((k, x, i) => (x.getBoundingClientRect().top <= line ? i : k), -1);
    setList(all.map((x, i) => ({ el: x, title: x.dataset.ch ?? "", now: i === now, part: x.matches(".mds-bridge") }))); setOpen(true);
  };
  useEffect(() => {
    if (!open) return;
    const el = root.current; const was = el?.style.overflowY ?? ""; if (el) el.style.overflowY = "hidden";
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") { e.preventDefault(); setOpen(false); box.current?.querySelector<HTMLElement>(".mds-burger")?.focus(); }
      if (e.key !== "Tab") return;
      const all = [...(box.current?.querySelectorAll<HTMLElement>("button") ?? [])]; if (!all.length) return;
      const cur = document.activeElement, first = all[0], last = all[all.length - 1];
      if (e.shiftKey && cur === first) { e.preventDefault(); last.focus(); } else if (!e.shiftKey && cur === last) { e.preventDefault(); first.focus(); }
    };
    document.addEventListener("keydown", key);
    return () => { if (el) el.style.overflowY = was; document.removeEventListener("keydown", key); };
  }, [open, root]);
  const go = (to: HTMLElement | null) => {
    setOpen(false); const el = root.current; if (!el) return;
    el.style.overflowY = "";
    const head = to?.querySelector<HTMLElement>(".mds-headline");   // у глав сверху воздух: встаём так, чтобы заголовок был под шапкой
    const land = () => { if (!to) { el.scrollTop = 0; return; } const room = to.closest<HTMLElement>(".mds-main > *"); room?.style.removeProperty("content-visibility"); room?.style.removeProperty("height"); el.scrollTop += (head ?? to).getBoundingClientRect().top - (head ? Math.min(140, el.clientHeight * 0.16) : 0); };
    el.classList.remove("mds-jump"); void el.offsetWidth; el.classList.add("mds-jump"); land();
    // снимки выше доезжают уже после перехода и сдвигают страницу — первую секунду держим главу на месте
    let free = false; const stop = () => { free = true; };
    el.addEventListener("wheel", stop, { once: true, passive: true }); el.addEventListener("touchstart", stop, { once: true, passive: true });
    [60, 200, 450, 900, 1500].forEach((ms) => setTimeout(() => { if (!free) land(); }, ms));
    setTimeout(() => el.classList.remove("mds-jump"), 1600);
  };
  return (
    <header ref={box} className={"mds-nav" + (open ? " open" : "")}>
      <div className="mds-nav-bar">
        {onBack && <button type="button" className="mds-nav-back" aria-label={t("Назад")} onClick={onBack}><svg width="22" height="22" viewBox="0 0 24 24" aria-hidden><path d="M14.5 5.5L8 12l6.5 6.5" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" /></svg></button>}
        <button type="button" className="mds-nav-name" onClick={() => go(null)} aria-label={english() ? `ISKCON ${name}: back to the top` : `ISKCON ${name}: в начало`}><i className="mds-nav-lotus" aria-hidden />{name}</button>
        <button type="button" className="mds-lang" lang={english() ? "ru" : "en"} aria-label={english() ? "Читать по-русски" : "Read in English"} onClick={() => { setOpen(false); onLang(); }}>{english() ? "RU" : "EN"}</button>
        <button type="button" className="mds-burger" aria-expanded={open} aria-label={open ? t("Закрыть меню") : t("Меню")} onClick={() => (open ? setOpen(false) : show())}><i /><i /></button>
      </div>
      <nav className="mds-menu" aria-label={t("Главы")} aria-hidden={!open}>
        <ul className={list.some((x) => x.part) ? "path" : undefined}>{list.map((x, i) => (
          <li key={i} className={x.part ? "part" : undefined} style={vars({ "--i": i })}><button type="button" tabIndex={open ? 0 : -1} aria-current={x.now ? "true" : undefined} onClick={() => go(x.el)}>{x.title}</button></li>
        ))}</ul>
      </nav>
      <div className="mds-menu-veil" aria-hidden onClick={() => setOpen(false)} />
    </header>
  );
}

/**
 * Закреплённые сцены презентации: экран стоит, а прокрутка ведёт действие.
 *
 * Ход сцены (0…1) считает один слушатель в MahabhavaShow: пишет его в --p и в progress, а у сцен
 * с шагами (data-steps) ставит классы on/past. Холсты рисуют только пока сцена в кадре.
 * Запасной вид: при «уменьшении движения» сцена не закрепляется, все шаги стоят подряд, холст — один кадр.
 */
import { easel } from "./gauge";
import { useCallback, useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { CITIES, LAND, LAND_N } from "./globeData";
import { SHADES, globe, studio, type Shade } from "./shade";

/** Ход закреплённой сцены — для холстов, чтобы не читать стили на каждом кадре. */
export const progress = new WeakMap<Element, number>();
/** Вход сцены: 0 — её верх у нижнего края экрана, 1 — сцена заняла экран. */
export const entry = new WeakMap<Element, number>();
/** Сколько места у рисунка на каждом шаге сцены, доля холста: слова короче — рисунок растёт и занимает экран до самых слов (visions.tsx). */
export const sky = new WeakMap<Element, number[]>();
const skyAt = (pin: Element | null) => { const L = pin && sky.get(pin); return L?.length ? L[Math.min(L.length - 1, Math.max(0, Number((pin as HTMLElement).dataset.k ?? 0)))] ?? 1 : 1; };
/** Рисунок идёт к своей новой величине мягко, за полсекунды. */
const glide = (from: number, to: number, gap: number) => (Math.abs(to - from) < 0.002 ? to : from + (to - from) * (1 - Math.exp(-Math.min(gap, 64) / 170)));
export const calm = () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const vars = (o: Record<string, string | number>) => o as unknown as CSSProperties;
export const clamp = (x: number, a = 0, b = 1) => (x < a ? a : x > b ? b : x);
export const smooth = (x: number) => { const k = clamp(x); return k * k * (3 - 2 * k); };

/** Шаги закреплённой сцены: на экране один, остальные ждут; при уменьшении движения стоят подряд. */
export const step = (k: number) => ({ "data-step": k, className: "mds-step" + (k === 0 ? " on" : "") });

/** Сцена длиной len экранов; внутри — неподвижный экран. stops — где прокрутка останавливается, в экранах от начала сцены. */
export function Pin({ len, steps, stops, className, label, chapter, part, style, children }: { len: number; steps?: number; stops?: number[]; className?: string; label?: string; chapter?: string; part?: number; style?: CSSProperties; children: ReactNode }) {
  return (
    <section className={"mds-pin" + (className ? ` ${className}` : "")} data-p="pin" data-steps={steps} data-ch={chapter} data-part={part} aria-label={label} style={{ ...vars({ "--len": len, "--n": steps ?? 1 }), ...style }}>
      <div className="mds-stage">{children}</div>
      {stops?.map((x) => <i key={x} className="mds-stop" aria-hidden style={{ top: `${(x * 100).toFixed(2)}svh` }} />)}
    </section>
  );
}

/** drop — отдать заготовки сцены, когда она осталась далеко позади. */
export type Draw = { (g: CanvasRenderingContext2D, w: number, h: number, p: number, t: number): void; drop?: () => void };

/* Наблюдатель смотрит от самой страницы (.mds): она прокручивается внутри окна, и без root запас rootMargin не действует — сцены начинали готовиться, только когда уже въехали, и въезжали чёрными. */
/** Плотность холста под силу устройству. Каждая новая плотность — новый холст в памяти видеопроцессора, на ноутбуке это четверть
 *  секунды без кадров, поэтому плотность меняется только на входе сцены (step), а не посреди листания. Стало не быстрее — дело
 *  не в рисунке, и чёткость возвращается. Совсем тяжело (меньше 15 кадров) — worn, и сцена видеопроцессора уходит к простому холсту. */
const pace = (max: number, g = 0) => {
  let n = 0, sum = 0, late = 0, long = 0, m = 0, all = 0, from = -1, was = 0, rest = 0; const me = { g, worn: 0,
    tick(gap: number) {
      if (gap < 120) long = 0; else if (++long < 3) return;   // одна долгая пауза — вкладка просыпалась, три подряд — сцена не по силам
      n++; sum += gap; if (gap > 24) late++; m++; all += gap; if (m < 22 && all < 900) return; me.worn = all / m > 64 ? me.worn + 1 : 0; m = all = 0;
    },
    step() {
      m = all = me.worn = 0; if (n < 40) return me.g; const avg = sum / n, bad = late > n * 0.3; n = sum = late = 0; if (rest) rest--;
      if (from >= 0) { if (avg > was * 0.9) { me.g = from; rest = 8; } from = -1; }
      if (bad && !rest && me.g < max) { from = me.g; was = avg; me.g++; }
      return me.g;
    } }; return me;
};
const GRADES = [2, 1.5, 1.15, 0.9], flats = pace(GRADES.length - 1), GLASS = [1, 0.8, 0.62, 0.48], glass = pace(GLASS.length - 1); let first = true;
/** На широком экране холст не больше трёх с половиной миллионов точек: мягкому свету хватает, а каждый кадр вдвое легче. */
const fit = (w: number, h: number, d: number) => (w > 1100 ? Math.min(d, Math.max(1, Math.sqrt(3.6e6 / (w * h)))) : d);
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
/** Две сцены рядом видны обе, а холст один: он у той, что занимает больше экрана, соседняя стоит своим последним кадром. Раньше следующая
 *  сцена забирала холст, ещё не показавшись, и на месте прежней оставалась чернота (снимки 28.12.2026). */
interface Holder { part: () => number; leave: () => void }
let owner: Holder | null = null;
function Glass({ shade, className, lead, onFlat }: { shade: Shade; className?: string; lead: number; onFlat: () => void }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const box = ref.current; if (!box) return; const pin = box.closest("[data-p]"), still = calm();
    const aim = () => { const q = (pin && progress.get(pin)) ?? 0; return lead ? lead * smooth((pin && entry.get(pin)) ?? 0) + (1 - lead) * q : q; };
    let raf = 0, shown = false, p = -1, last = 0, odd = false, w = 0, h = 0, H = 0, top = 0, made = -1, grow = -1, bye: (() => void) | null = null, done = false, pic: HTMLCanvasElement | null = null; const beat = glass;
    const me: Holder = {
      part: () => { const r = box.getBoundingClientRect(), v = window.innerHeight; return Math.max(0, Math.min(r.bottom, v) - Math.max(r.top, 0)) / Math.max(1, Math.min(r.height, v)); },
      leave: () => { if (owner !== me) return; const s = st(); if (s && w && s.ready(shade)) { s.paint(shade, w, H, Math.max(0, p), performance.now() / 1000, top, h, grow < 0 ? 1 : grow); pic ??= easel(); copy(s.canvas, pic); if (!pic.parentNode) box.prepend(pic); pic.style.top = `${-top}px`; pic.style.height = `${H}px`; } owner = null; hull?.remove(); hull = null; },
    };
    const st = () => studio();
    // over — небо сцены идёт во весь экран, от края до края, а мир стоит на своём месте: ни звёзды, ни сияние не обрываются линией
    // На широком экране холст один и того же размера: сцена занимает на нём свой угол, а рамка (hull) показывает только его. Менять размер нельзя: страница ждёт весь видеопроцессор.
    let hull: HTMLDivElement | null = null;
    const size = (c: HTMLCanvasElement) => {
      w = box.clientWidth; h = box.clientHeight; if (!w || !h) return; made = beat.step(); const all = shade.over && !still ? box.closest<HTMLElement>(".mds-stage") : null; top = all ? box.offsetTop : 0; H = all ? all.clientHeight : h; const s = st(); if (!s || !hull) return;
      hull.style.top = `${-top}px`; hull.style.height = `${H}px`;
      if (s.fix()) { const d = Math.min(c.width / w, c.height / H) * (shade.dense ? Math.max(0.8, GLASS[made]) : GLASS[made]); s.area(Math.round(w * d), Math.round(H * d)); c.style.width = `${c.width / d}px`; c.style.height = `${c.height / d}px`; return; }
      const d = Math.min(shade.scale, window.devicePixelRatio || 1) * (shade.dense ? Math.max(0.8, GLASS[made]) : GLASS[made]), W = Math.max(1, Math.round(w * d)), V = Math.max(1, Math.round(H * d)); if (c.width !== W) c.width = W; if (c.height !== V) c.height = V; s.area(W, V); c.style.width = "100%"; c.style.height = "100%";
    };
    const take = (c: HTMLCanvasElement) => { if (owner === me) return; owner = me; hull?.remove(); hull = document.createElement("div"); hull.style.cssText = "position:absolute;left:0;top:0;width:100%;height:100%;overflow:hidden;opacity:0"; c.style.cssText = "position:absolute;left:0;bottom:0"; hull.appendChild(c); box.appendChild(hull); made = -1; const mine = hull; requestAnimationFrame(() => { mine.style.transition = "opacity 0.5s"; }); };
    const once = () => { const s = st(); if (!s?.ready(shade)) return; take(s.canvas); if (made < 0) size(s.canvas); if (!w) return; s.paint(shade, w, H, still ? 1 : p < 0 ? (p = aim()) : p, still ? 20 : performance.now() / 1000, top, h, grow < 0 ? (grow = skyAt(pin)) : grow); if (still) keep(s.canvas); else if (hull) hull.style.opacity = "1"; };
    const drop = () => { if (pic) { pic.remove(); pic.width = pic.height = 1; pic = null; } if (owner !== me) return; owner = null; hull?.remove(); hull = null; const s = st(); if (s && !s.fix()) s.canvas.width = s.canvas.height = 1; };
    const copy = (c: HTMLCanvasElement, q: HTMLCanvasElement) => { const k = c.width / (parseFloat(c.style.width) || c.width), wide = c.style.width.endsWith("px"), W = wide ? Math.round(w * k) : c.width, V = wide ? Math.round(H * k) : c.height; if (q.width !== W) q.width = W; if (q.height !== V) q.height = V; q.style.cssText = "position:absolute;left:0;top:0;width:100%;height:100%"; q.getContext("2d")?.drawImage(c, 0, c.height - V, W, V, 0, 0, W, V); };
    const keep = (c: HTMLCanvasElement) => { const q = easel(); copy(c, q); box.replaceChildren(q); owner = null; hull = null; done = true; };
    const tick = (now: number) => {
      raf = 0; if (!shown) return; raf = requestAnimationFrame(tick); const s = st(); if (!s || s.dead(shade)) { onFlat(); return; } if (!s.ready(shade)) { s.want(shade); return; } const gap = last ? now - last : 16.7; last = now; const had = grow; if (grow >= 0) grow = glide(grow, skyAt(pin), gap); const from = p; p = aim();   // ход уже сглажен в MahabhavaShow
      odd = !odd; if (p === from && had === grow && odd && w < 735 && owner === me) return;
      beat.tick(gap); if (beat.worn > 4) { onFlat(); return; }
      const rival = owner && owner !== me ? owner : null; if (!rival) { once(); return; }
      const his = rival.part(); if (pic && me.part() <= his + 0.12) return; rival.leave(); once(); if (me.part() <= his) me.leave();   // показала первый кадр и ждёт, пока её станет больше
    };
    const io = new IntersectionObserver((es) => { if (!es[es.length - 1].isIntersecting) return; const s = st(); if (!s || s.dead(shade)) { onFlat(); return; } bye ??= s.on(() => { if (s.dead(shade)) onFlat(); else if (still && !done && box.isConnected) once(); }); s.want(shade); if (still && !done) once(); }, { root: box.closest(".mds"), rootMargin: "450% 0px" });   // сборка на телефоне идёт до двух секунд: начинаем за четыре экрана, иначе сцена въезжает чёрной
    const eye = new IntersectionObserver((es) => { shown = es[es.length - 1].isIntersecting && !still; if (shown && !raf) { last = 0; raf = requestAnimationFrame(tick); } else if (!shown) drop(); }, { root: box.closest(".mds"), rootMargin: "12% 0px" });
    const ro = new ResizeObserver(() => { const s = st(); if (!s || owner !== me || made < 0 || (box.clientWidth === w && box.clientHeight === h)) return; size(s.canvas); once(); });
    io.observe(box); eye.observe(box); ro.observe(box);
    return () => { io.disconnect(); eye.disconnect(); ro.disconnect(); bye?.(); cancelAnimationFrame(raf); drop(); };
  }, [shade, lead, onFlat]);
  return <div ref={ref} className={"mds-canvas" + (className ? ` ${className}` : "")} aria-hidden />;
}
/** Холсты сцен — общие, их два-три на всю страницу. Новый холст в полную плотность Мака — это новая память видеопроцессора: сцена вставала
 *  с заминкой в пятую долю секунды, какой бы ни была (замер на Маке владельца 28.12.2026). Теперь сцена берёт готовый холст, а уходя отдаёт следующей. */
const spare: HTMLCanvasElement[] = [];
if (/v5/.test(location.hash)) window.setTimeout(() => { const c = easel(), d = Math.min(3, window.devicePixelRatio || 1); c.width = Math.round(window.innerWidth * d); c.height = Math.round(window.innerHeight * d); c.style.cssText = "position:fixed;inset:0;width:100%;height:100%;opacity:0.002;pointer-events:none;z-index:1"; const g = c.getContext("2d"); document.body.appendChild(c); let n = 0; const f = () => { if (g) { const m = g.createLinearGradient(0, 0, 0, 400); m.addColorStop(0, "rgba(0,0,0,0)"); m.addColorStop(1, "rgb(0,0,0)"); g.fillStyle = m; g.fillRect(0, 0, c.width, c.height); g.strokeStyle = "rgb(255,226,160)"; g.lineWidth = 3; g.beginPath(); g.moveTo(9, 9); g.quadraticCurveTo(90, 200, 300, 300); g.stroke(); g.globalCompositeOperation = "lighter"; g.drawImage(glow(), 0, 0, 40, 40); g.globalCompositeOperation = "source-over"; } if (++n < 12) requestAnimationFrame(f); else { c.remove(); spare.push(c); } }; f(); }, 600);
const lend = () => { const c = spare.pop() ?? easel(); c.style.cssText = "position:absolute;inset:0;width:100%;height:100%"; return c; };
const back = (c: HTMLCanvasElement) => { c.remove(); if (spare.length < 3) spare.push(c); else c.width = c.height = 1; };
function Flat({ draw, className, lead }: { draw: Draw; className?: string; lead: number }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const box = ref.current; if (!box) return; let c: HTMLCanvasElement | null = null, g: CanvasRenderingContext2D | null = null;
    const pin = box.closest("[data-p]"); const still = calm(); const now0 = () => { const q = (pin && progress.get(pin)) ?? 0; return lead ? lead * smooth((pin && entry.get(pin)) ?? 0) + (1 - lead) * q : q; };
    let raf = 0, seen = false, eyed = false, p = -1, w = 0, h = 0, made = -1, last = 0, odd = false, grow = -1;
    const paint = (q: number, t: number) => { if (!g) return; if (grow < 0) grow = skyAt(pin); if (grow < 1) g.clearRect(0, 0, w, h); draw(g, w, h * grow, q, t); };
    const size = () => {
      w = box.clientWidth; h = box.clientHeight; if (!w || !h) return; if (first) { first = false; if (w > 1100) flats.g = 0; } if (made < 0) made = flats.step();
      if (!c) { c = lend(); g = c.getContext("2d"); box.appendChild(c); } if (!g) return;
      const d = fit(w, h, Math.min(GRADES[still ? 0 : made], window.devicePixelRatio || 1)), W = Math.max(1, Math.round(w * d)), H = Math.max(1, Math.round(h * d));
      if (c.width !== W || c.height !== H) { c.width = W; c.height = H; } else { g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = "source-over"; g.clearRect(0, 0, W, H); } g.setTransform(d, 0, 0, d, 0, 0);
    };
    let leave = 0; const free = () => { if (c) back(c); c = g = null; made = grow = -1; clearTimeout(leave); if (draw.drop) leave = window.setTimeout(draw.drop, 5000); };
    const tick = (now: number) => {
      raf = 0; if (!seen || !eyed) return; raf = requestAnimationFrame(tick);
      const gap = last ? now - last : 16.7; last = now;
      const want = skyAt(pin), had = grow; if (grow >= 0) grow = glide(grow, want, gap);
      const from = p; p = now0();   // ход сглаживает MahabhavaShow, один на рисунок, слова и свет: на быстром свайпе он не прыгает (слово владельца 28.12.2026)
      odd = !odd; if (p === from && had === grow && odd && w < 735) return;   // телефон в покое бережёт заряд: живому свету хватает половины кадров; на Маке движение всегда во все кадры
      flats.tick(gap);
      paint(p, now / 1000);
    };
    const io = new IntersectionObserver((es) => {
      const near = es[es.length - 1].isIntersecting;
      if (still) { if (near && made < 0) { size(); paint(1, 0); } return; }
      seen = near; if (!near) { free(); return; }
      clearTimeout(leave); last = 0; if (made < 0) { size(); p = now0(); paint(p, performance.now() / 1000); } if (!raf) raf = requestAnimationFrame(tick);
    }, { root: box.closest(".mds"), rootMargin: /v4/.test(location.hash) ? "300% 0px" : "40% 0px" });
    const eye = new IntersectionObserver((es) => { eyed = es[es.length - 1].isIntersecting; if (eyed && seen && !raf) { last = 0; raf = requestAnimationFrame(tick); } }, { root: box.closest(".mds"), rootMargin: "2% 0px" }); eye.observe(box);   // холст готов заранее, но рисует, только пока он на экране
    const ro = new ResizeObserver(() => { if (made < 0 || (box.clientWidth === w && box.clientHeight === h)) return; size(); paint(still ? 1 : Math.max(0, p), still ? 0 : performance.now() / 1000); });
    const grown = () => { if (still && made >= 0) paint(1, 0); }; window.addEventListener("mds-flora", grown);   // сцена в покое дорисует листву, когда файл пришёл
    ro.observe(box); io.observe(box);
    return () => { window.removeEventListener("mds-flora", grown); clearTimeout(leave); io.disconnect(); eye.disconnect(); ro.disconnect(); cancelAnimationFrame(raf); if (c) back(c); };
  }, [draw, lead]);
  return <div ref={ref} className={"mds-canvas" + (className ? ` ${className}` : "")} aria-hidden />;
}

/** Готовые кусочки света и форм: рисуются один раз, дальше только копируются — градиент на каждом кадре дорог. */
const stamps = new Map<string, HTMLCanvasElement>();
export function stamp(key: string, size: number, make: (g: CanvasRenderingContext2D, n: number) => void) {
  let c = stamps.get(key); if (c) return c;
  c = easel(); c.width = c.height = size; const g = c.getContext("2d"); if (g) make(g, size); stamps.set(key, c); return c;
}

/* ── волна: поле огней, которое поднимается от ряби до гребня ── */
const RAMP = Array.from({ length: 24 }, (_, i) => {
  const k = i / 23; const mix = (a: number, b: number, x: number) => Math.round(a + (b - a) * x);
  const [r, gr, b] = k < 0.6 ? [mix(172, 240, k / 0.6), mix(136, 204, k / 0.6), mix(62, 104, k / 0.6)] : [mix(240, 255, (k - 0.6) / 0.4), mix(204, 247, (k - 0.6) / 0.4), mix(104, 222, (k - 0.6) / 0.4)];
  return `rgba(${r},${gr},${b},${(0.34 + 0.66 * k).toFixed(3)})`;
});
/** Готовые бусины волны: четыре тысячи отдельных кругов на кадр ноутбук рисовал с трудом, копии одной картинки ложатся разом. */
const beads = () => { const c = stamp("beads", 1, () => { /* размер ниже */ }); if (c.width === 1) { c.width = 32 * 24; c.height = 32; const g = c.getContext("2d"); if (g) RAMP.forEach((x, i) => { g.fillStyle = x; g.beginPath(); g.arc(i * 32 + 16, 16, 14.4, 0, 7); g.fill(); }); } return c; };
export const drawWave: Draw = (g, w, h, p, t) => {
  g.clearRect(0, 0, w, h);
  const small = w < 735; const cols = small ? 44 : 104; const rows = small ? 34 : 38;
  const rise = 0.22 + 0.78 * smooth((p - 0.12) / 0.74); const top = h * 0.5; const at = 0.02 + 0.78 * smooth((p - 0.1) / 0.8);
  const sheet = beads();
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
      const s = Math.min(23, Math.floor(k * 24));
      const q = dot * (0.8 + 0.7 * k); const y = y0 - z * amp;
      const m = q * 1.24; g.drawImage(sheet, s * 32, 0, 32, 32, x - m / 2, y - m / 2, m, m);
    }
  }
  // волна поднимается под словами, а не за ними: верх гаснет в самом рисунке, без маски страницы
  g.globalAlpha = 1; g.globalCompositeOperation = "destination-out"; const up = g.createLinearGradient(0, h * 0.6, 0, h * 0.84); up.addColorStop(0, "rgb(0,0,0)"); up.addColorStop(1, "rgba(0,0,0,0)"); g.fillStyle = up; g.fillRect(0, 0, w, h * 0.84); g.globalCompositeOperation = "source-over";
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
/** Точки суши: x, y, z и расстояние от Маяпура. */
export const landPoints = () => points().land;
let spark: HTMLCanvasElement | null = null;
export function glow() {
  if (spark) return spark;
  spark = easel(); spark.width = spark.height = 64; const g = spark.getContext("2d");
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


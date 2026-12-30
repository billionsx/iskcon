/**
 * Путь Шрилы Прабхупады из Ади Матха в Америку. Слово владельца 29.12.2026: «Маршрут Шрилы Прабхупады из Ади Матха. И вся эта история
 * путешествия из Индии в США. Это должно быть на странице Шрилы Прабхупады».
 *
 * Пять сцен, у каждой свой вид: крыша первой встречи; карта Индии, по которой линия идёт от места к месту; само судно; его 38 дней по
 * дневнику; молитва в Бостоне; адреса первого года. Между ними стоят прежние сцены страницы: «Джаладута», Нью-Йорк, весь путь по Земле.
 * Слова и источники лежат в original-extras.json, сверены с изданиями: mahabhava-private/Путь из Ади Матха в Америку, рассказ и источники.md.
 * Слова на карту и на снимки не ложатся. Рисунок карты — chart.ts.
 */
import { useEffect, useMemo, useRef, type CSSProperties, type ReactNode, type RefObject } from "react";
import { hotIn, own, typo } from "./canon";
import { INDIA, SEA, at, bend, drawRivers, drawSheets, dropSheets, fetchSheets, fly, sm, spot, trace, up, way, type Look, type View, type Way } from "./chart";
import { say } from "./dasa";
import { english, t } from "./lang";
import { Canvas, Pin, calm, entry, glow, progress, step, type Draw } from "./stage";
import { SCRIPTURE_VOICE } from "../ui/voice";
import "./passage.css";

interface Snap { src: string; small?: string; ar: [number, number]; alt: string; by: string; href: string }
interface Line { text: string; key?: string; sign: string }
export type Passage =
  | { t: "roof"; chapter?: string; name: string; place: string; lead: string; photo: Snap; first: Line; then: Line }
  | { t: "passage"; label: string; steps: { id: string; when: string; name: string; text?: string; verse?: { text: string; key?: string }; sign: string }[] }
  | { t: "vessel"; photo: Snap; steps: { name?: string; text: string; sign: string }[] }
  | { t: "log"; label: string; steps: { day: number; place: string; verse: { text: string; key?: string }; text?: string; sign: string }[] }
  | { t: "prayer"; name: string; place: string; lines: string[]; end: string; sign: string }
  | { t: "firstyear"; label: string; rows: { when: string; name: string; text?: string; quote?: string; sign: string }[] };
export const PASSAGE = new Set<string>(["roof", "passage", "vessel", "log", "prayer", "firstyear"]);

type Kit = { source: (x: string) => ReactNode; lit: (x: string, key?: string) => ReactNode };
const VERSE = { ...SCRIPTURE_VOICE, hyphens: "manual" as const, WebkitHyphens: "manual" as const };
const vars = (o: Record<string, string | number>) => o as unknown as CSSProperties;
const wide = (w: number, h: number) => w >= 735 && w > h;
const cl = (x: number, a = 0, b = 1) => (x < a ? a : x > b ? b : x);
const Verse = ({ x, k, className }: { x: { text: string; key?: string }; k: Kit; className?: string }) => <blockquote className={className} style={VERSE}>{k.lit(typo(x.text), hotIn(typo(x.text), x.key))}</blockquote>;
const Credit = ({ x }: { x: Snap }) => <small className="mds-credit"><a href={x.href} target="_blank" rel="noopener license">{typo(x.by)}</a></small>;

/** Ход сцены на каждом кадре, пока она на экране. Сам ход сглаживает MahabhavaShow. */
function useGo(ref: RefObject<HTMLElement | null>, f: (p: number, e: number) => void) {
  const go = useRef(f); go.current = f;
  useEffect(() => {
    const el = ref.current, pin = el?.closest<HTMLElement>("[data-p]"); if (!el || !pin || calm()) return; let raf = 0, seen = false, p0 = -1, e0 = -1;
    const tick = () => { raf = 0; if (!seen) return; raf = requestAnimationFrame(tick); const p = progress.get(pin) ?? 0, e = entry.get(pin) ?? 1; if (p === p0 && e === e0) return; p0 = p; e0 = e; go.current(p, e); };
    const eye = new IntersectionObserver((es) => { seen = es[es.length - 1].isIntersecting; if (seen && !raf) { p0 = -1; raf = requestAnimationFrame(tick); } }, { root: el.closest(".mds"), rootMargin: "12% 0px" }); eye.observe(pin);
    return () => { eye.disconnect(); cancelAnimationFrame(raf); };
  }, [ref]);
}
/** Листы карты просятся за три экрана до сцены: к её приходу карта уже стоит. */
function useSheets(ref: RefObject<HTMLElement | null>, list: typeof INDIA) {
  useEffect(() => { const el = ref.current; if (!el) return; const eye = new IntersectionObserver((es) => { if (es[es.length - 1].isIntersecting) fetchSheets(list); }, { root: el.closest(".mds"), rootMargin: "320% 0px" }); eye.observe(el.closest("[data-p]") ?? el); return () => eye.disconnect(); }, [ref, list]);
}

/* ════ Ади Матх: крыша, где была первая встреча ════ */
function Roof({ s, k }: { s: Extract<Passage, { t: "roof" }>; k: Kit }) {
  const pic = useRef<HTMLDivElement>(null);
  useGo(pic, (p) => { const el = pic.current; if (el) el.style.setProperty("--q", (1 - sm(p / 0.42)).toFixed(4)); });
  return (
    <section className="mds-roof" data-p="roof" data-ch={typo(s.chapter ?? s.name)}>
      <header><h2 className="mds-reveal">{typo(s.name)}</h2><p className="mds-reveal">{typo(s.place)}</p></header>
      <div className="mds-roof-pic" ref={pic} data-shot><img src={s.photo.src} srcSet={s.photo.small ? `${s.photo.small} 1440w, ${s.photo.src} ${s.photo.ar[0]}w` : undefined} sizes="(max-width: 734px) 160vw, 100vw" alt={typo(s.photo.alt)} width={s.photo.ar[0]} height={s.photo.ar[1]} loading="lazy" decoding="async" /></div>
      <Credit x={s.photo} />
      <div className="mds-roof-say">
        <p className="mds-roof-lead mds-reveal">{say(typo(own(s.lead)))}</p>
        <figure className="mds-reveal"><Verse x={s.first} k={k} className="big" />{k.source(s.first.sign)}</figure>
        <figure className="mds-reveal"><Verse x={s.then} k={k} />{k.source(s.then.sign)}</figure>
      </div>
    </section>
  );
}

/* ════ Индия, 1935–1965: линия идёт по карте от места к месту ════ */
const CALCUTTA: [number, number] = [88.36, 22.56], KUNDA: [number, number] = [77.491, 27.525], BOMBAY: [number, number] = [72.84, 18.95], MATHURA: [number, number] = [77.672, 27.503], VRINDAVAN: [number, number] = [77.699, 27.581], DELHI: [number, number] = [77.229, 28.65], MAYAPUR: [number, number] = [88.39, 23.424], PIER: [number, number] = [88.3, 22.54];
interface Stand { at: [number, number]; look: Look; road: Way[] }
const STANDS: Record<string, Stand> = {
  kunda: { at: KUNDA, look: [81.6, 23.6, 20], road: [bend(CALCUTTA, KUNDA, -0.12)] },
  bombay: { at: BOMBAY, look: [76.2, 23.2, 13.5], road: [bend(KUNDA, BOMBAY, -0.12)] },
  calcutta: { at: CALCUTTA, look: [81.8, 21.4, 19.5], road: [bend(BOMBAY, CALCUTTA, 0.12)] },
  mathura: { at: MATHURA, look: [77.62, 27.66, 1.9], road: [bend(CALCUTTA, MATHURA, 0.13)] },
  vrindavan: { at: VRINDAVAN, look: [77.66, 27.55, 0.62], road: [bend(MATHURA, VRINDAVAN, 0.2)] },
  delhi: { at: DELHI, look: [77.46, 28.12, 1.9], road: [bend(VRINDAVAN, DELHI, 0.12)] },
  ticket: { at: BOMBAY, look: [75.6, 23.6, 14.5], road: [bend(DELHI, BOMBAY, 0.14)] },
  mayapur: { at: MAYAPUR, look: [88.3, 23.05, 2.5], road: [bend(BOMBAY, CALCUTTA, -0.1), bend(CALCUTTA, MAYAPUR, 0.1)] },
  pier: { at: PIER, look: [88.16, 22.2, 1.9], road: [bend(MAYAPUR, PIER, 0.12)] },
};
/** Слова сами говорят, докуда им нужно место: top — где рисунок начинается, lows — верх слов на каждом шаге. Рисунок идёт к своей новой высоте мягко, и только когда прежние слова погасли (turns.ts). */
interface Room { top: number; lows: number[]; k: number; low: number; was: number }
const newRoom = (): Room => ({ top: 0, lows: [], k: 0, low: 0, was: 0 });
const lowOf = (o: Room, now: number, h: number) => { const to = o.lows[Math.min(o.k, o.lows.length - 1)] ?? h * 0.56; if (!o.low || !now) o.low = to; else o.low += (to - o.low) * (1 - Math.exp(-cl(now - o.was, 0, 0.064) / 0.17)); o.was = now; return o.low; };
function useRoom(ref: RefObject<HTMLElement | null>, room: Room, head?: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const el = ref.current, pin = el?.closest<HTMLElement>("[data-p]"), stage = el?.closest<HTMLElement>(".mds-stage"); if (!el || !pin || !stage) return; const list = [...el.querySelectorAll<HTMLElement>(".mds-step")];
    const on = () => { const y = stage.getBoundingClientRect().top; room.top = head?.current ? head.current.getBoundingClientRect().bottom - y : 0; room.lows = list.map((x) => x.getBoundingClientRect().top - y); }; const step = () => { const k = list.findIndex((x) => x.classList.contains("on")); if (k >= 0) room.k = k; };
    const ro = new ResizeObserver(on); [el, stage, ...list].forEach((x) => ro.observe(x)); const mo = new MutationObserver(step); list.forEach((x) => mo.observe(x, { attributes: true, attributeFilter: ["class"] })); on(); step(); return () => { ro.disconnect(); mo.disconnect(); };
  }, [ref, room, head]);
}
function passageDraw(ids: string[], room: Room): Draw {
  const S = ids.map((x) => STANDS[x]), n = S.length;
  const d: Draw = (g, w, h, p, now) => {
    g.fillStyle = "rgb(0,0,0)"; g.fillRect(0, 0, w, h); const side = wide(w, h), still = now === 0 && p === 1, x = p * (n + 0.8), top = side ? 0 : 52, low = side ? h : lowOf(room, now, h), bw = side ? w * 0.6 : w, dim = Math.min(bw, low - top), cx = side ? w * 0.7 : w / 2, cy = side ? h * 0.52 : (top + low) / 2 + 8;
    const go = (k: number) => (still ? 1 : k ? sm((x - k + 0.24) / 0.72) : sm((x + 0.1) / 0.75)); let i = 0; while (i < n - 1 && x > i + 1 - 0.24) i++;
    const f = go(i), [lon, y, span] = still ? [81.6, up(22.6), 21] : i ? fly(S[i - 1].look, S[i].look, f) : [S[0].look[0], up(S[0].look[1]), S[0].look[2]], drift = 1 + 0.045 * cl(x - i - 0.4, 0, 1.4) * (i === n - 1 ? 1 : 0), z = (dim / span) * drift, v: View = { cx, cy, lon, y, z };
    fetchSheets(INDIA); drawSheets(g, w, h, v, INDIA); drawRivers(g, v);   // сцену могли отпустить из памяти: вернулись, и листы приходят снова
    const thin = side ? 2.4 : 2; for (let k = 0; k <= i; k++) {   // пройденное тише, нынешняя дорога светится
      const q = go(k), R = S[k].road, all = R.reduce((a, r) => a + r.len[r.len.length - 1], 0); let done = q * all; for (const r of R) { const L = r.len[r.len.length - 1], part = cl(done / L); trace(g, v, r, part, k === i ? thin : thin * 0.72, k === i ? "rgb(255,226,160)" : k === i - 1 ? `rgba(255,214,140,${(0.62 - 0.36 * f).toFixed(3)})` : "rgba(255,214,140,0.26)", k === i ? "rgba(255,170,60,0.2)" : undefined); done -= L; if (done <= 0) break; }
    }
    const dot = (a: [number, number], r: number, c: string) => { const [X, Y] = at(v, a[0], a[1]); g.fillStyle = c; g.beginPath(); g.arc(X, Y, r, 0, 7); g.fill(); return [X, Y]; };
    dot(CALCUTTA, 3, "rgba(255,226,166,0.85)"); for (let k = 0; k < i; k++) dot(S[k].at, 3, "rgba(255,226,166,0.85)");
    const here = cl((f - 0.78) / 0.22); if (here > 0) { const [X, Y] = dot(S[i].at, 3 + 2.4 * here, "rgb(255,240,205)"); if (!still) { const beat = (now * 0.45) % 1; g.strokeStyle = `rgba(255,226,160,${(0.7 * here * (1 - beat)).toFixed(3)})`; g.lineWidth = 1.5; g.beginPath(); g.arc(X, Y, 6 + 20 * beat, 0, 7); g.stroke(); } }
    if (f < 1 && !still) { const R = S[i].road, all = R.reduce((a, r) => a + r.len[r.len.length - 1], 0); let done = f * all, k = 0; while (k < R.length - 1 && done > R[k].len[R[k].len.length - 1]) done -= R[k++].len[R[k - 1].len.length - 1]; const e = spot(R[k], done / R[k].len[R[k].len.length - 1]), X = v.cx + (e[0] - v.lon) * v.z, Y = v.cy - (e[1] - v.y) * v.z, r = 22; g.globalCompositeOperation = "lighter"; g.drawImage(glow(), X - r, Y - r, r * 2, r * 2); g.globalCompositeOperation = "source-over"; }
    // карта уходит в чёрное там, где стоят слова
    if (side) { const m = g.createLinearGradient(w * 0.4, 0, w * 0.6, 0); m.addColorStop(0, "rgb(0,0,0)"); m.addColorStop(0.5, "rgba(0,0,0,0.55)"); m.addColorStop(1, "rgba(0,0,0,0)"); g.fillStyle = m; g.fillRect(0, 0, w * 0.6, h); const q = g.createLinearGradient(0, h - 72, 0, h); q.addColorStop(0, "rgba(0,0,0,0)"); q.addColorStop(1, "rgb(0,0,0)"); g.fillStyle = q; g.fillRect(0, h - 72, w, 73); }
    else { const m = g.createLinearGradient(0, low - 84, 0, low - 4); m.addColorStop(0, "rgba(0,0,0,0)"); m.addColorStop(1, "rgb(0,0,0)"); g.fillStyle = m; g.fillRect(0, low - 84, w, h - low + 84); }
  };
  d.drop = () => dropSheets(INDIA); return d;
}
function India({ s, k }: { s: Extract<Passage, { t: "passage" }>; k: Kit }) {
  const box = useRef<HTMLDivElement>(null), n = s.steps.length, ids = s.steps.map((x) => x.id).join(), room = useMemo(newRoom, []), draw = useMemo(() => passageDraw(ids.split(","), room), [ids, room]); useSheets(box, INDIA);
  useRoom(box, room);
  return (
    <Pin len={1 + (n + 0.8) * 0.78} steps={n} className="mds-passage" label={typo(s.label)}>
      <Canvas draw={draw} lead={0.02} ahead="300% 0px" className="mds-canvas-full" />
      <div className="mds-steps mds-passage-say" ref={box}>{s.steps.map((x, i) => (
        <div key={i} {...step(i)}><time>{typo(x.when)}</time><h3>{typo(x.name).replace(/\u00a0/g, " ")}</h3>
          {x.text && <p>{say(typo(own(x.text)))}</p>}{x.verse && <Verse x={x.verse} k={k} />}{k.source(x.sign)}</div>))}</div>
    </Pin>
  );
}

/* ════ Само судно: взгляд идёт вдоль борта от имени на носу до кормы, на широком экране отходит и видит его целиком ════ */
function Vessel({ s, k }: { s: Extract<Passage, { t: "vessel" }>; k: Kit }) {
  const pic = useRef<HTMLDivElement>(null), n = s.steps.length;
  useGo(pic, (p) => {
    const el = pic.current, im = el?.querySelector("img"); if (!el || !im) return; const w = el.clientWidth, h = el.clientHeight, W = im.offsetWidth, q = sm(p / 0.86);
    if (window.innerWidth >= 735 && window.innerWidth > window.innerHeight) { const z = 1.9 - 0.9 * q, fx = 0.2, fy = 0.52; im.style.transform = `translate3d(${(w * (0.5 - fx) * (z - 1)).toFixed(1)}px,${(h * (0.5 - fy) * (z - 1)).toFixed(1)}px,0) scale(${z.toFixed(4)})`; }
    else im.style.transform = `translate3d(${(-(W - w) * (0.03 + 0.95 * q)).toFixed(1)}px,0,0)`;
  });
  return (
    <Pin len={1 + (n + 0.8) * 0.72} steps={n} className="mds-vessel" label={typo(s.steps[0].name ?? s.photo.alt)}>
      <div className="mds-vessel-pic" ref={pic} data-shot><img src={s.photo.src} srcSet={s.photo.small ? `${s.photo.small} 1440w, ${s.photo.src} ${s.photo.ar[0]}w` : undefined} sizes="(max-width: 734px) 240vw, 190vw" alt={typo(s.photo.alt)} width={s.photo.ar[0]} height={s.photo.ar[1]} loading="lazy" decoding="async" /></div>
      <div className="mds-vessel-say"><Credit x={s.photo} /><div className="mds-steps">{s.steps.map((x, i) => <div key={i} {...step(i)}>{x.name && <h3>{typo(x.name)}</h3>}<p>{say(typo(own(x.text)))}</p>{k.source(x.sign)}</div>)}</div></div>
    </Pin>
  );
}

/* ════ Дневник: 38 дней. Число дня идёт вместе с судном ════ */
/** Морской путь: точка и день, когда судно там. Порты и дни — по дневнику, между ними обычный морской ход; первый день — 13 августа. */
const SAIL: [number, number, number][] = [[88.3, 22.54, 1], [88.1, 22.05, 1.7], [88.0, 21.3, 2], [86.8, 17.6, 3], [84.2, 12.6, 4], [82.7, 8.6, 4.6], [81.9, 6.4, 5], [80.4, 5.6, 5.3], [79.6, 6.3, 5.6], [79.82, 6.95, 6], [79.3, 7.1, 7.9], [77.6, 7.4, 8.2], [76.3, 8.7, 8.4], [76.05, 9.85, 8.7], [76.24, 9.96, 10], [75.4, 10.1, 11.6], [71, 11.3, 12.7], [62, 12.7, 14.5], [52.5, 12.9, 16.1], [47, 12.1, 16.9], [43.9, 12.3, 17.3], [43.1, 13.2, 17.5], [41.4, 15.8, 17.9], [38.8, 20.2, 18.6], [36.2, 24.6, 19.3], [34.3, 27.3, 19.8], [33.3, 28.6, 20], [32.56, 29.9, 20.4], [32.45, 30.6, 21], [32.31, 31.27, 21.5], [31.6, 32, 22.7], [27, 33.6, 23.3], [21.5, 35, 24], [16.6, 36, 24.6], [13.4, 36.5, 24.9], [11.4, 37.5, 25.2], [7.5, 37.6, 25.7], [2.5, 37.1, 26.3], [-2, 36.2, 26.9], [-5.4, 35.95, 27.6], [-8, 35.9, 28], [-16, 36.8, 29], [-25, 37.4, 30.3], [-36, 37.3, 31.6], [-48, 36.6, 33], [-59, 35.8, 34.2], [-65.5, 36.1, 34.9], [-68.6, 38.7, 35.4], [-69.7, 41.2, 35.9], [-70.2, 42.3, 36.1], [-71.02, 42.35, 36.3]];
const sea = way(SAIL.map((x) => [x[0], x[1]])), sailed = (day: number) => { let i = 0; while (i < SAIL.length - 2 && SAIL[i + 1][2] < day) i++; const f = cl((day - SAIL[i][2]) / (SAIL[i + 1][2] - SAIL[i][2])), a = sea.len[i * 14], b = sea.len[(i + 1) * 14]; return (a + (b - a) * f) / sea.len[sea.len.length - 1]; };
/** День по ходу сцены: к новой записи судно уже почти пришло, слова сменяются на подходе. */
const dayAt = (D: number[], x: number) => { let k = 0; while (k < D.length - 1 && x > k + 0.78) k++; return k ? D[k - 1] + (D[k] - D[k - 1]) * sm((x - k + 0.22) / 0.46) : D[0]; };
function logDraw(D: number[], room: Room): Draw {
  const d: Draw = (g, w, h, p, now) => {
    const still = now === 0 && p === 1, side = w >= 735, n = D.length, x = p * (n + 0.8), f = sailed(still ? 99 : dayAt(D, x)), [X, Y] = spot(sea, f), a = room.top + 14, b = lowOf(room, now, h) - 16, T = still ? 0 : a, L = still ? h : b, cx = w / 2, cy = (T + L) / 2;
    // пришли в Бостон: взгляд отходит, и виден весь путь по морю
    const z0 = w / (side ? (w >= 1069 ? 52 : 36) : 17), all = Math.max(w / 172, ((L - T) / (up(47.5) - up(2))) * 1.02), z = still ? w / 172 : z0 * Math.pow(all / z0, sm((x - n + 0.45) / 1.05));
    const y = still ? up(28) : Y, v: View = { cx, cy, lon: still ? 8 : cl(X, -80 + cx / z, 96 - (w - cx) / z), y: cl(y, up(2) + (L - cy) / z, up(47.5) - (cy - T) / z), z }; g.fillStyle = "rgb(0,0,0)"; g.fillRect(0, 0, w, h); g.save(); g.beginPath(); g.rect(0, T, w, L - T); g.clip(); const near = SEA.filter((s) => still || x > n - 2.6 || (s.w < v.lon + (w / z) * 1.3 && s.e > v.lon - (w / z) * 1.3)); fetchSheets(near); if (near.length < SEA.length) dropSheets(SEA.filter((x) => !near.includes(x)));   // в памяти только те листы моря, что рядом с судном
    drawSheets(g, w, h, v, near);
    trace(g, v, sea, 1, 1.4, "rgba(255,226,170,0.2)"); trace(g, v, sea, f, side ? 2.6 : 2.2, "rgb(255,226,160)", "rgba(255,170,60,0.2)");
    const sx = v.cx + (X - v.lon) * z, sy = v.cy - (Y - v.y) * z, r = side ? 34 : 28; g.globalCompositeOperation = "lighter"; g.drawImage(glow(), sx - r, sy - r, r * 2, r * 2); g.globalCompositeOperation = "source-over"; g.fillStyle = "rgb(255,250,236)"; g.beginPath(); g.arc(sx, sy, side ? 5 : 4.2, 0, 7); g.fill();
    for (const [y0, k] of [[T, 1], [L, -1]]) { const m = g.createLinearGradient(0, y0, 0, y0 + 46 * k); m.addColorStop(0, "rgb(0,0,0)"); m.addColorStop(1, "rgba(0,0,0,0)"); g.fillStyle = m; g.fillRect(0, k > 0 ? y0 - 1 : y0 - 46, w, 47); } g.restore(); g.fillStyle = "rgb(0,0,0)"; g.fillRect(0, L - 1, w, 3); g.fillRect(0, T - 2, w, 3);
  };
  d.drop = () => dropSheets(SEA); return d;
}
/** Крупная молитва набрана свободнее обычной строки: держатся только предлог и тире. Длинная связка в конце строфы оставляла в Safari слово на строке одно. */
const loose = (x: string) => x.replace(/(\S*)\u00a0(?=(\S?))/g, (_m, w: string, n: string) => w + (/^[—–]/.test(n) || /^(?:(?!же$|ли$|бы$)[а-яё]{1,2}|для|при|над|под|без|a|an|the)$/i.test(w.split(/[\s\u00a0]/).pop() ?? "") ? "\u00a0" : " "));
const SEA_FIRST = SEA.slice(-2);
const date = (day: number) => new Intl.DateTimeFormat(english() ? "en-US" : "ru-RU", { month: "long", day: "numeric", timeZone: "UTC" }).format(Date.UTC(1965, 7, 12 + day));
function Log({ s, k }: { s: Extract<Passage, { t: "log" }>; k: Kit }) {
  const box = useRef<HTMLDivElement>(null), n = s.steps.length, key = s.steps.map((x) => x.day).join(), D = useMemo(() => key.split(",").map(Number), [key]), room = useMemo(newRoom, []), says = useRef<HTMLDivElement>(null), draw = useMemo(() => logDraw(D, room), [D, room]), was = useRef(0); useSheets(box, SEA_FIRST); useRoom(says, room, box);
  useGo(box, (p) => { const el = box.current, d = Math.round(dayAt(D, p * (n + 0.8))); if (!el || d === was.current) return; was.current = d; const b = el.querySelector("b"), m = el.querySelector("time"); if (b) b.textContent = `${t("День")} ${d}`; if (m) m.textContent = typo(date(d)); });
  useEffect(() => { was.current = 0; }, [s]);
  return (
    <Pin len={1 + (n + 0.8) * 0.86} steps={n} className="mds-log" label={typo(s.label)}>
      <Canvas draw={draw} className="mds-canvas-full" />
      <div className="mds-log-in">
        <header ref={box}><h2>{typo(s.label)}</h2><b>{t("День")} {D[0]}</b><time>{typo(date(D[0]))}</time></header>
        <div className="mds-steps" ref={says}>{s.steps.map((x, i) => <div key={i} {...step(i)}><h3><span>{t("День")} {x.day}. </span>{typo(x.place)}</h3><Verse x={x.verse} k={k} />{x.text && <p>{say(typo(own(x.text)))}</p>}{k.source(x.sign)}</div>)}</div>
      </div>
    </Pin>
  );
}

/* ════ Молитва в Бостоне: одни слова, строфа светлеет, когда до неё дошли ════ */
function Prayer({ s, k }: { s: Extract<Passage, { t: "prayer" }>; k: Kit }) {
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    const el = ref.current; if (!el) return; const eye = new IntersectionObserver((es) => es.forEach((e) => e.target.classList.toggle("lit", e.isIntersecting || e.boundingClientRect.top < 0)), { root: el.closest(".mds"), rootMargin: "0px 0px -34% 0px" });
    el.querySelectorAll("blockquote > p, .end").forEach((x) => eye.observe(x)); return () => eye.disconnect();
  }, [s]);
  return (
    <section className="mds-prayer" ref={ref}>
      <header className="mds-reveal"><h2>{typo(s.name)}</h2><p>{typo(s.place)}</p></header>
      <blockquote style={VERSE}>{s.lines.map((x, i) => <p key={i}>{loose(typo(x))}</p>)}</blockquote>
      <figure className="end"><p style={VERSE}>{typo(s.end).replace("A. C. ", "A.\u00a0C.\u00a0")}</p>{k.source(s.sign)}</figure>
    </section>
  );
}

/* ════ Первый год в Америке: адреса, один под другим ════ */
function FirstYear({ s, k }: { s: Extract<Passage, { t: "firstyear" }>; k: Kit }) {
  const ref = useRef<HTMLOListElement>(null);
  useGo(ref, (p) => { ref.current?.style.setProperty("--q", cl((p - 0.14) / 0.62).toFixed(4)); });
  return (
    <section className="mds-first" data-p="first" aria-label={typo(s.label)}>
      <ol ref={ref} style={vars({ "--q": 1 })}>{s.rows.map((x, i) => <li key={i} className="mds-reveal"><time>{typo(x.when)}</time><div><h3>{typo(x.name).replace(/\u00a0/g, " ")}</h3>{x.quote && <Verse x={{ text: x.quote }} k={k} />}{x.text && <p>{say(typo(own(x.text)))}</p>}{k.source(x.sign)}</div></li>)}</ol>
    </section>
  );
}

export function PassageScene({ s, k }: { s: Passage; k: Kit }) {
  switch (s.t) {
    case "roof": return <Roof s={s} k={k} />;
    case "passage": return <India s={s} k={k} />;
    case "vessel": return <Vessel s={s} k={k} />;
    case "log": return <Log s={s} k={k} />;
    case "prayer": return <Prayer s={s} k={k} />;
    case "firstyear": return <FirstYear s={s} k={k} />;
  }
}

/**
 * Парампара и волны Гауранга Лилы одной сценой: имена сменяют друг друга над океаном премы, а волны поднимаются из него.
 *
 * Слово владельца 28.12.2026: «Этот блок можно сделать креативнее и не таким громоздким, а анимированным и взаимозаменяемым при скролле»
 * и «не ясно, почему и кто выше кого в этих волнах». Поэтому ачарьи одной волны стоят одной строкой и одним размером, три волны одной
 * высоты, а беспрецедентная выходит за края экрана и не опускается: она идёт сейчас. Вода и волна сняты заранее с настоящим светом
 * (worlds/ocean-*.webp и ленты reels), видеопроцессор раскрывает нужный кадр. Полный список из «Введения» открывается касанием.
 */
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Canvas, Pin, calm, progress, type Draw } from "./stage";
import { REELS } from "./tape";
import type { Roll, Shade } from "./shade";
import { hotIn, own, typo } from "./canon";
import { mind } from "./dasa";
import { t } from "./lang";
import { turns } from "./turns";
import { linkYears, yearsOf } from "./years";
import { SCRIPTURE_VOICE } from "../ui/voice";
import calmSea from "./worlds/ocean-calm-m.webp";
import waveSea from "./worlds/ocean-wave-m.webp";
import greatSea from "./worlds/ocean-tsu-m.webp";
import calmSeaD from "./worlds/ocean-calm-d.webp";
import waveSeaD from "./worlds/ocean-wave-d.webp";
import greatSeaD from "./worlds/ocean-tsu-d.webp";
import twinSea from "./worlds/ocean-twin-m.webp";
import twinSeaD from "./worlds/ocean-twin-d.webp";
import calmM from "./reels/calm-m.mp4";
import calmD from "./reels/calm-d.mp4";
import waveM from "./reels/wave-m.mp4";
import waveD from "./reels/wave-d.mp4";
import waveLoopM from "./reels/waveloop-m.mp4";
import waveLoopD from "./reels/waveloop-d.mp4";
import tsuM from "./reels/tsu-m.mp4";
import tsuD from "./reels/tsu-d.mp4";
import tsuLoopM from "./reels/tsuloop-m.mp4";
import planetM from "./reels/planet-m.mp4";
import planetLoopM from "./reels/planetloop-m.mp4";
import tsuLoopD from "./reels/tsuloop-d.mp4";
import planetD from "./reels/planet-d.mp4";
import planetLoopD from "./reels/planetloop-d.mp4";
import twinM from "./reels/twin-m.mp4";
import twinD from "./reels/twin-d.mp4";

const VERSE = { ...SCRIPTURE_VOICE, hyphens: "manual" as const, WebkitHyphens: "manual" as const };
type Said = { text: string; key?: string; sign?: string; note?: string; own?: boolean };
/** len — сколько экранов прокрутки живёт кадр; wave — с этого кадра поднимается волна такой формы, hold — стоит дальше, пусто — вода спокойна. */
export interface Beat extends Partial<Said> { len: number; roll?: string[]; label?: string; names?: string[]; honor?: string; after?: string; wave?: 0 | 1 | 2 | "swell" | "beyond"; hold?: boolean }
export interface Tide { t: "tide"; chapter: string; title: string; beats: Beat[]; whole: { title: string; names: string[]; full?: Record<string, string>; marks: Record<string, string>; sign: string } }

const cl = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x);
const sm = (x: number) => { const k = cl(x); return k * k * (3 - 2 * k); };

/* ── ход: где начинается каждый кадр и что в этот миг делает вода ── */
interface Plan { at: number[]; end: number; swells: { from: number; to: number; form: number; high: number }[]; beyond: number }
const PACE = 0.7;   // экранов прокрутки на единицу длины
function plan(beats: Beat[]): Plan {
  const at: number[] = [], swells: Plan["swells"] = []; let u = 0, beyond = 1e9;
  beats.forEach((b, i) => {
    at.push(u); if (b.wave === "beyond") beyond = u; else if (b.wave !== undefined) { let to = u + b.len * PACE; for (let j = i + 1; j < beats.length && beats[j].hold; j++) to += beats[j].len * PACE; swells.push({ from: u, to, form: b.wave === "swell" ? 0 : b.wave, high: b.wave === "swell" ? 0.34 : 1 }); }
    u += b.len * PACE;
  });
  return { at, end: u, swells, beyond };
}
const sea = (P: Plan, p: number) => {
  const u = p * P.end; let k = 0, form = 0; for (const s of P.swells) { const v = s.high * sm((u - s.from + 0.18) / 0.5) * (1 - sm((u - s.to + 0.14) / 0.3)); if (v > 0.001 || u >= s.from - 0.18) { if (u < s.to + 0.2) form = s.form; k = Math.max(k, v); } }
  const far = sm((u - P.beyond + 0.2) / 0.9); return { u, k: Math.max(k, far), form: far > 0 ? 0 : form, far, fall: cl((u - P.beyond - 0.8) / 0.3), globe: cl((u - P.beyond - 1.1) / 0.95) };
};

/* ── Снятый океан: зыбь по спектру, отражение неба и солнечная дорожка по физике (сцена okean.py). tX — спокойная вода, tY — стоит волна,
 *  tZ — беспрецедентная: сверху золотая волна, снизу залитая планета. Это те же кадры картинами, пока ленты (tape.ts) не пришли, поэтому пустого экрана нет. Ленты: первая под второй.
 *  A: какая картина стоит: волна, цунами, планета; B: подъём, форма, за края, золото накрывает экран; D: путь планеты, широкий экран, верх снятого кадра, его ширина ── */
const OCEAN = REELS + `
uniform vec4 D;
void main() {
  vec2 q = at(); float wide = D.y, W = D.w, k = sat(B.x) * (1. - B.z); vec2 u = vec2((q.x - S.x * .5) / W + .5, (q.y - D.z) / (W * mix(2.166667, .57, wide)));
  float e = B.y < .5 ? 1. : B.y < 1.5 ? .84 : 1.17, x = sat((u.x - .3) / .7); u.x = mix(u.x, .3 + .7 * pow(x, mix(1., e, k)), step(.3, u.x));   // три волны одной высоты, у каждой свой гребень; пока вода спокойна, кадр ровный
  float air = smoothstep(0., -.02, u.y); if (u.y < 0.) u.y = min(-u.y * .22, .07);   // над снятым кадром небо продолжается отражением, без столбов
  u = clamp(u, vec2(.001, .0015), vec2(.999, .9985)); float sea = smoothstep(.70, .78, u.y); vec2 v = clamp(u + (vec2(vn(vec2(u.x * 26., u.y * 90. - T * .7)), vn(vec2(u.x * 20. + 7., u.y * 110. - T * .9))) - .5) * vec2(.012, .005) * sea * (1. - F.y), vec2(.001), vec2(.999));
  vec3 c = texture(tX, v).rgb; if (A.x > 0.) c = mix(c, texture(tY, v).rgb, A.x);   // картины до лент: одна сцена, смена идёт по времени и не застывает посередине
  if (A.y > 0.) c = mix(c, texture(tZ, vec2(v.x, clamp(v.y, .002, .998) * .5)).rgb, A.y); if (A.z > 0.) c = mix(c, texture(tZ, vec2(u.x, .5 + clamp(u.y, .002, .998) * .5)).rgb, A.z);
  if (F.y > 0.) { vec3 a = reel1(u), b = F.w > 0. ? reel2(u) : a;
    if (air > 0.) { vec3 m = vec3(0.); for (int i = 0; i < 8; i++) { vec2 d = clamp(u + vec2((float(i) - 3.5) * .011, .004 + .006 * float((i * 3) % 8)), vec2(.001), vec2(.999)); m += F.w > .5 ? reel2(d) : reel1(d); } m /= 8.; a = mix(a, m, air); b = mix(b, m, air); }   // продолжение неба мягкое: клетки сжатия не вытягиваются в полосы
    c = mix(c, mix(a, b, F.w), F.y); }
  float say = wide > .5 ? 1. - smoothstep(.34, .56, q.x / S.x) : 1. - smoothstep(.42, .62, q.y / S.y); c *= 1. - mix(.88, .80, wide) * B.w * say * F.y; c *= 1. - .9 * B.w * F.y * step(D.x, .04) * smoothstep(.76, .92, u.y);   // золото накрывает экран: под словами оно темнее
  c *= mix(1., mix(.46, 1., smoothstep(.20, .60, q.x / S.x)), wide * (1. - B.w));   // Мак: слова слева, за ними вечер темнее
  c *= smoothstep(0., 104., q.y) * smoothstep(S.y, S.y - 60., q.y); c += (h1(gl_FragCoord.xy + fract(T) * 61.) - .5) / 150.; o = vec4(c, 1.);
}`;
const bitmap = (src: string): Promise<TexImageSource> => fetch(src).then((r) => (r.ok ? r.blob() : Promise.reject(new Error(src)))).then((b) => createImageBitmap(b, { premultiplyAlpha: "premultiply" }));
const land = () => window.innerWidth >= 1069;
/** Где стоит снятый кадр: ширина и верх. Взгляд поднимается раньше беспрецедентной волны: её гребень ни в один миг не заходит на слова. */
const place = (w: number, h: number, v: ReturnType<typeof sea>) => {
  const wide = w >= 1069, r = wide ? 0.57 : 2.166667, W = Math.max(w, h / r), H = W * r, tilt = sm(v.far * 2.2), base = h * (h < 690 ? 0.8 : 0.745) - 0.69 * H;
  const wave = wide ? (h - H) / 2 + h * 0.09 * tilt : base + (h * 0.47 - 0.405 * H - base) * tilt, planet = wide ? (h - H) / 2 : h * 0.7 - 0.7 * H;   // планета стоит в кадре целиком
  return { wide, W, H, top: wave + (planet - wave) * sm(v.fall) };
};
/** Какие ленты идут сейчас. Спокойная вода идёт сама; волна поднимается и опускается за рукой, а пока стоит, вода в ней живёт петлёй; беспрецедентная поднимается один раз, дальше идёт её петля. */
/** Смена сцен по времени: на любой остановке прокрутки стоит одна сцена. Волна, цунами и планета картинами, четвёртое — золото, из которого выходит планета в лентах. */
const settle = () => {
  const x = [0, 0, 0, 0]; let at = -1;
  return (v: ReturnType<typeof sea>, now: number) => {
    const to = [v.far <= 0 && v.k > 0.5, v.far > 0.5, v.globe > 0.12, v.globe > 0].map(Number), dt = at < 0 || now === 0 ? 9 : Math.min(0.05, Math.max(0, now - at)); at = now;
    to.forEach((k, i) => { const d = k - x[i], step = dt / (i === 3 ? 0.35 : 0.6); x[i] = Math.abs(d) <= step ? k : x[i] + Math.sign(d) * step; }); return { on: x.map(sm), done: x.every((k, i) => k === to[i]) };
  };
};
const rolls = (v: ReturnType<typeof sea>, t: number, gold: number): (Roll | null)[] => {
  const water: Roll = [0, t * 30, 1, true];
  if (gold >= 1) return [[5, v.globe * 179, 1], [6, t * 30, sm((v.globe - 0.95) / 0.05), true]];
  if (gold > 0) return [[3, v.fall > 0 ? 149 + v.fall * 70 : v.far * 149, 1], [5, v.globe * 179, gold]];
  if (v.fall > 0) return [[4, t * 30, 1, true], [3, 149 + v.fall * 70, sm(v.fall / 0.06)]];
  if (v.far > 0.001) return v.far < 0.12 ? [water, [3, v.far * 149, sm(v.far / 0.12)]] : [[3, v.far * 149, 1], [4, t * 30, sm((v.far - 0.96) / 0.04), true]];
  if (v.k > 0.96) return [[1, v.k * 149, 1], [2, t * 30, sm((v.k - 0.96) / 0.04), true]];
  if (v.k > 0.003) return [water, [1, v.k * (149 + 80 * Math.sin(t * 0.55) * Math.max(0, 1 - v.k * 2)), sm(v.k / 0.12)]];
  return [water, null];
};
const glass = (P: Plan, step = settle()): Shade => ({
  get key() { return land() ? "tide-d" : "tide"; }, frag: OCEAN, scale: 2, dense: true, pics: () => (land() ? [calmSeaD, waveSeaD, greatSeaD] : [calmSea, waveSea, greatSea]).map(bitmap),
  reels: () => (land() ? [calmD, waveD, waveLoopD, tsuD, tsuLoopD, planetD, planetLoopD] : [calmM, waveM, waveLoopM, tsuM, tsuLoopM, planetM, planetLoopM]),
  set: (w, h, p, time) => { const v = sea(P, p), a = place(w, h, v), { on } = step(v, time); return { A: [on[0], on[1], on[2], 0], B: [v.k, v.form, v.far, sm(v.fall * 1.6) * (1 - sm((v.globe - 0.3) / 0.25))], D: [v.globe, a.wide ? 1 : 0, a.top, a.W], R: rolls(v, time, on[3]) }; },
});
/* ── два океана: одна вода, два света над ней, синий и золотой; с прокруткой они сходятся, и вода становится одной.
 *  A: уровень горизонта, точек экрана в точке кадра, где два света; B: сближение, где кончается рисунок, ширина снятого кадра, где в нём горизонт ── */
const TWIN = REELS + `
void main() {
  vec2 q = at(); float s = A.y, k = B.x; vec2 pc = vec2((q.x - S.x * .5) / s + 603., (q.y - A.x) / s + 1760.); float below = step(A.x, q.y); vec2 x = clamp(vec2((q.x - S.x * .5) / B.z + .5, B.w + (q.y - A.x) / (B.z * (B.w < .66 ? .57 : 2.166667))), vec2(.001), vec2(.999));
  vec3 w = texture(tX, x).rgb; if (F.y > 0.) w = mix(w, reel1(x), F.y); float glint = sat(dot(w, vec3(.5, .4, .1)) * 1.8 - .30), body = dot(w, vec3(.2, .3, .5));
  vec3 blue = vec3(.24, .46, 1.), gold = vec3(1., .68, .28); float a = A.z, b = A.w, u = min(S.x, 900.); vec3 c = vec3(.004, .007, .02) + vec3(stars(q, 24.)) * .7 * (1. - below) * sat(1.1 - q.y / A.x);
  float da = length((q - vec2(a, A.x - u * .03)) / u), db = length((q - vec2(b, A.x - u * .03)) / u); float mixd = smoothstep(-.5, .5, (q.x - (a + b) * .5) / (u * .5) + (vn(pc * .006 + 2.) - .5) * .5 * below); vec3 tone = mix(mix(blue, gold, mixd), vec3(1., .68, .28), k * .9);
  if (below < .5) { c += blue * (exp(-da * 17.) * .95 + exp(-da * 5.) * .24) * (1. - k * .8) + gold * (exp(-db * 17.) * (.95 + k * .5) + exp(-db * 5.) * .26); c += tone * exp(-(A.x - q.y) / u * 11.) * .12; }
  else {
    float y = (q.y - A.x) / u, wa = (q.x - a) / (u * (.055 + y * .5)), wb = (q.x - b) / (u * (.055 + y * .5)); c += tone * body * .20 * exp(-y * 1.3); c += tone * glint * .16 * exp(-y * 1.6);
    c += blue * glint * exp(-wa * wa) * 1.15 * (1. - k * .85) + gold * glint * exp(-wb * wb) * (1.2 + k * .3); c += tone * exp(-y * 30.) * .16;
  }
  c *= smoothstep(0., 90., q.y) * smoothstep(B.y, B.y - S.y * .2, q.y); fin(c * 1.1);
}`;
export const twin: Shade = {
  get key() { return land() ? "twin-d" : "twin"; }, frag: TWIN, scale: 2, dense: true, pics: () => [bitmap(land() ? twinSeaD : twinSea)], reels: () => [land() ? twinD : twinM],
  set: (w, h, p, time) => { const wide = w >= 735, d = w >= 1069, near = sm((p - 0.1) / 0.75), gap = Math.min(w * (wide ? 0.24 : 0.29), 420) * (1 - near); return { A: [h * (wide ? 0.4 : 0.37), Math.max(w / 1206, h / 1500), w / 2 - gap, w / 2 + gap], B: [near, h * 0.84, d ? Math.max(w, h * 1.7) : Math.max(w, h * 0.95), d ? 0.6415 : 0.6915], R: [[0, time * 30, 1, true], null] }; },
};
/** Простой холст: те же снимки, когда видеопроцессор сцене не по силам. */
let pics: HTMLImageElement[] | null = null;
const flat = (P: Plan, step = settle()): Draw => (g, w, h, p) => {
  pics ??= (land() ? [calmSeaD, waveSeaD, greatSeaD] : [calmSea, waveSea, greatSea]).map((x) => { const i = new Image(); i.src = x; i.onload = () => window.dispatchEvent(new Event("mds-flora")); return i; }); const v = sea(P, p), a = place(w, h, v); g.clearRect(0, 0, w, h);
  const put = (x: HTMLImageElement, k: number, half = 0, of = 1) => { if (k < 0.01 || !x.complete || !x.naturalWidth) return; const n = x.naturalHeight / of; g.globalAlpha = k; if (a.top > 0) g.drawImage(x, 0, half * n, x.naturalWidth, 4, (w - a.W) / 2, 0, a.W, a.top + 1); g.drawImage(x, 0, half * n, x.naturalWidth, n, (w - a.W) / 2, a.top, a.W, a.H); };
  const { on, done } = step(v, performance.now() / 1000); put(pics[0], 1); put(pics[1], on[0]); put(pics[2], on[1], 0, 2); put(pics[2], on[2], 1, 2); g.globalAlpha = 1; if (!done) requestAnimationFrame(() => window.dispatchEvent(new Event("mds-flora")));
};

export function Ocean({ s, lit, source }: { s: Tide; lit: (x: string, key?: string) => ReactNode; source: (x: string) => ReactNode }) {
  const P = useMemo(() => plan(s.beats), [s]), shade = useMemo(() => glass(P), [P]), draw = useMemo(() => flat(P), [P]); const box = useRef<HTMLDivElement>(null); const [whole, setWhole] = useState(false);
  useEffect(() => {
    const el = box.current, pin = el?.closest("[data-p]"); if (!el || !pin || calm()) return; const beats = [...el.children] as HTMLElement[], rolls = beats.map((b) => [...b.querySelectorAll<HTMLElement>("[data-roll]")]); let raf = 0, seen = false, was = -1, last = 0, still = false; beats.forEach((b) => { b.style.opacity = ""; });
    const go = turns((k) => [beats[k]], (k) => beats.forEach((b, j) => b.classList.toggle("on", j === k)));   // на экране одна надпись
    const tick = (now: number) => {
      raf = 0; if (!seen) return; raf = requestAnimationFrame(tick); const p = progress.get(pin) ?? 0, dt = Math.min(0.05, last ? (now - last) / 1000 : 1 / 60); last = now; if (p === was && still) return; was = p; const u = p * P.end; let i = 0; while (i < P.at.length - 1 && u >= P.at[i + 1]) i++;
      still = go(i, dt); const list = rolls[i]; if (!list.length) return; const n = list.length, step = (list[0].parentElement as HTMLElement).clientHeight || 74, len = (P.at[i + 1] ?? P.end) - P.at[i], x = cl((u - P.at[i] - 0.06) / Math.max(0.01, len - 0.12)) * (n - 1), near = Math.round(x), y = near + Math.sign(x - near) * Math.pow(Math.abs(x - near) * 2, 2.4) / 2;   // имя задерживается в середине и быстро уступает место следующему
      list.forEach((e, j) => { const d = j - y, f = Math.abs(d); if (f > 2.2) { if (e.style.visibility !== "hidden") e.style.visibility = "hidden"; return; } e.style.visibility = "visible"; e.style.opacity = f < 0.5 ? "1" : Math.max(0, 0.62 - 0.5 * (f - 0.5)).toFixed(3); e.style.transform = `translate3d(0,${(d * (f < 1 ? step : step - 14 * (f - 1))).toFixed(1)}px,0) scale(${(1 - 0.42 * Math.min(1, f)).toFixed(3)})`; e.style.setProperty("--yrs", Math.max(0, 1 - f * 3).toFixed(2)); });   // годы видны только у имени в середине
    };
    const eye = new IntersectionObserver((es) => { seen = es[es.length - 1].isIntersecting; if (seen && !raf) { was = -1; last = 0; raf = requestAnimationFrame(tick); } }, { root: el.closest(".mds"), rootMargin: "12% 0px" }); eye.observe(pin);
    return () => { eye.disconnect(); cancelAnimationFrame(raf); go.clear(); };
  }, [P]);
  return (
    <Pin len={1 + P.end} className="mds-tide" label={typo(s.title)} chapter={typo(s.chapter)}>
      <Canvas draw={draw} shade={shade} className="mds-canvas-full" />
      <div className="mds-tide-say" ref={box}>
        {s.beats.map((b, i) => (
          <div key={i} className={"beat" + (i === 0 ? " on" : "") + (b.roll ? " roll" : "")}>
            {i === 0 && <h2>{typo(s.title)}</h2>}
            {b.label && <span className="mds-gold">{typo(b.label)}</span>}
            {b.honor && <small>{typo(b.honor)}</small>}
            {b.roll && <ol>{b.roll.map((x, j) => <li key={j} data-roll className={x.length > 27 ? "long" : x.length > 20 ? "mid" : undefined}><span>{typo(x)}<Years x={x} /></span></li>)}</ol>}
            {b.names && <ul className={b.names.length > 4 ? "many" : b.names.length > 1 ? "few" : b.names[0].length > 24 ? "full" : undefined}>{b.names.map((x, j) => <li key={j}><span>{typo(x)}</span><Years x={x} /></li>)}</ul>}
            {b.after && <small>{typo(b.after)}</small>}
            {b.text && (b.own ? <p>{mind(own(b.text))}</p> : <figure><blockquote className={b.text.length > 210 ? "long" : undefined} style={VERSE}>{lit(typo(b.text), hotIn(typo(b.text), b.key))}</blockquote>{b.sign && source(b.sign)}{b.note && <small>{typo(own(b.note))}</small>}</figure>)}
          </div>
        ))}
      </div>
      <button type="button" className="mds-tide-all" onClick={() => setWhole(true)}>{t("Вся парампара")}</button>
      {whole && <Whole s={s.whole} source={source} onClose={() => setWhole(false)} />}
    </Pin>
  );
}

/** Годы ачарьи под его именем, тише имени. */
const Years = ({ x }: { x: string }) => { const y = yearsOf(x); return y ? <small className="yrs">{y}</small> : null; };

/** Полный список из «Введения», тридцать два звена: листок поверх сцены. */
function Whole({ s, source, onClose }: { s: Tide["whole"]; source: (x: string) => ReactNode; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null); useEffect(() => { const d = ref.current; if (d && !d.open) d.showModal(); return () => d?.close(); }, []);
  return (
    <dialog ref={ref} className="mds-sheet" aria-label={typo(s.title)} onClose={onClose} onClick={(e: { target: unknown }) => { if (e.target === ref.current) ref.current?.close(); }}>
      <div><header><h2>{typo(s.title)}</h2><button type="button" aria-label={t("Закрыть")} onClick={() => ref.current?.close()}><svg width="14" height="14" viewBox="0 0 14 14" aria-hidden><path d="M2 2l10 10M12 2L2 12" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /></svg></button></header>
        <ol>{s.names.map((x, k) => { const m = x.match(/^(.+?) (\(.+\))$/); return <li key={k}><i>{k + 1}</i><div>{s.marks[k] && <small className="mds-gold">{typo(s.marks[k])}</small>}<b>{typo(m ? m[1] : x)}</b>{m && <span>{typo(m[2])}</span>}{linkYears(k, s.full?.[k]).map(([a, y], j) => <span key={j}>{a && typo(a)}{y && <em>{y}</em>}</span>)}</div></li>; })}</ol>
        {source(s.sign)}</div>
    </dialog>
  );
}

/**
 * Парампара и волны Гауранга Лилы одной сценой: имена сменяют друг друга над океаном премы, а волны поднимаются из него.
 *
 * Слово владельца 28.12.2026: «Этот блок можно сделать креативнее и не таким громоздким, а анимированным и взаимозаменяемым при скролле»
 * и «не ясно, почему и кто выше кого в этих волнах». Поэтому ачарьи одной волны стоят одной строкой и одним размером, три волны одной
 * высоты, а беспрецедентная выходит за края экрана и не опускается: она идёт сейчас. Вода и волна сняты заранее с настоящим светом
 * (сцены: worlds/ocean-*.webp), движение воды и подъём волны считает видеопроцессор. Полный список из «Введения» открывается касанием.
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
import calmSea from "./worlds/ocean-calm.webp";
import waveSea from "./worlds/ocean-wave.webp";
import greatSea from "./worlds/ocean-great.webp";
import calmM from "./reels/calm-m.mp4";
import calmD from "./reels/calm-d.mp4";
import wave1 from "./reels/wave1-m.mp4";
import wave2 from "./reels/wave2-m.mp4";
import wave3 from "./reels/wave3-m.mp4";
import waveD from "./reels/wave-d.mp4";
import greatM from "./reels/great-m.mp4";
import greatD from "./reels/great-d.mp4";
import greatLoopM from "./reels/greatloop-m.mp4";
import greatLoopD from "./reels/greatloop-d.mp4";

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
  const far = sm((u - P.beyond + 0.2) / 0.9); return { u, k: Math.max(k, far), form: far > 0 ? 0 : form, far, gold: sm((u - P.beyond) / Math.max(0.5, P.end - P.beyond)) };
};

/* ── tX — спокойная вода, tY — волна с прозрачным небом. A: середина волны, уровень воды, точек экрана в точке кадра, широкий экран;
 *  B: подъём, форма, за края, золото; D: размах волны, широкий экран, верх снятого кадра, его ширина. Пока снятые ленты (tape.ts) не пришли,
 *  воду и волну ведёт эта же картина ── */
const OCEAN = REELS + `
uniform vec4 D;
vec3 water(vec2 x) { x.x = A.w > .5 ? abs(mod(x.x + 1206., 2412.) - 1206.) : x.x; return texture(tX, x / vec2(1206., 2622.)).rgb; }
void main() {
  vec2 q = at(); float s = A.z, k = B.x; vec2 pc = vec2((q.x - S.x * .5) / s + 603., (q.y - A.y) / s + 1890.);
  float dep = sat((pc.y - 1752.) / 700.); vec2 r = vec2(vn(vec2(pc.x * .011, pc.y * .055 - T * .8)), vn(vec2(pc.x * .009 + 7., pc.y * .07 - T * 1.05))) - .5; vec2 rip = r * dep * vec2(46., 22.) * step(1752., pc.y);
  vec3 c = water(pc + rip); if (A.w > .5) c = mix(c, water(vec2(pc.x * .93 + 811., pc.y) + rip.yx * vec2(1., .5)), smoothstep(.3, .7, vn(pc * vec2(.0021, .006) + 3.)) * step(1752., pc.y));
  c *= 1. + r.x * dep * .5;
  float up = (A.y - q.y) / S.y; vec3 dawn = vec3(1., .66, .3); c += dawn * B.w * (.42 * exp(-abs(up - .06) * 4.4) + .10 * exp(-abs(up) * 1.6)) * (up > 0. ? 1. : .35);
  if (D.y > .5 && B.z > .002) {   // Мак: беспрецедентная волна во всю ширину экрана встаёт из воды
    float f = B.z, z = max(S.x / 2560., S.y / 1440.) * (1.04 + .05 * B.w), yb = mix(S.y * .76, max(S.y * .83, S.y * .46 + 605. * z), f), up2 = q.y < yb ? mix(.05, 1., f) : 1.; vec2 u = vec2((q.x - S.x) / (2560. * z) + 1., .66 + (q.y - yb) / (1440. * z) / up2); float high = sat((.66 - u.y) * 3.), low = sat((u.y - .66) * 3.);
    u += (vec2(vn(u * 16. + vec2(T * .5, 0.)), vn(u * 18. + vec2(5., T * .65))) - .5) * vec2(.011, .009) * high * step(.1, u.y) + (vec2(vn(vec2(u.x * 14., u.y * 60. - T * .8)), vn(vec2(u.x * 11. + 7., u.y * 80. - T))) - .5) * vec2(.022, .012) * low;
    vec3 g = texture(tZ, clamp(u, vec2(.002), vec2(.998))).rgb; g *= 1. + .16 * B.w; g += dawn * B.w * .16 * exp(-length((q - vec2(S.x * .62, S.y * .4)) / S.x) * 3.); g *= mix(.62, 1., smoothstep(.02, .56, q.x / S.x + max(0., q.y / S.y - .42))); c = mix(c, g, smoothstep(0., .4, f)); k = D.y > .5 ? k * (1. - smoothstep(0., .4, f)) : k;
  }
  if (k > .002) {
    float Z = s * D.x; vec2 w = (q - A.xy) / Z; if (B.y > .5 && B.y < 1.5) w.x = -w.x; float n = w.x / 603.; float hill = 1.;
    if (B.y > .5 && B.y < 1.5) n += .15 * (1. - n * n); if (B.y > 1.5) { n = n * .9 - .13 * (1. - n * n); hill = 1. - .16 * exp(-pow((n + .28) / .16, 2.)); }
    float side = B.z > .5 ? 1. : smoothstep(1., .72, abs(n)); w.x = n * 603.;
    float lift = max(k * hill * (.35 + .65 * side), .02); if (w.y < 0.) w.y /= lift; float top = sat(-w.y / 480.);
    w += (vec2(vn(w * .021 + vec2(T * .55, 0.)), vn(w * .024 + vec2(5., T * .7))) - .5) * vec2(20., 16.) * (.3 + top);   // вода живёт: гребень дышит, пена бежит
    vec2 uv = vec2(w.x + 603., w.y + 1890. - 1300.); float e = smoothstep(0., 60., uv.x) * smoothstep(1206., 1130., uv.x) * step(0., uv.y) * smoothstep(1322., 1000., uv.y); if (B.z > .5) e = smoothstep(0., 240., uv.x) * smoothstep(1206., 1080., uv.x) * step(0., uv.y) * smoothstep(1322., 1000., uv.y);   // у края снимка волна уходит в спокойную воду, а не тянется полосами
    e *= mix(1., side, step(0., w.y)) * smoothstep(0., .16, k); vec4 m = texture(tY, uv / vec2(1206., 1322.));
    c += dawn * B.z * exp(-length((q - vec2(A.x, A.y - 380. * Z)) / S.x) * 3.2) * .26;
    c = c * (1. - m.a * e) + m.rgb * e * (1. + .16 * B.w);
  }
  if (F.y > 0.) {   // снятый океан: под ним спокойная вода или подъём, поверх него волна или её петля
    float W = D.w, wide = D.y; vec2 u = vec2((q.x - S.x) / W + 1., (q.y - D.z) / (W * mix(2.17442, .5625, wide))); if (wide < .5) u.x = (q.x - S.x * .5) / W + .5;
    if (wide > .5 && B.z < .001) { float x = sat((u.x - .3) / .7); u.x = mix(u.x, .3 + .7 * pow(x, B.y < .5 ? 1. : B.y < 1.5 ? .84 : 1.2), step(.3, u.x)); }   // три волны одной высоты, у каждой свой гребень
    float air = smoothstep(.75, .3, u.y); vec2 live = (vec2(vn(u * vec2(34., 26.) + vec2(T * .5, 0.)), vn(u * vec2(30., 28.) + vec2(5., T * .6))) - .5) * vec2(.005, .004) * sat(B.x) * (1. - B.z);
    u = clamp(u, vec2(.001, .002), vec2(.999, .998)); vec3 a = reel1(u), b = F.w > 0. ? reel2(clamp(u + live, vec2(.001, .002), vec2(.999))) : a; vec3 m = mix(a, b, F.w); if (B.z > .001 && B.z < .14) { float k = F.w, sink = (1. - sm(k)) * mix(.135, .09, wide), y = u.y - sink; b = reel2(clamp(vec2(u.x, y), vec2(.001, .002), vec2(.999))); m = mix(a, b, smoothstep(0., 1., k * 2.4 - 1.4 * smoothstep(.60, .52, y))); }   // золотой вал встаёт из-за горизонта: сперва вода, потом небо
    m *= 1. + .16 * B.w; m += dawn * B.w * .10 * exp(-abs(up - .3) * 5.) * (1. - sat(dot(m, vec3(.6)))); c = mix(c, m, F.y);
  }
  c *= smoothstep(0., 104., q.y) * smoothstep(S.y, S.y - 90., q.y); c += (h1(gl_FragCoord.xy + fract(T) * 61.) - .5) / 220.; o = vec4(c, 1.);
}`;
const bitmap = (src: string): Promise<TexImageSource> => fetch(src).then((r) => (r.ok ? r.blob() : Promise.reject(new Error(src)))).then((b) => createImageBitmap(b, { premultiplyAlpha: "premultiply" }));
const place = (w: number, h: number, far: number) => {
  const wide = w >= 1069; const s = wide ? h / 1250 : Math.min(w / 1206, h / 1900), base = h * (wide ? 0.74 : h < 690 ? 0.8 : 0.745) + h * (wide ? 0.13 : 0.1) * far;
  return { x: w * (wide ? 0.7 + 0.11 * far : 0.5), y: base, s: wide ? s : Math.max(s, w / 1206), wide, big: 1 + (wide ? 0.56 : 0.62) * far };
};
const BORN = 0.14;   // за эту долю подъёма беспрецедентная волна выходит из спокойной воды
/** Какие ленты идут сейчас. Спокойная вода идёт сама; волна поднимается и опускается за рукой и, пока стоит, дышит; беспрецедентная поднимается один раз, дальше идёт её петля. */
const rolls = (v: ReturnType<typeof sea>, t: number): (Roll | null)[] => {
  const phone = window.innerWidth < 735, great = phone ? 4 : 2, water: Roll = [0, t * 30, 1, true];
  if (v.far > 0.001) { const rise: Roll = [great, v.far * 149, 1], loop: Roll = [great + 1, t * 30, sm((v.far - 0.9) / 0.1), true]; rise[1] = Math.max(0, v.far - 0.06) * 158.5; return v.far < BORN ? [water, [great, rise[1], v.far / BORN]] : [rise, loop]; }
  if (v.k > 0.003) return [water, [phone ? 1 + v.form : 1, v.k * (149 - 7 * (1 - Math.cos(t * 0.8))), sm(v.k / 0.1)]];
  return [water, null];
};
const glass = (P: Plan): Shade => ({
  get key() { return window.innerWidth >= 1069 ? "tide-d" : "tide"; }, frag: OCEAN, scale: 2, dense: true, pics: () => (window.innerWidth >= 1069 ? [calmSea, waveSea, greatSea] : [calmSea, waveSea]).map(bitmap),
  reels: () => (window.innerWidth >= 1069 ? [calmD, waveD, greatD, greatLoopD] : window.innerWidth < 735 ? [calmM, wave1, wave2, wave3, greatM, greatLoopM] : []),
  set: (w, h, p, time) => { const v = sea(P, p), a = place(w, h, v.far); const land = w >= 1069, W = Math.max(w, h / (land ? 0.5625 : 2.17442)), H = W * (land ? 0.5625 : 2.17442), tilt = sm(v.far * 2.2), base = h * (h < 690 ? 0.8 : 0.745) - 0.69 * H, top = land ? (h - H) / 2 + h * (0.265 * tilt - 0.02 * v.gold) : base + (h * 0.46 - 0.222 * H - base) * tilt - h * 0.02 * v.gold; /* взгляд поднимается раньше волны: её гребень ни в один миг не заходит на слова */ a.big += (a.wide ? 0.14 : 0.34) * v.far * v.gold; return { A: [a.x + Math.sin(time * 0.17) * w * 0.006, a.y + Math.sin(time * 0.5) * 2, a.s, a.wide || a.s * 1206 < w ? 1 : 0], B: [v.k * (1 + 0.012 * Math.sin(time * 0.6)), v.form, v.far, v.gold], D: [a.big, a.wide ? 1 : 0, top, W], R: rolls(v, time) }; },
});
/* ── два океана: одна вода, два света над ней, синий и золотой; с прокруткой они сходятся, и вода становится одной.
 *  A: уровень горизонта, точек экрана в точке кадра, где два света; B: сближение, где кончается рисунок ── */
const TWIN = `
void main() {
  vec2 q = at(); float s = A.y, k = B.x; vec2 pc = vec2((q.x - S.x * .5) / s + 603., (q.y - A.x) / s + 1760.); float below = step(A.x, q.y), dep = sat((pc.y - 1760.) / 760.);
  vec2 r = vec2(vn(vec2(pc.x * .011, pc.y * .055 - T * .8)), vn(vec2(pc.x * .009 + 7., pc.y * .07 - T * 1.05))) - .5; vec2 x = pc + r * dep * vec2(46., 22.) * below; x.x = abs(mod(x.x + 1206., 2412.) - 1206.);
  vec3 w = texture(tX, x / vec2(1206., 2622.)).rgb; float glint = sat(dot(w, vec3(.5, .4, .1)) * 1.9 - .16), body = dot(w, vec3(.2, .3, .5));
  vec3 blue = vec3(.24, .46, 1.), gold = vec3(1., .68, .28); float a = A.z, b = A.w, u = min(S.x, 900.); vec3 c = vec3(.004, .007, .02) + vec3(stars(q, 24.)) * .7 * (1. - below) * sat(1.1 - q.y / A.x);
  float da = length((q - vec2(a, A.x - u * .03)) / u), db = length((q - vec2(b, A.x - u * .03)) / u); float mixd = smoothstep(-.5, .5, (q.x - (a + b) * .5) / (u * .5) + (vn(pc * .006 + 2.) - .5) * .5 * below); vec3 tone = mix(mix(blue, gold, mixd), vec3(1., .68, .28), k * .9);
  if (below < .5) { c += blue * (exp(-da * 17.) * .95 + exp(-da * 5.) * .24) * (1. - k * .8) + gold * (exp(-db * 17.) * (.95 + k * .5) + exp(-db * 5.) * .26); c += tone * exp(-(A.x - q.y) / u * 11.) * .12; }
  else {
    float y = (q.y - A.x) / u, wa = (q.x - a) / (u * (.055 + y * .5)), wb = (q.x - b) / (u * (.055 + y * .5)); c += tone * body * .34 * exp(-y * 1.3); c += tone * glint * .16 * exp(-y * 1.6);
    c += blue * glint * exp(-wa * wa) * 1.15 * (1. - k * .85) + gold * glint * exp(-wb * wb) * (1.2 + k * .3); c += tone * exp(-y * 30.) * .16;
  }
  c *= smoothstep(0., 90., q.y) * smoothstep(B.y, B.y - S.y * .2, q.y); fin(c * 1.1);
}`;
export const twin: Shade = {
  key: "twin", frag: TWIN, scale: 2, dense: true, pics: () => [bitmap(calmSea)],
  set: (w, h, p) => { const wide = w >= 735, near = sm((p - 0.1) / 0.75), gap = Math.min(w * (wide ? 0.24 : 0.29), 420) * (1 - near); return { A: [h * (wide ? 0.4 : 0.37), Math.max(w / 1206, h / 1500), w / 2 - gap, w / 2 + gap], B: [near, h * 0.84] }; },
};
/** Простой холст: те же два снимка, когда видеопроцессор сцене не по силам. */
let pics: HTMLImageElement[] | null = null;
const flat = (P: Plan): Draw => (g, w, h, p) => {
  pics ??= [calmSea, waveSea].map((x) => { const i = new Image(); i.src = x; i.onload = () => window.dispatchEvent(new Event("mds-flora")); return i; }); const v = sea(P, p), a = place(w, h, v.far); g.clearRect(0, 0, w, h); const [c, m] = pics; if (!c.complete || !m.complete) return;
  const W = 1206 * a.s; for (let i = -2; i <= 2; i++) { g.save(); g.translate(w / 2 + i * W, 0); if (i % 2) g.scale(-1, 1); if (Math.abs(i) * W < w / 2 + W / 2) g.drawImage(c, -W / 2, a.y - 1890 * a.s, W + 1, 2622 * a.s); g.restore(); }
  if (v.k > 0.02) { const z = a.s * a.big; g.save(); g.translate(a.x, a.y); if (v.form === 1) g.scale(-1, 1); g.drawImage(m, 0, 0, 1206, 590, -603 * z, -590 * z * v.k, 1206 * z, 590 * z * v.k); g.restore(); }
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

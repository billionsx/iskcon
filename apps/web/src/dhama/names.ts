/**
 * «Здесь по слиянии двух имен Харе Кришна — должно появляться имя ГАУРАНГА и все из звуковых вибраций: золотая вибрация и синяя и остается
 * одна золотая вибрация ГАУРАНГА. На Английском тоже GAURANGA» (владелец, 28.12.2026); о первом виде: «вибрация непрофессиональная и имена
 * выглядят просто как шрифт». Поэтому имя здесь не набрано шрифтом: буквы проведены одной линией, а видны зёрнами света, которые собирает
 * звук. Круги идут от каждого имени, золотые и синие; имена рассыпаются в зёрна, сходятся, и из одной золотой вибрации встаёт ГАУРАНГА.
 */
import { clamp, type Draw } from "./stage";
import type { Shade } from "./shade";

const sm = (x: number) => { const k = clamp(x, 0, 1); return k * k * (3 - 2 * k); };
type Pen = Path2D;
/** Буквы одной линией: высота 1, ширина — первое число. */
const LETTERS: Record<string, [number, (c: Pen) => void]> = {
  "Х": [0.72, (c) => { c.moveTo(0, 0); c.lineTo(0.72, 1); c.moveTo(0.72, 0); c.lineTo(0, 1); }],
  "А": [0.78, (c) => { c.moveTo(0, 1); c.lineTo(0.39, 0); c.lineTo(0.78, 1); c.moveTo(0.14, 0.66); c.lineTo(0.64, 0.66); }],
  "Р": [0.56, (c) => { c.moveTo(0, 1); c.lineTo(0, 0); c.lineTo(0.28, 0); c.arc(0.28, 0.28, 0.28, -Math.PI / 2, Math.PI / 2); c.lineTo(0, 0.56); }],
  "R": [0.6, (c) => { c.moveTo(0, 1); c.lineTo(0, 0); c.lineTo(0.28, 0); c.arc(0.28, 0.27, 0.27, -Math.PI / 2, Math.PI / 2); c.lineTo(0, 0.54); c.moveTo(0.26, 0.54); c.lineTo(0.6, 1); }],
  "Е": [0.5, (c) => { c.moveTo(0.5, 0); c.lineTo(0, 0); c.lineTo(0, 1); c.lineTo(0.5, 1); c.moveTo(0, 0.49); c.lineTo(0.43, 0.49); }],
  "К": [0.62, (c) => { c.moveTo(0, 0); c.lineTo(0, 1); c.moveTo(0.58, 0); c.lineTo(0, 0.58); c.moveTo(0.18, 0.41); c.lineTo(0.62, 1); }],
  "И": [0.7, (c) => { c.moveTo(0, 0); c.lineTo(0, 1); c.lineTo(0.7, 0); c.lineTo(0.7, 1); }],
  "Ш": [0.92, (c) => { c.moveTo(0, 0); c.lineTo(0, 1); c.lineTo(0.92, 1); c.lineTo(0.92, 0); c.moveTo(0.46, 0); c.lineTo(0.46, 1); }],
  "Н": [0.7, (c) => { c.moveTo(0, 0); c.lineTo(0, 1); c.moveTo(0.7, 0); c.lineTo(0.7, 1); c.moveTo(0, 0.49); c.lineTo(0.7, 0.49); }],
  "Г": [0.5, (c) => { c.moveTo(0, 1); c.lineTo(0, 0); c.lineTo(0.5, 0); }],
  "У": [0.72, (c) => { c.moveTo(0, 0); c.lineTo(0.38, 0.62); c.moveTo(0.72, 0); c.lineTo(0.2, 1); }],
  "I": [0, (c) => { c.moveTo(0, 0); c.lineTo(0, 1); }],
  "S": [0.54, (c) => { c.moveTo(0.52, 0.16); c.bezierCurveTo(0.42, -0.05, 0.03, -0.06, 0.03, 0.25); c.bezierCurveTo(0.03, 0.52, 0.54, 0.44, 0.54, 0.74); c.bezierCurveTo(0.54, 1.07, 0.08, 1.06, 0, 0.83); }],
  "N": [0.72, (c) => { c.moveTo(0, 1); c.lineTo(0, 0); c.lineTo(0.72, 1); c.lineTo(0.72, 0); }],
  "G": [0.92, (c) => { c.moveTo(0.82, 0.18); c.bezierCurveTo(0.7, 0.05, 0.59, 0, 0.48, 0); c.bezierCurveTo(0.2, 0, 0, 0.21, 0, 0.5); c.bezierCurveTo(0, 0.79, 0.2, 1, 0.48, 1); c.bezierCurveTo(0.75, 1, 0.92, 0.82, 0.92, 0.54); c.lineTo(0.56, 0.54); }],
  "U": [0.68, (c) => { c.moveTo(0, 0); c.lineTo(0, 0.66); c.bezierCurveTo(0, 1.11, 0.68, 1.11, 0.68, 0.66); c.lineTo(0.68, 0); }],
};
for (const [a, b] of [["X", "Х"], ["H", "Н"], ["A", "А"], ["E", "Е"], ["K", "К"]]) LETTERS[a] = LETTERS[b];
const GAP = 0.32, BOX = [9.6, 2], REACH = 0.44, DOT = 170;
const wide = (s: string) => [...s].reduce((n, x) => n + LETTERS[x][0], 0) + GAP * (s.length - 1);
const line = (s: string) => { const all = new Path2D(); let x = -wide(s) / 2; for (const a of s) { const p = new Path2D(); LETTERS[a][1](p); all.addPath(p, new DOMMatrix([1, 0, 0, 1, x, -0.5])); x += LETTERS[a][0] + GAP; } return all; };
const WORDS = { ru: ["ХАРЕ", "КРИШНА", "ГАУРАНГА"], en: ["HARE", "KRISHNA", "GAURANGA"] };
type Tongue = keyof typeof WORDS;

/** Три имени в трёх красках одного листа: в каждой точке записано, насколько она близко к линии буквы. */
const sheets = new Map<Tongue, Promise<TexImageSource>>();
const sheet = (l: Tongue) => {
  let s = sheets.get(l); if (s) return s;
  s = Promise.resolve().then(() => {
    const W = BOX[0] * DOT, H = BOX[1] * DOT, out = new ImageData(W, H);
    WORDS[l].forEach((w, ch) => {
      const c = document.createElement("canvas"); c.width = W; c.height = H; const g = c.getContext("2d", { willReadFrequently: true }); if (!g) return; g.fillStyle = "rgb(0,0,0)"; g.fillRect(0, 0, W, H); g.setTransform(DOT, 0, 0, DOT, W / 2, H / 2); g.lineCap = g.lineJoin = "round"; const p = line(w);
      for (let i = 63; i >= 0; i--) { const v = Math.round(255 * (1 - i / 64)); g.lineWidth = Math.max(0.004, 2 * REACH * (i / 64)); g.strokeStyle = `rgb(${v},${v},${v})`; g.stroke(p); }
      const d = g.getImageData(0, 0, W, H).data; for (let i = 0; i < d.length; i += 4) { out.data[i + ch] = d[i]; out.data[i + 3] = 255; }
    });
    return createImageBitmap(out, { premultiplyAlpha: "none" });
  });
  sheets.set(l, s); return s;
};

/* A: середина, строка первого имени, строка второго, строка последнего. B: собралось, сошлось, встала ГАУРАНГА, круг. D: ширина слова на экране, буква первых двух имён, буква последнего, где кончается рисунок */
const NAMES = `
uniform vec4 D;
const vec3 GOLD = vec3(1., .66, .24), BLUE = vec3(.16, .42, 1.);
float away(vec2 q, vec2 c, float u, int ch) { vec2 v = (q - c) / u / vec2(${BOX[0].toFixed(1)}, ${BOX[1].toFixed(1)}) + .5; if (v.x < 0. || v.x > 1. || v.y < 0. || v.y > 1.) return 1.; vec3 m = texture(tX, v).rgb; return (1. - (ch == 0 ? m.r : ch == 1 ? m.g : m.b)) * ${REACH.toFixed(2)}; }
float wave(vec2 q, vec2 c, float len, float speed) { float r = length(q - c); return pow(.5 + .5 * cos(TAU * (r / len - T * speed)), 10.); }
void main() {
  vec2 q = at(); float U = D.x, u1 = U * D.y, u2 = U * D.z, form = B.x, meet = B.y, born = B.z; vec2 a = vec2(A.x, mix(A.y, A.w, meet * .8)), b = vec2(A.x, mix(A.z, A.w, meet * .8)), f = vec2(A.x, A.w);
  float loose = max(1. - form, sm(meet * 1.25)), there = 1. - sm((meet - .55) / .4), sand = 1. - born, here = sm(born * 2.2);
  float g = 1.75; vec2 id = floor(q / g), h = vec2(h1(id + 3.1), h1(id + 71.7)), dot0 = (id + .5 + (h - .5) * .6) * g; float r = h1(id + 19.3), tw = .55 + .45 * sin(T * (1.5 + r * 4.) + r * 60.), spot = exp(-dot(q - dot0, q - dot0) * 1.5);
  vec2 drift = (vec2(vn(dot0 * .018 + vec2(T * .25, 0.)), vn(dot0 * .018 + vec2(9., -T * .22))) - .5), burst = h - .5;
  vec2 hum = vec2(0., sin(q.x * .045 - T * 5.2) * .9);   // имя звучит: линия едва заметно дрожит, как струна
  vec2 p1 = dot0 + hum + drift * loose * U * .42 + burst * loose * loose * U * .3, p2 = dot0 + hum + drift * sand * U * .42 + burst * sand * sand * U * .26;
  float da = away(p1, a, u1, 0), db = away(p1, b, u1, 1), df = away(p2, f, u2, 2), ga = away(q + hum, a, u1, 0), gb = away(q + hum, b, u1, 1), gf = away(q + hum, f, u2, 2);
  vec3 c = vec3(0.), cool = mix(BLUE, GOLD, sm(meet * 1.5 - .3));
  // круги звука: от каждого имени свои, и там, где они встречаются, видна их сетка
  float low = mix(sm((q.y - (A.y + A.z) * .5) / (U * .14) + .5), 0., sm(meet * 1.4)); vec2 ca = mix(a, f, born), cb = mix(b, f, born); float len = U * .047;
  float ra = length(q - ca) / U, rb = length(q - cb) / U; float wa = wave(q, ca, len, .42) + .55 * (wave(q, ca - vec2(U * .62, 0.), len * 1.25, .3) + wave(q, ca + vec2(U * .62, 0.), len * 1.25, .3)), wb = wave(q, cb, len, .38) + .55 * (wave(q, cb - vec2(U * .62, 0.), len * 1.25, .28) + wave(q, cb + vec2(U * .62, 0.), len * 1.25, .28));
  float quiet = 1. - .82 * max(exp(-min(ga, gb) * 6.) * (1. - loose), exp(-gf * 6.) * born); float ea = exp(-ra * 1.9) * quiet, eb = exp(-rb * 1.9) * quiet, rise = .35 + .65 * form;
  c += (GOLD * wa * ea * (1. - low) + cool * wb * eb * low * 1.25) * (.10 + 1.5 * spot * step(r, .5) * tw) * rise;
  c += (GOLD * ea * (1. - low) + cool * eb * low) * pow(r, 26.) * spot * 5. * tw;   // редкие яркие искры
  // имена: зёрна садятся на линию, под ними живёт ровный свет
  float la = smoothstep(.12, .0, da), lb = smoothstep(.12, .0, db), lf = smoothstep(.11, .0, df), pick = .55 + .45 * h.x;
  c += GOLD * there * (step(r, la * 1.1) * spot * 2.6 * pick * (.5 + .5 * tw) + (exp(-ga * ga * 1600.) * 1.1 + exp(-ga * 11.) * .30) * (1. - sm(loose * 1.4)));
  c += cool * there * (step(r, lb * 1.1) * spot * 2.8 * pick * (.5 + .5 * tw) + (exp(-gb * gb * 1600.) * 1.2 + exp(-gb * 11.) * .36) * (1. - sm(loose * 1.4)));
  c += mix(GOLD, vec3(1., .82, .5), .3) * here * (step(r, lf * 1.1) * spot * 2.8 * pick * (.5 + .5 * tw) + (exp(-gf * gf * 1700.) * 1.35 + exp(-gf * 9.) * .42) * sm(born * 1.6 - .5));
  // одна золотая вибрация: круг замыкается вокруг имени и дышит
  float R = U * .515, rr = length(q - f), turn = abs(atan(q.x - f.x, -(q.y - f.y))) / 3.14159, arc = smoothstep(B.w * 1.04, B.w * 1.04 - .04, turn), wob = sin(turn * 40. + T * 2.) * .7;
  c += GOLD * arc * (exp(-pow((rr - R - wob) / 1.3, 2.)) * 1.5 + exp(-abs(rr - R) / 9.) * .16 + step(r, .5 * exp(-abs(rr - R) / 5.)) * spot * 1.8 * tw) * step(.001, B.w);
  float out2 = fract(T * .16); c += GOLD * B.w * exp(-pow((rr - R - out2 * U * .5) / 2.2, 2.)) * .35 * (1. - out2) * (1. - out2);
  c *= smoothstep(0., 90., q.y) * smoothstep(D.w, D.w - S.y * .13, q.y) * smoothstep(0., 18., q.x) * smoothstep(S.x, S.x - 18., q.x); fin(c * 1.25);
}`;

const seat = (l: Tongue, w: number, h: number, foot: number) => {
  const top = 54, end = h * foot, U = Math.min(w * 0.93, (end - top) * 0.97, 760), y = top + (end - top) / 2; return { x: w / 2, y, U, k: 0.88 / wide(WORDS[l][1]), n: 0.9 / wide(WORDS[l][2]), end };
};
const beat = (p: number) => ({ form: sm((p - 0.02) / 0.2), meet: sm((p - 0.36) / 0.32), born: sm((p - 0.52) / 0.27), ring: sm((p - 0.68) / 0.22) });
/** foot — где на сцене начинаются слова: рисунок кончается над ними. */
export const names = (l: Tongue, foot: () => number): Shade => ({
  key: `names-${l}`, frag: NAMES, scale: 2, dense: true, pics: () => [sheet(l)],
  set: (w, h, p) => { const s = seat(l, w, h, foot()), t = beat(p), gap = s.U * s.k * 0.82; return { A: [s.x, s.y - gap, s.y + gap, s.y], B: [t.form, t.meet, t.born, t.ring], D: [s.U, s.k, s.n, Math.min(h, s.end + h * 0.05)] }; },
});
/** Простой холст: те же имена той же линией, когда видеопроцессор сцене не по силам или движение выключено. */
export const flatNames = (l: Tongue, foot: () => number): Draw => (g, w, h, p) => {
  const s = seat(l, w, h, foot()), t = beat(p), gap = s.U * s.k * 0.82 * (1 - t.meet); g.setTransform(g.getTransform()); g.clearRect(0, 0, w, h); g.lineCap = g.lineJoin = "round";
  const put = (word: string, y: number, u: number, color: string, a: number) => { if (a < 0.01) return; const path = line(word); g.save(); g.translate(s.x, y); g.scale(u, u); for (const [width, k] of [[0.3, 0.07], [0.16, 0.16], [0.05, 0.9]]) { g.globalAlpha = a * k; g.lineWidth = width; g.strokeStyle = color; g.stroke(path); } g.restore(); };
  g.globalAlpha = 1; for (let i = 1; i < 14; i++) { g.globalAlpha = 0.2 * (1 - i / 14); g.strokeStyle = "rgb(230,170,70)"; g.lineWidth = 1; g.beginPath(); g.arc(s.x, s.y, s.U * 0.05 * i, 0, Math.PI * 2); g.stroke(); }
  put(WORDS[l][0], s.y - gap, s.U * s.k, "rgb(255,205,110)", t.form * (1 - t.meet)); put(WORDS[l][1], s.y + gap, s.U * s.k, "rgb(96,150,255)", t.form * (1 - t.meet)); put(WORDS[l][2], s.y, s.U * s.n, "rgb(255,214,130)", t.born);
  if (t.ring > 0) { g.globalAlpha = 0.9; g.strokeStyle = "rgb(236,180,72)"; g.lineWidth = 1.6; g.beginPath(); g.arc(s.x, s.y, s.U * 0.515, -Math.PI / 2 - Math.PI * t.ring, -Math.PI / 2 + Math.PI * t.ring); g.stroke(); } g.globalAlpha = 1;
};

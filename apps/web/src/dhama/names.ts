/**
 * «Здесь по слиянии двух имен Харе Кришна — должно появляться имя ГАУРАНГА и все из звуковых вибраций: золотая вибрация и синяя и остается
 * одна золотая вибрация ГАУРАНГА. На Английском тоже GAURANGA» (владелец, 28.12.2026); о первом виде: «вибрация непрофессиональная и имена
 * выглядят просто как шрифт». Поэтому имя здесь не набрано шрифтом: звучат две струны из тонких нитей, золотая и синяя; в середине струна
 * раскрывается на высоту букв, и нити загораются там, где проходит имя. Струны сходятся, и одна золотая поёт имя ГАУРАНГА.
 */
import { clamp, type Draw } from "./stage";
import { REELS } from "./tape";
import type { Shade } from "./shade";
import { bitmap } from "./plates";
import reelRu from "./reels/gauranga-ru-m.mp4";
import lastRu from "./worlds/gauranga-ru-m.webp";
import reelRuD from "./reels/gauranga-ru-d.mp4";
import lastRuD from "./worlds/gauranga-ru-d.webp";
import reelEn from "./reels/gauranga-en-m.mp4";
import lastEn from "./worlds/gauranga-en-m.webp";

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
/** Просветы между буквами на глаз ровные: у открытых пар они меньше. */
const KERN: Record<string, number> = { "ХА": -0.08, "АР": 0.02, "ГА": -0.17, "АУ": -0.15, "УР": -0.02, "РА": -0.09, "НГ": 0.05, "ИШ": 0.04, "ШН": 0.04, "HA": -0.03, "AR": -0.03, "KR": -0.04, "AU": -0.06, "RA": -0.05, "GA": -0.06, "HN": 0.03, "NA": -0.03, "NG": -0.02 };
const step = (s: string[], i: number) => LETTERS[s[i]][0] + (i < s.length - 1 ? GAP + (KERN[s[i] + s[i + 1]] ?? 0) : 0);
export const wide = (s: string) => [...s].reduce((n, _, i, all) => n + step(all, i), 0);
const line = (s: string) => { const all = new Path2D(), chars = [...s]; let x = -wide(s) / 2; chars.forEach((a, i) => { const p = new Path2D(); LETTERS[a][1](p); all.addPath(p, new DOMMatrix([1, 0, 0, 1, x, -0.5])); x += step(chars, i); }); return all; };
export const WORDS = { ru: ["ХАРЕ", "КРИШНА", "ГАУРАНГА"], en: ["HARE", "KRISHNA", "GAURANGA"] };
type Tongue = keyof typeof WORDS;

/** Три имени в трёх красках одного листа: в каждой точке записано, насколько она близко к линии буквы. */
const sheets = new Map<Tongue, Promise<ImageData>>();
export const sheet = (l: Tongue): Promise<TexImageSource> => {   // лист рисуется один раз, а картинка каждый раз своя: сцена закрывает её, как только положит в видеопамять
  let s = sheets.get(l); if (!s) { s = Promise.resolve().then(() => {
    const W = BOX[0] * DOT, H = BOX[1] * DOT, out = new ImageData(W, H);
    WORDS[l].forEach((w, ch) => {
      const c = document.createElement("canvas"); c.width = W; c.height = H; const g = c.getContext("2d", { willReadFrequently: true }); if (!g) return; g.fillStyle = "rgb(0,0,0)"; g.fillRect(0, 0, W, H); g.setTransform(DOT, 0, 0, DOT, W / 2, H / 2); g.lineCap = g.lineJoin = "round"; const p = line(w);
      for (let i = 63; i >= 0; i--) { const v = Math.round(255 * (1 - i / 64)); g.lineWidth = Math.max(0.004, 2 * REACH * (i / 64)); g.strokeStyle = `rgb(${v},${v},${v})`; g.stroke(p); }
      const d = g.getImageData(0, 0, W, H).data; for (let i = 0; i < d.length; i += 4) { out.data[i + ch] = d[i]; out.data[i + 3] = 255; }
    });
    return out;
  }); sheets.set(l, s); }
  return s.then((x) => createImageBitmap(x, { premultiplyAlpha: "none" }));
};

/* A: середина, строка первого имени, строка второго, строка последнего. B: собралось, сошлось, встала ГАУРАНГА. D: ширина слова на экране, буква первых двух имён, буква последнего, где кончается рисунок */
/** Пучок струн и имя в нём: общий для двух сцен. Перед ним шейдер объявляет SHEET, лист с буквами. */
export const CORD = `const int N = 28;
float away(vec2 q, vec2 c, float u, int ch) { vec2 v = (q - c) / u / vec2(${BOX[0].toFixed(1)}, ${BOX[1].toFixed(1)}) + .5; if (v.x < 0. || v.x > 1. || v.y < 0. || v.y > 1.) return ${REACH.toFixed(2)}; vec3 m = texture(SHEET, v).rgb; return (1. - (ch == 0 ? m.r : ch == 1 ? m.g : m.b)) * ${REACH.toFixed(2)}; }
// струна из тонких нитей. Звуча, она раскрывается в середине на всю высоту букв, и нити загораются там, где проходит имя: x — сами нити, y — имя в них, z — мягкий свет
vec3 cord(vec2 q, vec2 c, float U, float u, int ch, float open, float halfw, float amp, float seed, float more) {
  float x = (q.x - c.x) / U, side = max(abs(q.x - c.x) - halfw, 0.) / U, fan = open * exp(-side * side * 90.), tall = u * 1.42 * fan + more * exp(-side * side * 6.), env = mix(exp(-x * x * 5.), .045 + .955 * (1. - exp(-side * side * 200.)), open) * exp(-side * 1.6);
  float a = amp * env, lean = 1. - .85 * open; if (abs(q.y - c.y) > a * 1.5 + tall * .5 + 60.) return vec3(0.);
  float a1 = x * 11. - T * 1.5 + seed, a2 = x * 23. + T * 1.1 + seed * 2., mid = a * (1. - .42 * lean) * (sin(a1 + 1.0) + .38 * sin(a2 + 1.6)), d = away(vec2(q.x, c.y + (q.y - c.y - mid) / max(fan, .04)), c, u, ch) * u, ink = smoothstep(u * .088, u * .050, d) * smoothstep(.45, .95, open);
  float g1 = 1. / float(N - 1), sl = a * (1. - .42 * lean) * (cos(a1 + 1.) * 11. + 8.7 * cos(a2 + 1.6)) / U, thin = (1. + sl * sl) * mix(.27, .52, ink) * max(1., U / 420.), wide1 = 1. / (thin * 5.), sum = 0., name = 0.; vec2 t1 = vec2(sin(2. * g1), cos(2. * g1)), t2 = vec2(sin(3.2 * g1), cos(3.2 * g1)), r1 = vec2(sin(a1), cos(a1)), r2 = vec2(sin(a2), cos(a2));
  float k = a, dk = -a * .85 * lean * g1, y = c.y - .5 * tall - q.y, dy = tall * g1, t = 0.;
  for (int i = 0; i < N; i++) {   // нить за нитью: синусы не считаются заново, а поворачиваются на один шаг
    float d1 = y + k * (r1.x + .38 * r2.x), hit = max(0., 1. - d1 * d1 * wide1); hit *= hit; hit *= hit; float e = t * 2. - 1.;
    sum += hit * mix(1. - .72 * t, .5 * (1. - e * e * abs(e)), open); name += hit; k += dk; y += dy; t += g1;
    r1 = vec2(r1.x * t1.y + r1.y * t1.x, r1.y * t1.y - r1.x * t1.x); r2 = vec2(r2.x * t2.y + r2.y * t2.x, r2.y * t2.y - r2.x * t2.x);
  }
  float span = tall * .5 + a * .25 * lean, off = abs(q.y - c.y - mid * .8) / (span + 16.), glow = .10 * mix(1., .12, open) * exp(-off * off * 1.1) / (1. + span / 14.);
  return vec3(sum * mix(1., .42, open * exp(-side * 30.)) * (1. - ink), ink * (.16 + name * 1.05), glow + max(exp(-d / u * 7.) - .046, 0.) * .20 * smoothstep(.45, 1., open));
}
`;
const NAMES = `
#define SHEET tX
uniform vec4 D;
const vec3 GOLD = vec3(1., .60, .20), BLUE = vec3(.12, .38, 1.), PALE = vec3(1., .93, .82);
${CORD}void main() {
  vec2 q = at(); float U = D.x, form = B.x, meet = B.y, born = B.z, u1 = U * D.y, u2 = U * D.z; vec2 a = vec2(A.x, mix(A.y, A.w, meet)), b = vec2(A.x, mix(A.z, A.w, meet)), f = vec2(A.x, A.w);
  float open = form * (1. - sm(meet * 1.7)), rise = sm(born * 1.15 - .15), turn = sm(meet * 1.7 - .6), one = sm(born * 1.6), big = U * (.12 + .06 * sin(3.14159 * sm(meet))); vec3 cool = turn < .5 ? mix(BLUE, vec3(.80, .86, 1.), turn * 2.) : mix(vec3(.80, .86, 1.), GOLD, turn * 2. - 1.);
  vec3 c = vec3(0.), ca = vec3(0.), cb = ca, cf = ca; if (one < 1.) { ca = cord(q, a, U, u1, 0, open, U * D.y * 1.86, big, 0., 0.) * (1. - one); cb = cord(q, b, U, u1, 1, open, U * .415, big, 1.7, 0.) * (1. - one); } if (one > 0.) cf = cord(q, f, U, u2, 2, rise, U * .425, big * 1.1, .6, 0.) * one;
  c += mix(GOLD, PALE, .15) * (ca.x + cf.x) * .62 + mix(GOLD, PALE, .27) * (ca.y + cf.y) * 1.25 + GOLD * (ca.z + cf.z); c += mix(cool, PALE, .10) * cb.x * .72 + mix(cool, vec3(.82, .92, 1.), .34) * cb.y * 1.35 + cool * cb.z * 1.4;
  c *= smoothstep(0., 24., q.x) * smoothstep(S.x, S.x - 24., q.x) * smoothstep(D.w, D.w - 40., q.y); fin(c * 1.25);
}`;

const seat = (l: Tongue, w: number, h: number, foot: number) => {
  const top = 54, end = h * foot, U = Math.min(w * 0.93, (end - top) * 2.05, 980), y = top + (end - top) / 2; return { x: w / 2, y, U, k: 0.8 / wide(WORDS[l][1]), n: 0.82 / wide(WORDS[l][2]), end };
};
const beat = (p: number) => ({ form: sm((p - 0.02) / 0.2), meet: sm((p - 0.36) / 0.32), born: sm((p - 0.52) / 0.27) });
/** foot — где на сцене начинаются слова: рисунок кончается над ними. */
export const names = (l: Tongue, foot: () => number): Shade => ({
  key: `names-${l}`, frag: NAMES, scale: 2, dense: true, pics: () => [sheet(l)],
  set: (w, h, p) => { const s = seat(l, w, h, foot()), t = beat(p), gap = s.U * s.k * 0.82; return { A: [s.x, s.y - gap, s.y + gap, s.y], B: [t.form, t.meet, t.born, 0], D: [s.U, s.k, s.n, Math.min(h, s.end + h * 0.05)] }; },
});
/* ── имя из золотой и синей пыли: снято заранее в объёме (tape.ts). Звук расходится кругами, пыль собирается в ХАРЕ и КРИШНА, два имени сходятся, и одна золотая вибрация
 *  встаёт именем ГАУРАНГА. Кадр во всю ширину экрана, ни одна буква не у края; над словами стиха пыль гаснет. A: слева, сверху, ширина, высота; B: где кончается рисунок, его мягкий край, сердце имени ── */
const DUST = REELS + `uniform vec4 D;
void main() {
  vec2 q = at(), u = (q - A.xy) / A.zw; vec3 c = mix(texture(tX, u).rgb, reel1(u), F.y); float l = dot(c, vec3(.3, .59, .11));
  c *= 1. + .35 * (vn(q * .9 + vec2(T * 1.3, -T)) - .5) * smoothstep(.5, .1, l) + .10 * sin(T * 1.6 - length(q - A.xy - A.zw * B.zw) * .045) * smoothstep(.7, .2, l);   // имя стоит, а звук вокруг него живёт
  c *= smoothstep(B.x, B.x - B.y, q.y) * step(0., u.x) * step(u.x, 1.) * step(0., u.y) * step(u.y, 1.);
  if (B.z > .6) c *= smoothstep(0., .06, u.y) * smoothstep(1., .9, u.y) * smoothstep(30., 74., q.y) * smoothstep(.37, .52, u.x);   // под стихом пыли нет
  else { float r = length((u - .5) * vec2(1., 1.0556)); c *= mix(mix(1. - smoothstep(.40, .5, r), 1., smoothstep(.3, .55, l)), 1. - smoothstep(.485, .5, r), D.x); }   // телефон: звук стоит кругом, и круг виден целиком
  c += (h1(gl_FragCoord.xy + fract(T) * 61.) - .5) / 240.; o = vec4(max(c, 0.) * step(.006, l), 1.);
}`;
const lying = () => window.innerWidth >= 735 && window.innerWidth > window.innerHeight;
/** На телефоне и iPad стоя имя над стихом, на лежачем экране стих слева, имя справа. Английской ленты для лежачего экрана ещё нет: там прежняя сцена (names). */
export const dusty = (l: Tongue) => l === "ru" || !lying();
export const dust = (l: Tongue, foot: () => number): Shade => ({
  get key() { return `dust-${l}-${lying() ? "d" : "m"}`; }, frag: DUST, scale: 2, dense: true, pics: () => [bitmap(l === "en" ? lastEn : lying() ? lastRuD : lastRu)], reels: () => [l === "en" ? reelEn : lying() ? reelRuD : reelRu],
  set: (w, h, p) => {
    const x = clamp((p - 0.01) / 0.8, 0, 1); if (lying()) { const W = Math.min(w, h * 1.81), H = W / 1.81; return { A: [w - W, (h - H) / 2, W, H], B: [h + 60, 60, 0.735, 0.49], R: [[0, x < 0.86 ? 5 + 54 * (x / 0.86) : 59 + (x - 0.86) / 0.14, 1]] }; }
    /* круг в ленте занимает 0,957 её ширины: он и имя целиком стоят между шапкой и стихом, с полями по бокам */
    const end = h * foot(), room = end - 14 - 54, W = Math.min(w - 40, room) / 0.957, H = W * (1140 / 1080), k = clamp((x - 0.84) / 0.16, 0, 1); return { A: [(w - W) / 2, 54 + (room - H) / 2, W, H], B: [end, 8, 0.5, 0.5], D: [k, 0, 0, 0], R: [[0, l === "en" ? (x < 0.84 ? 5 + 54 * (x / 0.84) : 59 + k) : x < 0.84 ? 7 + 90 * (x / 0.84) : 97 + k, 1]] };
  },
});
/** Простой холст: те же имена той же линией, когда видеопроцессор сцене не по силам или движение выключено. */
export const flatNames = (l: Tongue, foot: () => number): Draw => (g, w, h, p) => {
  const s = seat(l, w, h, foot()), t = beat(p), gap = s.U * s.k * 0.82 * (1 - t.meet); g.setTransform(g.getTransform()); g.clearRect(0, 0, w, h); g.lineCap = g.lineJoin = "round";
  const put = (word: string, y: number, u: number, color: string, a: number) => { if (a < 0.01) return; const path = line(word); g.save(); g.translate(s.x, y); g.scale(u, u); for (const [width, k] of [[0.3, 0.07], [0.16, 0.16], [0.05, 0.9]]) { g.globalAlpha = a * k; g.lineWidth = width; g.strokeStyle = color; g.stroke(path); } g.restore(); };
  const cord = (y: number, u: number, open: number, half: number, amp: number, seed: number, color: string, a: number) => {
    if (a < 0.01) return; g.strokeStyle = color; g.lineWidth = 0.7;
    for (let i = 0; i < 24; i++) { const k = i / 23, lean = 1 - 0.85 * open; g.globalAlpha = a * (open * 0.4 * (1 - Math.pow(Math.abs(k * 2 - 1), 3)) + (1 - open) * 0.6 * (1 - 0.7 * k)); g.beginPath(); for (let q = 0; q <= 160; q++) { const X = (q / 160) * w, x = (X - s.x) / s.U, side = Math.max(Math.abs(X - s.x) - half, 0) / s.U, fan = open * Math.exp(-side * side * 90), env = ((1 - open) * Math.exp(-x * x * 5) + open * (0.045 + 0.955 * (1 - Math.exp(-side * side * 200)))) * Math.exp(-side * 1.6); const Y = y + amp * env * (1 - 0.85 * k * lean) * (Math.sin(x * 11 + seed + 2 * k) + 0.38 * Math.sin(x * 23 + seed * 2 + 3.2 * k)) + (k - 0.5) * u * 1.42 * fan; if (q) g.lineTo(X, Y); else g.moveTo(X, Y); } g.stroke(); }
  };
  const open = t.form * (1 - sm(t.meet * 1.7)), one = sm(t.born * 1.6), wave = s.U * (0.12 + 0.06 * Math.sin(Math.PI * sm(t.meet)));
  cord(s.y - gap, s.U * s.k, open, s.U * s.k * 1.86, wave, 0, "rgb(236,184,84)", 1 - one); cord(s.y + gap, s.U * s.k, open, s.U * 0.415, wave, 1.7, "rgb(96,150,255)", 1 - one); cord(s.y, s.U * s.n, sm(t.born * 1.15 - 0.15), s.U * 0.425, wave * 1.1, 0.6, "rgb(236,184,84)", one);
  put(WORDS[l][0], s.y - gap, s.U * s.k, "rgb(255,205,110)", open); put(WORDS[l][1], s.y + gap, s.U * s.k, "rgb(150,190,255)", open); put(WORDS[l][2], s.y, s.U * s.n, "rgb(255,214,130)", t.born);
  g.globalAlpha = 1;
};

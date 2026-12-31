/**
 * Сцены из одного снимка: картина с настоящим светом и объёмом (сняты заранее, tools/dhama/film), а движение считает видеопроцессор:
 * медленный наезд, вода идёт рябью, туман плывёт, свет приходит вместе с прокруткой. Текст никогда не лежит на образе: на телефоне он
 * под ним, на Маке слева, где у картины тёмное поле.
 */
import type { Draw } from "./stage";
import { REELS, taped } from "./tape";
import type { Params, Roll, Shade } from "./shade";
import groveM from "./worlds/grove-m.webp";
import groveD from "./worlds/grove-d.webp";
import pillarsM from "./worlds/pillars-m.webp";
import pillarsD from "./worlds/pillars-d.webp";
import dropM from "./worlds/drop-m.webp";
import dropD from "./worlds/drop-d.webp";
import nectarM from "./worlds/nectar-m.webp";
import nectarD from "./worlds/nectar-d.webp";
import dawnM from "./worlds/dawn-m.webp";
import dawnD from "./worlds/dawn-d.webp";
import treeM from "./worlds/tree-m.webp";
import treeD from "./worlds/tree-d.webp";
import fruitM from "./worlds/fruit-m.webp";
import fruitD from "./worlds/fruit-d.webp";
import isleM from "./worlds/isle-m.webp";
import isleD from "./worlds/isle-d.webp";
import vrajaM from "./worlds/vraja-m.webp";
import vrajaD from "./worlds/vraja-d.webp";
import vrajaBud from "./worlds/vraja-bud.webp";
import navaM from "./worlds/nava-m.webp";
import navaD from "./worlds/nava-d.webp";
import candlesM from "./worlds/candles-m.webp";
import candlesD from "./worlds/candles-d.webp";
import gauM from "./worlds/gauranga-m.webp";
import gauD from "./worlds/gauranga-d.webp";
import stringsM from "./worlds/strings-m.webp";
import stringsD from "./worlds/strings-d.webp";
import holyM from "./worlds/holy-m.webp";
import holyD from "./worlds/holy-d.webp";
import voiceM from "./worlds/voice-m.webp";
import voiceD from "./worlds/voice-d.webp";
import holyReelM from "./reels/holy-m.mp4";
import holyReelD from "./reels/holy-d.mp4";
import gauReelM from "./reels/gauranga-m.mp4";
import gauReelD from "./reels/gauranga-d.mp4";
import vrajaReel from "./reels/vraja-d.mp4";
import treeReelM from "./reels/tree-m.mp4";
import treeReelD from "./reels/tree-d.mp4";
import creeperSheet from "./worlds/creeper.webp";
import kadambaSheet from "./worlds/kadamba.webp";
import creeperReel from "./reels/creeper.mp4";

const cl = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x);
const sm = (x: number) => { const k = cl(x); return k * k * (3 - 2 * k); };
/** Слова сбоку от картины только на лежачем экране: на iPad стоя картина сверху, слова под ней, как на телефоне. */
const wide = () => typeof window !== "undefined" && window.innerWidth >= 735 && window.innerWidth > window.innerHeight;
export const bitmap = (src: string): Promise<TexImageSource> => fetch(src).then((r) => (r.ok ? r.blob() : Promise.reject(new Error(src)))).then((b) => createImageBitmap(b, { premultiplyAlpha: "premultiply" }));

/* A: левый верхний угол картины, её ширина и высота в точках экрана; B: ход света и свои числа сцены; D: где тёмное поле под слова, где кончается рисунок, широкий экран */
const TOP = `
uniform vec4 D;
vec2 place(vec2 q) { return (q - A.xy) / A.zw; }
vec3 plate(vec2 u) { return texture(tX, u).rgb; }
float rim(vec2 u) { return smoothstep(0., .1, u.x) * smoothstep(0., .02, u.y) * smoothstep(1., .985, u.y); }
void done(vec3 c, vec2 q) { c *= smoothstep(0., max(B.w, 1.), q.y) * smoothstep(D.y, D.y - S.y * .17, q.y); if (D.z > .5) c *= mix(D.w, 1., smoothstep(max(.06, D.x - .36), D.x, q.x / S.x)); c += (h1(gl_FragCoord.xy + fract(T) * 61.) - .5) / 220.; o = vec4(max(c, 0.), 1.); }
`;
const GROVE = TOP + `
void main() {
  vec2 q = at(), u = place(q); float dawn = B.x, wet = smoothstep(.635, .72, u.y); vec2 r = vec2(vn(vec2(u.x * 14., u.y * 90. - T * .7)), vn(vec2(u.x * 11. + 5., u.y * 70. - T * .55))) - .5; u += r * wet * vec2(.012, .004) * (.4 + 2. * sat(u.y - .64));
  u.x += (vn(vec2(u.y * 7., T * .35)) - .5) * .0016 * step(u.y, .55);   // листва дышит
  vec3 c = plate(u); float l = dot(c, vec3(.3, .59, .11)); vec3 night = vec3(l) * vec3(.26, .36, .62) * .62; c = mix(night, c * vec3(1.06, 1., .95), dawn);
  float mist = fbm(vec2(u.x * 3.2 - T * .018, u.y * 9.) + 3.) * exp(-pow((u.y - .6) / .085, 2.)); c = mix(c, mix(vec3(.20, .25, .38), vec3(.93, .78, .66), dawn), mist * .5);
  float ray = exp(-length((u - vec2(1.02, .34)) * vec2(1., 1.3)) * 2.3); c += vec3(1., .72, .42) * ray * dawn * .32; done(c * rim(u), q);
}`;
const PILLARS = TOP + `
void main() {
  vec2 q = at(), u = place(q); vec2 g = D.z > .5 ? u : vec2(.336 + u.x * .664, u.y); float wet = smoothstep(.79, .86, g.y); u += (vec2(vn(vec2(g.x * 20., g.y * 120. - T * .5)), 0.) - .5) * wet * vec2(.005, 0.); vec3 c = plate(u);
  float fall = B.x * (1. - B.y), pool = exp(-pow((g.x - .803) / .115, 4.)) * smoothstep(1.02, .7, g.y); float dark = smoothstep(g.x - .12, g.x + .12, fall * 1.35 - .1) * fall * (1. - pool);   // сумерки идут слева направо, свет остаётся у одной опоры
  float l = dot(c, vec3(.3, .59, .11)); c = mix(c, vec3(l) * vec3(.34, .37, .5) * .36, dark); c += c * vec3(.34, .2, .06) * B.y * smoothstep(.36, .5, g.x); done(c * smoothstep(0., .02, u.y), q);
}`;
/* капля нектара и три мира: tX — вечер над океаном и три мира, tY — они же, залитые нектаром. От капли расходятся круги, и золото поднимается от воды по мирам снизу вверх. B.x — сколько поднялось */
const DROP = TOP + `
void main() {
  vec2 q = at(), u = place(q), c0 = D.z > .5 ? vec2(.714, .92) : vec2(.497, .944); float k = D.z > .5 ? 1.73 : 1., sea = D.z > .5 ? .606 : .632;
  vec2 e = (u - c0) * vec2(k, k * 3.7 * A.w / A.z); float r = length(e), wet = smoothstep(sea + .012, sea + .07, u.y), free = smoothstep(.035, .085, abs(e.x) + sat(u.y - c0.y) * 2.), out1 = sat(B.x * 2.4);
  float w = sin(r * 46. - T * 2.6) * exp(-r * 1.9) * out1 * free; vec2 v = u + normalize(e + 1e-4) * w * .0034 * wet; v += (vec2(vn(vec2(u.x * 26., u.y * 130. - T * .9)), vn(vec2(u.x * 22. + 4., u.y * 110. - T * .8))) - .5) * wet * free * vec2(.005, .0026);
  vec3 a = plate(v), b = texture(tY, v).rgb; float up = (sea - u.y) / sea, edge = u.y > sea ? -r * .1 : up * .9 + (fbm(vec2(u.x * 5. + T * .03, u.y * 7. - T * .05)) - .5) * .16, x = B.x * 1.32 - .16, on = smoothstep(edge - .09, edge + .09, x);
  vec3 c = mix(a, b, on); c *= 1. + w * wet * .24; float l = dot(b, vec3(.3, .59, .11)); c += b * vec3(1., .74, .34) * exp(-pow((edge - x) / .075, 2.)) * .55 * sat(l * 1.6) * step(.004, B.x) * step(u.y, sea) * (1. - step(.996, B.x)); c += b * vec3(1., .72, .32) * on * (.05 + .05 * sin(T * .8 + u.x * 6.)) * sat(l * 1.4); done(c * mix(.55, 1., B.y) * (D.z > .5 ? smoothstep(0., .1, u.y) * smoothstep(1., .9, u.y) : 1.), q);
}`;
/* древо любви к Богу: живое дерево, листву трогает ветер, плоды спеют от ствола к краям кроны. tX — без плодов, tY — с плодами; B.x — спелость, B.y — свет */
const TREE = TOP + `
void main() {
  vec2 q = at(), u = place(q); float crown = smoothstep(.80, .55, u.y); vec2 wind = vec2(sin(T * .62 + u.x * 9. + u.y * 5.) + .6 * sin(T * 1.37 + u.x * 23. - u.y * 11.), .5 * sin(T * .9 + u.x * 17.)) * vec2(.0011, .0006) * crown; wind += (vec2(vn(u * 34. + vec2(T * .5, 0.)), vn(u * 31. + vec2(4., T * .45))) - .5) * .0022 * crown;
  vec3 a = plate(u + wind), b = texture(tY, u + wind).rgb; vec2 g = (u - vec2(.5, .42)) * vec2(A.z / A.w, 1.); float edge = length(g) + (fbm(u * 6.) - .5) * .22, on = smoothstep(edge - .09, edge + .09, B.x * 1.1 - .1);
  vec3 c = mix(a, b, on); float l = dot(c, vec3(.3, .59, .11)); c = mix(vec3(l) * vec3(.42, .5, .72) * .55, c, B.y); c += vec3(1., .62, .2) * exp(-dot(g, g) * 5.) * .05 * B.y * (.7 + .3 * sin(T * .5)); done(c, q);
}`;
/* древо на острове: крону трогает ветер, вода под ней дышит, по листве от сердца к краям расходится свет. B.x — сколько света пришло, B.y — вход; кадр телефона вырезан из того же снимка */
const ISLE = TOP + REELS + `
void main() {
  vec2 q = at(), u = place(q), g = D.z > .5 ? vec2((u.x * 2880. - 5.) / 3050., (u.y * 1800. - 115.) / 1685.) : vec2(.452 + u.x * .474, .09 + u.y * .91); float wet = smoothstep(.735, .80, g.y), crown = smoothstep(.62, .5, g.y) * smoothstep(.20, .26, g.y) * smoothstep(.27, .2, abs(g.x - .686));
  vec2 k = D.z > .5 ? vec2(1.) : vec2(2.1, 1.1), wind = vec2(sin(T * .62 + g.x * 19. + g.y * 5.) + .6 * sin(T * 1.37 + g.x * 43. - g.y * 11.), .5 * sin(T * .9 + g.x * 31.)) * vec2(.0008, .0008) * crown; wind += (vec2(vn(g * vec2(70., 40.) + vec2(T * .5, 0.)), vn(g * vec2(64., 38.) + vec2(4., T * .45))) - .5) * vec2(.0014, .002) * crown;
  wind += (vec2(vn(vec2(g.x * 42., g.y * 220. - T * .8)), vn(vec2(g.x * 34. + 4., g.y * 180. - T * .6))) - .5) * wet * vec2(.004, .003);
  vec3 c = plate(u + wind * k); if (F.y > 0.) c = mix(c, reel1(D.z > .5 ? g : vec2((u.x + .031) / 1.0172, (u.y * 1.0608 + .075) / 1.263)), F.y);   // снятая петля: ветер в листве, спелые плоды, лепестки падают на воду
  float l = dot(c, vec3(.3, .59, .11)); vec2 e = (g - vec2(.686, .46)) * vec2(1.81, 1.); float far = length(e) + (fbm(g * vec2(11., 7.)) - .5) * .16, on = smoothstep(far - .16, far + .16, B.x * .95 - .06);
  vec3 dusk = mix(vec3(l), c, .45) * vec3(.42, .46, .62); c = mix(dusk, c * 1.04, on); c += c * vec3(1., .7, .3) * exp(-pow((far - B.x * .95 + .06) / .08, 2.)) * .5 * sat(l * 2.2) * smoothstep(.75, .3, far) * step(.002, B.x); c *= mix(.3, 1., B.y); done(c, q);
}`;
/* рассвет над Гангой: четыре часа утра лежат на одном листе два на два, B.x — который час (0..3) */
const DAWN = TOP + `
vec3 hour(float n, vec2 u) { vec2 c = vec2(mod(n, 2.), floor(n / 2.)); return texture(tX, (c + clamp(u, .0015, .9985)) * .5).rgb; }
void main() {
  vec2 q = at(), u = place(q); float t = B.x, a = floor(min(t, 2.999)), f = t - a, wet = smoothstep(.505, .56, u.y);
  vec2 r = vec2(vn(vec2(u.x * 16., u.y * 110. - T * .6)), vn(vec2(u.x * 13. + 5., u.y * 86. - T * .5))) - .5; vec2 v = u + r * wet * vec2(.009, .004) * (.3 + 1.7 * sat(u.y - .52));
  vec3 c0 = hour(a, v), c1 = hour(a + 1., v); float day = dot(c1, vec3(.3, .59, .11)), k = smoothstep(0., 1., f * 1.7 - (1. - sat(day * 1.6)) * .7);   // свет приходит сначала туда, где он ярче
  vec3 c = mix(c0, c1, k); float glint = pow(vn(vec2(u.x * 60., u.y * 240. - T * 1.1)), 5.); c += c * glint * wet * 1.4; done(c * smoothstep(1., .985, u.y) * (D.z > .5 ? smoothstep(0., .2, u.x) : 1.), q);   // у картины нет левого края: она выходит из темноты
}`;

/* два лотоса: Врадж в ночной воде (tX) раскрывается от сердцевины в Навадвипу на рассвете (tY). B.x — переход, B.y — свет */
const LOTUSES = TOP + REELS + `
void main() {
  vec2 q = at(), u = place(q), heart = D.z > .5 ? vec2(.737, .47) : vec2(.5, .46); vec2 g = (u - heart) * vec2(A.z / A.w, 1.4);
  vec3 a0 = plate(u); float la = dot(a0, vec3(.3, .59, .11)), wet = 1. - smoothstep(.05, .22, la); vec2 r = vec2(vn(vec2(u.x * 40., u.y * 210. - T * .8)), vn(vec2(u.x * 33. + 5., u.y * 170. - T * .6))) - .5; vec3 a = plate(u + r * wet * vec2(.006, .002));
  if (D.z > .5 && B.x < 1.) { vec2 f = (u * vec2(2880., 1800.) - vec2(1045., 393.5)) / vec2(1835., 1013.4); float m = smoothstep(0., .07, f.x) * smoothstep(0., .1, f.y) * smoothstep(1., .92, f.y); vec3 s = a * mix(.16, 1., B.z), n = mix(s, texture(tZ, f).rgb, (1. - smoothstep(.0, 1., B.z)) * step(0., f.x)); a = mix(s, mix(n, reel1(f), F.y), m); la = dot(a, vec3(.3, .59, .11)); }   // бутон раскрывается за рукой, последний кадр ленты и есть картина
  a *= mix(1., .72 + .75 * vn(u * 260. + vec2(T * .9, -T * .7)), smoothstep(.5, .95, la)); a += a * vec3(.5, .34, .14) * exp(-dot(g, g) * 5.) * (.5 + .5 * sin(T * .8)) * .16;   // огни мерцают, сердце дышит светом
  vec3 b = texture(tY, u).rgb; float lb = dot(b, vec3(.3, .59, .11)); float mist = fbm(vec2(u.x * 3.4 - T * .02, u.y * 7. + T * .008)); b += b * vec3(1., .82, .6) * smoothstep(.42, .8, mist) * .55; b *= .82 + .3 * vn(vec2(u.x * 2.2 - T * .05, u.y * 2.6));
  // два лотоса никогда не просвечивают друг сквозь друга: сначала свет Враджа уходит, потом из сердца раскрывается Навадвипа («Кривая анимация», владелец, 31.12.2026)
  float x = max(0., B.x - .42) / .58, on = 1. - smoothstep(x * 1.95 - .5, x * 1.95, length(g));
  vec3 c = a * (1. - smoothstep(0., .42, B.x)) + b * on; c *= mix(.25, 1., B.y); done(c, q);
}`;

/* свечи Шрилы Кришнадаса Кавираджа Госвами: свет каждой группы снят отдельно и лежит на листе 3×2 (первая, первая экспансия, полные части; части частей, воплощения, лотосы), здесь он складывается, как складывается настоящий свет.
   B.x — какая идёт мысль (0..11), B.y — вход. Жар первого огня — Шримати Радхарани, искры — живые существа, искры, что не покидают огня, — вечные спутники */
const CANDLES = TOP + `
vec3 cell(float n, vec2 u) { vec3 c = texture(tX, (vec2(mod(n, 3.), floor(n / 3.)) + clamp(u, .002, .998)) / vec2(3., 2.)).rgb; return c * c * (.2 + .8 * c); }
float on(float k) { return smoothstep(k - .16, k + .30, B.x); }
float now(float k) { return smoothstep(k - .2, k + .1, B.x) * smoothstep(k + 1.05, k + .85, B.x); }
float live(float n) { return .93 + .07 * vn(vec2(T * 2.6 + n * 9., n)) + .05 * sin(T * 7.1 + n * 4.) * vn(vec2(T * .8, n * 3.)); }
float lean(vec2 u, vec2 f, float h, float n) { vec2 d = (u - vec2(f.x, f.y - h * .5)) / vec2(h * .32, h * .7); float up = sat((f.y - u.y) / h); return exp(-dot(d, d) * 1.3) * up * up * h * (.16 * sin(T * 2.3 + n * 5.) * vn(vec2(T * .7, n)) + .10 * (vn(vec2(T * 5. + n * 7., u.y * 60. + T * 3.)) - .5)); }
vec3 spark(vec2 d, float r, float a) { float l = dot(d, d) / (r * r); return (vec3(1., .74, .36) * exp(-l * 4.) * 1.7 + vec3(1., .40, .09) * exp(-sqrt(l) * 2.1) * .5) * a; }
void main() {
  vec2 q = at(), u = place(q), v = u, F = vec2(.4985, .449); 
  v.x -= lean(u, F, .089, 0.) + lean(u, vec2(0.7472, 0.4303), .085, 1.) + lean(u, vec2(0.2354, 0.4025), .078, 2.) + lean(u, vec2(0.3795, 0.3711), .071, 3.) + lean(u, vec2(0.5964, 0.3662), .070, 4.) + lean(u, vec2(0.8387, 0.3761), .072, 5.);
  float end = on(10.), her = now(5.) + now(6.);
  float k0 = live(0.) * mix(.62, 1., max(max(now(0.) + now(5.) + now(7.) + now(9.), end), 1. - on(1.) )), dim = mix(1., .34, sat(her + now(7.) + now(8.) + now(9.)) * (1. - end));
  float w2 = smoothstep(-.12, .12, (B.x - 1.86) * 2.6 - u.x), w3 = smoothstep(-.12, .12, (B.x - 2.86) * 2.6 - u.x), w4 = smoothstep(-.2, .2, (B.x - 3.84) * 2.2 - abs(u.x - .5) * 1.4 - vn(u * 9.) * .4);
  vec3 W = mix(vec3(1., .72, .42), vec3(1.), smoothstep(.3, 1., dim));   // пригашенное пламя теплее
  vec3 c = cell(0., v) * k0 + W * (cell(1., v) * on(1.) * live(1.) * mix(.62, 1., max(now(1.), end)) * dim + cell(2., v) * w2 * live(2. + floor(u.x * 4.)) * mix(.6, 1., max(now(2.), end)) * dim + cell(3., v) * w3 * live(7. + floor(u.x * 3.)) * mix(.62, 1.1, max(now(3.), end)) * dim + cell(4., v) * w4 * mix(.62, 1.05, max(now(4.), end)) * dim * (.86 + .28 * vn(vec2(u.x * 40., T * 2.))));
  vec2 g = (u - F + vec2(0., .035)); float r = length(g * vec2(1., .92)), heat = her + end * .55, wave = vn(g / max(r, .001) * 1.8 + vec2(3., r * 13. - T * 1.1));   // жар, неотделимый от огня
  c += (vec3(1., .34, .26) * exp(-r * r * 46.) * .20 + vec3(1., .56, .26) * exp(-r * 15.) * .34 + vec3(1., .30, .32) * exp(-pow((r - .15 - .010 * sin(T * .9)) / .06, 2.)) * .06 * (.3 + 1.4 * wave)) * heat * live(0.);
  c += cell(0., v) * vec3(1.15, .62, .60) * her * .8;
  c += cell(5., v) * (now(5.) * .5 + smoothstep(-.2, .2, (B.x - 5.8) * 3. - abs(u.x - .5) * 2. - .1) * mix(.55, 1.15, max(now(6.), end))) * (.92 + .08 * sin(T * 1.3 + u.x * 9.));
  float fly = now(7.) + now(8.) * .55 + end * .6; if (fly > .003) for (int i = 0; i < 26; i++) {   // искры огня
    float f = float(i), life = fract(T * (.085 + .06 * h1(vec2(f, 3.))) + h1(vec2(f, 9.))), a = (h1(vec2(f, 1.)) - .5) * 2.; vec2 s = F + vec2(a * (.05 + .34 * pow(life, .8)) + .022 * sin(life * 9. + f + T * .6), -.06 - life * (.20 + .20 * h1(vec2(f, 5.))) + .10 * a * a * life);
    c += spark((u - s) * vec2(1.5, .8), .0052 + .0030 * h1(vec2(f, 7.)), fly * smoothstep(0., .08, life) * smoothstep(1., .55, life) * (.6 + .4 * sin(T * 9. + f * 3.))); }
  float gift = now(8.) + end * .6; if (gift > .003) for (int i = 0; i < 2; i++) {   // искра, в которую вложена сила Господа
    float f = float(i) * 2. - 1.; vec2 s = F + vec2(f * .115, -.165 - .012 * sin(T * .8 + f)), d = u - s; float l = length(d); c += gift * (vec3(1., .88, .62) * exp(-l * l * 9000.) * 3. + vec3(1., .62, .22) * exp(-l * 40.) * .8 + vec3(1., .52, .16) * exp(-l * 13.) * .11) * (.92 + .08 * sin(T * 3. + f)); }
  float near = now(9.) + end; if (near > .003) for (int i = 0; i < 22; i++) {   // вечные спутники: искры, что никогда не покидают огня
    float f = float(i), t = f / 22. * TAU + T * .16, e = .155 + .020 * sin(f * 2.4), z = sin(t); vec2 s = F + vec2(cos(t) * e, -.045 + z * e * .34 + .010 * sin(T * .9 + f * 1.7)); float back = z < 0. ? .62 : 1.; if (z < 0. && abs(s.x - F.x) < .022) back *= .25; c += spark(u - s, .0072 * (.75 + .25 * z), near * back * (.85 + .15 * sin(T * 2.1 + f * 2.))); }
  c = 1. - exp(-c * vec3(1.85, 1.62, 1.30) * B.y); c = pow(max(c, 0.), vec3(.4545)); done(c * smoothstep(0., .09, u.x) * smoothstep(1., .91, u.x) * smoothstep(0., .12, u.y) * smoothstep(1., .84, u.y), q);
}`;

/* имя ГАУРАНГА из звука (слово владельца «Ставить на сайт», 29.12.2026): золотая и синяя струны раскрываются в имена हरे कृष्ण, Харе Кришна, Hare Krishna, сходятся, и одна золотая поёт गौराङ्ग, Гауранга, Gauranga; отражения нет, имена с одной большой буквы («Зачем там отражение? Давай не делать заглавными», 29.12.2026).
   Движение снято заранее и идёт за прокруткой. A — место кадра, B.y — вход, B.z — просят меньше движения: стоит последний кадр (tY), D.x — низ имён, D.y — до какой строки место свободно: свет гаснет от имён до слов (порядок тот же, что у seat: по нему гаснет и простой холст), D.z — широкий экран */
const GAURANGA = REELS + `
uniform vec4 D;
void main() {
  vec2 q = at(), u = (q - A.xy) / A.zw; if (u.x < 0. || u.x > 1. || u.y < 0. || u.y > 1.) { o = vec4(0., 0., 0., 1.); return; }
  vec3 pic = B.z > .5 ? texture(tY, u).rgb : texture(tX, u).rgb, c = mix(pic, reel1(u), F.y);
  float l = dot(c, vec3(.3, .59, .11)); c *= .93 + .16 * vn(vec2(u.x * 26. - T * 1.7, u.y * 9.)) * smoothstep(.05, .5, l) + .05 * sin(T * 1.6 + u.x * 7.);   // струны дрожат и в покое: звук не замирает
  float edge = D.z > .5 ? smoothstep(0., .1, u.y) * smoothstep(1., .86, u.y) * smoothstep(0., .1, u.x) : smoothstep(0., .05, u.y) * smoothstep(D.y, min(D.x, D.y - 12.), q.y) * mix(1., smoothstep(0., .1, u.x) * smoothstep(1., .9, u.x), smoothstep(0., 10., A.x));
  c *= edge * mix(.4, 1., B.y); o = vec4(max(c + (h1(gl_FragCoord.xy) - .5) / 255., 0.), 1.);
}`;

/* Святое имя («Ставить Святое имя», «Да, ставь», 29.12.2026): звук, हरे कृष्ण, Харе Кришна, Hare Krishna; золотой и синий свет сходятся, и из них проступают Шримати Радхарани и Кришна, такие, как на снимках владельца.
   Они стоят целиком и под строку страницы не заходят, а фон снимка идёт до краёв экрана: над кадром продолжается его же верхняя кромка. Когда движение кончилось, лента уступает место той же картине в полной чёткости (B.x). D.z: 1 — слова рядом, 0 — слова под Ними, 2 — iPad стоя. Остальное как у GAURANGA */
const HOLY = REELS + `
uniform vec4 D;
vec3 pic(vec2 u) { return mix(mix(texture(tX, u).rgb, reel1(u), F.y), texture(tY, u).rgb, B.x); }
void main() {
  vec2 q = at(), v = (q - A.xy) / A.zw; float side = max(max(-v.x, v.x - 1.), 0.), over = max(-v.y, 0.), under = max(v.y - 1., 0.);
  vec2 u = vec2(v.x < 0. ? side * .25 : 1. - side * .25, 0.); if (side <= 0.) u.x = clamp(v.x, .002, .998); u.y = over > 0. ? (D.z > .5 ? min(over, .012) : over) : min(v.y, .998);
  vec3 c = pic(u); float lit = B.z;
  if (v.y < .012 && D.z > .5) {   // над снимком на Маке и iPad его фон расплывается, как вне резкости, и уходит в чёрный к верху экрана: ни полосы, ни повторённого облика. Резкость уходит ещё над короной
    float wide = (.012 - v.y) * A.w / A.z * 1.6, sum = 1.; for (int i = 1; i < 9; i++) { float k = float(i) / 8., g = exp(-3. * k * k); c += (pic(vec2(clamp(u.x + wide * k, .002, .998), u.y)) + pic(vec2(clamp(u.x - wide * k, .002, .998), u.y))) * g; sum += 2. * g; }
    c *= smoothstep(0., 1., q.y / max(A.y, 1.)) / sum;
  }
  float edge = smoothstep(D.y, D.x, q.y) * (D.z > .5 && D.z < 1.5 ? smoothstep(0., .1, v.x) : smoothstep(.2, 0., side));
  edge *= mix(smoothstep(0., .06, v.y), 1., lit) * mix(1., .8, lit * smoothstep(0., .08, over)) * smoothstep(.04, 0., under);
  o = vec4(max(c * edge * mix(.4, 1., B.y) + (h1(gl_FragCoord.xy) - .5) / 255., 0.), 1.);
}`;

/** Картина закрывает место от верха сцены до первой строки (foot) и остаётся в своих пропорциях; fx, fy — какая её точка стоит в середине. */
interface Seat { m: [number, number]; d: [number, number]; at: { m: [number, number]; d: [number, number] }; foot: number; size: number; shift: number; low: number; dark: number; field: number; sky?: number; pull?: number; fit?: number; cap?: number }
const seat = (s: Seat, w: number, h: number, near: number): Pick<Params, "A" | "D"> => {
  const big = wide(), H = big ? h : h * s.foot, [iw, ih] = big ? s.d : s.m, box = big ? w * s.size : w; const k = Math.max(box / iw, H / ih) * (1 + (s.pull ?? 0.07) * (1 - near)), k0 = big ? Math.min(k, (box * (s.cap ?? 9)) / iw) : s.fit ? Math.min(k, (box * s.fit) / iw) : k, W = iw * k0, V = ih * k0, [fx, fy] = big ? s.at.d : s.at.m; const cx = big ? w * (1 - s.size / 2 + s.shift) : w / 2;
  const x = Math.min(big ? w - s.size * w + s.shift * w : 0, Math.max(w - W, cx - fx * W)), y = V < H ? (H - V) * 0.6 : Math.min(big ? s.low : 0, Math.max(H - V, H / 2 - fy * V)); return { A: [x, y, W, V], D: [s.field, big ? h : H * 1.02, big ? 1 : 0, s.dark] };
};
const make = (key: string, frag: string, pics: () => string[], s: Seat, set: (p: number, t: number) => number[], reels?: () => string[], roll?: (p: number, t: number) => Roll | null): Shade => ({ get key() { return wide() ? `${key}-d` : `${key}-m`; }, frag, scale: 2, dense: true, pics: () => pics().map(bitmap), reels, set: (w, h, p, t) => ({ ...seat(s, w, h, sm(p)), B: [...set(p, t).slice(0, 3), s.sky ?? 80], R: roll ? [roll(p, t)] : undefined }) });

/** Час меняется у начала каждой новой мысли и успевает прийти, пока её читают. */
const hourOf = (p: number) => { const x = p * 4.8; return sm((x - 0.92) / 0.6) + sm((x - 1.92) / 0.6) + sm((x - 2.92) / 0.6); };
/** Врадж раскрывается, пока сцена входит и пока читают первые слова; дальше стоит чёткая картина. */
const openAt = (p: number) => { const x = cl((p - 0.015) / 0.335); return x * (1.6 - 0.6 * x); };
export const PLATES: Record<string, Shade> = {
  wait: make("grove", GROVE, () => [wide() ? groveD : groveM], { m: [1080, 1326], d: [1760, 1856], at: { m: [0.55, 0.52], d: [0.6, 0.5] }, foot: 0.62, size: 0.62, shift: 0, low: 0, dark: 0, field: 0.56 }, (p) => [sm((p - 0.08) / 0.7), 0, 0, 0]),
  pillars: make("pillars", PILLARS, () => [wide() ? pillarsD : pillarsM], { m: [1300, 1082], d: [2400, 1326], at: { m: [0.5, 0.5], d: [0.5, 0.5] }, foot: 0.6, size: 1, shift: 0.1, low: 0, dark: 0.03, field: 0.56 }, (p) => [sm((p - 0.3) / 0.22), sm((p - 0.57) / 0.2), 0, 0]),
  drop: make("nectar", DROP, () => (wide() ? [dropD, nectarD] : [dropM, nectarM]), { m: [1300, 1430], d: [2400, 1326], at: { m: [0.5, 0.6], d: [0.98, 0.5] }, foot: 0.62, size: 1, shift: 0, low: 0, dark: 0.3, field: 0.5, sky: 60, pull: 0.03, cap: 1.12 }, (p) => [sm((p - 0.16) / 0.66), sm((p + 0.05) / 0.25), 0, 0]),
};
PLATES.dawn = make("dawn", DAWN, () => [wide() ? dawnD : dawnM], { m: [900, 1250], d: [1800, 994], at: { m: [0.5, 0.3], d: [0.5, 0.36] }, foot: 0.64, size: 1, shift: 0.14, low: 0, dark: 0.05, field: 0.56, sky: 60 }, (p) => [hourOf(p), 0, 0, 0]);
PLATES.one = make("tree", TREE, () => (wide() ? [treeD, fruitD] : [treeM, fruitM]), { m: [1300, 1420], d: [1760, 1100], at: { m: [0.5, 0.55], d: [0.5, 0.5] }, foot: 0.61, size: 1, shift: 0.22, low: 0, dark: 0, field: 0.44, sky: 10, pull: 0.015 }, (p) => [sm((p - 0.3) / 0.7), sm((p + 0.05) / 0.3), 0, 0]);
PLATES.tree = make("isle", ISLE, () => [wide() ? isleD : isleM], { m: [1300, 1379], d: [2880, 1800], at: { m: [0.5, 0.42], d: [0.98, 0.5] }, foot: 0.61, size: 1, shift: 0, low: 0, dark: 0, field: 0.44, sky: 64, pull: 0.03 }, (p) => [sm((p - 0.16) / 0.7), sm((p + 0.05) / 0.3), 0, 0], () => [wide() ? treeReelD : treeReelM], (_, t) => [0, t * 30, 1, true]);
/** Смена лотоса идёт сама по времени, как только сменились слова: прокрутка, вставшая на полпути, не оставляет на экране половину одной картины и половину другой. */
const TURN = 1.5, turned = { x: 0, at: -1 };
const turnAt = (p: number, t: number): number => {
  const to = p > 0.375 ? 1 : 0, dt = t - turned.at; turned.x = t === 0 || turned.at < 0 || dt < 0 || dt > 0.6 ? to : to > turned.x ? Math.min(to, turned.x + dt / TURN) : Math.max(to, turned.x - dt / TURN); turned.at = t; return turned.x;
};
PLATES.lotuses = make("lotuses", LOTUSES, () => (wide() ? [vrajaD, navaD, vrajaBud] : [vrajaM, navaM]), { m: [1300, 1650], d: [2880, 1800], at: { m: [0.5, 0.5], d: [0.98, 0.48] }, foot: 0.6, size: 1, shift: 0, low: 0, dark: 0, field: 0.36, sky: 10, pull: 0.012 }, (p, t) => [turnAt(p, t), sm((p + 0.06) / 0.2), openAt(p), 0], () => (wide() ? [vrajaReel] : []), (p) => (wide() ? [0, 90 * openAt(p), 1] : null));
const sung = (p: number) => { const x = 24 + 388 * cl(p / 0.97); return wide() ? x / 2 : x; };   // 413 кадров движения: санскрит и сразу латиница, русских букв внутри картины нет (31.12.2026, tools/dhama/film/reels.sh); на Маке в ленте каждый второй: быстрая прокрутка не ждёт видеопроцессор
PLATES.union = { get key() { return wide() ? "gauranga-d" : "gauranga-m"; }, frag: GAURANGA, scale: 2, dense: true, pics: () => (wide() ? [stringsD, gauD] : [stringsM, gauM]).map(bitmap), reels: () => [wide() ? gauReelD : gauReelM], set: (w, h, p) => {
  const B = [0, sm((p + 0.06) / 0.1), taped() ? 0 : 1, 0], R: (Roll | null)[] = [[0, sung(p), 1]];
  if (wide()) { const W = Math.min(Math.max(w, h * 1.811), w * 1.02), H = W / 1.811; return { A: [w - W, (h - H) / 2, W, H], B, D: [0.4, h, 1, 0], R }; }
  // имена стоят целиком: санскрит выше остальных, поэтому сначала кадр мельче, а когда приходит Харе Кришна, он подходит ближе. [верх, низ] имён в долях кадра. bar — строка страницы наверху: святое имя под неё не заходит
  const room = h * 0.62 - 2, near = sm((sung(p) - 118) / 34), bar = 66, fit = ([a, z]: number[], air: number, up: number) => { const W = Math.min(w, (room - bar - air) / ((z - a) * 1.433)), H = W * 1.433; const top = bar + (room - bar - (z - a) * H) * up; return [W, top - a * H, top + (z - a) * H]; };
  const a = fit([0.205, 0.755], 14, 0.45), z = fit([0.3, 0.715], 22, 0.45), [W, y, low] = a.map((x, i) => x + (z[i] - x) * near); return { A: [(w - W) / 2, y, W, W * 1.433], B, D: [low, room, 0, 0], R };
} };
/** Картина для слов под Ними на iPad стоя — та же, что на Маке: на ней больше простора по сторонам. */
const roomy = () => window.innerWidth >= 735;
/** Где в кадре имена и где Они, в долях его высоты; строка страницы наверху кончается на 66. */
const BAR = 66, FORMS = { m: [0.088, 0.905], d: [0.02, 0.955] };
PLATES.name = { get key() { return roomy() ? "holy-d" : "holy-m"; }, frag: HOLY, scale: 2, dense: true, pics: () => (roomy() ? [voiceD, holyD] : [voiceM, holyM]).map(bitmap), reels: () => [roomy() ? holyReelD : holyReelM], set: (w, h, p) => {
  const x = cl(p / 0.97), f = taped() ? (x < 0.542 ? 40 + 317 * x : 212 + 380 * (x - 0.542)) : 433, B = [sm((f - 358) / 30), sm((p + 0.06) / 0.1), sm((f - 230) / 40), 0], R: (Roll | null)[] = [[0, roomy() ? f / 2 : f, 1]];   // 434 кадра, на Маке в ленте каждый второй; Они проступают с третьей мыслью, а когда свет улёгся, страница идёт дальше
  const [a, z] = roomy() ? FORMS.d : FORMS.m;
  if (wide()) { const W = Math.min(((h - BAR - 4) / (z - a)) * 1.811, w * 1.05), H = W / 1.811; const y = BAR - a * H, whole = y + H > h - 1; return { A: [w - W, y, W, H], B, D: [whole ? h + 1 : y + z * H, whole ? h + 2 : y + H, 1, 0], R }; }   // iPad лёжа: снимок ниже экрана, внизу он так же уходит в чёрный
  const room = h * 0.62 - 2;
  if (roomy()) { const H = Math.min(w / 0.57 / 1.811, (room - BAR - 10) / (z - a)), W = H * 1.811, y = BAR - a * H; return { A: [w / 2 - W * 0.715, y, W, H], B, D: [Math.min(room - 8, y + z * H), Math.min(room, y + H), 2, 0], R }; }
  const fit = ([t, b]: number[], air: number, up: number) => { const W = Math.min(w, (room - BAR - air) / ((b - t) * 1.433)), H = W * 1.433, top = BAR + (room - BAR - (b - t) * H) * up; return [W, top - t * H, top + (b - t) * H]; };
  let now = fit([0.205, 0.755], 14, 0.45); for (const [to, from, run] of [[fit([0.3, 0.715], 22, 0.45), 130, 34], [fit([a, z], 8, 0), 212, 50]] as [number[], number, number][]) { const k = sm((f - from) / run); now = now.map((v, n) => v + (to[n] - v) * k); }
  const [W, y, low] = now; return { A: [(w - W) / 2, y, W, W * 1.433], B, D: [Math.min(low, room - 6), room, 0, 0], R };
} };
PLATES.candles = make("candles", CANDLES, () => [wide() ? candlesD : candlesM], { m: [1300, 1300], d: [1300, 1300], at: { m: [0.5, 0.47], d: [0.5, 0.5] }, foot: 0.6, size: 0.585, shift: 0, low: 0, dark: 0, field: 0.45, sky: 20, pull: 0.05, fit: 1.04 }, (p) => [p * 11.8, sm((p + 0.06) / 0.07), 0, 0]);
/* лиана бхакти («маленькое семечко… вьётся вокруг дерева тамала… крупинки светящиеся», «Сразу выгружай на сайт», 29–30.12.2026): семя, росток, тамала, цветы, плоды премы,
   новые побеги, вся крона и сияние сняты одним движением (исходник «Лиана бхакти, движение», tools/dhama/film/reels.sh), и оно идёт за прокруткой: 24 кадра на ступень. Картина одна для трёх экранов: на телефоне и
   iPad стоя она над словами, на Маке слева от них. tX — лист 4×4: по кадру на ступень, он стоит, пока лента не пришла или когда просят меньше движения.
   A — место кадра, B — ступень, вход, сила ветра, уход в чёрный перед махабхавой; D — низ рисунка, край слов справа (0 — слова внизу), мягкость боков, низ экрана */
const CREEPER = REELS + `
uniform vec4 D;
vec3 cell(float n, vec2 u) { n = clamp(n, 0., 15.); return texture(tX, (vec2(mod(n, 4.), floor(n / 4.)) + clamp(u, .004, .996)) / 4.).rgb; }
void main() {
  vec2 q = at(), u = (q - A.xy) / A.zw; if (u.x < 0. || u.x > 1. || u.y < 0. || u.y > 1.) { o = vec4(0., 0., 0., 1.); return; }
  float st = max(B.x - .55, 0.), n = floor(st), k = smoothstep(.2, .8, st - n);
  vec2 wind = vec2(sin(T * .62 + u.x * 9. + u.y * 6.) + .6 * sin(T * 1.37 + u.x * 23. - u.y * 13.), .5 * sin(T * .9 + u.x * 17.)) * .0009; wind += (vec2(vn(u * 34. + vec2(T * .5, 0.)), vn(u * 30. + vec2(4., T * .4))) - .5) * .0022; wind *= B.z * smoothstep(.98, .8, u.y);
  vec2 v = clamp(u + wind, .001, .999); vec3 c = mix(cell(n, v), cell(n + 1., v), k); if (F.y > 0.) c = mix(c, reel1(v), F.y);
  float l = dot(c, vec3(.3, .59, .11)); c *= 1. + (vn(u * 60. + vec2(T * 1.1, -T * .9)) - .5) * .34 * smoothstep(.55, .95, l) * smoothstep(14., 13., B.x);   // крупинки и блики мерцают, пока страница стоит; в общем сиянии мерцания нет, иначе видны клетки
  float up = smoothstep(2.9, 4.2, B.x), more = .55 + .45 * smoothstep(8., 9.5, B.x);   // живые крупинки: у семени тихо опускаются, у лианы поднимаются
  for (int i = 0; i < 18; i++) {
    float f = float(i), a = h1(vec2(f, 3.)), b = h1(vec2(f, 7.)), life = fract(T * (.035 + .03 * a) + b), y = mix(life, 1. - life, up); float wide = mix(.09, mix(.24, .40, smoothstep(10.8, 12.2, B.x)), up);
    vec2 s = vec2(.5 + (a - .5) * 2. * wide + .025 * sin(T * .5 + f * 2.1), mix(.06 + y * .46, .04 + y * .80, up)), d = (u - s) * vec2(1., 1.1786); float r = .0016 + .0016 * h1(vec2(f, 11.)), w = dot(d, d) / (r * r);
    c += vec3(1., .74, .36) * (exp(-w) * .9 + exp(-sqrt(w) * 1.5) * .22) * sin(life * 3.1416) * (.55 + .45 * sin(T * 2.1 + f * 1.7)) * more;
  }
  float edge = smoothstep(0., .035, u.y) * smoothstep(D.x, D.x - A.w * mix(.17, .08, smoothstep(10.5, 11.8, B.x)), q.y); if (D.z > 0. && A.x > .5) edge *= smoothstep(0., D.z, u.x); if (D.z > 0. && D.y <= 0.) edge *= smoothstep(1., 1. - D.z, u.x); if (D.y > 0.) edge *= smoothstep(D.y, D.y - S.x * .17, q.x);
  c *= edge * mix(.35, 1., B.y) * (1. - B.w); o = vec4(max(c + (h1(gl_FragCoord.xy) - .5) / 255., 0.), 1.);
}`;
/** q — ступень с долей: 0 — семя легло на землю, 15 — свет лианы заполняет кадр, дальше слово за образами махабхавы. say — где на телефоне и iPad начинаются слова. */
/** at — какая ступень стоит при этом ходе сцены: её знает path.tsx. */
export const creeper = (at: (p: number) => number): Shade => ({ key: "creeper", frag: CREEPER, scale: 2, dense: true, pics: () => [creeperSheet].map(bitmap), reels: () => [creeperReel], set: (w, h, p) => {
  const q = at(p), whole = sm((q - 10.5) / 1.3), B = [q, sm((p + 0.05) / 0.07), 0.25 + 0.75 * sm((q - 3) / 1.5), sm((q - 15.02) / 0.3)], k = 896 / 1056;   // whole — дерево видно целиком: крона ниже строки меню, корень выше слов
  const R: (Roll | null)[] = [[0, Math.min(q, 15.2) * 24 + 7 * sm(q - 10.55) * (1 - sm((q - 11.55) / 0.9)), 1]], low = (H: number, y: number) => y + (52 - 0.06 * H - y) * whole;
  if (w >= 1069) { const H = Math.max(h * 1.05, Math.min(h * 1.16, (w * 0.5) / k)), W = H * k; return { A: [w * 0.25 - W / 2, low(H, (h - H) * 0.5), W, H], B, D: [h, Math.min(w * 0.53, w * 0.25 + W / 2 - 1), 0.1, h], R }; }
  const room = h * (w >= 735 ? 0.675 : 0.612), full = Math.max(w / k, room), H = full + (Math.min(full, (room * 0.96 - 52) / 0.74) - full) * whole, W = H * k, x = (w - W) / 2;
  const fence = sm((q - 3.9) / 0.65) * (1 - sm((q - 5.7) / 0.8));   // изгородь у корня видна вся
  const sprout = sm((q - 2.2) / 0.5) * (1 - sm((q - 4.05) / 0.5)), y = (room - H) * (0.42 + 0.46 * fence), up = y + (Math.max(y, 52 - 0.09 * H) - y) * sprout;   // верхушка ростка не заходит под строку меню
  return { A: [x, low(H, up), W, H], B, D: [room, 0, x > 0.5 ? Math.min(0.17, (3 * x) / W) : 0, h], R };
} });
/* Парампара: та же лиана бхакти, от золотого побега до сияющих плодов.
 * В узком окне рисунок над стихом, в широком справа. Здесь цветёт кадамба: лист 4×2, те же восемь
 * картин роста с седьмой по четырнадцатую (слово владельца 31.12.2026: лианы на сайте разные). */
const lineageVine = (w: number, h: number, p: number, still: boolean) => {
  const side = wide(), bottom = side || still ? h : h * 0.58;
  const top = Math.min(52, bottom * 0.16), H = Math.min(bottom - top, w * (side ? 0.5 : 1.18)), W = H * 896 / 1056;
  const x = w * (side ? 0.75 : 0.5) - W / 2, y = top + (bottom - top - H) / 2;
  const frame = 7.45 * sm((p - 0.06) / 0.57);
  return { x, y, W, H, frame };
};
/** Простой холст: та же картина без движения воды. */
const still = new Map<string, HTMLImageElement>();
const load = (src: string) => { let i = still.get(src); if (!i) { i = new Image(); i.src = src; i.onload = () => window.dispatchEvent(new Event("mds-flora")); still.set(src, i); } return i; };
/** Лиана картинами: на любой остановке стоит один кадр, соседний сменяет его по времени, и два роста не просвечивают друг сквозь друга. */
export const flatCreeper = (at: (p: number) => number): Draw => {
  const S = creeper(at); let was = -1, now = -1, k = 1, last = 0;
  return (g, w, h, p, t) => {
    const rest = t === 0 && p === 1, ripe = 8.6; let x = p; if (rest) { let a = 0, b = 1; for (let i = 0; i < 24; i++) { x = (a + b) / 2; if (at(x) < ripe) a = x; else b = x; } }
    const im = load(creeperSheet); g.globalAlpha = 1; g.globalCompositeOperation = "source-over"; g.clearRect(0, 0, w, h); if (!im.complete || !im.naturalWidth) return;
    const n = Math.max(0, Math.min(15, Math.round(at(x) - 0.55))), dt = Math.min(0.05, Math.max(0, t - last)); last = t; if (now < 0 || rest) { was = now = n; k = 1; } else if (n !== now && k >= 1) { was = now; now = n; k = 0; } k = Math.min(1, k + dt / 0.35);
    const v = S.set(w, h, x, 0), [X, Y, W, H] = v.A, [low, end, side] = v.D!, cw = im.naturalWidth / 4, ch = im.naturalHeight / 4, put = (c: number, a: number) => { g.globalAlpha = a; g.drawImage(im, (c % 4) * cw + 2, Math.floor(c / 4) * ch + 2, cw - 4, ch - 4, X, Y, W, H); };
    if (k < 1) put(was, 1); put(now, sm(k)); g.globalAlpha = 1;
    const dark = (x0: number, y0: number, x1: number, y1: number) => { const f = g.createLinearGradient(x0, y0, x1, y1); f.addColorStop(0, "rgba(0,0,0,0)"); f.addColorStop(1, "rgb(0,0,0)"); g.fillStyle = f; g.fillRect(0, 0, w, h); };
    dark(0, low - H * 0.13, 0, low); dark(0, Y + H * 0.035, 0, Y); if (side > 0) { if (X > 0.5) dark(X + W * side, 0, X, 0); if (end <= 0) dark(X + W * (1 - side), 0, X + W, 0); } if (end > 0) dark(end - w * 0.17, 0, end, 0);
  };
};
export const flatPlate = (fx: string): Draw => (g, w, h, p, t) => {
  if (fx === "seed") {
    const im = load(kadambaSheet);
    g.clearRect(0, 0, w, h);
    if (!im.complete || !im.naturalWidth) return;
    const { x, y, W, H, frame } = lineageVine(w, h, p, t === 0 && p === 1);
    const n = Math.min(7, Math.floor(frame)), sw = im.naturalWidth / 4, sh = im.naturalHeight / 2;
    g.save();
    const cell = (j: number) => g.drawImage(im, (j % 4) * sw + 1, Math.floor(j / 4) * sh + 1, sw - 2, sh - 2, x, y, W, H);
    cell(n);
    g.globalAlpha = sm((frame - n - 0.2) / 0.6);
    if (n < 7 && g.globalAlpha > 0) cell(n + 1);
    g.globalAlpha = 1;
    // Мягкие искры поднимаются от корня; в режиме покоя время не идёт.
    g.globalCompositeOperation = "lighter";
    g.fillStyle = "rgb(255, 219, 139)";
    for (let i = 0; i < 22; i++) {
      const u = (i * 0.618 + t * (0.04 + (i % 4) * 0.008)) % 1;
      const cx = x + W * (0.5 + 0.34 * Math.sin(i * 47 + 0.16 * Math.sin(t + i)));
      const cy = y + H * (0.93 - u * 0.86);
      g.globalAlpha = Math.sin(u * Math.PI) * (0.55 + 0.35 * Math.cos(i + t * 1.7));
      g.beginPath(); g.arc(cx, cy, W * (0.0018 + (i % 3) * 0.0008), 0, Math.PI * 2); g.fill();
    }
    g.globalAlpha = 1;
    g.globalCompositeOperation = "destination-in";
    for (const fade of [g.createLinearGradient(x, y, x + W, y), g.createLinearGradient(x, y, x, y + H)]) {
      fade.addColorStop(0, "transparent"); fade.addColorStop(0.14, "black");
      fade.addColorStop(0.86, "black"); fade.addColorStop(1, "transparent");
      g.fillStyle = fade; g.fillRect(0, 0, w, h);
    }
    g.restore();
    return;
  }
  if (fx === "name") {   // последняя картина в тех же местах: над ней её верхняя кромка, внизу перед словами свет гаснет
    const v = PLATES.name.set(w, h, 1, 0), [x, y, W, V] = v.A, [low, end, kind] = v.D!, im = load(roomy() ? holyD : holyM); g.clearRect(0, 0, w, h); if (!im.complete || !im.naturalWidth) return; g.drawImage(im, x, y, W, V); if (y > 0) { const soft = document.createElement("canvas"); soft.width = 48; soft.height = 1; const s = soft.getContext("2d")!; s.drawImage(im, 0, 0, im.naturalWidth, im.naturalHeight * 0.012, 0, 0, 48, 1); g.drawImage(soft, x, 0, W, y + 1); if (kind) for (let k = 0; k < 8; k++) { g.globalAlpha = 1 - k / 8; g.drawImage(soft, x, y + (k * V * 0.012) / 8, W, (V * 0.012) / 8 + 0.5); } g.globalAlpha = 1; const top = g.createLinearGradient(0, 0, 0, y); top.addColorStop(0, kind ? "rgb(0,0,0)" : "rgba(0,0,0,0.35)"); top.addColorStop(1, kind ? "rgba(0,0,0,0)" : "rgba(0,0,0,0.35)"); g.fillStyle = top; g.fillRect(0, 0, w, y); }
    if (low < h) { const fade = g.createLinearGradient(0, low, 0, end); fade.addColorStop(0, "rgba(0,0,0,0)"); fade.addColorStop(1, "rgb(0,0,0)"); g.fillStyle = fade; g.fillRect(0, low, w, h); if (kind !== 1 && x > 1) [0, 1].forEach((k) => { const at = k ? x + W : x, side = g.createLinearGradient(at, 0, at + (k ? -1 : 1) * W * 0.1, 0); side.addColorStop(0, "rgb(0,0,0)"); side.addColorStop(1, "rgba(0,0,0,0)"); g.fillStyle = side; g.fillRect(k ? at - W * 0.1 : at, 0, W * 0.1, h); }); } return;
  }
  const big = wide(), files: Record<string, string[]> = { wait: [big ? groveD : groveM], pillars: [big ? pillarsD : pillarsM], drop: big ? [dropD, nectarD] : [dropM, nectarM], one: big ? [treeD, fruitD] : [treeM, fruitM], tree: [big ? isleD : isleM], lotuses: big ? [vrajaD, navaD] : [vrajaM, navaM], union: [big ? gauD : gauM] }; const film = fx === "union", v = PLATES[fx].set(w, h, film ? 1 : p, 0), [x, y, W, V] = v.A; g.clearRect(0, 0, w, h);
  if (fx === "dawn") { const im = load(big ? dawnD : dawnM), t = v.B![0], a = Math.min(2, Math.floor(t)); if (im.complete && im.naturalWidth) { const iw = im.naturalWidth / 2, ih = im.naturalHeight / 2; [a, a + 1].forEach((n, i) => { g.globalAlpha = i ? t - a : 1; g.drawImage(im, (n % 2) * iw, Math.floor(n / 2) * ih, iw, ih, x, y, W, V); }); } }
  if (fx === "candles") { const im = load(big ? candlesD : candlesM), t = v.B![0]; if (im.complete && im.naturalWidth) { const s = im.naturalWidth / 3; g.globalCompositeOperation = "lighter"; [0, 1, 2, 3, 4, 6].forEach((k, n) => { g.globalAlpha = sm((t - k + 0.16) / 0.46 + (k ? 0 : 1)); g.drawImage(im, (n % 3) * s, Math.floor(n / 3) * s, s, s, x, y, W, V); }); g.globalCompositeOperation = "source-over"; g.globalAlpha = 1; } }
  files[fx]?.forEach((f, i) => { const im = load(f); if (!im.complete || !im.naturalWidth) return; g.globalAlpha = i ? v.B![0] : fx === "lotuses" ? 1 - v.B![0] : 1; g.drawImage(im, x, y, W, V); }); g.globalAlpha = 1; 
  if (film && !big && x > 1) { const im = load(files[fx][0]); if (im.complete && im.naturalWidth) [0, 1].forEach((k) => { g.drawImage(im, k ? im.naturalWidth - 3 : 2, 0, 1, im.naturalHeight, k ? x + W - 1 : 0, y, x + 1, V); const side = g.createLinearGradient(k ? x + W : x, 0, k ? w : 0, 0); side.addColorStop(0, "rgba(0,0,0,0)"); side.addColorStop(1, "rgb(0,0,0)"); g.fillStyle = side; g.fillRect(k ? x + W - 1 : 0, 0, x + 1, h); }); }   // свет картины продолжается за её краем
  if (film) { const top = g.createLinearGradient(0, 0, 0, 44); top.addColorStop(0, "rgb(0,0,0)"); top.addColorStop(1, "rgba(0,0,0,0)"); g.fillStyle = top; g.fillRect(0, 0, w, 44); }
  const low = v.D![1], run = film && !big ? Math.max(12, low - v.D![0]) : h * 0.17, fade = g.createLinearGradient(0, low - run, 0, low); fade.addColorStop(0, "rgba(0,0,0,0)"); fade.addColorStop(1, "rgb(0,0,0)"); g.fillStyle = fade; g.fillRect(0, low - run, w, h);
  if (big) { const side = g.createLinearGradient(Math.max(0, x), 0, w * v.D![0], 0); side.addColorStop(0, "rgb(0,0,0)"); side.addColorStop(1, "rgba(0,0,0,0)"); g.fillStyle = side; g.fillRect(0, 0, w * v.D![0], h); }
};

/* ── четыре сампрадаи: четыре шёлковые струи света разного тона сходятся в одну золотую. A: середина, узел, где кончается рисунок, размах; B: чья очередь, слияние ── */
const STREAMS = `
vec3 tint(float i) { return i < .5 ? vec3(1., .80, .52) : i < 1.5 ? vec3(1., .46, .34) : i < 2.5 ? vec3(.55, .72, 1.) : vec3(.48, .92, .74); }
void main() {
  vec2 q = at(); float y = q.y / S.y, knot = A.y, one = B.y; vec3 c = vec3(0.); float u = A.w;
  for (int n = 0; n < 4; n++) {
    float i = float(n), side = (i - 1.5) / 1.5, down = smoothstep(-.12, knot, y); float bend = (1. - down) * (1. - down * .35); float x0 = A.x + side * u * bend + sin(y * 7. + i * 1.9 + T * .16) * u * .035 * (1. - down * .5) + side * u * .035 * smoothstep(knot, knot + .3, y) * (1. - one);
    float wide = u * mix(.17, .06, down) * mix(1., 1.5, smoothstep(knot, A.z, y)); float d = (q.x - x0) / wide; if (abs(d) > 2.6) continue;
    float body = exp(-d * d * 1.5), flow = fbm(vec2(d * 1.4 + i * 9., y * 5. - T * .22)), silk = pow(.5 + .5 * sin(d * 11. + flow * 8. + y * 5.), 4.), thread = pow(.5 + .5 * sin(d * 25. - flow * 13. + i), 10.);
    float mine = 1. - smoothstep(.42, .8, abs(B.x - i - 1.5)), on = max(.26 + .1 * step(i + 2., B.x), mine) ; on = mix(on, 1., one); vec3 k = mix(tint(i), vec3(1., .74, .34), one * smoothstep(knot * .2, knot * 1.05, y) + (1. - one) * .45 * smoothstep(knot * .8, knot * 1.3, y));
    c += k * body * (silk * .85 + thread * 1.1 + .07) * on * (.55 + .9 * flow);
  }
  float r = length((q - vec2(A.x, knot * S.y)) / u); c += vec3(1., .72, .32) * (exp(-r * 5.) * .5 + exp(-r * r * 60.) * 1.6) * one * (.94 + .06 * sin(T * 1.7)); c *= smoothstep(-.02, .12, y) * smoothstep(A.z * S.y, (A.z - .24) * S.y, q.y); fin(c * 1.5);
}`;
export const streams: Shade = { key: "streams", frag: STREAMS, scale: 2, set: (w, h, p) => { const big = w >= 735, x = p * 6.8; return { A: [w / 2, 0.36, big ? 0.6 : 0.6, big ? Math.min(w * 0.3, 520) : w * 0.44], B: [x < 0.6 ? 0 : x, sm((p - 0.72) / 0.16)] }; } };

/**
 * Две сцены на воде: звук святого имени и плавание «Джаладуты».
 *
 * Слово владельца 28.12.2026: «Визуализация Харе Кришна как вибрации и потом фото божеств — непрофессионально и не круто нужно
 * сделать живее и Радха и Кришна четко вырезаны из фото». Одно живое движение: по тихой воде идут круги, и высота каждого круга —
 * громкость настоящего киртана в Махабхава Дхаме (канал dāsa, видео 767), свет кругов собирается в имя, имя раскрывается в сияние,
 * и из того же сияния проступают Шри Радха и Шьямасундара. Их фотография (454ee250cf5a8afc39a4) не меняется ни в одной точке:
 * убран только фон (tools/dhama/cut_out.py).
 */
import { easel } from "./gauge";
import holy from "./worlds/holy.webp";
import { english } from "./lang";
import type { Shade } from "./shade";

const cl = (x: number, a = 0, b = 1) => (x < a ? a : x > b ? b : x);
const sm = (x: number) => { const k = cl(x); return k * k * (3 - 2 * k); };
/** Громкость киртана, 60 отсчётов в секунду, петля без шва. */
const VOICE = "JyokIiUuPyspHx4gICopUFVNOkFNNExDPDQuS08/MDpAPDU8Sp2dmXBUkV9+U2hLQ2pRPE9XaVBOUVFiePvhnXHMjqRqkl1dZ2uv/MdyrKKYaIRZV3dMMVxYWUI5R0dFsf/Zk3TEeKBpj1ZVbmA5QlZdUUc/SkNT0/+nSLaLklmBXVd5Wko3PmdPTEhAT1FSa0hELzA7T0dWiv/rgW2qbYlsZU9ZWD82XFtGN0BGOkBdT+nvw3OsmHx3h1BnYmFNPUVVRk08QEppofvSvXqFkWaBbFRUS0xASUc9Li4oKjJYTkYxNi4yLzwwMjNEPz4vLikjIycmKCAsLi8pJiYhKisjN0pBNCYmIicjJiguLT9ASDcqLCYnMjQwNiwxJiElHycoKCMdI1NCOiYfIx0hISkdJSo4JyIeIh0mIyAeJyomJCkiIiMcHR4dSV80NyEhKiolJiciIiMkIyIhHx8jHh8zTD0wHiIdGhkaGxlCVyspIBsdGxcVFhQUEhESEhMZFhsaJCYyU0hOPzo0S0o7QkVRP05DNjg2Pi43dMPx3bl3lY1uY2tSTVJQM1hRXkZCOjdGXFBIPkQxNC8qKTErLy8wKiorKSkrKy0wKTJaST05P0RGPzU/TkxYRkE8NDRTRWJg5v7BYK2Tj2OIQVdlPShWUkpANjo9OVdj5P+XZLCTempsWE9cNDxrV0c5O0IuTFZJOzc3MDQxLSskMDRDVT5CQkVESUM4V33jyZNvvYSdYotOVXMqP1RZPDw6OEQ8ZIz/4bp2ipJvfH5TT1JXODs3NzIrKD5PPTIuLiksListNTMwQikyMjAxKykjICctLCMmKBwiIiYzRDMqHh4gHw==";

/* tX — фотография, tY — буквы, tZ — голос. A — середина и ширина букв, высота букв; B — буквы, раскрытие, облик, наклон воды */
const NAME = `
uniform vec4 D;
float voice(float s) { return texture(tZ, vec2(fract(s / 10.6667), .5)).r; }
float ring(vec2 d, float k, float w, float lag) { float r = length(d); float e = voice(T - lag - r * 1.5) * .74 + .26; return sin(r * k - T * w) * e * exp(-r * 1.15) / (1. + r * 1.4); }
void main() {
  vec2 q = at(), c = A.xy; float K = B.x, F = B.y, him = B.z; float R = A.z * .62;
  vec2 d = (q - c) / R; d.y /= mix(.36, 1., B.w); float r = length(d); vec2 warp = vec2(vn(d * 2.6 + T * .13), vn(d * 2.6 + 9. - T * .11)) - .5; vec2 e = d + warp * .1;
  float h = ring(e, 46., 7.6, 0.) + .5 * ring(e, 93., 13., .02) + .34 * ring(e - vec2(1.9, 0.), 46., 7.6, .5) + .34 * ring(e + vec2(1.9, 0.), 46., 7.6, .5) + .26 * ring(e - vec2(0., 2.1), 60., 9., .7);
  float slope = (h - (ring(e * .982, 46., 7.6, 0.) + .5 * ring(e * .982, 93., 13., .02))) * 2.2; float crest = pow(sat(.4 + h * 1.6), 5.), edge = smoothstep(2.3, .5, r);
  float open = 1. - F, still = (1. - K * .86) * (1. - K * exp(-r * r * 2.6)); float vg = smoothstep(1., .42, length((q - c) / vec2(S.x * .5, min(c.y, S.y - c.y)))); vec3 cold = vec3(.10, .2, .62), warm = vec3(1., .72, .3);
  vec3 col = mix(cold, warm, sat(.25 + h * 1.6 + exp(-r * 2.2) * .7)) * (crest * 1.5 + sat(slope) * .5) * edge * still * open;
  col += vec3(1., .78, .4) * exp(-r * r * 9.) * (.3 + .7 * voice(T)) * .8 * still * open + vec3(.03, .05, .17) * exp(-r * r * .9) * .12 * open; col *= vg;
  /* свет кругов собирается в буквы: сперва мягкие пятна там, где круги проходят сквозь имя, потом чёткий край */
  vec2 u = (q - c) / vec2(A.z, A.w) / (1. + F * .34) + .5; float in_ = step(0., u.x) * step(u.x, 1.) * step(0., u.y) * step(u.y, 1.);
  float soft = textureLod(tY, u, 4.6).r, mid = textureLod(tY, u, 2.6 + F * 3.4).r, ink = textureLod(tY, u, F * 5.).r * in_; soft *= in_; mid *= in_;
  float grow = smoothstep(.0, .5, soft * (.5 + K) + h * .5 + K * 1.1 - .92), crisp = sm((K - .5) / .5); float body = mix(grow * mid, ink, crisp) * sm(K / .2);
  float play = .86 + h * .9 * (1. - crisp * .6) + .1 * sin(T * 1.3 + u.x * 5.); vec3 gold = mix(vec3(1., .62, .2), vec3(1., .93, .72), sat(.55 + (u.y - .5) * -.7 + h * 1.4));
  col += gold * (body * 2.1 * play + soft * .42 * sm(K / .4)) * open * open;
  /* имя раскрылось: сияние идёт наружу, и в нём проступает облик */
  float bloom = sin(3.14159 * sat((F * .55 + him * .45) * 1.05)); vec2 pc = D.xy + D.zw * vec2(.5, .42); float g = length((q - pc) / D.w);
  vec3 lit = (vec3(1., .7, .32) * exp(-g * g * 7.) * 1.15 + vec3(1., .9, .66) * exp(-g * g * 46.) * 1.6) * bloom;
  float after = sm(him * 1.2 - .1); lit += (vec3(.16, .05, .11) * exp(-g * g * 7.) + vec3(.46, .22, .08) * exp(-g * g * 15.) * .7) * after * (.36 + .1 * voice(T));
  lit += warm * pow(sat(.5 + h * 1.5), 7.) * exp(-pow((g - .58) / .3, 2.)) * after * .10;   // круги звука идут и дальше, тихо, за Ними
  fin((col + lit * vg) * 1.25);
  vec2 v = (q - D.xy) / D.zw; if (him > 0. && v.x > 0. && v.x < 1. && v.y > 0. && v.y < 1.) {
    float near = 1. - him, lod = pow(near, .8) * 6.4; vec4 ph = textureLod(tX, v, lod); float n = fbm(v * vec2(5., 7.) + T * .05);
    float born = smoothstep(0., .34, him * 1.5 - (1. - ph.a) * .3 - n * .5 * near), real = sm((him - .42) / .5); float a = ph.a * born;
    vec3 light = mix(vec3(1., .74, .36), vec3(1., .95, .8), sat(dot(ph.rgb, vec3(.34)) * 1.8)) * ph.a; float sweep = exp(-pow((v.x * .8 + v.y * .5 - (fract(T * .055) * 2.6 - .5)) / .12, 2.));
    vec3 pic = ph.rgb * (1. + .13 * sweep * real); o.rgb = o.rgb * (1. - a) + mix(light * 1.06, pic, real) * born; }
  o.rgb *= smoothstep(0., 56., q.y) * smoothstep(S.y, S.y - 60., q.y);
}`;

/* Ночной океан. A — горизонт, место судна, его величина, место луны; B — буря, сон, огни города, ход */
const SEA = `
float box(vec2 p, vec2 b) { vec2 d = abs(p) - b; return length(max(d, 0.)) + min(max(d.x, d.y), 0.); }
float swell(vec2 p) { float s = 0., a = 1., k = 1.; for (int i = 0; i < 4; i++) { p = mat2(.8, .6, -.6, .8) * p; float n = vn(p * k + vec2(T * .34, T * .22 * float(i + 1))); s += a * (1. - abs(n * 2. - 1.)); a *= .52; k *= 2.05; } return s; }
void main() {
  vec2 q = at(); float hz = A.x, storm = B.x, dream = B.y, city = B.z; vec2 moon = vec2(A.w, hz * .46); float u = min(S.x, 1100.); vec3 c;
  float roll = sin(T * .62) * .5 + sin(T * .97 + 1.) * .3; float lean = roll * (.012 + .03 * storm);
  vec3 sky = mix(vec3(.004, .007, .020), vec3(.020, .034, .085), sat(q.y / hz)); float cloud = fbm(vec2(q.x / u * 3.2 + T * .012 * (1. + storm), q.y / hz * 2.2 + 3.)); float mg = length((q - moon) / u);
  vec3 lit = vec3(.55, .68, 1.) * (exp(-mg * 7.) * .34 + exp(-mg * 26.) * .7) * (1. - .55 * dream); float cover = smoothstep(.42, .75, cloud) * (.45 + .5 * storm);
  sky += vec3(stars(q, 23.) * .8 * (1. - cover) * sat(1.2 - q.y / hz)); sky += lit * (.45 + cloud * .9) * (1. - cover * .45) + vec3(.03, .04, .075) * cover * (1. - q.y / hz) + vec3(.92, .95, 1.) * smoothstep(.0235, .0215, mg) * (1. - cover * .75) * 1.5;
  vec2 g0 = vec2((q.x - A.y) / u, (q.y - hz) / u); float hal = length(g0 * vec2(.62, 1.)); vec3 gold = vec3(1., .66, .26) * (exp(-hal * 5.2) * .62 + exp(-hal * 17.) * .8) * dream; sky += gold;
  if (city > .01) {   // огни гавани встают из-за горизонта
    float x = q.x / u * 74.; float id = floor(x), tall = (.018 + .075 * pow(h1(vec2(id, 4.)), 2.4) * smoothstep(1.4, .1, abs((q.x - S.x * .5) / u))) * city; float up = (hz - q.y) / u;
    if (up > 0. && up < tall) { vec2 w = vec2(fract(x) * 4., up * 190.); float on = step(.52, h1(floor(w) + id * 7.)) * step(.2, fract(w.x)) * step(.34, fract(w.y)); sky = mix(sky * .35, vec3(1., .72, .36) * on * (.7 + .3 * sin(T + id)), .9 * city); }
    sky += vec3(1., .6, .28) * exp(-abs(q.y - hz) / u * 34.) * .22 * city; }
  c = sky;
  if (q.y > hz) {
    float y = (q.y - hz) / u, z = 1. / (y + .012); vec2 p = vec2((q.x - S.x * .5) / u * z, z * 1.2 + T * (.5 + storm * .5)) * .55; float e = .035; float h = swell(p), hx = swell(p + vec2(e, 0.)) - h, hy = swell(p + vec2(0., e)) - h;
    float am = (.55 + 1.5 * storm) * (1. - .3 * dream); vec2 n = vec2(hx, hy) / e * am; float far = exp(-y * 9.); float fres = .12 + .55 * far + .2 * sat(-n.y * .25);
    vec3 deep = vec3(.002, .008, .020); c = deep + sky * 0. + vec3(.020, .036, .085) * fres * 1.5 + vec3(.012, .026, .055) * sat(n.y * .3 + .2);
    float path = exp(-pow(((q.x - moon.x) / u + n.x * .035) / (.045 + y * .42), 2.)); float glint = pow(sat(.5 - n.y * .22 + n.x * .05), 9.); c += vec3(.62, .75, 1.) * path * glint * 3.1 * (1. - .6 * dream) * (1. - .35 * storm);
    float own = exp(-pow(((q.x - A.y) / u + n.x * .03) / (.018 + y * .30), 2.)); c += vec3(1., .66, .26) * own * glint * (.7 + 4.6 * dream) * exp(-y * (6. - 3.4 * dream)); c += vec3(1., .6, .26) * glint * exp(-y * 16.) * city * 1.7;
    c += vec3(.5, .6, .8) * smoothstep(1.55, 1.9, h) * storm * .22 * (1. - far * .6); }
  /* судно: корпус, надстройка, труба, мачты и живые окна */
  float s = A.z; vec2 v = (q - vec2(A.y, hz + s * .02 + roll * s * (.02 + .05 * storm))) / s; v = mat2(cos(lean), -sin(lean), sin(lean), cos(lean)) * v; v.y = -v.y; float px = 1.3 / (s * K);
  float hull = max(box(v - vec2(0., .035), vec2(.5 + v.y * .55, .052)), -v.y - .02); float top = min(box(v - vec2(-.24, .135), vec2(.105, .052)), box(v - vec2(-.25, .205), vec2(.07, .022))); top = min(top, box(v - vec2(-.30, .262), vec2(.021, .045))); top = min(top, box(v - vec2(.06, .165), vec2(.004, .085))); top = min(top, box(v - vec2(.29, .155), vec2(.0035, .075))); top = min(top, box(v - vec2(-.2, .285), vec2(.003, .062)));
  vec2 b = v - vec2(.06, .235); top = min(top, box(mat2(.86, .5, -.5, .86) * b - vec2(.07, -.02), vec2(.075, .0025))); float ship = smoothstep(px, -px, min(hull, top)); float under = step(hz + s * .055, q.y); vec3 iron = vec3(.006, .009, .018) + vec3(.05, .065, .11) * sat((v.y - .05) * 3.) * (.4 + .6 * smoothstep(-.2, .5, v.x)) + vec3(.35, .2, .07) * dream * sat(v.y * 2. + .1);
  c = mix(c, iron, ship * (1. - under * .85));
  vec2 w = vec2(v.x + .335, v.y - .13) / vec2(.024, .034); vec2 wi = floor(w), wf = abs(fract(w) - .5); float win = step(0., wi.x) * step(wi.x, 7.) * step(-1., wi.y) * step(wi.y, 0.) * step(wf.x, .24) * step(wf.y, .26) * step(.36, h1(wi + 2.)); c += vec3(1., .74, .36) * win * 1.3; vec2 lamp = v - vec2(.06, .255); c += vec3(1., .84, .56) * (exp(-dot(lamp, lamp) * 5200.) * 2. + exp(-length(lamp) * 34.) * .3); lamp = v - vec2(-.2, .35); c += vec3(1., .84, .56) * (exp(-dot(lamp, lamp) * 5200.) * 1.6 + exp(-length(lamp) * 40.) * .2);
  c *= smoothstep(S.y, S.y - 90., q.y) * smoothstep(B.w, B.w - S.y * .22, q.y); fin(c * 1.32);
}`;

const image = (src: string): Promise<TexImageSource> => fetch(src).then((r) => (r.ok ? r.blob() : Promise.reject(new Error(src)))).then((b) => createImageBitmap(b, { premultiplyAlpha: "premultiply" }));
const LETTERS: [number, number] = [1024, 640];
/** Имя двумя строками: рисуется один раз, из уменьшенных копий получается и мягкое сияние. */
const letters = (): Promise<TexImageSource> => {
  const c = easel(); [c.width, c.height] = LETTERS; const g = c.getContext("2d")!; g.fillStyle = "rgb(0,0,0)"; g.fillRect(0, 0, c.width, c.height); const lines = english() ? ["Hare", "Krishna"] : ["Харе", "Кришна"];
  const face = (n: number) => `400 ${n}px Georgia, "Times New Roman", serif`; g.font = face(100); const f = Math.min(330, (100 * 900) / Math.max(...lines.map((x) => g.measureText(x).width))); g.font = face(f); g.textAlign = "center"; g.textBaseline = "alphabetic"; g.fillStyle = "rgb(255,255,255)"; lines.forEach((x, i) => g.fillText(x, 512, 320 - f * 0.12 + i * f * 0.98)); return Promise.resolve(c);
};
const voice = (): Promise<TexImageSource> => { const raw = atob(VOICE), c = easel(); c.width = raw.length; c.height = 1; const g = c.getContext("2d")!, m = g.createImageData(raw.length, 1); for (let i = 0; i < raw.length; i++) { m.data[i * 4] = raw.charCodeAt(i); m.data[i * 4 + 3] = 255; } g.putImageData(m, 0, 0); return Promise.resolve(c); };

export const WATERS: Record<"name" | "voyage", Shade> = {
  name: {
    get key() { return english() ? "name-en" : "name"; }, frag: NAME, scale: 2, dense: true, pics: () => [image(holy), letters(), voice()],
    set: (w, h, p) => {
      const wide = w >= 735, low = wide ? h : h * 0.6, top = wide ? 58 : 56; const q = p * 3.8, tall = wide ? Math.min(h - 62, (w * 0.96) / 0.7368) : low - top + 26, fat = tall * 0.7368; const W = wide ? Math.min(w * 0.74, 660) : w * 0.86, cx = w / 2, cy = wide ? h * 0.5 : (top + low) / 2; const him = cl((q - 2.0) / 0.95), z = 1.03 - 0.03 * sm((q - 2) / 1.6);
      return { A: [cx, cy, W, (W * LETTERS[1]) / LETTERS[0]], B: [sm((q - 0.5) / 0.85), sm((q - 1.8) / 0.55), him, sm((q - 0.35) / 0.9)], D: [cx - (fat * z) / 2, top - (tall * z - tall), fat * z, tall * z] };
    },
  },
  voyage: {
    key: "sea", frag: SEA, scale: 1.7, over: true,
    set: (w, h, p, _t, y = 0, room = h) => { const wide = w >= 735, hz = y + room * (wide ? 0.55 : 0.33); const storm = sm((p - 0.16) / 0.12) * (1 - sm((p - 0.42) / 0.12)), dream = sm((p - 0.42) / 0.12) * (1 - 0.72 * sm((p - 0.68) / 0.12)), city = sm((p - 0.72) / 0.2); return { A: [hz, w * (0.3 + 0.36 * p), Math.min(w * 0.42, 330) * (1 - 0.14 * p), w * (wide ? 0.72 : 0.76)], B: [storm, dream, city, y + room * (wide ? 1 : 0.64)] }; },
  },
};

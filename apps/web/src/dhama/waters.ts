/** Сцена на воде: плавание «Джаладуты». Святое имя снято заранее и стоит в plates.ts. */
import type { Shade } from "./shade";

const cl = (x: number, a = 0, b = 1) => (x < a ? a : x > b ? b : x);
const sm = (x: number) => { const k = cl(x); return k * k * (3 - 2 * k); };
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

export const WATERS: Record<"voyage", Shade> = {
  voyage: {
    key: "sea", frag: SEA, scale: 1.7, over: true,
    set: (w, h, p, _t, y = 0, room = h) => { const wide = w >= 735, hz = y + room * (wide ? 0.55 : 0.33); const storm = sm((p - 0.16) / 0.12) * (1 - sm((p - 0.42) / 0.12)), dream = sm((p - 0.42) / 0.12) * (1 - 0.72 * sm((p - 0.68) / 0.12)), city = sm((p - 0.72) / 0.2); return { A: [hz, w * (0.3 + 0.36 * p), Math.min(w * 0.42, 330) * (1 - 0.14 * p), w * (wide ? 0.72 : 0.76)], B: [storm, dream, city, y + room * (wide ? 1 : 0.64)] }; },
  },
};

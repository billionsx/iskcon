/**
 * Живая графика видеопроцессора: настоящая Земля, вода, корона солнца, холм и капля.
 *
 * Слово владельца 28.12.2026: «Все визуализации и анимации мне нравятся, делай их еще более профессиональными и
 * реалистичными как команда apple». Каждая сцена — один прямоугольник и один шейдер: телефон считает его видеопроцессором,
 * основной поток свободен. Нет WebGL2 или шейдер не собрался — сцену рисует прежний холст (Canvas в stage.tsx).
 * Земля — снимки NASA (Blue Marble, рельеф и маска воды), общественное достояние. Божеств и личностей здесь нет.
 */
import { easel, report } from "./gauge";
import { CITIES } from "./globeData";
import { speck, tape, taped, type Tape } from "./tape";
import { WATERS } from "./waters";

const TAU = Math.PI * 2, DEG = Math.PI / 180;
const cl = (x: number, a = 0, b = 1) => (x < a ? a : x > b ? b : x);
const sm = (x: number) => { const k = cl(x); return k * k * (3 - 2 * k); };

/* ── общее для всех шейдеров: точка экрана в пикселях страницы, шум, свет и мягкая плёнка ── */
const HEAD = `#version 300 es
precision highp float; uniform vec2 S; uniform float K, P, T; uniform vec4 A, B; uniform sampler2D tL, tF, tC, tX, tY, tZ; out vec4 o;
#define TAU 6.2831853
vec2 at() { return vec2(gl_FragCoord.x, S.y * K - gl_FragCoord.y) / K; }
float sat(float x) { return clamp(x, 0., 1.); }
float sm(float x) { x = sat(x); return x * x * (3. - 2. * x); }
float h1(vec2 p) { p = fract(p * vec2(.1031, .1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x * 7.13 + p.y); }
float vn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h1(i), h1(i + vec2(1, 0)), f.x), mix(h1(i + vec2(0, 1)), h1(i + vec2(1, 1)), f.x), f.y); }
float fbm(vec2 p) { float a = .5, s = 0.; for (int i = 0; i < 5; i++) { s += a * vn(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p + 7.1; a *= .5; } return s; }
float stars(vec2 q, float n) { vec2 g = q / n, i = floor(g), f = fract(g) - .5; float r = h1(i + 3.7); vec2 d = f - (vec2(h1(i + 11.), h1(i + 23.)) - .5) * .7; float b = step(.62, r) * (r - .62) * 2.6; return b * (.75 + .25 * sin(T * (1. + r * 2.) + r * 40.)) * exp(-dot(d, d) * n * n * 1.1); }
void fin(vec3 c) { c = max(c, 0.) * .7; float l = dot(c, vec3(.3, .59, .11)); c = max(mix(vec3(l), c, 1.24), 0.); c = c * (2.51 * c + .03) / (c * (2.43 * c + .59) + .14); c = pow(clamp(c, 0., 1.), vec3(.4545)); c += (h1(gl_FragCoord.xy + fract(T) * 61.) - .5) / 200.; o = vec4(c * step(.0042, max(c.r, max(c.g, c.b))), 1.); }
`;

/* ── Земля. A — середина, радиус и сила края; B — долгота и широта к зрителю, ход света, вид: 0 — имя по городам, 1 — дхарма, 2 — Земля и четырнадцать кругосветных путей (ход света — сколько пройдено) ── */
const EARTH = `
vec3 spin(vec3 v) { float c = cos(B.x), s = sin(B.x), d = cos(B.y), e = sin(B.y); float y = v.y * d + v.z * e, z = v.z * d - v.y * e; return vec3(z * c - v.x * s, y, z * s + v.x * c); }
vec3 view(vec3 w) { float c = cos(B.x), s = sin(B.x), d = cos(B.y), e = sin(B.y); float z = w.x * c + w.z * s; return vec3(w.z * c - w.x * s, w.y * d - z * e, w.y * e + z * d); }
vec2 map(vec3 w) { return vec2(atan(w.z, w.x) / TAU + .5, .5 - asin(clamp(w.y, -1., 1.)) / 3.14159265); }
float high(vec2 u) { return textureLod(tF, vec2(u.x, clamp(u.y, .004, .996) * .5), 0.).r; }
float lamp(vec3 w, float n) { vec2 u = map(w); u.x *= 2.; vec2 g = u * n, i = floor(g), f = fract(g); float r = h1(i); vec2 d = (f - .5 - (vec2(h1(i + 5.), h1(i + 9.)) - .5) * .6) * vec2(max(.25, sqrt(max(0., 1. - w.y * w.y))), 1.); return step(.3, r) * (exp(-dot(d, d) * 150.) + .22 * exp(-dot(d, d) * 26.)) * (.35 + .8 * h1(i + 31.)) * smoothstep(.34, .66, vn(g * .13 + 5.)) * (.75 + .25 * sin(T * (1. + r) + r * 50.)); }
void main() {
  vec2 q = at(), d = (q - A.xy) / A.z * vec2(1, -1); float r = length(d); vec3 c = vec3(stars(q, 26.) * vec3(.7, .8, 1.) * .55); bool name = B.w < .5; if (name) c *= smoothstep(0., 110., q.y) * (.25 + .75 * smoothstep(A.y + A.z * 1.9, A.y + A.z * 1.05, q.y)) * smoothstep(S.y, S.y - 90., q.y) * 1.5;
  float lit = sm(B.z / 3.1), gold = B.w > .5 && B.w < 1.5 ? sm(B.z - 4.) : B.w > 1.5 ? 0. : lit * .75;
  vec3 air = mix(vec3(.16, .38, 1.), vec3(1., .66, .22), gold); vec3 L = normalize(B.w > .5 && B.w < 1.5 ? vec3(-.5, .74, -.18) : name ? vec3(-.62, .4, -.7) : vec3(-.62, .52, .58));
  float px = 1.5 / (A.z * K);
  if (r < 1. + px) {
    vec3 n = vec3(d, sqrt(max(0., 1. - r * r))); vec3 w = spin(n); vec2 u = map(w);
    vec3 day = textureLod(tL, u, A.z * K < 260. ? 1. : 0.).rgb; day *= day; float sea = textureLod(tF, vec2(u.x, .5 + clamp(u.y, .004, .996) * .5), 0.).r;
    float e = .0016, hx = high(u + vec2(e, 0)) - high(u - vec2(e, 0)), hy = high(u + vec2(0, e)) - high(u - vec2(0, e));
    vec3 east = normalize(vec3(-w.z, 0, w.x) + 1e-5), north = cross(east, w) * -1.; north = north.y < 0. ? -north : north;
    vec3 m = normalize(n + view(-east * hx * 2.2 + north * hy * 2.2) * (1. - sea));
    float sun = dot(m, L), lum = smoothstep(-.12, .5, sun); if (A.z > S.x * .7) day *= .82 + .5 * fbm(u * vec2(420., 210.));
    vec3 V = vec3(0, 0, 1), H = normalize(L + V); float spec = pow(max(dot(n, H), 0.), 60.) * sea;
    float cloud = smoothstep(.5, .86, fbm(w.xz * 3.6 + w.yy * vec2(2.7, -1.9) + 40. + T * .004 + fbm(w.zx * 5. + w.yy * vec2(-3.1, 2.3) + 60.) * 1.4));
    vec3 body = day * vec3(1.05, 1., .98) + sea * vec3(.002, .012, .045); body = mix(body, vec3(.62, .66, .72), cloud * .34);
    float shade = B.w > .5 && B.w < 1.5 ? .05 + .5 * lum : .055 + 1.25 * lum; vec3 k = body * shade + spec * vec3(1., .86, .62) * .5;
    if (name) {   // ночная Земля под луной, рассвет на краю; свет Имени идёт от Маяпура, и загораются города, где есть храмы и центры
      vec3 home = vec3(.02578, .39747, .91726); float far = acos(clamp(dot(w, home), -1., 1.)), back = B.z - far, on = smoothstep(-.03, .1, back), end = smoothstep(3.3, 2.6, B.z), dark = 1. - lum * .55;
      float relief = .55 + .9 * sat(dot(m, normalize(vec3(-.45, .6, .66)))); vec3 moon = mix(vec3(dot(day, vec3(.3, .59, .11))), day, .5) * vec3(.62, .78, 1.2) * (1. - sea * .72) + sea * vec3(.003, .012, .042) + cloud * vec3(.035, .045, .07);
      k = moon * relief * (.1 + .2 * n.z) + body * lum * 1.05 + body * vec3(1.3, .55, .2) * exp(-pow((sun - .06) / .17, 2.)) * .5 + pow(max(dot(n, normalize(vec3(-.3, .5, 1.75))), 0.), 40.) * sea * vec3(.03, .05, .1);
      k += day * vec3(1.6, .92, .32) * on * .2 * (1. - sea) * dark;   // земля, по которой прошёл свет, теплеет
      k += (vec3(1., .72, .28) * exp(-pow(back / .022, 2.)) * .42 + vec3(1., .6, .18) * exp(-max(back, 0.) * 5.5) * step(0., back) * .13) * end * (.55 + .45 * (1. - sea));
      vec2 t = textureLod(tC, u, 0.).rg * on; float pop = 1. + 2.2 * exp(-pow((back - .09) / .08, 2.)) * end, live = .86 + .14 * sin(T * 1.7 + h1(floor(u * vec2(512., 256.))) * 50.);
      k += (vec3(1., .56, .16) * (1. - exp(-t.y * 1.5)) * .5 + vec3(1., .74, .3) * t.x * 3.2 * live + vec3(1., .95, .82) * t.x * t.x * 5.) * pop * dark;
      k += (vec3(1., .66, .22) * exp(-far * far * 150.) * .9 + vec3(1., .85, .5) * exp(-far * far * 900.) * 2.2 + vec3(1., .98, .92) * exp(-far * far * 5200.) * 7.) * (.92 + .08 * sin(T * 2.));
    } else if (B.w < 1.5) {   // дважды от одного места: синий свет, потом золотой
      vec3 a1 = normalize(vec3(-.3, .86, .42)), a2 = normalize(vec3(.26, .8, .54)); float f1 = acos(clamp(dot(n, a1), -1., 1.)), f2 = acos(clamp(dot(n, a2), -1., 1.)); float g1 = min(B.z, 3.), g2 = B.z - 4.;
      float land = 1. - smoothstep(.3, .7, sea), z = (1.5 * lamp(w, 58.) + 1.2 * lamp(w, 97.) + .8 * lamp(w, 151.)) * land; float o1 = smoothstep(.08, -.04, f1 - g1), o2 = smoothstep(.08, -.04, f2 - g2);
      k += body * (vec3(.3, .5, 1.5) * o1 * (1. - o2) + vec3(1.6, 1., .36) * o2) * .5; k += z * (vec3(.42, .62, 1.) * o1 * (1. - o2) * 1.7 + vec3(1., .72, .28) * o2 * 2.3);
      k += vec3(.3, .5, 1.) * exp(-pow((f1 - g1) / .04, 2.)) * .12 * step(.01, g1) * step(g1, 2.9) + vec3(1., .7, .28) * exp(-pow((f2 - g2) / .045, 2.)) * .16 * step(.01, g2);
    }
    if (B.w > 1.5) k = k * .74 - spec * vec3(1., .86, .62) * .3;
    float rim = pow(1. - n.z, 3.2); k += air * rim * ((name ? .34 : .16) + .95 * smoothstep(-.5, .7, dot(n, L))) * A.w; c = mix(k, c, smoothstep(1. - px, 1. + px, r));
  }
  if (r > 1.) { float z = (r - 1.) * (A.z > S.x * .7 ? 20. : 12.); float s = (name ? .4 : .22) + .9 * smoothstep(-.6, .8, dot(vec3(d / r, 0), L)); c += air * (exp(-z * 1.7) * .55 + exp(-z * .5) * .1) * s * A.w; }
  if (B.w > 1.5) for (int i = 0; i < 14; i++) {   // путь за путём вокруг земного шара: золотая линия над поверхностью, дальняя сторона видна только за краем
    float f = float(i), go = sat(B.z - f); if (go <= 0.) break; float inc = mix(.14, .98, fract(f * 5. / 14. + .3)), az = f * 2.39996 + .9; vec3 N = vec3(sin(inc) * cos(az), cos(inc), sin(inc) * sin(az)), M = view(N), U = normalize(cross(N, vec3(.31, .12, .94))), V = cross(N, U);
    float R2 = 1.05 + .011 * mod(f, 5.); R2 *= R2; if (r * r >= R2) continue;
    for (int s = 0; s < 2; s++) { if (s == 1 && r < 1.) break; vec3 Q = vec3(d, sqrt(R2 - r * r) * (s == 0 ? 1. : -1.)); float D = dot(Q, M); vec2 slope = M.xy - M.z * d / (sign(Q.z) * max(abs(Q.z), .06)); float e = abs(D) / max(length(slope), .05) * A.z; if (e > 26.) continue;
      vec3 G = spin(Q); float way = atan(dot(G, V), dot(G, U)) / TAU + .5; if (way > go) continue; float tip = go < 1. ? exp(-(go - way) * 14.) : 0.;
      c += vec3(1., .76, .36) * (exp(-e * e * .85) * (1.05 + 2.6 * tip) + exp(-e * .3) * (.1 + .5 * tip)) * (s == 0 ? 1. : .34); }
  }
  if (B.w > .5 && B.w < 1.5) {   // свет уходит за край Земли: сперва синий, потом золотой
    vec2 s1 = A.xy + vec2(-.3, -.954) * A.z, s2 = A.xy + vec2(.3, -.954) * A.z; float k1 = P / .44, k2 = (P - .5) / .44;
    vec2 p1 = mix(vec2(s1.x, S.y * .1), s1 + vec2(0, A.z * .05), sm(k1 / .36)), p2 = mix(vec2(s2.x, S.y * .1), s2 + vec2(0, A.z * .05), sm(k2 / .36)); float hide = smoothstep(1. - px, 1. + px, r);
    float e1 = length(q - p1) / S.x, e2 = length(q - p2) / S.x; float v1 = sat(k1 / .06) * (1. - smoothstep(.3, .5, k1)), v2 = sat(k2 / .06) * (1. - smoothstep(.34, .6, k2));
    c += v1 * (vec3(.75, .85, 1.) * smoothstep(.034, .026, e1) * 2. * hide + vec3(.24, .42, 1.) * (exp(-e1 * 17.) * .9 * mix(.3, 1., hide) + .02 / (.03 + e1) * .16 * hide));
    c += v2 * (vec3(1., .93, .74) * smoothstep(.04, .03, e2) * 2.4 * hide + vec3(1., .62, .2) * (exp(-e2 * 14.) * 1.1 * mix(.3, 1., hide) + .02 / (.03 + e2) * .24 * hide));
  }
  fin(c);
}`;


/* ── солнце, закрытое тёмным кругом. A: середина, радиус, корона; B: нить сверху, нить по кругу, самоцвет ── */
const CROWN = `
void main() {
  vec2 q = at(), d = (q - A.xy) / A.z * vec2(1, -1); float r = length(d), an = atan(d.y, d.x); vec2 e = d / max(r, .001); vec3 c = vec3(stars(q, 25.) * .5 * (1. - .6 * A.w)); float out1 = max(r - 1., 0.), edge = 1.5 / (A.z * K);
  float drift = T * .02; float wide = fbm(e * 1.5 + 3. + drift), fine = fbm(e * 9. + vec2(r * .3 - drift * 2., drift)), hair = fbm(e * 34. + r * .9 - drift);
  float reach = mix(.28, 1.15, pow(wide, 1.4)) * (.35 + .9 * A.w); float cor = exp(-out1 / reach * 2.5) * (.35 + 1.1 * pow(fine, 1.6)) * (.55 + .9 * hair) + .5 * exp(-out1 * 9.);
  float arcs = pow(sat(1. - abs(sin(an * 3. + wide * 5.)) * .8), 3.) * exp(-out1 * 1.7) * .3;
  c += smoothstep(1. - edge, 1. + edge, r) * (vec3(1., .8, .48) * (cor + arcs) * A.w * 1.25 + vec3(.18, .34, 1.) * exp(-out1 * 1.9) * .3 * (1. - .72 * A.w) + vec3(1., .6, .22) * .05 * exp(-out1 * .9) / (.16 + out1) * A.w);
  if (r < 1. + edge) { vec3 n = vec3(d, sqrt(max(0., 1. - r * r))); float rock = fbm(n.xy * 3.2 / (.6 + .5 * n.z) + 9.); c = mix(vec3(.02, .026, .05) * (.3 + .8 * rock) * (.25 + .75 * n.z), c, smoothstep(1. - edge, 1. + edge, r)); }
  float turn = fract(.25 - an / TAU), ring = exp(-pow((r - 1.004) * A.z / 1.9, 2.)), hot = step(turn, B.y); c += vec3(1., .07, .1) * (ring * 2.4 + exp(-abs(r - 1.) * 26.) * .34) * hot;
  float yy = q.y, line = abs(q.x - A.x), end = (A.y - A.z) * B.x; c += vec3(1., .07, .1) * (exp(-line * line * .55) * 2. + exp(-line * .22) * .16) * step(yy, end) * step(yy, A.y - A.z);
  if (B.z > .01) { vec2 j = d - vec2(.752, .659); float l = length(j); c += (vec3(1., .97, .9) * exp(-l * l * 170.) * 7. + vec3(1., .85, .56) * .05 / (.035 + l) + vec3(1., .9, .66) * (exp(-abs(j.x * .752 + j.y * .659) * 60. - l * 3.4) + exp(-abs(j.x * .659 - j.y * .752) * 60. - l * 3.)) * .5 * smoothstep(.98, 1.03, r)) * B.z * (.96 + .04 * sin(T * 2.)); }
  fin(c);
}`;



/** Четырнадцать раз вокруг земного шара: первый круг идёт под первыми двумя мыслями, остальные — под третьей. Число в словах сцены идёт вместе с ними. */
export const ROUNDS = 14; let told = -1;
export const rounds = (p: number): number => { const n = p < 0.56 ? cl(p / 0.5) : 1 + (ROUNDS - 1) * cl((p - 0.56) / 0.32); const k = Math.max(1, Math.floor(n + 0.001)); if (k !== told) { told = k; document.querySelectorAll("[data-rounds]").forEach((x) => { x.textContent = x.getAttribute("data-rounds")!.split("|")[k === 1 ? 0 : k < 5 ? 1 : 2].replace("#", String(k)); }); } return n; };
/** R — до двух лент сразу: которая из reels, кадр (дробный: соседние кадры смешиваются), насколько видна, идёт ли по кругу. */
export type Roll = [reel: number, frame: number, seen: number, loop?: boolean];
export type Params = { A: number[]; B?: number[]; D?: number[]; R?: (Roll | null)[] };
/** pics — свои картинки сцены (tX, tY, tZ): они приходят вместе с ней; dense — точность холста не уменьшается: на нём фотография. */
export interface Shade { key: string; frag: string; tex?: boolean; scale: number; over?: boolean; dense?: boolean; pics?: () => Promise<TexImageSource>[]; /** ленты сцены по порядку, в котором они нужны (tape.ts); в шейдере их берут reel1() и reel2(), а F говорит, насколько они уже видны */ reels?: () => string[]; set: (w: number, h: number, p: number, t: number, y?: number, room?: number) => Params }

export const SHADES: Record<"orbit" | "globe" | "dharma" | "hidden" | "name" | "voyage", Shade> = {
  ...WATERS,
  globe: { key: "earth", frag: EARTH, tex: true, scale: 2, over: true, set: (w, h, p, t, y = 0, room = h) => { const turn = sm((p - 0.06) / 0.86) * TAU; return { A: [w / 2, y + room / 2, Math.min(w, room) * 0.455, 1], B: [88.39 * DEG - turn + Math.sin(t * 0.25) * 0.03, 20 * DEG, Math.min(Math.PI + 0.3, 0.05 + 0.3 * sm(p / 0.14) + turn * 1.5), 0] }; } },
  orbit: { key: "earth", frag: EARTH, tex: true, scale: 2, set: (w, h, p, t) => { const wide = w >= 735 && window.innerWidth > window.innerHeight; return { A: [w * (wide ? 0.735 : 0.5), h * (wide ? 0.52 : 0.325), wide ? Math.min(w * 0.225, h * 0.39) : Math.min(w * 0.425, h * 0.26), 1], B: [(82 - 300 * (1 - p)) * DEG + t * 0.012, 16 * DEG, rounds(p), 2] }; } },
  dharma: { key: "earth", frag: EARTH, tex: true, scale: 1.5, set: (w, h, p, t) => { const wide = w >= 735, R = wide ? w * 0.78 : w * 1.02; const run = (k: number) => cl((k - 0.3) / 0.62) * 1.9; const one = run(cl(p / 0.44)), two = run(cl((p - 0.5) / 0.44)); return { A: [w / 2, h * (wide ? 0.34 : 0.33) + R, R, 1], B: [(74 + 12 * p) * DEG + Math.sin(t * 0.05) * 0.03, (wide ? -24 : -8) * DEG, two > 0 ? 4 + two : one, 1] }; } },
  hidden: { key: "crown", frag: CROWN, scale: 1.5, set: (w, h, p) => { const hem = cl(p / 0.3); return { A: [w / 2, h * (w >= 735 ? 0.4 : 0.36), Math.min(w * 0.2, h * 0.14), sm((p - 0.24) / 0.46)], B: [cl(hem / 0.4), cl((hem - 0.4) / 0.6), sm((p - 0.66) / 0.14), 0] }; } },
};

/* ── карты Земли: одна загрузка на страницу; города — огни, нарисованные из списка центров. Снимок раскрывается в стороне от
 *  основного потока (createImageBitmap), прокрутка его не ждёт ── */
const picture = (src: string) => new Promise<HTMLImageElement>((ok, no) => { const i = new Image(); i.decoding = "async"; i.onload = () => i.decode().then(() => ok(i), () => ok(i)); i.onerror = no; i.src = src; });
const LANDS = ["/media/earth/land.webp", "/media/earth/form.webp"] as const;
const plain = (src: string): Promise<TexImageSource> => (typeof createImageBitmap === "function" ? fetch(src).then((r) => (r.ok ? r.blob() : Promise.reject(new Error(src)))).then((x) => createImageBitmap(x, { premultiplyAlpha: "none", colorSpaceConversion: "none" }).catch(() => createImageBitmap(x))).catch(() => picture(src)) : picture(src));
function cities() {
  const c = easel(); c.width = 2048; c.height = 1024; const g = c.getContext("2d"); if (!g) return c; g.fillStyle = "rgb(0,0,0)"; g.fillRect(0, 0, 2048, 1024); g.globalCompositeOperation = "lighter";
  const raw = atob(CITIES); const u16 = (k: number) => raw.charCodeAt(k) | (raw.charCodeAt(k + 1) << 8);
  for (let k = 0; k + 3 < raw.length; k += 4) { const la = u16(k) / 2 - 90, lo = u16(k + 2) / 2 - 180; const x = ((lo + 180) / 360) * 2048, y = ((90 - la) / 180) * 1024; g.save(); g.translate(x, y); g.scale(1 / Math.max(0.2, Math.cos(la * DEG)), 1);   // красный — сама точка, зелёный — её мягкое сияние: огни рядом не сливаются в пятно
    for (const [R, c0, a0] of [[3.4, "255,0,0", 1], [15, "0,255,0", 0.3]] as [number, string, number][]) { const f = g.createRadialGradient(0, 0, 0, 0, 0, R); f.addColorStop(0, `rgba(${c0},${a0})`); f.addColorStop(0.35, `rgba(${c0},${a0 * 0.55})`); f.addColorStop(0.65, `rgba(${c0},${a0 * 0.14})`); f.addColorStop(1, `rgba(${c0},0)`); g.fillStyle = f; g.fillRect(-R, -R, R * 2, R * 2); }
    g.restore(); }
  return c;
}
/** Мастерская видеопроцессора — одна на всю страницу. Слово владельца 28.12.2026: «На макбуке презентация зависает»: раньше
 *  каждая сцена у экрана заводила свой холст и собирала шейдер посреди листания, и страница ждала до полусекунды. Теперь шейдеры
 *  собираются один раз, пока открыт первый экран, снимки Земли ложатся в видеопамять по одному, а сцены передают холст друг другу. */
/** area — часть холста (снизу слева), на которой стоит сцена; fix — холст в размер экрана, один на все сцены широкого экрана. */
export interface Studio { canvas: HTMLCanvasElement; prime: () => void; fix: () => boolean; area: (w: number, h: number) => void; want: (s: Shade, early?: boolean) => void; ready: (s: Shade) => boolean; dead: (s?: Shade) => boolean; on: (f: () => void) => () => void; paint: (s: Shade, w: number, h: number, p: number, t: number, y?: number, room?: number, grow?: number) => void; free: () => void; count: () => Record<string, unknown> }
/** Одна лента в видеопамяти: два соседних кадра и какие они; seen — как давно она показана. */
interface Spool { tape: Tape; tex: WebGLTexture[]; idx: [number, number]; mix: number; seen: number; last: number }
interface Kit { spools?: Spool[]; F?: WebGLUniformLocation | null; pr: WebGLProgram; f: WebGLShader; built: boolean; tex: boolean; own?: WebGLTexture[]; wait: number; at?: number; cold?: boolean; early?: boolean; D?: WebGLUniformLocation | null; S?: WebGLUniformLocation | null; K?: WebGLUniformLocation | null; P?: WebGLUniformLocation | null; T?: WebGLUniformLocation | null; A?: WebGLUniformLocation | null; B?: WebGLUniformLocation | null }
let shop: Studio | null | undefined;
export function studio(): Studio | null {
  if (shop !== undefined) return shop; const canvas = easel(); canvas.width = canvas.height = 1; canvas.setAttribute("aria-hidden", "true");
  const g = canvas.getContext("webgl2", { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: "high-performance" }); if (!g) return (shop = null);
  const kits = new Map<string, Kit>(), lost = new Set<string>(), ears = new Set<() => void>(); let gone = false, maps = 0, asked = false, pics: Promise<TexImageSource>[] | null = null, using: Kit | null = null; const side = g.getExtension("KHR_parallel_shader_compile") as { COMPLETION_STATUS_KHR: number } | null;
  let aw = 1, ah = 1, fixed = "";
  /** Кадр в точку, в стороне от холста: видеопроцессор берёт картинки в работу сейчас, пока сцена далеко, а не в первый её кадр посреди листания. */
  let dot: WebGLFramebuffer | null = null; const touch = (pr: WebGLProgram) => {
    if (!dot) { dot = g.createFramebuffer(); const t = g.createTexture(); g.activeTexture(g.TEXTURE10); g.bindTexture(g.TEXTURE_2D, t); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, 1, 1, 0, g.RGBA, g.UNSIGNED_BYTE, null); g.bindFramebuffer(g.FRAMEBUFFER, dot); g.framebufferTexture2D(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0, g.TEXTURE_2D, t, 0); }
    g.bindFramebuffer(g.FRAMEBUFFER, dot); g.useProgram(pr); using = null; g.viewport(0, 0, 1, 1); g.drawArrays(g.TRIANGLES, 0, 3); g.bindFramebuffer(g.FRAMEBUFFER, null); g.flush();
  };
  const tell = () => ears.forEach((f) => f()), fail = () => { if (gone) return; gone = true; tell(); };
  canvas.addEventListener("webglcontextlost", (e) => { e.preventDefault(); fail(); });
  const make = (type: number, src: string) => { const x = g.createShader(type)!; g.shaderSource(x, src); g.compileShader(x); return x; };
  const lay = (im: TexImageSource, i: number) => { g.activeTexture(g.TEXTURE0 + i); g.bindTexture(g.TEXTURE_2D, g.createTexture()); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, im); g.generateMipmap(g.TEXTURE_2D); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_S, g.REPEAT); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR_MIPMAP_LINEAR); if (typeof ImageBitmap !== "undefined" && im instanceof ImageBitmap) im.close(); maps++; if (maps === 3) { for (const k of kits.values()) if (k.tex && k.built) touch(k.pr); tell(); } };
  const load = () => { if (!pics) { pics = LANDS.map(plain); pics.forEach((x) => { x.catch(() => { /* ответ ждёт earth */ }); }); } return pics; };
  const earth = async () => {   // только когда шейдер уже собран: иначе загрузка снимка стоит в очереди за ним, а вместе с ней и страница
    if (asked) return; asked = true; const rest = () => new Promise((ok) => { setTimeout(ok, 90); }); try { for (const [i, x] of load().entries()) { const im = await x; await rest(); if (gone) return; lay(im, i); } await rest(); const c = cities(); await rest(); if (!gone) lay(c, 2); } catch { fail(); }
  };
  /** Картинки сцены ложатся в видеопамять по одной, с передышкой: страница этого не замечает. */
  const dress = async (s: Shade, kit: Kit, U: (n: string) => WebGLUniformLocation | null) => {
    try {
      kit.own = []; for (const [i, x] of s.pics!().entries()) {
        const im = await x; await new Promise((ok) => { setTimeout(ok, 60); }); if (gone) return; const t = g.createTexture(); g.activeTexture(g.TEXTURE3 + i); g.bindTexture(g.TEXTURE_2D, t); using = null; /* места заняты новой картиной: сцена на экране вернёт свои в следующем кадре, иначе в ней мелькала чужая */ g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, im); g.generateMipmap(g.TEXTURE_2D);
        for (const [k, v] of [[g.TEXTURE_WRAP_S, i === 2 ? g.REPEAT : g.CLAMP_TO_EDGE], [g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE], [g.TEXTURE_MIN_FILTER, i === 2 ? g.LINEAR : g.LINEAR_MIPMAP_LINEAR]]) g.texParameteri(g.TEXTURE_2D, k, v);
        if (typeof ImageBitmap !== "undefined" && im instanceof ImageBitmap) im.close(); kit.own.push(t);
      }
      g.useProgram(kit.pr); using = null; ["tX", "tY", "tZ"].forEach((n, i) => g.uniform1i(U(n), 3 + i)); ["tP", "tQ", "tU", "tV"].forEach((n, i) => g.uniform1i(U(n), 6 + i)); kit.wait = 0; touch(kit.pr); kit.at = performance.now(); spareRoom(kit); tell(); void wind(s, kit);
    } catch { kit.wait = 2; lost.add(s.key); tell(); }
  };
  /** Ленты сцены: файлы приходят один за другим, пока сцена ещё далеко. Каждая держит в видеопамяти два соседних кадра. */
  const wind = async (s: Shade, kit: Kit) => { if (!s.reels || !taped() || kit.spools?.length) return; kit.spools = s.reels().map((x) => ({ tape: tape(x), tex: [], idx: [-1, -1], mix: 0, seen: 0, last: 0 })); const first = s.set(window.innerWidth, window.innerHeight, 0, 0).R?.[0];
    for (const [k, x] of kit.spools.entries()) {
      if (gone || kit.cold) return; await x.tape.load(); if (first?.[0] !== k) continue;
      for (let n = 0; n < 24 && !x.tex[0] && !x.seen && !gone && !kit.cold && x.tape.count(); n++) { thread(kit, first, 6, 0); if (x.tex[0]) x.seen = 1; else await new Promise((ok) => { setTimeout(ok, 50); }); }   // первый кадр лежит готовым ещё до сцены: иначе она входит картиной и только потом становится бутоном
    }
  };
  const unwind = (kit: Kit) => { kit.spools?.forEach((x) => { x.tape.rest(); x.tex.forEach((t) => g.deleteTexture(t)); }); kit.spools = undefined; };
  /** Кадр ленты на свои места: i и i + 1. Пока нужного нет, стоит прежний. Отдаёт долю следующего и видимость. */
  const thread = (kit: Kit, roll: Roll | null | undefined, unit: number, now: number): [number, number] => {
    const x = roll && kit.spools?.[roll[0]], n = x ? x.tape.count() : 0; if (!roll || !x || !n) return [0, 0]; const loop = !!roll[3], f = loop ? ((roll[1] % n) + n) % n : cl(roll[1], 0, n - 1), i = Math.floor(f), j = loop ? (i + 1) % n : Math.min(n - 1, i + 1); x.tape.aim(i, loop);
    const put = (k: number, spot: 0 | 1) => { const im = x.tape.frame(k); if (!im) return false; const first = !x.tex[spot]; if (first) x.tex[spot] = g.createTexture()!; g.activeTexture(g.TEXTURE0 + unit + spot); g.bindTexture(g.TEXTURE_2D, x.tex[spot]); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, im); if (first) for (const [a, b] of [[g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE], [g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE], [g.TEXTURE_MIN_FILTER, g.LINEAR]]) g.texParameteri(g.TEXTURE_2D, a, b); x.idx[spot] = k; return true; };
    if (x.idx[0] !== i && x.idx[1] !== i) put(i, x.idx[0] === j ? 1 : 0); const a = x.idx[0] === i ? 0 : x.idx[1] === i ? 1 : -1;
    if (a >= 0) { const b = (1 - a) as 0 | 1, ok = i === j || x.idx[b] === j || put(j, b); x.mix = ok && i !== j ? (a ? 1 - (f - i) : f - i) : a; }
    if (!x.tex[0] && !x.tex[1]) return [0, 0]; const other = x.tex[0] ?? x.tex[1]; for (const k of [0, 1]) { g.activeTexture(g.TEXTURE0 + unit + k); g.bindTexture(g.TEXTURE_2D, x.tex[k] ?? other); }
    if (now) { x.seen = now - x.last > 1 ? (x.seen ? 1 : 0.02) : Math.min(1, x.seen + (now - x.last) / 0.5); x.last = now; } return [x.mix, x.seen * roll[2]];   // первый раз лента проступает из картины за полсекунды
  };
  /** Картины далёких сцен уходят из видеопамяти: на телефоне держатся две последние, на Маке четыре. Вернулся читатель — они лягут снова, за четыре экрана до сцены. */
  const spareRoom = (mine: Kit) => { const held = [...kits.values()].filter((k) => k !== mine && k !== using && k.own?.length && !k.wait).sort((x, y) => (x.at ?? 0) - (y.at ?? 0)); while (held.length > (window.innerWidth < 735 ? 1 : 3)) { const k = held.shift()!; k.own!.forEach((x) => g.deleteTexture(x)); unwind(k); k.own = []; k.wait = 1; k.cold = true; } };
  /** early — только собрать шейдер, пока открыт первый экран; картинки сцены придут, когда она будет близко. Сборка посреди листания держала страницу на Маке до 0,1 с. */
  const want = (s: Shade, early = false) => {
    if (gone) return; if (s.tex) load(); const had = kits.get(s.key); if (had) { if (early) return; had.early = false; if (had.cold && s.pics) { had.cold = false; const pr = had.pr; void dress(s, had, (n) => g.getUniformLocation(pr, n)); } return; }
    const pr = g.createProgram(), v = make(g.VERTEX_SHADER, "#version 300 es\nvoid main() { vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2); gl_Position = vec4(p * 2. - 1., 0., 1.); }"), f = make(g.FRAGMENT_SHADER, HEAD + s.frag); if (!pr) { fail(); return; } g.attachShader(pr, v); g.attachShader(pr, f); g.linkProgram(pr); g.flush(); const kit: Kit = { pr, f, built: false, tex: !!s.tex, wait: s.pics ? 1 : 0, early }; kits.set(s.key, kit);
    const wait = () => {   // первый вопрос видеопроцессору — не сразу: любой ответ страница ждёт стоя
      if (gone) return; if (side && !g.getProgramParameter(pr, side.COMPLETION_STATUS_KHR)) { setTimeout(wait, 120); return; }
      if (!g.getProgramParameter(pr, g.LINK_STATUS)) { if (!g.isContextLost()) console.warn("shade", s.key, g.getShaderInfoLog(f)); fail(); return; }
      const U = (n: string) => g.getUniformLocation(pr, n); Object.assign(kit, { S: U("S"), K: U("K"), P: U("P"), T: U("T"), A: U("A"), B: U("B"), D: U("D"), F: U("F") }); if (s.pics) { if (kit.early) kit.cold = true; else void dress(s, kit, U); } g.useProgram(pr); using = kit; if (s.tex) ["tL", "tF", "tC"].forEach((n, i) => g.uniform1i(U(n), i)); g.viewport(0, 0, 1, 1); g.drawArrays(g.TRIANGLES, 0, 3); kit.built = true; if (s.tex) void earth(); tell();   // один кадр в точку: первый настоящий уже ничего не собирает
    };
    setTimeout(wait, 900);
  };
  return (shop = {
    canvas, want, prime: () => { void speck((f) => { if (gone) return; const t = g.createTexture(); g.activeTexture(g.TEXTURE9); g.bindTexture(g.TEXTURE_2D, t); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, f); g.deleteTexture(t); }); }, area: (w, h) => { aw = w; ah = h; },
    fix: () => { const w = window.innerWidth, h = window.innerHeight; if (w < 1069) return false; const k = `${w}x${h}`; if (k !== fixed) { fixed = k; const d = Math.min(window.devicePixelRatio || 1, Math.sqrt(2.4e6 / (w * h))); canvas.width = Math.round(w * d); canvas.height = Math.round(h * d); } return true; },
    dead: (s) => gone || (!!s && lost.has(s.key)), ready: (s) => { const k = kits.get(s.key); return !gone && !!k?.built && (!k.tex || maps === 3) && !k.wait; }, on: (f) => { ears.add(f); return () => { ears.delete(f); }; },
    paint: (s, w, h, p, t, y, room, grow = 1) => { const k = kits.get(s.key); if (!k?.built || gone) return; const m = s.set(w, s.over ? h : h * grow, p, t, y, (room ?? h) * grow); k.at = t * 1000; if (using !== k) { g.useProgram(k.pr); using = k; k.own?.forEach((x, i) => { g.activeTexture(g.TEXTURE3 + i); g.bindTexture(g.TEXTURE_2D, x); }); } g.viewport(0, 0, aw, ah); g.uniform2f(k.S!, w, h); g.uniform1f(k.K!, ah / h); g.uniform1f(k.P!, p); g.uniform1f(k.T!, t % 900); g.uniform4fv(k.A!, m.A.concat([0, 0, 0, 0]).slice(0, 4)); g.uniform4fv(k.B!, (m.B ?? []).concat([0, 0, 0, 0]).slice(0, 4)); if (m.D && k.D) g.uniform4fv(k.D, m.D); if (k.F) g.uniform4fv(k.F, [...thread(k, m.R?.[0], 6, t), ...thread(k, m.R?.[1], 8, t)]); g.drawArrays(g.TRIANGLES, 0, 3); },
    count: () => ({ lost: gone, scenes: [...kits].filter(([, k]) => k.built).map(([n]) => n), waiting: [...kits].filter(([, k]) => !k.built || k.wait).map(([n]) => n), textures: maps + [...kits.values()].reduce((n, k) => n + (k.own?.length ?? 0), 0) }),
    free: () => { gone = true; ears.clear(); canvas.remove(); g.getExtension("WEBGL_lose_context")?.loseContext(); shop = undefined; },
  });
}
report(() => ({ contexts: shop ? 1 : 0, ...shop?.count() }));
/** Собрать всё заранее, пока открыт первый экран: сборка идёт в стороне от кадров (KHR_parallel_shader_compile), ответа никто не ждёт стоя.
 *  Холст сразу встаёт в свой полный размер и больше его не меняет: смена размера заставляла страницу ждать весь видеопроцессор, на Маке по две десятых секунды у каждой сцены. */
export const warmShades = (all: boolean) => {
  const s = studio(); if (!s) return () => { /* нечего собирать */ }; const list = [SHADES.hidden, ...(all ? [SHADES.globe] : []), SHADES.voyage, ...(all ? [SHADES.name] : [])]; let at = 0;
  if (all) s.fix(); const next = () => { const x = list.shift(); if (!x) { s.prime(); return; } s.want(x); at = window.setTimeout(next, 160); }; next(); return () => clearTimeout(at);
};

/** Земля для путешествия души: готовый диск из тех же снимков, посчитанный один раз. */
const globes = new Map<number, HTMLCanvasElement>(); let asked = false;
export function globe(lon: number, lat: number): HTMLCanvasElement | null {
  const key = Math.round(lon * 10); const have = globes.get(key); if (have) return have; if (asked) return null; asked = true;
  picture(LANDS[0]).then((land) => {
    const W = 1024, H = 512, src = easel(); src.width = W; src.height = H; const q = src.getContext("2d", { willReadFrequently: true }); if (!q) return; q.drawImage(land, 0, 0, W, H); const d = q.getImageData(0, 0, W, H).data;
    const N = 560, out = easel(); out.width = out.height = N; const g = out.getContext("2d"); if (!g) return; const im = g.createImageData(N, N), o = im.data; const c0 = Math.cos(lon * DEG), s0 = Math.sin(lon * DEG), c1 = Math.cos(lat * DEG), s1 = Math.sin(lat * DEG), M = N / 2, R = M - 1;
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const a = (x + 0.5 - M) / R, b = -(y + 0.5 - M) / R, r2 = a * a + b * b; if (r2 > 1.02) continue; const z = Math.sqrt(Math.max(0, 1 - r2)); const wy = b * c1 + z * s1, zz = z * c1 - b * s1, wx = zz * c0 - a * s0, wz = zz * s0 + a * c0;
      const u = (Math.atan2(wz, wx) / TAU + 0.5) * W, v = (0.5 - Math.asin(cl(wy, -1, 1)) / Math.PI) * H; const i = ((Math.min(H - 1, v) | 0) * W + (Math.min(W - 1, u) | 0)) * 4, k = (y * N + x) * 4;
      const sun = a * -0.52 + b * 0.5 + z * 0.69, lum = 0.1 + 1.12 * sm((sun + 0.14) / 0.8), rim = Math.pow(1 - z, 3) * (0.25 + 0.75 * sm(sun + 0.5));
      o[k] = d[i] * lum + 90 * rim; o[k + 1] = d[i + 1] * lum + 150 * rim; o[k + 2] = (d[i + 2] + 14) * lum + 255 * rim; o[k + 3] = 255 * cl((1 - Math.sqrt(r2)) * R + 0.5);
    }
    g.putImageData(im, 0, 0); globes.set(key, out);
  }).catch(() => { /* снимок не пришёл — Земля останется из точек */ });
  return null;
}

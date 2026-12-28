/**
 * Живая графика видеопроцессора: настоящая Земля, вода, корона солнца, холм и капля.
 *
 * Слово владельца 28.12.2026: «Все визуализации и анимации мне нравятся, делай их еще более профессиональными и
 * реалистичными как команда apple». Каждая сцена — один прямоугольник и один шейдер: телефон считает его видеопроцессором,
 * основной поток свободен. Нет WebGL2 или шейдер не собрался — сцену рисует прежний холст (Canvas в stage.tsx).
 * Земля — снимки NASA (Blue Marble, рельеф и маска воды), общественное достояние. Божеств и личностей здесь нет.
 */
import { CITIES } from "./globeData";

const TAU = Math.PI * 2, DEG = Math.PI / 180;
const cl = (x: number, a = 0, b = 1) => (x < a ? a : x > b ? b : x);
const sm = (x: number) => { const k = cl(x); return k * k * (3 - 2 * k); };

/* ── общее для всех шейдеров: точка экрана в пикселях страницы, шум, свет и мягкая плёнка ── */
const HEAD = `#version 300 es
precision highp float; uniform vec2 S; uniform float K, P, T; uniform vec4 A, B; uniform sampler2D tL, tF, tC; out vec4 o;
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

/* ── Земля. A — середина, радиус и сила края; B — долгота и широта к зрителю, ход света, вид: 0 — имя по городам, 1 — дхарма, 2 — просто Земля ── */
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
    float rim = pow(1. - n.z, 3.2); k += air * rim * ((name ? .34 : .16) + .95 * smoothstep(-.5, .7, dot(n, L))) * A.w; c = mix(k, c, smoothstep(1. - px, 1. + px, r));
  }
  if (r > 1.) { float z = (r - 1.) * (A.z > S.x * .7 ? 20. : 12.); float s = (name ? .4 : .22) + .9 * smoothstep(-.6, .8, dot(vec3(d / r, 0), L)); c += air * (exp(-z * 1.7) * .55 + exp(-z * .5) * .1) * s * A.w; }
  if (B.w > .5 && B.w < 1.5) {   // свет уходит за край Земли: сперва синий, потом золотой
    vec2 s1 = A.xy + vec2(-.3, -.954) * A.z, s2 = A.xy + vec2(.3, -.954) * A.z; float k1 = P / .44, k2 = (P - .5) / .44;
    vec2 p1 = mix(vec2(s1.x, S.y * .1), s1 + vec2(0, A.z * .05), sm(k1 / .36)), p2 = mix(vec2(s2.x, S.y * .1), s2 + vec2(0, A.z * .05), sm(k2 / .36)); float hide = smoothstep(1. - px, 1. + px, r);
    float e1 = length(q - p1) / S.x, e2 = length(q - p2) / S.x; float v1 = sat(k1 / .06) * (1. - smoothstep(.3, .5, k1)), v2 = sat(k2 / .06) * (1. - smoothstep(.34, .6, k2));
    c += v1 * (vec3(.75, .85, 1.) * smoothstep(.034, .026, e1) * 2. * hide + vec3(.24, .42, 1.) * (exp(-e1 * 17.) * .9 * mix(.3, 1., hide) + .02 / (.03 + e1) * .16 * hide));
    c += v2 * (vec3(1., .93, .74) * smoothstep(.04, .03, e2) * 2.4 * hide + vec3(1., .62, .2) * (exp(-e2 * 14.) * 1.1 * mix(.3, 1., hide) + .02 / (.03 + e2) * .24 * hide));
  }
  fin(c);
}`;

/* ── вода. A: высота горизонта, волнение, гребень, его даль; B: встреча, смешение, вид (0 — золотая волна, 1 — два океана) ── */
const SEA = `
float swell(vec2 p, int n) { float f = 1., a = 1., s = 0., w = 0., g = 0.; for (int i = 0; i < 12; i++) { if (i >= n) break; vec2 d = vec2(sin(g), cos(g)); float x = dot(d, p) * f + T * (.7 + .55 * sqrt(f)); float e = exp(sin(x) - 1.), k = e * cos(x); p -= d * k * a * .3; s += e * a; w += a; a *= .81; f *= 1.23; g += 2.399; } return s / w; }
float lift(vec2 p) { float x = p.x / (1.1 + .22 * p.y); if (B.z < .5) { float z = p.y - A.w - .1 * x * x + .22 * sin(p.x * .7 + T * .3); return A.z * exp(-z * z / (z > 0. ? 1.5 : .5)) * (1. - .22 * x * x); } return A.z * exp(-x * x * 6.) * (.75 + .25 * sin(p.y * 1.7 - T * 1.1)); }
float top(vec2 p, int n) { return A.y * swell(p * (B.z < .5 ? 2.1 : 2.5), n) + lift(p); }
float side(float x, float z) { float n = (fbm(vec2(x * 3.2 - T * .06, z * .5 + T * .1)) - .5); return smoothstep(-1., 1., (x + n * (.12 + 1.1 * B.y)) / (.05 + 1.1 * B.y)); }
vec3 sky(vec3 d, float k) {
  float y = max(d.y, 0.); if (B.z < .5) return vec3(.012, .008, .006) + vec3(1., .5, .13) * exp(-y * 9. - d.x * d.x * 7.) * (.16 + .34 * P) + vec3(1., .74, .38) * exp(-y * y * 190. - d.x * d.x * 120.) * 1.5 * (.4 + .6 * P);
  float c = .4 * (1. - B.x); vec3 b = vec3(.05, .17, .95) * exp(-y * 6. - pow(d.x + c, 2.) * 7.) * .42 + vec3(.62, .78, 1.) * exp(-y * y * 260. - pow(d.x + c, 2.) * 260.) * 1.5, g = vec3(1., .5, .12) * exp(-y * 6. - pow(d.x - c, 2.) * 7.) * .42 + vec3(1., .8, .46) * exp(-y * y * 230. - pow(d.x - c, 2.) * 230.) * 1.8;
  return vec3(.006, .009, .02) + mix(b, g, k) * (1. - .35 * B.y) + vec3(1., .72, .42) * exp(-y * 5. - d.x * d.x * 6.) * B.y * .3; }
void main() {
  vec2 q = at(); vec2 u = vec2(q.x - S.x * .5, S.y * A.x - q.y) / min(S.y, S.x * 1.7); vec3 d = normalize(vec3(u, .95)); float k = side(u.x, 3.); vec3 c;
  if (d.y > -.004) { c = sky(d, B.z < .5 ? 0. : side(d.x, 6.)); if (B.z > .5) c += stars(q, 24.) * .4 * smoothstep(0., .2, d.y); }
  else {
    vec3 e = vec3(0, B.z < .5 ? 1.15 + A.z * .62 : 1.75, 0); float hi = A.y + A.z, t = max(0., (e.y - hi) / -d.y), far = e.y / -d.y, dt = (far - t) / 26., was = t; float h = 0.;
    if (far > 60.) { t = min(far, 90.); }
    else { for (int i = 0; i < 26; i++) { vec3 s = e + d * t; h = top(s.xz, 5); if (s.y < h) break; was = t; t += max(dt, .012); } float lo = was, up = t; for (int i = 0; i < 4; i++) { float m = (lo + up) * .5; vec3 s = e + d * m; if (s.y < top(s.xz, 6)) up = m; else lo = m; } t = up; }
    vec3 s = e + d * t; float ep = .006 + t * .0035; float a = top(s.xz, 11); vec3 n = normalize(vec3(a - top(s.xz + vec2(ep, 0), 11), ep, a - top(s.xz + vec2(0, ep), 11))); vec2 rp = vec2(fbm(s.xz * 5. + vec2(T * .5, 0.)) - fbm(s.xz * 5. + vec2(.22 + T * .5, 0.)), fbm(s.zx * 5. - vec2(T * .42, 0.)) - fbm(s.zx * 5. + vec2(.22 - T * .42, 0.))); n = normalize(mix(n, vec3(0, 1, 0), sat(t / 46.)) + vec3(rp.x, 0., rp.y) * 1.5 * exp(-t * .16));
    float x = s.x / max(s.z, .6); k = B.z < .5 ? 1. : side(x, s.z); vec3 r = reflect(d, n); r.y = abs(r.y); float fr = .025 + .975 * pow(1. - max(dot(n, -d), 0.), 5.); float rel = sat((a - lift(s.xz)) / max(A.y, .01)), up = lift(s.xz) / max(A.z, .01);
    vec3 deep = mix(vec3(.004, .03, .16), vec3(.105, .042, .006), k), glowc = mix(vec3(.02, .24, .74), vec3(1., .47, .055), k);
    c = deep + glowc * (.05 + pow(rel, 2.4) * .5 + up * up * min(A.z, 1.) * .13) * (.45 + .55 * max(0., -d.z * n.z + .5)); c = mix(c, sky(r, k), fr); vec3 sun = normalize(vec3(B.z < .5 ? 0. : mix(-.46, .46, k) * (1. - B.x), .2, 1.)); c += mix(vec3(.6, .78, 1.), vec3(1., .84, .5), k) * pow(max(dot(r, sun), 0.), 160.) * 1.7;
    float foam = smoothstep(.6, .92, rel + .34 * up * step(.2, A.z)) * smoothstep(.4, .72, fbm(s.xz * 11. + T * .16)) * (.4 + .6 * vn(s.xz * 46.)); c += mix(vec3(.62, .78, 1.), vec3(1., .9, .68), k) * foam * .34 * exp(-t * .12);
    if (B.z > .5) { float mixd = 4. * k * (1. - k); c += vec3(1., .93, .78) * mixd * B.x * (B.y * .06 + up * .1) * (.25 + rel); float gap = smoothstep(0., .16, abs(u.x) - (1. - B.x) * .32); c *= mix(.16, 1., max(gap, sat(B.x * 1.6 - .5))); }
    vec3 hz = sky(normalize(vec3(d.x, .01, d.z)), k); c = mix(c, hz, 1. - exp(-t * t * .0016));
  }
  float foot = B.z < .5 ? 1. : smoothstep(1., .72, q.y / S.y); fin(c * (.12 + .88 * foot));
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

/* ── Говардхан: живой холм на рассвете. A: середина по высоте, мера, подъём солнца, поворот ── */
const HILL = `
float ridge(vec2 p) { float a = .5, s = 0.; for (int i = 0; i < 4; i++) { s += a * (1. - abs(2. * vn(p) - 1.)); p = mat2(1.6, 1.2, -1.2, 1.6) * p + 3.3; a *= .46; } return s; }
float land(vec2 p) { vec2 a = p - vec2(-.1, 0), b = p - vec2(.62, .12), c = p - vec2(-.78, .08); float m = .62 * exp(-dot(a * a, vec2(3.9, 5.6))) + .36 * exp(-dot(b * b, vec2(5.4, 7.))) + .3 * exp(-dot(c * c, vec2(5.4, 7.))); return m * (.66 + .5 * ridge(p * 3.1 + 1.7)) + .02 * vn(p * 9.); }
float tall(vec2 p) { float h = land(p); return h + (.012 * vn(p * 34.) + .006 * vn(p * 71.)) * smoothstep(.02, .1, h); }
vec3 dawn(vec3 d, vec3 L) { float y = max(d.y, 0.), s = max(dot(d, L), 0.); return mix(vec3(.004, .007, .018), vec3(.018, .05, .15), A.z) * (.35 + .65 * exp(-y * 1.8)) + vec3(1., .3, .07) * exp(-y * 8.) * (.03 + .34 * A.z) * (.3 + .7 * pow(s, 4.)) + vec3(1., .6, .22) * (pow(s, 60.) * .34 + pow(s, 900.) * 3.4) * A.z; }
void main() {
  vec2 q = at(), u = vec2(q.x - S.x * .5, A.x - q.y) / A.y * .92; float c1 = cos(A.w), s1 = sin(A.w); mat2 m = mat2(c1, s1, -s1, c1); vec3 d = normalize(vec3(u.x, u.y + .05, 1.75)); vec3 e = vec3(0, .3, -2.9);
  vec3 L = normalize(vec3(.22 - .12 * A.z, .05 + .115 * A.z, .8)); vec3 c = dawn(d, L) + stars(q, 24.) * .5 * (1. - A.z) * smoothstep(.0, .2, d.y); vec3 back = c;
  float t = 1.5, h = 0.; bool hit = false; for (int i = 0; i < 64; i++) { vec3 s = e + d * t; h = s.y - land(m * s.xz); if (h < .0016 * t) { hit = true; break; } t += max(h * .52, .012); if (t > 6.5 || s.y > .95) break; }
  if (hit) {
    vec3 s = e + d * t; vec2 p = m * s.xz; float ep = .004, b = tall(p); vec3 n = normalize(vec3(b - tall(p + m * vec2(ep, 0)), ep, b - tall(p + m * vec2(0, ep)))); float alt = land(p);
    float wood = smoothstep(.56, .82, n.y + .28 * fbm(p * 13.) - .1); vec3 rock = mix(vec3(.17, .12, .085), vec3(.33, .245, .16), fbm(p * 21.)), green = mix(vec3(.022, .06, .02), vec3(.09, .15, .04), vn(p * 46.)); vec3 al = mix(rock, green, wood);
    float sh = 1.; float g = .03; for (int i = 0; i < 9; i++) { vec3 z = s + L * g; sh = min(sh, 7. * (z.y - land(m * z.xz)) / g); g *= 1.55; } sh = sat(sh);
    float sun = max(dot(n, L), 0.), wrap = max(dot(n, normalize(vec3(-.5, .75, -.55))), 0.); vec3 k = al * (vec3(1., .56, .22) * sun * sh * 7. * A.z + vec3(.17, .23, .38) * (.36 + .5 * n.y) + vec3(.95, .72, .45) * wrap * (.1 + .5 * A.z)); k += vec3(1., .7, .34) * pow(1. - max(dot(n, -d), 0.), 4.) * .28 * A.z * (.4 + .6 * sh);
    float mist = exp(-s.y * 11.) * (.45 + .65 * fbm(p * 2.6 + vec2(T * .035, 0))); vec3 fog = mix(vec3(.014, .02, .04), vec3(.36, .2, .1), A.z * .8); c = mix(k, fog, sat(mist * .5 + (t - 2.) * .05)); }
  else { float low = exp(-max(d.y + .06, 0.) * 14.); c = mix(c, mix(vec3(.02, .028, .05), vec3(.34, .17, .08), A.z * .8), sat(low * .6)); }
  for (int i = 0; i < 14; i++) { float j = float(i), f = fract(T * (.07 + .05 * h1(vec2(j, 9.))) + h1(vec2(j, 2.)) * 7.), x = (h1(vec2(j, 5.)) - .5) * .95; vec2 z = u - vec2(x, .74 - f * (.44 + .16 * abs(x))); z.y *= z.y > 0. ? .32 : 1.; c += vec3(1., .86, .58) * exp(-dot(z, z) * 52000.) * 1.3 * sin(f * 3.1416) * A.z; }   // слёзы любви опускаются на камень
  c *= smoothstep(.735, .56, q.y / S.y); fin(c);
}`;

/* ── капля и три мира: вода в трёх чашах, свет переливается из одной в другую. A: полуоси чаши ── */
const DROP = `
vec3 pool(vec2 d, float r, float fill, float m, float lit) {
  vec2 e = d / max(r, .001); float front = fill * 1.14, on = smoothstep(.03, -.03, r - front) * step(.001, fill), edge = exp(-pow((r - front) / .05, 2.)) * step(.001, fill) * step(fill, .999); float w = r * 30. - T * 3.;
  float s = (cos(w) * exp(-r * 1.1) * .34 + cos(w * .53 + 1.3) * .16) * on + edge * 1.2 * clamp((r - front) * 40., -1., 1.) + (vn(d * vec2(7., 7.) + T * .35 + m * 9.) - .5) * .16; s *= smoothstep(0., .05, r); vec3 n = normalize(vec3(-e.x * s * .34, 1., -e.y * s * .34));
  vec3 v = vec3(d.x * .16, -.32, -.95); vec3 z = reflect(v, n); float fr = .04 + .96 * pow(1. - max(dot(n, -normalize(v)), 0.), 4.); vec3 night = vec3(.012, .018, .05) + vec3(.1, .15, .34) * exp(-abs(z.y) * 3.) * .45;
  vec3 gold = vec3(.52, .25, .035) * (.22 + .7 * exp(-r * r * 2.6)) + vec3(1., .74, .32) * exp(-r * r * 22.) * .8; vec3 sky = night + vec3(1., .78, .4) * lit * (pow(max(dot(normalize(z), normalize(vec3(0, .55, -.8))), 0.), 14.) * 1.5 + .1);
  vec3 c = mix(mix(vec3(.004, .008, .026), gold, on), sky, fr * .72); c += vec3(1., .9, .62) * edge * .9 + vec3(1., .88, .58) * on * pow(sat(s * 1.7), 3.) * .7; return c; }
void main() {
  vec2 q = at(); float rx = A.x, ry = A.y, cx = S.x * .5; vec3 c = vec3(stars(q, 26.) * .35); float px = 1.4 / K;
  for (int j = 2; j >= 0; j--) {   // нижний мир первым, верхний ложится поверх
    float m = float(j), cy = S.y * (.3 + .17 * m), fill = sat((P - .2 - m * .23) / .24), run = sat((P - .2 - m * .23 - .16) / .1); vec2 d = vec2((q.x - cx) / rx, (q.y - cy) / ry); float r = length(d), dx = d.x;
    c += vec3(1., .66, .24) * exp(-max(r - 1., 0.) * 5.5) * .13 * fill;
    if (abs(dx) < 1.) { float lip = cy + ry * sqrt(1. - dx * dx), y = q.y - lip; float th = rx * .035; 
      if (y > 0. && y < th) c = mix(vec3(.05, .06, .11), vec3(.75, .46, .14), fill) * (.35 + .65 * pow(sat(1. - y / th), 1.5)) * (.5 + .5 * abs(dx));
      if (j < 2 && y > 0. && run > 0.) { float len = S.y * .17 * (.94 + .12 * vn(vec2(dx * 9., m))); float f = y / len; if (f < run * 1.05) { float strand = pow(vn(vec2(dx * 62., y * .012 - T * 1.7 + m * 5.)), 2.2) * 1.5 + pow(vn(vec2(dx * 150. + 7., y * .03 - T * 3.1)), 4.) * 1.7; c += vec3(1., .72, .3) * strand * run * smoothstep(run * 1.05, run * .5, f) * .42 * sqrt(1. - dx * dx); } } }
    if (r < 1.) { float a = smoothstep(1., 1. - px / rx * 3., r); c = mix(c, pool(d, r, fill, m, max(fill, sat(P * 5. - .4) * step(m, .5))), a); }
    c += mix(vec3(.24, .3, .5), vec3(1., .82, .48), fill) * exp(-pow((r - 1.) * ry / 1.1, 2.)) * (.35 + .4 * smoothstep(-1., 1., d.y));
  }
  float f = sat(P / .2); float y = mix(S.y * .08, S.y * .3, f * f); if (f < 1.) {   // капля: округлая, мягко вытянутая, с бликом и светом внутри
    float R = rx * .062; vec2 d = (q - vec2(cx, y)) / R; float v = d.y < 0. ? d.y / 1.75 : d.y, half1 = sqrt(max(0., 1. - v * v)) * (d.y < 0. ? 1. - .55 * v * v : 1.), g = abs(d.x) / max(half1, .001), l = length(d); c += vec3(1., .62, .2) * exp(-l * .42) * .3;
    if (abs(v) < 1.) { float a = smoothstep(1., 1. - 2. / (R * K * max(half1, .2)), g), z = sqrt(max(0., 1. - min(g, 1.) * min(g, 1.))) * half1; vec3 k = mix(vec3(1., .5, .08) * .4, vec3(1., .8, .4), pow(z, 1.6)) * (.4 + .75 * smoothstep(-.7, .9, d.y)) + vec3(1., .9, .66) * pow(sat(1. - z), 3.) * .5; k += vec3(1.) * exp(-dot(d - vec2(-.34, -.35), d - vec2(-.34, -.35)) * 16.) * 1.9 + vec3(1., .86, .5) * exp(-dot(d - vec2(.26, .52), d - vec2(.26, .52)) * 9.) * .7; c = mix(c, k, a); } }
  else { float s = (P - .2) * 9.; vec2 d = (q - vec2(cx, S.y * .3)); c += vec3(1., .85, .5) * exp(-dot(d, d) / (rx * rx) * 60.) * .7 * exp(-s * .3); }
  fin(c);
}`;

/* ── полёт души сквозь миры. A и B — ближний мир и тот, что впереди: середина, радиус, какой это мир; ход полёта считается из P ── */
const FLY = `
float n3(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); vec2 a = i.xy + i.z * vec2(37., 17.), b = a + vec2(37., 17.); return mix(mix(mix(h1(a), h1(a + vec2(1, 0)), f.x), mix(h1(a + vec2(0, 1)), h1(a + vec2(1, 1)), f.x), f.y), mix(mix(h1(b), h1(b + vec2(1, 0)), f.x), mix(h1(b + vec2(0, 1)), h1(b + vec2(1, 1)), f.x), f.y), f.z); }
float f3(vec3 p) { float a = .5, s = 0.; for (int i = 0; i < 5; i++) { s += a * n3(p); p = p.yzx * 2.03 + 5.3; a *= .5; } return s; }
float lamps(vec3 w, float n) { vec3 g = w * n, i = floor(g), f = fract(g) - .5; float r = h1(i.xy + i.z * vec2(7.3, 3.1)); vec3 d = f - (vec3(h1(i.yz + 3.), h1(i.zx + 9.), h1(i.xy + 15.)) - .5) * .6; return step(.42, r) * exp(-dot(d, d) * 42.) * (.6 + .4 * sin(T * (1. + r * 2.) + r * 40.)); }
float rush(vec2 q, vec2 c, float n, float run, float big) { float s = 0.; for (int l = 0; l < 4; l++) { float z = fract(float(l) * .25 + run), k = mix(3.4, .22, z); vec2 g = (q - c) * k / n + float(l) * 31.7, i = floor(g), f = fract(g) - .5; float r = h1(i + 3.); vec2 d = (f - (vec2(h1(i + 11.), h1(i + 23.)) - .5) * .66) * n / k; float w = big * mix(.35, 1.5, z * z); s += step(.6, r) * (r - .5) * 2. * sin(z * 3.14159) * exp(-dot(d, d) / (w * w)); } return s; }
/* скопление вселенных: прозрачные шары, внутри каждого мерцает свой мир */
vec3 eggs(vec2 q, vec2 c, float run) { vec3 s = vec3(0); for (int l = 0; l < 3; l++) { float z = fract(float(l) / 3. + run), k = mix(2.2, .4, z); vec2 g = (q - c) * k / 120. + float(l) * 17.3, i = floor(g), f = fract(g) - .5; float r = h1(i + 5.); if (r < .45) continue; vec2 d = f - (vec2(h1(i + 11.), h1(i + 23.)) - .5) * .36; float R = .16 + .13 * h1(i + 41.), e = length(d) / R; if (e > 1.6) continue; float a = sin(z * 3.14159) * .9; vec3 tint = mix(vec3(.5, .66, 1.), vec3(1., .74, .4), step(.72, r)); float rim = smoothstep(.55, 1., e) * smoothstep(1.03, .98, e); s += a * tint * (rim * .75 + exp(-max(e - 1., 0.) * 9.) * step(1., e) * .3 + step(e, 1.) * (.06 + .32 * exp(-e * e * 7.)) + smoothstep(.2, 0., length(d / R - vec2(-.42, -.48))) * .7); } return s; }
/* семь оболочек: земля, вода, огонь, воздух, эфир, совокупная энергия, ложное эго */
vec3 shell(int i, vec2 u, float x) { float n = fbm(u * 9. + float(i) * 13.), m = fbm(u * 26. + n * 3. + T * .05 * float(i)); if (i == 0) return mix(vec3(.1, .055, .03), vec3(.5, .3, .15), m * n * 2.2); if (i == 1) return mix(vec3(.01, .1, .3), vec3(.3, .75, .95), pow(m, 2.2) * 1.8); if (i == 2) return mix(vec3(.4, .05, .01), vec3(1.6, .8, .16), pow(m, 2.) * 2.3); if (i == 3) return mix(vec3(.2, .28, .36), vec3(.85, .93, 1.), n * m * 1.9); if (i == 4) return mix(vec3(.05, .04, .2), vec3(.45, .35, 1.), pow(n, 2.) * 2.) ; if (i == 5) return mix(vec3(.3, .16, .05), vec3(1.2, .85, .4), pow(m, 3.) * 3.); return mix(vec3(.08, .07, .1), vec3(.72, .62, .75), n * m); }
void put(inout vec3 c, vec2 q, vec4 b) {
  int k = int(b.w + .5); if (b.w < -.5 || b.z < .5) return; vec2 d = (q - b.xy) / b.z * vec2(1, -1); float r = length(d), px = 1.5 / (b.z * K);
  if (k == 2) {   // Шишумара: звёзды и планеты вращаются вокруг одной оси, вокруг Полярной звезды
    vec2 e = vec2(d.x * .92 + d.y * .26, (d.y * .92 - d.x * .26) * 1.55); float l = length(e), a = atan(e.y, e.x) / TAU + .5; if (l < 2.6) { float show = smoothstep(2.5, 1.2, l); for (int j = 0; j < 2; j++) { float n = j == 0 ? 15. : 34., i = floor(l * n), f = fract(l * n) - .5, h = h1(vec2(i, 7. + float(j))); float u = fract(a * (2. + floor(h * 3.)) + h * 9. - T * (.012 + .02 * h) / (.3 + l * .5) - P * 2.); float w = abs(f) * (j == 0 ? 7. : 4.); c += show * mix(vec3(.55, .68, 1.), vec3(1., .82, .5), h1(vec2(i, 3.))) * (exp(-(1. - u) * 9.) * .6 * exp(-w * w * 1.6) + exp(-(1. - u) * (1. - u) * 9e3 * l * l) * 2.2 * exp(-w * w * .55)); }
      c += vec3(.24, .3, .62) * pow(fbm(vec2(l * 5. - a * 6., a * 11.) + 3.), 3.) * 1.6 * show * smoothstep(.0, .5, l); }
    c += vec3(1., .95, .82) * (.012 / (.01 + l * l * 1.4)) * .5 + vec3(1., .9, .7) * exp(-abs(d.x + d.y * .28) * 160.) * exp(-abs(d.y) * 1.8) * .5; return;
  }
  vec3 sea, land, top, air; float wet = .5, cl0 = .5, lamp = 0., self = 0., full = 1.; vec3 L = normalize(vec3(-.62, .55, .56));
  if (k == 0) { sea = land = top = vec3(0); air = vec3(.2, .45, 1.); }
  else if (k == 1) { sea = land = top = vec3(0); air = vec3(1., .42, .1); }
  else if (k == 3) { sea = vec3(.01, .11, .13); land = vec3(.04, .2, .07); top = vec3(.42, .36, .2); air = vec3(.25, .95, .75); lamp = 1.3; }
  else if (k == 4) { sea = vec3(.72, .42, .3); land = vec3(1., .74, .5); top = vec3(1., .94, .86); air = vec3(1., .8, .62); self = .42; cl0 = .35; lamp = .7; }
  else if (k == 8) { sea = vec3(.05, .1, .24); land = vec3(.42, .54, .78); top = vec3(1., 1.02, 1.08); air = vec3(.5, .68, 1.); wet = .4; L = normalize(vec3(.78, .5, -.1)); lamp = .25; self = .05; }
  else if (k == 9) { sea = vec3(.5, .17, .035); land = vec3(1., .47, .11); top = vec3(1.1, .84, .5); air = vec3(1., .6, .24); self = .62; cl0 = .3; lamp = 2.2; }
  else if (k == 10) { sea = vec3(.03, .2, .26); land = vec3(.16, .34, .07); top = vec3(.95, .66, .26); air = vec3(1., .74, .4); self = .3; lamp = 2.4; }
  else if (k == 11) { sea = vec3(.01, .12, .46); land = vec3(.6, .44, .14); top = vec3(1., .82, .45); air = vec3(.36, .62, 1.); self = .22; wet = .57; lamp = 2.6; }
  else { air = vec3(1., .82, .5); full = 0.; }
  if (r > 1. - px && full > .5) {   // воздух и сияние вокруг
    float z = (r - 1.) * 7., s = self > .3 ? 1. : .3 + .8 * smoothstep(-.7, .8, dot(vec3(d / max(r, .01), 0), L)); if (k == 1) { float a = atan(d.y, d.x); float fl = fbm(vec2(a * 3.2 + 9., r * 2.2 - T * .5)) + .55 * fbm(vec2(a * 8., r * 5. - T * .9)); c += vec3(1.5, .5, .09) * smoothstep(.0, 1., fl * 1.5 - (r - 1.) * 2.4 - .18) * exp(-(r - 1.) * 2.7) * 1.5 + vec3(1., .3, .05) * exp(-(r - 1.) * 2.2) * .5; }
    else c += air * (exp(-z * 2.6) * .75 + exp(-z * .62) * .16 * (1. + self * 2.)) * s;
    if (k == 4) { float a = atan(d.y, d.x) + T * .02, pt = abs(sin(a * 4.)); for (int j = 0; j < 3; j++) { float e = 1.24 + float(j) * .3 + .22 * pow(abs(sin(a * 4. + float(j) * .78)), .8); c += vec3(1., .72, .66) * exp(-abs(r - e) * 22.) * (.09 - .02 * float(j)) + vec3(1., .6, .5) * smoothstep(e - .42, e, r) * smoothstep(e + .02, e - .02, r) * (.2 - .05 * float(j)); } }
  }
  if (r < 1. + px && full > .5) {
    vec3 n = vec3(d, sqrt(max(0., 1. - r * r))); float t = T * (k == 1 ? .03 : .035) + float(k) * 1.7, co = cos(t), si = sin(t); vec3 tl = vec3(n.x * .95 + n.y * .3, n.y * .95 - n.x * .3, n.z); vec3 w = vec3(tl.x * co - tl.z * si, tl.y, tl.x * si + tl.z * co); vec3 x; float sun = dot(n, L);
    if (k == 0) { vec3 g = vec3(n.x, n.y * .94 + n.z * -.34 * -1., n.z * .94 - n.y * .34); float lo = atan(g.x, g.z) + 1.42 + T * .02 + P * 1.6, la = asin(clamp(g.y, -1., 1.)); vec2 u = vec2(lo / TAU + .5, .5 - la / 3.14159); x = textureLod(tL, u, 0.).rgb; x *= x; float wt = textureLod(tF, vec2(fract(u.x), .5 + clamp(u.y, .004, .996) * .5), 0.).r; x += wt * vec3(.002, .014, .05); float cd = smoothstep(.5, .84, fbm(vec2(lo * 2.4, la * 4.2) + fbm(vec2(lo, la) * 5. + 3.) * 1.5 + T * .004)); x = mix(x, vec3(.7, .74, .8), cd * .5); x = x * (.04 + 1.35 * smoothstep(-.12, .55, sun)) + pow(max(dot(n, normalize(L + vec3(0, 0, 1))), 0.), 50.) * wt * vec3(.6, .5, .36); }
    else if (k == 1) { float a = f3(w * 3.2 + f3(w * 6. + T * .05) * 1.5 + T * .03), g = f3(w * 15. - T * .06); x = mix(vec3(.55, .07, .01), vec3(1.7, .72, .12), smoothstep(.3, .72, a * .75 + g * .35)); x += vec3(2., 1.5, .6) * pow(smoothstep(.5, .86, a * .8 + g * .3), 2.) * 1.4; x *= .55 + .6 * n.z; x += vec3(1.4, .5, .1) * pow(1. - n.z, 3.); }
    else { float hi = f3(w * 2.6 + float(k) * 9.), up = f3((w + vec3(L.x * co - L.z * si, L.y, L.x * si + L.z * co) * .035) * 2.6 + float(k) * 9.), fine = f3(w * 13. + 3.); float e = hi + (fine - .5) * .12, ld = smoothstep(wet - .012, wet + .02, e); x = mix(sea * (.8 + .5 * fine), mix(land, top, smoothstep(wet + .03, wet + .2, e + (fine - .5) * .1)), ld); x *= 1. + clamp((hi - up) * 11., -.6, .9) * ld;
      float cd = smoothstep(.5, .78, f3(w * 3.4 + vec3(T * .012, 4., 0.) + f3(w * 7.) * .8)) * cl0; x = mix(x, vec3(.86, .88, .92) * mix(vec3(1), air, .3), cd); float lum = smoothstep(-.16, .62, sun); x *= .035 + self + 1.2 * lum; x += pow(max(dot(n, normalize(L + vec3(0, 0, 1))), 0.), 46.) * (1. - ld) * (1. - cd) * .8 * mix(vec3(1), air, .3);
      float town = smoothstep(.42, .62, n3(w * 5. + 7.)); x += (lamps(w, 21.) + .8 * lamps(w, 37.)) * vec3(1., .74, .34) * lamp * town * (k == 11 || k == 3 ? ld : .35 + .65 * ld) * (.55 + .6 * (1. - lum)) * 2.; }
    if (k != 1) x += air * pow(1. - n.z, 3.) * (.2 + smoothstep(-.4, .7, sun) + self) * .8; c = mix(x, c, smoothstep(1. - px, 1. + px, r));
  }
  if (k == 9 || k == 4) for (int i = 0; i < 7; i++) {   // воздушные корабли Вайкунтхи; у Сатьялоки — корабли, на которых туда поднимаются с Махарлоки
    float f = float(i), a = T * (.22 + .03 * f) + f * 2.4, e = 1.35 + .13 * f; vec3 s = vec3(cos(a) * e, sin(a) * e * .34 + cos(a) * .3 * sin(f), sin(a)); if (s.z < 0. && length(s.xy) < 1.) continue; vec2 v = d - s.xy; vec2 dir = normalize(vec2(-sin(a), cos(a) * .34 - sin(a) * .3 * sin(f)) + 1e-4); float al = dot(v, dir), ac = dot(v, vec2(-dir.y, dir.x)); c += (vec3(1., .95, .8) * exp(-dot(v, v) * 1900.) * 2.6 + vec3(1., .74, .34) * exp(-ac * ac * 5000.) * smoothstep(-.34, 0., al) * step(al, .01) * .8) * (k == 9 ? 1. : .5); }
}
void main() {
  vec2 q = at(), vp = vec2(S.x * .56, S.y * .15); float j = max(0., P * 14.8 - 1.), m = min(S.x, S.y * .72); vec3 c = vec3(0); vec2 mid = vec2(S.x * .5, S.y * .3);
  float inside = 1. - sm((j - 5.05) / .7), run = P * 3.1 + T * .006;
  if (inside > .01) { c += rush(q, vp, 34., run, 1.1) * vec3(.78, .86, 1.) * inside + rush(q, vp, 15., run * .6 + .1, .6) * vec3(.6, .7, 1.) * .5 * inside;
    float mw = smoothstep(.25, 1.1, j) * smoothstep(3.6, 2., j); if (mw > .01) { vec2 u = (q - mid) / S.y; float v = u.x * .55 + u.y * .84, l = u.x * .84 - u.y * .55; float n = fbm(vec2(l * 3. - run * .4, v * 7.) + 2.), z = fbm(vec2(l * 8., v * 15.) + n * 2.); float bd = exp(-v * v * 26.); c += mw * bd * (mix(vec3(.2, .22, .48), vec3(.85, .62, .42), n) * pow(n + .22, 2.6) * 1.1 - .28 * smoothstep(.5, .75, z) * exp(-v * v * 130.) + pow(h1(floor(q * 1.1)), 60.) * .9); c = max(c, 0.); } }
  if (j > 4.6 && j < 6.7) {   // сквозь семь оболочек — наружу, и вселенная остаётся одной из бесчисленных
    float e = sat((j - 4.72) / 1.2), R = exp(mix(log(max(S.x, S.y) * 2.4), log(m * .21), sm(e) * .6 + e * .4)), up = mix(.5, 1.75, e); vec2 o0 = vec2(S.x * .5, mix(S.y * .4 + up * R, S.y * .3 + max(0., j - 6.) * S.y * .5, sm((e - .3) / .45))); float w = sm((j - 4.6) / .25) * (1. - sm((j - 6.25) / .4)); vec2 u = (q - o0) / R; float r = length(u); float vis = sm((e - .42) / .4) * w; c += eggs(q, vp, P * 2.4 + T * .004) * vis;
    vec3 x = c; float k0 = .62, st = .38 / 16.09; if (r < k0) { x = mix(c, vec3(.012, .02, .075) + vec3(.1, .16, .5) * pow(r / k0, 5.) + rush(q, o0, max(9., R * .06), .3, .9) * .8 + vec3(1., .86, .6) * exp(-r * r * 90.) * .8, sm(e * 3.)); } else if (r < 1.) { float b0 = k0, th = .38 / 32.17; for (int i = 0; i < 7; i++) { float b1 = i == 6 ? 1.0001 : b0 + th; if (r >= b0 && r < b1) { float f = (r - b0) / (b1 - b0); x = shell(i, u * min(3., R / S.x), f) * (.5 + .7 * f) + vec3(1., .9, .7) * exp(-(1. - f) * 16.) * .5; } b0 = b1; th *= 1.5; } x *= .6 + .7 * smoothstep(.8, -1., u.y + u.x * .5); } else x += vec3(.6, .7, 1.) * exp(-(r - 1.) * 9.) * .5; c = mix(c, x, w); }
  float vj = sm((j - 5.95) / .35) * (1. - sm((j - 7.05) / .45));
  if (vj > .01) {   // Вираджа: река между двумя мирами, впереди — свет духовного неба
    float hz = S.y * .25; vec3 x; if (q.y > hz) { float z = 60. / (q.y - hz + 1.5); vec2 u = vec2((q.x - S.x * .5) * z * .03, z * 17. + j * 5.); float t = T * .5, a = fbm(u * 1.1 + vec2(t * .3, t)), b = fbm(u * 2.7 - vec2(t * .5, -t * .8)), f = sat((q.y - hz) / S.y * 3.); vec3 dp = mix(vec3(.42, .54, .95), vec3(.008, .035, .16), sqrt(f)); float gl = pow(sat(a * .75 + b * .6), 7.) * 5.; float path = exp(-pow((q.x - S.x * .5 + (a - .5) * 90.) / (S.x * (.06 + .34 * f)), 2.)); x = dp * (.3 + .75 * a * a + .3 * b) + vec3(1., .95, .84) * gl * (.1 + 1.1 * path) + vec3(1., .9, .7) * path * .16 * (1. - f) * (1. - f); } else { float y = (hz - q.y) / S.y; x = mix(vec3(1., .93, .8), vec3(.1, .17, .5), sm(y * 5.)) * (.35 + .8 * exp(-y * 9.)) + eggs(q, vp, P * 2.4) * .25 * (1. - sm((j - 6.) / .8)); } float s = length((q - vec2(S.x * .5, hz)) / S.x); x += vec3(1., .94, .8) * exp(-s * 7.) * (.45 + 1. * sm((j - 6.3) / .7)); c = mix(c, x, vj); }
  float br = sm((j - 6.85) / .5) * (1. - sm((j - 8.) / .55));
  if (br > .01) { vec2 u = (q - mid) / S.x; float a = atan(u.y, u.x), l = length(u); float ray = fbm(vec2(a * 5., T * .05)) * .6 + fbm(vec2(a * 14. + 3., -T * .07)) * .4; c = mix(c, vec3(1., .84, .54) * (.2 + 1.5 * exp(-l * 2.3) + 1.1 * pow(ray, 2.) * exp(-l * .9)) + vec3(1., .97, .9) * exp(-l * 5.) * 1.6, br); }
  float sp = sm((j - 7.8) / .6);
  if (sp > .01) { vec2 u = (q - vp) / S.y; float n = fbm(u * 2.2 + vec2(j * .12, T * .01)), z = fbm(u * 5. + n * 2.); float si = 1. - sm((j - 8.6) / .5); vec3 a = mix(vec3(.13, .05, .035), vec3(.04, .06, .18), si), b = mix(vec3(.75, .33, .16), vec3(.35, .5, .95), si); c = mix(c, a * (.4 + .9 * n) + b * pow(z, 3.) * .9 + vec3(1., .78, .46) * exp(-length(u) * 3.6) * .3, sp); c += rush(q, vp, 95., run * .8, 6.) * mix(vec3(1., .72, .3), vec3(.7, .82, 1.), si) * .8 * sp + rush(q, vp, 42., run + .2, 1.8) * vec3(1., .92, .76) * sp; }
  put(c, q, B); put(c, q, A);
  if (j > 11.4) { float g = sm((j - 11.5) / 1.3); vec2 u = (q - mid) / S.x; c = mix(c, vec3(.2, .07, .06), g * .5) + vec3(1., .62, .36) * exp(-length(u) * 3.4) * g * .8; }
  fin(c);
}`;

/** Где на экране мир ступени k, когда путь пройден на p: летит из точки, стоит, пока его читают, и проходит мимо. */
export const STAGES_OF_FLIGHT = 14;
export const aloft = (p: number) => Math.max(0, p * (STAGES_OF_FLIGHT + 0.8) - 1);
const BIG: Record<number, number> = { 0: 1.18, 1: 0.82, 2: 1.35, 3: 1, 4: 0.78, 8: 1, 9: 0.92, 10: 1.02, 11: 1.02 };
export function place(k: number, w: number, h: number, p: number): number[] {
  const none = [0, 0, 0, -1]; if (!(k in BIG)) return none; const j = aloft(p), dz = k + 0.5 - j; const wide = w > 760, R0 = Math.min(w, h * 0.72) * (wide ? 0.33 : 0.31) * BIG[k], cx = w / 2, cy = h * (wide ? 0.34 : 0.3); if (k === 0 && dz > 0) return [cx, cy, R0, 0];
  if (dz > 0.2) { const e = Math.min(1, (dz - 0.2) / 1.3), s = Math.pow(e, 0.7); return [cx + (w * 0.56 - cx) * s, cy + (h * 0.15 - cy) * s, R0 * Math.exp(-4.4 * e), k]; }
  if (dz > -0.2) return [cx, cy, R0, k];
  const u = Math.min(1.4, (-0.2 - dz) / 0.3), side = k % 2 ? 1 : -1; if (u > 1.3) return none; return [cx + side * w * 1.35 * Math.pow(u, 1.7), cy + h * 0.2 * u * u, R0 * Math.exp(1.15 * u), k];
}

export type Params = { A: number[]; B?: number[] };
export interface Shade { key: string; frag: string; tex?: boolean; scale: number; over?: boolean; set: (w: number, h: number, p: number, t: number, y?: number, room?: number) => Params }

export const SHADES: Record<"globe" | "dharma" | "wave" | "oceans" | "hidden" | "hill" | "drop" | "journey", Shade> = {
  globe: { key: "earth", frag: EARTH, tex: true, scale: 2, over: true, set: (w, h, p, t, y = 0, room = h) => { const turn = sm((p - 0.06) / 0.86) * TAU; return { A: [w / 2, y + room / 2, Math.min(w, room) * 0.455, 1], B: [88.39 * DEG - turn + Math.sin(t * 0.25) * 0.03, 20 * DEG, Math.min(Math.PI + 0.3, 0.05 + 0.3 * sm(p / 0.14) + turn * 1.5), 0] }; } },
  dharma: { key: "earth", frag: EARTH, tex: true, scale: 1.5, set: (w, h, p, t) => { const wide = w > 760, R = wide ? w * 0.78 : w * 1.02; const run = (k: number) => cl((k - 0.3) / 0.62) * 1.9; const one = run(cl(p / 0.44)), two = run(cl((p - 0.5) / 0.44)); return { A: [w / 2, h * (wide ? 0.34 : 0.33) + R, R, 1], B: [80 * DEG + t * 0.006, (wide ? -24 : -8) * DEG, two > 0 ? 4 + two : one, 1] }; } },
  wave: { key: "sea", frag: SEA, scale: 1, set: (_w, _h, p) => { const rise = sm((p - 0.06) / 0.8); return { A: [0.47, 0.1 + 0.24 * rise, 0.04 + 0.86 * rise, 7 - 3.3 * rise], B: [0, 0, 0, 0] }; } },
  oceans: { key: "sea", frag: SEA, scale: 1, set: (_w, _h, p) => { const meet = sm((p - 0.02) / 0.5), blend = sm((p - 0.42) / 0.46); return { A: [0.24, 0.36, 0.2 * meet * (1 - 0.5 * blend) + 0.001, 0], B: [meet, blend, 1, 0] }; } },
  hidden: { key: "crown", frag: CROWN, scale: 1.5, set: (w, h, p) => { const hem = cl(p / 0.3); return { A: [w / 2, h * (w > 760 ? 0.4 : 0.36), Math.min(w * 0.25, h * 0.17), sm((p - 0.24) / 0.46)], B: [cl(hem / 0.4), cl((hem - 0.4) / 0.6), sm((p - 0.66) / 0.14), 0] }; } },
  hill: { key: "hill", frag: HILL, scale: 1, set: (w, h, p) => ({ A: [h * (w > 760 ? 0.6 : 0.5), Math.min(w * 0.92, h * 0.7), sm((p - 0.1) / 0.62), -0.32 + 0.64 * sm(p)] }) },
  journey: { key: "fly", frag: FLY, tex: true, scale: 1.25, set: (w, h, p) => { const k = Math.min(12, Math.floor(aloft(p))); return { A: place(k, w, h, p), B: place(k + 1, w, h, p) }; } },
  drop: { key: "drop", frag: DROP, scale: 1.5, set: (w, h) => { const rx = Math.min(w * 0.46, h * 0.5); return { A: [rx, rx * 0.25, 0, 0] }; } },
};

/* ── карты Земли: одна загрузка на страницу; города — огни, нарисованные из списка центров ── */
let maps: Promise<[ImageBitmap | HTMLImageElement, ImageBitmap | HTMLImageElement, HTMLCanvasElement]> | null = null;
const picture = (src: string) => new Promise<HTMLImageElement>((ok, no) => { const i = new Image(); i.decoding = "async"; i.onload = () => i.decode().then(() => ok(i), () => ok(i)); i.onerror = no; i.src = src; });
function cities() {
  const c = document.createElement("canvas"); c.width = 2048; c.height = 1024; const g = c.getContext("2d"); if (!g) return c; g.fillStyle = "rgb(0,0,0)"; g.fillRect(0, 0, 2048, 1024); g.globalCompositeOperation = "lighter";
  const raw = atob(CITIES); const u16 = (k: number) => raw.charCodeAt(k) | (raw.charCodeAt(k + 1) << 8);
  for (let k = 0; k + 3 < raw.length; k += 4) { const la = u16(k) / 2 - 90, lo = u16(k + 2) / 2 - 180; const x = ((lo + 180) / 360) * 2048, y = ((90 - la) / 180) * 1024; g.save(); g.translate(x, y); g.scale(1 / Math.max(0.2, Math.cos(la * DEG)), 1);   // красный — сама точка, зелёный — её мягкое сияние: огни рядом не сливаются в пятно
    for (const [R, c0, a0] of [[3.4, "255,0,0", 1], [15, "0,255,0", 0.3]] as [number, string, number][]) { const f = g.createRadialGradient(0, 0, 0, 0, 0, R); f.addColorStop(0, `rgba(${c0},${a0})`); f.addColorStop(0.35, `rgba(${c0},${a0 * 0.55})`); f.addColorStop(0.65, `rgba(${c0},${a0 * 0.14})`); f.addColorStop(1, `rgba(${c0},0)`); g.fillStyle = f; g.fillRect(-R, -R, R * 2, R * 2); }
    g.restore(); }
  return c;
}
export const earthMaps = () => (maps ??= Promise.all([picture("/media/earth/land.webp"), picture("/media/earth/form.webp"), Promise.resolve(cities())]));

export interface Brush { ready: () => boolean; paint: (w: number, h: number, p: number, t: number, y?: number, room?: number) => void; free: () => void }
/** Кисть сцены: собирает шейдер на своём холсте. null — видеопроцессор не взялся, рисует прежний холст.
 *  Сборка идёт в стороне (KHR_parallel_shader_compile), и прокрутка её не ждёт. */
export function brush(c: HTMLCanvasElement, s: Shade, onReady?: () => void, onFail?: () => void): Brush | null {
  const g = c.getContext("webgl2", { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: "high-performance" }); if (!g) return null;
  const make = (type: number, src: string) => { const x = g.createShader(type); if (!x) return null; g.shaderSource(x, src); g.compileShader(x); return x; };
  const pr = g.createProgram(), v = make(g.VERTEX_SHADER, "#version 300 es\nvoid main() { vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2); gl_Position = vec4(p * 2. - 1., 0., 1.); }"), f = make(g.FRAGMENT_SHADER, HEAD + s.frag); if (!pr || !v || !f) return null;
  g.attachShader(pr, v); g.attachShader(pr, f); g.linkProgram(pr); const side = g.getExtension("KHR_parallel_shader_compile") as { COMPLETION_STATUS_KHR: number } | null;
  let built = false, seen = !s.tex, dead = false, told = false; const U = (n: string) => g.getUniformLocation(pr, n); let uS: WebGLUniformLocation | null = null, uK: WebGLUniformLocation | null = null, uP: WebGLUniformLocation | null = null, uT: WebGLUniformLocation | null = null, uA: WebGLUniformLocation | null = null, uB: WebGLUniformLocation | null = null; let all: TexImageSource[] | null = null;
  const lose = () => g.getExtension("WEBGL_lose_context")?.loseContext();
  const tell = () => { if (built && seen && !told && !dead) { told = true; onReady?.(); } };
  const dress = () => {   // карты Земли ложатся в видеопамять, когда готовы и шейдер, и снимки
    if (!built || !all || seen || dead || g.isContextLost()) return;
    all.forEach((im, i) => { g.activeTexture(g.TEXTURE0 + i); g.bindTexture(g.TEXTURE_2D, g.createTexture()); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, im); g.generateMipmap(g.TEXTURE_2D); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_S, g.REPEAT); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR_MIPMAP_LINEAR); g.uniform1i(U(["tL", "tF", "tC"][i]), i); });
    seen = true;
  };
  const wait = () => {
    if (dead) return; if (side && !g.getProgramParameter(pr, side.COMPLETION_STATUS_KHR)) { setTimeout(wait, 24); return; }
    if (!g.getProgramParameter(pr, g.LINK_STATUS)) { if (!g.isContextLost()) console.warn("shade", s.key, g.getShaderInfoLog(f)); dead = true; lose(); onFail?.(); return; }
    g.useProgram(pr); uS = U("S"); uK = U("K"); uP = U("P"); uT = U("T"); uA = U("A"); uB = U("B"); built = true; dress(); tell();
  };
  if (s.tex) earthMaps().then((x) => { all = x; dress(); tell(); }).catch(() => { if (!dead) { dead = true; onFail?.(); } });
  setTimeout(wait, 0);
  return {
    ready: () => built && seen && !dead,
    paint: (w, h, p, t, y, room) => { if (!built || !seen || dead || g.isContextLost()) return; const m = s.set(w, h, p, t, y, room); g.viewport(0, 0, c.width, c.height); g.uniform2f(uS, w, h); g.uniform1f(uK, c.height / h); g.uniform1f(uP, p); g.uniform1f(uT, t % 900); g.uniform4fv(uA, m.A.concat([0, 0, 0, 0]).slice(0, 4)); g.uniform4fv(uB, (m.B ?? []).concat([0, 0, 0, 0]).slice(0, 4)); g.drawArrays(g.TRIANGLES, 0, 3); },
    free: () => { dead = true; lose(); },
  };
}

/** Земля для путешествия души: готовый диск из тех же снимков, посчитанный один раз. */
const globes = new Map<number, HTMLCanvasElement>(); let asked = false;
export function globe(lon: number, lat: number): HTMLCanvasElement | null {
  const key = Math.round(lon * 10); const have = globes.get(key); if (have) return have; if (asked) return null; asked = true;
  earthMaps().then(([land]) => {
    const W = 1024, H = 512, src = document.createElement("canvas"); src.width = W; src.height = H; const q = src.getContext("2d", { willReadFrequently: true }); if (!q) return; q.drawImage(land, 0, 0, W, H); const d = q.getImageData(0, 0, W, H).data;
    const N = 560, out = document.createElement("canvas"); out.width = out.height = N; const g = out.getContext("2d"); if (!g) return; const im = g.createImageData(N, N), o = im.data; const c0 = Math.cos(lon * DEG), s0 = Math.sin(lon * DEG), c1 = Math.cos(lat * DEG), s1 = Math.sin(lat * DEG), M = N / 2, R = M - 1;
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

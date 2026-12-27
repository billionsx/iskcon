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
  vec2 q = at(), d = (q - A.xy) / A.z * vec2(1, -1); float r = length(d); vec3 c = vec3(stars(q, 26.) * vec3(.7, .8, 1.) * .55);
  float lit = sm(B.z / 3.1), gold = B.w > .5 && B.w < 1.5 ? sm(B.z - 4.) : B.w > 1.5 ? 0. : lit * .75;
  vec3 air = mix(vec3(.16, .38, 1.), vec3(1., .66, .22), gold); vec3 L = normalize(B.w > .5 && B.w < 1.5 ? vec3(-.5, .74, -.18) : vec3(-.62, .52, .58));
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
    if (B.w < .5) {   // свет Имени идёт от Маяпура, и загораются города, где есть храмы и центры
      vec3 home = vec3(.02578, .39747, .91726); float far = acos(clamp(dot(w, home), -1., 1.)); float on = smoothstep(.1, -.05, far - B.z), edge = exp(-pow((far - B.z) / .05, 2.)) * smoothstep(2.9, 2.2, B.z);
      k += body * vec3(1.5, .96, .36) * on * .55 * (1. - sea * .6) + vec3(1., .74, .32) * edge * (.1 + .22 * (1. - sea));
      float t = textureLod(tC, u, 0.).r * on; k += (vec3(1., .72, .3) * t * 1.6 + vec3(1., .95, .8) * t * t * 1.8) * (.65 + .5 * (1. - lum));
      k += (vec3(1., .78, .36) * exp(-far * far * 260.) * 1.5 + vec3(1., .97, .88) * exp(-far * far * 2600.) * 3.) * (.92 + .08 * sin(T * 2.));
    } else if (B.w < 1.5) {   // дважды от одного места: синий свет, потом золотой
      vec3 a1 = normalize(vec3(-.3, .86, .42)), a2 = normalize(vec3(.26, .8, .54)); float f1 = acos(clamp(dot(n, a1), -1., 1.)), f2 = acos(clamp(dot(n, a2), -1., 1.)); float g1 = min(B.z, 3.), g2 = B.z - 4.;
      float land = 1. - smoothstep(.3, .7, sea), z = (1.5 * lamp(w, 58.) + 1.2 * lamp(w, 97.) + .8 * lamp(w, 151.)) * land; float o1 = smoothstep(.08, -.04, f1 - g1), o2 = smoothstep(.08, -.04, f2 - g2);
      k += body * (vec3(.3, .5, 1.5) * o1 * (1. - o2) + vec3(1.6, 1., .36) * o2) * .5; k += z * (vec3(.42, .62, 1.) * o1 * (1. - o2) * 1.7 + vec3(1., .72, .28) * o2 * 2.3);
      k += vec3(.3, .5, 1.) * exp(-pow((f1 - g1) / .04, 2.)) * .12 * step(.01, g1) * step(g1, 2.9) + vec3(1., .7, .28) * exp(-pow((f2 - g2) / .045, 2.)) * .16 * step(.01, g2);
    }
    float rim = pow(1. - n.z, 3.2); k += air * rim * (.16 + .95 * smoothstep(-.5, .7, dot(n, L))) * A.w; c = mix(k, c, smoothstep(1. - px, 1. + px, r));
  }
  if (r > 1.) { float z = (r - 1.) * (A.z > S.x * .7 ? 20. : 12.); float s = .22 + .9 * smoothstep(-.6, .8, dot(vec3(d / r, 0), L)); c += air * (exp(-z * 1.7) * .55 + exp(-z * .5) * .1) * s * A.w; }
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

export type Params = { A: number[]; B?: number[] };
export interface Shade { key: string; frag: string; tex?: boolean; scale: number; set: (w: number, h: number, p: number, t: number) => Params }

export const SHADES: Record<"globe" | "dharma" | "wave" | "oceans" | "hidden" | "hill" | "drop", Shade> = {
  globe: { key: "earth", frag: EARTH, tex: true, scale: 2, set: (w, h, p, t) => { const turn = sm((p - 0.06) / 0.86) * TAU; return { A: [w / 2, h / 2, Math.min(w, h) * 0.44, 1], B: [88.39 * DEG - turn + Math.sin(t * 0.25) * 0.03, 20 * DEG, p < 0.02 ? 0.03 : Math.min(Math.PI + 0.3, 0.05 + turn * 1.18), 0] }; } },
  dharma: { key: "earth", frag: EARTH, tex: true, scale: 1.5, set: (w, h, p, t) => { const wide = w > 760, R = wide ? w * 0.78 : w * 1.02; const run = (k: number) => cl((k - 0.3) / 0.62) * 1.9; const one = run(cl(p / 0.44)), two = run(cl((p - 0.5) / 0.44)); return { A: [w / 2, h * (wide ? 0.34 : 0.33) + R, R, 1], B: [80 * DEG + t * 0.006, (wide ? -24 : -8) * DEG, two > 0 ? 4 + two : one, 1] }; } },
  wave: { key: "sea", frag: SEA, scale: 1, set: (_w, _h, p) => { const rise = sm((p - 0.06) / 0.8); return { A: [0.47, 0.1 + 0.24 * rise, 0.04 + 0.86 * rise, 7 - 3.3 * rise], B: [0, 0, 0, 0] }; } },
  oceans: { key: "sea", frag: SEA, scale: 1, set: (_w, _h, p) => { const meet = sm((p - 0.02) / 0.5), blend = sm((p - 0.42) / 0.46); return { A: [0.24, 0.36, 0.2 * meet * (1 - 0.5 * blend) + 0.001, 0], B: [meet, blend, 1, 0] }; } },
  hidden: { key: "crown", frag: CROWN, scale: 1.5, set: (w, h, p) => { const hem = cl(p / 0.3); return { A: [w / 2, h * (w > 760 ? 0.4 : 0.36), Math.min(w * 0.25, h * 0.17), sm((p - 0.24) / 0.46)], B: [cl(hem / 0.4), cl((hem - 0.4) / 0.6), sm((p - 0.66) / 0.14), 0] }; } },
  hill: { key: "hill", frag: HILL, scale: 1, set: (w, h, p) => ({ A: [h * (w > 760 ? 0.6 : 0.5), Math.min(w * 0.92, h * 0.7), sm((p - 0.1) / 0.62), -0.32 + 0.64 * sm(p)] }) },
  drop: { key: "drop", frag: DROP, scale: 1.5, set: (w, h) => { const rx = Math.min(w * 0.46, h * 0.5); return { A: [rx, rx * 0.25, 0, 0] }; } },
};

/* ── карты Земли: одна загрузка на страницу; города — огни, нарисованные из списка центров ── */
let maps: Promise<[ImageBitmap | HTMLImageElement, ImageBitmap | HTMLImageElement, HTMLCanvasElement]> | null = null;
const picture = (src: string) => new Promise<HTMLImageElement>((ok, no) => { const i = new Image(); i.decoding = "async"; i.onload = () => i.decode().then(() => ok(i), () => ok(i)); i.onerror = no; i.src = src; });
function cities() {
  const c = document.createElement("canvas"); c.width = 2048; c.height = 1024; const g = c.getContext("2d"); if (!g) return c; g.fillStyle = "rgb(0,0,0)"; g.fillRect(0, 0, 2048, 1024); g.globalCompositeOperation = "lighter";
  const raw = atob(CITIES); const u16 = (k: number) => raw.charCodeAt(k) | (raw.charCodeAt(k + 1) << 8);
  for (let k = 0; k + 3 < raw.length; k += 4) { const la = u16(k) / 2 - 90, lo = u16(k + 2) / 2 - 180; const x = ((lo + 180) / 360) * 2048, y = ((90 - la) / 180) * 1024; g.save(); g.translate(x, y); g.scale(1 / Math.max(0.2, Math.cos(la * DEG)), 1); const f = g.createRadialGradient(0, 0, 0, 0, 0, 11); f.addColorStop(0, "rgba(255,255,255,1)"); f.addColorStop(0.2, "rgba(255,255,255,0.7)"); f.addColorStop(0.45, "rgba(255,255,255,0.16)"); f.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = f; g.fillRect(-11, -11, 22, 22); g.restore(); }
  return c;
}
export const earthMaps = () => (maps ??= Promise.all([picture("/media/earth/land.webp"), picture("/media/earth/form.webp"), Promise.resolve(cities())]));

export interface Brush { ready: () => boolean; paint: (w: number, h: number, p: number, t: number) => void; free: () => void }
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
    paint: (w, h, p, t) => { if (!built || !seen || dead || g.isContextLost()) return; const m = s.set(w, h, p, t); g.viewport(0, 0, c.width, c.height); g.uniform2f(uS, w, h); g.uniform1f(uK, c.height / h); g.uniform1f(uP, p); g.uniform1f(uT, t % 900); g.uniform4fv(uA, m.A.concat([0, 0, 0, 0]).slice(0, 4)); g.uniform4fv(uB, (m.B ?? []).concat([0, 0, 0, 0]).slice(0, 4)); g.drawArrays(g.TRIANGLES, 0, 3); },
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

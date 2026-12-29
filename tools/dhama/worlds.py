#!/usr/bin/env python3
"""Миры путешествия души: каждый мир считается один раз как настоящий шар под одним источником света и ложится картинкой.

Слово владельца 28.12.2026: «Визуализация очень низкого качества, это не Apple». Прежде миры считала видеокарта телефона
в неполном числе точек. Здесь рельеф, вода, облака с тенью, воздух и огни посчитаны с запасом (вчетверо больше точек) и сжаты в webp.
Запуск: python3 worlds.py имя|all [сторона] → apps/web/src/dhama/worlds/<имя>.webp
"""
import sys
from pathlib import Path
import numpy as np
from PIL import Image
OUT = Path(__file__).resolve().parents[2] / "apps/web/src/dhama/worlds"
F = np.float32
_r = np.random.default_rng(1486); PERM = np.concatenate([_r.permutation(256)] * 2).astype(np.int32); GR = _r.normal(size=(256, 3)); GR = (GR / np.linalg.norm(GR, axis=1, keepdims=True)).astype(F)


def noise(p):
    i = np.floor(p).astype(np.int32); f = (p - i).astype(F); i &= 255; u = f * f * f * (f * (f * 6 - 15) + 10); r = 0
    for a in (0, 1):
        for b in (0, 1):
            for c in (0, 1):
                h = PERM[PERM[PERM[(i[..., 0] + a) & 255] + ((i[..., 1] + b) & 255)] + ((i[..., 2] + c) & 255)]; g = GR[h]
                w = (u[..., 0] if a else 1 - u[..., 0]) * (u[..., 1] if b else 1 - u[..., 1]) * (u[..., 2] if c else 1 - u[..., 2])
                r = r + w * (g[..., 0] * (f[..., 0] - a) + g[..., 1] * (f[..., 1] - b) + g[..., 2] * (f[..., 2] - c))
    return r * 1.55


def fbm(p, n=8, lac=2.03, gain=.5, ridge=False):
    s = 0; a = 1.; t = 0; q = p
    for k in range(n):
        v = noise(q); v = (1 - 2 * np.abs(v)) if ridge else v; s = s + a * v; t += a; a *= gain; q = q * lac + 11.3
    return s / t


sm = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
mix = lambda a, b, t: a + (b - a) * t[..., None]
C = lambda *v: np.array(v, F)
nz = lambda v: v / np.linalg.norm(v, axis=-1, keepdims=True)
LIGHT = nz(C(-.62, .52, .59))


def ball(side, pad):
    """Сетка точек: шар радиуса 1 в кадре со стороной 2·pad."""
    y, x = np.mgrid[0:side, 0:side].astype(F); s = 2 * pad / side; x = (x + .5) * s - pad; y = pad - (y + .5) * s; r2 = x * x + y * y; z = np.sqrt(np.clip(1 - r2, 0, None)); return x, y, z, np.sqrt(r2)


def turn(n, ax, ay):
    c, s = np.cos(ax), np.sin(ax); y = n[..., 1] * c - n[..., 2] * s; z = n[..., 1] * s + n[..., 2] * c; c, s = np.cos(ay), np.sin(ay); return np.stack([n[..., 0] * c + z * s, y, -n[..., 0] * s + z * c], -1).astype(F)


def world(side, seed, sea, coast, land, high, peak, air, wet=.02, clouds=.5, lamps=0., tilt=(.35, .6), relief=.9, scale=1.55, glow=0., cloud=(1., 1., 1.), haze=1., gloss=1., lampc=(1., .72, .36), pad=1.32, night=.012, ridge=.55, detail=None):
    x, y, z, r = ball(side, pad); m = r < 1; n = np.stack([x, y, z], -1)[m]; L = LIGHT; w = turn(n, *tilt); q = w * scale + seed * 7.13
    warp = np.stack([fbm(q * .9 + 5, 4), fbm(q * .9 + 17, 4), fbm(q * .9 + 29, 4)], -1); q2 = q + warp * .55
    def height(v): return fbm(v, 9) * .62 + ridge * .5 * np.clip(fbm(v * 1.7 + 31, 8, ridge=True) + .1, 0, 1) * sm(-.05, .3, fbm(v * .8 + 3, 4))
    h = height(q2); e = .0045; T1 = nz(np.cross(n, C(0, 1, .01))); T2 = np.cross(n, T1)
    dh = [(height(q2 + turn(T, *tilt) * scale * e * 3) - h) / (e * 3) for T in (T1, T2)]; isl = sm(wet - .006, wet + .012, h); k = relief * .3 * isl
    nn = nz(n - (dh[0] * k)[..., None] * T1 - (dh[1] * k)[..., None] * T2); sun = n @ L; lit = nn @ L
    # тень хребтов: идём от точки к солнцу по рельефу
    sh = np.ones(len(n), F); toL = nz(L - (n @ L)[:, None] * n)
    for s in (.012, .03, .06): sh = np.minimum(sh, 1 - .75 * sm(0, .05, (height(q2 + turn(toL, *tilt) * scale * s) - h) * .55 - s * np.clip(sun, 0, 1)[:] * 1.6) * isl)
    f = fbm(q * 9 + 3, 5); hh = h + f * .035
    col = mix(sea[0], sea[1], sm(wet - .28, wet, h)); ld = mix(coast, land, sm(wet + .004, wet + .07, hh)); ld = mix(ld, high, sm(wet + .1, wet + .3, hh)); ld = mix(ld, peak, sm(wet + .3, wet + .46, hh + .3 * (1 - np.abs(nn * n).sum(-1)))); ld = ld * (1 + .5 * f[..., None]); col = mix(col, ld, isl)
    if detail is not None: col = detail(col, w, h, isl, f)
    cl = fbm(q * 1.35 + warp * 1.4 + 41, 8) * .8 + .32 * fbm(q * 3.1 + 57, 6); cov = sm(.1, .42, cl) * clouds; csh = sm(.1, .42, fbm((q + turn(np.broadcast_to(toL, n.shape), *tilt) * .035 * scale) * 1.35 + warp * 1.4 + 41, 6) * .8 + .05) * clouds
    day = sm(-.16, .24, sun); dif = np.clip(lit, 0, None) * sh * (1 - .55 * csh * (1 - cov)); term = np.exp(-((sun - .03) / .13) ** 2)
    c = col * (dif[..., None] * C(.98, .94, .87) + .05 * day[..., None] * air + night) + col * glow * (.35 + .65 * n[..., 2:3])
    H = nz(L + C(0, 0, 1)); sp = np.clip(n @ H, 0, None); c = c + (gloss * (1 - isl) * (1 - cov) * (sp ** 260 * 1.6 + sp ** 38 * .22) * day)[..., None] * C(1., .93, .8)
    if lamps:
        g = w * 62; cell = np.floor(g); fr = g - cell - .5; hx = PERM[PERM[PERM[cell[:, 0].astype(int) & 255] + (cell[:, 1].astype(int) & 255)] + (cell[:, 2].astype(int) & 255)] / 255.; town = sm(.02, .3, fbm(q * 2.2 + 71, 4)) * isl; jt = np.stack([(PERM[(hx * 255).astype(int) + j] / 255. - .5) for j in (3, 71, 139)], -1) * .7; d2 = ((fr - jt) ** 2).sum(-1); sz = PERM[(hx * 255).astype(int) + 200] / 255.
        c = c + ((hx > .5) * np.exp(-d2 * (26 + 70 * sz)) * (.4 + 1.2 * sz) * town * lamps * (.25 + .75 * (1 - day)))[..., None] * C(*lampc) * 2.2 + (town * lamps * .05 * (1 - day))[..., None] * C(*lampc)
    cd = .5 + .5 * np.clip((fbm(q * 1.35 + warp * 1.4 + 41, 6) - fbm((q + turn(np.broadcast_to(toL, n.shape), *tilt) * .02 * scale) * 1.35 + warp * 1.4 + 41, 6)) * 9 + .4, -1, 1); cc = C(*cloud) * ((.1 + .86 * np.clip(sun, 0, None)) * (.5 + .6 * cd) * day)[..., None] + C(1., .5, .25) * (term * .18)[..., None] + C(*cloud) * glow * .5
    c = mix(c, cc, cov); mu = np.clip(n[..., 2], 0, 1); rim = (1 - mu) ** 3.1; c = c * (1 - .5 * haze * rim * day)[..., None] + air * (haze * rim * (.08 + 1.05 * sm(-.3, .55, sun)))[..., None] * .95 + air * (haze * day * .05)[..., None] + C(1., .46, .2) * (term * rim * .5 * haze)[..., None]
    img = np.zeros((side, side, 4), F); img[m, :3] = c; img[m, 3] = 1; o = ~m; d = r[o] - 1; e2 = np.stack([x[o], y[o], np.zeros(o.sum(), F)], -1) / r[o][:, None]; s = e2 @ L; a = (np.exp(-d * 34) * .95 + np.exp(-d * 9) * .26) * (.1 + 1.0 * sm(-.45, .6, s)) * haze * sm(pad - 1, (pad - 1) * .45, d) + glow * np.exp(-d * 6) * .5 * sm(pad - 1, (pad - 1) * .3, d)
    img[o, :3] = air * 1.15 + .12; img[o, 3] = np.clip(a, 0, 1); return img


def film(c):
    c = np.clip(c, 0, None); return np.clip((c * (2.51 * c + .03)) / (c * (2.43 * c + .59) + .14), 0, 1) ** (1 / 2.2)


def glowing(c, v=1.):
    """Свет без тела: цвет остаётся цветом, а прозрачность равна яркости."""
    c = film(c) * v; a = c.max(-1, keepdims=True); return np.concatenate([(c / np.maximum(a, 1e-3)) ** 2.2, a, a * 0 + 9], -1)


def save(img, name, out):
    a = np.clip(img[..., 3:4], 0, 1); rgb = img[..., :3] ** (1 / 2.2) if img.shape[-1] == 5 else film(img[..., :3]); n = img.shape[0] // out; pm = np.concatenate([rgb * a, a], -1).reshape(out, n, out, n, 4).mean((1, 3)); al = pm[..., 3:4]; rgb = np.where(al > 1e-4, pm[..., :3] / np.maximum(al, 1e-4), 0)
    d = (np.random.default_rng(3).random((out, out, 1)) - .5) / 255 * 1.4; im = Image.fromarray((np.clip(np.concatenate([rgb + d, al + d * (al > .002)], -1), 0, 1) * 255 + .5).astype(np.uint8), "RGBA"); OUT.mkdir(parents=True, exist_ok=True); p = OUT / f"{name}.webp"; im.save(p, quality=84, alpha_quality=90, method=6); print(name, im.size, p.stat().st_size // 1024, "КБ"); return im


def satya(side):
    # Сатьялока: жемчужно-золотая земля, лазурные озёра, светлые облака; мир и сам излучает мягкий свет
    return world(side, 1.0, (C(.006, .05, .09), C(.03, .22, .26)), C(.7, .55, .38), C(.62, .45, .28), C(.78, .62, .44), C(.98, .94, .86), C(1., .84, .62), clouds=.85, lamps=.6, tilt=(.3, .9), glow=.06, cloud=(1., .97, .92), scale=1.5)


def mahar(side):
    # Махарлока: тихая планета святых мудрецов — леса, вода, светлые облака
    return world(side, 4.0, (C(.003, .03, .06), C(.012, .13, .17)), C(.36, .33, .2), C(.05, .13, .05), C(.16, .2, .09), C(.6, .58, .48), C(.42, .85, .85), wet=.02, clouds=.78, lamps=.35, tilt=(.2, 2.1), scale=1.6)



def lower(side):
    # Низшие планеты: солнца там нет, тьму рассеивают самоцветы на капюшонах змеев (ШБ 5.24.12)
    im = world(side, 9.0, (C(.004, .005, .014), C(.016, .018, .045)), C(.12, .08, .06), C(.075, .042, .035), C(.13, .075, .05), C(.24, .15, .1), C(.42, .36, .7), wet=.0, clouds=.42, lamps=1.3, tilt=(-.2, 1.2), scale=1.7, cloud=(.55, .42, .7), lampc=(1., .42, .3), haze=.8, gloss=.12); return im


def shiva(side):
    # Обитель Господа Шивы: снежные хребты и синий лёд
    return world(side, 6.0, (C(.01, .035, .1), C(.05, .16, .32)), C(.3, .38, .5), C(.34, .42, .55), C(.62, .7, .82), C(.95, .97, 1.), C(.5, .7, 1.), wet=-.1, clouds=.55, lamps=0, tilt=(.4, .3), scale=1.7, relief=1.35, ridge=.8, cloud=(.92, .96, 1.))


def vaikuntha(side):
    # Вайкунтха: сама светит; земля из золота, дворцы, вода отражает свет
    return world(side, 12.0, (C(.03, .06, .1), C(.12, .2, .24)), C(.92, .66, .38), C(.68, .36, .13), C(.92, .58, .26), C(1., .92, .78), C(1., .72, .42), wet=-.04, clouds=.6, lamps=1.2, tilt=(.25, 3.3), scale=1.6, glow=.26, cloud=(1., .93, .8), haze=1.15)


def ayodhya(side):
    # Айодхья: цветущая земля с золотыми городами
    return world(side, 17.0, (C(.005, .05, .08), C(.03, .2, .22)), C(.55, .42, .2), C(.16, .22, .05), C(.4, .3, .1), C(.95, .8, .5), C(1., .8, .5), wet=-.04, clouds=.6, lamps=1.2, tilt=(.1, 4.1), scale=1.7, glow=.16, cloud=(1., .96, .88))


def dvaraka(side):
    # Дварака: город посреди океана
    return world(side, 21.0, (C(.003, .03, .13), C(.02, .17, .4)), C(.8, .62, .34), C(.42, .32, .12), C(.8, .58, .24), C(1., .9, .68), C(.42, .68, 1.), wet=.13, clouds=.62, lamps=1.6, tilt=(.35, 5.2), scale=2., glow=.1)


def goloka(side):
    # Голока: цветущая земля в розовом и золотом сиянии
    return world(side, 26.0, (C(.02, .08, .14), C(.08, .3, .34)), C(.85, .56, .42), C(.2, .3, .08), C(.72, .3, .3), C(1., .72, .74), C(1., .66, .62), wet=-.06, clouds=.62, lamps=1., tilt=(.2, .2), scale=1.7, glow=.24, cloud=(1., .88, .86), haze=1.15)


def earth(side, lon=80., lat=18.):
    # Земля: те же карты, что у шара с огнями на этой странице; облака, вода и воздух посчитаны заново
    base = Path(__file__).resolve().parents[2] / "apps/web/public/media/earth"; T = (np.asarray(Image.open(base / "land.webp").convert("RGB"), F) / 255.) ** 2.2; pad = 1.32; x, y, z, r = ball(side, pad); m = r < 1; n = np.stack([x, y, z], -1)[m]
    la0, lo0 = np.radians(lat), np.radians(lon); w = np.stack([n[:, 0], n[:, 1] * np.cos(la0) + n[:, 2] * np.sin(la0), n[:, 2] * np.cos(la0) - n[:, 1] * np.sin(la0)], -1); la = np.arcsin(np.clip(w[:, 1], -1, 1)); lo = np.arctan2(w[:, 0], w[:, 2]) + lo0; H, W = T.shape[:2]
    u = ((lo / (2 * np.pi) + .5) % 1) * W - .5; v = np.clip((.5 - la / np.pi) * H - .5, 0, H - 1.001); i = np.floor(u).astype(int); j = np.floor(v).astype(int); fu, fv = (u - i)[:, None], (v - j)[:, None]; g = lambda a, b: T[np.clip(b, 0, H - 1), a % W]
    col = (g(i, j) * (1 - fu) + g(i + 1, j) * fu) * (1 - fv) + (g(i, j + 1) * (1 - fu) + g(i + 1, j + 1) * fu) * fv; blue = sm(.0, .035, col[:, 2] - col[:, 0]); col = col * .62 * (1 + .35 * fbm(w * 40, 4))[..., None]; col = mix(col, C(.004, .022, .07) + col * .25, blue)
    q = w * 1.7 + 3; wp = np.stack([fbm(q * .9 + k, 4) for k in (5, 17, 29)], -1); L = LIGHT; sun = n @ L; day = sm(-.16, .24, sun); term = np.exp(-((sun - .03) / .13) ** 2); f = lambda p: fbm(p * 1.4 + wp * 1.5 + 41, 8) * .8 + .32 * fbm(p * 3.3 + 57, 6); cl = f(q); cov = sm(.12, .46, cl) * .86
    c = col * (np.clip(sun, 0, None)[..., None] * C(1.25, 1.2, 1.1) * (1 - .4 * cov)[..., None] + .012); hv = nz(L + C(0, 0, 1)); sp = np.clip(n @ hv, 0, None); c += (blue * (1 - cov) * (sp ** 220 * 1.1 + sp ** 34 * .16) * day)[..., None] * C(1., .93, .8); cd = .55 + .45 * np.clip((cl - f(q + .02)) * 8 + .4, -1, 1)
    c = mix(c, C(1., 1., 1.) * ((.08 + .84 * np.clip(sun, 0, None)) * (.55 + .5 * cd) * day)[..., None] + C(1., .5, .25) * (term * .16)[..., None], cov); air = C(.3, .56, 1.); mu = np.clip(n[:, 2], 0, 1); rim = (1 - mu) ** 3.1; c = c + air * (rim * (.06 + 1.05 * sm(-.3, .55, sun)))[..., None] + air * (day * .02)[..., None] + C(1., .46, .2) * (term * rim * .5)[..., None]
    img = np.zeros((side, side, 4), F); img[m, :3] = c; img[m, 3] = 1; o = ~m; d = r[o] - 1; s = (np.stack([x[o], y[o], np.zeros(o.sum(), F)], -1) / r[o][:, None]) @ L; img[o, :3] = air * 1.15 + .1; img[o, 3] = np.clip((np.exp(-d * 34) * .95 + np.exp(-d * 9) * .26) * (.08 + sm(-.45, .6, s)) * sm(pad - 1, (pad - 1) * .45, d), 0, 1); return img


def fire(side):
    # Вайшванара: планета бога огня — живая плазма, языки пламени по краю
    pad = 1.5; x, y, z, r = ball(side, pad); m = r < 1; n = np.stack([x, y, z], -1)[m]; q = turn(n, .3, .8) * 1.9 + 3; wp = np.stack([fbm(q * 1.2 + k, 5) for k in (3, 13, 23)], -1); q2 = q + wp * 1.1
    a = fbm(q2 * 1.4, 9); cells = np.clip(fbm(q2 * 3.4 + 9, 8, ridge=True), -1, 1); v = np.clip(.42 + a * .9 + cells * .42, 0, 1.4); mu = n[..., 2]; limb = .32 + .68 * mu ** .55
    c = np.stack([.1 + 2.3 * v ** 1.5, .012 + .95 * v ** 2.6, .004 + .3 * v ** 5], -1) * limb[..., None] * .8; c += (C(1.4, .5, .1) * ((1 - mu) ** 3)[..., None]) * .7; spots = sm(.62, .95, v); c += spots[..., None] * C(1.4, 1., .5) * .55
    img = np.zeros((side, side, 4), F); img[m, :3] = c; img[m, 3] = 1; o = (~m) & (r < pad); ang = np.arctan2(y[o], x[o]); d = r[o] - 1; e = np.stack([np.cos(ang), np.sin(ang), np.zeros_like(ang)], -1)
    p = np.stack([e[:, 0] * 2.6, e[:, 1] * 2.6, d * 2.2], -1) + 40; w1 = np.stack([fbm(p * 1.3 + k, 4) for k in (1, 7, 19)], -1); fl = fbm(p * 2.2 + w1 * 1.4, 7, ridge=True); reach = .06 + .26 * sm(-.25, .55, fbm(e * 1.5 + 60, 3)); u = np.clip(1 - d / reach, 0, 1); body = u ** 1.6 * sm(-.35, .6, fl + .5 * u); al = np.clip(body * .95 + np.exp(-d * 13) * .55 + np.exp(-d * 4.6) * .16, 0, 1) * sm(pad - 1, (pad - 1) * .5, d)
    img[o, :3] = C(1.5, .42, .06) + (C(1.2, 1., .5) * np.clip(1 - d / .1, 0, 1)[..., None]) * .8; img[o, 3] = al; return img


def wheel(side):
    # Шишумара: светила вселенной ходят вокруг одной оси, вокруг Полярной звезды; след каждого — дуга
    out = np.zeros((side, side, 4), F); y, x = np.mgrid[0:side, 0:side].astype(F); s = 2. / side; x = (x + .5) * s - 1; y = (y + .5) * s - 1; r = np.hypot(x, y); a = np.arctan2(y, x) / (2 * np.pi) % 1; rng = np.random.default_rng(2224); N = 330; edges = np.sort(rng.random(N) ** .72) * .97 + .012; col = np.zeros((side, side, 3), F)
    for q in range(N):
        rr = edges[q]; w = (.0011 + .0016 * rng.random() ** 3); band = np.abs(r - rr) < w * 4; st = rng.random(); ln = .05 + .16 * rng.random(); u = (a[band] - st) % 1; on = np.where(u < ln, (u / ln) ** 1.7, np.exp(-(((u - ln) * rr * 6.283) / w) ** 2 * .5)); prof = np.exp(-((r[band] - rr) / w) ** 2 * .9); hue = rng.random(); c = np.array([.62, .74, 1.]) if hue < .5 else np.array([1., .84, .6]) if hue < .85 else np.array([1., .97, .92]); b = .25 + 1.5 * rng.random() ** 3
        col[band] += (on * prof)[:, None] * c.astype(F) * b
    P = np.stack([x * 3, y * 3, np.full_like(x, 4.)], -1); neb = np.clip(fbm(P + np.stack([fbm(P + 9, 4)] * 3, -1) * 1.2, 7) + .12, 0, 1); col += (neb ** 1.6 * np.exp(-(r / .55) ** 2) * .5)[..., None] * C(.34, .42, .9); col += np.exp(-(r / .012) ** 2)[..., None] * C(6., 5.6, 5.) + (np.exp(-r / .035) * .9 + np.exp(-r / .16) * .16)[..., None] * C(1., .9, .72)
    col *= sm(1., .55, r)[..., None]; return glowing(col * .8)


def egg(side):
    # Вселенная в семи оболочках (ШБ 6.16.37): внутри — светила, вокруг — земля, вода, огонь, воздух, эфир, совокупная энергия, ложное эго, каждая толще прежней
    pad = 1.16; x, y, z, r = ball(side, pad); an = np.arctan2(y, x); e = np.stack([np.cos(an), np.sin(an), r * 0], -1).astype(F); img = np.zeros((side, side, 4), F); wob = r * (1 + .012 * fbm(e * 2.2 + 5, 5)); th = 1.3 ** np.arange(7); th = th / th.sum() * .5; ed = .5 + np.concatenate([[0], np.cumsum(th)]); P = np.stack([x, y, r * 0 + 2], -1)
    pal = [((.03, .018, .01), (.24, .15, .085)), ((.002, .025, .05), (.05, .25, .32)), ((.12, .012, .0), (.95, .34, .05)), ((.05, .075, .1), (.3, .37, .43)), ((.012, .01, .06), (.13, .11, .36)), ((.09, .045, .01), (.55, .34, .12)), ((.02, .01, .016), (.17, .085, .11))]
    c = np.zeros((side, side, 3), F)
    for k in range(7):
        m = (wob >= ed[k]) & (wob < ed[k + 1]); u = (wob[m] - ed[k]) / (ed[k + 1] - ed[k]); q = np.stack([np.cos(an[m]) * 5, np.sin(an[m]) * 5, r[m] * 26 + k * 9], -1); t = np.clip(.5 + .8 * fbm(q + np.stack([fbm(q * .7 + 3, 4)] * 3, -1), 7) + (.35 * fbm(q * 3, 4, ridge=True) if k in (0, 2, 5) else 0), 0, 1); base = mix(C(*pal[k][0]), C(*pal[k][1]), t ** 1.5); c[m] = base * (.55 + .5 * np.sin(np.pi * u) ** .6)[..., None] + C(1., .9, .72) * (np.exp(-u * 26) * .55 + np.exp(-(1 - u) * 30) * .2)[..., None]
    core = wob < ed[0]; q = P[core] * 3.4; neb = np.clip(fbm(q + np.stack([fbm(q + 9, 4)] * 3, -1) * 1.4, 7) + .16, 0, 1); rc = r[core]; ci = C(.006, .012, .05) + (neb ** 1.7)[..., None] * C(.2, .32, .95) * .8 + (np.exp(-rc / .07) * 1.5 + np.exp(-rc / .22) * .2)[..., None] * C(1., .84, .56); rng = np.random.default_rng(7); f = np.zeros((side, side), F); n = 900; px = rng.integers(0, side, n); py = rng.integers(0, side, n)
    for i in range(n):
        b = rng.random() ** 5 * 1.6 + .12; w = 2 if rng.random() < .85 else 4; f[py[i]:py[i] + w, px[i]:px[i] + w] = b * 2
    c[core] = ci * (1 - .5 * (rc / .5) ** 4)[..., None] + f[core][..., None] * C(.9, .94, 1.); m = r < 1; n3 = np.stack([x, y, z], -1); L = LIGHT; lam = .5 + .75 * np.clip((n3 @ L), -.3, 1); c *= np.where(m, lam, 1)[..., None]; hv = nz(L + C(0, 0, 1)); sp = np.clip(n3 @ hv, 0, None); c += ((sp ** 120 * .3 + sp ** 14 * .035) * m)[..., None]; c += (((1 - z) ** 4) * m * .4 * (.3 + sm(-.4, .7, n3 @ L)))[..., None] * C(1., .86, .7)
    img[..., :3] = np.where(m[..., None], c, C(1., .82, .6)); d = np.clip(r - 1, 0, None); img[..., 3] = np.where(m, 1, (np.exp(-d * 40) * .8 + np.exp(-d * 12) * .16) * sm(pad - 1, (pad - 1) * .4, d)); return img


def river(side):
    # Вираджа: тёмная спокойная вода между двумя мирами, над тем берегом — свет духовного неба
    y, x = np.mgrid[0:side, 0:side].astype(F); s = 2. / side; x = (x + .5) * s - 1; y = 1 - (y + .5) * s; hz = .12; c = np.zeros((side, side, 3), F); sky = lambda dx, up: (np.exp(-np.hypot(dx * .8, up * 1.5) / .3) * 1.5 + np.exp(-np.hypot(dx * .5, up) / .75) * .34)[..., None] * C(1., .84, .58) + (np.exp(-up / .3) * .1)[..., None] * C(.5, .6, 1.); up = y >= hz; c[up] = sky(x[up], y[up] - hz)
    w = ~up; d = (hz - y[w]) + .004; Z = 1. / d; X = x[w] * Z; q = np.stack([X * 1.1, Z * 3.2, X * 0 + 1], -1); fade = np.exp(-Z / 34); h1 = fbm(q * 1.3, 6); h2 = fbm(q * 1.3 + C(.05, 0, 0), 6); h3 = fbm(q * 1.3 + C(0, .05, 0), 6); gx = (h2 - h1) / .05 * .05 * fade; gy = (h3 - h1) / .05 * .08 * fade; rx = x[w] + gx * 3.2; ru = np.abs(d * .9 + gy * 2.6); fr = .16 + .84 * np.exp(-d * 2.1); c[w] = sky(rx, ru) * fr[..., None] * 1.05 + C(.004, .014, .045) * (.6 + .5 * h1)[..., None] + (np.clip(h1 - .3, 0, 1) * fade * .3)[..., None] * C(.5, .62, .9)
    r = np.hypot(x * 1.0, (y - .02) * 1.35); v = sm(1., .45, r); return glowing(c * .62, v[..., None])


def light(side):
    # Сияние Брахмана: ровный безграничный свет, в нём дышат лучи
    y, x = np.mgrid[0:side, 0:side].astype(F); s = 2. / side; x = (x + .5) * s - 1; y = 1 - (y + .5) * s; r = np.hypot(x, y); an = np.arctan2(y, x); e = np.stack([np.cos(an), np.sin(an), r * .22], -1).astype(F); ray = np.clip(.5 + .9 * fbm(e * 3.1 + 3, 5) + .4 * fbm(e * 11 + 9, 4), 0, 1.3); mist = .8 + .5 * fbm(np.stack([x * 2, y * 2, r], -1) + 21, 6); i = np.exp(-(r / .2) ** 2) * 2.4 + np.exp(-r / .24) * (.6 + .9 * ray) + np.exp(-r / .5) * .42 * ray * mist; hot = np.clip(i / 2, 0, 1); return glowing(mix(C(1., .62, .3), C(1., .95, .86), hot ** .8) * i[..., None] * .62, sm(1., .5, r)[..., None])


WORLDS = {"wheel": wheel, "egg": egg, "river": river, "light": light, "earth": earth, "satya": satya, "mahar": mahar, "lower": lower, "shiva": shiva, "vaikuntha": vaikuntha, "ayodhya": ayodhya, "dvaraka": dvaraka, "goloka": goloka, "fire": fire}
if __name__ == "__main__":
    who = sys.argv[1] if len(sys.argv) > 1 else "all"; out = int(sys.argv[2]) if len(sys.argv) > 2 else 1100
    for k in (WORLDS if who == "all" else who.split(",")): save(WORLDS[k](out * 2), k, out)

#!/usr/bin/env python3
"""Огонь и светильник сцены «От одного огня». Слово владельца 28.12.2026: «Анимации с огоньками не естественная, нужно реалистичнее».

flame — 32 кадра одного дыхания пламени, замкнутых в кольцо: голубое прозрачное основание, тёмное место у фитиля, светлое тело, мягкий кончик.
diya — латунный светильник с гхи, посчитанный лучами. Запуск: python3 fire.py → apps/web/src/dhama/worlds/{flame,diya}.webp
"""
from pathlib import Path
import numpy as np
from PIL import Image
OUT = Path(__file__).resolve().parents[2] / "apps/web/src/dhama/worlds"; sm = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1)); T = 2 * np.pi


def flames(w=144, h=320, n=32, cols=8):
    sheet = np.zeros((h * (n // cols), w * cols, 4), np.float32); y, x = np.mgrid[0:h, 0:w].astype(np.float32); v = 1 - (y + .5) / h; u = ((x + .5) / w - .5) * 2 * w / h
    for f in range(n):
        t = f / n; H = .83 + .035 * np.sin(T * t + 1) + .025 * np.sin(2 * T * t + 2.2) + .012 * np.sin(3 * T * t); k = np.clip((v - .045) / H, 0, 1.2); lift = np.clip(k, 0, 1) ** 1.7
        c = lift * (.050 * np.sin(T * (t - .75 * k) + .4) + .026 * np.sin(T * (2 * t - 1.35 * k) + 1.9) + .012 * np.sin(T * (3 * t - 2.3 * k) + 4)); wob = 1 + .07 * np.sin(T * (2 * t - 1.6 * k)) * k + .05 * np.sin(T * (3 * t - 2.4 * k) + 2) * k
        kk = np.clip(k, 1e-4, 1); W = .215 * kk ** .52 * (1 - kk) ** .74 * 1.62 * wob + 1e-4; d = np.abs(u - c) / W; inside = np.clip(1 - d, 0, 1)
        body = sm(0, .55, inside) * sm(1.0, .9, k) * (k > 0); lum = sm(.04, .34, k) * (1 - .22 * sm(.62, 1, k)); core = sm(.15, .95, inside) * sm(.12, .4, k) * sm(1., .62, k); dark = np.exp(-((u - c) / .032) ** 2 - ((k - .1) / .085) ** 2)
        blue = np.exp(-((k - .07) / .075) ** 2) * sm(0, .35, inside) * (1 - .45 * sm(.35, .9, inside)); rim = np.exp(-((d - .96) / .13) ** 2) * sm(.1, .4, k) * sm(1.02, .8, k)
        rgb = (body * lum)[..., None] * np.array([1.25, .74, .27]) + (core * lum)[..., None] * np.array([1.1, .98, .66]) + (rim * .35)[..., None] * np.array([1., .36, .05]) + (blue * .55)[..., None] * np.array([.16, .32, 1.]); rgb *= (1 - .72 * dark)[..., None]
        glow = np.exp(-np.clip(d - 1, 0, None) * W / .035) * sm(.0, .3, k) * sm(1.12, .8, k) * (d > 1); rgb += (glow * .17)[..., None] * np.array([1., .5, .13]); rgb = 1 - np.exp(-rgb * 1.55); edge = np.minimum(np.minimum(x, w - 1 - x) / 10, np.minimum(y, h - 1 - y) / 6).clip(0, 1); a = rgb.max(-1) * edge
        i, j = f // cols, f % cols; sheet[i * h:(i + 1) * h, j * w:(j + 1) * w, :3] = rgb / np.maximum(rgb.max(-1), 1e-3)[..., None]; sheet[i * h:(i + 1) * h, j * w:(j + 1) * w, 3] = a
    return sheet


def lamp(W=900, H=620, ss=2):
    w, h = W * ss, H * ss; y, x = np.mgrid[0:h, 0:w].astype(np.float32); s = 2.5 / w; px = (x + .5 - w / 2) * s; py = -(y + .5 - h * .43) * s; tilt = np.radians(17); f = np.array([0, -np.sin(tilt), -np.cos(tilt)]); up = np.array([0, np.cos(tilt), -np.sin(tilt)]); o = np.stack([px, py * up[1], py * up[2]], -1).astype(np.float32) - f * 4; f = f.astype(np.float32)
    def sdf(p):   # чаша на ножке: тело вращения с тонкой стенкой, внутри — гхи
        r = np.hypot(p[..., 0], p[..., 2]); yy = p[..., 1]; R = .98; bowl = np.sqrt((r / R) ** 2 + ((yy) / .52) ** 2 + 1e-9); g = np.sqrt((r / R ** 2) ** 2 + (yy / .52 ** 2) ** 2 + 1e-9); d = (bowl - 1) * bowl / g; shell = np.maximum(np.abs(d + .03) - .03, yy); lip = np.hypot(r - .968, yy) - .042; foot = np.maximum(np.abs(yy + .575) - .035, r - .36 - .05 * np.cos((yy + .575) * 30)); neck = np.maximum(np.abs(yy + .52) - .06, r - .25); ring = np.hypot(r - .27, yy + .515) - .035; ghee = np.maximum(d + .02, yy + .075)
        band = np.hypot(r - .925 * np.sqrt(np.clip(1 - (.16 / .52) ** 2, 0, 1)) - .045, yy + .16) - .016
        m = np.stack([shell, lip, foot, neck, ring, band], 0).min(0); return np.minimum(m, ghee), ghee < m
    t = np.full((h, w), 2.4, np.float32)
    for _ in range(70): t += np.clip(sdf(o + f * t[..., None])[0], -.05, .4) * .8
    P = o + f * t[..., None]; d0, is_g = sdf(P); hit = (d0 < .004) & (t < 6); e = .002; N = np.stack([sdf(P + np.eye(3, dtype=np.float32)[i] * e)[0] - sdf(P - np.eye(3, dtype=np.float32)[i] * e)[0] for i in range(3)], -1); N /= np.linalg.norm(N, axis=-1, keepdims=True) + 1e-9
    fire = np.array([0, .55, 0], np.float32); L = fire - P; dl = np.linalg.norm(L, axis=-1, keepdims=True); L = L / dl; V = -f; R = 2 * (N @ V)[..., None] * N - V; nl = np.clip((N * L).sum(-1), 0, 1); fr = .5 + .5 * (1 - np.clip(N @ V, 0, 1)) ** 5
    env = lambda q: .05 + .9 * np.exp(-((q[..., 1] - .42) / .1) ** 2) * (.4 + .6 * np.exp(-((q[..., 0] + .55) / .42) ** 2)) + .55 * np.exp(-((q[..., 1] + .08) / .07) ** 2) * np.exp(-((q[..., 0] - .5) / .5) ** 2) + .22 * sm(.2, 1, q[..., 1]) + .75 * np.exp(-((q[..., 0] + .62) / .17) ** 2) * np.exp(-((q[..., 1] + .05) / .5) ** 2) + .4 * np.exp(-((q[..., 0] - .78) / .1) ** 2) * np.exp(-((q[..., 1] + .05) / .5) ** 2) + .12 * np.exp(-((q[..., 0] + .1) / .5) ** 2); spec = np.clip((R * L).sum(-1), 0, 1); occ = np.clip(1 - np.hypot(P[..., 0], P[..., 2]) * 0 + P[..., 1] * .9, .22, 1)
    brass = np.array([1., .62, .22]); hammer = 1 + .10 * np.sin(np.arctan2(P[..., 0], P[..., 2]) * 48) * np.exp(-((P[..., 1] + .29) / .09) ** 2); out = (P[..., 1] < -.01) & (np.hypot(P[..., 0], P[..., 2]) > .5)
    lit = brass * (env(R) * fr * hammer)[..., None] * 1.0 * occ[..., None] + brass * (nl * (.55 / dl[..., 0] ** 2) * np.where(out, .06, 1.) + spec ** 40 * 1.1 * np.where(out, .1, 1.))[..., None]
    rr = np.hypot(P[..., 0], P[..., 2]); gh = np.array([1., .62, .16]) * (.10 + 1.15 * np.exp(-rr / .24) + .32 * np.exp(-rr / .6))[..., None] + ((np.exp(-(P[..., 0] / .035) ** 2) * .9 + np.exp(-(P[..., 0] / .11) ** 2) * .25) * np.exp(-((P[..., 2] - .3) / .17) ** 2))[..., None] * np.array([1., .8, .45]); col = np.where(is_g[..., None], gh, lit); wick = (np.abs(px) < .02 - .05 * np.clip(py, 0, 1)) & (py > -.03) & (py < .11); col = np.where(wick[..., None], np.array([.16, .07, .03]) + np.array([1.6, .6, .15]) * sm(.07, .13, py)[..., None], col); a = (hit | wick).astype(np.float32)
    col = np.clip(col, 0, None) * .8; col = np.clip(col * (2.51 * col + .03) / (col * (2.43 * col + .59) + .14), 0, 1) ** (1 / 2.2); im = np.concatenate([col * a[..., None], a[..., None]], -1).reshape(H, ss, W, ss, 4).mean((1, 3)); al = im[..., 3:]; return np.concatenate([im[..., :3] / np.maximum(al, 1e-3), al], -1)


if __name__ == "__main__":
    for name, a in (("flame", flames()), ("diya", lamp())):
        im = Image.fromarray((np.clip(a, 0, 1) * 255 + .5).astype(np.uint8), "RGBA"); p = OUT / f"{name}.webp"; im.save(p, quality=88, alpha_quality=92, method=6); print(name, im.size, p.stat().st_size // 1024, "КБ")

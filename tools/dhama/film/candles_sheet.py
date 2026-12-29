#!/usr/bin/env python3
"""Лист света для сцены «свечи»: шесть снимков candles.py, у каждого мягкое сияние вокруг пламени, 3×2 клетки. Клетка хранит корень из света: в тенях остаётся больше ступеней.
   python3 candles_sheet.py <папка со снимками> <куда>"""
import sys
import numpy as np
from PIL import Image
SRC, OUT = sys.argv[1], sys.argv[2]
NAMES = ["first", "second", "full", "parts", "avatars", "lotus"]
def lin(im): a = np.asarray(im.convert("RGB")).astype("f4") / 255; return np.where(a <= .04045, a / 12.92, ((a + .055) / 1.055) ** 2.4)
def glow(a, k, g, cut):   # размытие в частотах: свет складывается без ступеней
    n = a.shape[0]; m = 2 * n; f = np.fft.fftfreq(m)[:, None], np.fft.rfftfreq(m)[None, :]; s = k * n; H = np.exp(-2 * (np.pi * s) ** 2 * (f[0] ** 2 + f[1] ** 2))
    return np.stack([np.fft.irfft2(np.fft.rfft2(np.clip(a[..., c] - cut, 0, 1), (m, m)) * H, (m, m))[:n, :n] for c in range(3)], -1) * g
def code(x):   # обратное к чтению в шейдере: c*c*(.2+.8c)
    t = np.linspace(0, 1, 4096); return np.interp(np.clip(x, 0, 1), t * t * (.2 + .8 * t), t)
for key, side, q in (("d", 1300, 93), ("m", 900, 93)):
    W = Image.new("RGB", (side * 3, side * 2))
    for i, n in enumerate(NAMES):
        im = Image.open(f"{SRC}/{n}.png"); a = lin(im); tint = np.array([1, .56, .24]) if n != "lotus" else np.array([1, .45, .50])
        a = a + (glow(a, .006, .30, .55) + glow(a, .022, .55, .55) + glow(a, .07, .85, .55)) * tint * (.42 if n == "avatars" else 1)
        y = np.linspace(0, 1, a.shape[0])[:, None, None]; a = a * np.clip((1 - y) / .10, 0, 1)
        W.paste(Image.fromarray((code(a) * 255 + .5).clip(0, 255).astype("u1")).resize((side, side), Image.LANCZOS), (i % 3 * side, i // 3 * side))
    W.save(f"{OUT}/candles-{key}.webp", quality=q, method=6, use_sharp_yuv=True)

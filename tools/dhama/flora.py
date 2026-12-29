#!/usr/bin/env python3
"""Живая флора презентации: листья, цветы, бутоны, плоды, лотосы и кроны, посчитанные как объём под мягким светом.
Запуск: python3 tools/dhama/flora.py <куда положить>. На выходе — flora.webp (лист с рисунками) и координаты для flora.ts."""
import json, sys
import numpy as np
from PIL import Image, ImageFilter

RND = np.random.default_rng(108)
def smooth(x): x = np.clip(x, 0, 1); return x * x * (3 - 2 * x)
def lerp(a, b, k): return a + (b - a) * k[..., None]
def col(*c): return np.array(c, float) / 255
def noise(n, cells, seed):
    r = np.random.default_rng(seed); im = Image.fromarray((r.random((cells + 3, cells + 3)) * 255).astype("uint8")); return np.asarray(im.resize((n, n), Image.BICUBIC), float) / 255
def light(H, px, up=(-0.45, -0.62, 0.9), bump=1.0):
    """Свет сверху слева: рассеянный и широкий мягкий блик."""
    gy, gx = np.gradient(H); N = np.dstack([-gx / px * bump, -gy / px * bump, np.ones_like(H)]); N /= np.linalg.norm(N, axis=2, keepdims=True)
    L = np.array(up) / np.linalg.norm(up); d = np.clip((N * L).sum(2), 0, 1); V = L + np.array([0, 0, 1]); V /= np.linalg.norm(V); s = np.clip((N * V).sum(2), 0, 1) ** 26
    return d, s
def img(rgb, a, n):
    A = np.dstack([np.clip(rgb, 0, 1), np.clip(a, 0, 1)]); A[..., :3] *= A[..., 3:]; P = Image.fromarray((A * 255).round().astype("uint8"), "RGBa"); return P.resize((n, n), Image.LANCZOS).convert("RGBA")
def shade(p, r, k):
    """Тень детали на то, что под ней."""
    a = p.getchannel("A").filter(ImageFilter.GaussianBlur(r)).point(lambda v: int(v * k)); s = Image.new("RGBA", p.size, (24, 14, 10, 0)); s.putalpha(a); return s

def blade(n, W, base, tone, seed, curve=0.05, veins=8, heart=0.0, dull=0.0, fold=0.0):
    """Лист: от черешка слева к округлому кончику справа."""
    q = n * 2; y, x = np.mgrid[0:q, 0:q] / q; s = (x - 0.04) / 0.92; mid = 0.5 + curve * np.sin(np.clip(s, 0, 1) * np.pi * 0.9) - curve * 0.4
    s_ = np.clip(s, 1e-4, 1 - 1e-4); prof = W * (s_ ** base) * ((1 - s_) ** 0.62); prof *= (base + 0.62) ** (base + 0.62) / (base ** base * 0.62 ** 0.62)
    prof *= 1 + 0.018 * np.sin(s_ * 31 + seed) + 0.014 * np.sin(s_ * 17 + seed * 2)
    v = (y - mid) / prof; av = np.abs(v); inside = smooth((1 - av) * prof * q / 2.4 + 0.5) * (s > 0) * (s < 1)
    k = s_ - 0.2 * av ** 1.25 * (1 - 0.35 * s_) + (0.012 * np.sign(v)); ph = (k * veins + 0.25) % 1; dv = np.minimum(ph, 1 - ph) / veins
    vein = np.exp(-(dv / 0.0075) ** 2) * smooth(av / 0.05) * (1 - smooth((av - 0.72) / 0.26)); rib = np.exp(-(av * prof / (0.0085 * (1.15 - 0.85 * s_))) ** 2)
    fine = noise(q, 70, seed); soft = noise(q, 7, seed + 1)
    H = 0.05 * (np.sin(np.clip(av, 0, 1) * np.pi * 0.62) - fold * av) + 0.0075 * np.abs(np.sin(ph * np.pi)) ** 0.6 * (1 - av ** 3) - 0.010 * np.exp(-(av * prof / 0.02) ** 2) + 0.0016 * fine + 0.018 * soft + 0.012 * np.sin(s_ * 5 + v * 1.4 + seed)
    d, sp = light(H, 1 / q, bump=0.62)
    deep, lit, young = tone; c = lerp(np.broadcast_to(deep, (q, q, 3)), np.broadcast_to(lit, (q, q, 3)), np.clip(0.18 + 0.62 * soft + 0.22 * s_ - 0.12 * (1 - av), 0, 1))
    c = lerp(c, np.broadcast_to(young, (q, q, 3)), np.clip(0.75 * rib + 0.42 * vein + 0.22 * smooth((av - 0.86) / 0.14), 0, 1)); c = c * (0.93 + 0.12 * fine[..., None])
    sun = col(255, 240, 200); c = c * (0.34 + 0.86 * d[..., None]) + sun * (0.13 * sp * (1 - dull))[..., None] + young * (0.05 * smooth(av))[..., None]
    if dull: g = c.mean(2, keepdims=True); c = c * (1 - dull) + (g * col(214, 178, 150) * 1.05) * dull; spot = smooth((noise(q, 16, seed + 4) - 0.62) / 0.16); c *= (1 - 0.45 * dull * spot)[..., None]
    return img(c, inside, n)

def petal(n, W, inner, outer, edge, seed, base=0.8, tip=0.42, cup=0.05, lines=9, glow=0.0):
    """Лепесток: узкий у сердцевины, широкий и округлый у края."""
    q = n * 2; y, x = np.mgrid[0:q, 0:q] / q; s = np.clip((x - 0.02) / 0.95, 1e-4, 1 - 1e-4); prof = W * s ** base * (1 - s) ** tip * (base + tip) ** (base + tip) / (base ** base * tip ** tip); prof *= 1 + 0.02 * np.sin(s * 14 + seed)
    v = (y - 0.5 - 0.012 * np.sin(s * 4 + seed)) / prof; av = np.abs(v); a = smooth((1 - av) * prof * q / 2.6 + 0.5) * (x > 0.02) * (x < 0.97)
    ln = 0.5 + 0.5 * np.cos(v * np.pi * lines); soft = noise(q, 6, seed); H = cup * av ** 2 * smooth(s * 1.6) + 0.0013 * ln * (1 - s * 0.55) * smooth(s * 3) + 0.02 * soft - 0.045 * smooth((s - 0.6) / 0.4) ** 2
    d, sp = light(H, 1 / q, bump=0.55); c = lerp(np.broadcast_to(inner, (q, q, 3)), np.broadcast_to(outer, (q, q, 3)), smooth((s - 0.08) / 0.8) * (0.86 + 0.28 * soft)); c = lerp(c, np.broadcast_to(edge, (q, q, 3)), np.clip(0.5 * smooth((av - 0.62) / 0.38) + 0.10 * ln * (1 - s), 0, 1))
    c = c * (0.5 + 0.62 * d[..., None]) + 0.07 * sp[..., None] + glow * c * smooth((s - 0.3) / 0.7)[..., None]; return img(c, a, n)

def around(n, rows, drop=0.012, squash=1.0):
    """Венчик из лепестков: каждый следующий ряд бросает мягкую тень на предыдущий."""
    q = n * 2; out = Image.new("RGBA", (q, q)); r = np.random.default_rng(7)
    for pet, cnt, size, off, turn in rows:
        L = int(q * size / 2); order = list(range(cnt)); order = order[::2] + order[1::2]
        for i in order:
            z = int(L * (0.95 + 0.08 * r.random())); p = pet[i % len(pet)].resize((z, z), Image.LANCZOS); can = Image.new("RGBA", (q, q)); can.paste(p, (q // 2 + int(off * q), q // 2 - z // 2)); can = can.rotate(-(i / cnt * 360 + turn + (r.random() - 0.5) * 7), Image.BICUBIC)
            out.alpha_composite(shade(can, q * drop, 0.42)); out.alpha_composite(can)
    return out
def dots(im, pts):
    q = im.size[0]; Y, X = np.mgrid[0:q, 0:q]
    for x, y, r, c in pts:
        x, y, r = x * q, y * q, r * q; b = tuple(int(v) for v in (max(0, x - r * 2.4), max(0, y - r * 2.4), min(q, x + r * 2.4), min(q, y + r * 2.4))); X1, Y1 = X[b[1]:b[3], b[0]:b[2]], Y[b[1]:b[3], b[0]:b[2]]; d = np.hypot(X1 - x, Y1 - y) / r; z = np.sqrt(np.clip(1 - d * d, 0, 1)); l = np.clip((-(X1 - x) / r * 0.45 - (Y1 - y) / r * 0.62 + z * 0.8), 0, 1)
        sh = np.clip(1 - np.hypot(X1 - x - r * 0.3, Y1 - y - r * 0.5) / r / 1.7, 0, 1) * 0.35; S = np.zeros((*d.shape, 4)); S[..., 3] = sh; im.alpha_composite(Image.fromarray((S * 255).astype("uint8"), "RGBA"), (b[0], b[1]))
        A = np.dstack([np.clip(c * (0.5 + 0.62 * l[..., None]) + 0.22 * (l[..., None] ** 9), 0, 1), smooth((1 - d) * r / 1.6 + 0.4)]); im.alpha_composite(Image.fromarray((A * 255).astype("uint8"), "RGBA"), (b[0], b[1]))
    return im

GREEN = [(col(40, 62, 38), col(96, 120, 68), col(180, 192, 136)), (col(48, 72, 44), col(112, 134, 78), col(192, 202, 146)), (col(36, 56, 40), col(82, 106, 68), col(166, 182, 130))]
YOUNG = (col(98, 118, 62), col(160, 174, 104), col(216, 218, 168))
def leaves():
    return {"leaf0": blade(300, 0.27, 0.5, GREEN[0], 3, 0.05, 8), "leaf1": blade(300, 0.31, 0.44, GREEN[1], 11, -0.045, 7), "leaf2": blade(300, 0.24, 0.55, GREEN[2], 23, 0.07, 9),
            "young": blade(240, 0.2, 0.6, YOUNG, 31, 0.08, 8, fold=0.35), "dry": blade(240, 0.2, 0.6, (col(74, 62, 40), col(122, 104, 66), col(170, 150, 108)), 41, -0.1, 8, dull=0.55)}
def blossom():
    w = [petal(420, 0.27, col(236, 224, 176), col(252, 247, 236), col(255, 252, 246), s, base=0.62, tip=0.4, cup=0.09, lines=7) for s in (2, 5, 9)]
    f = around(300, [(w, 5, 0.94, 0.012, -90)], 0.016); r = np.random.default_rng(3); pts = [(0.5 + 0.034 * np.cos(a) * (0.5 + r.random()), 0.5 + 0.034 * np.sin(a) * (0.5 + r.random()), 0.011, col(226, 178, 74)) for a in np.linspace(0, 6.28, 11)[:-1]] + [(0.5, 0.5, 0.017, col(196, 200, 112))]
    out = {"flower": dots(f, pts).resize((300, 300), Image.LANCZOS)}
    b = Image.new("RGBA", (480, 480)); pw = [petal(400, 0.2, col(206, 212, 150), col(250, 244, 226), col(255, 251, 240), s, base=0.7, tip=0.5, cup=0.03, lines=5) for s in (4, 8, 12)]
    for p, a in ((pw[0], 13), (pw[1], -13), (pw[2], 0)):
        c = Image.new("RGBA", (480, 480)); c.paste(p, (60, 40)); c = c.rotate(a, Image.BICUBIC, center=(70, 240)); b.alpha_composite(shade(c, 7, 0.4)); b.alpha_composite(c)
    cal = blade(150, 0.2, 0.5, GREEN[1], 5, 0.0, 5)
    for a in (26, -26, 0): c = Image.new("RGBA", (480, 480)); c.paste(cal, (50, 165)); b.alpha_composite(c.rotate(a, Image.BICUBIC, center=(62, 240)))
    out["bud"] = b.resize((240, 240), Image.LANCZOS); return out
def fruit():
    """Спелый плод: манго, черешок сверху."""
    n = 260; q = n * 2; y, x = np.mgrid[0:q, 0:q] / q * 2 - 1; Y = y - 0.03; X = x + 0.13 * (Y ** 2) - 0.04; rx = 0.62 + 0.09 * np.sin((Y + 0.25) * 1.5); d = np.sqrt((X / rx) ** 2 + (Y / 0.84) ** 2); z = np.sqrt(np.clip(1 - d * d, 0, 1)); L, s = light(z * 0.62, 1 / q * 2, bump=1.0); soft = noise(q, 5, 8); fine = noise(q, 110, 9)
    c = lerp(np.broadcast_to(col(226, 158, 48), (q, q, 3)), np.broadcast_to(col(204, 84, 44), (q, q, 3)), smooth((0.35 - Y * 0.7 - X * 0.5 + (soft - 0.5) * 0.7) / 1.1)); c = lerp(c, np.broadcast_to(col(150, 158, 72), (q, q, 3)), 0.5 * smooth((-Y - 0.5) / 0.4) * soft); c *= (0.96 + 0.08 * fine[..., None]); c = np.where((fine > 0.86)[..., None], c * 1.08, c)
    c = c * (0.3 + 0.88 * L[..., None]) + col(255, 236, 206) * (0.34 * s)[..., None] + col(255, 176, 90) * (0.10 * (1 - z) ** 3)[..., None]; return {"fruit": img(c, smooth((1 - d) * q * 0.25), n)}
def lotus(only=None):
    out = {}; T = {"pink": (col(250, 238, 226), col(206, 136, 150), col(236, 196, 198)), "blue": (col(230, 233, 242), col(108, 120, 170), col(176, 186, 216)), "gold": (col(252, 243, 218), col(208, 162, 96), col(240, 216, 164))}
    for name, (i, o, e) in T.items():
        if only and name != only: continue
        P = lambda W, s, k: petal(500, W, i, o * k + i * (1 - k), e, s, base=0.72, tip=0.52, cup=0.10, lines=13); big = [P(0.2, s, 1) for s in (1, 6)]; mid = [P(0.2, s, 0.78) for s in (3, 8)]; sml = [P(0.21, s, 0.5) for s in (4, 9)]; tiny = [P(0.22, s, 0.28) for s in (5, 10)]
        f = around(560, [(big, 11, 0.98, 0, 0), (mid, 11, 0.8, 0, 16), (sml, 9, 0.6, 0, 5), (tiny, 7, 0.42, 0, 22)], 0.011); r = np.random.default_rng(5); st = []
        for a in np.linspace(0, 6.283, 47)[:-1]: k = 0.075 + 0.03 * r.random(); st.append((0.5 + k * np.cos(a), 0.5 + k * np.sin(a), 0.0065, col(240, 196, 96)))
        st.append((0.5, 0.5, 0.062, col(190, 190, 102))); st += [(0.5 + 0.036 * np.cos(a), 0.5 + 0.036 * np.sin(a), 0.0075, col(222, 214, 138)) for a in np.linspace(0, 6.283, 8)[:-1]] + [(0.5, 0.5, 0.0075, col(222, 214, 138))]
        out["lotus_" + name] = dots(f, st).resize((560, 560), Image.LANCZOS)
        if name == "gold": out["petal"] = P(0.27, 12, 0.85).resize((360, 360), Image.LANCZOS)
    return out
def crowns(L):
    """Роща и остров: купол из сотен настоящих листьев, верх освещён."""
    out = {}
    for name, seed, cnt in (("wood", 5, 1500), ("isle", 9, 1700)):
        q = 640; im = Image.new("RGBA", (q, q)); r = np.random.default_rng(seed); isle = name == "isle"; items = []
        hubs = [(0.5, 0.47, 0.25)] + [(0.5 + (0.27 if isle else 0.21) * np.cos(a), 0.52 + 0.13 * np.sin(a), 0.16 + 0.05 * r.random()) for a in np.linspace(0, 6.28, 9)[:-1]]
        for _ in range(cnt):
            hx, hy, hr = hubs[r.integers(len(hubs))]; a, d = r.random() * 6.283, r.random() ** 0.6; x, y = hx + np.cos(a) * d * hr, hy + np.sin(a) * d * hr * 0.86; lit = np.clip(0.56 - (y - hy) / hr * 0.5 - (x - hx) / hr * 0.2 - max(0, (y - 0.52) * 0.9) + (r.random() - 0.5) * 0.2, 0.1, 1.05); items.append((hy + d * 0.02 + (1 - d) * 0.05, x, y, lit, a))
        items.sort(key=lambda v: v[3] + v[0] * 0.6)
        for _, x, y, lit, a in items:
            s = L[["leaf0", "leaf1", "leaf2", "young"][min(3, int(r.random() * 3.3))]]; z = int(q * (0.04 + 0.024 * r.random())); p = s.resize((z, z), Image.LANCZOS).rotate(np.degrees(-a) + (r.random() - 0.5) * 80, Image.BICUBIC); al = p.getchannel("A"); p = Image.eval(p.convert("RGB"), lambda v, k=lit: min(255, int(v * (0.2 + 1.02 * k ** 1.5)))); p.putalpha(al); im.alpha_composite(p, (max(0, min(q - z, int(x * q - z / 2))), max(0, min(q - z, int(y * q - z / 2)))))
        out[name] = im.resize((320, 320), Image.LANCZOS)
    return out
def main(to):
    from multiprocessing import Pool
    with Pool(3) as pool:
        flowers = pool.map_async(lotus, ["pink", "blue", "gold"]); S = leaves(); S.update(blossom()); S.update(fruit()); S.update(crowns(S))
        for part in flowers.get(): S.update(part)
    W = 1760; x = y = row = 0; at = {}
    for k, im in sorted(S.items(), key=lambda v: -v[1].size[1]):
        n = im.size[0]
        if x + n > W: x, y, row = 0, y + row + 4, 0
        at[k] = [x, y, n]; x += n + 4; row = max(row, n)
    sheet = Image.new("RGBA", (W, y + row))
    for k, im in S.items(): sheet.paste(im, tuple(at[k][:2]))
    sheet.save(to + "/flora.webp", quality=82, method=6, alpha_quality=88); bg = Image.new("RGBA", sheet.size, (0, 0, 0, 255)); bg.alpha_composite(sheet); bg.convert("RGB").save(to + "/preview.png"); print(sheet.size, json.dumps(at))
if __name__ == "__main__": main(sys.argv[1])

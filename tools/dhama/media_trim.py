#!/usr/bin/env python3
"""Снимки, у которых поля стали частью картинки: чёрные полосы от видеокадра, белые от скриншота.

Находит ровную полосу у края с резкой границей и делает чистые копии без неё: t640/clean/<ключ>.jpg и
t1280/clean/<ключ>.webp. Сам снимок не режется — уходит только поле; исходник не меняется. Список и новые
размеры кладёт в OUT, страница узнаёт о чистой копии из dims в docs/data/dhama/original-extras.json.
"""
import io, json, os, re, sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent))
import visits_media as vm
from PIL import Image, ImageOps, ImageStat

s3 = vm.s3(); OUT = Path(os.environ.get("OUT", "/tmp/audit")); OUT.mkdir(parents=True, exist_ok=True)
CACHE = "public, max-age=31536000, immutable"


# у этих снимков поле не ровное: полоса с кнопками телефона внизу
HAND = {"site/19e5b579b57b483d727c.jpeg": (0, 0, 0, 0.049)}


def band(g, side):
    """Ширина ровного поля с одной стороны (в долях) или 0."""
    r = {"l": 0, "t": 90, "r": 180, "b": 270}[side]; a = g.rotate(r, expand=True) if r else g   # поле всегда слева
    if side == "t": a = g.transpose(Image.ROTATE_90)
    if side == "b": a = g.transpose(Image.ROTATE_270)
    W, H = a.size; base = None; n = 0
    for x in range(W // 2):
        col = a.crop((x, 0, x + 1, H)); st = ImageStat.Stat(col); m, sd = st.mean[0], st.stddev[0]
        if base is None:
            if sd > 3.2 or not (m < 14 or m > 246): return 0
            base = m
        if sd > 3.6 or abs(m - base) > 5: break
        n += 1
    else: return 0
    if n < 3 or n / W < 0.008: return 0
    into = ImageStat.Stat(a.crop((min(n + 3, W - 4), 0, min(n + 9, W), H))).mean[0]
    return (n + 2) / W if abs(into - base) > 9 else 0


def one(k):
    try:
        im = ImageOps.exif_transpose(Image.open(io.BytesIO(s3.get_object(Bucket=vm.BUCKET, Key=k)["Body"].read()))).convert("RGB")
        g = im.convert("L"); g.thumbnail((700, 700), Image.BILINEAR); l, r = band(g, "l"), band(g, "r")
        g = g.crop((round(l * g.width), 0, g.width - round(r * g.width), g.height)); t, b = band(g, "t"), band(g, "b")
        if k in HAND: l, t, r, b = HAND[k]
        if not (l or r or t or b): return k, None
        W, H = im.size; c = im.crop((round(l * W), round(t * H), W - round(r * W), H - round(b * H)))
        stem = re.sub(r"\.[A-Za-z0-9]+$", "", k); buf = io.BytesIO(); a = c.copy()
        side = 1280 if a.height >= a.width else 1920
        if a.width > side: a = a.resize((side, round(a.height * side / a.width)), Image.LANCZOS)
        a.save(buf, "WEBP", quality=86, method=5); s3.put_object(Bucket=vm.BUCKET, Key=f"t1280/clean/{stem}.webp", Body=buf.getvalue(), ContentType="image/webp", CacheControl=CACHE)
        s = c if c.width <= 640 else c.resize((640, round(c.height * 640 / c.width)), Image.LANCZOS)
        buf = io.BytesIO(); s.save(buf, "JPEG", quality=84); s3.put_object(Bucket=vm.BUCKET, Key=f"t640/clean/{stem}.jpg", Body=buf.getvalue(), ContentType="image/jpeg", CacheControl=CACHE)
        th = im.copy(); th.thumbnail((240, 240)); tc = c.copy(); tc.thumbnail((240, 240)); pair = Image.new("RGB", (490, 245), (90, 20, 90)); pair.paste(th, (0, 0)); pair.paste(tc, (248, 0))
        return k, {"was": [W, H], "now": list(c.size), "cut": [round(x, 3) for x in (l, t, r, b)], "pic": pair}
    except Exception as e:
        print(f"::warning::{k}: {type(e).__name__} {e}", flush=True); return k, None


keys = []
for p in ("site/", "guests/", "chronicle/"):
    for page in s3.get_paginator("list_objects_v2").paginate(Bucket=vm.BUCKET, Prefix=p):
        keys += [o["Key"] for o in page.get("Contents", []) if re.search(r"\.(jpe?g|png|webp)$", o["Key"], re.I) and not o["Key"].startswith("site/acharya/")]
with ThreadPoolExecutor(6) as ex: found = {k: v for k, v in ex.map(one, keys) if v}
pics = [(k, v.pop("pic")) for k, v in found.items()]
for i in range(0, len(pics), 24):
    s = Image.new("RGB", (490 * 3, 245 * 8))
    for j, (k, p) in enumerate(pics[i:i + 24]): s.paste(p, (490 * (j % 3), 245 * (j // 3)))
    s.save(OUT / f"trim-{i // 24}.jpg", quality=80)
(OUT / "trim.json").write_text(json.dumps(found, ensure_ascii=False, indent=0), encoding="utf-8")
print(f"::notice::снимков {len(keys)}, с полями {len(found)}")

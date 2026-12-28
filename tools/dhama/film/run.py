#!/usr/bin/env python3
"""Кадры фильма сцены: Blender считает настоящий свет, готовые кадры ложатся в своё хранилище film/<сцена>/<d|m>/NNN.webp.
   d — для широкого экрана, m — середина кадра для телефона. SHEET=1 — только показать, ничего не выкладывать."""
import io, os, subprocess, sys
from pathlib import Path
import numpy as np
from PIL import Image, ImageFilter
E = os.environ; HERE = Path(__file__).resolve().parent; OUT = Path("/tmp/film"); OUT.mkdir(exist_ok=True)
scene, n, part, of, spp = E["SCENE"], int(E["FRAMES"]), int(E["PART"]), int(E["OF"]), E["SPP"]; w, h = E["SIZE"].split(); sheet = E.get("SHEET", "")


def bloom(im):
    """Мягкое сияние вокруг самого светлого, как у настоящего объектива."""
    a = np.asarray(im.convert("RGB")).astype("f4") / 255; hi = np.clip(a - 0.62, 0, 1) * a; out = a
    for k, g in ((0.004, 0.32), (0.018, 0.34), (0.06, 0.30)):
        b = Image.fromarray((np.clip(hi, 0, 1) * 255).astype("u1")).filter(ImageFilter.GaussianBlur(a.shape[1] * k)); out = 1 - (1 - out) * (1 - np.asarray(b).astype("f4") / 255 * g)
    return Image.fromarray((np.clip(out, 0, 1) * 255).astype("u1"))


s3 = None
if not sheet:
    sys.path.insert(0, str(HERE.parent)); import visits_media as vm; s3 = vm.s3()
want = [i for a in (E.get("ONLY") or f"0-{n - 1}").split(",") for i in range(int(a.split("-")[0]), int(a.split("-")[-1]) + 1)]   # фильм снимается частями: только эти кадры
for i in want[part::of]:
    png = OUT / f"{i:03d}.png"; r = subprocess.run([sys.executable, str(HERE / f"{scene}.py"), "--", f"t={i / (n - 1):.5f}", f"w={w}", f"h={h}", f"spp={spp}", f"out={png}"], capture_output=True, text=True)
    if not png.exists(): print(r.stdout[-1500:], r.stderr[-1500:]); raise SystemExit(f"кадр {i} не вышел")
    im = bloom(Image.open(png)); png.unlink(); print("кадр", i, [x for x in r.stdout.split("\n") if x.startswith("сек")], flush=True)
    if sheet: im.save(OUT / f"{i:03d}.jpg", quality=88); continue
    side = round(im.height * 0.96); x = (im.width - side) // 2; phone = im.crop((x, 0, x + side, im.height)); phone = phone.resize((800, round(800 * phone.height / phone.width)), Image.LANCZOS)
    for key, pic, q in (("d", im, 64), ("m", phone, 60)):
        b = io.BytesIO(); pic.save(b, "WEBP", quality=q, method=6); s3.put_object(Bucket=vm.BUCKET, Key=f"film/{scene}{E.get('VER', '')}/{key}/{i:03d}.webp", Body=b.getvalue(), ContentType="image/webp", CacheControl="public, max-age=31536000, immutable")

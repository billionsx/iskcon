#!/usr/bin/env python3
"""Миниатюры обложек личностей для списков.

Обложки карточек (образы с алтаря Дхамы и свободные образы Викисклада) лежат в хранилище шириной до
1600 px — в строке списка это мегабайты на экран. Здесь из каждой делается квадрат 320 px:
thumbs/<исходный ключ>.jpg. Источник списка — карты в коде приложения (personaGallery.ts,
commonsImages.ts). Идемпотентен: готовые миниатюры пропускает. Env: как у visits_media.py · FORCE=1.
"""
import io, os, re, sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "dhama"))
import visits_media as vm
from PIL import Image, ImageOps

SRC = vm.ROOT / "apps" / "web" / "src"
text = (SRC / "personaGallery.ts").read_text(encoding="utf-8").split("export const DHAMA_MURTI", 1)[1] + (SRC / "commonsImages.ts").read_text(encoding="utf-8")
keys = sorted(set(re.findall(r'"/media/((?:site|personalities/commons)/[^"]+)"', text)))
# у снимков, где человек стоит не по центру, точка кадра задана в карте MURTI_POS и в поле pos
POS = {m[0]: (float(m[1]) / 100, float(m[2]) / 100) for m in re.findall(r'"/media/([^"]+)": "([\d.]+)% ([\d.]+)%"', text)}
POS.update({m[0]: (float(m[1]) / 100, float(m[2]) / 100) for m in re.findall(r'src: "/media/([^"]+)"[^\n]*?pos: "([\d.]+)% ([\d.]+)%"', text)})
s3 = vm.s3(); force = bool(os.environ.get("FORCE")); made = skip = bad = 0
for k in keys:
    tk = "thumbs/" + re.sub(r"\.[A-Za-z0-9]+$", "", k) + ".jpg"
    if not force:
        try: s3.head_object(Bucket=vm.BUCKET, Key=tk); skip += 1; continue
        except Exception: pass
    try:
        raw = s3.get_object(Bucket=vm.BUCKET, Key=k)["Body"].read()
        im = ImageOps.exif_transpose(Image.open(io.BytesIO(raw))).convert("RGB")
        w, h = im.size; side = min(w, h)
        top = 0 if h <= w else int((h - side) * 0.12)      # портрет: лицо в верхней части кадра
        left = (w - side) // 2
        if k in POS: left, top = int((w - side) * POS[k][0]), int((h - side) * POS[k][1])
        im = im.crop((left, top, left + side, top + side)).resize((320, 320), Image.LANCZOS)
        buf = io.BytesIO(); im.save(buf, "JPEG", quality=84)
        s3.put_object(Bucket=vm.BUCKET, Key=tk, Body=buf.getvalue(), ContentType="image/jpeg", CacheControl="public, max-age=31536000")
        made += 1
    except Exception as e:
        bad += 1; print(f"::warning::{k}: {type(e).__name__} {e}", flush=True)
print(f"::notice::миниатюр сделано: {made} · уже были: {skip} · не вышло: {bad} · всего обложек: {len(keys)}", flush=True)

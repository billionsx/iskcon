#!/usr/bin/env python3
"""Уменьшенные копии кадров презентации Дхамы.

На главной 500+ кадров; в плитках и лентах грузились оригиналы шириной 1000–1600 px — постеры хроники
на телефоне появлялись по одному, чёрными прямоугольниками. Здесь каждому кадру из site/, guests/ и
chronicle/ делается копия шириной 640 px: thumbs/<ключ>.jpg. Просмотр во весь экран берёт оригинал.
Идемпотентен: готовые копии пропускает. Env: как у visits_media.py · FORCE=1.
"""
import io, os, re, sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent))
import visits_media as vm
from PIL import Image, ImageOps

s3 = vm.s3(); force = bool(os.environ.get("FORCE")); made = skip = bad = 0
have = set()
pg = s3.get_paginator("list_objects_v2")
for page in pg.paginate(Bucket=vm.BUCKET, Prefix="thumbs/"):
    for o in page.get("Contents", []): have.add(o["Key"])
for prefix in ("site/", "guests/", "chronicle/"):
    for page in pg.paginate(Bucket=vm.BUCKET, Prefix=prefix):
        for o in page.get("Contents", []):
            k = o["Key"]
            if not re.search(r"\.(jpe?g|png|webp)$", k, re.I): continue
            tk = "thumbs/" + re.sub(r"\.[A-Za-z0-9]+$", "", k) + ".jpg"
            if tk in have and not force: skip += 1; continue
            try:
                raw = s3.get_object(Bucket=vm.BUCKET, Key=k)["Body"].read()
                im = ImageOps.exif_transpose(Image.open(io.BytesIO(raw))).convert("RGB")
                if im.width > 640: im = im.resize((640, round(im.height * 640 / im.width)), Image.LANCZOS)
                buf = io.BytesIO(); im.save(buf, "JPEG", quality=80)
                s3.put_object(Bucket=vm.BUCKET, Key=tk, Body=buf.getvalue(), ContentType="image/jpeg", CacheControl="public, max-age=31536000")
                made += 1
                if made % 100 == 0: print(f"… {made}", flush=True)
            except Exception as e:
                bad += 1; print(f"::warning::{k}: {type(e).__name__} {e}", flush=True)
print(f"::notice::уменьшенных копий сделано: {made} · уже были: {skip} · не вышло: {bad}", flush=True)

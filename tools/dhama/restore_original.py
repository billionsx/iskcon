#!/usr/bin/env python3
"""Вернуть на страницу Дхамы то, что было на исходной и потерялось при переносе в блоки.

Источник — docs/data/dhama/original-extras.json (собран из снимка iskcone.com/mahabhava):
подписи к фотографиям личностей и гостей, список побывавших, состав алтаря по группам,
два видео, строка «Founded in 2010». Подписи ложатся в поле text блоков-фотографий;
остальное — одним блоком kind="extras" (ord 8999), его читает презентация.
Идемпотентен. Env: CLOUDFLARE_API_TOKEN, CLOUDFLARE_ACCOUNT_ID, D1_DATABASE_ID.
"""
if __package__:
    from .source_http import read_source
else:
    from source_http import read_source

import json, sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent))
import visits_media as vm

SLUG = "/mahabhava"; ORD = 8999
x = json.loads((vm.ROOT / "docs" / "data" / "dhama" / "original-extras.json").read_text(encoding="utf-8"))
# снимки со страниц владельца, которых ещё нет в своём хранилище: целиком, без обрезки, шириной до 1600
if x.get("fetch"):
    import io, urllib.request
    from PIL import Image
    s3 = vm.s3()
    for key, url in x["fetch"].items():
        if s3.list_objects_v2(Bucket=vm.BUCKET, Prefix=key).get("KeyCount"): continue
        raw = read_source(urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0"}), timeout=90, operation="Исходное фото")
        im = Image.open(io.BytesIO(raw)).convert("RGB")
        im.thumbnail((1600, 1600), Image.LANCZOS); b = io.BytesIO(); im.save(b, "JPEG", quality=88, optimize=True, progressive=True)
        s3.put_object(Bucket=vm.BUCKET, Key=key, Body=b.getvalue(), ContentType="image/jpeg", CacheControl="public, max-age=31536000, immutable"); print(f"::notice::{key}: {im.size}, {len(b.getvalue()) // 1024} КБ")
n = 0
for c in x["captions"]:
    ph = ",".join("?" * len(c["keys"]))
    hit = vm.d1(f"SELECT ord FROM content_blocks WHERE slug = ? AND kind = 'image' AND image IN ({ph})", (SLUG, *c["keys"]))
    for h in hit:
        vm.d1("UPDATE content_blocks SET text = ? WHERE slug = ? AND ord = ?", (c["caption"], SLUG, h["ord"])); n += 1
print(f"::notice::подписей к фотографиям проставлено: {n} из {len(x['captions'])}")
KEYS = ("eyebrow", "visitors", "roster", "youtube", "titles", "statement", "altar", "essay_link", "slogan", "scenes", "proofs", "scripture", "words", "moves", "hero_tall", "dims", "icons", "skip", "plot")
payload = json.dumps({k: x[k] for k in KEYS if x.get(k)}, ensure_ascii=False)
vm.d1("DELETE FROM content_blocks WHERE slug = ? AND ord = ?", (SLUG, ORD))
vm.d1("INSERT INTO content_blocks (slug, ord, kind, text, image) VALUES (?,?,?,?,?)", (SLUG, ORD, "extras", payload, None))
got = vm.d1("SELECT kind, length(text) AS n FROM content_blocks WHERE slug = ? AND ord = ?", (SLUG, ORD))
print(f"::notice::блок extras: {got}")

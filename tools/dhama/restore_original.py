#!/usr/bin/env python3
"""Вернуть на страницу Дхамы то, что было на исходной и потерялось при переносе в блоки.

Источник — docs/data/dhama/original-extras.json (собран из снимка iskcone.com/mahabhava):
подписи к фотографиям личностей и гостей, список побывавших, состав алтаря по группам,
два видео, строка «Founded in 2010». Подписи ложатся в поле text блоков-фотографий;
остальное — одним блоком kind="extras" (ord 8999), его читает презентация.
Идемпотентен. Env: CLOUDFLARE_API_TOKEN, CLOUDFLARE_ACCOUNT_ID, D1_DATABASE_ID.
"""
import json, sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent))
import visits_media as vm

SLUG = "/mahabhava"; ORD = 8999
x = json.loads((vm.ROOT / "docs" / "data" / "dhama" / "original-extras.json").read_text(encoding="utf-8"))
n = 0
for c in x["captions"]:
    ph = ",".join("?" * len(c["keys"]))
    hit = vm.d1(f"SELECT ord FROM content_blocks WHERE slug = ? AND kind = 'image' AND image IN ({ph})", (SLUG, *c["keys"]))
    for h in hit:
        vm.d1("UPDATE content_blocks SET text = ? WHERE slug = ? AND ord = ?", (c["caption"], SLUG, h["ord"])); n += 1
print(f"::notice::подписей к фотографиям проставлено: {n} из {len(x['captions'])}")
KEYS = ("eyebrow", "visitors", "roster", "youtube", "titles", "statement", "altar", "essay_link", "slogan", "scenes", "proofs", "scripture", "words", "moves", "hero_tall", "dims")
payload = json.dumps({k: x[k] for k in KEYS if x.get(k)}, ensure_ascii=False)
vm.d1("DELETE FROM content_blocks WHERE slug = ? AND ord = ?", (SLUG, ORD))
vm.d1("INSERT INTO content_blocks (slug, ord, kind, text, image) VALUES (?,?,?,?,?)", (SLUG, ORD, "extras", payload, None))
got = vm.d1("SELECT kind, length(text) AS n FROM content_blocks WHERE slug = ? AND ord = ?", (SLUG, ORD))
print(f"::notice::блок extras: {got}")

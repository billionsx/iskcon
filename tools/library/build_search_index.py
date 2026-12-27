#!/usr/bin/env python3
"""Указатель поиска: свёрнутые имена, названия и тексты — в таблицу search_index (см. миграцию 0027).

Свёртка та же, что normNeedle() в воркере: нижний регистр, NFKD без диакритики, ё→е.
Перестраивает указатель целиком: сначала пишет новый набор, потом снимает строки, которых в нём нет.
"""
import re, sys, unicodedata
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "dhama"))
import visits_media as vm


def fold(s):
    s = unicodedata.normalize("NFKD", (s or "").lower())
    s = "".join(c for c in s if not unicodedata.combining(c)).replace("ё", "е").strip()
    s = re.sub(r"\s+", " ", re.sub(r"[-‐‑–—]+", " ", s))        # дефис равен пробелу: «бхагавад гита»
    s = re.sub(r"[ьъ](?=[аеиоуюя])", "и", s)                    # «чайтанья» = «чайтания»
    return re.sub(r"(.)\1+", r"\1", s).strip()   # двойные буквы сворачиваются — как в запросе (normNeedle в worker.ts)


vm.d1("CREATE TABLE IF NOT EXISTS search_index (kind TEXT NOT NULL, id TEXT NOT NULL, seq INTEGER NOT NULL DEFAULT 0, nv TEXT NOT NULL, PRIMARY KEY (kind, id, seq))")
rows = []   # (kind, id, seq, nv)
seq = {}
for r in vm.d1("SELECT entity_id, value FROM entity_names ORDER BY entity_id, id"):
    n = seq.get(r["entity_id"], 0); seq[r["entity_id"]] = n + 1
    rows.append(("name", r["entity_id"], n, fold(r["value"])))
for r in vm.d1("SELECT slug, name, subtitle FROM content_items WHERE lang = 'ru' ORDER BY slug"):
    rows.append(("ci_name", r["slug"], 0, fold(r["name"])))
    if r.get("subtitle"):
        rows.append(("ci_sub", r["slug"], 0, fold(r["subtitle"])))
for r in vm.d1("SELECT d.id, json_extract(d.title,'$.ru') AS t FROM divisions d ORDER BY d.id"):
    if r.get("t"):
        rows.append(("div", r["id"], 0, fold(r["t"])))
for r in vm.d1("SELECT slug, name, city, country, region FROM centers WHERE status = 'live' ORDER BY slug"):
    rows.append(("center", r["slug"], 0, fold(" · ".join(x for x in (r["name"], r.get("city"), r.get("country"), r.get("region")) if x))))
# святые места раздела «Дхама»: общий поиск их не находил вовсе (только свой поиск внутри раздела)
for r in vm.d1("SELECT id, dhama_id, name, iast FROM tirthas ORDER BY id"):
    rows.append(("tirtha", r["dhama_id"] + "/" + r["id"], 0, fold(" · ".join(x for x in (r["name"], r.get("iast")) if x))))
small = len(rows)
texts = vm.d1("SELECT slug FROM page_text ORDER BY slug")
print(f"строк указателя: {small} + текстов страниц {len(texts)}", flush=True)

keep = set()
BATCH = 24   # 4 параметра на строку, предел D1 — 100 на запрос (30 строк = 120 — отказ)
for i in range(0, len(rows), BATCH):
    part = rows[i:i + BATCH]
    vm.d1("INSERT INTO search_index (kind, id, seq, nv) VALUES " + ",".join("(?,?,?,?)" for _ in part)
          + " ON CONFLICT(kind, id, seq) DO UPDATE SET nv = excluded.nv", [x for row in part for x in row])
    keep.update((k, i_, s) for k, i_, s, _ in part)
for t in texts:   # тексты большие — по одному
    body = vm.d1("SELECT text FROM page_text WHERE slug = ?1", (t["slug"],))[0]["text"]
    vm.d1("INSERT INTO search_index (kind, id, seq, nv) VALUES ('pt', ?1, 0, ?2) ON CONFLICT(kind, id, seq) DO UPDATE SET nv = excluded.nv",
          (t["slug"], fold(body)))
    keep.add(("pt", t["slug"], 0))
gone = 0
for r in vm.d1("SELECT kind, id, seq FROM search_index ORDER BY kind, id, seq"):
    if (r["kind"], r["id"], r["seq"]) not in keep:
        vm.d1("DELETE FROM search_index WHERE kind = ?1 AND id = ?2 AND seq = ?3", (r["kind"], r["id"], r["seq"])); gone += 1
n = vm.d1("SELECT kind, COUNT(*) AS n FROM search_index GROUP BY kind ORDER BY kind")
print(f"::notice::указатель поиска: {', '.join('%s %s' % (x['kind'], x['n']) for x in n)} · снято устаревших {gone}", flush=True)

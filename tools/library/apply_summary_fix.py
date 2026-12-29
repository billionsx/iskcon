#!/usr/bin/env python3
"""Краткая строка карточки — по стиху, общие разделы без источника — вон.

Данные — docs/entity-registry/audit/summary-fixes.json: {id, summary, drop: [заголовки разделов], why}.
Трогает только карточки начального уровня с простым списком разделов. Идемпотентен.
"""
import json, sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "dhama"))
import visits_media as vm

n = 0
for f in json.loads((vm.ROOT / "docs" / "entity-registry" / "audit" / "summary-fixes.json").read_text(encoding="utf-8")):
    row = vm.d1("SELECT level, summary, contribution, longform FROM entity_profiles WHERE entity_id = ?", (f["id"],))
    if not row or row[0]["level"] != "bronze": print(f"::warning::{f['id']}: не начальный уровень — пропуск", flush=True); continue
    try: lf = json.loads(row[0]["longform"] or "[]")
    except Exception: lf = None
    if not isinstance(lf, list): print(f"::warning::{f['id']}: текст устроен иначе — пропуск", flush=True); continue
    new = [x for x in lf if not (isinstance(x, dict) and x.get("h") in set(f.get("drop") or []))]
    contrib = f["summary"] if (row[0]["contribution"] or "") in ("", row[0]["summary"] or "") else row[0]["contribution"]
    vm.d1("UPDATE entity_profiles SET summary = ?, contribution = ?, longform = ?, updated_at = datetime('now') WHERE entity_id = ?",
          (f["summary"], contrib, json.dumps(new, ensure_ascii=False), f["id"]))
    n += 1
print(f"::notice::карточек с краткой строкой по стиху: {n}", flush=True)

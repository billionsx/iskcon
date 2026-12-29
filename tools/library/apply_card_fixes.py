#!/usr/bin/env python3
"""Точечные правки текста карточек по первоисточнику (docs/entity-registry/audit/card-fixes.json).

У каждой правки — основание (стих). Подробный текст карточки (longform) меняется, только если
старый разобран и устроен так же — списком разделов {h, p}; иначе печатается как есть и не трогается.
"""
import json, sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "dhama"))
import visits_media as vm

for f in json.loads((vm.ROOT / "docs" / "entity-registry" / "audit" / "card-fixes.json").read_text(encoding="utf-8")):
    old = vm.d1("SELECT summary, longform FROM entity_profiles WHERE entity_id = ?", (f["id"],))
    if not old: print(f"::warning::нет профиля {f['id']}"); continue
    print("БЫЛО:", old[0]["summary"], "|", (old[0]["longform"] or "")[:200], flush=True)
    vm.d1("UPDATE entity_profiles SET summary = ?, biography = ?, contribution = ?, updated_at = datetime('now') WHERE entity_id = ?",
          (f["summary"], f["biography"], f["contribution"], f["id"]))
    try: lf = json.loads(old[0]["longform"] or "null")
    except Exception: lf = None
    if f.get("level"): vm.d1("UPDATE entity_profiles SET level = ? WHERE entity_id = ?", (f["level"], f["id"]))
    if f.get("source_ref"): vm.d1("UPDATE entities SET source_ref = ?, updated_at = datetime('now') WHERE id = ?", (f["source_ref"], f["id"]))
    if f.get("force") or (isinstance(lf, list) and all(isinstance(x, dict) and "h" in x and "p" in x for x in lf)):
        vm.d1("UPDATE entity_profiles SET longform = ? WHERE entity_id = ?", (json.dumps(f["longform"], ensure_ascii=False) if f["longform"] else "", f["id"]))
        print(f"::notice::{f['id']}: текст карточки заменён целиком", flush=True)
    else:
        print(f"::warning::{f['id']}: подробный текст устроен иначе — не тронут", flush=True)

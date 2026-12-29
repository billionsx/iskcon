#!/usr/bin/env python3
"""Опечатки в молитвах (docs/entity-registry/audit/prayer-fixes.json): «слаг → [[было, стало], …]».
Замена — только точной строкой, в тексте молитвы, переводе и стихах. Список ведётся руками. DRY=1 — посчитать."""
import json, os, sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "dhama"))
import visits_media as vm

DRY = os.environ.get("DRY") == "1"
fx = json.loads((vm.ROOT / "docs/entity-registry/audit/prayer-fixes.json").read_text(encoding="utf-8"))
n = 0
for slug, pairs in fx.items():
    for old, new in pairs:
        for table, cols in (("prayers", ("text", "translation")), ("prayer_verses", ("verse_text",))):
            for col in cols:
                hit = vm.d1(f"SELECT COUNT(*) AS c FROM {table} WHERE slug = ?1 AND instr({col}, ?2) > 0", (slug, old))[0]["c"]
                if not hit: continue
                n += hit; print(f"{slug}: {table}.{col} — {hit}")
                if not DRY: vm.d1(f"UPDATE {table} SET {col} = replace({col}, ?2, ?3) WHERE slug = ?1 AND instr({col}, ?2) > 0", (slug, old, new))
print(f"::notice::опечаток в молитвах исправлено: {n}" + (" (пробный прогон)" if DRY else ""))

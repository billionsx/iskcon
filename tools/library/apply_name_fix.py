#!/usr/bin/env python3
"""Правка имени личности (docs/entity-registry/audit/name-fixes.json): точная замена одной записи entity_names."""
import json, sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "dhama"))
import visits_media as vm

for f in json.loads((vm.ROOT / "docs" / "entity-registry" / "audit" / "name-fixes.json").read_text(encoding="utf-8")):
    n = vm.d1("SELECT COUNT(*) AS n FROM entity_names WHERE entity_id = ?1 AND lang = ?2 AND value = ?3", (f["id"], f["lang"], f["old"]))[0]["n"]
    vm.d1("UPDATE entity_names SET value = ?4 WHERE entity_id = ?1 AND lang = ?2 AND value = ?3", (f["id"], f["lang"], f["old"], f["new"]))
    # то же имя в тексте самой карточки
    vm.d1("UPDATE entity_profiles SET summary = replace(summary, ?2, ?3), biography = replace(biography, ?2, ?3), longform = replace(longform, ?2, ?3), updated_at = datetime('now') "
          "WHERE entity_id = ?1 AND (instr(summary, ?2) > 0 OR instr(biography, ?2) > 0 OR instr(longform, ?2) > 0)", (f["id"], f["old"], f["new"]))
    print(f"::notice::{f['id']}: «{f['old']}» → «{f['new']}» (записей {n}) — {f['why']}", flush=True)

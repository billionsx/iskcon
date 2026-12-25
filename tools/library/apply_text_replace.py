#!/usr/bin/env python3
"""Точная замена фразы во всех карточках (docs/entity-registry/audit/text-replacements.json) — правка перевода."""
import json, sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "dhama"))
import visits_media as vm

for f in json.loads((vm.ROOT / "docs" / "entity-registry" / "audit" / "text-replacements.json").read_text(encoding="utf-8")):
    like = "%" + f["old"][:60] + "%"
    n = vm.d1("SELECT COUNT(*) AS n FROM entity_profiles WHERE longform LIKE ? OR summary LIKE ? OR biography LIKE ?", (like, like, like))[0]["n"]
    vm.d1("UPDATE entity_profiles SET summary = replace(summary, ?1, ?2), biography = replace(biography, ?1, ?2), longform = replace(longform, ?1, ?2), updated_at = datetime('now') "
          "WHERE longform LIKE ?3 OR summary LIKE ?3 OR biography LIKE ?3", (f["old"], f["new"], like))
    print(f"::notice::замена в {n} карточках — {f['why']}", flush=True)

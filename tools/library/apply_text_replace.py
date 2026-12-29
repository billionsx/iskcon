#!/usr/bin/env python3
"""Точная замена фразы во всех карточках (docs/entity-registry/audit/text-replacements.json) — правка перевода."""
import json, sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "dhama"))
import visits_media as vm

for f in json.loads((vm.ROOT / "docs" / "entity-registry" / "audit" / "text-replacements.json").read_text(encoding="utf-8")):
    if f.get("ids"):   # правка только в названных карточках
        n = 0
        for eid in f["ids"]:
            n += vm.d1("SELECT COUNT(*) AS n FROM entity_profiles WHERE entity_id = ?2 AND (instr(longform, ?1) > 0 OR instr(biography, ?1) > 0 OR instr(summary, ?1) > 0)", (f["old"], eid))[0]["n"]
            vm.d1("UPDATE entity_profiles SET summary = replace(summary, ?1, ?2), biography = replace(biography, ?1, ?2), longform = replace(longform, ?1, ?2), updated_at = datetime('now') "
                  "WHERE entity_id = ?3 AND (instr(longform, ?1) > 0 OR instr(biography, ?1) > 0 OR instr(summary, ?1) > 0)", (f["old"], f["new"], eid))
        print(f"::notice::замена в {n} карточках из {len(f['ids'])} — {f['why']}", flush=True)
        continue
    # instr, не LIKE: длинный образец D1 отклоняет («pattern too complex»)
    n = vm.d1("SELECT COUNT(*) AS n FROM entity_profiles WHERE instr(longform, ?1) > 0 OR instr(summary, ?1) > 0 OR instr(biography, ?1) > 0", (f["old"],))[0]["n"]
    vm.d1("UPDATE entity_profiles SET summary = replace(summary, ?1, ?2), biography = replace(biography, ?1, ?2), longform = replace(longform, ?1, ?2), updated_at = datetime('now') "
          "WHERE instr(longform, ?1) > 0 OR instr(summary, ?1) > 0 OR instr(biography, ?1) > 0", (f["old"], f["new"]))
    print(f"::notice::замена в {n} карточках — {f['why']}", flush=True)

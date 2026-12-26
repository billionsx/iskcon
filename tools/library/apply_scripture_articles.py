#!/usr/bin/env python3
"""Карточки писаний: раздел «В книгах библиотеки» (docs/entity-registry/audit/scripture-articles.json).

Пишет только туда, где подробного текста у карточки нет; написанное рукой не трогает. DRY=1 — только посчитать."""
import json, os, sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "dhama"))
import visits_media as vm

DRY = os.environ.get("DRY") == "1"
arts = json.loads((vm.ROOT / "docs/entity-registry/audit/scripture-articles.json").read_text(encoding="utf-8"))
done = 0
for eid, lf in arts.items():
    rows = vm.d1("SELECT e.type, p.longform FROM entities e JOIN entity_profiles p ON p.entity_id = e.id WHERE e.id = ?1", (eid,))
    if not rows or rows[0]["type"] != "scripture" or (rows[0]["longform"] or "").strip():
        print(f"{eid}: пропуск"); continue
    done += 1
    if not DRY:
        vm.d1("UPDATE entity_profiles SET longform = ?2, updated_at = datetime('now') WHERE entity_id = ?1",
              (eid, json.dumps(lf, ensure_ascii=False, separators=(",", ":"))))
print(f"::notice::карточек писаний дополнено: {done} из {len(arts)}" + (" (пробный прогон)" if DRY else ""))

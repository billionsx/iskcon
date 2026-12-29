#!/usr/bin/env python3
"""Карточки писаний: раздел «В книгах библиотеки» (docs/entity-registry/audit/scripture-articles.json).

Пишет только туда, где подробного текста у карточки нет; написанное рукой не трогает. DRY=1 — только посчитать."""
import json, os, sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "dhama"))
import visits_media as vm

DRY = os.environ.get("DRY") == "1"
KIND = os.environ.get("KIND") or "scripture"   # scripture | place
arts = json.loads((vm.ROOT / f"docs/entity-registry/audit/{KIND}-articles.json").read_text(encoding="utf-8"))
done = 0
for eid, lf in arts.items():
    rows = vm.d1("SELECT e.type, p.longform FROM entities e JOIN entity_profiles p ON p.entity_id = e.id WHERE e.id = ?1", (eid,))
    cur = (rows[0]["longform"] or "").strip() if rows else ""
    try: own = json.loads(cur) if cur else []
    except ValueError: own = None
    # свой же прежний раздел обновляем; написанное рукой — нет
    mine = isinstance(own, list) and all(isinstance(x, dict) and x.get("h") == "В книгах библиотеки" for x in own)
    if not rows or rows[0]["type"] != KIND or not mine:
        print(f"{eid}: пропуск"); continue
    done += 1
    if not DRY:
        vm.d1("UPDATE entity_profiles SET longform = ?2, updated_at = datetime('now') WHERE entity_id = ?1",
              (eid, json.dumps(lf, ensure_ascii=False, separators=(",", ":"))))
print(f"::notice::карточек ({KIND}) дополнено: {done} из {len(arts)}" + (" (пробный прогон)" if DRY else ""))
# прежний свой раздел у книги, для которой цитат больше нет, снимается
for r in vm.d1("SELECT p.entity_id AS id, p.longform FROM entity_profiles p JOIN entities e ON e.id = p.entity_id "
               "WHERE e.type = ?1 AND instr(p.longform, 'В книгах библиотеки') > 0", (KIND,)):
    if r["id"] in arts: continue
    try: own = json.loads(r["longform"])
    except ValueError: continue
    if isinstance(own, list) and all(isinstance(x, dict) and x.get("h") == "В книгах библиотеки" for x in own):
        print(f"{r['id']}: раздел снят"); 
        if not DRY: vm.d1("UPDATE entity_profiles SET longform = '', updated_at = datetime('now') WHERE entity_id = ?1", (r["id"],))

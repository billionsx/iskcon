#!/usr/bin/env python3
"""Карточки личностей начального уровня: раздел «В книгах библиотеки» (docs/entity-registry/audit/person-articles.json).

У карточки одна-две строки о личности, а в книгах самой библиотеки о ней есть стихи — Валмики принимает Ситу,
Крипачарья учит Парикшита. Раздел добавляется В КОНЕЦ того, что уже написано; написанное не меняется. Только
переводы стихов со ссылкой, список прочитан руками (тёзки сняты). Выкованные карточки (с вкладками) не трогаем.
DRY=1 — только посчитать."""
import json, os, sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "dhama"))
import visits_media as vm

DRY = os.environ.get("DRY") == "1"
H = "В книгах библиотеки"
arts = json.loads((vm.ROOT / "docs/entity-registry/audit/person-articles.json").read_text(encoding="utf-8"))
done = 0
for eid, sec in arts.items():
    rows = vm.d1("SELECT e.type, p.longform FROM entities e JOIN entity_profiles p ON p.entity_id = e.id WHERE e.id = ?1", (eid,))
    if not rows or rows[0]["type"] != "personality":
        print(f"{eid}: нет карточки личности — пропуск"); continue
    cur = (rows[0]["longform"] or "").strip()
    try: own = json.loads(cur) if cur else []
    except ValueError: own = None
    if not isinstance(own, list):
        print(f"{eid}: выкована или свой формат — пропуск"); continue
    new = [x for x in own if not (isinstance(x, dict) and x.get("h") == H)] + [sec]
    if json.dumps(new, ensure_ascii=False) == json.dumps(own, ensure_ascii=False): continue
    done += 1; print(eid, flush=True)
    if not DRY:
        vm.d1("UPDATE entity_profiles SET longform = ?2, updated_at = datetime('now') WHERE entity_id = ?1",
              (eid, json.dumps(new, ensure_ascii=False, separators=(",", ":"))))
print(f"::notice::карточек личностей дополнено: {done} из {len(arts)}" + (" (пробный прогон)" if DRY else ""))

# свой раздел снимается там, где карточки в списке больше нет (у неё уже есть «В „Шримад-Бхагаватам“» и т. п. —
# тот же стих дважды на одной странице не нужен)
for r in vm.d1("SELECT p.entity_id AS id, p.longform FROM entity_profiles p JOIN entities e ON e.id = p.entity_id "
               "WHERE e.type = 'personality' AND instr(p.longform, ?1) > 0", (H,)):
    if r["id"] in arts: continue
    try: own = json.loads(r["longform"])
    except ValueError: continue
    if not isinstance(own, list): continue
    new = [x for x in own if not (isinstance(x, dict) and x.get("h") == H)]
    if len(new) == len(own): continue
    print(f"{r['id']}: повтор снят", flush=True)
    if not DRY:
        vm.d1("UPDATE entity_profiles SET longform = ?2, updated_at = datetime('now') WHERE entity_id = ?1",
              (r["id"], json.dumps(new, ensure_ascii=False, separators=(",", ":")) if new else ""))

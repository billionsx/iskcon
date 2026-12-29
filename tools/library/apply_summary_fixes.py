#!/usr/bin/env python3
"""Короткие описания главных писаний библиотеки: без отсылки на сторонний сайт, полным предложением.
Список — docs/entity-registry/audit/summary-fixes.json. Меняется только поле summary."""
import json, os, sys
sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", "dhama"))
import visits_media as vm
fix = json.loads((vm.ROOT / "docs/entity-registry/audit/summary-fixes.json").read_text(encoding="utf-8"))
n = 0
for eid, text in fix.items():
    cur = vm.d1("SELECT summary FROM entity_profiles WHERE entity_id = ?1", (eid,))
    if not cur: print(f"  нет карточки: {eid}"); continue
    if (cur[0]["summary"] or "") == text: continue
    vm.d1("UPDATE entity_profiles SET summary = ?2 WHERE entity_id = ?1", (eid, text)); n += 1
print(f"::notice::описаний писаний обновлено: {n} из {len(fix)}")

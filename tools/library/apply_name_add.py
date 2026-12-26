#!/usr/bin/env python3
"""Русские имена-синонимы главных личностей (docs/entity-registry/audit/name-adds.json).

Синонимы стояли только латиницей (Gauranga, Nimai, Govinda): по слову «гауранга» поиск не находил Самого
Гаурангу Махапрабху. Добавляет имя, если его ещё нет. DRY=1 — только показать."""
import json, os, sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "dhama"))
import visits_media as vm

DRY = os.environ.get("DRY") == "1"
added = 0
for eid, vals in json.loads((vm.ROOT / "docs/entity-registry/audit/name-adds.json").read_text(encoding="utf-8")).items():
    if not vm.d1("SELECT 1 AS x FROM entities WHERE id = ?1", (eid,)): print(f"{eid}: нет личности"); continue
    have = {r["value"].lower() for r in vm.d1("SELECT value FROM entity_names WHERE entity_id = ?1", (eid,))}
    for v in vals:
        if v.lower() in have: continue
        added += 1; print(f"{eid}: + {v}", flush=True)
        if not DRY: vm.d1("INSERT INTO entity_names (entity_id, lang, value, kind) VALUES (?1, 'alias', ?2, 'alias')", (eid, v))
print(f"::notice::имён добавлено: {added}")

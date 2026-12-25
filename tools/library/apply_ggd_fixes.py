#!/usr/bin/env python3
"""Правки реестра личностей по сверке с текстом «Гаура-ганоддеша-дипики» (26.12.2026).

Источник правок — docs/entity-registry/audit/ggd-fixes.json (каждая с основанием — стихом).
Идемпотентен: номера стихов ставятся как есть; связи снимаются по id И по паре; имена — по сущности.
Env: как у visits_media.py · DRY=1 — только показать.
"""
import json, os, sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "dhama"))
import visits_media as vm

F = json.loads((vm.ROOT / "docs" / "entity-registry" / "audit" / "ggd-fixes.json").read_text(encoding="utf-8"))
dry = bool(os.environ.get("DRY"))
n = 0
for u in F["refs"] + F["set_ref"]:
    if dry: continue
    if "note" in u and u["note"] is not None:
        vm.d1("UPDATE entities SET source_ref = ?, note = ?, updated_at = datetime('now') WHERE id = ? AND source_ref LIKE 'ГГД%'", (u["source_ref"], u["note"], u["id"]))
    else:
        vm.d1("UPDATE entities SET source_ref = ?, updated_at = datetime('now') WHERE id = ? AND source_ref LIKE 'ГГД%'", (u["source_ref"], u["id"]))
    n += 1
print(f"::notice::ссылок на стихи выправлено: {n}", flush=True)
for r in F["drop_relations"]:
    if not dry: vm.d1("DELETE FROM entity_relations WHERE id = ? AND from_id = ? AND to_id = ? AND relation = 'gauranga-lila-identity'", (r["id"], r["from"], r["to"]))
    print(f"связь снята: {r['from']} > {r['to']} — {r['why']}", flush=True)
for m in F["names"]:
    for lang in ("ru", "en", "iast"):
        if not dry: vm.d1("UPDATE entity_names SET value = ? WHERE entity_id = ? AND lang = ? AND kind = 'canonical'", (m[lang], m["entity"], lang))
    print(f"имя исправлено: {m['entity']} → {m['ru']} — {m['why']}", flush=True)
left = vm.d1("SELECT COUNT(*) AS n FROM entity_relations WHERE id IN (224, 291) AND relation = 'gauranga-lila-identity'")[0]["n"]
nm = vm.d1("SELECT value FROM entity_names WHERE entity_id = 'jitamrita' AND lang = 'ru' AND kind = 'canonical'")
g = vm.d1("SELECT source_ref FROM entities WHERE id IN ('garuda', 'garuda-pandit')")
print(f"::notice::проверка: снятых связей осталось {left}; имя — {nm}; Гаруда — {g}", flush=True)

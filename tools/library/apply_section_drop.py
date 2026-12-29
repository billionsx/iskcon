#!/usr/bin/env python3
"""Снять из карточки-списка раздел о тёзке (docs/entity-registry/audit/section-drops.json: личность → начала заголовков).

Пример: у пастушка Лаванги стоял раздел из «Радха-Кришна-ганоддеша-дипики» о манджари Лаванге. DRY=1 — только показать."""
import json, os, sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "dhama"))
import visits_media as vm

DRY = os.environ.get("DRY") == "1"
for eid, heads in json.loads((vm.ROOT / "docs/entity-registry/audit/section-drops.json").read_text(encoding="utf-8")).items():
    rows = vm.d1("SELECT longform FROM entity_profiles WHERE entity_id = ?1", (eid,))
    try: lf = json.loads(rows[0]["longform"]) if rows else None
    except ValueError: lf = None
    if not isinstance(lf, list): print(f"{eid}: карточка устроена иначе — пропуск"); continue
    keep = [s for s in lf if not any(str(s.get("h") or "").startswith(h) for h in heads)]
    print(f"::notice::{eid}: снято разделов {len(lf) - len(keep)}", flush=True)
    if len(keep) != len(lf) and not DRY:
        vm.d1("UPDATE entity_profiles SET longform = ?2, updated_at = datetime('now') WHERE entity_id = ?1", (eid, json.dumps(keep, ensure_ascii=False)))

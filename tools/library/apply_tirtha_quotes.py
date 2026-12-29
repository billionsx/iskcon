#!/usr/bin/env python3
"""Святые места раздела «Дхама»: цитаты о месте из книг библиотеки (docs/entity-registry/audit/tirtha-quotes.json).

Дописывает блоки в «Из священных книг» (sources_json). Свои прежние блоки (помечены lib) заменяет,
чужие описания не трогает. DRY=1 — только посчитать."""
import json, os, sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "dhama"))
import visits_media as vm

DRY = os.environ.get("DRY") == "1"
data = json.loads((vm.ROOT / "docs/entity-registry/audit/tirtha-quotes.json").read_text(encoding="utf-8"))
done = 0
for tid, blocks in data.items():
    rows = vm.d1("SELECT sources_json FROM tirthas WHERE id = ?1", (tid,))
    if not rows: print(f"{tid}: нет места"); continue
    try: cur = json.loads(rows[0]["sources_json"] or "[]")
    except ValueError: cur = []
    if not isinstance(cur, list): cur = []
    new = [s for s in cur if not (isinstance(s, dict) and s.get("lib"))] + blocks
    done += 1
    if not DRY:
        vm.d1("UPDATE tirthas SET sources_json = ?2 WHERE id = ?1", (tid, json.dumps(new, ensure_ascii=False, separators=(",", ":"))))
print(f"::notice::мест дополнено: {done} из {len(data)}" + (" (пробный прогон)" if DRY else ""))

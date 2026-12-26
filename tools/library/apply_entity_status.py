#!/usr/bin/env python3
"""Три личности стояли со статусом «active» вместо «published»: в списках их нет, прямая ссылка даёт
«Такой страницы нет», хотя карточка написана. Приводит статус к общему. DRY=1 — только показать."""
import os, sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "dhama"))
import visits_media as vm

rows = vm.d1("SELECT id, type, status FROM entities WHERE status <> 'published' ORDER BY id")
for r in rows:
    print(f"{r['id']}: {r['type']} · {r['status']}", flush=True)
if os.environ.get("DRY") != "1" and rows:
    vm.d1("UPDATE entities SET status = 'published', updated_at = datetime('now') WHERE status = 'active'")
print(f"::notice::личностей с иным статусом: {len(rows)}")

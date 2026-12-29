#!/usr/bin/env python3
"""Кто в Махабхава Дхаме → категория dhama-altar у карточки личности.

Источник: roster в docs/data/dhama/original-extras.json. Там только те, кто уже в Дхаме: остальные отметки владельца —
его личная часть (слово владельца 28.12.2026), ни в открытых данных, ни в базе сайта их нет. Прочие категории dhama-*
скрипт снимает. Идемпотентен.
Env: CLOUDFLARE_API_TOKEN, CLOUDFLARE_ACCOUNT_ID, D1_DATABASE_ID · DRY=1 — только счётчики.
"""
import json, os, sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent))
import visits_media as vm

x = json.loads((vm.ROOT / "docs" / "data" / "dhama" / "original-extras.json").read_text(encoding="utf-8"))
need = {(i["id"], "dhama-altar") for g in x["roster"] for i in g["items"] if i.get("id")}
print(f"в Дхаме, с карточкой: {len(need)}")
if os.environ.get("DRY"): sys.exit(0)
OURS = "category IN ('dhama-altar','dhama-way','dhama-plan')"
have = {(r["entity_id"], r["category"]) for r in vm.d1(f"SELECT entity_id, category FROM entity_categories WHERE {OURS}")}
known = {r["id"] for r in vm.d1("SELECT id FROM entities")}
lost = sorted(i for i, _ in need if i not in known)
if lost: raise SystemExit(f"нет таких личностей: {lost}")
for i, c in sorted(have - need): vm.d1("DELETE FROM entity_categories WHERE entity_id = ? AND category = ?", (i, c))
add = sorted(need - have)
for k in range(0, len(add), 40):
    part = add[k:k + 40]
    vm.d1("INSERT OR IGNORE INTO entity_categories (entity_id, category) VALUES " + ",".join(["(?,?)"] * len(part)), [v for p in part for v in p])
got = vm.d1(f"SELECT category, COUNT(*) AS n FROM entity_categories WHERE {OURS} GROUP BY category")
print(f"::notice::категории Дхамы: {got}")
if [r for r in got if r["category"] != "dhama-altar"]: raise SystemExit("личные отметки остались в базе")

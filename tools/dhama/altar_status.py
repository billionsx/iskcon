#!/usr/bin/env python3
"""Кто на алтаре Mahābhāva Dhāma, кто в пути, кто в плане → категории карточек.

Источник: группы roster в docs/data/dhama/original-extras.json, у каждой группы поле status:
  altar: уже на алтаре · way: проявлен, но ещё не доехал · plan: в плане.
Слово основателя 27.12.2026. У кого статуса нет, тому сайт ничего не приписывает.
Карточка читает категорию dhama-altar / dhama-way / dhama-plan. Идемпотентен.
Env: CLOUDFLARE_API_TOKEN, CLOUDFLARE_ACCOUNT_ID, D1_DATABASE_ID · DRY=1 — только счётчики.
"""
import json, os, sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent))
import visits_media as vm

KEYS = ("altar", "way", "plan")
x = json.loads((vm.ROOT / "docs" / "data" / "dhama" / "original-extras.json").read_text(encoding="utf-8"))
want = {}
for g in x["roster"]:
    st = g.get("status")
    if st not in KEYS: raise SystemExit(f"нет статуса у группы «{g['title']}»")
    for i in g["items"]:
        if i.get("id"):
            if want.get(i["id"], st) != st: raise SystemExit(f"два статуса у {i['id']}")
            want[i["id"]] = st
print({k: sum(v == k for v in want.values()) for k in KEYS})
if os.environ.get("DRY"): sys.exit(0)
have = {(r["entity_id"], r["category"]) for r in vm.d1("SELECT entity_id, category FROM entity_categories WHERE category IN ('dhama-altar','dhama-way','dhama-plan')")}
need = {(i, f"dhama-{v}") for i, v in want.items()}
known = {r["id"] for r in vm.d1("SELECT id FROM entities")}
lost = sorted(i for i in want if i not in known)
if lost: raise SystemExit(f"нет таких личностей: {lost}")
for i, c in sorted(have - need): vm.d1("DELETE FROM entity_categories WHERE entity_id = ? AND category = ?", (i, c))
add = sorted(need - have)
for k in range(0, len(add), 40):
    part = add[k:k + 40]
    vm.d1("INSERT OR IGNORE INTO entity_categories (entity_id, category) VALUES " + ",".join(["(?,?)"] * len(part)), [v for p in part for v in p])
got = vm.d1("SELECT category, COUNT(*) AS n FROM entity_categories WHERE category LIKE 'dhama-%' GROUP BY category")
print(f"::notice::статусы алтаря: {got}")

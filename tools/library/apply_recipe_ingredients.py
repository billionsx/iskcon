#!/usr/bin/env python3
"""Рецепты прасада: состав из docs/entity-registry/audit/recipe-ingredients.json.

В шагах 23 рецептов стояло «посолите», а соли в составе не было; у двух «веганских» блюд в составе был
только гхи без замены. Состав правится в коде (встроенный набор) и здесь — в базе, откуда его берёт сайт.
Меняется только столбец ingredients у перечисленных рецептов. DRY=1 — только посчитать."""
import json, os, sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "dhama"))
import visits_media as vm

DRY = os.environ.get("DRY") == "1"
fx = json.loads((vm.ROOT / "docs/entity-registry/audit/recipe-ingredients.json").read_text(encoding="utf-8"))
RENAME = {"Гхи (для тарки)": "Гхи или масло (для тарки)", "Гхи": "Гхи или масло"}
n = 0
for slug, want in fx.items():
    row = vm.d1("SELECT ingredients FROM recipes WHERE slug = ?1", (slug,))
    if not row:
        print(f"{slug}: нет записи"); continue
    # правим то, что лежит в базе, а не затираем: соль в конец, у двух блюд — замена гхи
    items = json.loads(row[0]["ingredients"] or "[]")
    names = {w["item"] for w in want}
    for it in items:
        if it.get("item") in RENAME and RENAME[it["item"]] in names: it["item"] = RENAME[it["item"]]
    if not any(str(it.get("item", "")).startswith("Соль") for it in items): items.append({"item": "Соль", "amount": "по вкусу"})
    if json.dumps(items, ensure_ascii=False) == (row[0]["ingredients"] or ""): continue
    n += 1
    if not DRY: vm.d1("UPDATE recipes SET ingredients = ?2 WHERE slug = ?1", (slug, json.dumps(items, ensure_ascii=False)))
print(f"::notice::состав обновлён у рецептов: {n}" + (" (пробный прогон)" if DRY else ""))

# названия и транслитерация: «рис с йогуртом», а не «творожный»; panīr, caṭnī — единым написанием
nm = json.loads((vm.ROOT / "docs/entity-registry/audit/recipe-name-fixes.json").read_text(encoding="utf-8"))
k = 0
for slug, f in nm.items():
    row = vm.d1("SELECT title, sanskrit, note FROM recipes WHERE slug = ?1", (slug,))
    if not row: print(f"{slug}: нет записи"); continue
    title = f.get("title", row[0]["title"]); sk = f.get("sanskrit", row[0]["sanskrit"])
    note = (row[0]["note"] or "").replace("Кадзу катли", "Каджу катли")
    if (title, sk, note) == (row[0]["title"], row[0]["sanskrit"], row[0]["note"] or ""): continue
    k += 1
    if not DRY: vm.d1("UPDATE recipes SET title = ?2, sanskrit = ?3, note = ?4 WHERE slug = ?1", (slug, title, sk, note))
print(f"::notice::названий и транслитераций исправлено: {k}" + (" (пробный прогон)" if DRY else ""))

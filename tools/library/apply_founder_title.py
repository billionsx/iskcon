#!/usr/bin/env python3
"""Титул Шрилы Прабхупады — единым написанием: «ачарья-основатель» (так на титулах книг и по всему сайту).

В карточках библиотеки стояло и «основатель-ачарья» (43 места в 26 карточках). Меняется только это сочетание
во всех падежах, в четырёх текстовых полях карточки. Заодно первая вкладка карточки Шрилы Прабхупады получает
общее для всех имя «Вклад в Гауранга Лилу» (закон основателя: первая вкладка всегда называется так).
DRY=1 — только посчитать."""
import json, os, re, sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "dhama"))
import visits_media as vm

DRY = os.environ.get("DRY") == "1"
FORMS = [("основателем-ачарьей", "ачарьей-основателем"), ("основателя-ачарьи", "ачарьи-основателя"),
         ("основателю-ачарье", "ачарье-основателю"), ("основателе-ачарье", "ачарье-основателе"),
         ("основателя-ачарью", "ачарью-основателя"), ("основатель-ачарья", "ачарья-основатель")]
def fix(t):
    if not t: return t
    for a, b in FORMS:
        t = t.replace(a, b).replace(a.capitalize(), b.capitalize())
    return t
FIELDS = ("summary", "biography", "contribution", "longform")
rows = vm.d1("SELECT entity_id FROM entity_profiles WHERE " + " OR ".join(f"{f} LIKE '%сновател%-ачарь%'" for f in FIELDS))
n = 0
for r in rows:
    eid = r["entity_id"]
    cur = vm.d1("SELECT summary, biography, contribution, longform FROM entity_profiles WHERE entity_id = ?1", (eid,))[0]
    new = {f: fix(cur[f]) for f in FIELDS}
    if all(new[f] == cur[f] for f in FIELDS): continue
    if new["longform"] and new["longform"].lstrip()[:1] in "[{":
        json.loads(new["longform"])  # замена не должна ломать книгу
    n += 1; print(eid, flush=True)
    if not DRY:
        vm.d1("UPDATE entity_profiles SET summary = ?2, biography = ?3, contribution = ?4, longform = ?5, updated_at = datetime('now') WHERE entity_id = ?1",
              (eid, new["summary"], new["biography"], new["contribution"], new["longform"]))
row = vm.d1("SELECT longform FROM entity_profiles WHERE entity_id = 'prabhupada'")
if row and '"tabs"' in (row[0]["longform"] or ""):
    book = json.loads(row[0]["longform"]); t0 = book["tabs"][0]
    if t0.get("label") != "Вклад в Гауранга Лилу":
        print(f"prabhupada: первая вкладка «{t0.get('label')}» → «Вклад в Гауранга Лилу»")
        t0["label"] = "Вклад в Гауранга Лилу"
        if not DRY:
            vm.d1("UPDATE entity_profiles SET longform = ?1, updated_at = datetime('now') WHERE entity_id = 'prabhupada'",
                  (json.dumps(book, ensure_ascii=False, separators=(",", ":")),))
print(f"::notice::карточек с единым титулом: {n}" + (" (пробный прогон)" if DRY else ""))

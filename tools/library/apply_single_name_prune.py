#!/usr/bin/env python3
"""Выкованные карточки героев с именем из одного слова: цитата остаётся, если имя стоит отдельным словом.

«Агнидхра» — не Агни, «Гангадас» — не Ганга, «Вараха-нагара» — город, «Брахма-самхита» — книга
(правило — tools/goldforge/namerule.py). Трогает только машинные вкладки; молитвы и свои труды — нет.
DRY=1 — только посчитать.
"""
import json, os, re, sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "dhama"))
sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
import visits_media as vm
from goldforge.namerule import named

SKIP = {"chaitanya", "prabhupada", "krishna"}
TABS = {"zhitie", "proslavlenie", "prabhupada", "uchenie"}
DRY = os.environ.get("DRY") == "1"
names = {}
for r in vm.d1("SELECT entity_id, value FROM entity_names WHERE lang = 'ru' ORDER BY entity_id"):
    names.setdefault(r["entity_id"], []).append(r["value"])
cards = cut = 0
for r in vm.d1("SELECT entity_id FROM entity_profiles WHERE instr(longform, '\"tabs\"') > 0 ORDER BY entity_id"):
    eid = r["entity_id"]; ru = names.get(eid) or []
    if eid in SKIP or not ru or any(len(re.split(r"[\s\-]+", n.strip())) != 1 for n in ru):
        continue
    lf = vm.d1("SELECT longform FROM entity_profiles WHERE entity_id = ?1", (eid,))[0]["longform"] or ""
    try:
        book = json.loads(lf)
    except ValueError:
        continue
    n = 0
    for t in book.get("tabs", []):
        if t.get("id") not in TABS:
            continue
        for sub in t.get("subtabs", []):
            keep = []
            for s in sub.get("sections", []):
                qs = s.get("quotes") or []
                good = [q for q in qs if (q.get("to") or "").startswith("/bhajans/") or q.get("byId") == eid
                        or named(q.get("t") or "", ru)]
                n += len(qs) - len(good)
                if qs and not good and not s.get("p"):
                    continue
                if qs:
                    s["quotes"] = good
                keep.append(s)
            sub["sections"] = keep
        t["subtabs"] = [sub for sub in t.get("subtabs", []) if sub.get("sections")]
    book["tabs"] = [t for t in book.get("tabs", []) if t.get("subtabs")]
    if not n:
        continue
    cards += 1; cut += n
    print(f"{eid}: снято {n}", flush=True)
    if not DRY:
        vm.d1("UPDATE entity_profiles SET longform = ?2, updated_at = datetime('now') WHERE entity_id = ?1",
              (eid, json.dumps(book, ensure_ascii=False, separators=(",", ":"))))
print(f"::notice::карточек поправлено {cards}, цитат без имени героя снято {cut}" + (" (пробный прогон)" if DRY else ""), flush=True)

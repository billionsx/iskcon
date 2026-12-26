#!/usr/bin/env python3
"""Чужие молитвы в выкованных карточках: куплет остаётся, только если в нём названо имя героя.

Правило и причина — tools/goldforge/namerule.py. Свои песни героя (вкладка «Труды», подпись автора)
не трогаются. Карточки Господа и Шрилы Прабхупады с рукописным паспортом пропускаются.
Заодно: у героинь подраздел называется «Молитвы к ней».
"""
import json, os, re, sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "dhama"))
sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
import visits_media as vm
from goldforge.namerule import named

SKIP = {"chaitanya", "prabhupada", "krishna"}
DRY = os.environ.get("DRY") == "1"
names = {}
for r in vm.d1("SELECT entity_id, value FROM entity_names WHERE lang = 'ru' ORDER BY entity_id"):
    names.setdefault(r["entity_id"], []).append(r["value"])
rows = vm.d1("SELECT entity_id FROM entity_profiles WHERE instr(longform, '/bhajans/') > 0 AND instr(longform, '\"tabs\"') > 0 ORDER BY entity_id")
cards = cut = 0
for r in rows:
    eid = r["entity_id"]
    if eid in SKIP:
        continue
    lf = vm.d1("SELECT longform FROM entity_profiles WHERE entity_id = ?1", (eid,))[0]["longform"] or ""
    try:
        book = json.loads(lf)
    except ValueError:
        continue
    fem = any(re.match(r"Кто она", s.get("h") or "") for t in book.get("tabs", []) for sub in t.get("subtabs", []) for s in sub.get("sections", []))
    n = 0
    for t in book.get("tabs", []):
        for sub in t.get("subtabs", []):
            if fem and sub.get("label") == "Молитвы к нему":
                sub["label"] = "Молитвы к ней"; n += 1
            if t.get("id") == "trudy" or sub.get("id") == "sochineniya":
                continue
            keep = []
            for s in sub.get("sections", []):
                qs = s.get("quotes") or []
                good = [q for q in qs if not (q.get("to") or "").startswith("/bhajans/")
                        or q.get("byId") == eid or named(q.get("t") or "", names.get(eid))]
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
print(f"::notice::карточек поправлено {cards}, чужих куплетов снято {cut}" + (" (пробный прогон)" if DRY else ""), flush=True)

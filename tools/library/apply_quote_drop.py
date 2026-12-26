#!/usr/bin/env python3
"""Снять из выкованной карточки цитаты о тёзке: по списку «личность → ссылки» (docs/entity-registry/audit/quote-drops.json).

Кузница ищет по имени, а имя носят и другие: письмо Прабхупады ученику Карттикее попало к сыну Шивы,
Сумитра — сын царя Самики — к царице Сумитре. Такую цитату правило имени не ловит: имя в ней стоит верно,
только человек другой. Список ведётся руками после чтения карточки. DRY=1 — только посчитать.
"""
import json, os, sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "dhama"))
import visits_media as vm

DRY = os.environ.get("DRY") == "1"
drops = json.loads((vm.ROOT / "docs/entity-registry/audit/quote-drops.json").read_text(encoding="utf-8"))
total = 0
for eid, refs in drops.items():
    rows = vm.d1("SELECT longform FROM entity_profiles WHERE entity_id = ?1", (eid,))
    if not rows or '"tabs"' not in (rows[0]["longform"] or ""):
        print(f"{eid}: выкованной книги нет — пропуск"); continue
    book = json.loads(rows[0]["longform"]); n = 0
    for t in book.get("tabs", []):
        for sub in t.get("subtabs", []):
            keep = []
            for s in sub.get("sections", []):
                qs = s.get("quotes") or []
                good = [q for q in qs if not any(r in (q.get("ref") or "") for r in refs)]
                n += len(qs) - len(good)
                if qs and not good and not s.get("p"):
                    continue
                if qs:
                    s["quotes"] = good
                keep.append(s)
            sub["sections"] = keep
        t["subtabs"] = [sub for sub in t.get("subtabs", []) if sub.get("sections")]
    book["tabs"] = [t for t in book.get("tabs", []) if t.get("subtabs")]
    print(f"{eid}: снято {n}", flush=True); total += n
    if n and not DRY:
        vm.d1("UPDATE entity_profiles SET longform = ?2, updated_at = datetime('now') WHERE entity_id = ?1",
              (eid, json.dumps(book, ensure_ascii=False, separators=(",", ":"))))
print(f"::notice::цитат о тёзках снято {total}" + (" (пробный прогон)" if DRY else ""))

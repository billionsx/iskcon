#!/usr/bin/env python3
"""Заголовки вида «Книга · Глава · Книга» в выкованных карточках → «Книга · Глава · комментарий».

Второй заголовок той же главы стоит во вкладке Шрилы Прабхупады: там комментарий к главе. Кузница
дописывала к нему название подраздела, а подраздел назван книгой. Правка только заголовков, текст не трогается.
"""
import json, re, sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "dhama"))
import visits_media as vm

RX = re.compile(r'("h":\s*")((?P<b>[^"·]+) · [^"]+) · (?P=b)"')
rows = vm.d1("SELECT entity_id FROM entity_profiles WHERE instr(longform, '\"tabs\"') > 0 ORDER BY entity_id")
cards = heads = 0
for r in rows:
    eid = r["entity_id"]
    lf = vm.d1("SELECT longform FROM entity_profiles WHERE entity_id = ?1", (eid,))[0]["longform"] or ""
    new, n = RX.subn(lambda m: '%s%s · комментарий"' % (m.group(1), m.group(2)), lf)
    if not n:
        continue
    try:
        book = json.loads(new)
    except ValueError:
        print(f"::warning::{eid}: после правки текст не читается — пропущено", flush=True); continue
    hs = [s.get("h") for t in book.get("tabs", []) for sub in t.get("subtabs", []) for s in sub.get("sections", []) if s.get("h")]
    if len(hs) != len(set(hs)):
        print(f"::warning::{eid}: вышли одинаковые заголовки — пропущено", flush=True); continue
    vm.d1("UPDATE entity_profiles SET longform = ?2, updated_at = datetime('now') WHERE entity_id = ?1", (eid, new))
    cards += 1; heads += n
print(f"::notice::заголовков исправлено {heads} в {cards} карточках", flush=True)

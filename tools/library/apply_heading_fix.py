#!/usr/bin/env python3
"""Выкованные карточки: заголовки «Книга · Глава · Книга» → «Книга · Глава · комментарий»; «Житие» с главной книги.

В «Житии» книги стояли по алфавиту кода: у Дхрувы Махараджа первой шла одна строка из «Чайтанья-мангалы»,
а «Бхагаватам» — второй. Первой ставится книга, где о герое больше всего цитат; порядок внутри книги прежний.

Второй заголовок той же главы стоит во вкладке Шрилы Прабхупады: там комментарий к главе. Кузница
дописывала к нему название подраздела, а подраздел назван книгой. Правка только заголовков, текст не трогается.
"""
import json, re, sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "dhama"))
import visits_media as vm

RX = re.compile(r'("h":\s*")((?P<b>[^"·]+) · [^"]+) · (?P=b)"')
rows = vm.d1("SELECT entity_id FROM entity_profiles WHERE instr(longform, '\"tabs\"') > 0 ORDER BY entity_id")
cards = heads = order = 0
for r in rows:
    eid = r["entity_id"]
    lf = vm.d1("SELECT longform FROM entity_profiles WHERE entity_id = ?1", (eid,))[0]["longform"] or ""
    new, n = RX.subn(lambda m: '%s%s · комментарий"' % (m.group(1), m.group(2)), lf)
    try:
        book = json.loads(new)
    except ValueError:
        print(f"::warning::{eid}: после правки текст не читается — пропущено", flush=True); continue
    moved = 0
    for t in book.get("tabs", []):
        if t.get("id") != "zhitie":
            continue
        w = {}
        for sub in t.get("subtabs", []):
            k = (sub.get("label") or "").split(" · ")[0]
            w[k] = w.get(k, 0) + sum(len(x.get("quotes") or []) for x in sub.get("sections", []))
        new_order = sorted(t.get("subtabs", []), key=lambda sub: -w[(sub.get("label") or "").split(" · ")[0]])
        if [x.get("id") for x in new_order] != [x.get("id") for x in t.get("subtabs", [])]:
            t["subtabs"] = new_order; moved = 1
    if moved:
        new = json.dumps(book, ensure_ascii=False, separators=(",", ":")); order += 1
    hs = [s.get("h") for t in book.get("tabs", []) for sub in t.get("subtabs", []) for s in sub.get("sections", []) if s.get("h")]
    if len(hs) != len(set(hs)):
        print(f"::warning::{eid}: вышли одинаковые заголовки — пропущено", flush=True); continue
    if not n and not moved:
        continue
    vm.d1("UPDATE entity_profiles SET longform = ?2, updated_at = datetime('now') WHERE entity_id = ?1", (eid, new))
    cards += 1; heads += n
print(f"::notice::карточек поправлено {cards}: заголовков {heads}, «Житие» переставлено в {order}", flush=True)

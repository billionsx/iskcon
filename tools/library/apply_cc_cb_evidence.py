#!/usr/bin/env python3
"""Карточки свода ГГД: общие слова → стихи «Чайтанья-чаритамриты» и «Чайтанья-бхагаваты».

Данные — docs/entity-registry/audit/cc-cb-evidence.json: стихи из библиотеки приложения, где стоит
ПОЛНОЕ имя личности (два слова и больше; одиночные имена и тёзки пропущены — там нужен куратор).
Для карточки начального уровня: раздел «В „Гаура-ганоддеша-дипике“» остаётся первым, за ним встаёт
раздел со стихами; прежние разделы без источника убираются. Раздел честно назван по способу отбора —
«стихи, где названо это имя». Идемпотентен. Env: как у visits_media.py · DRY=1.
"""
import json, os, sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "dhama"))
import visits_media as vm

EV = json.loads((vm.ROOT / "docs" / "entity-registry" / "audit" / (os.environ.get("FILE") or "cc-cb-evidence.json")).read_text(encoding="utf-8"))
KEEP_REST = bool(os.environ.get("KEEP_REST"))   # второй проход (одиночные имена): прежние разделы с именами и событиями остаются
GGD = "В «Гаура-ганоддеша-дипике»"
HEAD = os.environ.get("HEAD") or "В «Чайтанья-чаритамрите» и «Чайтанья-бхагавате»"
LEAD = os.environ.get("LEAD") or "Стихи, где названо это имя."
AFTER = bool(os.environ.get("AFTER"))           # раздел встаёт после прежних (для карточек вне свода ГГД — сначала «кто это»)
TOTAL = os.environ.get("TOTAL") or "Всего стихов с этим именем в двух книгах"
dry = bool(os.environ.get("DRY")); n = skip = 0
for eid, ev in sorted(EV.items()):
    row = vm.d1("SELECT level, summary, longform FROM entity_profiles WHERE entity_id = ?", (eid,))
    if not row or row[0]["level"] != "bronze": skip += 1; continue
    try: lf = json.loads(row[0]["longform"] or "[]")
    except Exception: lf = None
    if not isinstance(lf, list): skip += 1; continue
    ggd = [x for x in lf if isinstance(x, dict) and x.get("h") == GGD]
    paras = [f"{v['text']} — {v['ref']}" for v in ev["verses"]]
    if ev["total"] > len(ev["verses"]): paras.append(f"{TOTAL}: {ev['total']}.")
    lead = LEAD if not ev.get("basis") else "Стихи, где это имя стоит рядом с теми же спутниками: " + ev["basis"] + "."
    if ev.get("basis_chapters"): lead = f"{LEAD} Чаще всего — в главах: {ev['basis_chapters']}."
    rest = [x for x in lf if isinstance(x, dict) and x.get("h") not in (GGD, HEAD)] if KEEP_REST else []
    new = ggd + rest + [{"h": HEAD, "p": [lead] + paras}] if AFTER else ggd + [{"h": HEAD, "p": [lead] + paras}] + rest
    first = ev["verses"][0]
    summary = row[0]["summary"] if KEEP_REST else first["text"] if first["ref"].startswith("ЧЧ Ади 1") and first["text"].startswith(ev["name"].split()[0][:4]) and len(first["text"]) <= 320 else row[0]["summary"]
    if not dry:
        vm.d1("UPDATE entity_profiles SET summary = ?, longform = ?, updated_at = datetime('now') WHERE entity_id = ?", (summary, json.dumps(new, ensure_ascii=False), eid))
    n += 1
print(f"::notice::карточек со стихами ЧЧ и ЧБ: {n} · пропущено: {skip}", flush=True)

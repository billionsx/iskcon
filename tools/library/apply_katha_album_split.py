#!/usr/bin/env python3
"""Катха: пять лекций Бхакти Вигьяны Госвами (дикша-ретрит, «Упадешамрита») лежали в цикле «Упадешамрита»
Пурначандры Госвами — у циклов двух рассказчиков совпал идентификатор. В цикле Пурначандры шли вперемешку
чужие лекции, а счёт был 21 вместо 16. Лекции получают свой цикл у своего рассказчика. DRY=1 — только посчитать."""
import os, sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "dhama"))
import visits_media as vm

DRY = os.environ.get("DRY") == "1"
NEW, SP, ARCH = "diksha-retrit-upadeshamrita", "bhakti-vijnana-goswami", "iskcone-katha-bvg-upadeshamrita"
rows = vm.d1("SELECT id FROM katha_tracks WHERE album_id = 'upadeshamrita' AND speaker_slug = ?1 AND identifier = ?2", (SP, ARCH))
print(f"лекций к переносу: {len(rows)}")
if rows and not DRY:
    if not vm.d1("SELECT id FROM katha_albums WHERE id = ?1", (NEW,)):
        nxt = vm.d1("SELECT COALESCE(MAX(sort), 0) + 1 AS n FROM katha_albums WHERE speaker_slug = ?1", (SP,))[0]["n"]
        vm.d1("INSERT INTO katha_albums (id, speaker_slug, title, archive, year, note, sort) VALUES (?1, ?2, ?3, ?4, NULL, NULL, ?5)",
              (NEW, SP, "Дикша-ретрит. Упадешамрита", ARCH, nxt))
    vm.d1("UPDATE katha_tracks SET album_id = ?1 WHERE album_id = 'upadeshamrita' AND speaker_slug = ?2 AND identifier = ?3", (NEW, SP, ARCH))
print(f"::notice::лекций перенесено в свой цикл: {len(rows)}" + (" (пробный прогон)" if DRY else ""))

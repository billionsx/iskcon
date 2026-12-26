#!/usr/bin/env python3
"""Диагностика серверного поиска: какие таблицы на месте и отвечает ли полнотекстовый индекс. Только чтение."""
import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "dhama"))
import visits_media as vm

def run(label, sql, params=()):
    try:
        r = vm.d1(sql, params)
        print(f"OK   {label}: {str(r)[:300]}", flush=True)
    except Exception as e:  # noqa: BLE001
        print(f"FAIL {label}: {str(e)[:600]}", flush=True)

run("таблицы", "SELECT name, type FROM sqlite_master WHERE name IN ('verse_fts','page_text','content_items','centers','divisions','verses','verse_texts','entities','entity_names','prayers','prayer_verses','entity_profiles') ORDER BY name")
run("fts match", "SELECT f.verse_id FROM verse_fts f WHERE verse_fts MATCH ?1 ORDER BY bm25(verse_fts) LIMIT 3", ("бали*",))
run("fts count", "SELECT COUNT(*) AS n FROM verse_fts")
run("entity names", "SELECT COUNT(*) AS n FROM entity_names n WHERE instr(lower(n.value), ?1) > 0", ("бали",))
run("page_text", "SELECT COUNT(*) AS n FROM page_text")
run("centers", "SELECT slug, name, city FROM centers ORDER BY name LIMIT 2")
run("prayers", "SELECT slug, name FROM prayers ORDER BY slug LIMIT 2")
run("divisions title", "SELECT d.id, json_extract(d.title,'$.ru') AS t FROM divisions d ORDER BY d.id LIMIT 2")

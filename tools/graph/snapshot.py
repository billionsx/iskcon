#!/usr/bin/env python3
"""Снимок открытых таблиц базы для сводки связей: python3 tools/graph/snapshot.py apps/web/src/dhama/graph. Базу только читает.

Сборка сайта берёт личности, святые места, центры, молитвы, записи и рецепты прежней базы из этого файла (sources.ts). Обновляет его graph-refresh.yml (ручной запуск)."""
import gzip, json, sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
import d1

TABLES = {
    "entities": ("id,type,note,source_ref,status", "status='published'"), "entity_names": ("entity_id,lang,value,kind", "1=1"), "entity_relations": ("from_id,relation,to_id", "1=1"),
    "entity_categories": ("entity_id,category", "category IN ('lila-gauranga','lila-krishna','lila-bhagavatam','mahabharata','ramayana','gaudiya','iskcon')"), "entity_links": ("entity_id,kind,ref,title,subtitle", "1=1"), "entity_profiles": ("entity_id,summary,biography,contribution", "1=1"),
    "dhamas": ("id,name,iast,center_lat,center_lng,region", "1=1"), "tirthas": ("id,dhama_id,cluster,name,iast,kind,lat,lng,blurb,about,source,hero_image", "1=1"), "tirtha_persons": ("tirtha_id,entity_id,name", "1=1"),
    "centers": ("slug,name,city,country,type,lat,lng", "status='live'"), "content_items": ("slug,type,name,subtitle,hero_image", "lang='ru'"),
    "prayers": ("slug,name,author_slug,author_name,substr(text,1,4000) AS text", "lang='ru'"), "recipes": ("slug,title,subtitle", "1=1"), "recipe_deities": ("recipe_slug,entity_id", "1=1"),
    "kirtan_artists": ("slug,name,role,era,entity_id", "1=1"), "kirtan_albums": ("id,artist_slug,title,year,type", "1=1"), "kirtan_tracks": ("id,artist_slug,title,duration", "broken=0"),
    "katha_speakers": ("slug,name,role", "1=1"), "katha_albums": ("id,speaker_slug,title,year,note", "1=1"), "katha_tracks": ("id,album_id,title,duration", "1=1"),
    }
out, snap = Path(sys.argv[1]), {}


# Закрытое: личности, чьё место в Махабхава Дхаме ещё только готовится. В сводку, в поиск и в открытый снимок они не попадают.
WAIT = "instr(coalesce({0},''), 'ждёт алтар')>0 OR instr(coalesce({0},''), 'ждет алтар')>0"
CLOSED = {r["i"] for r in d1.q("SELECT id AS i FROM entities WHERE " + WAIT.format("note"))} | {r["i"] for r in d1.q("SELECT entity_id AS i FROM entity_profiles WHERE " + WAIT.format("summary") + " OR " + WAIT.format("biography"))}


def one(t):
    cols, where = TABLES[t]
    have = {r["name"] for r in d1.q(f"PRAGMA table_info({t})")}
    cols = ",".join(c for c in cols.split(",") if not c.isidentifier() or c in have) if "(" not in cols else cols
    rows = d1.rows(t, cols, where)
    rows = [r for r in rows if not ({r.get("entity_id"), r.get("from_id"), r.get("to_id"), r.get("id") if t == "entities" else None} & CLOSED)]
    snap[t] = rows
    return f"{t} {len(rows)}"


with ThreadPoolExecutor(6) as p:
    for line in p.map(one, TABLES):
        print(line)
PARTS = {"registry": ("entit",), "places": ("tirtha", "dhamas", "centers", "recipe", "content"), "media": ("kirtan", "katha", "prayers")}
for name, starts in PARTS.items():
    f = out / f"base.{name}.json.gz"
    f.write_bytes(gzip.compress(json.dumps({k: snap[k] for k in sorted(snap) if k.startswith(starts)}, ensure_ascii=False, separators=(",", ":")).encode(), 9, mtime=0))
    print(f, f.stat().st_size // 1024, "КБ")

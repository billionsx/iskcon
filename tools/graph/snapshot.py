#!/usr/bin/env python3
"""Снимок открытых таблиц базы для сборки сводки связей: python3 tools/graph/snapshot.py <папка>. Только чтение."""
import json, sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
import d1

TABLES = {
    "entities": ("id,type,note,source_ref,status", "status='published'"), "entity_names": ("entity_id,lang,value,kind", "1=1"), "entity_relations": ("from_id,relation,to_id", "1=1"),
    "entity_links": ("entity_id,kind,ref,title,subtitle", "1=1"), "entity_profiles": ("entity_id,summary,biography,contribution", "1=1"),
    "dhamas": ("id,name,iast,center_lat,center_lng,region", "1=1"), "tirthas": ("id,dhama_id,cluster,name,iast,kind,lat,lng,blurb,about,source,hero_image", "1=1"), "tirtha_persons": ("tirtha_id,entity_id,name", "1=1"),
    "centers": ("slug,name,city,country,type,lat,lng", "status='live'"), "content_items": ("slug,type,name,subtitle,hero_image", "lang='ru'"),
    "prayers": ("slug,name,author_slug,author_name,substr(text,1,4000) AS text", "lang='ru'"), "recipes": ("slug,title,subtitle", "1=1"), "recipe_deities": ("recipe_slug,entity_id", "1=1"),
    "kirtan_artists": ("slug,name,role,era,entity_id", "1=1"), "kirtan_albums": ("id,artist_slug,title,year,type", "1=1"), "kirtan_tracks": ("id,artist_slug,title,duration", "broken=0"),
    "katha_speakers": ("slug,name,role", "1=1"), "katha_albums": ("id,speaker_slug,title,year,note", "1=1"), "katha_tracks": ("id,album_id,title,duration", "1=1"),
    "feed_media": ("id,source_label,url,thumb,published_at,title_en,title_ru,summary_ru", "status='published'"), "quotes": ("id,personality_slug,speaker,text,source", "lang='ru'"),
}
out = Path(sys.argv[1]); out.mkdir(parents=True, exist_ok=True)


def one(t):
    cols, where = TABLES[t]
    have = {r["name"] for r in d1.q(f"PRAGMA table_info({t})")}
    cols = ",".join(c for c in cols.split(",") if not c.isidentifier() or c in have) if "(" not in cols else cols
    rows = d1.rows(t, cols, where)
    (out / f"{t}.json").write_text(json.dumps(rows, ensure_ascii=False))
    return f"{t} {len(rows)}"


with ThreadPoolExecutor(6) as p:
    for line in p.map(one, TABLES):
        print(line)

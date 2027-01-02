#!/usr/bin/env python3
"""Опись базы: таблицы, столбцы, число строк. Только чтение. Содержимое кладётся лишь из таблиц, которые сайт и так отдаёт всем через /api."""
import gzip, json, sys
from pathlib import Path
import d1

out = Path(sys.argv[1]); out.mkdir(parents=True, exist_ok=True)
tabs = d1.q("SELECT name, type, tbl_name, sql FROM sqlite_master WHERE name NOT LIKE 'sqlite_%' AND name NOT LIKE '_cf_%' ORDER BY type, name")
info = d1.call("")  # размер базы
print({k: info["result"].get(k) for k in ("file_size", "num_tables", "version", "read_replication")})
count = {}
for t in tabs:
    if t["type"] == "table" and not any(t["name"].endswith(x) for x in ("_idx", "_data", "_docsize", "_config", "_content")):
        try:
            count[t["name"]] = d1.q(f'SELECT COUNT(*) AS n FROM "{t["name"]}"')[0]["n"]
        except SystemExit as e:
            count[t["name"]] = str(e)[:80]
(out / "schema.json").write_text(json.dumps({"size": info["result"].get("file_size"), "count": count, "master": tabs}, ensure_ascii=False, indent=1))
OPEN = {
    "entities": "*", "entity_names": "*", "entity_relations": "*", "entity_categories": "*", "entity_links": "*",
    "dhamas": "id,name,iast,center_lat,center_lng,region", "tirthas": "id,dhama_id,cluster,name,iast,kind,lat,lng,blurb,source", "tirtha_persons": "tirtha_id,entity_id,name",
    "works": "*", "divisions": "id,work_id,parent_id,level,number,ordinal,title", "book_catalog": "*",
    "content_items": "slug,lang,type,name,subtitle", "kirtan_artists": "*", "katha_albums": "*", "katha_speakers": "*", "recipes": "slug,title,subtitle,category", "recipe_deities": "*",
    "prayers": "*",
}
have = {t["name"] for t in tabs}
for t, cols in OPEN.items():
    if t not in have:
        print("нет таблицы", t); continue
    rows = d1.rows(t, cols)
    with gzip.open(out / f"{t}.json.gz", "wt", encoding="utf-8") as f:
        json.dump(rows, f, ensure_ascii=False)
    print(t, len(rows))
sizes = {}
for t, c in (("entity_profiles", "length(coalesce(summary,''))+length(coalesce(biography,''))+length(coalesce(longform,''))"), ("page_text", "length(text)"), ("verse_texts", "length(coalesce(translation,''))+length(coalesce(purport,''))")):
    sizes[t] = d1.q(f"SELECT COUNT(*) AS n, SUM({c}) AS chars FROM {t}")[0]
print(sizes)
c = d1.q("SELECT status, COUNT(*) AS n FROM centers GROUP BY status"); print("centers", c)
cols = {r["name"] for r in d1.q("PRAGMA table_info(centers)")}; print(sorted(cols))
pick = [x for x in ("slug", "name", "city", "country", "region", "type", "kind", "lat", "lng", "status") if x in cols]
with gzip.open(out / "centers.json.gz", "wt", encoding="utf-8") as f:
    json.dump(d1.rows("centers", ",".join(pick), "status='live'"), f, ensure_ascii=False)

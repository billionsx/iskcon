"""Проба: умеет ли D1 указатель FTS5 без копии текста с удалением строк и вставку из json_each. Своя таблица g_probe создаётся и тут же убирается."""
import json, d1
import urllib.request, os
r = urllib.request.Request(d1.URL + "/time_travel/bookmark", headers={"Authorization": "Bearer " + os.environ["CLOUDFLARE_API_TOKEN"]})
try: print("точка возврата базы:", json.load(urllib.request.urlopen(r, timeout=60))["result"])
except Exception as e: raise SystemExit(f"точку возврата получить не удалось, ничего не меняю: {e}")
T = [r["name"] for r in d1.q("SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' AND name NOT LIKE '_cf_%' AND name NOT LIKE 'g\_%' ESCAPE '\\'")]
before = len(T)
for s in ("DROP TABLE IF EXISTS g_probe", "CREATE VIRTUAL TABLE g_probe USING fts5(name, about, body, content='', contentless_delete=1, tokenize='unicode61', prefix='2 3')"):
    d1.q(s)
d1.q("INSERT INTO g_probe(rowid,name,about,body) SELECT json_extract(value,'$[0]'), json_extract(value,'$[1]'), json_extract(value,'$[2]'), json_extract(value,'$[3]') FROM json_each(?1)", [json.dumps([[1, "krisn", "a", "b"], [2, "rad", "krisn", ""], [3, "x", "y", "krisn"]])])
print(d1.q("SELECT rowid, bm25(g_probe,10,3,1) AS r FROM g_probe WHERE g_probe MATCH '\"krisn\" OR \"ra\"*' ORDER BY r"))
d1.q("DELETE FROM g_probe WHERE rowid=1"); print(d1.q("SELECT rowid FROM g_probe WHERE g_probe MATCH 'krisn'"))
d1.q("DROP TABLE g_probe"); print("fts: можно")
after = len([r for r in d1.q("SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' AND name NOT LIKE '_cf_%' AND name NOT LIKE 'g\\_%' ESCAPE '\\'")])
print("таблиц до и после:", before, after)

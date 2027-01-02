#!/usr/bin/env python3
"""Сводка связей в базу: python3 tools/graph/load.py <папка сборки> [--dry]. Закон: docs/dhama/svyazi.md.

Пишет только свои таблицы g_*: прежние таблицы базы не читает и не меняет. Отправляет только то, что изменилось с прошлого раза. Перед записью снимает точку возврата базы.
Если сводка вдруг стала меньше прежней больше чем на пятую часть, останавливается: так выглядит сломанный источник, а не правка.
Откат: сайт без таблиц g_* работает как раньше; убрать их все можно шагом «drop» в graph-load.yml, данных в них, кроме производных, нет."""
import hashlib, json, os, sys, urllib.request
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
import d1

SRC, DRY = Path(sys.argv[1]), "--dry" in sys.argv
NODE = "key,kind,type,ru,en,line_ru,line_en,href,ru_only,img,date,date_to,year,place,lat,lng,rank,dhama,sure,src".split(",")
SCHEMA = f"""
CREATE TABLE IF NOT EXISTS g_node (id INTEGER PRIMARY KEY, hash TEXT NOT NULL DEFAULT '', ehash TEXT NOT NULL DEFAULT '', key TEXT NOT NULL UNIQUE, kind TEXT NOT NULL, type TEXT, ru TEXT NOT NULL, en TEXT NOT NULL, line_ru TEXT, line_en TEXT, href TEXT, ru_only INTEGER NOT NULL DEFAULT 0, img TEXT, date TEXT, date_to TEXT, year INTEGER, place TEXT, lat REAL, lng REAL, rank INTEGER NOT NULL DEFAULT 0, dhama INTEGER NOT NULL DEFAULT 0, sure TEXT, src TEXT)
CREATE INDEX IF NOT EXISTS g_node_kind ON g_node(kind, rank DESC, id)
CREATE INDEX IF NOT EXISTS g_node_date ON g_node(date, kind)
CREATE TABLE IF NOT EXISTS g_text (id INTEGER PRIMARY KEY, ru TEXT, en TEXT)
CREATE TABLE IF NOT EXISTS g_edge (a INTEGER NOT NULL, rel TEXT NOT NULL, b INTEGER NOT NULL, note TEXT, sure TEXT, src TEXT, PRIMARY KEY (a, rel, b)) WITHOUT ROWID
CREATE INDEX IF NOT EXISTS g_edge_b ON g_edge(b, rel, a)
CREATE TABLE IF NOT EXISTS g_alias (alias TEXT PRIMARY KEY, id INTEGER NOT NULL) WITHOUT ROWID
CREATE TABLE IF NOT EXISTS g_typo (d TEXT NOT NULL, w TEXT NOT NULL, PRIMARY KEY (d, w)) WITHOUT ROWID
CREATE TABLE IF NOT EXISTS g_meta (k TEXT PRIMARY KEY, v TEXT) WITHOUT ROWID
CREATE VIRTUAL TABLE IF NOT EXISTS g_fts USING fts5(name, about, body, content='', contentless_delete=1, tokenize='unicode61', prefix='2 3 4')
""".strip().split("\n")


def packs(rows, size=700_000, most=2000):
    """Порции строк JSON, чтобы один параметр оставался меньше предела базы."""
    part, n = [], 0
    for r in rows:
        s = json.dumps(r, ensure_ascii=False, separators=(",", ":")); b = len(s.encode())
        if part and (n + b > size or len(part) >= most):
            yield "[" + ",".join(part) + "]"; part, n = [], 0
        part.append(s); n += b + 1
    if part:
        yield "[" + ",".join(part) + "]"


def each(sql, rows, size=700_000, most=2000):
    for p in packs(rows, size, most):
        d1.q(sql, [p])


J = lambda i: f"json_extract(value,'$[{i}]')"
nodes = [json.loads(x) for x in (SRC / "nodes.jsonl").read_text().splitlines()]
edges = [json.loads(x) for x in (SRC / "edges.jsonl").read_text().splitlines()]
out = {}
for e in edges:
    out.setdefault(e[0], []).append(e)
eh = {k: hashlib.sha256(json.dumps(v, ensure_ascii=False).encode()).hexdigest()[:16] for k, v in out.items()}

r = urllib.request.Request(d1.URL + "/time_travel/bookmark", headers={"Authorization": "Bearer " + os.environ["CLOUDFLARE_API_TOKEN"]})
print("точка возврата базы:", json.load(urllib.request.urlopen(r, timeout=60))["result"]["bookmark"])
have_tables = {x["name"] for x in d1.q("SELECT name FROM sqlite_master WHERE type='table'")}
if not DRY:
    for s in SCHEMA:
        d1.q(s)
old = {x["key"]: x for x in d1.rows("g_node", "id,key,hash,ehash", page=8000)} if "g_node" in have_tables or not DRY else {}
new = {n[1] for n in nodes}
gone = [x["id"] for k, x in old.items() if k not in new]
if len(gone) > 0.2 * max(1, len(old)) and "--force" not in sys.argv:
    raise SystemExit(f"стоп: из сводки исчезло бы {len(gone)} из {len(old)} сущностей")
top = max([x["id"] for x in old.values()], default=0)
fresh = [n for n in nodes if n[1] not in old]
ids = {k: x["id"] for k, x in old.items() if k in new}
for n in fresh:
    top += 1; ids[n[1]] = top
change = [n for n in nodes if n[1] not in old or old[n[1]]["hash"] != n[0]]
moved = [k for k in new if (old[k]["ehash"] if k in old else "") != eh.get(k, "")]
print(f"сущностей {len(nodes)}: новых {len(fresh)}, изменено {len(change) - len(fresh)}, ушло {len(gone)}; связей {len(edges)}, их меняют {len(moved)} сущностей")
if DRY:
    sys.exit()

if gone:
    g = json.dumps(gone)
    for s in ("DELETE FROM g_fts WHERE rowid IN (SELECT value FROM json_each(?1))", "DELETE FROM g_text WHERE id IN (SELECT value FROM json_each(?1))", "DELETE FROM g_edge WHERE a IN (SELECT value FROM json_each(?1))",
              "DELETE FROM g_edge WHERE b IN (SELECT value FROM json_each(?1))", "DELETE FROM g_alias WHERE id IN (SELECT value FROM json_each(?1))", "DELETE FROM g_node WHERE id IN (SELECT value FROM json_each(?1))"):
        d1.q(s, [g])
# строки: сначала сама запись с пустой меткой, потом слова и текст, метка последней: оборвалось на середине, следующий раз доделает
cols = ",".join(NODE)
each(f"INSERT INTO g_node (id,{cols}) SELECT {','.join(J(i) for i in range(len(NODE) + 1))} FROM json_each(?1) WHERE true ON CONFLICT(id) DO UPDATE SET hash='',{','.join(f'{c}=excluded.{c}' for c in NODE)}", ([ids[n[1]], *n[1:1 + len(NODE)]] for n in change), most=1500)
T = 1 + len(NODE)
each("DELETE FROM g_text WHERE id IN (SELECT value FROM json_each(?1))", (ids[n[1]] for n in change), most=5000)
each(f"INSERT INTO g_text (id,ru,en) SELECT {J(0)},{J(1)},{J(2)} FROM json_each(?1)", ([ids[n[1]], n[T], n[T + 1]] for n in change if n[T] or n[T + 1]))
each("DELETE FROM g_fts WHERE rowid IN (SELECT value FROM json_each(?1))", (ids[n[1]] for n in change), most=5000)
each(f"INSERT INTO g_fts (rowid,name,about,body) SELECT {J(0)},{J(1)},{J(2)},{J(3)} FROM json_each(?1)", ([ids[n[1]], n[T + 2], n[T + 3], n[T + 4]] for n in change))
each(f"UPDATE g_node SET hash=j.h FROM (SELECT {J(0)} AS i, {J(1)} AS h FROM json_each(?1)) AS j WHERE g_node.id=j.i", ([ids[n[1]], n[0]] for n in change), most=4000)
print("сущности записаны")
each("DELETE FROM g_edge WHERE a IN (SELECT value FROM json_each(?1))", (ids[k] for k in moved if k in old and old[k]["ehash"]), most=3000)
each(f"INSERT OR REPLACE INTO g_edge (a,rel,b,note,sure,src) SELECT {J(0)},{J(1)},{J(2)},{J(3)},{J(4)},{J(5)} FROM json_each(?1)", ([ids[e[0]], e[1], ids[e[2]], *e[3:]] for k in moved for e in out.get(k, [])), most=4000)
each(f"UPDATE g_node SET ehash=j.h FROM (SELECT {J(0)} AS i, {J(1)} AS h FROM json_each(?1)) AS j WHERE g_node.id=j.i", ([ids[k], eh.get(k, "")] for k in moved), most=4000)
print("связи записаны")
side = hashlib.sha256((SRC / "alias.json").read_bytes() + (SRC / "typo.json").read_bytes()).hexdigest()
was = {x["k"]: x["v"] for x in d1.q("SELECT k, v FROM g_meta")}
if was.get("side") != side:
    a, t = json.loads((SRC / "alias.json").read_text()), json.loads((SRC / "typo.json").read_text())
    each(f"INSERT OR REPLACE INTO g_alias (alias,id) SELECT {J(0)},{J(1)} FROM json_each(?1)", ([k, ids[v]] for k, v in a), most=4000)
    each(f"INSERT OR IGNORE INTO g_typo (d,w) SELECT {J(0)},{J(1)} FROM json_each(?1)", t, most=10000)
    d1.q("INSERT OR REPLACE INTO g_meta VALUES ('side', ?1)", [side])
d1.q("INSERT OR REPLACE INTO g_meta VALUES ('stats', ?1)", [(SRC / "stats.json").read_text()])
d1.q("INSERT OR REPLACE INTO g_meta VALUES ('version', strftime('%Y%m%d%H%M%S','now'))")
n = d1.q("SELECT (SELECT COUNT(*) FROM g_node) AS nodes, (SELECT COUNT(*) FROM g_edge) AS edges, (SELECT COUNT(*) FROM g_text) AS texts, (SELECT COUNT(*) FROM g_typo) AS typo, (SELECT COUNT(*) FROM g_node WHERE hash='') AS undone")[0]
print(n)
if n["nodes"] != len(nodes) or n["edges"] != len(edges) or n["undone"]:
    raise SystemExit("в базе не столько, сколько в сводке")

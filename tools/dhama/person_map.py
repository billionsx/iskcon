#!/usr/bin/env python3
"""Карта пути личности для её лендинга (docs/dhama/landing-lichnosti.md, блок «Путь»).

Из открытых данных Natural Earth (общественное достояние) вырезает сушу и реки нужной области и пишет готовые линии
в apps/web/src/dhama/persons/content/<id>/map.json. Масштаб задаёт жизнь личности: рамка в градусах.
Запуск: python3 tools/dhama/person_map.py <id> <запад> <юг> <восток> <север> [река ...]
Данные берутся из /tmp/ne/*.geojson (ne_10m_land, ne_10m_rivers_lake_centerlines с github.com/nvkelso/natural-earth-vector).
"""
import json, math, pathlib, sys

pid, W, S, E, N = sys.argv[1], *map(float, sys.argv[2:6]); rivers = [r.lower() for r in sys.argv[6:]]
NE = pathlib.Path("/tmp/ne"); OUT = pathlib.Path(__file__).resolve().parents[2] / "apps/web/src/dhama/persons/content" / pid / "map.json"
K = math.cos(math.radians((S + N) / 2)); WIDTH = 1000; SCALE = WIDTH / ((E - W) * K); HEIGHT = round((N - S) * SCALE)
xy = lambda lon, lat: (round((lon - W) * K * SCALE, 1), round((N - lat) * SCALE, 1))

def clip(ring, closed):
    """Отрезки внутри рамки с запасом; точки чаще 0.6 единицы холста не нужны."""
    out, cur, last = [], [], None
    for lon, lat in ring:
        if W - 1 <= lon <= E + 1 and S - 1 <= lat <= N + 1:
            p = xy(lon, lat)
            if last is None or abs(p[0] - last[0]) + abs(p[1] - last[1]) > .6: cur.append(p); last = p
        elif cur: out.append(cur); cur, last = [], None
    if cur: out.append(cur)
    return [c for c in out if len(c) > 2]

path = lambda pts, close: "M" + "L".join(f"{x:g} {y:g}" for x, y in pts) + ("Z" if close else "")

def cut(ring):
    """Суша режется по рамке честно (Сазерленд — Ходжман): берег остаётся берегом, а не хордой через море."""
    pts = [tuple(p[:2]) for p in ring]
    for axis, lim, keep in ((0, W, 1), (0, E, -1), (1, S, 1), (1, N, -1)):
        inside = lambda p: (p[axis] - lim) * keep >= 0
        def meet(a, b): t = (lim - a[axis]) / (b[axis] - a[axis]); return (a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1]))
        out = []
        for i, q in enumerate(pts):
            pr = pts[i - 1]
            if inside(q):
                if not inside(pr): out.append(meet(pr, q))
                out.append(q)
            elif inside(pr): out.append(meet(pr, q))
        pts = out
        if not pts: return []
    res, last = [], None
    for lon, lat in pts:
        q = xy(lon, lat)
        if last is None or abs(q[0] - last[0]) + abs(q[1] - last[1]) > .6: res.append(q); last = q
    return res if len(res) > 2 else []

land = []
for f in json.load(open(NE / "ne_10m_land.geojson"))["features"]:
    g = f["geometry"]; polys = g["coordinates"] if g["type"] == "MultiPolygon" else [g["coordinates"]]
    for poly in polys:
        part = cut(poly[0])
        if part: land.append(path(part, True))
water = []
for f in json.load(open(NE / "ne_10m_rivers_lake_centerlines.geojson"))["features"]:
    name = (f["properties"].get("name") or "").lower()
    if name not in rivers: continue
    g = f["geometry"]; lines = g["coordinates"] if g["type"] == "MultiLineString" else [g["coordinates"]]
    for line in lines:
        for part in clip(line, False): water.append(path(part, False))
json.dump({"w": WIDTH, "h": HEIGHT, "box": [W, S, E, N], "k": round(K, 5), "land": " ".join(land), "rivers": " ".join(water), "from": "Natural Earth, 1:10m"}, open(OUT, "w"), ensure_ascii=False)
print(OUT, "суша", len(land), "реки", len(water), "КБ", OUT.stat().st_size // 1024)

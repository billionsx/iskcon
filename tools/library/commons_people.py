#!/usr/bin/env python3
"""Личности без образа: прямой поиск по файлам Викисклада.

Вход — docs/entity-registry/audit/images/people-search.json: {id: [запросы]}. Берутся только общественное
достояние, CC0, CC BY и CC BY-SA, меньшая сторона от 380 px. Выход: out/people-candidates-N.json.
Только чтение: в базу и хранилище не пишет.
"""
import json, os, re, time, urllib.error, urllib.parse, urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
UA = "MahabhavaLibraryBot/1.0 (https://mahabhava.com)"
FREE = re.compile(r"^(public domain|pd\b|cc0|cc[ -]by([ -]sa)?[ -]\d|no restrictions)", re.I)
BAD = []; OUT = ROOT / "out"; OUT.mkdir(exist_ok=True)


def get(url, raw=False):
    for a in range(6):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": UA}), timeout=40) as r:
                b = r.read()
            if raw: return b
            j = json.loads(b)
            if j.get("error"): raise RuntimeError(j["error"].get("code"))
            time.sleep(0.25); return j
        except urllib.error.HTTPError as e:
            if e.code in (429, 503): time.sleep(int(e.headers.get("Retry-After") or 0) or 8 * (a + 1)); continue
            print(f"::warning::{e.code} {url[60:200]}", flush=True); return None
        except Exception:
            time.sleep(2 * (a + 1))
    BAD.append(url); return None


def strip(h): return re.sub(r"\s+", " ", re.sub(r"<[^>]+>", "", h or "")).strip()


def one(item):
    eid, qs = item; seen, rows = set(), []
    for q in qs:
        base = ("https://commons.wikimedia.org/w/api.php?action=query&generator=search&gsrnamespace=6&gsrlimit=14&gsrsearch=" + urllib.parse.quote(q + " filetype:bitmap")
                + "&prop=imageinfo&iiprop=url|size|mime|extmetadata&iiurlwidth=330&format=json")
        merged, cont = {}, {}
        for _ in range(4):
            r = get(base + "".join(f"&{k}={urllib.parse.quote(str(v))}" for k, v in cont.items()))
            for pid, pg in (((r or {}).get("query") or {}).get("pages") or {}).items():
                cur = merged.setdefault(pid, {})
                for k, v in pg.items():
                    if k == "imageinfo" or k not in cur: cur[k] = v
            cont = (r or {}).get("continue") or {}
            if not cont: break
        for pg in sorted(merged.values(), key=lambda p: p.get("index", 99)):
            ii = (pg.get("imageinfo") or [None])[0]
            if not ii or pg["title"] in seen or not str(ii.get("mime", "")).startswith("image/") or min(ii.get("width") or 0, ii.get("height") or 0) < 380: continue
            md = ii.get("extmetadata") or {}; lic = strip((md.get("LicenseShortName") or {}).get("value"))
            if not FREE.search(lic): continue
            seen.add(pg["title"])
            rows.append({"id": eid, "q": q, "file": pg["title"][5:], "license": lic, "artist": strip((md.get("Artist") or {}).get("value"))[:120],
                         "desc": strip((md.get("ImageDescription") or {}).get("value"))[:400], "cats": strip((md.get("Categories") or {}).get("value"))[:300],
                         "thumb": ii.get("thumburl"), "page": ii.get("descriptionurl"), "w": ii.get("width"), "h": ii.get("height")})
        if len(rows) >= 14: break
    return rows[:14]


Q = json.loads((ROOT / f"docs/entity-registry/audit/images/{os.environ.get('LIST') or 'people-search'}.json").read_text(encoding="utf-8"))
K, OF = map(int, (os.environ.get("SHARD") or "0/1").split("/"))   # доля списка: несколько прогонов рядом
items = [x for j, x in enumerate(Q.items()) if j % OF == K]
res, t0 = [], time.time()
for item in items:
    if time.time() - t0 > 1500: print("::warning::время вышло, остаток не просмотрен", flush=True); break
    res += one(item)
(OUT / f"people-candidates-{K}.json").write_text(json.dumps(res, ensure_ascii=False, indent=0), encoding="utf-8")
print(f"::notice::личностей {len(items)} · с находками {len({r['id'] for r in res})} · снимков {len(res)} · запросов без ответа {len(BAD)}", flush=True)

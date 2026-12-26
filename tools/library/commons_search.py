#!/usr/bin/env python3
"""Фотографии святых мест: поиск прямо по файлам Викисклада (когда у места нет записи в Wikidata).

Только чтение открытого API. Вход — docs/entity-registry/audit/images/places-search.json: {id: "запрос"}.
На каждое место — до пяти снимков со свободной лицензией (общественное достояние, CC0, CC BY, CC BY-SA),
JPEG, меньшая сторона от 900 px. Выход — out/commons-candidates-search.json; на сайт идёт только то,
что куратор посмотрел глазами.
"""
import json, re, time, urllib.error, urllib.parse, urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
UA = "MahabhavaLibraryBot/1.0 (https://mahabhava.com; ceo@billionsx.com)"
FREE = re.compile(r"^(public domain|pd\b|cc0|cc[ -]by([ -]sa)?[ -]\d)", re.I)


def get(url):
    for attempt in range(4):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": UA}), timeout=40) as r:
                return json.loads(r.read().decode("utf-8"))
        except urllib.error.HTTPError as e:
            print(f"::warning::{e.code} {url[:110]} {e.read()[:160]!r}", flush=True)
            if e.code in (429, 503) and attempt < 3: time.sleep(6 * (attempt + 1)); continue
            return None
        except Exception as e:
            if attempt < 3: time.sleep(4 * (attempt + 1)); continue
            print(f"::warning::{type(e).__name__} {url[:110]}", flush=True); return None


def strip(html): return re.sub(r"\s+", " ", re.sub(r"<[^>]+>", "", html or "")).strip()


out = []
for eid, q in json.loads((ROOT / "docs/entity-registry/audit/images/places-search.json").read_text(encoding="utf-8")).items():
    base = ("https://commons.wikimedia.org/w/api.php?action=query&generator=search&gsrnamespace=6&gsrlimit=12&gsrsearch="
            + urllib.parse.quote(q + " filetype:bitmap") + "&prop=imageinfo&iiprop=url|size|mime|extmetadata&iiurlwidth=1280&format=json")
    # сведения о файлах сервер отдаёт порциями: без дочитывания у большинства найденных снимков их нет
    merged, cont = {}, {}
    for _ in range(8):
        r = get(base + "".join("&%s=%s" % (k, urllib.parse.quote(str(v))) for k, v in cont.items()))
        time.sleep(0.3)
        for pid, pg in (((r or {}).get("query") or {}).get("pages") or {}).items():
            cur = merged.setdefault(pid, {})
            for k, v in pg.items():
                if k == "imageinfo" or k not in cur: cur[k] = v
        cont = (r or {}).get("continue") or {}
        if not cont: break
    pages = sorted(merged.values(), key=lambda p: p.get("index", 99))
    n = 0
    for pg in pages:
        ii = (pg.get("imageinfo") or [None])[0]
        if not ii or ii.get("mime") != "image/jpeg" or min(ii.get("width") or 0, ii.get("height") or 0) < 900: continue
        md = ii.get("extmetadata") or {}
        lic = strip((md.get("LicenseShortName") or {}).get("value"))
        if not FREE.search(lic): continue
        out.append({"id": eid, "n": n, "file": pg["title"].replace("File:", "", 1), "license": lic,
                    "artist": strip((md.get("Artist") or {}).get("value"))[:160], "thumb": ii.get("thumburl"),
                    "page": ii.get("descriptionurl"), "w": ii.get("width"), "h": ii.get("height")})
        n += 1
        if n >= 5: break
    print(f"{eid}: {n}", flush=True)
(ROOT / "out").mkdir(exist_ok=True)
(ROOT / "out" / "commons-candidates-search.json").write_text(json.dumps(out, ensure_ascii=False, indent=1), encoding="utf-8")
print(f"::notice::снимков-кандидатов: {len(out)}")

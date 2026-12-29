#!/usr/bin/env python3
"""Снимки святых мест раздела «Дхама»: поиск по файлам Викисклада для каждого места без своего снимка.

Только чтение открытых API (список мест — с самого сайта, файлы — с Викисклада). Запрос — имя места латиницей
без диакритики; снимок берётся, только если главное слово имени стоит в названии файла (иначе поиск приносит
случайное). Свободная лицензия, JPEG, меньшая сторона от 900 px, до трёх на место.
Выход — out/commons-candidates-tirthas.json; на сайт идёт только то, что куратор посмотрел глазами.
"""
import json, re, time, unicodedata, urllib.error, urllib.parse, urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
UA = "MahabhavaLibraryBot/1.0 (https://mahabhava.com; ceo@billionsx.com)"
FREE = re.compile(r"^(public domain|pd\b|cc0|cc[ -]by([ -]sa)?[ -]\d)", re.I)
GENERIC = {"kunda", "kund", "mandir", "mandira", "ghat", "ghata", "sri", "shri", "sarovara", "sarovar", "vana", "van", "temple",
           "radha", "krsna", "krishna", "gaudiya", "matha", "math", "samadhi", "bhajana", "kutir", "kutira", "sthali", "sthala",
           "gosvami", "goswami", "dasa", "bhavana", "bhavan", "tila", "kupa", "bihari", "deva", "devi", "nanda", "rama", "gopala",
           "govinda", "tirtha", "parvata", "the", "and", "of", "iskcon", "mahadeva", "mahadev", "baithaka", "baithak"}


def get(url):
    for attempt in range(4):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": UA}), timeout=40) as r:
                return json.loads(r.read().decode("utf-8"))
        except urllib.error.HTTPError as e:
            print(f"::warning::{e.code} {url[:100]} {e.read()[:120]!r}", flush=True)
            if e.code in (429, 503) and attempt < 3: time.sleep(8 * (attempt + 1)); continue
            return None
        except Exception as e:
            if attempt < 3: time.sleep(4 * (attempt + 1)); continue
            print(f"::warning::{type(e).__name__} {url[:100]}", flush=True); return None


def strip(html): return re.sub(r"\s+", " ", re.sub(r"<[^>]+>", "", html or "")).strip()
def plain(s): return "".join(c for c in unicodedata.normalize("NFD", s or "") if not unicodedata.combining(c))


dh = get("https://mahabhava.com/api/dhamas") or []
dh = dh.get("dhamas", dh) if isinstance(dh, dict) else dh
out, seen = [], 0
for d in dh:
    for t in d.get("tirthas", []):
        hi = t.get("hero_image") or ""
        if hi and "vrajapedia.com" not in hi: continue
        q = re.sub(r"[^A-Za-z \-]", " ", plain(t.get("iast") or "")).replace("-", " ")
        q = re.sub(r"\s+", " ", q).strip()
        keys = [w.lower() for w in q.split() if len(w) >= 5 and w.lower() not in GENERIC]
        if not q or not keys: continue
        seen += 1
        base = ("https://commons.wikimedia.org/w/api.php?action=query&generator=search&gsrnamespace=6&gsrlimit=10&gsrsearch="
                + urllib.parse.quote(q + " filetype:bitmap") + "&prop=imageinfo&iiprop=url|size|mime|extmetadata&iiurlwidth=1280&format=json")
        merged, cont = {}, {}
        for _ in range(6):
            r = get(base + "".join("&%s=%s" % (k, urllib.parse.quote(str(v))) for k, v in cont.items()))
            time.sleep(0.5)
            for pid, pg in (((r or {}).get("query") or {}).get("pages") or {}).items():
                cur = merged.setdefault(pid, {})
                for k, v in pg.items():
                    if k == "imageinfo" or k not in cur: cur[k] = v
            cont = (r or {}).get("continue") or {}
            if not cont: break
        n = 0
        for pg in sorted(merged.values(), key=lambda p: p.get("index", 99)):
            ii = (pg.get("imageinfo") or [None])[0]
            title = plain(pg.get("title", "")).lower()
            # ш/ś в IAST даёт «s», на Складе пишут «sh»: сверяем по началу слова
            if not any(k[:5] in title or k[:5].replace("s", "sh", 1) in title for k in keys): continue
            if not ii or ii.get("mime") != "image/jpeg" or min(ii.get("width") or 0, ii.get("height") or 0) < 900: continue
            md = ii.get("extmetadata") or {}
            lic = strip((md.get("LicenseShortName") or {}).get("value"))
            if not FREE.search(lic): continue
            out.append({"id": t["id"], "dhama": d["id"], "name": t.get("name"), "q": q, "n": n, "file": pg["title"].replace("File:", "", 1),
                        "license": lic, "artist": strip((md.get("Artist") or {}).get("value"))[:160], "thumb": ii.get("thumburl"),
                        "page": ii.get("descriptionurl"), "w": ii.get("width"), "h": ii.get("height")})
            n += 1
            if n >= 3: break
        if n: print(f"{t['id']} ({q}): {n}", flush=True)
(ROOT / "out").mkdir(exist_ok=True)
(ROOT / "out" / "commons-candidates-tirthas.json").write_text(json.dumps(out, ensure_ascii=False, indent=1), encoding="utf-8")
print(f"::notice::мест просмотрено {seen}, снимков-кандидатов {len(out)}")

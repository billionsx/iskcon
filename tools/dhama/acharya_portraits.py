#!/usr/bin/env python3
"""Портреты трёх ачарьев для сцены «Беспрецедентная волна»: лучшие снимки Викисклада.

MODE=sheet — ищет снимки, пишет таблицу и листы с размерами и лицензиями (в базу и хранилище не пишет);
MODE=store — кладёт выбранные (PICKS: имя=Файл) в R2 site/acharya/ целиком, без обрезки и правки.
"""
import io, json, os, sys, urllib.parse, urllib.request
from pathlib import Path
from PIL import Image, ImageDraw
API = "https://commons.wikimedia.org/w/api.php"; UA = {"User-Agent": "dhama-presentation/1.0 (image credits check)"}
Q = {"bhaktivinoda": ["Bhaktivinoda Thakur", "Bhaktivinoda Thakura portrait", "Kedarnath Datta Bhaktivinoda"],
     "bhaktisiddhanta": ["Bhaktisiddhanta Sarasvati", "Bhaktisiddhanta Saraswati Thakur"],
     "prabhupada": ["Bhaktivedanta Swami Prabhupada", "A. C. Bhaktivedanta Swami", "Srila Prabhupada 1970", "Prabhupada portrait"]}


def get(u): return urllib.request.urlopen(urllib.request.Request(u, headers=UA), timeout=60).read()
def api(**k): return json.loads(get(API + "?" + urllib.parse.urlencode({"format": "json", "action": "query", "prop": "imageinfo", "iiprop": "size|url|extmetadata|mime", "iiurlwidth": 480, **k})))


def meta(p):
    i = p["imageinfo"][0]; e = i["extmetadata"]; s = lambda k: (e.get(k) or {}).get("value", "")
    return {"title": p["title"], "w": i["width"], "h": i["height"], "lic": s("LicenseShortName"), "by": s("Artist")[:200], "date": s("DateTimeOriginal")[:60], "url": i["url"], "thumb": i.get("thumburl") or i["url"], "mime": i["mime"]}


if os.environ.get("MODE", "sheet") == "sheet":
    out = Path("out"); out.mkdir(exist_ok=True); allm = {}
    for who, qs in Q.items():
        seen = {}
        for q in qs:
            for p in api(generator="search", gsrsearch=q, gsrnamespace=6, gsrlimit=50).get("query", {}).get("pages", {}).values():
                m = meta(p)
                if m["mime"] in ("image/jpeg", "image/png", "image/tiff"): seen[m["title"]] = m
        L = sorted(seen.values(), key=lambda m: -m["w"] * m["h"])[:60]; allm[who] = L
        for s in range(0, len(L), 20):
            sh = Image.new("RGB", (1700, 1480), (24, 24, 24)); d = ImageDraw.Draw(sh)
            for k, m in enumerate(L[s:s + 20]):
                x, y = (k % 5) * 340, (k // 5) * 370
                try: im = Image.open(io.BytesIO(get(m["thumb"]))).convert("RGB"); im.thumbnail((330, 310)); sh.paste(im, (x + 5, y + 5))
                except Exception as e: d.text((x + 8, y + 8), str(e)[:40])
                d.text((x + 5, y + 320), f"{s + k} {m['title'][5:52]}\n{m['w']}x{m['h']} {m['lic']}", fill=(230, 230, 230))
            sh.save(out / f"acharya-{who}-{s // 20}.jpg", quality=85)
    (out / "acharya.json").write_text(json.dumps(allm, ensure_ascii=False, indent=1), encoding="utf-8")
else:
    sys.path.insert(0, str(Path(__file__).resolve().parent)); import visits_media as vm
    for pair in filter(None, os.environ["PICKS"].split("|")):
        name, title = pair.split("=", 1); m = meta(next(iter(api(titles="File:" + title)["query"]["pages"].values())))
        im = Image.open(io.BytesIO(get(m["url"]))).convert("RGB")
        if max(im.size) > 2400: im.thumbnail((2400, 2400), Image.LANCZOS)
        b = io.BytesIO(); im.save(b, "JPEG", quality=92)
        vm.s3().put_object(Bucket=vm.BUCKET, Key=f"site/acharya/{name}.jpg", Body=b.getvalue(), ContentType="image/jpeg", CacheControl="public, max-age=31536000, immutable")
        print(f"::notice::{name}: {im.size} · {m['lic']} · {m['by']}")

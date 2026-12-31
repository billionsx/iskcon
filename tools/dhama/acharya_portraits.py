#!/usr/bin/env python3
"""Портреты трёх ачарьев для сцены «Беспрецедентная волна»: лучшие снимки Викисклада.

MODE=sheet — ищет снимки, пишет таблицу и листы с размерами и лицензиями (в базу и хранилище не пишет);
MODE=frames — кадры ролика из хранилища (PICKS: ключ) листом, каждые 2 с; MODE=frame — кладёт кадр (PICKS: имя=ключ@секунда);
MODE=photos — снимки самой страницы листами с ключами (PICKS: ключи через |; пусто — все, что без имён);
MODE=store — кладёт выбранные (PICKS: имя=Файл) в R2 site/acharya/ целиком, без обрезки и правки.
"""
if __package__:
    from .source_http import read_source
else:
    from source_http import read_source

import io, json, os, sys, urllib.parse, urllib.request
from pathlib import Path
from PIL import Image, ImageDraw
API = "https://commons.wikimedia.org/w/api.php"; UA = {"User-Agent": "dhama-presentation/1.0 (image credits check)"}
Q = {"bhaktivinoda": ["Bhaktivinoda Thakur", "Bhaktivinoda Thakura portrait", "Kedarnath Datta Bhaktivinoda"],
     "bhaktisiddhanta": ["Bhaktisiddhanta Sarasvati", "Bhaktisiddhanta Saraswati Thakur"],
     "prabhupada": ["Bhaktivedanta Swami Prabhupada", "A. C. Bhaktivedanta Swami", "Srila Prabhupada 1970", "Prabhupada portrait"]}


def get(u): return read_source(urllib.request.Request(u, headers=UA), timeout=60, operation="Портреты: источник")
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
elif os.environ["MODE"] == "photos":
    import re
    out = Path("out"); out.mkdir(exist_ok=True); raw = get("https://mahabhava.com/api/content/detail?slug=-mahabhava").decode(); ex = (Path(__file__).resolve().parents[2] / "docs/data/dhama/original-extras.json").read_text()
    keys = [k for k in os.environ["PICKS"].split("|") if k] or [k for k in dict.fromkeys(re.findall(r"/media/[\w./-]+?\.(?:jpe?g|png|webp)", raw)) if k not in ex and "-w" not in k]
    print(len(keys)); n = 40 if len(keys) > 4 else 4
    for s in range(0, len(keys), n):
        cw, ch, per = (250, 370, 8) if n == 40 else (980, 1500, 2); sh = Image.new("RGB", (cw * per, ch * (n // per)), (24, 24, 24)); d = ImageDraw.Draw(sh)
        for k, u in enumerate(keys[s:s + n]):
            x, y = (k % per) * cw, (k // per) * ch
            try: im = Image.open(io.BytesIO(get("https://mahabhava.com" + u))).convert("RGB"); wh = im.size; im.thumbnail((cw - 8, ch - 30)); sh.paste(im, (x, y))
            except Exception as e: wh = str(e)[:20]
            d.text((x + 4, y + ch - 26), f"{s + k} {u.split('/')[-1][:26]}\n{wh}", fill=(230, 230, 230))
        sh.save(out / f"photos-{s // n}.jpg", quality=88)
    (out / "photos.txt").write_text("\n".join(keys))
elif os.environ["MODE"].startswith("frame"):
    import subprocess, imageio_ffmpeg
    sys.path.insert(0, str(Path(__file__).resolve().parent)); import visits_media as vm
    ff = imageio_ffmpeg.get_ffmpeg_exe(); out = Path("out"); out.mkdir(exist_ok=True)
    def grab(key, sec, to): subprocess.run([ff, "-v", "error", "-y", "-ss", str(sec), "-i", key, "-frames:v", "1", "-q:v", "1", str(to)], check=True)
    for pick in filter(None, os.environ["PICKS"].split("|")):
        name, _, rest = pick.partition("="); key, _, sec = (rest or name).partition("@"); src = Path("/tmp") / key.replace("/", "_")
        if not src.exists(): src.write_bytes(vm.s3().get_object(Bucket=vm.BUCKET, Key=key)["Body"].read())
        if os.environ["MODE"] == "frame":
            to = Path("/tmp") / f"{name}.jpg"; grab(str(src), sec, to); im = Image.open(to).convert("RGB"); b = io.BytesIO(); im.save(b, "JPEG", quality=93)
            vm.s3().put_object(Bucket=vm.BUCKET, Key=f"site/acharya/{name}.jpg", Body=b.getvalue(), ContentType="image/jpeg", CacheControl="public, max-age=31536000, immutable"); print(f"::notice::{name}: {im.size}"); continue
        sh = Image.new("RGB", (1960, 1500), (24, 24, 24)); d = ImageDraw.Draw(sh)
        for k in range(28):
            to = Path("/tmp") / f"f{k}.jpg"; t = 0.4 + k * 2
            try: to.unlink(missing_ok=True); grab(str(src), t, to); im = Image.open(to).convert("RGB")
            except Exception: break
            im.thumbnail((274, 470)); x, y = (k % 7) * 280, (k // 7) * 375 if im.height < 370 else (k // 7) * 490; sh.paste(im, (x, y)); d.text((x + 6, y + 6), f"{t}", fill=(255, 255, 255))
            im2 = Image.open(to).convert("RGB"); im2.thumbnail((540, 960)); im2.save(out / f"f{int(t * 10):04d}.jpg", quality=86)
        sh.save(out / ("frames-" + src.stem + ".jpg"), quality=86)
else:
    sys.path.insert(0, str(Path(__file__).resolve().parent)); import visits_media as vm
    for pair in filter(None, os.environ["PICKS"].split("|")):
        name, title = pair.split("=", 1); m = meta(next(iter(api(titles="File:" + title)["query"]["pages"].values())))
        im = Image.open(io.BytesIO(get(m["url"]))).convert("RGB")
        if max(im.size) > 2400: im.thumbnail((2400, 2400), Image.LANCZOS)
        b = io.BytesIO(); im.save(b, "JPEG", quality=92)
        vm.s3().put_object(Bucket=vm.BUCKET, Key=f"site/acharya/{name}.jpg", Body=b.getvalue(), ContentType="image/jpeg", CacheControl="public, max-age=31536000, immutable")
        print(f"::notice::{name}: {im.size} · {m['lic']} · {m['by']}")

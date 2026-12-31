#!/usr/bin/env python3
"""Фотоархив Шрилы Прабхупады: снимки BBT из галерей Vanimedia и свободные снимки Викисклада → своё хранилище R2.

Слово владельца 31.12.2026: BBT разрешил свои фото на mahabhava.com; «Да, через GitHub» о сборке с Vanimedia.
index — списки файлов с размерами, SHA-1 и лицензиями; pull — подлинник (sp-archive/o/), снимок без чёрной рамки
слайда (sp-archive/f/) и малый (sp-archive/t/). Снимки не дорисовываются и не перекрашиваются, срезается только рамка.
Качает бережно: два потока с паузой. Отказ сервера (403, 429 подряд) останавливает сбор, обхода нет.
"""
import concurrent.futures as cf, hashlib, io, json, os, sys, threading, time, urllib.error, urllib.parse, urllib.request
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent))
import visits_media as vm

UA = "photo-archive-bot/1.0"
OUT = Path("/tmp/foto"); OUT.mkdir(exist_ok=True)
GAL = [f"CT{n:02d}" for n in [*range(1, 56), 60]]
stop = threading.Event(); bad = [0]; lock = threading.Lock()


def get(url, tries=4):
    for a in range(tries):
        if stop.is_set(): return None
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": UA}), timeout=90) as r:
                b = r.read()
            with lock: bad[0] = 0
            return b
        except urllib.error.HTTPError as e:
            if e.code == 404: return None
            with lock:
                bad[0] += 1
                if e.code in (401, 403) and bad[0] >= 3 or bad[0] >= 12:
                    print(f"::error::сервер отказывает: {e.code} {url[:120]}; сбор остановлен", flush=True); stop.set(); return None
            wait = int(e.headers.get("Retry-After") or 0) if str(e.headers.get("Retry-After") or "0").isdigit() else 0
            time.sleep(max(wait, 15 * (a + 1)))
        except Exception as e:
            print(f"::warning::{type(e).__name__} {url[:110]}", flush=True); time.sleep(5 * (a + 1))
    return None


def api(host, **q):
    b = get(f"https://{host}/w/api.php?" + urllib.parse.urlencode({"format": "json", "formatversion": 2, **q})); time.sleep(.5)
    return json.loads(b) if b else {}


def every(host, **q):
    more = {}
    while True:
        j = api(host, **q, **more)
        if not j: return
        yield j
        more = j.get("continue") or {}
        if not more: return


def vani():
    rows = {}
    for g in GAL:
        n = 0
        for j in every("vanimedia.org", action="query", generator="images", titles=f"Images/{g}", gimlimit=50, prop="imageinfo", iiprop="url|size|sha1|timestamp"):
            for p in (j.get("query") or {}).get("pages", []):
                i = (p.get("imageinfo") or [None])[0]
                if not i: continue
                code = p["title"].split(":", 1)[1]
                rows[code] = {"g": g, "file": code, "url": i["url"], "w": i["width"], "h": i["height"], "b": i["size"], "sha": i["sha1"]}; n += 1
        print(g, n, flush=True)
    return rows


def commons():
    seen, files, todo = set(), {}, ["Category:A. C. Bhaktivedanta Swami Prabhupada"]
    while todo:
        c = todo.pop()
        if c in seen or len(seen) > 60: continue
        seen.add(c)
        for j in every("commons.wikimedia.org", action="query", list="categorymembers", cmtitle=c, cmlimit=500, cmtype="file|subcat"):
            for m in (j.get("query") or {}).get("categorymembers", []):
                if m["title"].startswith("Category:"): todo.append(m["title"])
                else: files.setdefault(m["title"], c)
    for w in ("Prabhupada", "Bhaktivedanta Swami", "Hare Krishna 1967", "Hare Krishna Schiphol 1972", "Прабхупада", "Swami Prabhupada 1974"):
        for k, j in enumerate(every("commons.wikimedia.org", action="query", list="search", srsearch=w, srnamespace=6, srlimit=100)):
            for m in (j.get("query") or {}).get("search", []): files.setdefault(m["title"], "search:" + w)
            if k > 4: break
    out, names = [], list(files)
    for i in range(0, len(names), 40):
        j = api("commons.wikimedia.org", action="query", titles="|".join(names[i:i + 40]), prop="imageinfo", iiprop="url|size|sha1|mime|extmetadata")
        for p in (j.get("query") or {}).get("pages", []):
            ii = (p.get("imageinfo") or [None])[0]
            if not ii: continue
            m = {k: (ii.get("extmetadata") or {}).get(k, {}).get("value", "") for k in ("ObjectName", "DateTimeOriginal", "Artist", "Credit", "LicenseShortName", "UsageTerms", "ImageDescription", "Permission", "Categories")}
            out.append({"file": p["title"], "from": files.get(p["title"], ""), "url": ii["url"], "page": ii.get("descriptionurl"), "mime": ii["mime"], "w": ii["width"], "h": ii["height"], "b": ii["size"], "sha": ii["sha1"], **{k: str(v)[:600] for k, v in m.items()}})
    print("категорий", len(seen), "файлов", len(out), flush=True)
    return out


def frame(im):
    """Поле внутри чёрной рамки слайда. Сторона срезается не больше чем на 14 %, и только пока полоса действительно чёрная."""
    import numpy as np
    a = np.asarray(im.convert("L"), dtype="float32"); h, w = a.shape

    def edge(lines, size):
        lim, k = int(size * .14), 0
        for i in range(lim):
            v = lines(i)
            if np.percentile(v, 70) < 26 or v.mean() < 20: k = i + 1
            elif i - k > 4: break
        return k + 3 if k else 0
    l = edge(lambda i: a[int(h * .2):int(h * .8), i], w); r = edge(lambda i: a[int(h * .2):int(h * .8), w - 1 - i], w)
    t = edge(lambda i: a[i, int(w * .2):int(w * .8)], h); b = edge(lambda i: a[h - 1 - i, int(w * .2):int(w * .8)], h)
    return l, t, w - r, h - b


def look(im):
    import numpy as np
    g = im.convert("L")
    d = np.asarray(g.resize((17, 16)), dtype="int16"); bits = (d[:, 1:] > d[:, :-1]).flatten()
    a = np.asarray(g.resize((400, max(1, int(400 * g.height / g.width)))), dtype="float32")
    lap = a[1:-1, 1:-1] * 4 - a[:-2, 1:-1] - a[2:, 1:-1] - a[1:-1, :-2] - a[1:-1, 2:]
    hx = lambda v: "".join(f"{int(''.join(map(str, v[i:i + 4].astype(int))), 2):x}" for i in range(0, len(v), 4))
    c = im.convert("RGB").resize((1, 1)).getpixel((0, 0))
    return {"hash": hx(bits), "sharp": round(float(lap.var()), 1), "mean": round(float(a.mean()), 1), "dev": round(float(a.std()), 1), "rgb": "%02x%02x%02x" % c}


def make(row, data, s3):
    from PIL import Image, ImageOps
    im = ImageOps.exif_transpose(Image.open(io.BytesIO(data))); im = im if im.mode == "L" else im.convert("RGB")
    box = frame(im) if row.get("g") else (0, 0, im.width, im.height)
    cut = im.crop(box); key = row["key"]

    def put(k, img, q):
        b = io.BytesIO(); img.save(b, "WEBP", quality=q, method=5)
        s3.put_object(Bucket=vm.BUCKET, Key=k, Body=b.getvalue(), ContentType="image/webp", CacheControl="public, max-age=31536000, immutable"); return b.tell()
    big = cut.copy(); big.thumbnail((2560, 2560), Image.LANCZOS)
    small = cut.copy(); small.thumbnail((100000, 420) if cut.width >= cut.height else (420, 100000), Image.LANCZOS)
    s3.put_object(Bucket=vm.BUCKET, Key=f"sp-archive/o/{key}.jpg", Body=data, ContentType="image/jpeg", CacheControl="public, max-age=31536000, immutable")
    row.update(box=box, fw=big.width, fh=big.height, tw=small.width, th=small.height, fb=put(f"sp-archive/f/{key}.webp", big, 84), tb=put(f"sp-archive/t/{key}.webp", small, 74), **look(cut))


def push(tag):
    print(f"сохраняю {tag}", flush=True)
    os.system(f"cd {OUT} && (test -d .git || git init -q) && git add -A && git -c user.name=bot -c user.email=bot@users.noreply.github.com commit -qm 'Фотоархив: {tag} [skip ci]' ; git push -qf \"https://x-access-token:$GH_TOKEN@github.com/$GITHUB_REPOSITORY\" HEAD:refs/heads/foto-data")


def pull(limit):
    s3 = vm.s3(); prior = {}
    try: prior = {r["key"]: r for r in json.loads(s3.get_object(Bucket=vm.BUCKET, Key="sp-archive/index.json")["Body"].read())}
    except Exception: pass
    rows = list(json.loads((OUT / "vani.json").read_text()).values())
    for r in rows: r["key"] = r["file"].rsplit(".", 1)[0].lower().replace(" ", "-")
    todo = [r for r in rows if r["key"] not in prior][:limit or None]; done = dict(prior); t0 = time.time()
    print(f"в списке {len(rows)}, уже есть {len(prior)}, беру {len(todo)}", flush=True)

    def one(r):
        if stop.is_set(): return
        d = get(r["url"]); time.sleep(.45)
        if not d: return
        if hashlib.sha1(d).hexdigest() != r["sha"]: print("::warning::не совпал SHA-1", r["file"], flush=True)
        try: make(r, d, s3); done[r["key"]] = r
        except Exception as e: print("::warning::не разобрался", r["file"], type(e).__name__, e, flush=True)

    def save():
        b = json.dumps(sorted(list(done.values()), key=lambda r: r["key"]), ensure_ascii=False, separators=(",", ":"))
        s3.put_object(Bucket=vm.BUCKET, Key="sp-archive/index.json", Body=b.encode(), ContentType="application/json")
        (OUT / "have.json").write_text(b); push(f"{len(done)} снимков")
    with cf.ThreadPoolExecutor(2) as ex:
        for n, _ in enumerate(ex.map(one, todo), 1):
            if n in (60, 400) or n % 1500 == 0: save()
            if n % 250 == 0: print(n, f"{n / (time.time() - t0):.1f}/с", flush=True)
            if time.time() - t0 > 5.2 * 3600: stop.set()
    save(); print(f"::notice::в хранилище {len(done)} из {len(rows)}", flush=True)


if __name__ == "__main__":
    mode = sys.argv[1]
    if mode == "index":
        (OUT / "vani.json").write_text(json.dumps(vani(), ensure_ascii=False)); (OUT / "commons.json").write_text(json.dumps(commons(), ensure_ascii=False, indent=0)); push("списки")
    else: pull(int(sys.argv[2]) if len(sys.argv) > 2 else 0)

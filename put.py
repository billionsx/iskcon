"""Снимки страницы TOVP в хранилище сайта: persona/tovp/. Чужих файлов не трогает. Снимки только уменьшаются и обрезаются по рамке."""
import hashlib, io, json, os, time, urllib.request
from pathlib import Path
import boto3
from PIL import Image, ImageOps
Image.MAX_IMAGE_PIXELS = None
UA = {"User-Agent": "MahabhavaSiteBuild/1.0 (https://mahabhava.com; site media build)"}
def grab(u):
    for n in range(7):
        try: return urllib.request.urlopen(urllib.request.Request(u, headers=UA), timeout=300).read()
        except Exception as e: print("retry", n, e, u[:120]); time.sleep(15 * (n + 1))
    raise SystemExit("нет " + u)
out = Path("files"); out.mkdir(exist_ok=True); cache = {}; meta = {}
for c in json.load(open("config.json")):
    if c["url"] not in cache: cache[c["url"]] = ImageOps.exif_transpose(Image.open(io.BytesIO(grab(c["url"])))).convert("RGB"); time.sleep(1.2)
    im = cache[c["url"]]; W, H = im.size
    if c.get("crop"): a, b, d, e = c["crop"]; im = im.crop((round(W * a), round(H * b), round(W * d), round(H * e)))
    if im.size[0] > 1920: im = im.resize((1920, round(im.size[1] * 1920 / im.size[0])), Image.LANCZOS)
    w0, h0 = im.size; tiny = im.resize((1, 1), Image.BOX).getpixel((0, 0))
    meta[c["name"]] = {"w": w0, "h": h0, "tone": "#%02x%02x%02x" % tiny}
    ws = [x for x in (640, 960, 1440, 1920) if x < w0] + [w0]
    if not c.get("scene"):
        ws = sorted(set([x for x in (640, 1440) if x < w0] + [w0]))
        s = min(w0, h0); q = im.crop(((w0 - s) // 2, max(0, round((h0 - s) * .3)), (w0 - s) // 2 + s, max(0, round((h0 - s) * .3)) + s)).resize((320, 320), Image.LANCZOS); q.save(out / f"{c['name']}-sq.webp", "WEBP", quality=80, method=6)
    for w in ws: (im if w == w0 else im.resize((w, round(h0 * w / w0)), Image.LANCZOS)).save(out / f"{c['name']}-{w}.webp", "WEBP", quality=84, method=6)
    print("::notice::", c["name"], w0, h0)
h = cache[[c for c in json.load(open("config.json")) if c["name"] == "look"][0]["url"]]; W, H = h.size
w = round(W * .86); hh = round(w * 630 / 1200); x = round(W * .12); y = H - hh - round(H * .02); share = h.crop((x, y, x + w, y + hh)).resize((1200, 630), Image.LANCZOS)
for l in ("en", "ru"): share.save(out / f"share-{l}.jpg", "JPEG", quality=90, optimize=True)
json.dump(meta, open("meta.json", "w"), indent=0)
TOK, ACC, B, P = os.environ["CLOUDFLARE_API_TOKEN"], os.environ["CLOUDFLARE_ACCOUNT_ID"], "mahabhava-media", "persona/tovp/"
me = json.load(urllib.request.urlopen(urllib.request.Request("https://api.cloudflare.com/client/v4/user/tokens/verify", headers={"Authorization": f"Bearer {TOK}"})))
s3 = boto3.client("s3", endpoint_url=f"https://{ACC}.r2.cloudflarestorage.com", region_name="auto", aws_access_key_id=me["result"]["id"], aws_secret_access_key=hashlib.sha256(TOK.encode()).hexdigest())
have = {o["Key"]: o["ETag"].strip('"') for pg in s3.get_paginator("list_objects_v2").paginate(Bucket=B, Prefix=P) for o in pg.get("Contents", [])}
TYPE = {".webp": "image/webp", ".jpg": "image/jpeg"}; new = 0
for f in sorted(out.iterdir()):
    b = f.read_bytes(); k = P + f.name
    if have.get(k) == hashlib.md5(b).hexdigest(): continue
    if k in have: print("::warning::другой файл уже лежит, не трогаю:", k); continue
    s3.put_object(Bucket=B, Key=k, Body=b, ContentType=TYPE[f.suffix], CacheControl="public, max-age=31536000, immutable"); new += 1
print("::notice::положено", new, "было", len(have), "всего", sum(1 for _ in out.iterdir()))

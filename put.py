"""Снимки страницы Е.С. Джаяпатаки Свами Махараджа в хранилище сайта: persona/jayapataka-swami/. Чужих файлов не трогает.
Источник: Викисклад, свободные лицензии (автор и лицензия каждого снимка названы внизу страницы). Снимки только кадрируются и уменьшаются."""
import hashlib, io, json, os, time, urllib.request
from pathlib import Path
import boto3
from PIL import Image
Image.MAX_IMAGE_PIXELS = None
SRC = json.load(open("src.json"))
# кадр в долях: слева, сверху, справа, снизу; последнее число — предел ширины
CROP = {"portrait": (170/1920, 0, 1250/1920, 1, 1920), "nmp": (120/1920, 0, 1400/1920, 1, 1920), "tirupati": (0, 0, 1, 1, 1920), "tirupati-b": (300/1920, 0, 1, 1, 1920), "gkg": (0, 0, 1, 1, 1920), "nmp-wide": (0, 0, 1, 1, 1920),
        "nmp-crowd": (0, 0, 1, 1, 1920), "darshan": (0, 0, 1, 1, 1920), "barcelona": (0, 0, 1, 1, 1920), "siliguri": (.30, 0, 1, .63, 1920), "mayapur-far": (0, 0, 1, 1, 2560), "tovp-air": (0, 0, 1, 1, 2560), "tovp-samadhi": (0, 0, 1, 1, 2560),
        "tovp-2023": (0, 0, 1, 1, 2560), "tovp-front": (0, 0, 1, .92, 2560), "milwaukee": (0, 0, 1, 1, 2560), "ganga": (0, 0, 1, 1, 2560), "kolkata": (0, 0, 1, 1, 2560), "boat": (0, 0, 1, 1, 2560)}
NAME = {"portrait": "hero"}
def grab(url):
    for n in range(6):
        try: return urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": "MahabhavaSiteBuild/1.0 (https://mahabhava.com; site media build)"}), timeout=300).read()
        except Exception as e: print("::notice::retry", n, e); time.sleep(30 * (n + 1))
    raise SystemExit("no " + url)
out = Path("files"); out.mkdir(exist_ok=True); sizes = {}
for k, (a, b, c, d, top) in CROP.items():
    im = Image.open(io.BytesIO(grab(SRC[k]))).convert("RGB"); W, H = im.size
    if k == "portrait": im.crop((0, 0, W, round(W * 630 / 1200))).resize((1200, 630), Image.LANCZOS).save(out / "share-en.jpg", "JPEG", quality=90, optimize=True); (out / "share-ru.jpg").write_bytes((out / "share-en.jpg").read_bytes())
    im = im.crop((round(W * a), round(H * b), round(W * c), round(H * d))); W, H = im.size
    if W > top: im = im.resize((top, round(H * top / W)), Image.LANCZOS); W, H = im.size
    n = NAME.get(k, k); sizes[n] = [W, H]
    for w in [x for x in (640, 960, 1440, 1920) if x < W] + [W]: (im if w == W else im.resize((w, round(H * w / W)), Image.LANCZOS)).save(out / f"{n}-{w}.webp", "WEBP", quality=86, method=6)
    time.sleep(3)
print("::notice::размеры", json.dumps(sizes))
TOK, ACC, B, P = os.environ["CLOUDFLARE_API_TOKEN"], os.environ["CLOUDFLARE_ACCOUNT_ID"], "mahabhava-media", "persona/jayapataka-swami/"
me = json.load(urllib.request.urlopen(urllib.request.Request("https://api.cloudflare.com/client/v4/user/tokens/verify", headers={"Authorization": f"Bearer {TOK}"})))
s3 = boto3.client("s3", endpoint_url=f"https://{ACC}.r2.cloudflarestorage.com", region_name="auto", aws_access_key_id=me["result"]["id"], aws_secret_access_key=hashlib.sha256(TOK.encode()).hexdigest())
have = {o["Key"]: o["ETag"].strip('"') for pg in s3.get_paginator("list_objects_v2").paginate(Bucket=B, Prefix=P) for o in pg.get("Contents", [])}
TYPE = {".webp": "image/webp", ".jpg": "image/jpeg"}
new = 0
for f in sorted(out.iterdir()):
    b = f.read_bytes(); k = P + f.name
    if have.get(k) == hashlib.md5(b).hexdigest(): continue
    if k in have: print("::warning::другой файл уже лежит, не трогаю:", k); continue
    s3.put_object(Bucket=B, Key=k, Body=b, ContentType=TYPE[f.suffix], CacheControl="public, max-age=31536000, immutable"); new += 1
print("::notice::положено", new, "было", len(have), "всего", sum(1 for _ in out.iterdir()))
bad = []
for u in [f"/media/{P}{f.name}" for f in sorted(out.iterdir())]:
    try:
        r = urllib.request.urlopen(urllib.request.Request("https://mahabhava.com" + u, headers={"User-Agent": "Mozilla/5.0", "Range": "bytes=0-99"}), timeout=60)
        if r.status not in (200, 206): bad.append((u, r.status))
    except Exception as e: bad.append((u, str(e)))
print("::notice::не открылись на сайте:", bad or "нет таких")
if bad: raise SystemExit(1)

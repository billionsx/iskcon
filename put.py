"""Снимки страницы личности ramananda-raya в хранилище сайта: persona/ramananda-raya/. Чужих файлов не трогает.
Источник: подлинный снимок Махабхава Дхамы, уже стоящий на сайте. Он только уменьшается и обрезается по рамке, лицо и образ не меняются."""
import hashlib, io, json, os, urllib.request
from pathlib import Path
import boto3
from PIL import Image
SRC = "https://mahabhava.com/media/site/e00272339d886fd7e3ce.jpeg"
raw = urllib.request.urlopen(urllib.request.Request(SRC, headers={"User-Agent": "Mozilla/5.0"}), timeout=120).read()
im = Image.open(io.BytesIO(raw)).convert("RGB"); W, H = im.size; print("::notice::источник", W, H); assert (W, H) == (1680, 1013), (W, H)
out = Path("files"); out.mkdir(exist_ok=True)
for w in (640, 960, 1440, 1680):
    (im if w == W else im.resize((w, round(H * w / W)), Image.LANCZOS)).save(out / f"hero-{w}.webp", "WEBP", quality=88, method=6)
h = round(W * 630 / 1200); top = round((H - h) * 0.42); share = im.crop((0, top, W, top + h)).resize((1200, 630), Image.LANCZOS)
for l in ("en", "ru"): share.save(out / f"share-{l}.jpg", "JPEG", quality=90, optimize=True)
card = Image.open(io.BytesIO(urllib.request.urlopen(urllib.request.Request("https://mahabhava.com/who/ramananda.webp", headers={"User-Agent": "Mozilla/5.0"}), timeout=120).read())).convert("RGB"); print("::notice::карточка", card.size); assert card.size == (744, 784), card.size
card.save(out / "card-744.webp", "WEBP", quality=90, method=6); card.resize((640, round(784 * 640 / 744)), Image.LANCZOS).save(out / "card-640.webp", "WEBP", quality=88, method=6)
sv = Image.open(io.BytesIO(urllib.request.urlopen(urllib.request.Request("https://mahabhava.com/who/svarupa.webp", headers={"User-Agent": "Mozilla/5.0"}), timeout=120).read())).convert("RGB"); print("::notice::svarupa", sv.size)
sv.save(out / f"svarupa-{sv.size[0]}.webp", "WEBP", quality=90, method=6); sv.resize((640, round(sv.size[1] * 640 / sv.size[0])), Image.LANCZOS).save(out / "svarupa-640.webp", "WEBP", quality=88, method=6)
PLACES = {"godavari": "https://upload.wikimedia.org/wikipedia/commons/d/dc/Sunset_view_of_Godavari_river_from_Rajahmundry.jpg", "puri-temple": "https://upload.wikimedia.org/wikipedia/commons/7/7b/Jagannath_Temple%2C_Puri_04.jpg", "puri-shore": "https://upload.wikimedia.org/wikipedia/commons/9/9f/Puri_Sea_Beach_in_Puri%2C_Orissa_01.jpg", "remuna": "https://upload.wikimedia.org/wikipedia/commons/b/b4/Khirachora_Gopinath_Temple%2C_Remuna%2C_Balasore%2C_Odisha_8.jpg"}
for name, url in PLACES.items():
    ph = Image.open(io.BytesIO(urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": "MahabhavaSiteBuild/1.0 (site media build)"}), timeout=300).read())).convert("RGB")
    h1920 = round(ph.size[1] * 1920 / ph.size[0]); print("::notice::" + name, ph.size, "->", (1920, h1920))
    for w in (640, 960, 1440, 1920): ph.resize((w, round(ph.size[1] * w / ph.size[0])), Image.LANCZOS).save(out / f"{name}-{w}.webp", "WEBP", quality=86, method=6)
TOK, ACC, B, P = os.environ["CLOUDFLARE_API_TOKEN"], os.environ["CLOUDFLARE_ACCOUNT_ID"], "mahabhava-media", "persona/ramananda-raya/"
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

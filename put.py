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
PLACES = {"godavari-c": ("https://commons.wikimedia.org/wiki/Special:FilePath/Papikondalu%20%26%20Godavari%2002.jpg?width=1920", .40, .96), "puri-temple-c": ("https://commons.wikimedia.org/wiki/Special:FilePath/A%20panoramic%20view%20of%20Jagannath%20temple%2C%20Puri.jpg?width=1920", .24, .92), "puri-shore-c": ("https://commons.wikimedia.org/wiki/Special:FilePath/Sunrise%20at%20Puri%20beach.jpg?width=1920", .10, .90)}
import time
def grab(url):
    for n in range(6):
        try: return urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": "MahabhavaSiteBuild/1.0 (https://mahabhava.com; site media build)"}), timeout=300).read()
        except Exception as e: print("::notice::retry", n, e); time.sleep(30 * (n + 1))
    raise SystemExit("no " + url)
for name, (url, top, bot) in PLACES.items():
    ph = Image.open(io.BytesIO(grab(url))).convert("RGB"); assert ph.size[0] == 1920, ph.size
    ph = ph.crop((0, round(ph.size[1] * top), 1920, round(ph.size[1] * bot))); print("::notice::" + name, ph.size)
    for w in (640, 960, 1440, 1920): (ph if w == 1920 else ph.resize((w, round(ph.size[1] * w / 1920)), Image.LANCZOS)).save(out / f"{name}-{w}.webp", "WEBP", quality=86, method=6)
    time.sleep(5)
# Картины из книг Шрилы Прабхупады: страницы первого издания «Шри Чайтанья-чаритамриты» (1975, «Бхактиведанта Бук Траст»).
# Картина берётся из книги как есть, без перерисовки и увеличения: только уменьшение под ширину экрана.
import fitz
BOOKS = {"mad3": ("https://prabhupadabooks.com/pdf/CC1974/mad3.pdf", [1, 11, 12, 13, 21, 22, 23, 24, 29, 30, 31, 32]), "ant5": ("https://prabhupadabooks.com/pdf/CC1974/ant5.pdf", [29, 30, 31, 32])}
for book, (url, pages) in BOOKS.items():
    doc = fitz.open(stream=grab(url), filetype="pdf"); print("::notice::" + book, "страниц", doc.page_count)
    for n in pages:
        pg = doc[n - 1]; imgs = sorted(pg.get_images(full=True), key=lambda i: -(i[2] * i[3]))
        if not imgs or imgs[0][2] < 800: print("::notice::" + book, n, "нет большой картины", [(i[2], i[3]) for i in imgs[:3]]); continue
        pix = fitz.Pixmap(doc, imgs[0][0])
        if pix.n - pix.alpha >= 4: pix = fitz.Pixmap(fitz.csRGB, pix)
        ph = Image.open(io.BytesIO(pix.tobytes("png"))).convert("RGB"); print("::notice::" + f"plate-{book}-p{n}", ph.size, "картин на странице", len(imgs))
        for w in (640, 960, 1440, 1920):
            if w > ph.size[0] and w != 640: continue
            (ph if w >= ph.size[0] else ph.resize((w, round(ph.size[1] * w / ph.size[0])), Image.LANCZOS)).save(out / f"plate-{book}-p{n}-{w}.webp", "WEBP", quality=88, method=6)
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

"""Снимки и видео страницы Праудха Майи Деви в хранилище сайта: persona/praudha-maya/. Чужих файлов не трогает."""
import hashlib, json, mimetypes, os, urllib.request
from pathlib import Path
import boto3
TOK, ACC, B, P = os.environ["CLOUDFLARE_API_TOKEN"], os.environ["CLOUDFLARE_ACCOUNT_ID"], "mahabhava-media", "persona/praudha-maya/"
me = json.load(urllib.request.urlopen(urllib.request.Request("https://api.cloudflare.com/client/v4/user/tokens/verify", headers={"Authorization": f"Bearer {TOK}"})))
s3 = boto3.client("s3", endpoint_url=f"https://{ACC}.r2.cloudflarestorage.com", region_name="auto", aws_access_key_id=me["result"]["id"], aws_secret_access_key=hashlib.sha256(TOK.encode()).hexdigest())
have = {o["Key"]: o["ETag"].strip('"') for pg in s3.get_paginator("list_objects_v2").paginate(Bucket=B, Prefix=P) for o in pg.get("Contents", [])}
TYPE = {".webp": "image/webp", ".mp4": "video/mp4", ".m4a": "audio/mp4", ".png": "image/png", ".jpg": "image/jpeg"}
new = 0
for f in sorted(Path("files").iterdir()):
    b = f.read_bytes(); k = P + f.name
    if have.get(k) == hashlib.md5(b).hexdigest(): continue
    if k in have: print("::warning::другой файл уже лежит, не трогаю:", k); continue
    s3.put_object(Bucket=B, Key=k, Body=b, ContentType=TYPE[f.suffix], CacheControl="public, max-age=31536000, immutable"); new += 1
print("::notice::положено", new, "было", len(have), "всего", sum(1 for _ in Path("files").iterdir()))
bad = []
for u in [f"/media/{P}{f.name}" for f in sorted(Path("files").iterdir())] + [f"/media/chronicle/ig-{c}.mp4" for c in "DhPRzD7JcT1 DhPUuChsCk5 DhPVNleB2PY DhQczcsvdWm DhSI1LWTSMc DhUN6UCBrCR DhW7wrlPpKQ DhbBXCGBa_4 DhcwESmh_Aa".split()]:
    try:
        r = urllib.request.urlopen(urllib.request.Request("https://mahabhava.com" + u, headers={"User-Agent": "Mozilla/5.0", "Range": "bytes=0-99"}), timeout=60)
        if r.status not in (200, 206): bad.append((u, r.status))
    except Exception as e: bad.append((u, str(e)))
print("::notice::не открылись на сайте:", bad or "нет таких")

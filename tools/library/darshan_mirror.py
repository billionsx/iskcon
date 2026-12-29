#!/usr/bin/env python3
"""Копии кадров ежедневного даршана в своём хранилище R2.

Храм со временем снимает альбомы у себя — ссылка из таблицы darshan начинает отвечать 404,
и пост в ленте пустел. Здесь каждый кадр последних дней скачивается с сайта храма, ужимается
до 1600 px по длинной стороне и кладётся под ключ darshan/<sha1 адреса>.jpg. Прокси /api/img
берёт копию, только когда источник кадр не отдал. Таблица darshan не меняется.

DAYS — сколько последних дней проверять (по умолчанию 14)."""
import hashlib, io, os, sys, urllib.request, urllib.parse, urllib.error, datetime, json
sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", "dhama"))
import visits_media as vm
from PIL import Image, ImageOps

DAYS = int(os.environ.get("DAYS", "14"))
PREFIX = "darshan/"
since = (datetime.date.today() - datetime.timedelta(days=DAYS)).isoformat()
rows = vm.d1("SELECT id, date, temple_slug, images_json FROM darshan WHERE date >= ?1 ORDER BY date DESC", (since,))
s3 = vm.s3()
have, tok = set(), None
while True:
    kw = {"Bucket": vm.BUCKET, "Prefix": PREFIX, **({"ContinuationToken": tok} if tok else {})}
    r = s3.list_objects_v2(**kw)
    have |= {o["Key"] for o in r.get("Contents", [])}
    if not r.get("IsTruncated"): break
    tok = r["NextContinuationToken"]

put = gone = kept = 0
for row in rows:
    try: imgs = [u for u in json.loads(row["images_json"] or "[]") if isinstance(u, str) and u.startswith("https://")]
    except Exception: imgs = []
    for u in imgs:
        key = PREFIX + hashlib.sha1(u.encode()).hexdigest() + ".jpg"
        if key in have: kept += 1; continue
        host = urllib.parse.urlsplit(u).netloc
        rq = urllib.request.Request(u, headers={"User-Agent": "Mozilla/5.0 (compatible; iskcon-one-love/1.0)", "Referer": f"https://{host}/", "Accept": "image/*,*/*"})
        try:
            with urllib.request.urlopen(rq, timeout=60) as resp: raw = resp.read()
            im = ImageOps.exif_transpose(Image.open(io.BytesIO(raw))).convert("RGB")
            im.thumbnail((1600, 1600), Image.LANCZOS)
            buf = io.BytesIO(); im.save(buf, "JPEG", quality=84, progressive=True)
        except urllib.error.HTTPError as e:
            gone += 1; print(f"  источник снял кадр: {row['date']} {row['temple_slug']} — {e.code} {e.read()[:80]!r}", flush=True); continue
        except Exception as e:
            gone += 1; print(f"  нет кадра: {row['date']} {row['temple_slug']} — {str(e)[:60]}", flush=True); continue
        s3.put_object(Bucket=vm.BUCKET, Key=key, Body=buf.getvalue(), ContentType="image/jpeg", CacheControl="public, max-age=31536000, immutable")
        have.add(key); put += 1
print(f"::notice::копии даршана: положено {put}, уже было {kept}, источник не отдал {gone}; постов за {DAYS} дн.: {len(rows)}")

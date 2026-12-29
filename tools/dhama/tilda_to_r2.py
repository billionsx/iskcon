#!/usr/bin/env python3
"""Снимки перенесённых страниц: с сервера Тильды — в своё хранилище (R2).

Решение основателя 24.12.2026: «Конечно, не с сервера Тильды нужно делать». Скрипт берёт все
адреса tildacdn из content_blocks.image и content_items.hero_image, кладёт файл в корзину
mahabhava-media под ключом site/<sha1>.<расширение> и переписывает адрес в базе на /media/site/…
Идемпотентен: уже перенесённое не качает, уже переписанное не трогает.

Env: CLOUDFLARE_API_TOKEN, CLOUDFLARE_ACCOUNT_ID, D1_DATABASE_ID · LIMIT (сколько адресов за запуск) · DRY=1
"""
import hashlib, os, sys, urllib.request, urllib.error
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import visits_media as vm   # клиент R2 и доступ к D1 — те же, что у гостей Дхамы

PREFIX = "site/"
CT = {"jpg": "image/jpeg", "jpeg": "image/jpeg", "png": "image/png", "webp": "image/webp", "gif": "image/gif", "avif": "image/avif"}


def key_of(url):
    ext = url.split("?")[0].rsplit(".", 1)[-1].lower()
    if ext not in CT: ext = "jpg"
    return hashlib.sha1(url.encode()).hexdigest()[:20] + "." + ext


def grab(url):
    rq = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0"})
    try:
        with urllib.request.urlopen(rq, timeout=90) as r: return r.read()
    except urllib.error.HTTPError as e:
        print(f"::warning::{e.code} {url} {e.read().decode(errors='replace')[:80]}", flush=True); return None
    except Exception as e:
        print(f"::warning::{url}: {e}", flush=True); return None


def main():
    urls = [r["u"] for r in vm.d1("SELECT DISTINCT image AS u FROM content_blocks WHERE image LIKE '%tildacdn%'")]
    urls += [r["u"] for r in vm.d1("SELECT DISTINCT hero_image AS u FROM content_items WHERE hero_image LIKE '%tildacdn%'")]
    urls = sorted(u for u in set(urls) if not u.split('?')[0].lower().endswith('.svg'))   # svg сайт из хранилища не отдаёт
    lim = int(os.environ.get("LIMIT") or 0)
    print(f"::notice::адресов Тильды в базе: {len(urls)}", flush=True)
    if lim: urls = urls[:lim]
    if os.environ.get("DRY"): print("\n".join(urls[:20])); return
    s3 = vm.s3()
    have, tok = set(), None
    while True:
        r = s3.list_objects_v2(Bucket=vm.BUCKET, Prefix=PREFIX, **({"ContinuationToken": tok} if tok else {}))
        have |= {o["Key"] for o in r.get("Contents", [])}
        if not r.get("IsTruncated"): break
        tok = r["NextContinuationToken"]

    def move(url):
        k = PREFIX + key_of(url)
        if k not in have:
            data = grab(url)
            if not data or len(data) < 200: return None
            s3.put_object(Bucket=vm.BUCKET, Key=k, Body=data, ContentType=CT[k.rsplit(".", 1)[-1]], CacheControl="public, max-age=31536000, immutable")
        return url, "/media/" + k

    with ThreadPoolExecutor(max_workers=8) as ex: moved = [m for m in ex.map(move, urls) if m]
    print(f"::notice::в хранилище: {len(moved)} из {len(urls)}", flush=True)
    for n, (old, new) in enumerate(moved, 1):
        vm.d1("UPDATE content_blocks SET image = ? WHERE image = ?", (new, old))
        vm.d1("UPDATE content_items SET hero_image = ? WHERE hero_image = ?", (new, old))
        if n % 100 == 0: print(f"переписано адресов: {n}", flush=True)
    left = vm.d1("SELECT (SELECT COUNT(*) FROM content_blocks WHERE image LIKE '%tildacdn%') AS b, (SELECT COUNT(*) FROM content_items WHERE hero_image LIKE '%tildacdn%') AS h")[0]
    print(f"::notice::осталось на Тильде: блоков {left['b']}, обложек {left['h']}", flush=True)


if __name__ == "__main__":
    main()

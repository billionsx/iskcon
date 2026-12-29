#!/usr/bin/env python3
"""Файлы каждой сборки остаются в хранилище R2 (web/assets/): прежние имена не пропадают при выпуске.

Зачем: пока Cloudflare переводит сайт на новую версию, около минуты отвечают обе. Страница приходит от одной, а её файл кода просят у другой,
где его нет, и экран пустой (29.12.2026, 16:33 UTC). То же у вкладки, открытой до выпуска. Поэтому файлы новой сборки кладутся сюда ДО выкладки,
а worker.ts берёт отсюда всё, чего нет в его собственной сборке. Имя несёт отпечаток содержимого, поэтому дважды один файл не пишется.
Запуск: python3 tools/web/keep_assets.py apps/web/dist/assets
"""
import mimetypes, sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "dhama"))
import visits_media as vm

PREFIX = "web/assets/"
KIND = {".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".woff2": "font/woff2", ".svg": "image/svg+xml", ".webp": "image/webp", ".avif": "image/avif", ".json": "application/json"}

s3, have, tok = vm.s3(), set(), None
while True:
    r = s3.list_objects_v2(Bucket=vm.BUCKET, Prefix=PREFIX, **({"ContinuationToken": tok} if tok else {}))
    have |= {o["Key"][len(PREFIX):] for o in r.get("Contents", [])}
    if not r.get("IsTruncated"): break
    tok = r["NextContinuationToken"]
files = [f for f in Path(sys.argv[1]).iterdir() if f.is_file()]
new = [f for f in files if f.name not in have]
put = lambda f: s3.put_object(Bucket=vm.BUCKET, Key=PREFIX + f.name, Body=f.read_bytes(), ContentType=KIND.get(f.suffix) or mimetypes.guess_type(f.name)[0] or "application/octet-stream", CacheControl="public, max-age=31536000, immutable")
with ThreadPoolExecutor(16) as ex: list(ex.map(put, new))
print(f"::notice::файлов сборки {len(files)}, новых в хранилище {len(new)}, всего хранится {len(have) + len(new)}")
sys.exit(0 if files else 1)

#!/usr/bin/env python3
"""Книги двух ачарьев → хранилище сайта: тексты library/app/<книга>/<язык>/<сборка>/ и обложки library/raw/covers/<язык>/<книга>.jpg.
Кладёт только книги из data/acharya. Сборку, которая уже лежит, не трогает, ничего не удаляет.
  python tools/library/plain.py --out out && python tools/library/plain_store.py out
"""
import hashlib, json, sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
REPO = Path(__file__).resolve().parents[2]; sys.path.insert(0, str(REPO / "tools/dhama"))
def main(out):
    import visits_media as vm
    s3, b = vm.s3(), vm.BUCKET; mine = {f.stem.split(".")[0] for f in (REPO / "data/acharya").glob("*.??.txt")}
    def keys(prefix):
        have, tok = {}, None
        while True:
            r = s3.list_objects_v2(Bucket=b, Prefix=prefix, **({"ContinuationToken": tok} if tok else {})); have.update({o["Key"]: o["ETag"].strip('"') for o in r.get("Contents", [])})
            if not r.get("IsTruncated"): return have
            tok = r["NextContinuationToken"]
    new = 0
    for work in sorted(mine):
        have = keys(f"library/app/{work}/"); todo = [(f, "library/app/" + str(f.relative_to(out))) for f in sorted((out / work).rglob("*.json"))]; assert todo, work
        todo = [(f, k) for f, k in todo if k not in have]
        with ThreadPoolExecutor(8) as p: list(p.map(lambda x: s3.put_object(Bucket=b, Key=x[1], Body=x[0].read_bytes(), ContentType="application/json; charset=utf-8", CacheControl="public, max-age=31536000, immutable"), todo))
        c = (REPO / f"data/acharya/covers/{work}.jpg").read_bytes(); n = 0
        for l in ("en", "ru"):
            k = f"library/raw/covers/{l}/{work}.jpg"
            if keys(k).get(k) != hashlib.md5(c).hexdigest(): s3.put_object(Bucket=b, Key=k, Body=c, ContentType="image/jpeg"); n += 1
        left = {k for _, k in todo} - set(keys(f"library/app/{work}/")); assert not left, (work, len(left)); new += len(todo) + n
        print(f"::notice::{work}: положено файлов {len(todo)}, обложек {n}, уже было {len(have)}")
    return new
if __name__ == "__main__": main(Path(sys.argv[1]))

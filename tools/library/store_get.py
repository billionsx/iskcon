#!/usr/bin/env python3
"""Открытые сборки книг и обложки из хранилища в папку: для проверки библиотеки до выпуска (.github/workflows/library-check.yml).
   python3 tools/library/store_get.py <папка>"""
import json, sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
REPO = Path(__file__).resolve().parents[2]; sys.path.insert(0, str(REPO / "tools/dhama")); import visits_media as vm
s3, b, out = vm.s3(), vm.BUCKET, Path(sys.argv[1]); ready = json.loads((REPO / "apps/web/src/library/ready.json").read_text())
def keys(prefix):
    tok = None
    while True:
        r = s3.list_objects_v2(Bucket=b, Prefix=prefix, **({"ContinuationToken": tok} if tok else {}))
        yield from (o["Key"] for o in r.get("Contents", []))
        if not r.get("IsTruncated"): return
        tok = r["NextContinuationToken"]
def save(job):
    key, to = job; f = out / to; f.parent.mkdir(parents=True, exist_ok=True); f.write_bytes(s3.get_object(Bucket=b, Key=key)["Body"].read())
jobs = [(k, k) for l, bs in ready.items() for i, r in bs.items() if r["words"] < 400_000 for k in keys(f"library/app/{i}/{l}/{r['rev']}/")] + [(k, k.replace("library/raw/covers/", "library/covers/")) for k in keys("library/raw/covers/")]
with ThreadPoolExecutor(32) as ex: list(ex.map(save, jobs))
print("файлов", len(jobs))

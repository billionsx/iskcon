#!/usr/bin/env python3
"""Образы для карточек: отобранные куратором файлы Викисклада → своё хранилище (R2).

Вход — docs/entity-registry/audit/images/commons-keep.json (общественное достояние и CC BY / CC BY-SA;
автор и лицензия записаны рядом и выводятся на карточке). Файл берётся шириной до 1600 px и кладётся
в personalities/commons/<id>.jpg. В базу не пишет; показ включается картой в коде приложения.
Env: как у visits_media.py.
"""
import json, os, sys, time, urllib.error, urllib.parse, urllib.request
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "dhama"))
import visits_media as vm

UA = "MahabhavaLibraryBot/1.0 (https://mahabhava.com; ceo@billionsx.com)"
KEEP = json.loads((vm.ROOT / "docs" / "entity-registry" / "audit" / "images" / (os.environ.get("FILE") or "commons-keep.json")).read_text(encoding="utf-8"))


def get(url, raw=False):
    for attempt in range(4):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": UA}), timeout=90) as r:
                b = r.read(); return b if raw else json.loads(b.decode("utf-8"))
        except urllib.error.HTTPError as e:
            body = e.read()[:160]
            if e.code in (429, 503) and attempt < 3: time.sleep(6 * (attempt + 1)); continue
            print(f"::warning::{e.code} {url[:110]} {body!r}", flush=True); return None
        except Exception as e:
            if attempt < 3: time.sleep(4); continue
            print(f"::warning::{type(e).__name__} {url[:110]}", flush=True); return None


s3 = vm.s3(); ok = 0
for k in KEEP:
    t = urllib.parse.quote("File:" + k["file"])
    info = get(f"https://commons.wikimedia.org/w/api.php?action=query&titles={t}&prop=imageinfo&iiprop=url|mime&iiurlwidth=1600&format=json")
    ii = next((pg["imageinfo"][0] for pg in ((info or {}).get("query") or {}).get("pages", {}).values() if pg.get("imageinfo")), None)
    if not ii: print(f"::warning::нет файла: {k['id']}", flush=True); continue
    src = ii.get("thumburl") or ii.get("url")
    data = get(src, raw=True)
    if not data or len(data) < 8000: print(f"::warning::пусто: {k['id']}", flush=True); continue
    mime = "image/png" if data[:8] == b"\x89PNG\r\n\x1a\n" else "image/jpeg"
    s3.put_object(Bucket=vm.BUCKET, Key=f"personalities/commons/{k['id']}.jpg", Body=data, ContentType=mime, CacheControl="public, max-age=31536000")
    ok += 1; time.sleep(0.4)
print(f"::notice::в хранилище: {ok} из {len(KEEP)}", flush=True)

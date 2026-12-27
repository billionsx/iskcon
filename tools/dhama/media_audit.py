#!/usr/bin/env python3
"""Ревизия медиа презентации: что лежит в хранилище и каким уходит на экран.

Для каждого файла страницы /mahabhava: вес, размер в пикселях, у видео и звука — кодек, поток, длительность,
стоит ли указатель (moov) в начале. Плюс листы миниатюр с именами файлов — посмотреть глазами.
Итог складывается в OUT (audit.json, blocks.json, sheet-*.jpg). Ничего не меняет.
"""
import io, json, os, re, subprocess, sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent))
import visits_media as vm
from PIL import Image, ImageDraw, ImageFont, ImageOps

OUT = Path(os.environ.get("OUT", "/tmp/audit")); OUT.mkdir(parents=True, exist_ok=True)
SLUG = "/mahabhava"
rows = vm.d1("SELECT ord, kind, text, image FROM content_blocks WHERE slug = ? ORDER BY ord", (SLUG,))
(OUT / "blocks.json").write_text(json.dumps(rows, ensure_ascii=False), encoding="utf-8")
ppl = vm.d1("SELECT slug, title, hero_image FROM content_items WHERE hero_image IS NOT NULL AND (slug LIKE '%prabhupad%' OR slug LIKE '%bhaktivinod%' OR slug LIKE '%bhaktisiddh%' OR title LIKE '%Прабхупад%' OR title LIKE '%Бхактивинод%' OR title LIKE '%Бхактисиддх%')")
(OUT / "people.json").write_text(json.dumps(ppl, ensure_ascii=False), encoding="utf-8")
s3 = vm.s3(); size = {}
for page in s3.get_paginator("list_objects_v2").paginate(Bucket=vm.BUCKET):
    for o in page.get("Contents", []): size[o["Key"]] = o["Size"]
(OUT / "bucket.json").write_text(json.dumps(size), encoding="utf-8")
refs = []   # [ключ, где стоит]
for r in rows:
    for m in re.findall(r"/media/([^\"'\s\\)]+)", (r["image"] or "") + " " + (r["text"] or "")): refs.append((m, r["kind"]))
for p in ppl:
    m = re.match(r"/media/(.+)", p["hero_image"] or "")
    if m: refs.append((m.group(1), "person"))
seen, keys = set(), []
for k, w in refs:
    if k not in seen: seen.add(k); keys.append((k, w))


def url(k): return s3.generate_presigned_url("get_object", Params={"Bucket": vm.BUCKET, "Key": k}, ExpiresIn=7200)


def look(kw):
    k, where = kw; row = {"key": k, "where": where, "size": size.get(k)}; pic = None
    try:
        ext = k.rsplit(".", 1)[-1].lower()
        if size.get(k) is None: row["missing"] = True
        elif ext in ("jpg", "jpeg", "png", "webp", "gif", "avif"):
            im = Image.open(io.BytesIO(s3.get_object(Bucket=vm.BUCKET, Key=k)["Body"].read())); im = ImageOps.exif_transpose(im)
            row["w"], row["h"] = im.size; pic = im.convert("RGB")
        else:
            head = s3.get_object(Bucket=vm.BUCKET, Key=k, Range="bytes=0-262143")["Body"].read()
            if ext in ("mp4", "m4a", "mov"): row["faststart"] = b"moov" in head
            j = json.loads(subprocess.run(["ffprobe", "-v", "error", "-show_streams", "-show_format", "-of", "json", url(k)], capture_output=True, text=True, timeout=120).stdout or "{}")
            f = j.get("format", {}); row["dur"] = float(f.get("duration") or 0); row["kbps"] = int(f.get("bit_rate") or 0) // 1000
            for st in j.get("streams", []):
                if st["codec_type"] == "video": row.update(vcodec=st["codec_name"], w=st.get("width"), h=st.get("height"), rot=(st.get("side_data_list") or [{}])[0].get("rotation"))
                if st["codec_type"] == "audio": row.update(acodec=st["codec_name"], akbps=int(st.get("bit_rate") or 0) // 1000)
            if row.get("vcodec"):
                tiles = []
                for part in (0.12, 0.5, 0.85):
                    b = subprocess.run(["ffmpeg", "-loglevel", "error", "-ss", f"{row['dur'] * part:.2f}", "-i", url(k), "-frames:v", "1", "-vf", "scale=-2:300", "-f", "image2pipe", "-c:v", "mjpeg", "-"], capture_output=True, timeout=120).stdout
                    if b: tiles.append(Image.open(io.BytesIO(b)).convert("RGB"))
                if tiles:
                    pic = Image.new("RGB", (sum(t.width for t in tiles), 300)); x = 0
                    for t in tiles: pic.paste(t, (x, 0)); x += t.width
    except Exception as e: row["err"] = f"{type(e).__name__}: {e}"[:200]
    if pic is not None: pic.thumbnail((330, 250))
    return row, pic


font = ImageFont.load_default(12); out = []; by = {}
with ThreadPoolExecutor(6) as ex:
    for row, pic in ex.map(look, keys):
        out.append(row)
        if pic is not None: by.setdefault(("v-" if row.get("vcodec") else "") + row["where"], []).append((row, pic))
(OUT / "audit.json").write_text(json.dumps(out, ensure_ascii=False), encoding="utf-8")
W, H, C, R = 340, 290, 5, 5
for name, cells in by.items():
    for n in range(0, len(cells), C * R):
        sh = Image.new("RGB", (W * C, H * R), (24, 24, 24)); d = ImageDraw.Draw(sh)
        for i, (row, pic) in enumerate(cells[n:n + C * R]):
            x, y = (i % C) * W, (i // C) * H
            sh.paste(pic, (x + (W - pic.width) // 2, y + 4))
            d.text((x + 6, y + 258), f"{n + i} {row['key'].split('/')[-1][:38]}\n{row.get('w')}x{row.get('h')} {(row['size'] or 0) // 1024}K {int(row.get('dur') or 0)}s", fill=(255, 255, 255), font=font)
        sh.save(OUT / f"sheet-{name}-{n // (C * R):02d}.jpg", quality=80)
print(f"::notice::файлов {len(out)}, листов {len(list(OUT.glob('sheet-*')))}", flush=True)

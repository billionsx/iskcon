#!/usr/bin/env python3
"""Фотографии главной страницы iskcone.com: отобраны владельцем (28.12.2026: «Фото тоже там отобранные хорошие»).

view — скачать все в полном размере, сложить уменьшенные копии листами и размеры: выбрать, что встанет в презентацию.
put папка/имя@ширина=адрес … — WebP нужной ширины; put имя=адрес … — положить выбранные оригиналы в своё хранилище (/media/site/…), без ссылок на чужой сервер.
"""
if __package__:
    from .source_http import read_source
else:
    from source_http import read_source

import io, json, re, sys, urllib.request
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

SRC = Path("docs/data/dhama/source-iskcone-main.html")
RX = re.compile(r"https://(?:static|thb|optim)\.tildacdn\.\w+/[^\"')\s\\&]+\.(?:jpe?g|png|webp|JPE?G)")


def grab(u):
    if u.startswith("frame:"):   # кадр собственного ролика: frame:/media/…mp4,секунда
        import subprocess; src, sec = u[6:].split(","); return subprocess.run(["ffmpeg", "-v", "error", "-ss", sec, "-i", "https://mahabhava.com" + src, "-frames:v", "1", "-f", "image2pipe", "-c:v", "png", "-"], capture_output=True).stdout or None
    if u.startswith("/media/"): u = "https://mahabhava.com" + u
    try:
        raw = read_source(urllib.request.Request(u, headers={"User-Agent": "Mozilla/5.0"}), timeout=90, operation="Фото главной")
        return raw
    except urllib.error.HTTPError:
        return None
    except Exception as e:
        print("::warning::", u, e); return None


def view(out):
    from PIL import Image, ImageDraw, ImageOps
    out.mkdir(parents=True, exist_ok=True); urls = []
    for u in RX.findall(SRC.read_text(errors="replace")):
        if "thb.tildacdn" in u or "/js/" in u or "/css/" in u: continue
        if u not in urls: urls.append(u)
    with ThreadPoolExecutor(8) as ex: got = list(ex.map(grab, urls))
    rows = []
    for u, d in zip(urls, got):
        if not d: continue
        try: im = ImageOps.exif_transpose(Image.open(io.BytesIO(d))).convert("RGB")
        except Exception: continue
        rows.append({"n": len(rows), "u": u, "w": im.width, "h": im.height, "kb": len(d) // 1024}); im.thumbnail((420, 420)); rows[-1]["im"] = im
    for s in range(0, len(rows), 24):
        sh = Image.new("RGB", (6 * 430, 4 * 450), (40, 40, 40)); dr = ImageDraw.Draw(sh)
        for k, r in enumerate(rows[s:s + 24]):
            x, y = (k % 6) * 430 + 5, (k // 6) * 450 + 5; sh.paste(r["im"], (x, y + 18)); dr.text((x, y), f"{r['n']}  {r['w']}x{r['h']}  {r['kb']}k", fill=(255, 255, 255))
        sh.save(out / f"sheet-{s // 24}.jpg", quality=84)
    (out / "list.json").write_text(json.dumps([{k: v for k, v in r.items() if k != "im"} for r in rows], ensure_ascii=False, indent=0)); print("снимков", len(rows))


def put(pairs):
    sys.path.insert(0, str(Path(__file__).resolve().parent)); import visits_media as vm
    from PIL import Image, ImageOps
    s3 = vm.s3()
    for p in pairs:
        name, u = p.split("=", 1); u, _, box = u.partition("#"); d = grab(u)   # адрес#слева,сверху,справа,снизу — часть снимка
        if not d: raise SystemExit(f"нет снимка {u}")
        im = ImageOps.exif_transpose(Image.open(io.BytesIO(d))).convert("RGB"); b = io.BytesIO()
        if box: im = im.crop(tuple(map(int, box.split(","))))
        w = im.width
        if "/" in name:   # свой раздел хранилища: ширина под место на странице, больше исходной не бывает
            key, _, most = name.partition("@"); k = min(1, int(most or w) / w); im = im.resize((round(w * k), round(im.height * k)), Image.LANCZOS) if k < 1 else im; im.save(b, "WEBP", quality=86, method=6)
            s3.put_object(Bucket=vm.BUCKET, Key=f"{key}.webp", Body=b.getvalue(), ContentType="image/webp", CacheControl="public, max-age=31536000, immutable"); print(f"/media/{key}.webp", im.size, "было", w, len(b.getvalue()) // 1024, "КБ"); continue
        if max(im.size) > 2880: im.thumbnail((2880, 2880), Image.LANCZOS)
        im.save(b, "JPEG", quality=90, progressive=True, optimize=True)
        s3.put_object(Bucket=vm.BUCKET, Key=f"site/{name}.jpg", Body=b.getvalue(), ContentType="image/jpeg", CacheControl="public, max-age=31536000, immutable"); print(f"/media/site/{name}.jpg", im.size, "было", w, len(b.getvalue()) // 1024, "КБ")


if __name__ == "__main__":
    if sys.argv[1] == "view": view(Path(sys.argv[2]))
    else: put(sys.argv[2:])

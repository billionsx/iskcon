#!/usr/bin/env python3
"""Обложка книги из открытого канала dāsa: первая страница файла поста → своё хранилище (sp/имя.webp) и ветка dhama-cut для просмотра.
   python tools/dhama/book_cover.py 758 book-gauranga [x0,y0,x1,y1 долями: только лицевая сторона]"""
import asyncio, io, subprocess, sys
from pathlib import Path
sys.path[:0] = [str(Path(__file__).resolve().parents[1] / "tg-archive"), str(Path(__file__).resolve().parent)]


async def main(post, name, box=""):
    from tg_archive import build_client, load_dotenv_if_present
    import visits_media as vm
    from PIL import Image
    load_dotenv_if_present(); c = build_client(); await c.start(); m = await c.get_messages("anudasa", ids=int(post)); f = Path(await c.download_media(m, file="/tmp/book/book.pdf")); await c.disconnect()
    print(f.name, f.stat().st_size // 1024, "КБ"); out = Path("/tmp/cut"); out.mkdir(exist_ok=True)
    if f.suffix.lower() == ".pdf": subprocess.run(["pdftoppm", "-r", "220", "-f", "1", "-l", "3", "-png", str(f), str(out / "page")], check=True)
    pages = sorted(out.glob("page*.png")); im = Image.open(pages[0]).convert("RGB"); print("страница", im.size); q = [float(x) for x in box.split(",")] if box else [0, 0, 1, 1]; im = im.crop((round(q[0] * im.width), round(q[1] * im.height), round(q[2] * im.width), round(q[3] * im.height))); im.thumbnail((900, 1400), Image.LANCZOS); b = io.BytesIO(); im.save(b, "WEBP", quality=88, method=6)
    vm.s3().put_object(Bucket=vm.BUCKET, Key=f"sp/{name}.webp", Body=b.getvalue(), ContentType="image/webp", CacheControl="public, max-age=31536000, immutable"); print(f"/media/sp/{name}.webp", im.size, len(b.getvalue()) // 1024, "КБ")
    for p in pages: Image.open(p).convert("RGB").save(p.with_suffix(".jpg"), quality=84); p.unlink()

asyncio.run(main(*sys.argv[1:4]))

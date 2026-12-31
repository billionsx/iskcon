#!/usr/bin/env python3
"""Листы для просмотра снимков Викисклада глазами: номер кандидата под каждым снимком.

Список — docs/entity-registry/audit/images/people-sheet.json (номер, личность, файл, превью). Выход: out/people-sheet-NN.jpg (по 24 снимка).
"""
import io, json, time, urllib.request
from concurrent.futures import ThreadPoolExecutor
from http.client import responses
from urllib.error import HTTPError
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

OUT = Path("out"); OUT.mkdir(exist_ok=True)
want = json.loads(Path("docs/entity-registry/audit/images/people-sheet.json").read_text(encoding="utf-8"))
W, H, COLS, ROWS = 300, 330, 6, 4


def img(r):
    for a in range(4):
        try:
            q = urllib.request.Request(r["thumb"], headers={"User-Agent": "MahabhavaLibraryBot/1.0 (https://mahabhava.com)"})
            with urllib.request.urlopen(q, timeout=40) as response:
                im = Image.open(io.BytesIO(response.read())).convert("RGB")
            im.thumbnail((W - 6, H - 30))
            return im
        except HTTPError as exc:
            detail = responses.get(exc.code, "Unknown HTTP status")
            print(f"::error::Викисклад: превью, попытка {a+1}/4: HTTP {exc.code} {detail}")
            exc.close()
            time.sleep(3 * (a + 1))
        except Exception: time.sleep(3 * (a + 1))
    return None


font = ImageFont.load_default(size=15)
with ThreadPoolExecutor(3) as ex: ims = list(ex.map(img, want))
for k in range(0, len(want), COLS * ROWS):
    s = Image.new("RGB", (W * COLS, H * ROWS), "white"); d = ImageDraw.Draw(s)
    for j, (r, im) in enumerate(zip(want[k:k + 24], ims[k:k + 24])):
        x, y = j % COLS * W, j // COLS * H
        if im: s.paste(im, (x + 3, y + 3))
        d.text((x + 4, y + H - 24), f"{r['n']} {r['id'][:26]}", fill="black", font=font)
    s.save(OUT / f"people-sheet-{k // 24:02d}.jpg", quality=80)
print(f"::notice::снимков {len(want)}, не открылось {sum(i is None for i in ims)}")

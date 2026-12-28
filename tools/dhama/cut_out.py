"""Чистый силуэт для сцены святого имени: берёт фотографии сайта, считает маску несколькими моделями и кладёт всё рядом.
Сами изображения Божеств не меняются: считается только прозрачность фона. Запуск: python3 cut_out.py <папка> <модели через запятую> <пути…>"""
import io, os, sys, urllib.request
from PIL import Image
out, models, paths = sys.argv[1], [m for m in sys.argv[2].split(",") if m], sys.argv[3:]
os.makedirs(out, exist_ok=True)
pics = {}
for p in paths:
    p, _, box = p.partition("@"); name = os.path.splitext(os.path.basename(p))[0] + ("-" + box.replace(",", "_") if box else "")   # путь@слева,сверху,справа,снизу — кусок в полном размере
    try:
        q = urllib.request.Request("https://mahabhava.com" + p, headers={"User-Agent": "Mozilla/5.0"}); raw = urllib.request.urlopen(q, timeout=60).read()
        im = Image.open(io.BytesIO(raw)).convert("RGB"); im = im.crop(tuple(map(int, box.split(",")))) if box else im; pics[name] = im; im.save(f"{out}/{name}.jpg", quality=95); print("СНИМОК", name, im.size)
    except Exception as e: print("НЕТ", p, e)
if models:
    from rembg import new_session, remove
    for m in models:
        try: s = new_session(m)
        except Exception as e: print("МОДЕЛЬ", m, e); continue
        for name, im in pics.items():
            try: remove(im, session=s, only_mask=True).save(f"{out}/{name}.{m}.png"); print("МАСКА", name, m)
            except Exception as e: print("НЕ ВЫШЛО", name, m, e)

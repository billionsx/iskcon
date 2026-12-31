"""Чистый силуэт для сцены святого имени: берёт фотографии сайта, считает маску несколькими моделями и кладёт всё рядом.
Сами изображения Божеств не меняются: считается только прозрачность фона. Запуск: python3 cut_out.py <папка> <модели через запятую> <пути…>"""
if __package__:
    from .source_http import read_source
else:
    from source_http import read_source

import io, os, sys, urllib.request
from PIL import Image
out, models, paths = sys.argv[1], [m for m in sys.argv[2].split(",") if m], sys.argv[3:]
os.makedirs(out, exist_ok=True)
pics = {}
for p in [x for x in paths if x.endswith("@sheet")]:   # лист кадров: выбрать, что показать живой обложкой
    import subprocess
    p = p[:-6]; name = os.path.splitext(os.path.basename(p))[0]; u = "https://mahabhava.com" + p; d = float(subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", u], capture_output=True, text=True).stdout or 0)
    r = subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", u, "-vf", f"fps={16 / max(d, 1)},scale=-2:300,tile=8x2", "-frames:v", "1", "-q:v", "4", f"{out}/{name}-sheet.jpg"], capture_output=True, text=True); print("ЛИСТ", name, round(d, 1), r.stderr[:200])
paths = [x for x in paths if not x.endswith("@sheet")]
for p in [x for x in paths if "@frame," in x]:   # один кадр ролика в полном размере: путь.mp4@frame,секунда
    import subprocess
    p, _, at = p.partition("@frame,"); name = os.path.splitext(os.path.basename(p))[0]
    r = subprocess.run(["ffmpeg", "-v", "error", "-y", "-ss", at, "-i", "https://mahabhava.com" + p, "-frames:v", "1", "-q:v", "2", f"{out}/{name}-{at}.jpg"], capture_output=True, text=True); print("КАДР", name, at, r.stderr[:200])
paths = [x for x in paths if "@frame," not in x]
for p in [x for x in paths if ".mp4" in x or ".m4a" in x]:   # голос киртана: громкость по кадрам, из неё сцена берёт рисунок волн
    import json, subprocess, struct, math
    p, _, at = p.partition("@"); a, _, n = (at or "0,60").partition(","); name = os.path.splitext(os.path.basename(p))[0]
    raw = subprocess.run(["ffmpeg", "-v", "error", "-ss", a, "-t", n or "60", "-i", "https://mahabhava.com" + p, "-vn", "-ac", "1", "-ar", "12000", "-f", "s16le", "-"], capture_output=True).stdout
    v = struct.unpack(f"<{len(raw) // 2}h", raw[: len(raw) // 2 * 2]); step = 200; env = [round(math.sqrt(sum(x * x for x in v[i:i + step]) / step)) for i in range(0, len(v) - step, step)]
    json.dump(env, open(f"{out}/{name}.json", "w")); print("ГОЛОС", name, len(env), max(env or [0]))
for p in [x for x in paths if ".mp4" not in x and ".m4a" not in x]:
    p, _, box = p.partition("@"); name = os.path.splitext(os.path.basename(p))[0] + ("-" + box.replace(",", "_") if box else "")   # путь@слева,сверху,справа,снизу — кусок в полном размере
    try:
        q = urllib.request.Request("https://mahabhava.com" + p, headers={"User-Agent": "Mozilla/5.0"}); raw = read_source(q, timeout=60, operation="Исходный снимок")
        im = Image.open(io.BytesIO(raw)).convert("RGB"); im = im.crop(tuple(map(int, box.split(",")))) if box else im; pics[name] = im; im.save(f"{out}/{name}.jpg", quality=95); print("СНИМОК", name, im.size)
    except urllib.error.HTTPError:
        continue
    except Exception as e: print("НЕТ", p, e)
if models:
    from rembg import new_session, remove
    for m in models:
        try: s = new_session(m)
        except Exception as e: print("МОДЕЛЬ", m, e); continue
        for name, im in pics.items():
            try: remove(im, session=s, only_mask=True).save(f"{out}/{name}.{m}.png"); print("МАСКА", name, m)
            except Exception as e: print("НЕ ВЫШЛО", name, m, e)

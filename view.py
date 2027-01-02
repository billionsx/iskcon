import io, json, time, urllib.request
from pathlib import Path
from PIL import Image
Image.MAX_IMAGE_PIXELS = None
out = Path("out"); out.mkdir(exist_ok=True)
def grab(url):
    for n in range(6):
        try: return urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": "MahabhavaSiteBuild/1.0 (https://mahabhava.com; site media build)"}), timeout=300).read()
        except Exception as e: print("retry", n, e); time.sleep(20 * (n + 1))
    return None
for k, u in json.load(open("src.json")).items():
    b = grab(u)
    if not b: print("::warning::нет", k); continue
    im = Image.open(io.BytesIO(b)).convert("RGB"); im.thumbnail((1920, 1920), Image.LANCZOS); im.save(out / f"{k}.jpg", quality=92); print(k, im.size); time.sleep(3)

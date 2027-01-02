import io, json, re, time, urllib.parse, urllib.request
from pathlib import Path
from PIL import Image, ImageDraw
UA = {"User-Agent": "MahabhavaSiteBuild/1.0 (https://mahabhava.com; site media build)"}
def get(u, n=5):
    for i in range(n):
        try: return urllib.request.urlopen(urllib.request.Request(u, headers=UA), timeout=120).read()
        except Exception as e: print("retry", i, e, u[:120]); time.sleep(6 * (i + 1))
    return None
out = Path("out"); out.mkdir()
API = "https://commons.wikimedia.org/w/api.php?"
pages = {}
def q(**k):
    p = dict(action="query", format="json", formatversion=2, prop="imageinfo", iiprop="url|size|mime|extmetadata", iiurlwidth=480, iiextmetadatafilter="Artist|LicenseShortName|LicenseUrl|DateTimeOriginal|GPSLatitude|GPSLongitude|ImageDescription", **k)
    cont = {}
    for _ in range(8):
        b = get(API + urllib.parse.urlencode({**p, **cont}))
        if not b: return
        j = json.loads(b)
        for x in j.get("query", {}).get("pages", []): pages[x["title"]] = x
        if "continue" not in j: return
        cont = j["continue"]; time.sleep(1)
for s in ['Chandrodaya Mandir in ISKCON Campus', 'TOVP', 'TOVP Mayapur', 'ISKCON Mayapur temple', 'Mayapur Chandrodaya Mandir', 'Sridham Mayapur', 'Mayapur dome', 'Mayapur night', 'Mayapur aerial', 'Mayapur interior', 'Pancha Tattva Mayapur', 'Мayapur-India-2023', 'Mayapur India 2023', 'Mayapur Birthplace of Lord Caitanya', 'Narasimha Mayapur', 'Rath Yatra Mayapur', 'Gaura Purnima Mayapur', 'মায়াপুর চন্দ্রোদয়', 'Ведический планетарий', 'Маяпур', 'Nabadwip ISKCON', 'Madhava Mayapur']:
    q(generator="search", gsrnamespace=6, gsrsearch=s, gsrlimit=100)
for c in ['Temple of the Vedic Planetarium', 'Temple of Vedic Planetarium', 'Mayapur', 'ISKCON Temple, Mayapur', 'ISKCON Mayapur', 'Chandrodaya Mandir', 'Sri Mayapur Chandrodaya Mandir', 'Mayapur Chandrodaya Mandir', 'ISKCON temples in West Bengal']:
    q(generator="categorymembers", gcmtitle="Category:" + c, gcmlimit=500, gcmtype="file")
OLD = set(json.loads(get("https://raw.githubusercontent.com/billionsx/iskcon/persona-media-tovp-out/list.json") and get("https://raw.githubusercontent.com/billionsx/iskcon/persona-media-tovp-out/list.json").decode() and "[]")) if 0 else set()
print("::notice::Commons", len(pages))
strip = lambda s: re.sub(r"<[^>]+>", "", s or "").strip()
SEEN = set(json.load(open('seen.json')))
rows = []
for t, x in sorted(pages.items()):
    ii = (x.get("imageinfo") or [{}])[0]; em = ii.get("extmetadata", {}); g = lambda k: strip(em.get(k, {}).get("value", "")) if isinstance(em.get(k, {}).get("value", ""), str) else str(em.get(k, {}).get("value"))
    if t in SEEN: continue
    if not ii.get("mime", "").startswith("image/") or ii.get("width", 0) < 1200: continue
    rows.append(dict(title=t, thumb=ii.get("thumburl"), url=ii["url"], page=ii.get("descriptionurl"), w=ii["width"], h=ii["height"], artist=g("Artist")[:80], lic=g("LicenseShortName"), date=g("DateTimeOriginal")[:40], lat=g("GPSLatitude"), lon=g("GPSLongitude"), desc=g("ImageDescription")[:200]))
TW, TH, COL, ROW = 320, 236, 6, 6
sheet = None; n = 0
def save(s, k): s.save(out / f"sheet-{k:02d}.jpg", quality=80)
k = 0; ok = []
for r in rows:
    b = get(r["thumb"], 4) if r["thumb"] else None
    if not b: print("нет", r["title"]); continue
    try: im = Image.open(io.BytesIO(b)).convert("RGB")
    except Exception as e: print("плохой", r["title"], e); continue
    if not r["w"]: r["w"], r["h"] = im.size
    if sheet is None: sheet = Image.new("RGB", (TW * COL, TH * ROW), "black")
    i = len(ok) % (COL * ROW); r["n"] = len(ok); ok.append(r)
    im.thumbnail((TW - 6, TH - 20)); x, y = i % COL * TW, i // COL * TH
    sheet.paste(im, (x + 3, y + 16)); ImageDraw.Draw(sheet).text((x + 4, y + 2), f'{r["n"]} {r["date"][:10]} {r["lic"][:12]} {r["w"]}', fill="yellow")
    if i == COL * ROW - 1: save(sheet, k); k += 1; sheet = None
    time.sleep(.25)
if sheet: save(sheet, k)
(out / "list.json").write_text(json.dumps(ok, ensure_ascii=False, indent=1)); print("::notice::на листах", len(ok))

BIG = json.load(open("big.json"))
for name, u in BIG:
    b = get(u, 4)
    if not b: print("нет", name); continue
    im = Image.open(io.BytesIO(b)).convert("RGB"); print("::notice::", name, im.size); im.thumbnail((1500, 1500)); im.save(out / f"big-{name}.jpg", quality=84)

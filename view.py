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
for s in ['"Vedic Planetarium"', '"ISKCON" Mayapur', 'Chandrodaya Mayapur', 'Mayapur temple', 'Mayapur Ganges', 'Mayapur Yoga Pith', 'Mayapur Chaitanya Math', 'Mayapur boat', 'Mayapur Jalangi', 'মায়াপুর', 'Nabadwip Ganges', 'Nabadwip Mayapur ferry']:
    q(generator="search", gsrnamespace=6, gsrsearch=s, gsrlimit=50)
for r in (1500, 5000):
    q(generator="geosearch", ggscoord="23.4249|88.3898", ggsradius=r, ggslimit=200, ggsnamespace=6)
print("::notice::Commons", len(pages))
strip = lambda s: re.sub(r"<[^>]+>", "", s or "").strip()
rows = []
for t, x in sorted(pages.items()):
    ii = (x.get("imageinfo") or [{}])[0]; em = ii.get("extmetadata", {}); g = lambda k: strip(em.get(k, {}).get("value", "")) if isinstance(em.get(k, {}).get("value", ""), str) else str(em.get(k, {}).get("value"))
    if not ii.get("mime", "").startswith("image/") or ii.get("width", 0) < 1600: continue
    rows.append(dict(title=t, thumb=ii.get("thumburl"), url=ii["url"], page=ii.get("descriptionurl"), w=ii["width"], h=ii["height"], artist=g("Artist")[:80], lic=g("LicenseShortName"), date=g("DateTimeOriginal")[:40], lat=g("GPSLatitude"), lon=g("GPSLongitude"), desc=g("ImageDescription")[:200]))
EXTRA = [("pexels-36987347", "https://images.pexels.com/photos/36987347/pexels-photo-36987347.jpeg?w=480"), ("pexels-38504811", "https://images.pexels.com/photos/38504811/pexels-photo-38504811.jpeg?w=480"), ("pexels-34827379", "https://images.pexels.com/photos/34827379/pexels-photo-34827379.jpeg?w=480"), ("pexels-15242512", "https://images.pexels.com/photos/15242512/pexels-photo-15242512.jpeg?w=480")]
rows += [dict(title=a, thumb=b, url=b, w=0, h=0, artist="pexels", lic="Pexels", date="") for a, b in EXTRA]
BBT = ["2022/01/1972-MAY-UD-cornerstone-CT083006-sized-web-1643180367-817510338", "2022/01/1972-MAY-UD-cornerstone-CT083007-sized-web-1643180364-907433792", "2022/01/1972-MAY-UD-cornerstone-CT083009-sized-web-1643180361-95190883", "2022/01/1972-MAY-UD-cornerstone-CT083010-sized-web-1643180359-701932068", "2022/01/1972-MAY-UD-cornerstone-CT083011-sized-web-1643180356-1312932276", "2022/01/1972-MAY-UD-cornerstone-CT083014-sized-web-1643180350-1025966709", "2022/01/1972-MAY-UD-cornerstone-CT083015-sized-web-1643180346-20779226", "2022/01/1972-MAY-UD-cornerstone-CT083017-sized-web-1643180343-1662538373", "first-tovp-model/first_tovp_model_BWneg_238_12_web", "first-tovp-model/first_tovp_model_BWneg_259_43_web", "first-tovp-model/first_tovp_model_BWneg_342_x32_web"]
rows += [dict(title="BBT " + b.split("/")[-1][:60], thumb=f"https://cdn.tovp.org/wp-content/uploads/{b}.jpg.webp", url=f"https://cdn.tovp.org/wp-content/uploads/{b}.jpg", w=0, h=0, artist="BBT", lic="BBT", date="") for b in BBT]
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

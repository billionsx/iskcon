# Из корня: сначала собрать main в apps/web/dist-before, ветку в apps/web/dist; python tools/library/search-snippet-webkit.py.
# Полностью синтетическое содержимое, сеть перехвачена, файлы ui-check/ не коммитить.
import os, re, time, json, hashlib, mimetypes, statistics
from pathlib import Path
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright
from PIL import Image, ImageChops
base=Path.cwd()/"apps/web"
out=Path.cwd()/"ui-check";out.mkdir(exist_ok=True)
needle="Kṛṣṇa"
works={"bg","noi","iso"}
def paragraph(i,lang):
    text=("Синтетическое предложение о библиотеке и чтении. " if lang=="ru" else "A generated sentence about reading and libraries. ")*240
    split=(i%5)*len(text)//5
    return text[:split]+" "+needle+" "+text[split:]
def payload(path):
    m=re.search(r'/library/app/([^/]+)/([^/]+)/[^/]+/(.*)$',path)
    if not m:return {}
    work,lang,part=m.groups()
    if part=="x.json": return {"starts":["krsna"],"units":[f"2.{i}" for i in range(13,18)]} if work in works else {"starts":["krsna"],"units":[]}
    if part=="x/0.json":return {"krsna":[0,1,1,1,1]} if work in works else {}
    if part=="toc.json":return {"name":"Fixture","chapters":[{"id":work+".2","number":"2","title_ru":"Fixture chapter","title_en":"Fixture chapter","source_url":"","verses":5,"words":1000}]}
    if part.startswith(('l/','c/')):return {"id":work+".2","number":"2","title":"Fixture chapter","verses":[{"ref":f"2.{i}","label":f"Fixture {i}","translation":"Fixture"} for i in range(13,18)]}
    if part.startswith("v/"):
        i=int(part.rsplit(".",2)[-2])
        return {"ref":f"2.{i}","label":f"Fixture {i}","division":work+".2","translation":"Fixture translation.","blocks":[["p",paragraph(i,lang)]]}
    return {}
def serve(route,dist):
    path=urlsplit(route.request.url).path
    if path.startswith(("/prabhupada-books","/ru/prabhupada-books")):file=dist/"library.html"
    elif path.startswith("/media/library/app/"):return route.fulfill(json=payload(path))
    else:file=dist/path.lstrip("/")
    if file.is_file():return route.fulfill(path=file,content_type=mimetypes.guess_type(file)[0] or "application/octet-stream")
    return route.fulfill(status=404,body="")
metrics=[]
with sync_playwright() as p:
    b=p.webkit.launch()
    for width,height in [(390,844),(820,1180),(1440,900)]:
      for lang in ["en","ru"]:
       root="https://fixture.invalid"+("/ru" if lang=="ru" else "")+"/prabhupada-books"
       rec={}
       for name,dist in [("before",base/"dist-before"),("after",base/"dist")]:
        times=[]; snippets=None
        for trial in range(3):
         context=b.new_context(viewport={"width":width,"height":height},color_scheme="dark",device_scale_factor=1,reduced_motion="reduce",has_touch=width<1069)
         page=context.new_page()
         page.route("**/*",lambda route:serve(route,dist))
         page.goto(root+"/search",wait_until="domcontentloaded")
         page.locator("input").first.wait_for(timeout=15000)
         started=time.perf_counter()
         page.locator("input").first.fill(needle)
         page.wait_for_function("document.querySelectorAll('.lib-hit span mark').length===15",timeout=20000)
         times.append(round((time.perf_counter()-started)*1e3,1))
         txt=page.locator(".lib-hit").all_inner_texts()
         if snippets is None: snippets=txt
         assert txt==snippets
         if trial==0:
          page.screenshot(path=out/f"{name}-{lang}-{width}.png",animations="disabled")
          page.locator(".lib-hit").first.click()
          page.wait_for_function("location.pathname.endsWith('/2/13')")
          assert "/bhagavad-gita/2/13" in page.url
         context.close()
        rec[name]={"median_ms":statistics.median(times),"times_ms":times,"snippets":snippets}
       assert rec["before"]["snippets"]==rec["after"]["snippets"]
       a=Image.open(out/f"before-{lang}-{width}.png").convert("RGB")
       z=Image.open(out/f"after-{lang}-{width}.png").convert("RGB")
       diff=ImageChops.difference(a,z).getbbox()
       metrics.append({"width":width,"lang":lang,"before":rec["before"]["median_ms"],"after":rec["after"]["median_ms"],"before_times":rec["before"]["times_ms"],"after_times":rec["after"]["times_ms"],"pixel_identical":diff is None,"snippets":15,"route":"bg/2/13"})
       print(metrics[-1],flush=True)
    b.close()
(out/"metrics.json").write_text(json.dumps(metrics,indent=2))

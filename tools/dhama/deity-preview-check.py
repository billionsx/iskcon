from playwright.sync_api import sync_playwright
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from threading import Thread
from urllib.parse import urlparse
from pathlib import Path
import json,os,argparse
parser=argparse.ArgumentParser(description="WebKit: четыре скрытые страницы Божеств, четыре языка и три экрана. Укажите каталог собранных HTML, CSS и подлинных снимков, а также каталог доказательств.")
parser.add_argument("root", type=Path); parser.add_argument("output", type=Path); parser.add_argument("--live", action="store_true", help="Проверить кандидата на выпуск без ?preview")
args=parser.parse_args(); ROOT=str(args.root.resolve()); OUT=args.output.resolve(); OUT.mkdir(parents=True,exist_ok=True)
SLUGS=['srimati-radharani','sri-krishna','gauranga-mahaprabhu','jagannatha-patita-pavana']
LANG=['en','ru','hi','bn']
class H(SimpleHTTPRequestHandler):
 def __init__(self,*a,**kw):super().__init__(*a,directory=ROOT,**kw)
 def do_GET(self):
  seg=urlparse(self.path).path.strip('/').split('/'); lang=seg[0] if len(seg)==2 and seg[0] in LANG else 'en'; slug=seg[-1]
  if slug in SLUGS:self.path=f'/persona/{slug}/{lang}.html'
  return super().do_GET()
 def log_message(self,*args):pass
server=ThreadingHTTPServer(('127.0.0.1',0),H);Thread(target=server.serve_forever,daemon=True).start();base=f'http://127.0.0.1:{server.server_port}'
results=[]; errs=[]; (OUT/'screens').mkdir(exist_ok=True)
with sync_playwright() as p:
 b=p.webkit.launch()
 for slug in SLUGS:
  for lang in LANG:
   for w,h in [(390,844),(820,1180),(1440,900)]:
    page=b.new_page(viewport={'width':w,'height':h},reduced_motion='reduce'); errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
    url=base+('' if lang=='en' else '/'+lang)+'/'+slug+('' if args.live else '?preview')
    page.goto(url,wait_until='networkidle');page.evaluate("Promise.all([...document.querySelectorAll('main img')].map(i=>{ i.loading='eager';return i.decode().catch(()=>{}) }))")
    q=page.evaluate('''() => {const r=e=>e.getBoundingClientRect(), a=r(document.querySelector('.deity-name')), im=r(document.querySelector('.deity-image'));return {h1:document.querySelectorAll('h1').length,lang:document.documentElement.lang,overflow:document.documentElement.scrollWidth-innerWidth,bodyOverflow:document.body.scrollWidth-innerWidth,overlap:Math.min(a.right,im.right)>Math.max(a.left,im.left)+1&&Math.min(a.bottom,im.bottom)>Math.max(a.top,im.top)+1,images:[...document.querySelectorAll('main img')].map(x=>[x.complete,x.naturalWidth,getComputedStyle(x).objectFit]),badTargets:[...document.querySelectorAll('main summary, main a')].filter(e=>r(e).height<43.9).length,titleOverflow:[...document.querySelectorAll(".deity-name h1 span")].some(x=>x.scrollWidth>x.clientWidth+1),langPreview:[...document.querySelectorAll(".gf-lang a")].every(x=>x.href.includes("?preview")),links:document.querySelectorAll('main .lila-refs a').length,related:document.querySelectorAll('.lila-related a').length,robots:document.querySelector('meta[name=robots]').content,canonical:document.querySelector('link[rel=canonical]').href,alternates:document.querySelectorAll('link[hreflang]').length}}''')
    # The same shared navigation works through the actual open/close behaviour.
    target=page.locator('.gn-top[href$="/companions"]').first
    if w<834:
     page.locator('.gn-burger').click();target.click()
    else:target.hover()
    page.wait_for_timeout(300)
    panel=page.locator('.gn-item.on .gn-panel').first
    menu_ok=panel.count()==1 and panel.locator('a[href$="/gauranga-mahaprabhu"]').count()==1 and panel.locator('a[href$="/jagannatha-patita-pavana"]').count()==1
    if w>=834 and menu_ok:menu_ok=panel.bounding_box()['height'] < h
    page.keyboard.press('Escape')
    if w<834:page.keyboard.press('Escape')
    page.evaluate('window.scrollTo(0,innerHeight)'); page.wait_for_timeout(100)
    loc=page.locator('.ln-open'); loc.click(); page.wait_for_timeout(100)
    local_ok=page.locator('.ln-card').locator('a[href^="#"]').count()>=4
    page.keyboard.press('Escape')
    q.update(menuOK=menu_ok,localOK=local_ok)
    for s in page.locator('main summary').all():
     s.scroll_into_view_if_needed();s.focus();s.press('Enter');assert s.evaluate('(x)=>x.parentElement.open'), 'keyboard open';s.press('Enter');assert not s.evaluate('(x)=>x.parentElement.open'),'keyboard close'
    page.evaluate('window.scrollTo(0,0)');page.wait_for_timeout(100)
    if lang in ('en','ru'):page.screenshot(path=str(OUT/'screens'/f'{slug}-{lang}-{w}.png'),animations='disabled')
    if slug=='gauranga-mahaprabhu' and lang=='ru' and w==390:
     page.locator('#pili-pokhar summary').click();page.locator('#pili-pokhar').scroll_into_view_if_needed();page.screenshot(path=str(OUT/'screens'/'pili-open-ru-390.png'),full_page=False)
    # Related preview links: real navigation and Back
    a=page.locator('.lila-related a').first;a.scroll_into_view_if_needed();a.click();page.wait_for_load_state(); assert page.locator('main h1').count()==1;page.go_back();page.wait_for_load_state();assert page.url==url
    q.update(slug=slug,locale=lang,width=w,errors=errors)
    if q['h1']!=1 or q['lang']!=lang or q['overflow']>1 or q['bodyOverflow']>1 or q['overlap'] or any(not x[0] or x[1]==0 or x[2]!='contain' for x in q['images']) or q['badTargets'] or not q['menuOK'] or not q['localOK'] or q['titleOverflow'] or (not args.live and not q['langPreview']) or (args.live and q['langPreview']) or q['related']!=3 or q['alternates']!=5 or errors:errs.append(q)
    results.append(q);print(slug,lang,w,'PASS' if q not in errs else 'FAIL',flush=True);page.close()
 b.close()
server.shutdown();(OUT/'results.json').write_text(json.dumps({'results':results,'errors':errs},ensure_ascii=False,indent=2));print('TOTAL',len(results),'FAIL',len(errs)); raise SystemExit(bool(errs))

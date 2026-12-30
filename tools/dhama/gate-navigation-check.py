"""Verify navigation and local motion in a built preview with WebKit.
Usage: python gate-navigation-check.py dist public-content.json output-directory
The input must be the public content/detail response or repo fallback; the
preview does not contact any write endpoint or claim a production deployment.
"""
from pathlib import Path
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from threading import Thread
from urllib.parse import urlparse
import argparse,json
from playwright.sync_api import sync_playwright
par=argparse.ArgumentParser();par.add_argument("dist",type=Path);par.add_argument("content",type=Path);par.add_argument("output",type=Path)
args=par.parse_args();ROOT=args.dist.resolve();DATA=args.content.read_bytes();OUT=args.output.resolve();OUT.mkdir(parents=True,exist_ok=True)
class Handler(SimpleHTTPRequestHandler):
 def __init__(self,*a,**kw):super().__init__(*a,directory=str(ROOT),**kw)
 def do_GET(self):
  p=urlparse(self.path).path
  if p=='/api/content/detail':
   self.send_response(200);self.send_header('Content-Type','application/json');self.send_header('Content-Length',str(len(DATA)));self.end_headers();self.wfile.write(DATA);return
  if p.startswith('/api/'):
   self.send_response(404);self.send_header('Content-Type','application/json');self.end_headers();self.wfile.write(b'{}');return
  sl=p.strip('/').split('/');lang=sl[0] if sl[0] in ('ru','hi','bn') else 'en';slug=sl[-1]
  if slug=='disciples':self.path=f'/disciples-pages/{lang}.html'
  elif p=='/' or ('.' not in p.rsplit('/',1)[-1] and not p.startswith(('/assets/','/media/')) and not (ROOT/p.lstrip('/')).exists()):self.path='/index.html'
  return super().do_GET()
 def log_message(self,*args):pass
server=ThreadingHTTPServer(('127.0.0.1',0),Handler);Thread(target=server.serve_forever,daemon=True).start();base=f'http://127.0.0.1:{server.server_port}'
def prefix(l):return '' if l=='en' else '/'+l
def current(page):return page.evaluate('({path:location.pathname,search:location.search,hash:location.hash,state:history.state,scroll:document.querySelector(".mds")?.scrollTop})')
def wait_path(page,path):
 page.wait_for_function('(path)=>location.pathname===path',arg=path,timeout=12000)
 page.locator('.mds .gn').wait_for(timeout=20000)
 page.wait_for_function('(path)=>[...document.querySelectorAll(".ln-name")].some(a=>new URL(a.href).pathname===path)',arg=path,timeout=15000)
def choose(page,to,width):
 top=page.locator(f'.gn-top[data-to="{to}"]').first
 if width<834:
  page.locator('.gn-burger').click();top.click()
 else:top.hover()
 link=top.locator('..').locator(f'.gn-panel a[data-to="{to}"]').first
 link.wait_for(state='visible',timeout=8000);link.click()
def scroll(page,y):
 page.evaluate('(y)=>{const el=document.querySelector(".mds");el.scrollTop=Math.min(y,el.scrollHeight-el.clientHeight)}',y)
 page.wait_for_timeout(650)
def exact(page,n):
 x=current(page); assert x['state'] and x['state'].get('appIdx')==n, x
 return x
results=[];errors=[]
with sync_playwright() as play:
 browser=play.webkit.launch()
 for l in ('en','ru','hi','bn'):
  pref=prefix(l)
  for w,h in ((390,844),(820,1180),(1440,900)):
   page=browser.new_page(viewport={'width':w,'height':h},reduced_motion='reduce')
   js=[];page.on('pageerror',lambda e:js.append(str(e)))
   try:
    page.goto(base+(pref or '/'),wait_until='domcontentloaded');wait_path(page,pref or '/')
    page.wait_for_function("document.querySelector('.mds-main')?.children.length>0",timeout=30000)
    exact(page,0)
    choose(page,'about',w);wait_path(page,pref+'/about');exact(page,1)
    # A real scroll updates the current entry, not browser depth.
    scroll(page,h*1.15);before=exact(page,1);assert before['scroll']>h*.5,before
    page.locator('.ln .ln-open:visible').first.click()
    page.locator('.ln-card .ln-go[data-to="now"]:visible').first.click();wait_path(page,pref+'/now');exact(page,2)
    page.go_back();wait_path(page,pref+'/about')
    page.wait_for_timeout(1900);back=exact(page,1);assert back['state'].get('dhama'),back
    # The location that was saved is available to the real scroll-restoration code.
    assert back['scroll']>h*.5,back
    page.go_forward();wait_path(page,pref+'/now');exact(page,2)
    page.go_back();wait_path(page,pref+'/about');exact(page,1)
    page.go_back();wait_path(page,pref or '/');exact(page,0)
    target={'en':'ru','ru':'hi','hi':'bn','bn':'en'}[l]
    # Same document, same stack entry, query retained during a language switch.
    page.goto(base+(pref or '/')+'?nav-proof=1',wait_until='domcontentloaded');wait_path(page,pref or '/')
    page.locator('.gn-lang:visible').first.click()
    page.locator(f'.gn-tongue[hreflang="{target}"]').wait_for(state='visible');page.locator(f'.gn-tongue[hreflang="{target}"]').click()
    wait_path(page,prefix(target) or '/');lang=exact(page,0)
    assert lang['search']=='?nav-proof=1',lang
    assert not js,js
    if l in ('en','ru'):
     page.screenshot(path=str(OUT/f'navigation-{l}-{w}.png'),animations='disabled')
    results.append({'lang':l,'width':w,'home':True,'back_forward':True,'preserved_place':True,'language_query':True,'errors':js})
    print(l,w,'PASS',flush=True)
   except Exception as ex:
    err={'lang':l,'width':w,'error':str(ex),'state':current(page),'js':js};errors.append(err);print(l,w,'FAIL',str(ex)[:220],flush=True)
   finally:page.close()
 # Local dialog motion: actually open and close, measure the computed token and state.
 for w,h in ((390,844),(820,1180),(1440,900)):
  page=browser.new_page(viewport={'width':w,'height':h})
  try:
   page.goto(base+'/ru/disciples',wait_until='domcontentloaded')
   page.locator('button[data-i]').first.wait_for(timeout=20000)
   page.locator('button[data-i]').first.click()
   dialog=page.locator('#who');dialog.wait_for(state='visible')
   token=dialog.evaluate("(d)=>({curve:getComputedStyle(d).animationTimingFunction,token:getComputedStyle(d).getPropertyValue('--ease-ios').trim(),opened:d.open})")
   assert token['opened'] and '0.32' in token['curve'] and '0.72' in token['curve'],token
   page.wait_for_timeout(450);page.screenshot(path=str(OUT/f'disciple-dialog-ru-{w}.png'),animations='disabled')
   dialog.locator('.x').click();dialog.wait_for(state='hidden')
   results.append({'dialog':'ru','width':w,'motion':token['curve'],'closed':True})
   print('dialog',w,'PASS',flush=True)
  except Exception as ex:errors.append({'dialog':w,'error':str(ex)});print('dialog',w,'FAIL',str(ex)[:200],flush=True)
  finally:page.close()
 browser.close()
server.shutdown();(OUT/'results.json').write_text(json.dumps({'browser':'WebKit desktop engine, adaptive viewports; not native iOS 27.3.1','results':results,'errors':errors},ensure_ascii=False,indent=2))
print('TOTAL',len(results),'FAIL',len(errors),flush=True);raise SystemExit(bool(errors))

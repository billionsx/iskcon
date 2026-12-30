from playwright.sync_api import sync_playwright
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
import threading,functools,pathlib,sys
root=pathlib.Path(sys.argv[1]).resolve()
class Quiet(SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
srv=ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Quiet,directory=str(root)));threading.Thread(target=srv.serve_forever,daemon=True).start()
base=f'http://127.0.0.1:{srv.server_port}'
with sync_playwright() as p:
 b=p.webkit.launch()
 for w,h in [(390,844),(820,1180),(1440,900)]:
  page=b.new_page(viewport={'width':w,'height':h},device_scale_factor=1,is_mobile=w==390,has_touch=w<=820);errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
  page.goto(base+'/ru/dasa/',wait_until='load');assert page.locator('.editorial-list li:visible').count()==10;assert page.locator('[data-prev]').is_disabled();assert page.locator('[data-page-label]').inner_text()=='1 / 6'
  page.locator('[data-next]').click();page.wait_for_url('**?page=2');assert page.locator('[data-page-label]').inner_text()=='2 / 6';assert page.locator('[data-prev]').is_enabled()
  page.locator('select[data-year]').select_option('2021');page.wait_for_url('**?year=2021');n=page.locator('.editorial-list li:visible').count();assert n==5,n;assert page.locator('[data-reset]').is_visible();assert page.locator('select[data-year]').input_value()=='2021'
  page.locator('.editorial-list li:visible a').first.click();page.locator('article h1').wait_for();page.go_back();assert page.locator('select[data-year]').input_value()=='2021';assert page.locator('.editorial-list li:visible').count()==n
  page.locator('[data-reset]').click();page.wait_for_url('**/ru/dasa/');assert page.locator('select[data-year]').input_value()=='' and not page.locator('[data-reset]').is_visible()
  page.locator('[data-search-open]').click();assert page.locator('dialog[data-search]').is_visible();assert page.evaluate("document.activeElement.matches('input[type=search]')")
  page.locator('[data-search-close]').click();assert not page.locator('dialog[data-search]').is_visible();assert page.evaluate("document.activeElement.matches('[data-search-open]')")
  page.locator('[data-search-open]').click();page.locator('dialog input').fill('Незаполняемая');page.locator('dialog button[type=submit]').click();page.wait_for_url('**?q=*');assert page.locator('.editorial-list li:visible').count()==1
  page.locator('[data-reset]').click();page.locator('[data-search-open]').click();page.locator('dialog input').fill('zzzz-nonexistent-xx');page.locator('dialog button[type=submit]').click();page.wait_for_url('**?q=*');assert page.locator('[data-empty]').is_visible();assert page.locator('.editorial-list li:visible').count()==0
  page.goto(base+'/ru/dasa/nezapolnyaemaya-toska/',wait_until='load')
  vals=page.evaluate("""()=>Object.fromEntries(['.article h1','.copy p','.article'].map(k=>{let el=document.querySelector(k),s=getComputedStyle(el);return[k,{size:s.fontSize,line:s.lineHeight,tracking:s.letterSpacing,width:el.getBoundingClientRect().width,weight:s.fontWeight}]}))""")
  assert not errors,errors;print(w,'filter, pagination, deep-link, back, reset, modal focus, search, empty PASS',vals,flush=True);page.close()
 b.close()
srv.shutdown()

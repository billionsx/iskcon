const {webkit}=require(process.env.PLAYWRIGHT_MODULE||'playwright'),fs=require('fs'),path=require('path'),http=require('http'),assert=require('assert'),zlib=require('zlib');
const dist=process.argv[2];if(!dist)throw Error('dist required');
const html=fs.readFileSync(path.join(dist,'photo-pages/en.html'),'utf8'),boot=JSON.parse(html.match(/id="ph-data" type="application\/json">([^<]+)<\/script>/)[1]),index=JSON.parse(fs.readFileSync(path.join(dist,boot.indexUrl),'utf8')),facts=new Map();
for(const f of index.films)for(const [n,w,h,g] of f.rows)facts.set(f.id+'-'+String(n).padStart(3,'0'),{w,h,g:f.groups[g]});
assert.equal(facts.size,11138);assert.equal(boot.first.length,12);assert.equal(boot.films.length,56);assert.equal(index.films[0].id,'ct14');
assert(!facts.has('ct42-213')&&!facts.has('ct42-214'));assert(!facts.has('ct03-044')&&!facts.has('ct04-036')&&!facts.has('ct04-037')&&!facts.has('ct04-038')&&!facts.has('ct04-039')&&!facts.has('ct04-147'));assert(facts.has('ct33-015'));
const srv=http.createServer((req,res)=>{let p=new URL(req.url,'http://localhost').pathname;res.setHeader('Cache-Control','max-age=3600');let m=p.match(/^\/media\/sp-archive\/(small|full|o)\/(ct\d+-\d+)\.(webp|jpg)$/);if(m){let v=facts.get(m[2]);if(!v){res.statusCode=404;return res.end()}res.setHeader('Content-Type','image/svg+xml');return res.end('<svg xmlns="http://www.w3.org/2000/svg" width="'+v.w+'" height="'+v.h+'"><rect width="'+v.w+'" height="'+v.h+'" fill="#444"/></svg>')}
 if(p.startsWith('/assets/photos-')){let f=path.join(dist,p);if(!fs.existsSync(f)){res.statusCode=404;return res.end()}res.setHeader('Content-Type',p.endsWith('.js')?'text/javascript':p.endsWith('.json')?'application/json':'text/css');return res.end(fs.readFileSync(f))}
 if(p.startsWith('/assets')||p.startsWith('/fonts')){res.statusCode=404;return res.end()}
 res.setHeader('Content-Type','text/html');return res.end(fs.readFileSync(path.join(dist,'photo-pages',p.startsWith('/ru')?'ru.html':'en.html')))
});
const countText=n=>String(n).replace(/\B(?=(\d{3})+(?!\d))/g,"\u00a0");
(async()=>{await new Promise(r=>srv.listen(0,'127.0.0.1',r));let origin='http://127.0.0.1:'+srv.address().port,b=await webkit.launch(),out=[];
try{for(let w of [390,820,1440])for(let lang of ['ru','en']){
 const c=await b.newContext({viewport:{width:w,height:w===390?844:w===820?1180:900},reducedMotion:'reduce',serviceWorkers:'block',hasTouch:w<1069}),p=await c.newPage(),errs=[],external=[];
 p.setDefaultTimeout(6000);p.on('pageerror',e=>errs.push(e.message));await p.route('**/*',r=>{if(!r.request().url().startsWith(origin+'/')){external.push(r.request().url());return r.abort()}return r.continue()});
 const route=(lang==='ru'?'/ru':'')+'/srila-prabhupada/photos';
 await p.goto(origin+route+"?view=photos");await p.waitForFunction(()=>document.querySelector('.ph-grid article[data-film-id] img')?.naturalWidth>0);
 assert.equal(await p.locator('.ph-films,select[name=film]').count(),0);
 const check=async id=>{
  await p.waitForFunction(id=>document.querySelector('.ph-dialog').dataset.current===id&&document.querySelector('.ph-large').naturalWidth>0,id);
  const leaks=await p.evaluate(()=>[document.body.innerText,...Array.from(document.querySelectorAll('[title],[aria-label],[alt]'),el=>['title','aria-label','alt'].map(k=>el.getAttribute(k)).join(' '))].filter(t=>/\bct\d{2}\b/i.test(t)));
  assert.deepEqual(leaks,[]);
 };
 const [first,second,third]=boot.first.slice(0,3).map(x=>x.id);const tile=p.locator('[data-photo="'+first+'"]'),next=p.locator('.ph-next');
 await tile.focus();await p.keyboard.press('Space');await check(first);
 assert(await p.locator('.ph-prev').isDisabled());assert(await p.locator('.ph-cap').isHidden());
 assert.equal(await next.locator('svg').getAttribute('aria-hidden'),'true');
 for(const button of await p.locator('dialog button:visible').all()){
  const rect=await button.boundingBox();assert(rect.width>=44&&rect.height>=44);
 }
 if(w<1069)await next.tap();else await next.click();await check(second);
 await p.locator('.ph-info').click();assert(await p.locator('.ph-cap').isVisible());await check(second);
 await p.keyboard.press('ArrowRight');await check(third);
 await p.keyboard.press('Escape');await p.waitForFunction(id=>document.activeElement?.dataset.photo===id,third);
 assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true);assert.deepEqual(errs,[]);assert.deepEqual(external,[]);
 out.push({w,lang,keyboard:true,previous:true,next:true,noCodes:true});await c.close();
}console.log(JSON.stringify({profiles:out,js:0,external:0}));
}finally{await b.close();srv.close()}})().catch(e=>{console.error(e);srv.close();process.exitCode=1});

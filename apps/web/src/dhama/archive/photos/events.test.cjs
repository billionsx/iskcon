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
// No group assignment may survive as an event on individual photographs.
assert.deepEqual(index.journalEvents,[]);
const dates=Object.values(index.captions).filter(c=>c.date);
assert.equal(dates.length,5);
assert(dates.every(c=>c.date==='1973-08-10'&&c.place==='Paris'&&c.dateSource));
(async()=>{await new Promise(r=>srv.listen(0,'127.0.0.1',r));let origin='http://127.0.0.1:'+srv.address().port,b=await webkit.launch(),out=[];
try{for(let w of [390,820,1440])for(let lang of ['ru','en']){
 const c=await b.newContext({viewport:{width:w,height:w===390?844:w===820?1180:900},reducedMotion:'reduce',serviceWorkers:'block'}),p=await c.newPage(),errs=[],external=[];
 p.setDefaultTimeout(6000);p.on('pageerror',e=>errs.push(e.message));await p.route('**/*',r=>{if(!r.request().url().startsWith(origin+'/')){external.push(r.request().url());return r.abort()}return r.continue()});
 const route=(lang==='ru'?'/ru':'')+'/srila-prabhupada/photos',input=p.locator('[name=q]'),context=p.locator('.ph-journal-context'),evidence=p.locator('.ph-journal-source'),history=p.locator('.ph-event-source');
 await p.goto(origin+route+"?view=photos");await p.waitForFunction(()=>document.querySelector('.ph-grid article[data-film-id] img')?.naturalWidth>0);
 const q=async(term,n)=>{await input.fill(term);await p.waitForFunction(n=>document.querySelector('#ph-count').textContent.startsWith(n+' '),countText(n));};
 await q('Deity installation',5);await q('Установка Божеств',5);
 for(const term of ['Kumbha Mela','Кумбха-мела']){
  await input.fill(term);await p.waitForFunction(()=>document.querySelectorAll('[data-photo]').length===0);
 }
 await q('ct05-176',1);await p.locator('[data-photo="ct05-176"]').click();
 const show=async id=>{
  await p.waitForFunction(id=>document.querySelector('.ph-dialog').open&&document.querySelector('.ph-dialog').dataset.current===id&&!document.querySelector('.ph-large').hidden,id);
  if(await p.locator('.ph-cap').isHidden())await p.locator('.ph-info').click();
  assert(await context.isHidden());assert.equal(await evidence.getAttribute('href'),null);assert.equal(await history.getAttribute('href'),null);
  const cap=index.captions[id];
  if(id==='ct05-050')assert(!(await p.locator('.ph-activity').textContent()).includes(lang==='ru'?'Установка Божеств':'Deity installation'));
  if(id==='ct05-099')assert.equal(await p.locator('.ph-activity').textContent(),lang==='ru'?'Установка Божеств':'Deity installation');
  assert.equal(await p.locator('.ph-date-source').getAttribute('href'),cap?.dateSource||null);
  assert.equal((await p.locator('#ph-caption').textContent()).includes(lang==='ru'?'10 августа':'August 10'),!!cap?.date);
 const geometry=await p.evaluate(()=>{let cap=document.querySelector('.ph-cap').getBoundingClientRect();return {captionBottom:cap.bottom,width:document.documentElement.scrollWidth}});assert(geometry.captionBottom<=p.viewportSize().height+1&&geometry.width<=w+1,JSON.stringify(geometry));};
 await show('ct05-176');for(const id of [...dates.map(c=>c.id),'ct05-050','ct05-100','ct05-177','ct24-190','ct24-193','ct24-206','ct24-207','ct24-212','ct24-213','ct30-001','ct30-003','ct36-096','ct36-132','ct46-196']){await p.evaluate(id=>location.hash=id,id);await show(id);}
 assert.deepEqual(errs,[]);assert.deepEqual(external,[]);out.push({w,lang,frameAssociations:0,exactDays:dates.length,search:true,source:true});await c.close();
}console.log(JSON.stringify({profiles:out,external:0,js:0}));
}finally{await b.close();srv.close()}})().catch(e=>{console.error(e);srv.close();process.exitCode=1});

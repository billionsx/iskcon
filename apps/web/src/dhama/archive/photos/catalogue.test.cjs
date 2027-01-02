const {webkit}=require(process.env.PLAYWRIGHT_MODULE||'playwright'),fs=require('fs'),path=require('path'),http=require('http'),assert=require('assert'),zlib=require('zlib');
const dist=process.argv[2];if(!dist)throw Error('dist required');
const html=fs.readFileSync(path.join(dist,'photo-pages/en.html'),'utf8'),boot=JSON.parse(html.match(/id="ph-data" type="application\/json">([^<]+)<\/script>/)[1]),index=JSON.parse(fs.readFileSync(path.join(dist,boot.indexUrl),'utf8')),facts=new Map();
for(const f of index.films)for(const [n,w,h,g] of f.rows)facts.set(f.id+'-'+String(n).padStart(3,'0'),{w,h,g:f.groups[g]});
assert.equal(facts.size,11138);assert.equal(boot.first.length,12);assert.equal(boot.films.length,56);assert.equal(index.films[0].id,'ct14');
assert(!facts.has('ct03-044')&&!facts.has('ct04-036')&&!facts.has('ct04-037')&&!facts.has('ct04-038')&&!facts.has('ct04-039')&&!facts.has('ct04-147'));assert(facts.has('ct33-015'));
const srv=http.createServer((req,res)=>{let p=new URL(req.url,'http://localhost').pathname;res.setHeader('Cache-Control','max-age=3600');let m=p.match(/^\/media\/sp-archive\/(small|full|o)\/(ct\d+-\d+)\.(webp|jpg)$/);if(m){let v=facts.get(m[2]);if(!v){res.statusCode=404;return res.end()}res.setHeader('Content-Type','image/svg+xml');return res.end('<svg xmlns="http://www.w3.org/2000/svg" width="'+v.w+'" height="'+v.h+'"><rect width="'+v.w+'" height="'+v.h+'" fill="#444"/></svg>')}
 if(p.startsWith('/assets/photos-')){let f=path.join(dist,p);if(!fs.existsSync(f)){res.statusCode=404;return res.end()}res.setHeader('Content-Type',p.endsWith('.js')?'text/javascript':p.endsWith('.json')?'application/json':'text/css');return res.end(fs.readFileSync(f))}
 if(p.startsWith('/assets')||p.startsWith('/fonts')){res.statusCode=404;return res.end()}
 res.setHeader('Content-Type','text/html');return res.end(fs.readFileSync(path.join(dist,'photo-pages',p.startsWith('/ru')?'ru.html':'en.html')))
});
const countText=n=>String(n).replace(/\B(?=(\d{3})+(?!\d))/g,"\u00a0");
(async()=>{await new Promise(r=>srv.listen(0,'127.0.0.1',r));let origin='http://127.0.0.1:'+srv.address().port,b=await webkit.launch(),out=[];
try{for(let w of [390,820,1440])for(let lang of ['ru','en']){
 const c=await b.newContext({viewport:{width:w,height:844},reducedMotion:'reduce',serviceWorkers:'block'}),p=await c.newPage(),errs=[],external=[],requests=[];let gate=null,release=null,failIndex=false;
 p.on('pageerror',e=>errs.push(e.message));await p.route('**/*',async r=>{let u=r.request().url();if(!u.startsWith(origin)){external.push(u);return r.abort()}requests.push(u);if(u.includes('/assets/photos-index-')&&failIndex){failIndex=false;return r.fulfill({status:503,body:'temporary'});}if(u.includes('/assets/photos-index-')&&gate)await gate;return r.continue()});
 let route=(lang==='ru'?'/ru':'')+'/srila-prabhupada/photos',originURL=origin+route;
 await p.goto(originURL);await p.waitForFunction(()=>document.querySelector('.ph-grid article[data-film-id] img')?.naturalWidth>0);assert((await p.locator('#ph-count').textContent()).startsWith(countText(11138)));
 const live=()=>p.locator('.ph-grid article').count(),max=[await live()];assert(max[0]<100);
 const initialRolls=new Set(requests.filter(x=>/photos-ct\d{2}-[^/]+\.json/.test(x)));assert(initialRolls.size<=2);
 const input=p.locator('[name=q]'),select=(n,v)=>p.locator('[name='+n+']').selectOption(v);
 async function q(n){await p.waitForFunction(n=>{let count=document.querySelector('#ph-count').textContent;return n?count.startsWith(n+' '):document.querySelectorAll('.ph-grid article').length===0},n?countText(n):0);max.push(await live());assert(max.at(-1)<100);}
 await select('film','ct14');await q(216);
 for(const term of ['Нью-Йорк','Нью-Йорк 1976','New-York','New York 1976','Нью‑Йорк']){await input.fill(term);await q(216);}
 for(const [term,n] of [['CT14-001',1],['ct14-146',1],['CT14-1',100],['ct14-01',10],['CT14-999',0],['CT14 001',1],['CT14-',216]]){await input.fill(term);await q(n);}
 await input.fill('');await select('film','ct08');await q(222);await select('year','1976');await q(202);await select('place','Paris');await q(202);
 await input.fill('CT08-208');await q(1);await p.waitForFunction(()=>document.querySelector('[data-photo="ct08-208"] img')?.naturalWidth>0);await p.locator('[data-photo="ct08-208"]').click();await p.waitForFunction(()=>document.querySelector('.ph-dialog').open&&!document.querySelector('.ph-large').hidden);assert((await p.locator('#ph-caption').textContent()).includes(lang==='ru'?'Париж':'Paris'));assert((await p.locator('.ph-source').textContent()).includes(lang==='ru'?'Мурали Вадана':'Murali Vadana'));assert((await p.locator('.ph-credit').textContent()).includes('BBT'));assert(!/групповая атрибуция|Журнал архива|Group attribution|Scanning journal/i.test(await p.locator('.ph-credit').textContent()));assert.equal(new URL(p.url()).hash,'#ct08-208');await p.keyboard.press('Escape');await p.waitForFunction(()=>!document.querySelector('.ph-dialog').open);assert.equal(await input.inputValue(),'CT08-208');
 await p.locator('[type=reset]').click();await q(11138);
 await p.evaluate(()=>location.hash='ct60-209');await p.waitForFunction(()=>document.querySelector('.ph-dialog').open&&document.querySelector('.ph-original').textContent==='CT60-209'&&!document.querySelector('.ph-large').hidden);max.push(await live());assert(max.at(-1)<100);await p.keyboard.press('ArrowLeft');await p.waitForFunction(()=>document.querySelector('.ph-original').textContent==='CT60-208'&&!document.querySelector('.ph-large').hidden);
 await p.evaluate(()=>{let stage=document.querySelector('.ph-image-stage');const send=(t,x)=>{let e=new Event(t,{bubbles:true});Object.defineProperty(e,'changedTouches',{value:[{clientX:x}]});stage.dispatchEvent(e)};send('touchstart',260);send('touchend',120);});await p.waitForFunction(()=>document.querySelector('.ph-original').textContent==='CT60-209');
 if(w!==1440)await p.setViewportSize({width:w===390?820:390,height:844});await p.keyboard.press('Escape');await p.waitForFunction(()=>!document.querySelector('.ph-dialog').open);
 await p.waitForFunction(()=>document.activeElement?.dataset?.photo==='ct60-209');assert((await p.locator('[data-photo="ct60-209"]').boundingBox()).y<844);
 await p.evaluate(()=>window.scrollTo(0,0));await p.waitForFunction(()=>!!document.querySelector('[data-photo="ct14-001"]'));max.push(await live());assert(max.at(-1)<100);
 // Sample eight scroll positions across the full document without creating all cards.
 for(let frac of [.08,.16,.27,.41,.55,.69,.82,.94]){
  await p.evaluate(f=>{let g=document.querySelector('.ph-grid');window.scrollTo(0,scrollY+g.getBoundingClientRect().top+(g.scrollHeight-innerHeight)*f);},frac);await p.waitForTimeout(130);
  max.push(await live());assert(max.at(-1)<100);assert(await p.locator('.ph-grid article').evaluateAll(a=>a.some(x=>{let r=x.getBoundingClientRect();return r.top<innerHeight&&r.bottom>0;})));
 }
 await p.evaluate(()=>window.scrollTo(0,0));await p.waitForFunction(()=>!!document.querySelector('[data-photo="ct14-001"]'));
 await input.fill('CT14-001');await q(1);await p.locator('[data-photo="ct14-001"]').click();await p.waitForFunction(()=>document.querySelector('.ph-dialog').open);await p.goBack();await p.waitForFunction(()=>!document.querySelector('.ph-dialog').open);assert.equal(await input.inputValue(),'CT14-001');await p.goForward();await p.waitForFunction(()=>document.querySelector('.ph-dialog').open);await p.keyboard.press('Escape');await p.waitForFunction(()=>!document.querySelector('.ph-dialog').open);
 await input.fill('CT03-044');await q(0);await p.evaluate(()=>location.hash='ct03-044');await p.waitForFunction(()=>document.querySelector('#ph-address-status').textContent.includes('CT03-044'));assert(!requests.some(x=>x.includes('/media/sp-archive/')&&x.includes('ct03-044')));
 assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true);
 // Cold index failure and explicit retry; retain a query entered before the index arrives.
 failIndex=true;await p.goto(originURL);await p.locator('#ph-retry').waitFor({state:'visible'});assert.equal(await p.locator('.ph-grid article').count(),12);gate=new Promise(r=>release=r);await input.fill('CT60-209');await p.locator('#ph-retry').click();release();gate=null;await q(1);assert.equal(await input.inputValue(),'CT60-209');assert.equal(new URL(p.url()).searchParams.get('q'),'CT60-209');assert.equal(await p.locator('#ph-index-error').isHidden(),true);
 assert.deepEqual(errs,[]);assert.deepEqual(external,[]);
 out.push({w,lang,initialRolls:initialRolls.size,scrollSamples:8,indexRetry:true,syntheticSwipe:true,rotated:w!==1440,maxDom:Math.max(...max),rollRequests:new Set(requests.filter(x=>/photos-ct\d{2}-[^/]+\.json/.test(x))).size,mediaRequests:requests.filter(x=>x.includes('/media/sp-archive/')).length});await c.close();
}}finally{await b.close();await new Promise(r=>srv.close(r))}console.log(JSON.stringify({profiles:out,htmlBytes:Buffer.byteLength(html),indexBytes:fs.statSync(path.join(dist,boot.indexUrl)).size,indexGzip:zlib.gzipSync(fs.readFileSync(path.join(dist,boot.indexUrl))).length,films:56,count:11138}))
})().catch(e=>{console.error(e);process.exit(1)});

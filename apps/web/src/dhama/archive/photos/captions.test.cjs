const {webkit}=require(process.env.PLAYWRIGHT_MODULE||'playwright'),fs=require('fs'),path=require('path'),http=require('http'),assert=require('assert'),zlib=require('zlib');
const dist=process.argv[2];if(!dist)throw Error('dist required');
const html=fs.readFileSync(path.join(dist,'photo-pages/en.html'),'utf8'),boot=JSON.parse(html.match(/id="ph-data" type="application\/json">([^<]+)<\/script>/)[1]),index=JSON.parse(fs.readFileSync(path.join(dist,boot.indexUrl),'utf8')),facts=new Map();
for(const f of index.films)for(const [n,w,h,g] of f.rows)facts.set(f.id+'-'+String(n).padStart(3,'0'),{w,h,g:f.groups[g]});
assert.equal(facts.size,11140);assert.equal(boot.first.length,12);assert.equal(boot.films.length,56);assert.equal(index.films[0].id,'ct14');
assert(!facts.has('ct03-044')&&!facts.has('ct04-036')&&!facts.has('ct04-037')&&!facts.has('ct04-038')&&!facts.has('ct04-039')&&!facts.has('ct04-147'));assert(facts.has('ct33-015'));
const srv=http.createServer((req,res)=>{let p=new URL(req.url,'http://localhost').pathname;res.setHeader('Cache-Control','max-age=3600');let m=p.match(/^\/media\/sp-archive\/(small|full|o)\/(ct\d+-\d+)\.(webp|jpg)$/);if(m){let v=facts.get(m[2]);if(!v){res.statusCode=404;return res.end()}res.setHeader('Content-Type','image/svg+xml');return res.end('<svg xmlns="http://www.w3.org/2000/svg" width="'+v.w+'" height="'+v.h+'"><rect width="'+v.w+'" height="'+v.h+'" fill="#444"/></svg>')}
 if(p.startsWith('/assets/photos-')){let f=path.join(dist,p);if(!fs.existsSync(f)){res.statusCode=404;return res.end()}res.setHeader('Content-Type',p.endsWith('.js')?'text/javascript':p.endsWith('.json')?'application/json':'text/css');return res.end(fs.readFileSync(f))}
 if(p.startsWith('/assets')||p.startsWith('/fonts')){res.statusCode=404;return res.end()}
 res.setHeader('Content-Type','text/html');return res.end(fs.readFileSync(path.join(dist,'photo-pages',p.startsWith('/ru')?'ru.html':'en.html')))
});
const countText=n=>String(n).replace(/\B(?=(\d{3})+(?!\d))/g,"\u00a0");
const overlays=Object.values(index.captions);assert.equal(overlays.length,124);
assert.equal(overlays.filter(c=>c.year).length,62);assert.equal(overlays.filter(c=>c.place).length,107);assert.equal(overlays.filter(c=>c.author).length,104);
assert.equal(overlays.filter(c=>c.activity).length,102);assert.equal(overlays.filter(c=>c.event).length,5);
assert.equal([...facts.values()].filter(p=>p.g.year).length,9573);assert.equal([...facts.values()].filter(p=>p.g.place).length,10693);
for(const c of overlays){assert(facts.has(c.id));const u=new URL(c.source);assert.equal(u.origin,'https://yoga.krishna.com');assert.equal(u.searchParams.get('image'),c.id.toUpperCase()+'.jpg');for(const k of ['year','place','author'])if(c[k]&&facts.get(c.id).g[k])assert.equal(c[k],facts.get(c.id).g[k]);}
assert.equal(overlays.filter(c=>c.author&&!facts.get(c.id).g.author).length,12);
assert.equal([...facts.values()].filter(p=>p.g.author).length,2521);
for(const id of ['ct08-006','ct08-212','ct08-217','ct08-222']){assert.equal(index.captions[id].year,'');assert.equal(index.captions[id].author,'');assert.equal(facts.get(id).g.year,'');assert.equal(facts.get(id).g.author,'');}
(async()=>{await new Promise(r=>srv.listen(0,'127.0.0.1',r));let origin='http://127.0.0.1:'+srv.address().port,b=await webkit.launch(),out=[];
try{for(let w of [390,820,1440])for(let lang of ['ru','en']){
 const c=await b.newContext({viewport:{width:w,height:844},reducedMotion:'reduce',serviceWorkers:'block'}),p=await c.newPage(),errs=[],external=[];
 p.on('pageerror',e=>errs.push(e.message));await p.route('**/*',r=>{if(!r.request().url().startsWith(origin+'/')){external.push(r.request().url());return r.abort()}return r.continue()});
 const route=(lang==='ru'?'/ru':'')+'/srila-prabhupada/photos',input=p.locator('[name=q]'),activity=p.locator('.ph-activity'),evidence=p.locator('.ph-caption-source');
 await p.goto(origin+route);await p.waitForFunction(()=>document.querySelector('.ph-grid article[data-film-id] img')?.naturalWidth>0);
 const q=async(term,n)=>{await input.fill(term);await p.waitForFunction(n=>document.querySelector('#ph-count').textContent.startsWith(n+' '),countText(n));};
 await q('japa',4);await q('джапу',3);await q('palanquin',3);await q('Париж джапу',2);await q('1976 japa',1);await q('Eiffel',1);await q('Эйфелевой',1);await q('1973-08-10',5);await q('10.08.1973 Париж',5);await input.fill('1973-08-11');await p.waitForFunction(()=>document.querySelector('#ph-count').textContent.includes(document.documentElement.lang==='ru'?'Ничего':'No photographs'));
 await q('japa',4);await p.locator('[name=year]').selectOption('unknown');await p.waitForFunction(()=>document.querySelector('#ph-count').textContent.startsWith('2 '));
 await p.locator('[data-photo="ct08-217"]').click();
 const show=async id=>{await p.waitForFunction(id=>document.querySelector('.ph-dialog').open&&document.querySelector('.ph-original').textContent===id.toUpperCase()&&!document.querySelector('.ph-large').hidden,id);let cap=index.captions[id];if(cap){assert(await evidence.isVisible());assert.equal(await evidence.getAttribute('href'),cap.source);let text=[lang==='ru'?cap.activityRu:cap.activity,lang==='ru'?cap.eventRu:cap.event].filter(Boolean).join(' · ');assert.equal(await activity.textContent(),text);assert.equal(await activity.isVisible(),!!text);}else{assert(await activity.isHidden());assert(await evidence.isHidden());assert.equal(await evidence.getAttribute('href'),null);}
 const geometry=await p.evaluate(()=>{let pic=document.querySelector('.ph-large').getBoundingClientRect(),cap=document.querySelector('.ph-cap').getBoundingClientRect(),link=document.querySelector('.ph-caption-source').getBoundingClientRect();return {picHeight:pic.height,captionTop:cap.top,captionBottom:cap.bottom,linkHeight:link.height,width:document.documentElement.scrollWidth}});assert(geometry.picHeight>0&&geometry.captionBottom<=845&&geometry.width<=w+1,JSON.stringify(geometry));if(cap)assert(geometry.linkHeight>=44);};
 await show('ct08-217');assert(!(await p.locator('#ph-caption').textContent()).includes('1976'));assert(!(await p.locator('.ph-source').textContent()).includes(lang==='ru'?'Мурали':'Murali'));
 await p.evaluate(()=>location.hash='ct08-222');await show('ct08-222');await p.evaluate(()=>location.hash='ct08-221');await show('ct08-221');
 await p.evaluate(()=>location.hash='ct08-066');await show('ct08-066');assert((await p.locator('#ph-caption').textContent()).includes('1976'));
 await p.evaluate(()=>location.hash='ct01-088');await show('ct01-088');await p.evaluate(()=>location.hash='ct07-158');await show('ct07-158');
 await p.evaluate(()=>location.hash='ct60-104');await show('ct60-104');assert((await activity.textContent()).includes(lang==='ru'?'портретом':'portrait'));assert((await p.locator('.ph-source').textContent()).includes(lang==='ru'?'Ядубара':'Yadubara'));await p.evaluate(()=>location.hash='ct60-105');await show('ct60-105');await p.evaluate(()=>location.hash='ct04-173');await show('ct04-173');assert(!(await p.locator('#ph-caption').textContent()).match(/19\d{2}/));await p.evaluate(()=>location.hash='ct05-099');await show('ct05-099');let day=await p.locator('#ph-caption').textContent();assert(day.includes(lang==='ru'?'10 августа 1973':'August 10, 1973'));assert.equal(await p.locator('.ph-event-source').getAttribute('href'),'https://vedabase.io/en/library/letters/letter-to-karandhara-70/');await p.evaluate(()=>location.hash='ct05-100');await show('ct05-100');assert(!(await p.locator('#ph-caption').textContent()).includes(lang==='ru'?'10 августа':'August 10'));
 assert.deepEqual(errs,[]);assert.deepEqual(external,[]);out.push({w,lang,records:124,activity:102,historicalEvents:5,search:true,source:true});await c.close();
}console.log(JSON.stringify({profiles:out,external:0,js:0}));
}finally{await b.close();srv.close()}})().catch(e=>{console.error(e);srv.close();process.exitCode=1});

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


assert.equal(boot.cities.length,35);
const aliases=new Map(),counts=new Map(),rows=new Map();
let excluded=0,missing=0,unmapped=0;
for(const city of boot.cities){counts.set(city.id,0);for(const a of city.aliases){assert(!aliases.has(a));aliases.set(a,city);}excluded+=city.exclude.length;assert(/^https:\/\/www\.geonames\.org\/\d+\/$/.test(city.coords));assert(Number.isFinite(city.lat)&&Number.isFinite(city.lng));}
assert.equal(aliases.size,36);assert.equal(excluded,8);
for(const [id,p] of facts){const place=index.captions[id]?.place||p.g.place,c=aliases.get(place);if(!place){missing++;rows.set(id,null)}else if(!c||c.exclude.includes(id)){unmapped++;rows.set(id,null)}else{counts.set(c.id,counts.get(c.id)+1);rows.set(id,c.id)}}
const mapped=[...counts.values()].reduce((a,b)=>a+b,0);
assert.equal(mapped+missing+unmapped,11138);
assert.equal(counts.get("place-washington-dc"),154);
const countText=n=>String(n).replace(/\B(?=(\d{3})+(?!\d))/g,"\u00a0");
(async()=>{await new Promise(r=>srv.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+srv.address().port,b=await webkit.launch(),out=[];
try{for(const w of [390,820,1440])for(const lang of ['ru','en']){
 const h=w===390?844:w===820?1180:900,c=await b.newContext({viewport:{width:w,height:h},reducedMotion:"reduce",serviceWorkers:"block",hasTouch:w<1069}),p=await c.newPage(),errs=[],external=[],requests=[];let failMap=false,failPlace=false;
 p.setDefaultTimeout(15000);p.on('pageerror',e=>errs.push(e.message));await p.route('**/*',r=>{const url=r.request().url();if(!url.startsWith(origin+'/')){external.push(url);return r.abort()}requests.push(url);if(failPlace&&url.includes("/assets/photos-places-")){failPlace=false;return r.fulfill({status:503,body:"temporary"});}if(failMap&&url.includes("/assets/photos-map-")){failMap=false;return r.fulfill({status:503,body:'temporary'});}return r.continue();});
 const route=(lang==='ru'?'/ru':'')+'/srila-prabhupada/photos';
 const map=p.locator('.ph-map-section'),grid=p.locator('.ph-grid'),bar=p.locator('.ph-view-bar'),summary=p.locator('#ph-count');
 const waitCount=n=>p.waitForFunction(n=>document.querySelector('#ph-count').textContent.startsWith(n+" "),countText(n));
 const waitMap=()=>p.waitForFunction(()=>!document.querySelector('.ph-map-section').hidden&&document.querySelector('.ph-world path').getAttribute('d')&&document.querySelectorAll('.ph-map-marker').length>0);
 const countMarkers=()=>p.locator('.ph-map-marker').evaluateAll(a=>a.reduce((n,x)=>n+Number(x.dataset.count),0));
 await p.goto(origin+route);await bar.waitFor({state:"visible"});assert.equal(requests.some(u=>u.includes("/assets/photos-map-")),false);
 await p.locator('[data-view="map"]').click();await waitMap();assert(await grid.isHidden());assert.equal(await p.locator('[data-view="map"]').getAttribute('aria-pressed'),'true');assert((await summary.textContent()).startsWith(countText(mapped)));assert.equal(await countMarkers(),mapped);
 const initial=await p.locator('.ph-map-marker').count();assert(initial<35&&initial>1);
 const metrics=await p.evaluate(()=>{const read=s=>{const el=document.querySelector(s),c=getComputedStyle(el),r=el.getBoundingClientRect();return {size:c.fontSize,line:c.lineHeight,spacing:c.letterSpacing,weight:c.fontWeight,color:c.color,bg:c.backgroundColor,radius:c.borderRadius,x:r.x,y:r.y,w:r.width,h:r.height}};return {map:read(".ph-map-wrap"),marker:read(".ph-map-marker"),badge:read(".ph-map-badge"),control:read("[data-map-zoom=in]"),credit:read(".ph-map-credit"),nav:read("[data-view=map]"),title:read("h1"),count:read("#ph-count"),gap:getComputedStyle(document.querySelector(".ph-map-controls")).gap,land:getComputedStyle(document.querySelector(".ph-land")).fill};});
 assert(metrics.control.w>=44&&metrics.control.h>=44&&metrics.marker.w>=44&&metrics.marker.h>=44&&metrics.nav.h>=44);
 if(process.env.MAP_EVIDENCE)await p.screenshot({path:"map-"+lang+"-"+w+".png"});
 await p.evaluate(()=>{const data=window.mapFrames={samples:[],active:true};let last=performance.now();function tick(t){if(!data.active)return;if(t>=last)data.samples.push(t-last);last=t;requestAnimationFrame(tick);}requestAnimationFrame(tick);});
 assert((await p.locator('[data-missing="unknown"]').textContent()).includes(countText(missing)));assert((await p.locator('[data-missing="unmapped"]').textContent()).includes(countText(unmapped)));
 assert.equal(await p.locator('.ph-map-credit a').first().getAttribute('href'),'https://www.geonames.org/export/');assert((await p.locator('.ph-map-credit').textContent()).includes('GeoNames CC BY'));
 const clip=await p.locator('.ph-world').getAttribute('viewBox');
 await p.locator('.ph-map-marker[data-cities]:not([data-cities="1"])').first().click();await p.waitForFunction(old=>document.querySelector('.ph-world').getAttribute('viewBox')!==old,clip);
 const zoomed=await p.locator('.ph-world').getAttribute('viewBox');assert(+zoomed.split(' ')[2]<+clip.split(' ')[2]);
 await p.locator('[data-map-reset]').click();await p.waitForFunction(n=>[...document.querySelectorAll('.ph-map-marker')].reduce((s,x)=>s+Number(x.dataset.count),0)===n,mapped);
 const pinchStart=await p.locator('.ph-world').getAttribute('viewBox');
 await p.locator('.ph-map-wrap').evaluate(el=>{const r=el.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2,send=(kind,id,dx)=>el.dispatchEvent(new PointerEvent(kind,{bubbles:true,pointerId:id,pointerType:"touch",button:0,clientX:x+dx,clientY:y}));send("pointerdown",1,-35);send("pointerdown",2,35);send("pointermove",2,100);send("pointerup",2,100);send("pointerup",1,-35);});
 await p.waitForFunction(old=>+document.querySelector('.ph-world').getAttribute('viewBox').split(' ')[2]<+old.split(' ')[2],pinchStart);
 await p.locator('[data-map-reset]').click();await p.waitForFunction(n=>[...document.querySelectorAll('.ph-map-marker')].reduce((s,x)=>s+Number(x.dataset.count),0)===n,mapped);
 await p.locator('[data-map-zoom="in"]').click();await p.waitForFunction(old=>document.querySelector('.ph-world').getAttribute('viewBox')!==old,clip);
 const beforePan=await p.locator('.ph-world').getAttribute('viewBox');await p.locator('.ph-map-wrap').focus();await p.keyboard.press('ArrowRight');await p.waitForFunction(old=>document.querySelector('.ph-world').getAttribute('viewBox')!==old,beforePan);
 await p.locator('[data-map-reset]').click();await p.waitForFunction(n=>[...document.querySelectorAll('.ph-map-marker')].reduce((s,x)=>s+Number(x.dataset.count),0)===n,mapped);
 const motion=await p.evaluate(()=>{window.mapFrames.active=false;let samples=window.mapFrames.samples.filter(x=>x>0).sort((a,b)=>a-b);return {samples:samples.length,over34:samples.filter(x=>x>34).length,p95:samples.length?Math.round(samples[Math.floor(samples.length*.95)]):null,max:samples.length?Math.round(samples.at(-1)):null};});
 await p.locator('.ph-map-list summary').click();await p.locator('.ph-city-list [data-city="place-washington-dc"]').click();await waitCount(154);assert(await map.isHidden());assert.equal(new URL(p.url()).searchParams.get('city'),'place-washington-dc');
 assert(await p.locator('.ph-grid article').evaluateAll((a,allowed)=>a.every(el=>allowed.includes(el.id)),[...rows].filter(([,id])=>id==="place-washington-dc").map(([id])=>id)));
 await p.goBack();await waitMap();assert.equal(await countMarkers(),mapped);await p.goForward();await waitCount(154);assert(await map.isHidden());
 await p.locator('.ph-city-filter').click();await waitCount(11138);
 await p.goto(origin+route+'?view=map');await waitMap();await p.locator('[data-missing="unknown"]').click();await waitCount(missing);assert(await map.isHidden());assert.equal(new URL(p.url()).searchParams.get('city'),'unknown');
 await p.goto(origin+route+'?view=map');await waitMap();await p.locator('[data-missing="unmapped"]').click();await waitCount(unmapped);assert(await map.isHidden());
 // Exact photo → source-backed city → common place sheet → map → Back to same photo.
 await p.goto(origin+route+'#ct05-099');await p.waitForFunction(()=>document.querySelector('.ph-dialog').open&&document.querySelector('.ph-large').naturalWidth>0);await p.locator('.ph-info').click();await p.locator('.ph-photo-place-open svg').waitFor({state:'visible'});
 assert.equal(await p.locator('.ph-photo-place-name').textContent(),lang==='ru'?'Париж':'Paris');
 failPlace=true;await p.locator('.ph-photo-place-open').click();await p.locator('.ph-place-error').waitFor({state:'visible'});await p.locator('.ph-photo-place-open').click();const sheet=p.locator('dialog.pl-sheet#place-paris');await sheet.waitFor({state:'visible'});assert.equal(await sheet.locator('.pl-maps a').count(),2);
 if(process.env.MAP_EVIDENCE&&lang==='ru')await p.screenshot({path:"place-sheet-"+w+".png"});
 const links=await sheet.locator('.pl-maps a').evaluateAll(a=>a.map(x=>x.href));assert(links[0].includes('google.')&&links[1].includes('maps.apple.'));
 await p.keyboard.press('Escape');await sheet.waitFor({state:'hidden'});assert(await p.locator('.ph-dialog').evaluate(el=>el.open));assert(await p.locator('.ph-photo-place-open').evaluate(el=>el===document.activeElement));
 await p.locator('.ph-show-map').click();await waitMap();assert.equal(new URL(p.url()).searchParams.get('mapPlace'),'place-paris');assert(!await p.locator('.ph-dialog').evaluate(el=>el.open));assert(+ (await p.locator('.ph-world').getAttribute('viewBox')).split(' ')[2]<1000);
 await p.goBack();await p.waitForFunction(()=>document.querySelector('.ph-dialog').open&&document.querySelector('.ph-dialog').dataset.current==='ct05-099');await p.keyboard.press('Escape');await p.waitForFunction(()=>!document.querySelector('.ph-dialog').open);
 // A disputed individual frame is never upgraded merely from a journal group.
 await p.goto(origin+route+'#ct13-077');await p.waitForFunction(()=>document.querySelector('.ph-dialog').open&&document.querySelector('.ph-large').naturalWidth>0);await p.locator('.ph-info').click();assert(await p.locator('.ph-photo-place').isHidden());
 const noPlace=[...facts].find(([id,p])=>!p.g.place&&!index.captions[id]?.place)[0];await p.goto(origin+route+'#'+noPlace);await p.waitForFunction(()=>document.querySelector('.ph-dialog').open&&document.querySelector('.ph-large').naturalWidth>0);await p.locator('.ph-info').click();assert(await p.locator('.ph-photo-place').isHidden());
 // Retry is local and no marker is assigned from an unavailable map.
 failMap=true;await p.goto(origin+route+'?view=map');await p.locator('.ph-map-retry').waitFor({state:"visible"});await p.locator('.ph-map-retry').click();await waitMap();
 assert.equal(await countMarkers(),mapped);
 const leaks=await p.evaluate(()=>[document.body.innerText,...Array.from(document.querySelectorAll('[title],[aria-label],[alt]'),el=>['title','aria-label','alt'].map(k=>el.getAttribute(k)).join(' '))].filter(t=>/\bct\d{2}\b/i.test(t)));assert.deepEqual(leaks,[]);
 assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true);assert.deepEqual(errs,[]);assert.deepEqual(external,[]);out.push({w,lang,mapped,missing,unmapped,initial,cityCount:counts.size,metrics,motion,pinch:true,return:true,placeSheet:true,retry:true});await c.close();
}console.log(JSON.stringify({profiles:out,count:11138,js:0,external:0}));}
finally{await b.close();srv.close()}})().catch(e=>{console.error(e);srv.close();process.exitCode=1});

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

const orderRows=[];
for(const [id,p] of facts){const c=index.captions[id];orderRows.push({id,year:c?.year||p.g.year,place:c?.place||p.g.place,placeRu:c?.placeRu||p.g.placeRu})}
orderRows.sort((a,b)=>a.id.localeCompare(b.id,"en"));
const firstPlace=new Map();
for(const p of orderRows){const k=JSON.stringify([p.year,p.place]);if(!firstPlace.has(k))firstPlace.set(k,p.id)}
orderRows.sort((a,b)=>(a.year||"9999").localeCompare(b.year||"9999","en")||Number(!a.place)-Number(!b.place)||firstPlace.get(JSON.stringify([a.year,a.place])).localeCompare(firstPlace.get(JSON.stringify([b.year,b.place])),"en")||a.id.localeCompare(b.id,"en"));
const orderPos=new Map(orderRows.map((p,i)=>[p.id,i]));
assert.deepEqual(boot.first.map(p=>p.id),orderRows.slice(0,12).map(p=>p.id));
const undated=orderRows.filter(p=>!p.year);assert(undated.length>1000);assert.deepEqual(orderRows.slice(-undated.length),undated);
const client=fs.readFileSync(path.join(dist,html.match(/<script src="([^"]+)" defer><\/script>/)[1]),"utf8");
const cropFunction=client.match(/ function attention\(p\)\{[\s\S]*?\n \}/)[0];
const focus=new Function("p","const gridClamp=(n,a,b)=>Math.min(b,Math.max(a,n));"+cropFunction+";return attention(p);");
for(let i=0;i<30;i++){
 const w=i%2?600:300,h=i%2?300:600,focusX=(i%5)/4,focusY=((i+2)%5)/4,pos=focus({width:w,height:h,attention:[focusX,focusY]}).split(" ").map(parseFloat),scale=100/Math.min(w,h),offset=[(w*scale-100)*pos[0]/100,(h*scale-100)*pos[1]/100];
 assert(focusX*w*scale-offset[0]>=-0.001&&focusX*w*scale-offset[0]<=100.001);assert(focusY*h*scale-offset[1]>=-0.001&&focusY*h*scale-offset[1]<=100.001);
}
assert(Math.abs(parseFloat(focus({width:300,height:600}).split(" ")[1])-100/6)<1e-8);
(async()=>{await new Promise(r=>srv.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+srv.address().port,b=await webkit.launch(),out=[];
try{for(const w of [390,820,1440])for(const lang of ['ru','en']){
 const h=w===390?844:w===820?1180:900,c=await b.newContext({viewport:{width:w,height:h},reducedMotion:'reduce',serviceWorkers:'block',hasTouch:w<1069}),p=await c.newPage(),errs=[],external=[],requests=[];
 p.setDefaultTimeout(10000);p.on('pageerror',e=>errs.push(e.message));await p.route('**/*',r=>{if(!r.request().url().startsWith(origin+'/')){external.push(r.request().url());return r.abort()}requests.push(r.request().url());return r.continue()});
 const route=(lang==='ru'?'/ru':'')+'/srila-prabhupada/photos';
 async function choose(name,value){await p.locator(".ph-open-filters").click();const facet=p.locator('[data-facet="'+name+'"]');if(!await facet.evaluate(el=>el.open))await facet.locator("summary").click();await facet.locator('[data-value="'+value+'"]').click();await p.locator(".ph-filter-done").click();}
 await p.goto(origin+route+"?view=photos");await p.locator('.ph-grid-tools').waitFor({state:'visible'});
 async function geometry(){return p.evaluate(()=>{const grid=document.querySelector('.ph-grid'),tiles=[...grid.querySelectorAll('article')],r=grid.getBoundingClientRect(),first=tiles[0]?.getBoundingClientRect(),visible=tiles.filter(el=>{const r=el.getBoundingClientRect();return r.bottom>document.querySelector('.ph-toolbar').getBoundingClientRect().bottom&&r.top<innerHeight});return {ids:tiles.map(el=>el.id),visible:visible.map(el=>el.id),cols:Number(getComputedStyle(grid).gridTemplateColumns.split(' ').length),left:r.left,right:r.right,gap:getComputedStyle(grid).columnGap,round:getComputedStyle(tiles[0].querySelector('a')).borderRadius,square:tiles.every(el=>Math.abs(el.getBoundingClientRect().width-el.getBoundingClientRect().height)<1.1),tileWidth:first.width,scrollWidth:document.documentElement.scrollWidth,period:document.querySelector('#ph-period').textContent,cap:document.querySelector('.ph-grid article')?.innerText};});}
 const g=await geometry();assert(Math.abs(g.left)<1&&Math.abs(g.right-w)<1,JSON.stringify(g));assert.equal(g.gap,'1px');assert.equal(g.round,'0px');assert(g.square&&g.tileWidth>=44&&g.scrollWidth<=w+1&&g.ids.length<300&&g.cap==='');assert.equal(g.ids[0],orderRows[0].id);assert.equal(g.period,'1965 · '+(lang==='ru'?orderRows[0].placeRu:orderRows[0].place));
 const validateOrder=ids=>{for(let i=1;i<ids.length;i++)assert(orderPos.get(ids[i])===orderPos.get(ids[i-1])+1,[ids[i],ids[i-1]]);};
 validateOrder(g.ids);
 assert.equal(requests.filter(x=>/photos-ct\d{2}-[^/]+\.json/.test(x)).length,0);
 const crop=p.locator('.ph-crop'),btn=p.locator('.ph-density[data-step="-1"]');
 const before=await p.locator('.ph-grid article a img').first().evaluate(el=>getComputedStyle(el).objectFit);assert.equal(before,'cover');await crop.click();assert.equal(await crop.getAttribute('aria-pressed'),'true');assert.equal(await p.locator('.ph-grid article a img').first().evaluate(el=>getComputedStyle(el).objectFit),'contain');assert((await geometry()).square);await crop.click();
 // Sample 8 widely separated scroll positions, with explicit checks of ordering/coverage.
 let max=g.ids.length;for(const frac of [.08,.16,.27,.41,.55,.69,.82,.94]){await p.evaluate(f=>{const g=document.querySelector('.ph-grid');window.scrollTo(0,scrollY+g.getBoundingClientRect().top+(g.scrollHeight-innerHeight)*f);},frac);await p.waitForFunction(()=>{const y=document.querySelector(".ph-toolbar").getBoundingClientRect().bottom;return [...document.querySelectorAll(".ph-grid article img")].some(el=>{const r=el.getBoundingClientRect();return r.top<innerHeight&&r.bottom>y&&el.naturalWidth>0;});});let now=await geometry();max=Math.max(max,now.ids.length);assert(now.square&&now.visible.length>0&&now.ids.length<500,JSON.stringify(now));validateOrder(now.ids);assert(now.period.length>0);}
 // The end of the archive is a distinct undated section, never falsely assigned a year.
 await p.evaluate(()=>window.scrollTo(0,0));await choose('year','unknown');
 await p.waitForFunction(()=>!!document.querySelector('.ph-undated'));
 let unknown=await geometry();assert(undated.some(p=>p.id===unknown.ids[0]));assert((await p.locator('.ph-undated').textContent()).includes(lang==='ru'?'Год не записан':'Year not recorded'));assert((await p.locator('#ph-count').textContent()).startsWith(String(undated.length).replace(/\B(?=(\d{3})+(?!\d))/g,"\u00a0")));
 await choose('year','');await p.waitForFunction(()=>!document.querySelector('.ph-undated')&&document.querySelector('#ph-count').textContent.startsWith('11\u00a0138'));await p.evaluate(()=>{let g=document.querySelector('.ph-grid');window.scrollTo(0,scrollY+g.getBoundingClientRect().top+g.scrollHeight*.41);});await p.waitForFunction(()=>{const header=document.querySelector(".ph-toolbar").getBoundingClientRect().bottom;return [...document.querySelectorAll(".ph-grid [data-photo]")].some(el=>{const r=el.getBoundingClientRect();return r.top>header+10&&r.bottom<innerHeight-10&&r.left>0&&r.right<innerWidth;});});
 // A pinch must keep the very same tile at its focal point, despite row reflow.
 const pinch=await p.evaluate(()=>{const grid=document.querySelector('.ph-grid'),header=document.querySelector('.ph-toolbar').getBoundingClientRect().bottom;const el=[...grid.querySelectorAll('[data-photo]')].find(el=>{const r=el.getBoundingClientRect();return r.top>header+10&&r.bottom<innerHeight-10&&r.left>0&&r.right<innerWidth;});if(!el)return {error:'no interior tile'};const r=el.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2,id=el.dataset.photo,cols=getComputedStyle(grid).gridTemplateColumns.split(' ').length;
  const send=(name,d)=>{const e=new Event(name,{bubbles:true,cancelable:true});Object.defineProperty(e,'touches',{value:[{clientX:x-d,clientY:y},{clientX:x+d,clientY:y}]});grid.dispatchEvent(e);return e.defaultPrevented;};
  const started=send('touchstart',30),moved=send('touchmove',52);send('touchend',52);
  const after=document.elementFromPoint(x,y)?.closest('[data-photo]')?.dataset.photo;const box=document.querySelector('[data-photo="'+id+'"]')?.getBoundingClientRect();return {started,moved,cols,newCols:getComputedStyle(grid).gridTemplateColumns.split(' ').length,id,after,anchored:!!box&&x>=box.left-1&&x<=box.right+1&&y>=box.top-1&&y<=box.bottom+1};
 });
 assert(pinch.started&&pinch.moved&&pinch.newCols<pinch.cols&&pinch.anchored,JSON.stringify(pinch));assert((await geometry()).square);await p.waitForTimeout(450);
 const n=(await geometry()).cols;await p.locator('.ph-density[data-step="1"]').click();assert((await geometry()).cols===n+1);
 // Trackpad-equivalent control-wheel action (synthetic, not native hardware).
 const wheel=await p.evaluate(()=>{let grid=document.querySelector('.ph-grid'),header=document.querySelector('.ph-toolbar').getBoundingClientRect().bottom,el=[...grid.querySelectorAll('[data-photo]')].find(el=>{let r=el.getBoundingClientRect();return r.top>header+10&&r.bottom<innerHeight-10&&r.left>0&&r.right<innerWidth;});const r=el.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2,id=el.dataset.photo,event=new WheelEvent('wheel',{bubbles:true,cancelable:true,ctrlKey:true,deltaY:-20,clientX:x,clientY:y});grid.dispatchEvent(event);const box=document.querySelector('[data-photo="'+id+'"]')?.getBoundingClientRect();return {prevented:event.defaultPrevented,id,after:document.elementFromPoint(x,y)?.closest('[data-photo]')?.dataset.photo,anchored:!!box&&x>=box.left-1&&x<=box.right+1&&y>=box.top-1&&y<=box.bottom+1};});
 assert(wheel.prevented&&wheel.anchored,JSON.stringify(wheel));
 assert((await geometry()).cols===n);
 // Deep-link and whole-grid count survive sorting and sizing.
 await p.goto(origin+route+'#ct05-099');await p.waitForFunction(()=>document.querySelector('.ph-dialog').open&&document.querySelector('.ph-large').naturalWidth>0);
 assert.equal(await p.locator('.ph-dialog').getAttribute('data-current'),'ct05-099');await p.keyboard.press('Escape');await p.waitForFunction(()=>!document.querySelector('.ph-dialog').open);
 const found=await p.locator('[data-photo="ct05-099"]').boundingBox();assert(found&&found.y<h&&found.y+found.height>0);
 const leaks=await p.evaluate(()=>[document.body.innerText,...Array.from(document.querySelectorAll('[title],[aria-label],[alt]'),el=>['title','aria-label','alt'].map(k=>el.getAttribute(k)).join(' '))].filter(t=>/\bct\d{2}\b/i.test(t)));assert.deepEqual(leaks,[]);
 assert.deepEqual(errs,[]);assert.deepEqual(external,[]);out.push({w,lang,initial:g.cols,undated:undated.length,max,pinch,wheel,first:g.ids[0]});await c.close();
 // Without script, early 12 squares in the exact same chronological order.
 const ns=await b.newContext({viewport:{width:w,height:h},javaScriptEnabled:false,serviceWorkers:'block'});await ns.route('**/*',r=>!r.request().url().startsWith(origin+'/')?r.abort():r.continue());const np=await ns.newPage();await np.goto(origin+route);assert.deepEqual(await np.locator('.ph-grid article').evaluateAll(a=>a.map(el=>el.id)),orderRows.slice(0,12).map(p=>p.id));assert.equal(await np.locator('.ph-grid-tools').isHidden(),true);assert(await np.locator('.ph-overview').isVisible());await ns.close();
}console.log(JSON.stringify({profiles:out,frames:orderRows.length,external:0,js:0}));}
finally{await b.close();srv.close()}})().catch(e=>{console.error(e);srv.close();process.exitCode=1});

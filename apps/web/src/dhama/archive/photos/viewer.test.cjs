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
 const c=await b.newContext({viewport:{width:w,height:w===390?844:w===820?1180:900},reducedMotion:'no-preference',serviceWorkers:'block',hasTouch:w<1069}),p=await c.newPage(),errs=[],external=[];
 p.setDefaultTimeout(6000);p.on('pageerror',e=>errs.push(e.message));await p.route('**/*',r=>{if(!r.request().url().startsWith(origin+'/')){external.push(r.request().url());return r.abort()}return r.continue()});
 const route=(lang==='ru'?'/ru':'')+'/srila-prabhupada/photos';
 await p.addInitScript(()=>Object.defineProperty(navigator,'share',{value:async({url})=>window.sharedURL=url}));
 await p.goto(origin+route+'?place=Paris#ct05-099');
 const ready=async id=>p.waitForFunction(id=>document.querySelector('dialog.ph-dialog').dataset.current===id&&document.querySelector('.ph-large').naturalWidth>0,id);
 await ready('ct05-099');
 await p.locator('.ph-share').click();assert.equal(await p.evaluate(()=>window.sharedURL),origin+route+'#ct05-099');
 const stage=p.locator('.ph-image-stage');
 const gesture=async points=>stage.evaluate((el,points)=>{
  const r=el.getBoundingClientRect();
  for(const [name,x,y,id=1] of points)el.dispatchEvent(new PointerEvent('pointer'+name,{bubbles:true,pointerType:'touch',pointerId:id,clientX:r.left+r.width*x,clientY:r.top+r.height*y}));
 },points);
 const tap=[['down',.6,.52],['up',.6,.52]];
 await gesture([...tap,...tap]);
 const scale=()=>p.locator('.ph-frame').evaluate(el=>new DOMMatrix(el.style.transform).a);
 assert(await scale()>1);
 await gesture([['down',.45,.5],['move',.55,.5],['up',.55,.5]]);
 await ready('ct05-099');
 await gesture([...tap,...tap]);assert.equal(await scale(),1);
 await gesture([['down',.4,.5],['down',.6,.5,2],['move',.8,.5,2],['up',.8,.5,2],['up',.4,.5]]);
 assert(await scale()>1);
 await p.locator('.ph-zoom').click();assert.equal(await scale(),1);
 await gesture(tap);await p.waitForSelector('.ph-quiet');
 await gesture(tap);await p.waitForSelector('.ph-quiet',{state:'detached'});
 await gesture([['down',.5,.7],['move',.5,.32],['up',.5,.25]]);
 const panel=p.locator('.ph-cap');assert(await panel.isVisible());
 assert.equal(await p.locator('.ph-date-source').getAttribute('href'),index.captions['ct05-099'].dateSource);
 await p.locator('.ph-done').click();assert(await panel.isHidden());
 await gesture([['down',.8,.5],['move',.35,.5],['up',.2,.5]]);await ready('ct05-100');
 await gesture([['down',.5,.4],['move',.5,.72],['up',.5,.9]]);
 await p.waitForFunction(()=>document.activeElement?.dataset.photo==='ct05-100'&&!document.querySelector('.ph-dialog').open);
 assert.equal(new URL(p.url()).hash,'');assert.equal(new URL(p.url()).search,'?place=Paris');
 await p.locator('[data-photo="ct05-100"]').click();await ready('ct05-100');
 await p.keyboard.press('ArrowLeft');await ready('ct05-099');
 await p.goBack();await p.waitForFunction(()=>document.activeElement?.dataset.photo==='ct05-099');
 await p.goForward();await ready('ct05-099');await p.keyboard.press('Space');
 await p.waitForFunction(()=>document.activeElement?.dataset.photo==='ct05-099');
 await p.goto(origin+route+'#ct14-094');await ready('ct14-094');await p.locator('.ph-info').click();
 const person=p.locator('.ph-person');
 if(index.people.length){
  assert.equal(await person.getAttribute('href'),(lang==='ru'?'/ru':'')+'/disciples#sp-f77f6b2cdd2e0c51cf598819');
  assert.equal(await p.locator('.ph-person-source').getAttribute('href'),index.people[0].source);
  await p.keyboard.press('ArrowRight');await ready('ct14-095');assert.equal(await person.count(),0);
  await p.keyboard.press('ArrowLeft');await ready('ct14-094');assert(await person.isVisible());
  await person.click();await p.goBack();await ready('ct14-094');
  await p.waitForFunction(()=>document.activeElement?.classList.contains('ph-person'));
 }else assert.equal(await person.count(),0);
 assert.deepEqual(errs,[]);assert.deepEqual(external,[]);
 out.push({w,lang,gestures:true,person:index.people.length});await c.close();
}console.log(JSON.stringify({profiles:out,js:0,external:0}));
}finally{await b.close();srv.close()}})().catch(e=>{console.error(e);srv.close();process.exitCode=1});

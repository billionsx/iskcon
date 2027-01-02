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

(async()=>{await new Promise(r=>srv.listen(0,'127.0.0.1',r));let origin='http://127.0.0.1:'+srv.address().port,b=await webkit.launch(),reports=[];
try{for(const width of [820,1440])for(const lang of ["ru","en"]){
 const c=await b.newContext({viewport:{width,height:width===390?844:width===820?1180:900},reducedMotion:"no-preference",serviceWorkers:"block"}),p=await c.newPage(),errs=[],external=[];p.setDefaultTimeout(15000);p.on("pageerror",e=>errs.push(e.message));await p.route("**/*",r=>{if(!r.request().url().startsWith(origin+'/')){external.push(r.request().url());return r.abort()}return r.continue()});
 const route=(lang==="ru"?"/ru":"")+"/srila-prabhupada/photos?place=Paris#ct05-099";
 await p.goto(origin+route);await p.waitForFunction(()=>document.querySelector('.ph-dialog').dataset.current==='ct05-099'&&document.querySelector('.ph-large').naturalWidth>0);
 await p.waitForTimeout(350);
 await p.evaluate(()=>{
  const el=document.querySelector('.ph-image-stage'),track=document.querySelector('.ph-track');
  const metric=window.perf={intervals:[],timed:[],srcWrites:0,hiddenWrites:0,childChanges:0,fullMidMotion:0,resizes:[],active:true,turns:[]};
  let last=performance.now();
  function tick(t){if(metric.active){if(t>=last){metric.intervals.push(t-last);metric.timed.push({start:last,dt:t-last});}last=t;requestAnimationFrame(tick);}}
  requestAnimationFrame(tick);
  const mark=e=>{if(e.key==="ArrowLeft"||e.key==="ArrowRight")metric.turns.push(performance.now());};document.addEventListener("keydown",mark,true);
  const ro=new ResizeObserver(entries=>{for(const {contentRect:r} of entries)metric.resizes.push([Math.round(r.width*10)/10,Math.round(r.height*10)/10]);});ro.observe(el);
  const mo=new MutationObserver(ms=>{for(const m of ms){if(m.type==='childList'){metric.childChanges++;if([...m.addedNodes].some(n=>n instanceof Element&&n.matches('.ph-large'))&&[...track.getAnimations(),...track.querySelector('.ph-frame').getAnimations()].some(a=>a.playState==='running'))metric.fullMidMotion++;continue;}if(m.target.matches('.ph-before,.ph-after,.ph-preview')&&m.attributeName==='src')metric.srcWrites++;if(m.attributeName==='hidden')metric.hiddenWrites++;}});
  mo.observe(track,{subtree:true,attributes:true,attributeFilter:['src','hidden'],childList:true});
  window.stopPerf=()=>{metric.active=false;ro.disconnect();mo.disconnect();document.removeEventListener("keydown",mark,true);return metric;};
 });
 const ids=[];for(let i=0;i<12;i++){
  const old=await p.locator('.ph-dialog').getAttribute('data-current');
  await p.keyboard.press(i===0||i%4<2?'ArrowRight':'ArrowLeft');
  await p.waitForFunction(old=>document.querySelector('.ph-dialog').dataset.current!==old&&document.querySelector('.ph-large').naturalWidth>0,old);
  ids.push(await p.locator('.ph-dialog').getAttribute('data-current'));await p.waitForTimeout(340);
 }
 const result=await p.evaluate(()=>window.stopPerf());const samples=result.intervals.filter(x=>x>0).sort((a,b)=>a-b),fixed=result.timed.filter(x=>result.turns.some(t=>x.start>=t&&x.start<t+400)).map(x=>x.dt).sort((a,b)=>a-b),p95=samples[Math.floor(samples.length*.95)],stageSizes=[...new Set(result.resizes.map(x=>x.join("x")))];
 assert.equal(ids.length,12);if(!process.env.BASELINE){assert(result.srcWrites<=24,JSON.stringify(result));assert(result.childChanges<=12,JSON.stringify(result));assert.equal(result.fullMidMotion,0,JSON.stringify(result));assert(result.hiddenWrites<=36,JSON.stringify(result));}assert.deepEqual(errs,[]);assert.deepEqual(external,[]);
 reports.push({width,lang,turns:ids.length,srcWrites:result.srcWrites,hiddenWrites:result.hiddenWrites,childChanges:result.childChanges,fullMidMotion:result.fullMidMotion,stageSizes,fixed400:{n:fixed.length,over34:fixed.filter(x=>x>34).length,p95:fixed.length?Math.round(fixed[Math.floor(fixed.length*.95)]):null,max:fixed.length?Math.round(fixed.at(-1)):null},intervals:samples.length,over34:samples.filter(x=>x>34).length,p95:Math.round(p95*100)/100,max:Math.round(samples.at(-1)*100)/100});await c.close();
}console.log(JSON.stringify({profiles:reports,js:0,external:0}));}finally{await b.close();srv.close()}})().catch(e=>{console.error(e);srv.close();process.exitCode=1});

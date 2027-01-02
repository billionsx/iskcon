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
(async()=>{await new Promise(r=>srv.listen(0,'127.0.0.1',r));let origin='http://127.0.0.1:'+srv.address().port,b=await webkit.launch(),out=[];
try{for(let w of [390,820,1440])for(let lang of ['ru','en']){
 const c=await b.newContext({viewport:{width:w,height:844},reducedMotion:'reduce',serviceWorkers:'block',hasTouch:w<1069}),p=await c.newPage(),errs=[],external=[];
 p.on('pageerror',e=>errs.push(e.message));await p.route('**/*',r=>{if(!r.request().url().startsWith(origin+'/')){external.push(r.request().url());return r.abort()}return r.continue()});
 const route=(lang==='ru'?'/ru':'')+'/srila-prabhupada/photos',summary=p.locator('.ph-films summary'),details=p.locator('.ph-films'),icon=summary.locator('svg');
 await p.goto(origin+route);await p.waitForFunction(()=>document.querySelector('.ph-grid article[data-film-id] img')?.naturalWidth>0);
 assert.equal(await icon.count(),1);assert.equal(await icon.getAttribute('aria-hidden'),'true');assert.equal(await icon.locator('path').getAttribute('d'),'M0.8 0.7L5.5 5.2L10.2 0.7');
 let layout=await summary.evaluate(s=>({height:s.getBoundingClientRect().height,display:getComputedStyle(s).display,style:getComputedStyle(s).listStyleType}));
 assert(layout.height>=44&&layout.display==='flex'&&layout.style==='none');
 const turn=async expected=>{await p.waitForFunction(expected=>{let s=document.querySelector('.ph-films summary svg');let tr=getComputedStyle(s).transform;return (tr==='none'?1:new DOMMatrix(tr).d)===expected},expected)};
 await turn(1);await summary.focus();await p.keyboard.press('Enter');await p.waitForFunction(()=>document.querySelector('.ph-films').open);await turn(-1);
 await p.keyboard.press('Space');await p.waitForFunction(()=>!document.querySelector('.ph-films').open);await turn(1);
 if(w<1069)await summary.tap();else await summary.click();await p.waitForFunction(()=>document.querySelector('.ph-films').open);await turn(-1);
 await p.locator('[data-film="ct08"]').click();await p.waitForFunction(()=>!document.querySelector('.ph-films').open&&document.querySelector('[name=film]').value==='ct08'&&document.querySelector('#ph-count').textContent.startsWith('222 '));await turn(1);
 assert(await p.locator('[name=film]').evaluate(e=>document.activeElement===e));assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true);assert.deepEqual(errs,[]);assert.deepEqual(external,[]);
 out.push({w,lang,keyboard:true,touch:true,film:222,height:layout.height});await c.close();
}console.log(JSON.stringify({profiles:out,js:0,external:0}));
}finally{await b.close();srv.close()}})().catch(e=>{console.error(e);srv.close();process.exitCode=1});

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
const targetFilm=index.films.find(f=>f.id==='ct60'),codes=targetFilm.rows.map(r=>'ct60-'+String(r[0]).padStart(3,'0'));
try {for(let w of [390,820,1440])for(let lang of ['ru','en']){
 const ctx=await b.newContext({viewport:{width:w,height:844},reducedMotion:'reduce',serviceWorkers:'block'}),p=await ctx.newPage(),errs=[],external=[];
 p.on('pageerror',e=>errs.push(e.message));await p.route('**/*',r=>{if(!r.request().url().startsWith(origin+'/')){external.push(r.request().url());return r.abort()}return r.continue()});
 const route=(lang==='ru'?'/ru':'')+'/srila-prabhupada/photos';
 const focus=async code=>{await p.waitForFunction(c=>document.activeElement?.dataset.photo===c,code,{timeout:3000})};
 const snap=()=>p.evaluate(()=>{let a=document.activeElement,r=a.getBoundingClientRect();let x=(Math.max(r.left,0)+Math.min(r.right,innerWidth))/2,y=(Math.max(r.top,0)+Math.min(r.bottom,innerHeight))/2;return {code:a.dataset.photo||'',focusVisible:a.matches(':focus-visible'),top:r.top,bottom:r.bottom,viewport:innerHeight,inView:r.bottom>0&&r.top<innerHeight,hit:document.elementFromPoint(x,y)?.closest('[data-photo]')===a,dom:document.querySelectorAll('.ph-grid article').length,scroll:scrollY}});
 await p.goto(origin+route);await p.waitForFunction(()=>document.querySelector('.ph-grid article[data-film-id] img')?.naturalWidth>0);
 await p.locator('[name=film]').selectOption('ct60');await p.waitForFunction(()=>document.querySelector('#ph-count').textContent.startsWith('209 '));
 await p.locator('[name=film]').focus();await p.keyboard.press('Tab');await p.keyboard.press('Tab');await focus(codes[0]);
 let max=await p.locator('.ph-grid article').count(),start=await snap();
 for(let i=1;i<=60;i++){await p.keyboard.press('Tab');await focus(codes[i]);max=Math.max(max,await p.locator('.ph-grid article').count());}
 const selected=codes[60],before=await snap();assert(before.scroll>start.scroll);assert(max<100);
 await p.keyboard.press('Enter');await p.waitForFunction(id=>document.querySelector('.ph-dialog').open&&document.querySelector('.ph-original').textContent===id.toUpperCase()&&!document.querySelector('.ph-large').hidden,selected);
 await p.keyboard.press('ArrowRight');await p.waitForFunction(id=>document.querySelector('.ph-original').textContent===id.toUpperCase()&&!document.querySelector('.ph-large').hidden,codes[61]);
 let changed=w===390?820:w===820?390:820;await p.setViewportSize({width:changed,height:844});
 await p.keyboard.press('Escape');await p.waitForFunction(()=>!document.querySelector('.ph-dialog').open);await focus(selected);await p.waitForTimeout(170);
 const returned=await snap();assert(returned.inView&&returned.focusVisible&&returned.hit,JSON.stringify(returned));
 assert.equal(await p.locator('[name=film]').inputValue(),'ct60');
 await p.keyboard.press('Shift+Tab');await focus(codes[59]);await p.keyboard.press('Tab');await focus(selected);await p.keyboard.press('Tab');await focus(codes[61]);
 // Additional distinct path: keep focus on a far-away tile while its grid itself changes columns.
 await p.setViewportSize({width:w,height:844});await p.waitForTimeout(170);let after=await snap();
 assert.equal(after.code,codes[61],JSON.stringify(after));assert(after.inView&&after.focusVisible&&after.hit,JSON.stringify(after));
 await p.keyboard.press('Tab');await focus(codes[62]);assert.deepEqual(errs,[]);assert.deepEqual(external,[]);
 out.push({w,lang,selected,before,returned,after,next:codes[62],max});await ctx.close();
}
const keyboardProfiles=out.splice(0);
for(let mode of ['touch','mouse','wheel'])for(let lang of ['ru','en']){
 const ctx=await b.newContext({viewport:{width:390,height:844},hasTouch:mode==='touch',reducedMotion:'reduce',serviceWorkers:'block'}),p=await ctx.newPage(),external=[];
 await p.route('**/*',r=>{if(!r.request().url().startsWith(origin+'/')){external.push(r.request().url());return r.abort()}return r.continue()});
 const route=(lang==='ru'?'/ru':'')+'/srila-prabhupada/photos';
 await p.goto(origin+route);await p.waitForFunction(()=>document.querySelector('.ph-grid article[data-film-id] img')?.naturalWidth>0);
 await p.locator('[name=film]').selectOption('ct60');
 // Pointer-only click on first visible tile after manual scroll.
 await p.locator('.ph-grid article:nth-child(8)').scrollIntoViewIfNeeded();await p.waitForTimeout(150);
 let tile=p.locator('.ph-grid article').filter({has:p.locator('[data-photo="ct60-008"]')}).locator('a');
 if(mode==='touch')await tile.tap();else if(mode==='wheel'){await tile.focus();await p.keyboard.press('Enter');}else await tile.click();
 await p.waitForFunction(()=>document.querySelector('.ph-dialog').open&&!document.querySelector('.ph-large').hidden);
 if(mode==='touch')await p.locator('.ph-close').tap();else if(mode==='wheel')await p.keyboard.press('Escape');else await p.locator('.ph-close').click();
 await p.waitForFunction(()=>!document.querySelector('.ph-dialog').open);
 if(mode==='wheel'){await p.mouse.wheel(0,1);await p.waitForTimeout(170);}
 let before=await p.evaluate(()=>({code:document.activeElement?.dataset.photo||'',keyboard:document.activeElement?.matches(':focus-visible'),scroll:scrollY}));
 await p.setViewportSize({width:820,height:844});await p.waitForTimeout(200);
 let after=await p.evaluate(()=>({code:document.activeElement?.dataset.photo||'',keyboard:document.activeElement?.matches(':focus-visible'),scroll:scrollY}));
 assert.deepEqual(external,[]);if(mode!=='wheel')assert.equal(after.scroll,before.scroll,'pointer-only resize moved scroll');else assert.equal(after.code,before.code,'wheel resize lost the focused code');out.push({mode,lang,before,after});await ctx.close();

 }
console.log(JSON.stringify({profiles:keyboardProfiles,pointer:out,external:0,js:0}));
}finally{await b.close();srv.close()}
})().catch(e=>{console.error(e);srv.close();process.exitCode=1});

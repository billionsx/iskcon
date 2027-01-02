const {webkit}=require(process.env.PLAYWRIGHT_MODULE||'playwright'),fs=require('fs'),http=require('http'),path=require('path'),assert=require('assert');
const dir=process.argv[2];assert(JSON.parse(fs.readFileSync(dir+'/fixture-info.json')).synthetic===true);const I=JSON.parse(fs.readFileSync(dir+'/index.json')),all=new Array(I.count);
for(const [p,l,h,g,o] of I.spans)for(let k=l;k<=h;k++)all[o+k-l]=p+'-'+String(k).padStart(3,'0');for(const[c,g,o] of I.opaque)all[o]=c;
const codes=new Set(all),html=fs.readFileSync(path.join(__dirname,'virtual-compact-prototype.html'),'utf8'),svg='<svg xmlns="http://www.w3.org/2000/svg" width="300" height="200"><rect width="300" height="200" fill="#555"/></svg>';
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const link=(u,code)=>{const s=new URLSearchParams(u.search);s.set('photo',code);return '/archive?'+s+'#'+code};
let hits={index:0,shard:0,small:0,full:0},holdIndex=false,releaseIndex;
function pageHTML(u){const code=u.searchParams.get('photo'),lang=u.searchParams.get('lang')==='ru'?'ru':'en';const title=lang==='ru'?'Фото':'Photo';const p=new URLSearchParams(u.search);p.delete('photo');let fallback='';
 if(code&&codes.has(code)){fallback='<h1>'+title+' '+esc(code)+'</h1><img src="/full/'+esc(code)+'" width="300" height="200" alt="'+esc(code)+'"><a href="/archive?'+esc(p.toString())+'">'+(lang==='ru'?'Назад к архиву':'Back to archive')+'</a><a href="/full/'+esc(code)+'">'+(lang==='ru'?'Открыть кадр':'Open photograph')+'</a>'}
 else if(code){fallback='<p role=status>'+ (lang==='ru'?'Фотография не найдена':'Photograph not found')+'</p><a href="/archive?'+esc(p.toString())+'">Archive</a>'}
 else fallback='<h1>'+ (lang==='ru'?'Первые 12 записей':'First 12 records')+'</h1>'+all.slice(0,12).map(c=>'<a data-fallback-code="'+esc(c)+'" href="'+esc(link(u,c))+'"><img width="300" height="200" src="/small/'+esc(c)+'" loading="lazy" alt="'+esc(c)+'">'+esc(c)+'</a>').join('');
 return html.replace('<!doctype html>','<!doctype html><html lang="'+lang+'" data-native-links>').replace('<div id=space>','<noscript><style>#startup,header button,header input{display:none!important}#grid{height:100%!important}</style></noscript><section id=fallback>'+fallback+'</section><div id=space>');
}
const server=http.createServer(async(req,res)=>{const u=new URL(req.url,'http://localhost'),p=u.pathname;res.setHeader('Cache-Control','no-store');if(p==='/previous')return res.end('<h1>After gallery</h1>');if(p==='/index.json'){hits.index++;if(holdIndex)await new Promise(r=>releaseIndex=r);res.setHeader('Content-Type','application/json');return res.end(JSON.stringify(I))}
 let m=p.match(/^\/shard\/(\d+)$/);if(m){hits.shard++;res.setHeader('Content-Type','application/json');return res.end(fs.readFileSync(dir+'/shard-'+m[1].padStart(5,'0')+'.json'))}
 m=p.match(/^\/(small|full)\/(.+)$/);if(m&&codes.has(m[2])){hits[m[1]]++;res.setHeader('Content-Type','image/svg+xml');return res.end(svg)}
 res.setHeader('Content-Type','text/html');return res.end(pageHTML(u));
});
(async()=>{await new Promise(r=>server.listen(0,'127.0.0.1',r));const base='http://127.0.0.1:'+server.address().port,b=await webkit.launch(),out=[];
 for(const [width,height] of [[390,844],[820,1180],[1440,900]])for(const lang of ['ru','en']){
  const c=await b.newContext({viewport:{width,height}}),p=await c.newPage(),errs=[],outside=[];p.on('pageerror',e=>errs.push(e.message));await c.route('**/*',r=>r.request().url().startsWith(base+'/')?r.continue():(outside.push(r.request().url()),r.abort()));
  await p.goto(base+'/archive?lang='+lang+'&ref=fixture');await p.waitForFunction(()=>window.ready);
  assert.equal(await p.locator('#fallback').isVisible(),false);assert.equal(await p.locator('a.tile[tabindex="0"]').count(),1);await p.locator('#q').focus();await p.keyboard.press('Tab');assert.equal(await p.evaluate(()=>audit().focusLink),all[0]);
  // Native anchors support actual browser traversal and bounded roving keyboard focus.
  await p.keyboard.press('End');await p.waitForFunction(c=>audit().focusLink===c,all.at(-1));assert((await p.evaluate(()=>audit().live))<=40);
  let a=await p.locator('a.tile[tabindex="0"]').getAttribute('href'),u=new URL(a,base);assert.equal(u.hash,'#'+all.at(-1));assert.equal(u.searchParams.get('photo'),all.at(-1));assert.equal(u.searchParams.get('ref'),'fixture');
  // Confirm modified click has not been prevented by the app; intercept only in harness to avoid browser-specific window policy.
  const flags=await p.locator('a.tile[tabindex="0"]').evaluate(el=>{let out=[];for(const init of [{ctrlKey:true},{metaKey:true},{shiftKey:true},{altKey:true}]){const f=e=>{out.push(e.defaultPrevented);e.preventDefault()};document.addEventListener('click',f,{once:true});el.dispatchEvent(new MouseEvent('click',{bubbles:true,cancelable:true,button:0,...init}))}return out});assert.deepEqual(flags,[false,false,false,false]);
  assert.equal(await p.evaluate(()=>audit().open),false);
  // Resolve copied link in separate real browser tab; no dependence on opener's JS state.
  const p2=await c.newPage();await p2.goto(u.href);await p2.waitForFunction(code=>window.ready&&audit().openCode===code,all.at(-1));assert.equal(await p2.evaluate(()=>audit().openCode),all.at(-1));await p2.close();
  await p.keyboard.press('ArrowLeft');const opener=all.at(-2);await p.waitForFunction(c=>audit().focusLink===c,opener);
  await p.keyboard.press('Enter');await p.waitForFunction(c=>audit().openCode===c&&audit().mediaState==='ready',opener);await p.keyboard.press('ArrowRight');await p.waitForFunction(c=>audit().openCode===c,all.at(-1));
  await p.setViewportSize({width:width===390?820:390,height});await p.keyboard.press('Escape');await p.waitForFunction(c=>!audit().open&&audit().focusLink===c,opener);assert.equal(await p.evaluate(()=>audit().activeVisible),true);assert((await p.evaluate(()=>audit().live))<=40);
  await p.keyboard.press('Tab');assert.equal(await p.evaluate(()=>document.activeElement.id),'afterArchive');await p.keyboard.press('Shift+Tab');await p.waitForFunction(c=>audit().focusLink===c,opener);
  assert.deepEqual(errs,[]);assert.deepEqual(outside,[]);out.push({width,lang,native:true,copied:true,modifiedUncancelled:flags.length,live:await p.evaluate(()=>audit().live),opener});await c.close();
  const d=await b.newContext({viewport:{width,height},javaScriptEnabled:false}),z=await d.newPage();hits={index:0,shard:0,small:0,full:0};await z.goto(base+'/archive?lang='+lang+'&ref=x');assert.equal(await z.locator('[data-fallback-code]').count(),12);assert.equal(hits.index+hits.shard+hits.full,0);
  await z.locator('[data-fallback-code]').first().click();assert.equal(new URL(z.url()).searchParams.get('photo'),all[0]);assert.equal(await z.locator('#fallback h1').textContent(),(lang==='ru'?'Фото ':'Photo ')+all[0]);assert.equal(await z.locator('#fallback img').count(),1);assert.equal(hits.index+hits.shard,0);await z.goBack();assert.equal(await z.locator('[data-fallback-code]').count(),12);assert.equal(new URL(z.url()).searchParams.get('ref'),'x');out.push({width,lang,noJS:true,links:12,full:hits.full});await d.close();
 }
 {const c=await b.newContext({viewport:{width:390,height:844}}),p=await c.newPage();holdIndex=true;releaseIndex=null;await p.goto(base+'/archive?lang=ru');await p.locator('[data-fallback-code]').nth(5).focus();assert.equal(await p.evaluate(()=>document.activeElement.dataset.fallbackCode),all[5]);while(!releaseIndex)await new Promise(r=>setTimeout(r,20));releaseIndex();holdIndex=false;await p.waitForFunction(code=>window.ready&&audit().focusLink===code,all[5]);assert.equal(await p.locator('#fallback').isVisible(),false);out.push({earlyLinkFocus:true,code:all[5]});await c.close()}
 await b.close();server.close();console.log(JSON.stringify(out));
})().catch(e=>{console.error(e);process.exit(1)});


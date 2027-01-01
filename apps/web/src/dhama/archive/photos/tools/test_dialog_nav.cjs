const {webkit}=require(process.env.PLAYWRIGHT_MODULE||'playwright'),fs=require('fs'),http=require('http'),path=require('path'),assert=require('assert');
const fixture=process.argv[2];if(!fixture||!fs.existsSync(path.join(fixture,'fixture-info.json')))throw Error('Usage: test_dialog_nav.cjs <synthetic-wide-fixture-directory>');
assert(JSON.parse(fs.readFileSync(path.join(fixture,'fixture-info.json'))).synthetic===true);
const I=JSON.parse(fs.readFileSync(path.join(fixture,'index.json')));assert(I.count===40000&&I.spans.some(s=>s[0]==='BN175'));
const html=fs.readFileSync(path.join(__dirname,'virtual-compact-prototype.html'),'utf8'),svg='<svg xmlns="http://www.w3.org/2000/svg" width="300" height="200"><rect width="300" height="200" fill="#555"/></svg>';
const all=new Array(I.count);for(let [p,l,last,g,o] of I.spans)for(let i=l;i<=last;i++)all[o+i-l]={code:p+'-'+String(i).padStart(3,'0'),g,ordinal:o+i-l};for(let [code,g,o] of I.opaque)all[o]={code,g,ordinal:o};const by=new Map(all.map(x=>[x.code,x]));
let delayShard=null,requests=[],finishedShards=[];
const server=http.createServer((r,res)=>{let p=new URL(r.url,'http://localhost').pathname;requests.push(p);res.setHeader('Cache-Control','no-store');res.setHeader('Content-Security-Policy',"default-src 'self';script-src 'self' 'unsafe-inline';style-src 'self' 'unsafe-inline';img-src 'self';connect-src 'self'");
 if(p==='/previous'){res.setHeader('Content-Type','text/html');return res.end('<h1>Previous fixture</h1>')}
 if(p==='/index.json'){res.setHeader('Content-Type','application/json');return res.end(fs.readFileSync(path.join(fixture,'index.json')))}
 let m=p.match(/^\/shard\/(\d+)$/);if(m){res.setHeader('Content-Type','application/json');let b=fs.readFileSync(path.join(fixture,'shard-'+String(m[1]).padStart(5,'0')+'.json'));return setTimeout(()=>{if(!res.destroyed){res.end(b);finishedShards.push(Number(m[1]))}},Number(m[1])===delayShard?1200:10)}
 if(/^\/(small|full)\//.test(p)){res.setHeader('Content-Type','image/svg+xml');return res.end(svg)}
 res.setHeader('Content-Type','text/html');return res.end(html)
});
const origin=()=> 'http://127.0.0.1:'+server.address().port;
const stable=p=>p.waitForFunction(()=>window.ready&&window.audit().stats.netActive===0&&window.audit().tiles.every(t=>t[1]!=='pending')&&(!window.audit().open||(window.audit().captionState==='ready'&&window.audit().mediaState==='ready')),null,{timeout:15000});
async function page(b,w,h){delayShard=null;requests=[];finishedShards=[];let c=await b.newContext({viewport:{width:w,height:h},reducedMotion:'reduce',serviceWorkers:'block',hasTouch:w<1000}),p=await c.newPage(),errs=[],external=[];p.on('pageerror',e=>errs.push(e.message));await p.route('**/*',r=>{if(!r.request().url().startsWith(origin())){external.push(r.request().url());return r.abort()}return r.continue()});return {c,p,errs,external}}
async function state(p,code,q,counter){await stable(p);let a=await p.evaluate(()=>audit());assert(a.open);assert.equal(a.openCode,code);assert.equal(a.q,q);assert.equal(a.hash,'#'+code);assert.equal(new URL(p.url()).searchParams.get('q'),q||null);assert(a.caption.includes(code));assert.equal(a.captionState,'ready');assert.equal(a.mediaState,'ready');assert.equal(a.fullCode,code);assert(a.fullNaturalWidth>0);assert.equal(a.dialogCounter,counter);assert.equal(await p.locator('#full').getAttribute('src'),'/full/'+code);assert(a.stats.maxActive<=4&&a.live<=80);return a}
async function swipe(p,dx,dy,cancel=false){await p.locator('#detailStage').evaluate((el,o)=>{function event(type,x,y){let e=new Event(type,{bubbles:true});Object.defineProperty(e,'changedTouches',{value:[{clientX:x,clientY:y}]});el.dispatchEvent(e)}event('touchstart',150,100);if(o.cancel)event('touchcancel',150,100);event('touchend',150+o.dx,100+o.dy)},{dx,dy,cancel})}
async function filtered(b,w,h){const {c,p,errs,external}=await page(b,w,h);await p.goto(origin()+'/archive?q=BN175&ref=fixture');await stable(p);let start=await p.evaluate(()=>({a:audit(),length:history.length}));assert.equal(start.a.count,5);
 await p.locator('[data-code="BN175-006"]').click();let a=await state(p,'BN175-006','BN175','1 / 5');assert(a.prevDisabled&&!a.nextDisabled);assert.equal(a.opener,'BN175-006');assert.equal(a.dialogFocus,'close');
 await p.keyboard.press('Shift+Tab');assert.equal(await p.evaluate(()=>document.activeElement.id),'next');await p.keyboard.press('Tab');assert.equal(await p.evaluate(()=>document.activeElement.id),'close');
 await p.locator('#next').click();await state(p,'BN175-007','BN175','2 / 5');
 await p.keyboard.press('ArrowRight');await state(p,'BN175-106','BN175','3 / 5');
 await swipe(p,-80,2);await state(p,'BN175-601','BN175','4 / 5');
 await swipe(p,-80,120);await state(p,'BN175-601','BN175','4 / 5');await swipe(p,-80,1,true);await state(p,'BN175-601','BN175','4 / 5');
 await p.locator('#next').focus();await p.locator('#next').click();a=await state(p,'BN175-999','BN175','5 / 5');assert(a.nextDisabled&&!a.prevDisabled);assert.equal(a.dialogFocus,'prev');
 await p.keyboard.press('ArrowRight');await state(p,'BN175-999','BN175','5 / 5');
 await p.keyboard.press('ArrowLeft');await state(p,'BN175-601','BN175','4 / 5');
 await swipe(p,85,3);a=await state(p,'BN175-106','BN175','3 / 5');assert.equal(a.opener,'BN175-006');
 await p.locator('#prev').click();await state(p,'BN175-007','BN175','2 / 5');await p.locator('#prev').focus();await p.locator('#prev').click();a=await state(p,'BN175-006','BN175','1 / 5');assert(a.prevDisabled&&!a.nextDisabled);assert.equal(a.dialogFocus,'next');await p.keyboard.press('ArrowLeft');await state(p,'BN175-006','BN175','1 / 5');await p.keyboard.press('ArrowRight');await state(p,'BN175-007','BN175','2 / 5');await p.keyboard.press('ArrowRight');await state(p,'BN175-106','BN175','3 / 5');
 assert.equal(await p.evaluate(()=>history.length),start.length+1);assert.equal(new URL(p.url()).searchParams.get('ref'),'fixture');
 await p.goBack();await p.waitForFunction(()=>!audit().open);a=await p.evaluate(()=>audit());assert.equal(a.q,'BN175');assert.equal(a.active,'BN175-006');assert(a.focus&&a.activeVisible);assert.equal(a.scroll,start.a.scroll);
 await p.goForward();a=await state(p,'BN175-106','BN175','3 / 5');assert.equal(a.opener,'BN175-006');
 await p.keyboard.press('Escape');await p.waitForFunction(()=>!audit().open);a=await p.evaluate(()=>audit());assert.equal(a.active,'BN175-006');assert(a.focus&&a.activeVisible);
 assert(!errs.length&&!external.length);await c.close();return {kind:'filtered',w,steps:20,maxLive:a.maxTiles,errs,external}
}
async function large(b,w,h){const {c,p,errs,external}=await page(b,w,h);let q='2000';await p.goto(origin()+'/archive?q='+q);await stable(p);
 const list=all.filter(x=>I.groups[x.g][1]==='2000'||I.groups[x.g][1].startsWith('2000-')),i=Math.floor(list.length*.55),opener=list[i].code;
 await p.evaluate(x=>jumpToCode(x),opener);await stable(p);await p.locator('#grid').focus();let before=await p.evaluate(()=>audit());assert(before.scroll>1000&&before.active===opener);
 await p.keyboard.press('Enter');await state(p,opener,q,(i+1)+' / '+list.length);await p.keyboard.press('ArrowRight');await state(p,list[i+1].code,q,(i+2)+' / '+list.length);await p.keyboard.press('ArrowRight');await state(p,list[i+2].code,q,(i+3)+' / '+list.length);
 await p.keyboard.press('Escape');await p.waitForFunction(()=>!audit().open);let a=await p.evaluate(()=>audit());assert.equal(a.active,opener);assert(a.focus&&a.activeVisible);assert(Math.abs(a.scroll-before.scroll)<2);assert.equal(a.q,q);
 await p.keyboard.press('Enter');await state(p,opener,q,(i+1)+' / '+list.length);await p.keyboard.press('ArrowRight');await state(p,list[i+1].code,q,(i+2)+' / '+list.length);
 let nw=w===390?820:390;await p.setViewportSize({width:nw,height:844});await p.waitForFunction(({nw,cols})=>audit().w===nw&&audit().cols===cols,{nw,cols:nw>=735?3:2});await stable(p);await p.keyboard.press('Escape');await p.waitForFunction(()=>!audit().open);a=await p.evaluate(()=>audit());assert.equal(a.active,opener);assert(a.focus&&a.activeVisible);assert.equal(a.q,q);assert(a.live<=80);
 assert(!errs.length&&!external.length);await c.close();return {kind:'large',w,before:before.scroll,afterResize:a.scroll,opener,steps:9,maxLive:a.maxTiles,errs,external}
}
async function outside(b,w,h){const {c,p,errs,external}=await page(b,w,h);await p.goto(origin()+'/previous');let code='BN175-006',q='BN175-007',i=by.get(code).ordinal;
 await p.goto(origin()+'/archive?q='+q+'&ref=fixture#'+code);let a=await state(p,code,q,(i+1)+' / '+I.count);assert.equal(a.count,1);assert.equal(a.opener,null);assert.equal(a.scroll,0);
 await p.keyboard.press('ArrowRight');a=await state(p,q,q,'1 / 1');assert(a.prevDisabled&&a.nextDisabled);assert.equal(a.opener,null);
 await p.keyboard.press('ArrowRight');await state(p,q,q,'1 / 1');
 await p.keyboard.press('Escape');await p.waitForFunction(()=>!audit().open);a=await p.evaluate(()=>audit());assert.equal(a.q,q);assert.equal(a.dialogFocus,'q');assert.equal(a.scroll,0);assert.equal(new URL(p.url()).searchParams.get('ref'),'fixture');
 await p.goBack();assert.equal(new URL(p.url()).pathname,'/previous');await p.goForward();await stable(p);a=await p.evaluate(()=>audit());assert.equal(a.q,q);assert(!a.open&&a.count===1);
 assert(!errs.length&&!external.length);await c.close();return {kind:'outside',w,steps:5,maxLive:a.maxTiles,errs,external}
}
async function race(b,w,h){const {c,p,errs,external}=await page(b,w,h);delayShard=0;let code=all[127].code;await p.goto(origin()+'/archive#'+code,{waitUntil:'domcontentloaded'});await p.waitForFunction(()=>window.ready&&audit().open);await p.keyboard.press('ArrowRight');await p.keyboard.press('ArrowRight');await p.waitForFunction(code=>audit().openCode===code&&audit().captionState==='ready',all[129].code);assert(!finishedShards.includes(0),'delayed shard arrived before final caption');let a=await state(p,all[129].code,'','130 / '+I.count);assert(finishedShards.includes(0),'delayed shard was not delivered');a=await state(p,all[129].code,'','130 / '+I.count);assert.equal(a.opener,code);await p.keyboard.press('Escape');await p.waitForFunction(()=>!audit().open);a=await p.evaluate(()=>audit());assert.equal(a.active,code);assert(a.focus&&a.activeVisible);assert(!errs.length&&!external.length);await c.close();return {kind:'race',w,steps:4,maxLive:a.maxTiles,late:a.stats.lateDiscard,errs,external}}
(async()=>{await new Promise(r=>server.listen(0,'127.0.0.1',r));let b=await webkit.launch(),out=[];for(let [w,h] of [[390,844],[820,1180],[1440,900]]){out.push(await filtered(b,w,h));out.push(await large(b,w,h));out.push(await outside(b,w,h));out.push(await race(b,w,h))}await b.close();server.close();console.log(JSON.stringify(out))})().catch(e=>{console.error(e);process.exit(1)});


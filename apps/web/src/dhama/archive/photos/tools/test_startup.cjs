const {webkit}=require(process.env.PLAYWRIGHT_MODULE||'playwright'),fs=require('fs'),http=require('http'),path=require('path'),assert=require('assert');
const dir=process.argv[2];assert(JSON.parse(fs.readFileSync(path.join(dir,'fixture-info.json'))).synthetic===true);
const data=fs.readFileSync(path.join(dir,'index.json')),html=fs.readFileSync(path.join(__dirname,'virtual-compact-prototype.html'));
const svg='<svg xmlns="http://www.w3.org/2000/svg" width="300" height="200"><rect width="300" height="200" fill="#555"/></svg>';
let sequence=[],indexHits=0,shardHits=0,mediaHits=0,release;
const server=http.createServer(async(req,res)=>{
 const p=new URL(req.url,'http://localhost').pathname;res.setHeader('Cache-Control','no-store');
 if(p==='/previous')return res.end('<h1>Previous</h1>');
 if(p==='/index.json'){indexHits++;const mode=sequence.shift()||'ok';if(mode==='wait')await new Promise(r=>release=r);if(mode==='404'){res.statusCode=404;return res.end('missing')}if(mode==='html'){res.setHeader('Content-Type','text/html');return res.end('<p>error</p>')}if(mode==='shape'){res.setHeader('Content-Type','application/json');return res.end(JSON.stringify({...JSON.parse(data),count:0}))}res.setHeader('Content-Type','application/json');return res.end(data)}
 const m=p.match(/^\/shard\/(\d+)$/);if(m){shardHits++;res.setHeader('Content-Type','application/json');return res.end(fs.readFileSync(path.join(dir,'shard-'+m[1].padStart(5,'0')+'.json')))}
 if(/^\/(small|full)\//.test(p)){mediaHits++;res.setHeader('Content-Type','image/svg+xml');return res.end(svg)}
 res.setHeader('Content-Type','text/html');res.end(html)
});
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{await new Promise(r=>server.listen(0,'127.0.0.1',r));const base='http://127.0.0.1:'+server.address().port,b=await webkit.launch(),out=[];
for(const [width,height] of [[390,844],[820,1180],[1440,900]])for(const lang of ['ru','en']){
 const c=await b.newContext({viewport:{width,height}}),p=await c.newPage(),errors=[],external=[];p.on('pageerror',e=>errors.push(e.message));await c.route('**/*',r=>r.request().url().startsWith(base+'/')?r.continue():(external.push(r.request().url()),r.abort()));
 sequence=['404','shape','wait'];indexHits=shardHits=mediaHits=0;release=null;
 await p.goto(base+'/previous');await p.goto(base+'/archive?lang='+lang+'&q=BN175-106&ref=fixture#BN175-000');
 await p.waitForFunction(()=>document.querySelector('#startup').dataset.state==='error');
 assert.equal(await p.locator('#q').inputValue(),'BN175-106');assert.equal(await p.locator('#startupStatus').textContent(),lang==='ru'?'Архив недоступен. Повторите попытку.':'Archive unavailable. Try again.');
 assert.equal(await p.locator('#startupRetry').isVisible(),true);assert((await p.locator('#startupRetry').boundingBox()).width>=44);assert.equal(indexHits,1);assert.equal(shardHits+mediaHits,0);
 await p.locator('#q').fill('BN175-006');await p.locator('#startupRetry').focus();await p.keyboard.press('Enter');
 await p.waitForFunction(()=>document.querySelector('#startup').dataset.state==='error');assert.equal(indexHits,2);assert.equal(shardHits+mediaHits,0);
 await p.keyboard.press('Enter');await p.waitForFunction(()=>document.querySelector('#startup').dataset.state==='pending');
 await p.locator('#startupRetry').evaluate(e=>{e.click();e.click()});await p.locator('#q').fill(lang==='ru'?'':'BN172-001');while(!release)await sleep(20);
 assert.equal(indexHits,3);assert.equal(shardHits+mediaHits,0);release();await p.waitForFunction(()=>window.ready===true);
 const expect=lang==='ru'?'':'BN172-001';assert.equal(await p.locator('#q').inputValue(),expect);let u=new URL(p.url());assert.equal(u.searchParams.get('q'),expect||null);assert.equal(u.searchParams.get('ref'),'fixture');assert.equal(u.hash,'#BN175-000');assert.equal(await p.locator('#addressStatus').isVisible(),true);assert.match(await p.locator('#addressStatus').textContent(),/BN175-000/);assert.equal(await p.evaluate(()=>audit().open),false);
 assert.equal(await p.evaluate(()=>document.activeElement.id),'q');
 // A valid frame entry from an invalid URL must preserve the previous hash.
 await p.locator('#q').fill('BN175-006');await p.locator('#grid').focus();await p.keyboard.press('Enter');await p.waitForFunction(()=>audit().openCode==='BN175-006'&&audit().mediaState==='ready');
 await p.keyboard.press('Escape');await p.waitForFunction(()=>!audit().open);assert.equal(new URL(p.url()).hash,'#BN175-000');assert.equal(await p.locator('#addressStatus').isVisible(),true);
 await p.goForward();await p.waitForFunction(()=>audit().openCode==='BN175-006');await p.goBack();await p.waitForFunction(()=>!audit().open);assert.equal(new URL(p.url()).hash,'#BN175-000');
 // Foreign anchor remains untouched when hash changes in place; unknown CT gets an explanation.
 await p.evaluate(()=>location.hash='archive');await p.waitForFunction(()=>document.querySelector('#addressStatus').hidden);assert.equal(new URL(p.url()).hash,'#archive');
 await p.evaluate(()=>location.hash='CT99-000');await p.waitForFunction(()=>!document.querySelector('#addressStatus').hidden);assert.equal(new URL(p.url()).hash,'#CT99-000');
 await p.goBack();await p.waitForFunction(()=>document.querySelector('#addressStatus').hidden);assert.equal(new URL(p.url()).hash,'#archive');
 assert.deepEqual(errors,[]);assert.deepEqual(external,[]);out.push({width,lang,indexHits,query:expect,unknownRetained:true,forward:true,foreign:true});await c.close();
}
// HTTP 200 HTML, timeout, then manual recovery with user focus elsewhere.
{const c=await b.newContext({viewport:{width:390,height:844}}),p=await c.newPage();sequence=['html','wait','ok'];indexHits=shardHits=mediaHits=0;release=null;
 await p.goto(base+'/archive?lang=en&q=BN175-106#BN175-106');await p.waitForFunction(()=>document.querySelector('#startup').dataset.state==='error');
 await p.locator('#startupRetry').click();await p.waitForFunction(()=>document.querySelector('#startup').dataset.state==='pending');await p.locator('#q').fill('BN172-001');
 await p.waitForFunction(()=>document.querySelector('#startup').dataset.state==='error',{},{timeout:15000});assert.equal(indexHits,2);assert.equal(shardHits+mediaHits,0);assert.equal(await p.locator('#q').inputValue(),'BN172-001');
 release();await p.locator('#startupRetry').click();await p.waitForFunction(()=>window.ready&&audit().openCode==='BN175-106');assert.equal(indexHits,3);assert.equal(await p.locator('#q').inputValue(),'BN172-001');await p.keyboard.press('Escape');await p.waitForFunction(()=>!audit().open);assert.equal(await p.evaluate(()=>document.activeElement.id),'q');out.push({html:true,timeout:true,deep:true,indexHits});await c.close();
}
{const c=await b.newContext({viewport:{width:390,height:844}}),p=await c.newPage();sequence=['404'];indexHits=0;
 await p.goto(base+'/previous');await p.goto(base+'/archive?q=BN175-106#BN175-000');await p.waitForFunction(()=>document.querySelector('#startup').dataset.state==='error');
 await p.goBack();assert.equal(new URL(p.url()).pathname,'/previous');out.push({backBeforeIndex:true});await c.close();
}
await b.close();server.close();console.log(JSON.stringify(out));
})().catch(e=>{console.error(e);process.exit(1)});


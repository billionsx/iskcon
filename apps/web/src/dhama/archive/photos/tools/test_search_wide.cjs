const {webkit}=require(process.env.PLAYWRIGHT_MODULE||'playwright'),fs=require('fs'),http=require('http'),path=require('path'),assert=require('assert');
const fixture=process.argv[2];if(!fixture||!fs.existsSync(path.join(fixture,'fixture-info.json')))throw Error('Usage: test_search_wide.cjs <synthetic-fixture-directory>');const info=JSON.parse(fs.readFileSync(path.join(fixture,'fixture-info.json')));assert(info.synthetic===true);const I=JSON.parse(fs.readFileSync(fixture+'/index.json')),svg='<svg xmlns="http://www.w3.org/2000/svg" width="300" height="200"><rect width="300" height="200" fill="#555"/></svg>';
assert.equal(I.count,40000);assert(I.spans.some(s=>s[0]==='BN175'));
const all=new Array(I.count);for(let [p,l,last,g,o] of I.spans)for(let i=l;i<=last;i++)all[o+i-l]={code:p+'-'+String(i).padStart(3,'0'),g};for(let [code,g,o] of I.opaque)all[o]={code,g};
const cases=[
 ['BN175-006',1,'BN175-006'],['BN175-006 2000 Нью-Йорк Вишакха',1,'BN175-006'],['SP-BN 175/006 2000',1,'BN175-006'],
 ['BN175-0',2],['BN175-1 2001',1,'BN175-106'],['BN175 2000',4],['BN175-2000',0],['BN175-006 2001',0],
 ['BN089-001 2000',1,'BN089-001'],['SP-BN 089/001 2000',1,'BN089-001'],['BN89-001 2000',1,'BN89-001'],
 ['CT99-101 2000',1,'CT99-101'],['CT99-101113 2000',1,'CT99-101113'],['W001 Вишакха',1,'W001'],['6 New York Viśākhā',1,'BN175-006'],
 ['New York 2000',9],['BN175-007 2000-04-01',1,'BN175-007'],['BN175 2000-04',1,'BN175-007'],['BN175-008',0],['BN172 2000 Нью-Йорк',2],
 ['SP-BN 172/001 Fixture photographer',0],['BN175-999 Fixture other',1,'BN175-999'],['BN175-000',0]
];
let delayed=false,release,indexRequested,seenIndex;
function gate(){indexRequested=new Promise(r=>seenIndex=r);return new Promise(r=>release=r)}
let wait=Promise.resolve(),version='new';
const server=http.createServer(async(r,res)=>{let p=new URL(r.url,'http://localhost').pathname;res.setHeader('Cache-Control','no-store');res.setHeader('Content-Security-Policy',"default-src 'self';script-src 'self' 'unsafe-inline';style-src 'self' 'unsafe-inline';img-src 'self';connect-src 'self'");
 if(p==='/previous'){res.setHeader('Content-Type','text/html');return res.end('<h1>Previous fixture</h1>')}
 if(p==='/index.json'){if(delayed){seenIndex();await wait}res.setHeader('Content-Type','application/json');return res.end(fs.readFileSync(fixture+'/index.json'))}
 let m=p.match(/^\/shard\/(\d+)$/);if(m){res.setHeader('Content-Type','application/json');return res.end(fs.readFileSync(fixture+'/shard-'+String(m[1]).padStart(5,'0')+'.json'))}
 if(/^\/(small|full)\//.test(p)){res.setHeader('Content-Type','image/svg+xml');return res.end(svg)}
 res.setHeader('Content-Type','text/html');return res.end(fs.readFileSync(path.join(__dirname,'virtual-compact-prototype.html')));
});
const origin=()=> 'http://127.0.0.1:'+server.address().port;
async function page(b,w,h){let c=await b.newContext({viewport:{width:w,height:h},reducedMotion:'reduce',serviceWorkers:'block'}),p=await c.newPage(),errs=[],outside=[];p.on('pageerror',e=>errs.push(e.message));await p.route('**/*',r=>{if(!r.request().url().startsWith(origin())){outside.push(r.request().url());return r.abort()}return r.continue()});return {c,p,errs,outside}}
const stable=p=>p.waitForFunction(()=>window.ready&&window.audit().stats.netActive===0&&window.audit().tiles.every(t=>t[1]!=='pending')&&(!window.audit().open||window.audit().captionState==='ready'),null,{timeout:15000});
async function filters(b,w,h,kind){version=kind;delayed=false;let {c,p,errs,outside}=await page(b,w,h);await p.goto(origin()+'/archive');await stable(p);let out=[];
 for(let [q,n,id] of kind==='old'?[cases[1],cases[2],cases[5],cases[8]]:cases){await p.locator('#q').fill(q);await stable(p);let a=await p.evaluate(()=>audit());if(kind==='new'){assert.equal(a.count,n,q);if(id)assert.deepEqual(a.tiles.map(t=>t[0]),[id],q);assert(a.live<=80);assert(a.stats.maxActive<=4);assert.equal(new URL(p.url()).searchParams.get('q'),q);if(!n)assert.equal(a.desc,null)}else assert.notEqual(a.count,n,q);out.push({q,count:a.count,expected:n,live:a.live})}
 if(kind==='new'){await p.locator('#q').fill('BN175-006 2000');await stable(p);await p.locator('#grid').focus();await p.keyboard.press('Enter');await stable(p);let a=await p.evaluate(()=>audit());assert.equal(a.openCode,'BN175-006');await p.keyboard.press('Escape');await p.waitForFunction(()=>!audit().open);assert.equal(await p.locator('#q').inputValue(),'BN175-006 2000');assert.equal(await p.evaluate(()=>document.activeElement.id),'grid')}
 assert.equal(errs.length,0);assert.equal(outside.length,0);await c.close();return {kind,w,out}
}
async function early(b,w,h,kind,scenario){version=kind;delayed=true;wait=gate();let {c,p,errs,outside}=await page(b,w,h);
 let initial=scenario==='empty'?'?ref=fixture':scenario==='deep'?'?q=BN175-006&ref=fixture#BN175-106':'?q=BN175-006&ref=fixture';
 await p.goto(origin()+'/archive'+initial,{waitUntil:'domcontentloaded'});await indexRequested;let q=p.locator('#q');await q.fill('BN172-001');if(scenario==='clear')await q.fill('');release();await stable(p);let a=await p.evaluate(()=>audit());let expected=scenario==='clear'?'':'BN172-001';
 if(kind==='new'){assert.equal(a.q,expected);assert.equal(a.count,expected?1:40000);assert.equal(new URL(p.url()).searchParams.get('q'),expected||null);assert.equal(new URL(p.url()).searchParams.get('ref'),'fixture');if(scenario==='deep'){assert.equal(a.openCode,'BN175-106');assert.equal(a.q,'BN172-001');await p.keyboard.press('Escape');await p.waitForFunction(()=>!audit().open);assert.equal(await p.locator('#q').inputValue(),expected);assert.equal(await p.evaluate(()=>document.activeElement.id),'q')}}else assert.notEqual(a.q,expected);
 assert.equal(errs.length,0);assert.equal(outside.length,0);await c.close();return {kind,w,scenario,q:a.q,count:a.count,open:a.openCode}
}
(async()=>{await new Promise(r=>server.listen(0,'127.0.0.1',r));let b=await webkit.launch(),out=[];for(let [w,h] of [[390,844],[820,1180],[1440,900]]){out.push(await filters(b,w,h,'new'));for(let scenario of ['empty','replace','clear','deep'])out.push(await early(b,w,h,'new',scenario))}await b.close();server.close();console.log(JSON.stringify(out))})().catch(e=>{console.error(e);process.exit(1)});


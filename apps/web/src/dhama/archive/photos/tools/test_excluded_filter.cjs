const {webkit}=require(process.env.PLAYWRIGHT_MODULE||'playwright'),fs=require('fs'),http=require('http'),path=require('path'),assert=require('assert');
const fixtures=process.argv.slice(2);if(!fixtures.length)throw Error('Usage: test_excluded_filter.cjs <synthetic-fixture-directory> [...]');const svg='<svg xmlns="http://www.w3.org/2000/svg" width="300" height="200"><rect width="300" height="200" fill="#555"/></svg>';
async function run(b,fixture,w,h,kind,version){
 const I=JSON.parse(fs.readFileSync(fixture+'/index.json')),n=I.count;
 assert(I.groups.every(g=>String(g[0]).startsWith('Fixture ')));
 const all=new Array(I.count);for(let [p,l,last,g,o] of I.spans)for(let i=l;i<=last;i++)all[o+i-l]={code:p+'-'+String(i).padStart(3,'0'),g};for(let [code,g,o] of I.opaque)all[o]={code,g};
 const date='2000',q=kind==='large'?date:all[0].code,expected=kind==='large'?all.filter(x=>I.groups[x.g].includes(date)).length:1,target=[...all].reverse().find(x=>kind==='large'?!I.groups[x.g].includes(date):x.code!==q).code;
 let requests=[],errs=[],external=[];
 const srv=http.createServer((r,res)=>{let u=new URL(r.url,'http://localhost'),p=u.pathname;requests.push(p);res.setHeader('Cache-Control','no-store');res.setHeader('Content-Security-Policy',"default-src 'self';script-src 'self' 'unsafe-inline';style-src 'self' 'unsafe-inline';img-src 'self';connect-src 'self'");
 if(p==='/previous'){res.setHeader('Content-Type','text/html');return res.end('<h1>Previous fixture</h1>')}
 if(p==='/index.json'){res.setHeader('Content-Type','application/json');return res.end(fs.readFileSync(fixture+'/index.json'))}
 let m=p.match(/^\/shard\/(\d+)$/);if(m){res.setHeader('Content-Type','application/json');return res.end(fs.readFileSync(fixture+'/shard-'+String(m[1]).padStart(5,'0')+'.json'))}
 if(/^\/(small|full)\//.test(p)){res.setHeader('Content-Type','image/svg+xml');return res.end(svg)}
 res.setHeader('Content-Type','text/html');return res.end(fs.readFileSync(path.join(__dirname,'virtual-compact-prototype.html')));
 });
 await new Promise(r=>srv.listen(0,'127.0.0.1',r));let origin='http://127.0.0.1:'+srv.address().port,c=await b.newContext({viewport:{width:w,height:h},reducedMotion:'reduce',serviceWorkers:'block'}),p=await c.newPage();
 p.on('pageerror',e=>errs.push(e.message));await p.route('**/*',r=>{if(!r.request().url().startsWith(origin)){external.push(r.request().url());return r.abort()}return r.continue()});
 await p.goto(origin+'/previous');await p.goto(origin+'/archive?q='+encodeURIComponent(q)+'#'+target,{waitUntil:'domcontentloaded'});
 const stable=()=>p.waitForFunction(()=>window.ready&&window.audit().stats.netActive===0&&window.audit().tiles.every(t=>t[1]!=='pending')&&(!window.audit().open||window.audit().captionState==='ready'),null,{timeout:15000});
 await stable();let before=await p.evaluate(()=>audit());assert.equal(before.openCode,target);assert.equal(before.captionState,'ready');assert(before.caption.includes(target));let beforeURL=new URL(p.url());
 if(version==='old'){assert.equal(before.q,'');assert.equal(before.count,n);assert.equal(beforeURL.searchParams.get('q'),null)}
 else{assert.equal(before.q,q);assert.equal(before.count,expected);assert.equal(beforeURL.searchParams.get('q'),q);assert(before.live<=80);assert(before.scroll<1);assert.equal(before.stats.maxActive<=4,true)}
 await p.keyboard.press('Escape');await p.waitForFunction(()=>!audit().open);let after=await p.evaluate(()=>({a:audit(),focus:document.activeElement.id}));if(version==='new'){assert.equal(after.a.q,q);assert.equal(after.a.count,expected);assert.equal(after.focus,'q');assert.equal(new URL(p.url()).searchParams.get('q'),q);assert.equal(new URL(p.url()).hash,'');assert(after.a.scroll<1)}
 await p.goBack();assert.equal(new URL(p.url()).pathname,'/previous');await p.goForward();if(version==='new'){await stable();let v=await p.evaluate(()=>audit());assert.equal(v.q,q);assert.equal(v.count,expected);assert.equal(v.open,false)}
 assert.equal(errs.length,0);assert.equal(external.length,0);
 let result={n,w,kind,version,expected,before:{count:before.count,q:before.q,live:before.live,scroll:before.scroll,maxActive:before.stats.maxActive,openCode:before.openCode},after:{count:after.a.count,q:after.a.q,focus:after.focus,scroll:after.a.scroll},req:requests.length,errs,external};
 await c.close();await new Promise(r=>srv.close(r));return result
}
(async()=>{let b=await webkit.launch(),out=[];for(let n of fixtures)for(let [w,h] of [[390,844],[820,1180],[1440,900]])for(let kind of ['exact','large'])out.push(await run(b,n,w,h,kind,'new'));await b.close();console.log(JSON.stringify(out))})().catch(e=>{console.error(e);process.exit(1)});


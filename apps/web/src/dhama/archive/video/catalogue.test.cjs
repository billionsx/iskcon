// Offline WebKit: only local HTML/CSS/JS metadata preview; no media/network.
const assert=require("node:assert/strict"), fs=require("node:fs"),path=require("node:path"),http=require("node:http");
const {webkit}=require(process.env.PLAYWRIGHT_MODULE||"playwright");
const dir=process.argv[2];if(!dir)throw Error("Specify generated local preview directory");
const files=new Set(["ru.html","en.html","standard.css","catalogue.css","catalogue.js"]);
const types={".html":"text/html; charset=utf-8",".css":"text/css; charset=utf-8",".js":"text/javascript; charset=utf-8"};
const server=http.createServer((q,r)=>{let name=q.url.slice(1);if(!files.has(name)){r.writeHead(404);return r.end()}r.writeHead(200,{"Content-Type":types[path.extname(name)]});r.end(fs.readFileSync(path.join(dir,name)))});
(async()=>{await new Promise(r=>server.listen(0,"127.0.0.1",r));const origin="http://127.0.0.1:"+server.address().port,b=await webkit.launch({headless:true});const results=[];try{
for(const w of [390,820,1440])for(const l of ["ru","en"]){
 const c=await b.newContext({viewport:{width:w,height:844},serviceWorkers:"block",reducedMotion:"reduce"}),p=await c.newPage(),external=[],errs=[];
 p.on("pageerror",e=>errs.push(e.message));await p.route("**/*",r=>{if(!r.request().url().startsWith(origin+"/")){external.push(r.request().url());return r.abort()}return r.continue()});
 await p.goto(origin+"/"+l+".html");const rows=p.locator(".vc-row:not([hidden])"),form=p.locator(".vc-filter"),input=p.locator('[name=q]');
 await form.waitFor();assert.equal(await rows.count(),224);assert.equal(await p.locator("audio,video,iframe,object,embed,img").count(),0);
 let counts=[];const check=async n=>{await p.waitForFunction(n=>document.querySelectorAll(".vc-row:not([hidden])").length===n,n);assert((await p.locator("#vc-count").textContent()).startsWith(n+" "));counts.push(n)};
 await p.locator('[name=place]').selectOption("New Vrindaban, USA");await check(12);
 await p.locator('[name=year]').selectOption("1972");await check(3);
 await p.locator('[name=kind]').selectOption("lecture");await check(3);
 await input.fill("not-a-record-xyz");await check(0);assert(await p.locator("#vc-empty").isVisible());
 await p.locator('[type=reset]').click();await check(224);
 await input.fill(l==="ru"?"Новый Вриндаван":"New Vrindaban");assert((await rows.count())>=12);
 const size=await p.evaluate(()=>({overflow:document.documentElement.scrollWidth-innerWidth,targets:[...document.querySelectorAll(".vc-filter input,.vc-filter select,.vc-filter button")].map(x=>x.getBoundingClientRect().height)}));
 assert(size.overflow<=1);assert(size.targets.every(n=>n>=44));assert.deepEqual(errs,[]);assert.deepEqual(external,[]);results.push({l,w,counts,overflow:size.overflow});await c.close();
}
const c=await b.newContext({javaScriptEnabled:false});const p=await c.newPage();await p.goto(origin+"/ru.html");assert.equal(await p.locator(".vc-row:not([hidden])").count(),224);assert(!(await p.locator(".vc-filter").isVisible()));await c.close();console.log(JSON.stringify({profiles:results,noJS:224,external:0,media:0}));
}finally{await b.close();server.close()}})().catch(e=>{console.error(e);server.close();process.exitCode=1});

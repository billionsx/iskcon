"use strict";
// Test exact built archive, with local synthetic images and a profile fixture. No external requests.
const {webkit}=require(process.env.PLAYWRIGHT_MODULE||"playwright"),fs=require("fs"),path=require("path"),http=require("http"),assert=require("node:assert/strict");
const dist=process.argv[2];if(!dist)throw Error("local built photo archive required");
const html=fs.readFileSync(path.join(dist,"photo-pages/en.html"),"utf8"),boot=JSON.parse(html.match(/id="ph-data" type="application\/json">([^<]+)<\/script>/)[1]),index=JSON.parse(fs.readFileSync(path.join(dist,boot.indexUrl),"utf8"));
const facts=new Map(),geometry=new Map();for(const f of index.films)for(const [n,w,h,g] of f.rows){const id=f.id+"-"+String(n).padStart(3,"0");facts.set(id,f.groups[g]);geometry.set(id,{w,h});}
assert.equal(facts.size,11138);assert(!facts.has("ct42-213")&&!facts.has("ct42-214"));assert.equal(index.journalEvents.length,0);assert.equal(Object.keys(index.captions).length,379);assert.equal(index.people.length,1);
const row=index.people[0];assert.equal(row.frame,"ct14-094");assert.equal(row.person,"sp-f77f6b2cdd2e0c51cf598819");assert.equal(row.status,"accepted");assert.equal(facts.get(row.frame).journalRow,48);assert.equal(row.month,"07");assert.equal(row.date,undefined);assert.equal(row.day,undefined);
function linkFor(lang,r,direction){return (lang==="ru"?"/ru":"")+(direction==="photo"?"/srila-prabhupada/photos#"+r.frame:"/disciples#"+r.person);}
function profile(lang){let r=linkFor(lang,row,"photo");return '<!doctype html><html lang="'+lang+'"><title>Fixture</title><main><h1 id="'+row.person+'">'+(lang==="ru"?row.nameRu:row.name)+'</h1><a href="'+r+'">'+(lang==="ru"?"Фотография":"Photograph")+'</a></main></html>';}
const srv=http.createServer((req,res)=>{const p=new URL(req.url,"http://localhost").pathname;res.setHeader("Cache-Control","no-store");let m=p.match(/^\/media\/sp-archive\/(small|full|o)\/(ct\d+-\d+)\.(webp|jpg)$/);
 if(m){let v=geometry.get(m[2]);if(!v){res.statusCode=404;return res.end()}res.setHeader("Content-Type","image/svg+xml");return res.end('<svg xmlns="http://www.w3.org/2000/svg" width="'+v.w+'" height="'+v.h+'"><rect width="'+v.w+'" height="'+v.h+'" fill="#444"/></svg>')}
 if(p===boot.indexUrl){res.setHeader("Content-Type","application/json");return res.end(JSON.stringify(index))}
 if(p.startsWith("/assets/photos-")){let f=path.join(dist,p);if(!fs.existsSync(f)){res.statusCode=404;return res.end()}res.setHeader("Content-Type",p.endsWith(".js")?"text/javascript":p.endsWith(".json")?"application/json":"text/css");let data=fs.readFileSync(f);return res.end(data)}
 if(p.startsWith("/assets")||p.startsWith("/fonts")){res.statusCode=404;return res.end()}
 const lang=p.startsWith("/ru")?"ru":"en";res.setHeader("Content-Type","text/html");return res.end(p.endsWith("/disciples")?profile(lang):fs.readFileSync(path.join(dist,"photo-pages",lang+".html"),"utf8"));
});
(async()=>{await new Promise(r=>srv.listen(0,"127.0.0.1",r));const origin="http://127.0.0.1:"+srv.address().port,b=await webkit.launch(),reports=[];
try{
 for(const lang of ["ru","en"])for(const w of [390,820,1440]){
  let c=await b.newContext({viewport:{width:w,height:w===390?844:w===820?1180:900},reducedMotion:"reduce",serviceWorkers:"block"}),p=await c.newPage(),errors=[],ext=[];
  p.on("pageerror",e=>errors.push(e.message));await p.route("**/*",r=>r.request().url().startsWith(origin+"/")?r.continue():(ext.push(r.request().url()),r.abort()));const archive=linkFor(lang,row,"photo").split("#")[0],person=linkFor(lang,row,"person"),q=p.locator("[name=q]"),name=lang==="ru"?row.nameRu:row.name;
  await p.goto(origin+archive+"?view=photos");await p.waitForFunction(()=>document.querySelector(".ph-grid article[data-film-id] img")?.naturalWidth>0);
  await q.fill("Deity installation");await p.waitForFunction(()=>document.querySelector("#ph-count").textContent.startsWith("5 "));
  await q.fill(name);await p.waitForFunction(()=>document.querySelector("#ph-count").textContent.startsWith("1 "));assert.equal(await p.locator("[data-photo]").count(),1);
  await p.locator("[data-photo='"+row.frame+"']").click();await p.locator(".ph-info").click();const link=p.locator(".ph-person");await link.waitFor({state:"visible"});assert.equal(await link.getAttribute("href"),person);assert.equal(await p.locator(".ph-person-source").getAttribute("href"),row.source);assert.equal(await p.locator(".ph-person-source").textContent(),(lang==="ru"?"Хари Шаури дас":"Hari Sauri dāsa")+" ↗︎");assert.equal(await p.locator(".ph-person-source").evaluate(e=>e.parentElement.className),"ph-links");assert(await link.evaluate(e=>e.getBoundingClientRect().height>=44&&getComputedStyle(e).textDecorationLine.includes("underline")&&getComputedStyle(e).textDecorationStyle==="solid"));
  await link.focus();await p.keyboard.press("Enter");await p.waitForURL(origin+person);assert.equal(await p.locator("h1").getAttribute("id"),row.person);
  await p.goBack();await p.waitForFunction(id=>document.querySelector(".ph-dialog").open&&document.querySelector(".ph-dialog").dataset.current===id, row.frame);assert.equal(await q.inputValue(),name);assert.equal(new URL(p.url()).hash,"#"+row.frame);await link.waitFor({state:"visible"});
  await p.waitForFunction(()=>document.activeElement===document.querySelector(".ph-person"));const focus=await p.evaluate(()=>document.activeElement.className);
  await p.goForward();await p.waitForURL(origin+person);await p.locator("a").click();await p.waitForFunction(()=>document.querySelector(".ph-dialog").open);assert.equal(new URL(p.url()).hash,"#"+row.frame);await p.locator(".ph-info").click();assert(await link.isVisible());
  await p.evaluate(()=>location.hash="ct14-095");await p.waitForFunction(()=>document.querySelector(".ph-dialog").dataset.current==="ct14-095");assert(await p.locator(".ph-people").isHidden());assert.equal(await link.count(),0);assert.equal(await p.locator(".ph-person-source").count(),0);
  assert.deepEqual(errors,[]);assert.deepEqual(ext,[]);reports.push({lang,w,accepted:true,search:1,person,back:true,focus,forward:true,reverse:true,neighborCleared:true});await c.close();
 }
 console.log(JSON.stringify({reports,external:0,js:0}));
}finally{await b.close();srv.close();}})().catch(e=>{console.error(e);srv.close();process.exitCode=1});

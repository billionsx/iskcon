"use strict";
// This test injects the candidate ONLY as an explicitly accepted synthetic fixture.
// It does not alter generated assets, shared code, data, or a production route.
const {webkit}=require(process.env.PLAYWRIGHT_MODULE||"playwright"),fs=require("fs"),path=require("path"),http=require("http"),assert=require("node:assert/strict");
const {candidate,validated,linkFor}=require("./people-pilot.cjs");
const dist=process.argv[2];if(!dist)throw Error("locally built photo archive dist required");
const html=fs.readFileSync(path.join(dist,"photo-pages/en.html"),"utf8"),boot=JSON.parse(html.match(/id="ph-data" type="application\/json">([^<]+)<\/script>/)[1]),index=JSON.parse(fs.readFileSync(path.join(dist,boot.indexUrl),"utf8"));
const facts=new Map(),geometry=new Map();
for(const f of index.films)for(const [n,w,h,g] of f.rows){const id=f.id+"-"+String(n).padStart(3,"0");facts.set(id,f.groups[g]);geometry.set(id,{w,h});}
const row=candidate.relations[0],people=new Map([[row.person,{name:"Buddhimanta",nameRu:"Буддхиманта"}]]);
assert.equal(facts.size,11140);assert.equal(facts.get(row.frame).journalRow,48);
assert.deepEqual(validated(candidate,facts,people),[]);
const specimen={...row,status:"accepted"},accepted=validated({schema:1,relations:[specimen]},facts,people);
assert.equal(accepted.length,1);
for(const changed of [{frame:"ct14-095"},{person:"sp-000000000000000000000000"},{relation:"photographer"},{day:"18"},{source:"https://example.com"},{year:"1975"},{place:"Paris"},{name:"Other"},{sourceImageCode:"CT14-095"}])assert.throws(()=>validated({schema:1,relations:[{...specimen,...changed}]},facts,people),/pilot/);
assert.throws(()=>validated({schema:1,relations:[specimen,specimen]},facts,people),/pilot/);
for(const lang of ["ru","en"])assert.equal(linkFor(lang,row,"photo"),(lang==="ru"?"/ru":"")+"/srila-prabhupada/photos#ct14-094");
function htmlPatch(s){return s.replace('<p class="ph-journal-context" hidden></p>', '<p class="ph-journal-context" hidden></p><p class="ph-people" hidden><a class="ph-person"></a> <span class="ph-person-description"></span> <a class="ph-person-source"></a></p>');}
function jsPatch(s){
 const add='  for(const r of data.peoplePilot||[]){const p=by.get(r.frame);if(!p||p.personPilot||r.status!=="accepted")throw Error("pilot identity");p.personPilot=r;}\n';
 s=s.replace("  return [all,by];",add+"  return [all,by];");
 s=s.replace("p.journalEvent?.eventRu].map(norm)","p.journalEvent?.eventRu,p.personPilot?.name,p.personPilot?.nameRu].map(norm)");
 s=s.replace('  $(".ph-source").hidden=true;', `  const pilot=p.personPilot,personRow=$(".ph-people"),personLink=$(".ph-person"),personDescription=$(".ph-person-description"),personSource=$(".ph-person-source");
  personRow.hidden=!pilot;if(pilot){personLink.href=(l==="ru"?"/ru":"")+"/disciples#"+pilot.person;personLink.textContent=l==="ru"?pilot.nameRu:pilot.name;personDescription.textContent=(l==="ru"?pilot.descriptionRu+" · июль 1976":pilot.description+" · July 1976");personSource.href=pilot.source;personSource.textContent=l==="ru"?"Источник подписи ↗︎":"Caption source ↗︎";}else{personLink.removeAttribute("href");personLink.textContent="";personDescription.textContent="";personSource.removeAttribute("href");personSource.textContent="";}
  $(".ph-source").hidden=true;`);
 s=s.replace('  const set=setFor(p),index=set.indexOf(p);', `  const marker=history.state?.personReturn;
  if(marker&&marker.frame===p.id&&pilot&&marker.person===pilot.person&&performance.getEntriesByType("navigation")[0]?.type==="back_forward")requestAnimationFrame(()=>restorePilotFocus());
  const set=setFor(p),index=set.indexOf(p);`);
 s=s.replace(' window.addEventListener("popstate",hash);',` const personLink=$(".ph-person");
 function restorePilotFocus(){const marker=history.state?.personReturn;if(!marker||!dialog.open||current?.id!==marker.frame||current.personPilot?.person!==marker.person||!personLink.hasAttribute("href"))return;const state={...history.state};delete state.personReturn;history.replaceState(state,"",location.href);if(document.activeElement===$(".ph-close")||document.activeElement===document.body||document.activeElement===personLink)personLink.focus({preventScroll:true});}
 personLink.addEventListener("click",e=>{if(!e.metaKey&&!e.ctrlKey&&!e.shiftKey&&!e.altKey&&e.button===0&&current?.personPilot)history.replaceState({...history.state,personReturn:{frame:current.id,person:current.personPilot.person}},"",location.href);});
 window.addEventListener("pageshow",e=>{if(e.persisted)requestAnimationFrame(()=>restorePilotFocus());});
 window.addEventListener("popstate",hash);`);
 if(!s.includes("data.peoplePilot")||!s.includes("p.personPilot?.nameRu")||!s.includes("personRow.hidden"))throw Error("pilot patch mismatch");
 return s;
}
function profile(lang){let r=linkFor(lang,row,"photo");return '<!doctype html><html lang="'+lang+'"><title>Fixture</title><main><h1 id="'+row.person+'">'+(lang==="ru"?row.nameRu:row.name)+'</h1><a href="'+r+'">CT14-094</a></main></html>';}
let mode="pending";
const srv=http.createServer((req,res)=>{const p=new URL(req.url,"http://localhost").pathname;res.setHeader("Cache-Control","no-store");let m=p.match(/^\/media\/sp-archive\/(small|full|o)\/(ct\d+-\d+)\.(webp|jpg)$/);
 if(m){let v=geometry.get(m[2]);if(!v){res.statusCode=404;return res.end()}res.setHeader("Content-Type","image/svg+xml");return res.end('<svg xmlns="http://www.w3.org/2000/svg" width="'+v.w+'" height="'+v.h+'"><rect width="'+v.w+'" height="'+v.h+'" fill="#444"/></svg>')}
 if(p===boot.indexUrl){res.setHeader("Content-Type","application/json");return res.end(JSON.stringify({...index,peoplePilot:mode==="accepted"?accepted:[]}))}
 if(p.startsWith("/assets/photos-")){let f=path.join(dist,p);if(!fs.existsSync(f)){res.statusCode=404;return res.end()}res.setHeader("Content-Type",p.endsWith(".js")?"text/javascript":p.endsWith(".json")?"application/json":"text/css");let data=fs.readFileSync(f);return res.end(p.endsWith(".js")?jsPatch(data.toString()):data)}
 if(p.startsWith("/assets")||p.startsWith("/fonts")){res.statusCode=404;return res.end()}
 const lang=p.startsWith("/ru")?"ru":"en";res.setHeader("Content-Type","text/html");return res.end(p.endsWith("/disciples")?profile(lang):htmlPatch(fs.readFileSync(path.join(dist,"photo-pages",lang+".html"),"utf8")));
});
(async()=>{await new Promise(r=>srv.listen(0,"127.0.0.1",r));const origin="http://127.0.0.1:"+srv.address().port,b=await webkit.launch(),reports=[];
try{
 for(const lang of ["ru","en"])for(const w of [390,820,1440]){
  let c=await b.newContext({viewport:{width:w,height:844},reducedMotion:"reduce",serviceWorkers:"block"}),p=await c.newPage(),errors=[],ext=[];
  p.on("pageerror",e=>errors.push(e.message));await p.route("**/*",r=>r.request().url().startsWith(origin+"/")?r.continue():(ext.push(r.request().url()),r.abort()));const archive=linkFor(lang,row,"photo").split("#")[0],person=linkFor(lang,row,"person"),q=p.locator("[name=q]"),name=lang==="ru"?row.nameRu:row.name;
  mode="pending";await p.goto(origin+archive+"#"+row.frame);await p.waitForFunction(()=>document.querySelector(".ph-dialog").open);assert(await p.locator(".ph-people").isHidden());
  await p.locator(".ph-close").click();await q.fill(name);await p.waitForFunction(()=>document.querySelector("#ph-count").textContent.includes(document.documentElement.lang==="ru"?"Ничего":"No photographs"));assert.equal(await p.locator("[data-photo]").count(),0);
  mode="accepted";await p.goto(origin+archive);await p.waitForFunction(()=>document.querySelector(".ph-grid article[data-film-id] img")?.naturalWidth>0);
  await q.fill(name);await p.waitForFunction(()=>document.querySelector("#ph-count").textContent.startsWith("1 "));assert.equal(await p.locator("[data-photo]").count(),1);
  await p.locator("[data-photo='"+row.frame+"']").click();const link=p.locator(".ph-person");await link.waitFor({state:"visible"});assert.equal(await link.getAttribute("href"),person);assert.equal(await p.locator(".ph-person-source").getAttribute("href"),row.source);
  await link.focus();await p.keyboard.press("Enter");await p.waitForURL(origin+person);assert.equal(await p.locator("h1").getAttribute("id"),row.person);
  await p.goBack();await p.waitForFunction(id=>document.querySelector(".ph-dialog").open&&document.querySelector(".ph-original").textContent===id, row.frame.toUpperCase());assert.equal(await q.inputValue(),name);assert.equal(new URL(p.url()).hash,"#"+row.frame);assert(await link.isVisible());
  await p.waitForFunction(()=>document.activeElement===document.querySelector(".ph-person"));const focus=await p.evaluate(()=>document.activeElement.className);
  await p.goForward();await p.waitForURL(origin+person);await p.locator("a").click();await p.waitForFunction(()=>document.querySelector(".ph-dialog").open);assert.equal(new URL(p.url()).hash,"#"+row.frame);assert(await link.isVisible());
  await p.evaluate(()=>location.hash="ct14-095");await p.waitForFunction(()=>document.querySelector(".ph-original").textContent==="CT14-095");assert(await p.locator(".ph-people").isHidden());assert.equal(await link.getAttribute("href"),null);assert.equal(await p.locator(".ph-person-source").getAttribute("href"),null);
  assert.deepEqual(errors,[]);assert.deepEqual(ext,[]);reports.push({lang,w,pendingHidden:true,search:1,person,back:true,focus,forward:true,reverse:true,neighborCleared:true});await c.close();
 }
 console.log(JSON.stringify({reports,invalidCases:10,external:0,js:0}));
}finally{await b.close();srv.close();}})().catch(e=>{console.error(e);srv.close();process.exitCode=1});

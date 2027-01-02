// Real library on loopback, all verses and positions synthetic; no corpus, accounts, media or external requests.
// Optional --dist <dir> uses an exact test fixture (test.html) or the full Vite build (library.html).
const {webkit}=require("playwright"),{buildSync}=require("esbuild"),fs=require("fs"),http=require("http"),os=require("os"),path=require("path"),assert=require("assert/strict");
const repo=path.resolve(__dirname,"../.."),distAt=process.argv.indexOf("--dist"),root=distAt>=0?path.resolve(process.argv[distAt+1]):fs.mkdtempSync(path.join(os.tmpdir(),"verse-native-language-"));
let html;
if(distAt>=0) html=fs.readFileSync(path.join(root,fs.existsSync(path.join(root,"test.html"))?"test.html":"library.html"),"utf8");
else {
 process.on("exit",()=>fs.rmSync(root,{recursive:true,force:true}));
 buildSync({absWorkingDir:repo,entryPoints:["apps/web/src/library/main.tsx"],bundle:true,format:"esm",minify:true,jsx:"automatic",define:{"import.meta.env.VITE_API_BASE":"undefined"},entryNames:"main",assetNames:"[name]-[hash]",external:["/iskcon.svg"],loader:{".woff2":"file",".ttf":"file",".svg":"file",".png":"file",".jpg":"file",".webp":"file"},outdir:root});
 html=fs.readFileSync(path.join(repo,"apps/web/library.html"),"utf8").replace("/src/library/main.tsx","/main.js").replace("</head>",'<link rel="stylesheet" href="/main.css"></head>');
}
const KEY="mdb:iol:verse-native-history:v1";
const image=Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+a9YsAAAAASUVORK5CYII=","base64"),units=Array.from({length:11},(_,i)=>"1."+(i+1));
const toc={chapters:[{id:"noi.1",number:"1",title_ru:"QA chapter",title_en:"QA chapter",source_url:"",verses:11,words:1000}]};
const verse=(r,l)=>({ref:r,label:"QA "+r,division:"noi.1",division_number:"1",translation:("Neutral synthetic "+r+" "+l+" ").repeat(20),devanagari:null,translit:"QA demonstration",tokens:[],purport:"Neutral commentary",words:null,blocks:Array.from({length:20},(_,i)=>["p",("Neutral commentary paragraph "+i+". ").repeat(18)]),prev:null,next:null});
let writes=0,documents=0,reads=[],slowBack=false;const srv=http.createServer((req,res)=>{let u=new URL(req.url,"http://localhost").pathname;const send=(ct,v,status=200)=>{res.writeHead(status,{"Content-Type":ct,"Cache-Control":"no-store","Content-Security-Policy":"default-src 'self' data: blob:;script-src 'self' 'unsafe-inline';style-src 'self' 'unsafe-inline';connect-src 'self';font-src 'self';img-src 'self' data:;media-src 'none'"});res.end(v)};
 if(!["GET","HEAD"].includes(req.method)){writes++;return send("application/json","{}",405)}
 const m=u.match(/^\/media\/library\/app\/noi\/(en|ru)\/[^/]+\/(.+)\.json$/);if(m){const [,l,k]=m;let v;if(k==="toc")v=toc;else if(k==="l/1")v={...toc.chapters[0],verses:units.map(r=>verse(r,l)),intro:[]};else if(k.startsWith("v/"))v=verse(k.slice(2),l);reads.push({doc:documents,key:k,at:Date.now()});const reply=()=>send("application/json",JSON.stringify(v??{}),v?200:404);return slowBack&&documents===3?setTimeout(reply,k==="toc"?1200:k==="l/1"?2200:1200):reply()}
 const f=path.join(root,u);if(fs.existsSync(f)&&fs.statSync(f).isFile())return send(u.endsWith(".js")?"text/javascript":u.endsWith(".css")?"text/css":u.endsWith(".woff2")?"font/woff2":"application/octet-stream",fs.readFileSync(f));
 if(/\.(png|jpg|webp|svg)$/.test(u))return send("image/png",image);if(u.includes("prabhupada-books")&&!u.endsWith(".json")){documents++;return send("text/html",html);}return send("application/json","{}");});
(async()=>{await new Promise(r=>srv.listen(0,"127.0.0.1",r));const o="http://127.0.0.1:"+srv.address().port,b=await webkit.launch();let failures=0;
const pathFor=l=>o+(l==="ru"?"/ru":"")+"/prabhupada-books/nectar-of-instruction/1/2";
async function browser(l,width,mode="normal"){
 documents=0;reads=[];slowBack=mode==="slow-back";
 const p=await b.newPage({viewport:{width,height:width===390?844:width===820?1180:900},hasTouch:width<1069}),errors=[],ext=[],r={l,width,mode};p.on("pageerror",e=>errors.push(String(e)));p.on("request",q=>{if(!q.url().startsWith(o)&&!q.url().startsWith("data:"))ext.push(q.url())});p.setDefaultTimeout(12000);
 await p.addInitScript(({mode,key})=>{window.__boot={key:window.navigation?.currentEntry?.key??null,state:history.state?.libVersePositionV2??null,type:performance.getEntriesByType("navigation")[0]?.type};
 if(mode==="reload"&&window.name==="qa-reload"){history.replaceState({...history.state,libVersePositionV2:null},"");window.name=""}
 if(mode==="no-key")try{Object.defineProperty(window,"navigation",{value:undefined,configurable:true})}catch{}
 if(mode==="storage-denied"){const get=Storage.prototype.getItem,set=Storage.prototype.setItem,del=Storage.prototype.removeItem;Storage.prototype.getItem=function(k){if(k===key)throw new Error("disabled");return get.call(this,k)};Storage.prototype.setItem=function(k,v){if(k===key)throw new Error("disabled");return set.call(this,k,v)};Storage.prototype.removeItem=function(k){if(k===key)throw new Error("disabled");return del.call(this,k)}}
 if(["history-priority","state-veto","note-priority"].includes(mode)){try{const list=JSON.parse(sessionStorage.getItem(key)||"[]"),record=list.find(x=>x.key===window.navigation?.currentEntry?.key);if(record){const a=record.snapshot;
 if(mode==="note-priority")history.replaceState({...history.state,libNoteOriginV2:{scope:a.scope,edition:a.rev,work:a.work,ref:a.chapter,top:185}},"");
 else history.replaceState({...history.state,libVersePositionV2:{...a,top:123,frac:123/(a.scrollHeight-a.height),block:null,within:0,...(mode==="state-veto"?{rev:"obsolete"}:{})}},"");window.__injected=true}}catch{}}
 },{mode,key:KEY});
 const other=l==="ru"?"en":"ru",scroll=()=>p.locator(".rd-verse>[data-read-scroll]");
 const ready=async(path,lang)=>{await p.waitForURL(path);await p.locator(".rd-verse #purport").waitFor();assert((await p.locator(".rd-verse").innerText()).includes("Neutral synthetic 1.2 "+lang));};
 const waitTop=async(v)=>{await p.waitForFunction(v=>Math.abs(document.querySelector(".rd-verse>[data-read-scroll]")?.scrollTop-v)<=8,v,{timeout:3500});return await scroll().evaluate(e=>e.scrollTop)};
 const key=()=>p.evaluate(()=>window.navigation?.currentEntry?.key??null),boot=()=>p.evaluate(()=>window.__boot);
 const records=()=>p.evaluate(k=>{try{return JSON.parse(sessionStorage.getItem(k)||"[]")}catch{return[]}},KEY);
 const switchLanguage=async(to)=>{const narrow=p.locator(".gn-lang:visible");if(await narrow.count())await narrow.click();else await p.locator(".gn-tongues .gn-top:visible").first().click();await p.locator(".gn-tongue[hreflang="+JSON.stringify(to)+"]:visible").last().click();await ready(pathFor(to),to);};
 const setTop=v=>scroll().evaluate((e,v)=>{e.scrollTop=v;return e.scrollTop},v);
 const back=async(lang,v)=>{await p.goBack();await ready(pathFor(lang),lang);return await waitTop(v)};
 try{
  await p.goto(pathFor(l)+(mode==="hash"?"#purport":""));await ready(pathFor(l)+(mode==="hash"?"#purport":""),l);await setTop(315);const original=await key();r.original=original;assert(original||mode==="no-key");
  if(mode==="modified"){
   const narrow=p.locator(".gn-lang:visible");if(await narrow.count())await narrow.click();else await p.locator(".gn-tongues .gn-top:visible").first().click();const link=p.locator(".gn-tongue[hreflang="+JSON.stringify(other)+"]:visible").last();
   r.modifiers=await link.evaluate(e=>[{ctrlKey:true},{metaKey:true},{shiftKey:true},{altKey:true},{button:1}].map(params=>{let prevented=true;const stop=ev=>{prevented=ev.defaultPrevented;ev.preventDefault()};window.addEventListener("click",stop,{once:true});e.dispatchEvent(new MouseEvent("click",{bubbles:true,cancelable:true,...params}));return !prevented;}));
   assert(r.modifiers.every(Boolean));assert.equal((await records()).length,0);assert.equal(p.url(),pathFor(l));assert.equal(errors.length+ext.length+writes,0);r.ok=true;console.log(JSON.stringify({...r,errors,ext,writes}));await p.close();return;
  }
  await switchLanguage(other);r.otherKey=await key();assert(r.otherKey!==original||mode==="no-key");await waitTop(0);const list=await records();r.armed=list.length;
  if(mode==="normal"||mode==="slow-back"||mode==="history-priority"||mode==="state-veto"||mode==="note-priority"||mode.startsWith("stale")||mode==="direct"||mode==="reload"||mode==="bounded"||mode==="malformed"){
   assert.equal(list.length,1);assert.equal(list[0].key,original);assert.equal(list[0].snapshot.top,315);
  }else assert.equal(list.length,0);
  if(mode==="slow-back"){
   await p.goBack();await p.waitForTimeout(4500);
   r.fixed=await scroll().evaluate(e=>({top:e.scrollTop,height:e.clientHeight,scrollHeight:e.scrollHeight}));
   assert(Math.abs(r.fixed.top-315)<=8&&r.fixed.scrollHeight>r.fixed.height,"position must be restored at the fixed deadline, not after waiting for text");
   const wire=reads.filter(x=>x.doc===3);r.wire=wire.map(x=>({key:x.key,ms:x.at-wire[0].at}));
   assert.deepEqual(wire.map(x=>x.key).sort(),["l/1","toc","v/1.2"]);assert(Math.max(...r.wire.map(x=>x.ms))<1100,"three verified reads start in parallel, not after TOC");
  }else if(mode.startsWith("stale")){
   const field=mode.split(":")[1];await p.evaluate(({k,field})=>{let a=JSON.parse(sessionStorage.getItem(k));if(field==="key")a[0].key="wrong-key";else if(field==="at")a[0].at=Date.now()-31*60*1000;else if(field==="prefix")a[0].snapshot.chapter="2.2";else if(field==="type")a[0].snapshot.chapter=2;else a[0].snapshot[field]="obsolete";sessionStorage.setItem(k,JSON.stringify(a))},{k:KEY,field});
   r.back=await back(l,0);r.boot=await boot();assert.equal(r.boot.state,null);assert(!reads.some(x=>x.doc===3&&x.key==="v/2.2"));
  }else if(mode==="direct"){
   await p.goto(pathFor(l));await ready(pathFor(l),l);r.direct=await waitTop(0);assert.notEqual(await key(),original);assert.equal(await p.evaluate(()=>performance.getEntriesByType("navigation")[0]?.type),"navigate");
  }else if(mode==="reload"){
   await back(l,315);await p.evaluate(()=>window.name="qa-reload");await p.reload();await ready(pathFor(l),l);r.reload=await waitTop(0);assert.equal(await p.evaluate(()=>performance.getEntriesByType("navigation")[0]?.type),"reload");assert.equal((await records()).length,0);
  }else if(mode==="bounded"){
   let here=other;for(let i=0;i<9;i++){await setTop(100+i*10);here=here==="ru"?"en":"ru";await switchLanguage(here);await waitTop(0)}
   const list=await records();r.bound=list.length;assert.equal(list.length,8);assert(!list.some(x=>x.key===original));assert.equal(new Set(list.map(x=>x.key)).size,8);
  }else if(mode==="malformed"){
   await p.evaluate(k=>sessionStorage.setItem(k,"{"),KEY);r.back=await back(l,0);
  }else if(mode==="no-key"||mode==="storage-denied"){
   r.back=await back(l,0);r.boot=await boot();assert.equal(r.boot.state,null);
  }else if(mode==="history-priority"){
   r.back=await back(l,123);assert(await p.evaluate(()=>window.__injected===true));r.priority=true;
  }else if(mode==="state-veto"){
   r.back=await back(l,0);assert(await p.evaluate(()=>window.__injected===true));assert.equal((await records()).length,0);r.veto=true;
  }else if(mode==="note-priority"){
   r.back=await back(l,185);assert(await p.evaluate(()=>window.__injected===true));assert.equal((await records()).length,0);assert(await p.locator(".lib-verse-bar header button[aria-label="+JSON.stringify(l==="ru"?"Ещё":"More")+"]").first().evaluate(e=>e===document.activeElement));r.note=true;
  }else if(mode==="hash"){
   await p.goBack();await ready(pathFor(l)+"#purport",l);await p.waitForTimeout(300);assert.equal((await records()).length,0);const offset=await p.locator(".rd-verse #purport").evaluate(e=>e.getBoundingClientRect().top-e.closest("[data-read-scroll]").getBoundingClientRect().top);assert(Math.abs(offset-28)<=2);r.hash=true;
  }else{
   r.back=await back(l,315);r.boot=await boot();assert.equal(await key(),original);assert.equal(r.boot.state,null);
   await setTop(481);await p.goForward();await ready(pathFor(other),other);await waitTop(0);r.repeat=await back(l,481);assert.equal(await key(),original);
   if(width===390){
    // A new explicit language switch creates a distinct history entry, even at the same URL.
    await switchLanguage(other);const bkey=await key();await waitTop(0);await setTop(210);await switchLanguage(l);const ckey=await key();assert.notEqual(ckey,original);await waitTop(0);await setTop(610);await switchLanguage(other);await waitTop(0);
    r.c=await back(l,610);assert.equal(await key(),ckey);r.b=await back(other,210);assert.equal(await key(),bkey);r.a=await back(l,481);assert.equal(await key(),original);r.distinct=true;
   }
  }
  assert.equal(errors.length+ext.length+writes,0);r.ok=true;
 }catch(e){r.error=String(e);r.url=p.url();r.state=await p.evaluate(()=>history.state).catch(()=>null);r.records=await records().catch(()=>[]);failures++}
 console.log(JSON.stringify({...r,errors,ext,writes}));await p.close();
}
if(process.argv.includes("--slow-back"))for(const l of ["ru","en"])for(const width of (process.argv.includes("--one")?[390]:[390,820,1440]))await browser(l,width,"slow-back");
else if(process.argv.includes("--bad-warm"))for(const l of ["ru","en"])for(const mode of ["stale:prefix","stale:type"])await browser(l,390,mode);
else if(process.argv.includes("--reload"))for(const l of ["ru","en"])await browser(l,390,"reload");
else if(process.argv.includes("--negative"))for(const l of ["ru","en"])for(const mode of ["stale:key","stale:href","stale:chapter","stale:prefix","stale:type","stale:rev","stale:lang","stale:scope","stale:at","no-key","storage-denied","direct","history-priority","state-veto","note-priority","hash","modified","reload","malformed","bounded"])await browser(l,390,mode);
else for(const l of ["ru","en"])for(const width of (process.argv.includes("--one")?[390]:process.argv.includes("--wide")?[820,1440]:[390,820,1440]))await browser(l,width);
await b.close();srv.close();process.exitCode=failures?1:0})().catch(e=>{console.error(e);srv.close();process.exitCode=1});

/** Synthetic library UI only: same numbered place in two works, list history, native language switch, disappearance and new entry. Run: node tools/library/saved-lists-return-ui.cjs [--one]. */
const {webkit}=require("playwright"),{buildSync}=require("esbuild"),fs=require("fs"),http=require("http"),os=require("os"),path=require("path"),assert=require("assert/strict");
const repo=path.resolve(__dirname,"../.."),root=fs.mkdtempSync(path.join(os.tmpdir(),"notes-collision-"));
process.on("exit",()=>fs.rmSync(root,{recursive:true,force:true}));
buildSync({absWorkingDir:repo,entryPoints:["apps/web/src/library/main.tsx"],bundle:true,format:"esm",minify:true,jsx:"automatic",define:{"import.meta.env.VITE_API_BASE":"undefined"},entryNames:"main",assetNames:"[name]-[hash]",external:["/iskcon.svg"],loader:{".woff2":"file",".ttf":"file",".svg":"file",".png":"file",".jpg":"file",".webp":"file"},outdir:root});
const html=fs.readFileSync(path.join(repo,"apps/web/library.html"),"utf8").replace("/src/library/main.tsx","/main.js").replace("</head>",'<link rel="stylesheet" href="/main.css"></head>');
const image=Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+a9YsAAAAASUVORK5CYII=","base64"),works={bg:"bhagavad-gita",noi:"nectar-of-instruction"},units=Array.from({length:11},(_,i)=>"1."+(i+1));
const chapter=w=>({id:w+".1",number:"1",title_ru:"QA chapter",title_en:"QA chapter",source_url:"",verses:units.length,words:300});
const verse=(w,r,l)=>({ref:r,label:"QA "+w+" "+r,division:w+".1",division_number:"1",translation:"Neutral synthetic "+w+" "+r+" "+l,devanagari:null,translit:"QA demonstration",tokens:[],purport:"Neutral commentary",words:null,blocks:[["p",("QA "+w+" "+r+" neutral paragraph. ").repeat(120)]],prev:null,next:null});
let writes=0,requests=[],failure=false;
const srv=http.createServer((req,res)=>{let u=new URL(req.url,"http://localhost").pathname;const send=(ct,v,status=200)=>{if(res.destroyed)return;res.writeHead(status,{"Content-Type":ct,"Cache-Control":"no-store","Content-Security-Policy":"default-src 'self' data: blob:;script-src 'self' 'unsafe-inline';style-src 'self' 'unsafe-inline';connect-src 'self';font-src 'self';img-src 'self' data:;media-src 'none'"});res.end(v)};
 if(!["GET","HEAD"].includes(req.method)){writes++;return send("application/json","{}",405)}
 const m=u.match(/^\/media\/library\/app\/([^/]+)\/(en|ru)\/[^/]+\/(.+)\.json$/);if(m){const [,w,l,k]=m;requests.push({w,l,k});let v;if(!works[w])return send("application/json","{}",404);if(k==="toc")v={chapters:[chapter(w)]};else if(k==="l/1")v={...chapter(w),verses:units.map(r=>verse(w,r,l)),intro:[]};else if(k.startsWith("v/"))v=verse(w,k.slice(2),l);return send("application/json",JSON.stringify(v??{}),v?200:404);}
 const f=path.join(root,u);if(fs.existsSync(f)&&fs.statSync(f).isFile())return send(u.endsWith(".js")?"text/javascript":u.endsWith(".css")?"text/css":u.endsWith(".woff2")?"font/woff2":"application/octet-stream",fs.readFileSync(f));if(/\.(png|jpg|webp|svg)$/.test(u))return send("image/png",image);if(u.includes("prabhupada-books"))return send("text/html",html);return send("application/json","{}");});
(async()=>{await new Promise(r=>srv.listen(0,"127.0.0.1",r));const o="http://127.0.0.1:"+srv.address().port,b=await webkit.launch();
 for(const l of ["ru","en"])for(const width of (process.argv.includes("--one")?[390]:[390,820,1440])){
 const other=l==="ru"?"en":"ru",base=(lang)=>o+"/"+(lang==="ru"?"ru/":"")+"prabhupada-books",tr=(a,b)=>l==="ru"?a:b;
 const p=await b.newPage({viewport:{width,height:width===390?844:width===820?1180:900},hasTouch:width<1069}),errors=[],ext=[],r={l,width};p.on("pageerror",e=>errors.push(String(e)));p.on("request",q=>{if(!q.url().startsWith(o)&&!q.url().startsWith("data:"))ext.push(q.url())});p.setDefaultTimeout(12000);
 await p.addInitScript(({works,units})=>{if(sessionStorage.getItem("qa-initial"))return;sessionStorage.setItem("qa-initial","1");for(const [w,slug] of Object.entries(works))for(const [i,ref] of units.entries()){
 const key="verse:"+w+"/"+ref,href="/ru/prabhupada-books/"+slug+"/1/"+(i+1);
 localStorage.setItem("mdb:fav:"+key,JSON.stringify({ts:Date.now()-i*1000,t:"QA "+w,s:"QA "+ref,h:href}));
 const id=w+"-"+(i+1),title=(i<8?"QA selected ":"QA other ")+w+" "+ref,plain="Neutral note "+w+" "+ref;
 localStorage.setItem("mdb:note:"+id, JSON.stringify({id,title,plain,body:"<p>"+plain+"</p>",pinned:false,kind:"verse",ref:key,srcTitle:"QA "+w,srcHref:href,createdAt:Date.now()-i*1000,updatedAt:Date.now()-i*1000}));}
 localStorage.setItem("mdb:fav:book:bg",JSON.stringify({ts:Date.now(),t:"QA book",h:"/prabhupada-books/bhagavad-gita"}))},{works,units});
 const q=()=>p.locator("main input").first(),row=(kind,key)=>p.locator("[data-"+(kind==="notes"?"note":"fav")+"-row="+JSON.stringify(key)+"]");
 const read=async(kind,key)=>{const x=row(kind,key);return {q:await q().inputValue(),count:await p.locator("[data-"+(kind==="notes"?"note":"fav")+"-row]").count(),focus:await p.evaluate(()=>document.activeElement?.getAttribute("data-note-row")??document.activeElement?.getAttribute("data-fav-row")),offset:await x.evaluate(e=>{let s=e.parentElement;while(s&&!["auto","scroll"].includes(getComputedStyle(s).overflowY))s=s.parentElement;return [e.getBoundingClientRect().top-s.getBoundingClientRect().top,s.scrollTop,s.clientHeight]}),sort:kind==="favorites"?await p.locator(".lib-list-tools button").getAttribute("aria-label"):null,group:kind==="favorites"?await p.locator(".lib-fav-filters [aria-selected=true]").textContent():null}};
 const visibleVerse=async(w,lang)=>{await p.waitForURL(base(lang)+"/"+works[w]+"/1/2");await p.locator(".rd-verse #purport").waitFor();assert((await p.locator(".rd-verse").innerText()).includes("Neutral synthetic "+w+" 1.2 "+lang));};
 const doFav=async(w,lang,initial=false)=>{
 const key="verse:"+w+"/1.2";if(!initial)await p.goto(base(lang)+"/favorites");await q().waitFor();const txt=lang==="ru"?"Текст":"Text";
 await q().fill(txt);await p.locator(".lib-fav-filters button").filter({hasText:lang==="ru"?"Стихи":"Verses"}).click();await p.locator(".lib-list-tools button").click();
 const f=row("favorites",key);await f.scrollIntoViewIfNeeded();await f.focus();const before=await read("favorites",key);
 await f.press("Enter");await visibleVerse(w,lang);await p.goBack();await q().waitFor();await p.waitForTimeout(450);const after=await read("favorites",key);
 const exact=before.q===after.q&&before.count===after.count&&before.sort===after.sort&&before.group===after.group&&after.focus===key&&Math.abs(before.offset[0]-after.offset[0])<=5;
 if(exact){await p.goForward();await visibleVerse(w,lang);const vp=p.viewportSize();await p.setViewportSize({width:vp.width,height:vp.width===390?664:650});await p.goBack();await q().waitFor();await p.waitForTimeout(350);const again=await read("favorites",key);assert.equal(again.focus,key);assert.equal(again.q,before.q);assert(again.offset[0]>=0&&again.offset[0]<again.offset[2]);await p.setViewportSize(vp);}
 return {book:w,before,after,exact};
 };
 const doNote=async(w,lang,initial=false)=>{
 const key=w+"-2";if(!initial)await p.goto(base(lang)+"/notes");await q().fill("QA selected");const x=row("notes",key);await x.scrollIntoViewIfNeeded();await x.focus();const before=await read("notes",key);await x.press("Enter");await p.waitForURL(base(lang)+"/note/"+key);
 const label=lang==="ru"?"Перейти к источнику":"Go to the source";await p.locator("main button[aria-label="+JSON.stringify(lang==="ru"?"Ещё":"More")+"]").first().click();await p.locator(".bms-row").filter({hasText:label}).first().click();await visibleVerse(w,lang);
 await p.goBack();await p.waitForURL(base(lang)+"/note/"+key);await p.goBack();await q().waitFor();await p.waitForTimeout(450);const after=await read("notes",key);
 const exact=before.q===after.q&&before.count===after.count&&after.focus===key&&Math.abs(before.offset[0]-after.offset[0])<=5;
 if(exact){await p.goForward();await p.waitForURL(base(lang)+"/note/"+key);await p.goForward();await visibleVerse(w,lang);const vp=p.viewportSize();await p.setViewportSize({width:vp.width,height:vp.width===390?664:650});await p.goBack();await p.waitForURL(base(lang)+"/note/"+key);await p.goBack();await q().waitFor();await p.waitForTimeout(350);const again=await read("notes",key);assert.equal(again.focus,key);assert(again.offset[0]>=0&&again.offset[0]<again.offset[2]);await p.setViewportSize(vp);}
 return {book:w,before,after,exact};
 };
 const nestedNote=async(w,lang)=>{
  const key="verse:"+w+"/1.2",link=row("favorites",key).locator("[data-fav-note]");await link.scrollIntoViewIfNeeded();await link.focus();await link.press("Enter");await p.waitForURL(base(lang)+"/note/"+w+"-2");
  await p.locator("main button[aria-label="+JSON.stringify(lang==="ru"?"Ещё":"More")+"]").first().click();
  await p.locator(".bms-row").filter({hasText:lang==="ru"?"Перейти к источнику":"Go to the source"}).first().click();await visibleVerse(w,lang);
  await p.goBack();await p.waitForURL(base(lang)+"/note/"+w+"-2");await p.goBack();await q().waitFor();await p.waitForTimeout(350);
  assert(await link.evaluate(e=>document.activeElement===e));assert.equal(await q().inputValue(),lang==="ru"?"Текст":"Text");
 };
  const switchLang=async(kind,src,dest)=>{
  const prior=await q().inputValue();const narrow=p.locator(".gn-lang:visible");
  if(await narrow.count())await narrow.click();else await p.locator(".gn-tongues .gn-top:visible").first().click();
  await p.locator(".gn-tongue[hreflang="+JSON.stringify(dest)+"]:visible").last().click();await p.waitForURL(base(dest)+"/"+kind);await q().waitFor();assert.equal(await q().inputValue(),"");
  await p.goBack();await p.waitForURL(base(src)+"/"+kind);await q().waitFor();await p.waitForTimeout(250);assert.equal(await q().inputValue(),prior);
  await p.goForward();await p.waitForURL(base(dest)+"/"+kind);await q().waitFor();assert.equal(await q().inputValue(),"");
 };
 const removeAndReplace=async(kind,lang)=>{
  const key=kind==="favorites"?"verse:noi/1.2":"noi-2";const item=row(kind,key);await item.scrollIntoViewIfNeeded();await item.focus();const before=await read(kind,key);await item.press("Enter");
  if(kind==="favorites")await visibleVerse("noi",lang);else await p.waitForURL(base(lang)+"/note/noi-2");
  await p.evaluate(({kind,key})=>{const prefix=kind==="favorites"?"mdb:fav:":"mdb:note:";const old=localStorage.getItem(prefix+key);localStorage.removeItem(prefix+key);localStorage.setItem(prefix+(kind==="favorites"?"verse:bg/1.12":"qa-new"),kind==="favorites"?JSON.stringify({ts:Date.now(),h:"/prabhupada-books/bhagavad-gita/1/12",t:"QA synthetic",s:"QA 1.12"}):JSON.stringify({id:"qa-new",title:"QA selected replacement",plain:"QA unrelated",body:"<p>QA unrelated</p>",pinned:false,createdAt:Date.now(),updatedAt:Date.now()}));dispatchEvent(new StorageEvent("storage",{key:prefix+key,oldValue:old,newValue:null,storageArea:localStorage}));},{kind,key});
  if(kind==="favorites")await p.goBack();else await p.waitForURL(base(lang)+"/notes");await q().waitFor();await p.waitForTimeout(350);assert.equal(await item.count(),0);assert.equal(await q().inputValue(),before.q);assert.equal(await p.locator("[data-"+(kind==="notes"?"note":"fav")+"-row]").count(),before.count);assert(await q().evaluate(e=>{const a=e.getBoundingClientRect();let s=e.parentElement;while(s&&!["auto","scroll"].includes(getComputedStyle(s).overflowY))s=s.parentElement;const r=s.getBoundingClientRect();return document.activeElement===e&&a.top>=r.top&&a.bottom<=r.bottom}));
  // A fresh library entry must not reuse this entry's filters.
  const to=base(lang)+"/"+kind;await p.locator(".ln-open").first().click();const target=p.locator(".ln-places a[href="+JSON.stringify(new URL(base(lang)).pathname)+"]").first();await target.click();await p.waitForURL(base(lang));await p.locator(".lib-grid").waitFor();await p.locator(".ln-open").first().click();await p.locator(".ln-places a[href="+JSON.stringify(new URL(to).pathname)+"]").first().click();await p.waitForURL(to);await q().waitFor();assert.equal(await q().inputValue(),"");if(kind==="favorites")assert((await p.locator(".lib-fav-filters [aria-selected=true]").innerText()).startsWith(lang==="ru"?"Все":"All"));
  await p.goBack();await p.waitForURL(base(lang));await p.goBack();await p.waitForURL(to);await q().waitFor();assert.equal(await q().inputValue(),before.q);
 };
 try{
 r.fav1=await doFav("bg",l);await nestedNote("bg",l);r.nested1=true;await switchLang("favorites",l,other);r.favLang=true;r.fav2=await doFav("noi",other,true);await nestedNote("noi",other);r.nested2=true;if(width===390&&r.fav2.exact){await removeAndReplace("favorites",other);r.favDeletedAndFresh=true;}
 r.note1=await doNote("bg",l);await switchLang("notes",l,other);r.noteLang=true;r.note2=await doNote("noi",other,true);if(width===390&&r.note2.exact){await removeAndReplace("notes",other);r.noteDeletedAndFresh=true;}
 r.ok=r.fav1.exact&&r.fav2.exact&&r.note1.exact&&r.note2.exact&&r.favLang&&r.noteLang&&r.nested1&&r.nested2&&!errors.length&&!ext.length&&!writes;
 }catch(e){r.err=String(e);r.url=p.url();r.body=(await p.locator("body").innerText().catch(()=>"")).slice(0,250)}
 if(!r.ok)failure=true;console.log(JSON.stringify({...r,errors,ext,writes}));await p.close();
 }await b.close();srv.close();process.exitCode=failure?1:0;
})().catch(e=>{console.error(e);srv.close();process.exitCode=1});

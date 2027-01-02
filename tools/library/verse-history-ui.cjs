// WebKit loopback regression: independent verse history, neutral fixtures only.
// Cold cross-document Back can lack history.state; it deliberately does not borrow another entry.
const {webkit}=require("playwright"),{buildSync}=require("esbuild"),fs=require("fs"),http=require("http"),os=require("os"),path=require("path"),assert=require("assert/strict");
const repo=path.resolve(__dirname,"../.."),root=fs.mkdtempSync(path.join(os.tmpdir(),"list-chain-"));process.on("exit",()=>fs.rmSync(root,{recursive:true,force:true}));
buildSync({absWorkingDir:repo,entryPoints:["apps/web/src/library/main.tsx"],bundle:true,format:"esm",minify:true,jsx:"automatic",define:{"import.meta.env.VITE_API_BASE":"undefined"},entryNames:"main",assetNames:"[name]-[hash]",external:["/iskcon.svg"],loader:{".woff2":"file",".ttf":"file",".svg":"file",".png":"file",".jpg":"file",".webp":"file"},outdir:root});
const html=fs.readFileSync(path.join(repo,"apps/web/library.html"),"utf8").replace("/src/library/main.tsx","/main.js").replace("</head>",'<link rel="stylesheet" href="/main.css"></head>');
const image=Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+a9YsAAAAASUVORK5CYII=","base64"),works={bg:"bhagavad-gita",noi:"nectar-of-instruction",iso:"sri-isopanisad"},units=Array.from({length:30},(_,i)=>"1."+(i+1));
const chapter=w=>({id:w+".1",number:"1",title_ru:"QA chapter",title_en:"QA chapter",source_url:"",verses:units.length,words:1000});
const verse=(w,r,l)=>({ref:r,label:"QA "+w+" "+r,division:w+".1",division_number:"1",translation:("alpha Neutral synthetic "+w+" "+r+" "+l+" ").repeat(10),devanagari:null,translit:"QA demonstration",tokens:[],purport:"Neutral commentary",words:null,blocks:[["p",("QA "+w+" "+r+" neutral paragraph. ").repeat(120)]],prev:null,next:null});
let writes=0,requests=[],phase="",arm=false,delay=false,failed=0,cancelled=0;
const srv=http.createServer((req,res)=>{let u=new URL(req.url,"http://localhost").pathname;const send=(ct,v,status=200)=>{if(res.destroyed)return;res.writeHead(status,{"Content-Type":ct,"Cache-Control":"no-store","Content-Security-Policy":"default-src 'self' data: blob:;script-src 'self' 'unsafe-inline';style-src 'self' 'unsafe-inline';connect-src 'self';font-src 'self';img-src 'self' data:;media-src 'none'"});res.end(v)};
 if(!["GET","HEAD"].includes(req.method)){writes++;return send("application/json","{}",405)}
 const m=u.match(/^\/media\/library\/app\/([^/]+)\/(en|ru)\/[^/]+\/(.+)\.json$/);if(m){const [,w,l,k]=m;requests.push({phase,w,l,k});if(arm&&w==="bg"&&k==="v/1.2"){arm=false;failed++;return send("application/json","{}",503)}let v;if(k==="x")v=works[w]?{starts:["alpha"],units}:{starts:[],units:[]};else if(k==="x/0"&&works[w])v={alpha:units.map((_,i)=>i?1:0)};else if(k==="toc"&&works[w])v={chapters:[chapter(w)]};else if(k==="l/1"&&works[w])v={...chapter(w),verses:units.map(r=>verse(w,r,l)),intro:[]};else if(k.startsWith("v/")&&works[w])v=verse(w,k.slice(2),l);
 if(delay&&w==="bg"&&/^(toc|l\/1|v\/1\.2)$/.test(k)){if(k==="v/1.2")cancelled++;return setTimeout(()=>send("application/json",JSON.stringify(v??{}),v?200:404),1500)}
 return send("application/json",JSON.stringify(v??{}),v?200:404);}
 const f=path.join(root,u);if(fs.existsSync(f)&&fs.statSync(f).isFile())return send(u.endsWith(".js")?"text/javascript":u.endsWith(".css")?"text/css":u.endsWith(".woff2")?"font/woff2":"application/octet-stream",fs.readFileSync(f));if(/\.(png|jpg|webp|svg)$/.test(u))return send("image/png",image);if(u.includes("prabhupada-books"))return send("text/html",html);return send("application/json","{}");});
(async()=>{
await new Promise(r=>srv.listen(0,"127.0.0.1",r));const o="http://127.0.0.1:"+srv.address().port,b=await webkit.launch();let failedCases=0;
for(const l of ["ru","en"])for(const width of (process.argv.includes("--one")?[390]:[390,820,1440])){
const base=o+"/"+(l==="ru"?"ru/":"")+"prabhupada-books",other=l==="ru"?"en":"ru",otherBase=o+"/"+(other==="ru"?"ru/":"")+"prabhupada-books",tr=(a,b)=>l==="ru"?a:b;
const p=await b.newPage({viewport:{width,height:width===390?844:width===820?1180:900},hasTouch:width<1069}),errors=[],ext=[],r={l,width};p.on("pageerror",e=>errors.push(String(e)));p.on("request",q=>{if(!q.url().startsWith(o)&&!q.url().startsWith("data:"))ext.push(q.url())});p.setDefaultTimeout(12000); await p.addInitScript(()=>window.addEventListener("popstate",()=>{const m=window.__qaMutation;if(m&&history.state?.libVersePositionV2){history.replaceState({...history.state,libVersePositionV2:{...history.state.libVersePositionV2,...m}},"");window.__qaMutation=null;window.__qaMutated=true;}},true));
const scroll=()=>p.locator(".rd-verse>[data-read-scroll]");const source=base+"/nectar-of-instruction/1/2",target=base+"/bhagavad-gita/1/2";
const ready=async(path,w,lang=l)=>{await p.waitForURL(path);await p.locator(".rd-verse #purport").waitFor();assert((await p.locator(".rd-verse").innerText()).includes("Neutral synthetic "+w+" 1.2 "+lang))};
const menu=async(path)=>{await p.locator(".ln-open").first().click();await p.locator(".ln-places a[href="+JSON.stringify(new URL(base+path).pathname)+"]").first().click();await p.waitForURL(base+path)};
const done=()=>p.getByText(tr("Поиск завершён","Search complete"),{exact:true}).waitFor();
try{phase="initial";delay=false;arm=false;writes=0;
await p.goto(source);await ready(source,"noi");await scroll().evaluate(e=>e.scrollTop=280);await p.waitForTimeout(650);r.before=await scroll().evaluate(e=>{e.scrollTop=315;return e.scrollTop});assert(r.before>0);
await menu("/search");await p.locator("main input").first().fill("alpha");await done();const h=p.locator('[data-search-work="bg"][data-search-unit="1.2"]');await h.waitFor();await p.waitForFunction(()=>document.querySelector('[data-search-work="bg"][data-search-unit="1.2"]')?.dataset.searchSettled==="true");await h.press("Enter");await ready(target,"bg");
await scroll().evaluate(e=>e.scrollTop=160);await p.waitForTimeout(400);r.otherPos=await scroll().evaluate(e=>e.scrollTop);
await p.goBack();await p.waitForURL(base+"/search");await done();await p.goBack();await ready(source,"noi");await p.waitForTimeout(500);r.back=await scroll().evaluate(e=>e.scrollTop);
assert(Math.abs(r.back-r.before)<=8);
await p.goForward();await p.waitForURL(base+"/search");await done();await p.goForward();await ready(target,"bg");await p.waitForTimeout(350);r.forward=await scroll().evaluate(e=>e.scrollTop);assert(Math.abs(r.forward-r.otherPos)<=8);
await p.goBack();await p.waitForURL(base+"/search");await p.goBack();await ready(source,"noi");await p.waitForTimeout(300);
assert(Math.abs(await scroll().evaluate(e=>e.scrollTop)-r.before)<=8);
const narrow=p.locator(".gn-lang:visible");if(await narrow.count())await narrow.click();else await p.locator(".gn-tongues .gn-top:visible").first().click();
await p.locator(".gn-tongue[hreflang="+JSON.stringify(other)+"]:visible").last().click();await ready(otherBase+"/nectar-of-instruction/1/2","noi",other);await p.waitForTimeout(350);r.otherLocale=await scroll().evaluate(e=>e.scrollTop);assert.equal(r.otherLocale,0);await p.goBack();await ready(source,"noi");await p.waitForTimeout(350);r.localeBack=await scroll().evaluate(e=>e.scrollTop);r.nativeState=await p.evaluate(()=>!!history.state?.libVersePositionV2);if(r.nativeState)assert(Math.abs(r.localeBack-r.before)<=8);else assert.equal(r.localeBack,0);
if(width===390){
 for(const mutation of [{rev:"/confirmed/obsolete"},{scope:"obsolete-language"},{work:"bg"},{chapter:"1.3"},{lang:other}]){
   await scroll().evaluate(e=>e.scrollTop=315);await p.waitForTimeout(500);assert(await p.evaluate(()=>history.state?.libVersePositionV2?.top===315));await menu("/search");await p.evaluate(m=>{window.__qaMutation=m;window.__qaMutated=false},mutation);await p.goBack();await ready(source,"noi");await p.waitForTimeout(250);assert(await p.evaluate(()=>window.__qaMutated));assert.equal(await scroll().evaluate(e=>e.scrollTop),0);
 }r.stale=5;
 // Actual note action; its existing one-shot focus and scroll restoration must win.
 await p.goto(source);await ready(source,"noi");await scroll().evaluate(e=>e.scrollTop=185);await p.waitForTimeout(500);
 const more=p.locator(".lib-verse-bar header button[aria-label="+JSON.stringify(tr("Ещё","More"))+"]").first();await more.click();await p.locator(".bms-row").filter({hasText:tr("В заметки","Add to notes")}).first().click();const editor=p.locator("[contenteditable=true]").first();await editor.waitFor();await editor.fill("Neutral QA note");await p.waitForTimeout(650);await p.getByRole("button",{name:tr("Готово","Done"),exact:true}).first().click();await editor.waitFor({state:"hidden"});await p.locator("main button[aria-label="+JSON.stringify(tr("Назад","Back"))+"]").first().click();await ready(source,"noi");await p.waitForTimeout(350);r.noteBack=await scroll().evaluate(e=>e.scrollTop);assert(Math.abs(r.noteBack-185)<=8);assert(await more.evaluate(e=>e===document.activeElement));assert.equal(await p.evaluate(()=>history.state?.libNoteOriginV2),null);r.noteFocus=true;
 await p.goto(source+"#purport");await p.locator(".rd-verse #purport").waitFor();await p.waitForTimeout(300);
 const anchor=await p.locator(".rd-verse #purport").evaluate(e=>e.getBoundingClientRect().top-e.closest("[data-read-scroll]").getBoundingClientRect().top);assert(Math.abs(anchor-28)<=2);assert.equal(await p.evaluate(()=>history.state?.libVersePositionV2??null),null);r.hash=true;
}
assert.equal(errors.length,0);assert.equal(ext.length,0);assert.equal(writes,0);r.ok=true;
}catch(e){r.error=String(e);r.path=p.url()}if(!r.ok)failedCases++;console.log(JSON.stringify({...r,errors,ext,writes}));await p.close()
} await b.close();srv.close();process.exitCode=failedCases?1:0;
})().catch(e=>{console.error(e);srv.close();process.exitCode=1});

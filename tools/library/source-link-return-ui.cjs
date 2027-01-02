// Actual library reader on loopback; all content is neutral synthetic fixtures. No real accounts, texts, media or external requests.
const {webkit}=require("playwright"),{buildSync}=require("esbuild"),fs=require("fs"),http=require("http"),os=require("os"),path=require("path"),assert=require("assert/strict");
const repo=path.resolve(__dirname,"../.."),root=fs.mkdtempSync(path.join(os.tmpdir(),"list-chain-"));process.on("exit",()=>fs.rmSync(root,{recursive:true,force:true}));
buildSync({absWorkingDir:repo,entryPoints:["apps/web/src/library/main.tsx"],bundle:true,format:"esm",minify:true,jsx:"automatic",define:{"import.meta.env.VITE_API_BASE":"undefined"},entryNames:"main",assetNames:"[name]-[hash]",external:["/iskcon.svg"],loader:{".woff2":"file",".ttf":"file",".svg":"file",".png":"file",".jpg":"file",".webp":"file"},outdir:root});
const html=fs.readFileSync(path.join(repo,"apps/web/library.html"),"utf8").replace("/src/library/main.tsx","/main.js").replace("</head>",'<link rel="stylesheet" href="/main.css"></head>');
const image=Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+a9YsAAAAASUVORK5CYII=","base64"),works={bg:"bhagavad-gita",noi:"nectar-of-instruction",iso:"sri-isopanisad",bbd:"beyond-birth-and-death"},units=Array.from({length:30},(_,i)=>"1."+(i+1));
const chapter=w=>({id:w+".1",number:"1",title_ru:"QA chapter",title_en:"QA chapter",source_url:"",verses:units.length,words:1000});
const verse=(w,r,l)=>({ref:r,label:"QA "+w+" "+r,division:w+".1",division_number:"1",translation:("alpha Neutral synthetic "+w+" "+r+" "+l+" ").repeat(10),devanagari:null,translit:"QA demonstration",tokens:[],purport:"Neutral commentary",words:null,blocks:[["p",("QA "+w+" "+r+" neutral paragraph. ").repeat(120)]],prev:null,next:null});
let writes=0,requests=[],phase="",arm=false,delay=false,failed=0,cancelled=0;
const srv=http.createServer((req,res)=>{let u=new URL(req.url,"http://localhost").pathname;const send=(ct,v,status=200)=>{if(res.destroyed)return;res.writeHead(status,{"Content-Type":ct,"Cache-Control":"no-store","Content-Security-Policy":"default-src 'self' data: blob:;script-src 'self' 'unsafe-inline';style-src 'self' 'unsafe-inline';connect-src 'self';font-src 'self';img-src 'self' data:;media-src 'none'"});res.end(v)};
 if(!["GET","HEAD"].includes(req.method)){writes++;return send("application/json","{}",405)}
 const m=u.match(/^\/media\/library\/app\/([^/]+)\/(en|ru)\/[^/]+\/(.+)\.json$/);if(m){const [,w,l,k]=m;requests.push({phase,w,l,k});if(arm&&w==="bg"&&k==="v/1.2"){arm=false;failed++;return send("application/json","{}",503)}let v;if(k==="x")v=works[w]?{starts:["alpha"],units}:{starts:[],units:[]};else if(k==="x/0"&&works[w])v={alpha:units.map((_,i)=>i?1:0)};else if(k==="toc"&&works[w])v={chapters:[w==="bbd"?{...chapter(w),verses:0,prose:1}:chapter(w)]};else if(k==="l/1"&&w==="bbd")v={id:"bbd.1",number:"1",blocks:Array.from({length:60},(_,i)=>["p",("QA neutral prose paragraph "+i+". ").repeat(14)])};else if(k==="l/1"&&works[w])v={...chapter(w),verses:units.map(r=>verse(w,r,l)),intro:[]};else if(k.startsWith("v/")&&works[w])v=verse(w,k.slice(2),l);
 if(delay&&w==="bg"&&/^(toc|l\/1|v\/1\.2)$/.test(k)){if(k==="v/1.2")cancelled++;return setTimeout(()=>send("application/json",JSON.stringify(v??{}),v?200:404),1500)}
 return send("application/json",JSON.stringify(v??{}),v?200:404);}
 const f=path.join(root,u);if(fs.existsSync(f)&&fs.statSync(f).isFile())return send(u.endsWith(".js")?"text/javascript":u.endsWith(".css")?"text/css":u.endsWith(".woff2")?"font/woff2":"application/octet-stream",fs.readFileSync(f));if(/\.(png|jpg|webp|svg)$/.test(u))return send("image/png",image);if(u.includes("prabhupada-books"))return send("text/html",html);return send("application/json","{}");});

(async()=>{
await new Promise(r=>srv.listen(0,"127.0.0.1",r));const o="http://127.0.0.1:"+srv.address().port,b=await webkit.launch();let failedCases=0;
for(const l of ["ru","en"])for(const width of (process.argv.includes("--one")?[390]:[390,820,1440])){
 const p=await b.newPage({viewport:{width,height:width===390?844:width===820?1180:900},hasTouch:width<1069}),errors=[],ext=[],r={l,width,checks:[]};p.on("pageerror",e=>errors.push(String(e)));p.on("request",q=>{if(!q.url().startsWith(o)&&!q.url().startsWith("data:"))ext.push(q.url())});p.setDefaultTimeout(12000);await p.addInitScript(()=>window.addEventListener("popstate",()=>{if(window.__sourceMutation&&history.state?.libBookSourceFocusV1){history.replaceState({...history.state,libBookSourceFocusV1:{...history.state.libBookSourceFocusV1,...window.__sourceMutation}},"");window.__sourceMutation=null;window.__sourceMutated=true;}if(window.__injectSourceFocus&&history.state?.libNoteOriginV2){const o=history.state.libNoteOriginV2;history.replaceState({...history.state,libBookSourceFocusV1:{v:1,kind:"verse",work:o.work,ref:o.ref,href:location.pathname,scope:o.scope,rev:o.edition,lang:location.pathname.startsWith("/ru/")?"ru":"en"}},"");window.__sourceInjected=true;window.__injectSourceFocus=false;}},true));
 const book=o+(l==="ru"?"/ru":"")+"/prabhupada-books/bhagavad-gita";
 try{
  for(const kind of ["chapter","verse","prose"]){
   const cover=kind==="prose"?book.replace("bhagavad-gita","beyond-birth-and-death"):book;const path=cover+(kind==="verse"?"/1/2":"/1"),cls=kind==="verse"?".rd-verse":".rd-chapter";
   await p.goto(path);const link=p.locator(cls+" a.rd-source-book:visible").first();const settled=async()=>{await link.waitFor();if(kind==="prose")await p.getByText("QA neutral prose paragraph 0.",{exact:false}).first().waitFor();else if(kind==="chapter")await p.locator(cls+" [data-vref]").first().waitFor();else await p.locator(cls+" #purport").waitFor();await p.waitForTimeout(300)};await settled();
   const s=p.locator(cls+">[data-read-scroll]").first();await link.focus();await p.waitForTimeout(200);const before=await s.evaluate(e=>e.scrollTop);
   assert.equal(await link.getAttribute("href"),new URL(cover).pathname);assert(await link.evaluate(e=>e===document.activeElement));
   const decoration=await link.evaluate(e=>({style:getComputedStyle(e).textDecorationStyle,line:getComputedStyle(e).textDecorationLine,width:e.getBoundingClientRect().width,height:e.getBoundingClientRect().height}));
   await link.press("Enter");await p.waitForURL(cover);await p.locator(".bk-hero").waitFor();await p.goBack();await p.waitForURL(path);await settled();await p.waitForFunction(()=>!!document.activeElement?.matches("a[data-lib-book-source]")&&!history.state?.libBookSourceFocusV1,{},{timeout:3500});
   const after=await s.evaluate(e=>e.scrollTop),focus=await link.evaluate(e=>e===document.activeElement),active=await p.evaluate(()=>({tag:document.activeElement?.tagName,cls:document.activeElement?.className,aria:document.activeElement?.getAttribute("aria-label")}));
   await p.goForward();await p.waitForURL(cover);await p.goBack();await p.waitForURL(path);await settled();
   const secondFocus=await link.evaluate(e=>e===document.activeElement);
   const modifier=await link.evaluate(e=>{const cases=[{ctrlKey:true},{metaKey:true},{shiftKey:true},{altKey:true},{button:1}];return cases.map(params=>{let appPrevented=true;const stop=event=>{appPrevented=event.defaultPrevented;event.preventDefault()};window.addEventListener("click",stop,{once:true});e.dispatchEvent(new MouseEvent("click",{bubbles:true,cancelable:true,...params}));return !appPrevented;});});
   assert(modifier.every(Boolean));assert.equal(p.url(),path);
   // Pointer opening deliberately does not arm keyboard focus restoration.
   await link.click();await p.waitForURL(cover);await p.goBack();await p.waitForURL(path);await settled();assert.equal(await link.evaluate(e=>e===document.activeElement),false);
   // A forged/obsolete edition of this exact history entry cannot restore focus.
   await link.focus();await link.press("Enter");await p.waitForURL(cover);await p.evaluate(()=>{window.__sourceMutation={rev:"/obsolete"};window.__sourceMutated=false});await p.goBack();await p.waitForURL(path);await settled();await p.waitForFunction(()=>window.__sourceMutated===true&&!history.state?.libBookSourceFocusV1,{},{timeout:3500}).catch(()=>{});const rejection=await p.evaluate(()=>({mutated:window.__sourceMutated===true,state:history.state?.libBookSourceFocusV1??null}));if(!rejection.mutated||rejection.state)console.log(JSON.stringify({l,width,kind,rejection}));const rejected=rejection.mutated&&!rejection.state;assert(rejected);assert.equal(await link.evaluate(e=>e===document.activeElement),false);
   assert(focus);assert.equal(before,after);assert.equal(secondFocus,false);
   let notePriority=null;
   if(kind==="verse"&&width===390){
     const tr=(a,b)=>l==="ru"?a:b;
     await s.evaluate(e=>e.scrollTop=185);await p.waitForTimeout(550);
     const more=p.locator(".lib-verse-bar header button[aria-label="+JSON.stringify(tr("Ещё","More"))+"]").first();
     await more.click();await p.locator(".bms-row").filter({hasText:tr("В заметки","Add to notes")}).first().click();const editor=p.locator("[contenteditable=true]").first();await editor.waitFor();await editor.fill("Neutral QA note");await p.waitForTimeout(650);
     await p.getByRole("button",{name:tr("Готово","Done"),exact:true}).first().click();await editor.waitFor({state:"hidden"});await p.evaluate(()=>window.__injectSourceFocus=true);await p.locator("main button[aria-label="+JSON.stringify(tr("Назад","Back"))+"]").first().click();
     await p.waitForURL(path);await settled();assert(Math.abs(await s.evaluate(e=>e.scrollTop)-185)<=8);assert(await more.evaluate(e=>e===document.activeElement));assert(await p.evaluate(()=>window.__sourceInjected&&!history.state?.libBookSourceFocusV1&&!history.state?.libNoteOriginV2));notePriority=true;
   }
   assert.equal(decoration.style,"solid");assert.equal(decoration.line,"underline");assert(decoration.height>=44&&decoration.width>=44);
   r.checks.push({kind,before,after,focus,active,secondFocus,decoration,modifier,pointer:true,rejected:true,notePriority});
  }
  assert.equal(errors.length,0);assert.equal(ext.length,0);assert.equal(writes,0);r.ok=true;
 }catch(e){r.error=String(e);r.path=p.url();failedCases++}
 console.log(JSON.stringify({...r,errors,ext,writes}));await p.close()
}await b.close();srv.close();process.exitCode=failedCases?1:0;
})().catch(e=>{console.error(e);srv.close();process.exitCode=1});

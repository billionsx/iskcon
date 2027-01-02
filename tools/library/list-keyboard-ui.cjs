// Real library on loopback, all notes/favorites synthetic; no corpus, accounts, media or external requests.
// Optional --dist <dir> uses a previously built exact fixture (test.html, main.js/css).
const {webkit}=require("playwright"),{buildSync}=require("esbuild"),fs=require("fs"),http=require("http"),os=require("os"),path=require("path"),assert=require("assert/strict");
const repo=path.resolve(__dirname,"../.."),distAt=process.argv.indexOf("--dist"),root=distAt>=0?path.resolve(process.argv[distAt+1]):fs.mkdtempSync(path.join(os.tmpdir(),"list-keyboard-"));
let html;
if(distAt>=0) html=fs.readFileSync(path.join(root,"test.html"),"utf8");
else {
 process.on("exit",()=>fs.rmSync(root,{recursive:true,force:true}));
 buildSync({absWorkingDir:repo,entryPoints:["apps/web/src/library/main.tsx"],bundle:true,format:"esm",minify:true,jsx:"automatic",define:{"import.meta.env.VITE_API_BASE":"undefined"},entryNames:"main",assetNames:"[name]-[hash]",external:["/iskcon.svg"],loader:{".woff2":"file",".ttf":"file",".svg":"file",".png":"file",".jpg":"file",".webp":"file"},outdir:root});
 html=fs.readFileSync(path.join(repo,"apps/web/library.html"),"utf8").replace("/src/library/main.tsx","/main.js").replace("</head>",'<link rel="stylesheet" href="/main.css"></head>');
}
const expect=!process.argv.includes("--baseline");
const image=Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+a9YsAAAAASUVORK5CYII=","base64");
let writes=0;
const srv=http.createServer((req,res)=>{const u=new URL(req.url,"http://localhost").pathname;const send=(ct,v,status=200)=>{res.writeHead(status,{"Content-Type":ct,"Cache-Control":"no-store","Content-Security-Policy":"default-src 'self' data: blob:;script-src 'self' 'unsafe-inline';style-src 'self' 'unsafe-inline';connect-src 'self';font-src 'self';img-src 'self' data:;media-src 'none'"});res.end(v)};
 if(!["GET","HEAD"].includes(req.method)){writes++;return send("application/json","{}",405)}
 const f=path.join(root,u);if(fs.existsSync(f)&&fs.statSync(f).isFile())return send(u.endsWith(".js")?"text/javascript":u.endsWith(".css")?"text/css":u.endsWith(".woff2")?"font/woff2":"application/octet-stream",fs.readFileSync(f));
 if(/\.(png|jpg|webp|svg)$/.test(u))return send("image/png",image);if(u.includes("prabhupada-books")&&!u.endsWith(".json"))return send("text/html",html);return send("application/json","{}");});
(async()=>{await new Promise(r=>srv.listen(0,"127.0.0.1",r));const o="http://127.0.0.1:"+srv.address().port,b=await webkit.launch();let failures=0;
for(const l of ["ru","en"])for(const width of (process.argv.includes("--one")?[390]:[390,820,1440])){
 const base=o+(l==="ru"?"/ru":"")+"/prabhupada-books",tr=(a,b)=>l==="ru"?a:b;
 const p=await b.newPage({viewport:{width,height:width===390?844:width===820?1180:900},hasTouch:width<1069}),errors=[],ext=[],r={l,width};p.on("pageerror",e=>errors.push(String(e)));p.on("request",q=>{if(!q.url().startsWith(o)&&!q.url().startsWith("data:"))ext.push(q.url())});p.setDefaultTimeout(12000);
 await p.addInitScript(({l})=>{if(sessionStorage.getItem("qa-initial"))return;sessionStorage.setItem("qa-initial","1");let now=Date.now();const root=(l==="ru"?"/ru":"")+"/prabhupada-books";for(const [i,w,slug,k,ref] of [[0,"bg","bhagavad-gita","chapter","bg.1"],[1,"noi","nectar-of-instruction","chapter","noi.1"],[2,"bg","bhagavad-gita","verse","1.1"],[3,"noi","nectar-of-instruction","verse","1.2"]])localStorage.setItem("mdb:fav:"+k+":"+w+"/"+ref,JSON.stringify({ts:now+i*1000,t:"QA "+(i%2?"Alpha":"Zulu")+" "+w,s:"Neutral",h:root+"/"+slug+"/1"+(k==="verse"?"/"+ref.split(".").at(-1):"")}));for(let i=0;i<3;i++){const id="qa-"+i;localStorage.setItem("mdb:note:"+id,JSON.stringify({id,title:"QA neutral note "+i,plain:"Neutral note",body:"<p>Neutral note</p>",pinned:false,kind:"verse",ref:"verse:bg/1."+i,srcTitle:"QA BG",srcHref:root+"/bhagavad-gita/1/"+(i+1),createdAt:now-i*1000,updatedAt:now-i*1000}));}},{l});
 const isActive=loc=>loc.evaluate(e=>document.activeElement===e);
 const active=()=>p.evaluate(()=>({tag:document.activeElement?.tagName,role:document.activeElement?.getAttribute("role"),label:document.activeElement?.getAttribute("aria-label"),focus:document.hasFocus()}));
 const rows=()=>p.locator("[data-fav-row]"),noteRows=()=>p.locator("[data-note-row]"),ids=()=>rows().evaluateAll(es=>es.map(e=>e.dataset.favRow));
 const popups=()=>p.locator("dialog[open], [aria-modal=true]:visible, [role=menu]:visible").count();
 const checkClear=async(search,count,rows)=>{const clear=p.locator("main button[aria-label="+JSON.stringify(tr("Очистить","Clear"))+"]").first();
   await search.fill("QA");await search.press("Escape");assert.equal(await search.inputValue(),"QA");assert(await isActive(search));
   await clear.waitFor();await clear.focus();await clear.press("Enter");await clear.waitFor({state:"detached"});assert.equal(await search.inputValue(),"");const keyFocus=await isActive(search);if(expect)assert(keyFocus);
   await search.fill("QA");if(width<1069)await clear.tap();else await clear.click();await clear.waitFor({state:"detached"});assert.equal(await search.inputValue(),"");const touchFocus=await isActive(search);if(expect)assert(touchFocus);
   assert.equal(await rows().count(),count);return {keyFocus,touchFocus,rows:await rows().count(),popups:await popups(),active:await active()};};
 try{
  await p.goto(base+"/favorites");await rows().first().waitFor();assert.equal(await rows().count(),4);
  const sort=p.locator(".lib-list-tools button").first();await sort.focus();const before=await ids(),label=await sort.getAttribute("aria-label");await sort.press("Enter");const sorted=await ids();assert.notDeepEqual(before,sorted);assert.notEqual(await sort.getAttribute("aria-label"),label);assert(await isActive(sort));assert.equal(await popups(),0);await sort.press("Escape");assert(await isActive(sort));await sort.press("Space");assert.deepEqual(await ids(),before);assert(await isActive(sort));r.sort=true;
  const chips=p.locator(".lib-fav-filters [role=tab]");assert.equal(await chips.count(),3);const all=chips.nth(0),chapter=chips.nth(1),verse=chips.nth(2);
  await chapter.focus();await chapter.press("Enter");assert.equal(await chapter.getAttribute("aria-selected"),"true");assert.equal(await rows().count(),2);assert(await isActive(chapter));await chapter.press("Escape");assert(await isActive(chapter));assert.equal(await popups(),0);
  await verse.focus();await verse.press("Space");assert.equal(await verse.getAttribute("aria-selected"),"true");assert.equal(await rows().count(),2);assert(await isActive(verse));await verse.press("ArrowLeft");r.arrow={active:await active(),selected:await chips.evaluateAll(es=>es.map(e=>e.getAttribute("aria-selected"))),parentRole:await chips.first().evaluate(e=>e.parentElement.getAttribute("role"))};await all.focus();await all.press("Enter");assert.equal(await rows().count(),4);r.filters=true;
  const search=p.locator("main input").first();r.favoriteClear=await checkClear(search,4,rows);
  // reveal only, never delete
  const fav=rows().first(),remove=fav.locator("..").locator("button[aria-label="+JSON.stringify(tr("Убрать из избранного","Remove from favorites"))+"]").last();
  await fav.focus();await fav.press("ArrowLeft");assert.equal(await fav.getAttribute("aria-expanded"),"true");await p.keyboard.press("Tab");r.favTab=await active();await p.keyboard.press("Escape");r.favNestedEscape={expanded:await fav.getAttribute("aria-expanded"),focus:await isActive(fav),active:await active()};if(expect){assert.equal(r.favNestedEscape.expanded,"false");assert(r.favNestedEscape.focus);await fav.press("ArrowLeft");await p.keyboard.press("Tab");await p.keyboard.press("ArrowRight");assert.equal(await fav.getAttribute("aria-expanded"),"false");assert(await isActive(fav));r.favNestedArrow=true;}
  if(await fav.getAttribute("aria-expanded")==="false")await fav.press("ArrowLeft");await remove.focus();await remove.press("Escape");assert.equal(await fav.getAttribute("aria-expanded"),"false");assert(await isActive(fav));assert(await remove.isDisabled());assert.equal(await rows().count(),4);r.favCancel=true;
  await p.goto(base+"/notes");await noteRows().first().waitFor();assert.equal(await noteRows().count(),3);const noteSearch=p.locator("main input").first();r.noteClear=await checkClear(noteSearch,3,noteRows);
  const note=noteRows().first(),del=note.locator("..").locator("button[aria-label="+JSON.stringify(tr("Удалить заметку","Delete the note"))+"]").last();
  await note.focus();await note.press("ArrowLeft");assert.equal(await note.getAttribute("aria-expanded"),"true");await del.focus();await del.press("Escape");assert.equal(await note.getAttribute("aria-expanded"),"false");assert(await isActive(note));assert(await del.isDisabled());r.noteCancel=true;
  await note.press("ArrowLeft");await del.focus();await del.press("Enter");const dlg=p.locator("dialog[open]").first();await dlg.waitFor();await p.waitForTimeout(200);r.dialogStart=await active();
  const trap=[];for(let i=0;i<6;i++){await p.keyboard.press("Tab");trap.push(await dlg.evaluate(e=>({inside:e.contains(document.activeElement),tag:document.activeElement?.tagName,focus:document.hasFocus(),background:document.activeElement!==document.body&&!e.contains(document.activeElement)})));}
  await p.keyboard.press("Escape");await dlg.waitFor({state:"detached"});assert.equal(await noteRows().count(),3);r.dialog={trap,focus:await isActive(note),expanded:await note.getAttribute("aria-expanded")};assert(r.dialog.focus);assert(trap.every(x=>!x.background));
  assert.equal(errors.length+ext.length+writes,0);r.ok=true;
 }catch(e){r.error=String(e);r.path=p.url();failures++}
 console.log(JSON.stringify({...r,errors,ext,writes}));await p.close();
}await b.close();srv.close();process.exitCode=failures?1:0})().catch(e=>{console.error(e);srv.close();process.exitCode=1});

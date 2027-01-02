/* Full built works shell + React LibraryApp, exact Claude #8302416849 /3,/1,/3. 
 * Build apps/web first; run this script from repo root. --quick: 390; --params: extra URL/encoding tests.
 * No real corpus/media, local HTTP fixtures only. */
const fs=require("fs"),http=require("http"),path=require("path"),{execFileSync}=require("child_process"),assert=require("assert/strict"),{webkit}=require("playwright");
(async()=>{const dist=path.resolve("apps/web/dist"),chapters=[1,2,3].map(n=>({id:"bstharmonist."+n,number:String(n),title_ru:"Neutral chapter "+n,title_en:"Neutral chapter "+n,source_url:"",verses:0,prose:1}));
const chapter=n=>({id:"bstharmonist."+n,number:String(n),verses:Array.from({length:20},(_,i)=>({ref:"p"+i,label:"Neutral item "+i,translation:"Neutral passage "+n+" "+i}))});
const assembled=fs.readFileSync("apps/web/src/dhama/menu/menu.client.js","utf8").replace(/^export /gm,"")+"\nwireMenu(document.body, {}); wireFoot(document.body, {});\n"+fs.readFileSync("apps/web/src/library/acharya/works.client.js","utf8");
const hash=require("crypto").createHash("sha256").update(assembled).digest("hex").slice(0,10);for(const l of ["en","ru"])assert(fs.readFileSync(path.join(dist,"works-shell",l+".html"),"utf8").includes("/assets/works-"+hash+".js"),"Build current source first");assert.equal(fs.readFileSync(path.join(dist,"assets","works-"+hash+".js"),"utf8"),assembled);
const server=http.createServer((req,res)=>{const u=new URL(req.url,"http://localhost"),p=u.pathname;res.setHeader("Cache-Control","no-store");res.setHeader("Content-Security-Policy","default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'self'; font-src 'self' data:; media-src 'none'; worker-src 'none'");
const send=(s,type="text/html; charset=utf-8")=>{res.setHeader("Content-Type",type);res.end(s);},json=x=>send(JSON.stringify(x),"application/json");if(p.endsWith("/acharya-books/works"))return send(p.startsWith("/ru/")?pages.ru:pages.en);
if(/^\/(?:ru\/)?acharya-books\/the-harmonist\/[13]$/.test(p))return send(readers[p]);
if(p.endsWith("/toc.json")&&p.includes("/bstharmonist/"))return json({chapters});if(/\/bstharmonist\/.*\/l\/[13]\.json$/.test(p))return json(chapter(Number(p.match(/([13])\.json$/)[1])));
if(p.startsWith("/api/"))return json({});if(p.startsWith("/assets/")&&/^\/assets\/[a-zA-Z0-9_.-]+\.(?:js|css|woff2?|ttf)$/.test(p)){let f=path.join(dist,p);if(fs.existsSync(f))return send(fs.readFileSync(f),p.endsWith(".js")?"text/javascript":p.endsWith(".css")?"text/css":"font/woff2");}
if(/\.(svg|png|jpg|jpeg|webp|ico)$/.test(p))return send('<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32"></svg>',"image/svg+xml");res.writeHead(404).end();});
await new Promise(r=>server.listen(0,"127.0.0.1",r));const host="http://127.0.0.1:"+server.address().port;
const gen=`import {worksAt,fill} from "./apps/web/src/library/acharya/works";import {fillLibrary} from "./apps/web/src/library/seo";import {pre} from "./apps/web/src/seo/pre";import {readFileSync} from "node:fs"; const chapters=${JSON.stringify(chapters)};const chapter=${chapter.toString()};const store={get:async(k)=>({json:async()=>k.endsWith("toc.json")?{chapters}:chapter(Number(k.match(/([13])\\.json$/)?.[1]||1))})};const pages={},readers={};for(const l of ["en","ru"]){const root=(l==="ru"?"/ru":"")+"/acharya-books",u=root+"/works";pages[l]=fill(readFileSync("apps/web/dist/works-shell/"+l+".html","utf8"),worksAt(u).page,${JSON.stringify(host)});for(const n of [1,3]){const p=root+"/the-harmonist/"+n,w=await fillLibrary(p,${JSON.stringify(host)},store);let html=readFileSync("apps/web/dist/library.html","utf8").replace('<html lang="en"','<html lang="'+l+'"');if(w&&"html" in w)html=html.replace('<div id="root"></div>','<div id="root">'+pre(p,w.html)+'</div>');readers[p]=html;}}await Bun.write(Bun.stdout,JSON.stringify({pages,readers}));`;
const {pages,readers}=JSON.parse(execFileSync(process.env.BUN??"bun",["-e",gen],{encoding:"utf8",maxBuffer:8e6}));
const b=await webkit.launch({headless:true});let fails=0;try{for(const l of ["ru","en"])for(const [width,height] of process.argv.includes("--quick")?[[390,844]]:[[390,844],[820,1180],[1440,900]]){
 const c=await b.newContext({viewport:{width,height},serviceWorkers:"block"}),p=await c.newPage(),js=[],external=[];
 await c.addInitScript(()=>{window.__coldDoc=Math.random();window.__initialState=history.state===null;});
 p.on("pageerror",e=>js.push(e.message));p.on("request",r=>{if(!r.url().startsWith(host)&&!r.url().startsWith("data:"))external.push(r.url())});
 const root=host+(l==="ru"?"/ru":"")+"/acharya-books",base=root+"/works",from=base+(process.argv.includes("--params")?"?mode=reader&tag=a%2Bb&tag=x%20y&empty=#fixture":"");
 const params=(u)=>{const v=new URL(u);v.searchParams.delete("q");return [v.pathname,[...v.searchParams.entries()],v.hash]};
 const expectedParams=params(from);
 const state=()=>p.evaluate(()=>({doc:window.__coldDoc,initialState:window.__initialState,pathname:location.pathname,q:new URL(location.href).searchParams.get("q"),value:document.querySelector(".works input[type=search]")?.value??null,count:document.querySelectorAll(".works .list li:not([hidden])").length,legacy:!!history.state?.worksIndexSearch,viewValue:history.state?.worksIndexView?.value??null,viewQuery:history.state?.worksIndexView?.q??null,stored:[sessionStorage.getItem("mah:works-reader-return:v1"),sessionStorage.getItem("mah:works-reader-entries:v1")],len:history.length,canonical:document.querySelector("link[rel=canonical]")?.href??null}));
 try{
  await p.goto(from);await p.locator(".works-status").waitFor({state:"attached"});const initial=await state(),field=p.locator(".works input[type=search]"),visible=()=>p.locator(".works .list li:not([hidden]) a").filter({visible:true});
  assert.equal(initial.value,"");assert.equal(initial.q,null);assert.deepEqual(params(p.url()),expectedParams);
  await field.fill("harmonist");await p.waitForTimeout(700);
  let st=await state();assert.equal(st.q,"harmonist");assert.equal(st.len,initial.len);assert.deepEqual(params(p.url()),expectedParams);
  assert.equal(await visible().count(),3);assert.equal(await visible().nth(1).getAttribute("href"),new URL(root+"/the-harmonist/3").pathname);
  const returns=[];
  for(const n of [3,1,3]){
    const target=root+"/the-harmonist/"+n,prior=await state();
    const a=p.locator(".works .list li:not([hidden]) a[href='"+new URL(target).pathname+"']");assert.equal(await a.count(),1);await a.click();await p.waitForURL(target);await p.waitForTimeout(3500);
    assert(await p.locator(".rd-prose").getByText("Neutral passage "+n+" 0",{exact:true}).isVisible(),"React reader not ready at 3.5s");
    await p.goBack();await p.waitForURL(u=>u.pathname===new URL(base).pathname&&u.searchParams.get("q")==="harmonist");await p.waitForTimeout(2500);
    const back=await state();assert.equal(back.value,"harmonist");assert.equal(back.count,3);assert.equal(back.q,"harmonist");assert.deepEqual(params(p.url()),expectedParams);assert.equal(back.legacy,false);assert.equal(back.viewValue,null);assert.equal(back.viewQuery,null);assert.deepEqual(back.stored,[null,null]);assert.equal(new URL(back.canonical).search,"");returns.push({n,query:back.value,count:back.count,cold:back.doc!==prior.doc,initialState:back.initialState});
  }
  if(process.argv.includes("--params")){
    const special="Гоур + & # ? / é 漢字",before=await state();await field.fill(special);await p.waitForTimeout(300);assert.equal((await state()).q,special);assert.equal((await state()).len,before.len);assert.deepEqual(params(p.url()),expectedParams);
    await p.reload();await p.locator(".works-status").waitFor({state:"attached"});assert.equal((await state()).value,special);assert.deepEqual(params(p.url()),expectedParams);
  }
  await p.getByRole("button",{name:l==="ru"?"Очистить поиск":"Clear search"}).click();await p.waitForTimeout(300);
  const cleared=await state();assert.equal(cleared.q,null);assert.equal(cleared.value,"");assert.equal(cleared.count,initial.count);assert.deepEqual(params(p.url()),expectedParams);
  const direct=new URL(from);direct.searchParams.set("q","harmonist");await p.goto(direct.href);await p.locator(".works-status").waitFor({state:"attached"});const opened=await state();assert.equal(opened.value,"harmonist");assert.equal(opened.count,3);
  assert.equal(js.length,0);assert.equal(external.length,0);console.log(JSON.stringify({l,width,returns,cleared:cleared.count,direct:opened.count,params:process.argv.includes("--params"),js,external:external.length}));
 }catch(e){console.log(l,width,e.message,js);fails++;}finally{await c.close()}}
}finally{await b.close();await new Promise(r=>server.close(r))}if(fails)process.exitCode=1;
})().catch(e=>{console.error(e);process.exit(1)});

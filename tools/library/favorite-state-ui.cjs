// Loopback actual library UI and isolated legacy markup parity; all reading data synthetic.
// node tools/library/favorite-state-ui.cjs --legacy <baseSHA> runs only legacy parity.
if(process.argv[2]==="--legacy"){
const fs=require("fs"),cp=require("child_process"),path=require("path"),assert=require("assert/strict"),ts=require("typescript"),React=require("react"),{renderToStaticMarkup}=require("react-dom/server");
const repo=path.resolve(__dirname,"../.."),file="apps/web/src/BookDetailPage.tsx";
const before=cp.execFileSync("git",["-C",repo,"show",process.argv[3]+":"+file],{encoding:"utf8"}),after=fs.readFileSync(path.join(repo,file),"utf8");
const load=(s,extras={})=>{const m={exports:{}};const code=ts.transpileModule(s,{compilerOptions:{module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.React,target:ts.ScriptTarget.ES2022}}).outputText;new Function("module","exports","require",...Object.keys(extras),code)(m,m.exports,require,...Object.values(extras));return m.exports};
const icons=load(fs.readFileSync(path.join(repo,"apps/web/src/ui/icons.tsx"),"utf8"),{React});
function extract(src){
 const begin=src.indexOf("function NavBtn("),end=src.indexOf("/* ───────── section header",begin),nav=src.slice(begin,end);
 const lines=src.split("\n").filter(l=>l.includes('ariaLabel={tx("В избранное")} onClick={() => toggleFav(flash)}'));
 assert.equal(lines.length,3);
 return lines.map(l=>l.slice(l.indexOf('<NavBtn ariaLabel={tx("В избранное")}'),l.indexOf("</NavBtn>",l.indexOf('<NavBtn ariaLabel={tx("В избранное")}'))+9)).map(jsx=>load('const {useState}=React;const tx=s=>s, INK="var(--rd-ink)", FILL="var(--rd-fill)", GOLDT="var(--rd-gold, #9c7c15)";const flash=()=>{},toggleFav=()=>{};'+nav+'\nexport function Test({fav,LIB}){return '+jsx+'}',{React,HeartIcon:icons.HeartIcon}).Test);
}
const old=extract(before),now=extract(after);for(let i=0;i<3;i++)for(const fav of [false,true]){const a=renderToStaticMarkup(React.createElement(old[i],{fav,LIB:false})),b=renderToStaticMarkup(React.createElement(now[i],{fav,LIB:false}));assert.equal(b,a);assert(!b.includes("aria-pressed"))}console.log("legacy exact NavBtn and actual three call-site markup: 6/6 byte-identical");

process.exit(0);
}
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
 await new Promise(r=>srv.listen(0,"127.0.0.1",r));const o="http://127.0.0.1:"+srv.address().port,b=await webkit.launch();let fail=0;
 for(const l of ["ru","en"])for(const width of [390,820,1440]){
  const p=await b.newPage({viewport:{width,height:width===390?844:width===820?1180:900},hasTouch:width<1069,colorScheme:l==="ru"?"dark":"light"}),errors=[],ext=[],r={l,width,checks:[]};p.on("pageerror",e=>errors.push(String(e)));p.on("request",q=>{if(!q.url().startsWith(o)&&!q.url().startsWith("data:"))ext.push(q.url())});p.setDefaultTimeout(12000);
  const base=o+(l==="ru"?"/ru":"")+"/prabhupada-books",tr=(a,b)=>l==="ru"?a:b;
  try{
   for(const kind of ["chapter","verse","prose"]){
    const cover=base+(kind==="prose"?"/beyond-birth-and-death":"/bhagavad-gita"),path=cover+(kind==="verse"?"/1/2":"/1"),cls=kind==="verse"?".rd-verse":".rd-chapter";
    await p.goto(path);if(kind==="verse")await p.locator(cls+" #purport").waitFor();else if(kind==="chapter")await p.locator(cls+" [data-vref]").first().waitFor();else await p.getByText("QA neutral prose paragraph 0.",{exact:false}).first().waitFor();
    const btn=()=>p.locator(".lib-verse-bar button[aria-label="+JSON.stringify(tr("В избранное","Add to favorites"))+"]").first();
    const chosen=()=>p.locator(".lib-verse-bar button").filter({has:p.locator("svg path[d^='M12 21c']")}).first();
    const read=async()=>await chosen().evaluate(e=>{const q=e.querySelector("svg path"),rect=e.getBoundingClientRect(),span=e.querySelector("span");let node=e,bg="rgba(0, 0, 0, 0)";while(node){bg=getComputedStyle(node).backgroundColor;if(bg!=="rgba(0, 0, 0, 0)"&&bg!=="transparent")break;node=node.parentElement}return {aria:e.getAttribute("aria-pressed"),label:e.getAttribute("aria-label"),fill:getComputedStyle(q).fill,stroke:getComputedStyle(q).stroke,color:getComputedStyle(span).color,bg,gold:getComputedStyle(document.documentElement).getPropertyValue("--rd-gold").trim(),theme:document.documentElement.getAttribute("data-theme"),width:rect.width,height:rect.height};});
    await chosen().waitFor();const before=await read();assert.equal(before.aria,"false");assert.equal(before.label,tr("В избранное","Add to favorites"));assert.equal(before.theme,"dark");assert.equal(before.fill,"none");
    await chosen().press("Enter");await p.waitForFunction(()=>document.querySelector(".lib-verse-bar button[aria-pressed=true] svg path[d^='M12 21c']"));const selected=await read();assert.equal(selected.aria,"true");assert.equal(selected.label,before.label);assert.equal(selected.fill,"rgb(217, 185, 53)");
    const ratio=(a,b)=>{const lum=s=>{const v=s.match(/\d+/g).slice(0,3).map(x=>Number(x)/255).map(x=>x<=0.04045?x/12.92:((x+0.055)/1.055)**2.4);return 0.2126*v[0]+0.7152*v[1]+0.0722*v[2]};const x=lum(a),y=lum(b);return(Math.max(x,y)+0.05)/(Math.min(x,y)+0.05)};
    const contrast=ratio(selected.color,selected.bg);assert(contrast>=3);assert.equal(selected.width,44);assert.equal(selected.height,44);
    await p.locator(".ln-open").first().click();await p.locator(".ln-places a[href="+JSON.stringify(new URL(base+"/favorites").pathname)+"]").first().click();await p.waitForURL(base+"/favorites");
    const rows=p.locator("[data-fav-row]");await rows.first().waitFor();assert.equal(await rows.count(),1);const id=kind==="verse"?"verse:bg/1.2":kind==="prose"?"chapter:bbd/bbd.1":"chapter:bg/bg.1";assert.equal(await rows.first().getAttribute("data-fav-row"),id);
    await rows.first().press("Enter");await p.waitForURL(path);await chosen().waitFor();await p.waitForFunction(()=>document.querySelector(".lib-verse-bar button[aria-pressed=true] svg path[d^='M12 21c']"));const returned=await read();assert.equal(returned.fill,selected.fill);assert.equal(returned.aria,"true");
    if(width<1069)await chosen().tap();else await chosen().click();
    await p.waitForFunction(()=>document.querySelector(".lib-verse-bar button[aria-pressed=false] svg path[d^='M12 21c']"));const after=await read();assert.equal(after.aria,"false");assert.equal(after.fill,"none");assert.equal(after.label,before.label);
    await p.goBack();await p.waitForURL(base+"/favorites");await p.waitForTimeout(250);assert.equal(await rows.count(),0);
    r.checks.push({kind,before,selected,after,returned,contrast,id,pointer:width<1069?"touch":"mouse",removed:true});
   }
   assert.equal(errors.length,0);assert.equal(ext.length,0);assert.equal(writes,0);r.ok=true;
  }catch(e){r.error=String(e);r.path=p.url();fail++}
 console.log(JSON.stringify({...r,errors,ext,writes}));await p.close()
 }await b.close();srv.close();process.exitCode=fail?1:0
})().catch(e=>{console.error(e);srv.close();process.exitCode=1});

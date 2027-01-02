// Neutral favorite tile regression against actual library; all records synthetic.
// Optional --dist <dir> uses exact pre-built loopback fixture. Optional --legacy <base SHA> checks the unchanged component markup.
const fs=require("fs"),path=require("path"),assert=require("assert/strict");
const repo=path.resolve(__dirname,process.env.P1_TEST_REPO||"../..");
if(process.argv[2]==="--legacy"){
 const cp=require("child_process"),ts=require("typescript"),React=require("react"),{renderToStaticMarkup}=require("react-dom/server"),file="apps/web/src/FavoritesScreen.tsx";
 const before=cp.execFileSync("git",["-C",process.env.P1_LEGACY_GIT||repo,"show",process.argv[3]+":"+file],{encoding:"utf8"}),after=fs.readFileSync(path.join(repo,file),"utf8");
 function tile(src){
  const icon=src.slice(src.indexOf("const STROKE ="),src.indexOf("/* ── мелкие иконки управления"));
  const t=src.slice(src.indexOf("function Tile("),src.indexOf("/* ── строка со свайпом"));
  const text='const LIB=false, LANG="ru", INK="var(--rd-ink)", GOLD="var(--color-gold)", GOLDT="var(--rd-gold)";const tx=s=>s,titleFor=it=>it.title,catOf=t=>t;const BOOKS={bg:{abbr:"БГ"}};const CAT_META={book:{accent:GOLD},chapter:{accent:"#0CA678"},verse:{accent:"#E8920C"},other:{accent:"#8E8E93"}};'+icon+"\n"+t+"\nexport {Tile};";
  const m={exports:{}};const code=ts.transpileModule(text,{compilerOptions:{module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.React,target:ts.ScriptTarget.ES2022}}).outputText;new Function("module","exports","require","React",code)(m,m.exports,require,React);return m.exports.Tile;
 }
 const a=tile(before),b=tile(after);for(const [type,id,sref] of [["book","bg",null],["book","other",null],["chapter","bg/bg.1",{abbr:"БГ"}],["verse","bg/1.1",{abbr:"БГ"}],["chapter","noi/noi.1",{abbr:""}],["other","qa",null]]){
  const props={it:{type,id,title:"Neutral"},sref};assert.equal(renderToStaticMarkup(React.createElement(a,props)),renderToStaticMarkup(React.createElement(b,props)));
 }
 console.log("legacy Tile exact SSR 6/6 byte-identical");process.exit(0);
}
const {webkit}=require("playwright"),{buildSync}=require("esbuild"),http=require("http"),os=require("os");
const distAt=process.argv.indexOf("--dist"),root=distAt>=0?path.resolve(process.argv[distAt+1]):fs.mkdtempSync(path.join(os.tmpdir(),"favorite-tile-"));
let html;if(distAt>=0)html=fs.readFileSync(path.join(root,"test.html"),"utf8");else{
 process.on("exit",()=>fs.rmSync(root,{recursive:true,force:true}));
 buildSync({absWorkingDir:repo,entryPoints:["apps/web/src/library/main.tsx"],bundle:true,format:"esm",minify:true,jsx:"automatic",define:{"import.meta.env.VITE_API_BASE":"undefined"},entryNames:"main",assetNames:"[name]-[hash]",external:["/iskcon.svg"],loader:{".woff2":"file",".ttf":"file",".svg":"file",".png":"file",".jpg":"file",".webp":"file"},outdir:root});
 html=fs.readFileSync(path.join(repo,"apps/web/library.html"),"utf8").replace("/src/library/main.tsx","/main.js").replace("</head>",'<link rel="stylesheet" href="/main.css"></head>');
}
const image=Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+a9YsAAAAASUVORK5CYII=","base64");
let writes=0;const srv=http.createServer((req,res)=>{const u=new URL(req.url,"http://localhost").pathname;const send=(ct,v,status=200)=>{res.writeHead(status,{"Content-Type":ct,"Cache-Control":"no-store","Content-Security-Policy":"default-src 'self' data: blob:;script-src 'self' 'unsafe-inline';style-src 'self' 'unsafe-inline';connect-src 'self';font-src 'self';img-src 'self' data:;media-src 'none'"});res.end(v)};
 if(!["GET","HEAD"].includes(req.method)){writes++;return send("application/json","{}",405)}
 const f=path.join(root,u);if(fs.existsSync(f)&&fs.statSync(f).isFile())return send(u.endsWith(".js")?"text/javascript":u.endsWith(".css")?"text/css":u.endsWith(".woff2")?"font/woff2":"application/octet-stream",fs.readFileSync(f));
 if(/\.(png|jpg|webp|svg)$/.test(u))return send("image/png",image);if(u.includes("prabhupada-books")&&!u.endsWith(".json"))return send("text/html",html);return send("application/json","{}");});
const fixtures=[["book:bg","/bhagavad-gita","bg"],["book:cc","/caitanya-caritamrta","cc"],["book:bbd","/beyond-birth-and-death",""],["chapter:bg/bg.1","/bhagavad-gita/1","bg"],["verse:bg/1.1","/bhagavad-gita/1/1","bg"],["chapter:cc/cc.adi.1","/caitanya-caritamrta/adi/1","cc"],["verse:cc/adi.1.1","/caitanya-caritamrta/adi/1/1","cc"],["chapter:noi/noi.1","/nectar-of-instruction/1",""],["verse:noi/1.2","/nectar-of-instruction/1/2",""]];
(async()=>{await new Promise(r=>srv.listen(0,"127.0.0.1",r));const o="http://127.0.0.1:"+srv.address().port,b=await webkit.launch();let failures=0;
for(const l of ["ru","en"])for(const width of (process.argv.includes("--one")?[390]:[390,820,1440])){
 const base=o+(l==="ru"?"/ru":"")+"/prabhupada-books",p=await b.newPage({viewport:{width,height:width===390?844:width===820?1180:900},hasTouch:width<1069,colorScheme:l==="ru"?"dark":"light"}),errors=[],ext=[],r={l,width};p.on("pageerror",e=>errors.push(String(e)));p.on("request",q=>{if(!q.url().startsWith(o)&&!q.url().startsWith("data:"))ext.push(q.url())});p.setDefaultTimeout(12000);
 await p.addInitScript(({l,fixtures})=>{if(sessionStorage.getItem("qa-initial"))return;sessionStorage.setItem("qa-initial","1");const root=(l==="ru"?"/ru":"")+"/prabhupada-books";for(const [i,[id,href]] of fixtures.entries())localStorage.setItem("mdb:fav:"+id,JSON.stringify({ts:Date.now()+i,t:"Neutral fixture "+i,s:"Neutral",h:root+href}));},{l,fixtures});
 try{
  await p.goto(base+"/favorites");const rows=p.locator("[data-fav-row]");await rows.first().waitFor();assert.equal(await rows.count(),fixtures.length);
  const results=await rows.evaluateAll(es=>es.map(e=>{const tile=e.firstElementChild,c=getComputedStyle(tile),r=tile.getBoundingClientRect(),child=tile.firstElementChild,icon=tile.querySelector("svg");return {id:e.dataset.favRow,text:tile.textContent.trim(),color:c.color,bg:c.backgroundColor,width:r.width,height:r.height,radius:c.borderRadius,childColor:getComputedStyle(child).color,kind:icon?"icon":"monogram",iconColor:icon?getComputedStyle(icon).color:null}}));
  for(const [id,,known] of fixtures){const x=results.find(y=>y.id===id);assert(x,id);assert.equal(x.color,"rgb(255, 255, 255)");assert.equal(x.childColor,x.color);assert.equal(x.bg,"rgba(255, 255, 255, 0.08)");assert.equal(x.width,46);assert.equal(x.height,46);assert.equal(x.radius,"12px");if(known){assert.equal(x.kind,"monogram",id);assert.equal(x.text,l==="ru"?({bg:"БГ",cc:"ЧЧ"})[known]:({bg:"BG",cc:"CC"})[known]);}else{assert.equal(x.kind,"icon");assert.equal(x.text,"");assert.equal(x.iconColor,x.color);}}
  const chips=p.locator(".lib-fav-filters [role=tab]");await chips.nth(1).press("Enter");assert.equal(await chips.nth(1).getAttribute("aria-selected"),"true");r.filterColor=await chips.nth(1).evaluate(e=>getComputedStyle(e).borderColor);
  assert.equal(errors.length+ext.length+writes,0);r.results=results;r.selection=true;r.ok=true;
 }catch(e){r.error=String(e);r.path=p.url();failures++}
 console.log(JSON.stringify({...r,errors,ext,writes}));await p.close();
}await b.close();srv.close();process.exitCode=failures?1:0})().catch(e=>{console.error(e);srv.close();process.exitCode=1});

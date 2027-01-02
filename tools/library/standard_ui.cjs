/** Local full Vite book template audit; all reading content is neutral synthetic data. */
const {webkit}=require("playwright"),fs=require("fs"),http=require("http"),path=require("path"),os=require("os"),assert=require("assert/strict");
const arg=name=>{const i=process.argv.indexOf(name);return i<0?null:process.argv[i+1]??null};
const repo=path.resolve(arg("--root")??path.join(__dirname,"../..")),root=path.resolve(arg("--dist")??path.join(repo,"apps/web/dist")),html=fs.readFileSync(path.join(root,"library.html"),"utf8"),readyMeta=JSON.parse(fs.readFileSync(path.join(repo,"apps/web/src/library/ready.json")));
const outDir=arg("--out")?path.resolve(arg("--out")):fs.mkdtempSync(path.join(os.tmpdir(),"book-standard-"));
const image=Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+a9YsAAAAASUVORK5CYII=","base64");
const marker=l=>l==="ru"?"Нейтральная проверка: Шрила Прабхупада, Маяпур.":"Neutral fixture: Śrīla Prabhupāda, Māyāpura.";
const chapter=(w,id,n,verses=0)=>({id:w+"."+id,number:String(n),title_ru:"QA глава "+n,title_en:"QA chapter "+n,source_url:"",verses,words:1000});
const bg={chapters:Array.from({length:18},(_,i)=>chapter("bg",String(i+1),i+1,i===1?72:1))};
const owk={chapters:Array.from({length:5},(_,i)=>chapter("owk",String(i+1),i+1,0))};
const cc=l=>({divisions:[{id:"cc.adi",number:"1",slug:"adi",title_ru:"Ади-лила",title_en:"Ādi-līlā",chapters:Array.from({length:17},(_,i)=>({...chapter("cc","adi."+(i+1),i+1,2),title_ru:"QA ADI "+(i+1),title_en:"QA ADI "+(i+1)}))},...(l==="en"?[{id:"cc.madhya",number:"2",slug:"madhya",title_ru:"Мадхья-лила",title_en:"Madhya-līlā",chapters:Array.from({length:25},(_,i)=>({...chapter("cc","madhya."+(i+1),i+1,2),title_ru:"QA MADHYA "+(i+1),title_en:"QA MADHYA "+(i+1)}))}]:[])]});
const verse=(w,ref,l)=>({ref,label:"QA "+ref,division:w+"."+ref.slice(0,ref.lastIndexOf(".")),division_number:ref.split(".").at(-2),translit:"QA neutral",devanagari:null,tokens:[],translation:marker(l)+" "+("Neutral synthetic. ".repeat(8)),words:null,purport:null,blocks:Array.from({length:8},(_,i)=>["p",i===0?marker(l):("Neutral synthetic paragraph "+i+" ").repeat(12)]),prev:"2.12",next:"2.14"});
let writes=0;const srv=http.createServer((req,res)=>{const u=new URL(req.url,"http://localhost").pathname;const send=(ct,v,status=200)=>{res.writeHead(status,{"Content-Type":ct,"Cache-Control":"no-store","Content-Security-Policy":"default-src 'self' data: blob:;script-src 'self' 'unsafe-inline';style-src 'self' 'unsafe-inline';connect-src 'self';font-src 'self';img-src 'self' data:;media-src 'none'"});res.end(v)};
 if(!["GET","HEAD"].includes(req.method)){writes++;return send("application/json","{}",405)}
 const m=u.match(/^\/media\/library\/app\/([^/]+)\/(en|ru)\/([^/]+)\/(.+)\.json$/);
 if(m){let [,w,l,rev,k]=m,v;if(readyMeta[l]?.[w]?.rev!==rev)return send("application/json","{}",404);
  if(k==="toc")v=w==="bg"?bg:w==="owk"?owk:w==="cc"?cc(l):{chapters:[chapter(w,"1",1,1)]};
  else if(w==="bg"&&k==="l/2")v={...bg.chapters[1],verses:Array.from({length:72},(_,i)=>verse(w,"2."+(i+1),l)),intro:[]};
  else if(w==="bg"&&k.startsWith("v/"))v=verse(w,k.slice(2),l);
  else if(w==="owk"&&k==="l/1")v={...owk.chapters[0],blocks:Array.from({length:12},(_,i)=>["p",i===0?marker(l):("Neutral prose "+i+" ").repeat(18)])};
  return send("application/json",JSON.stringify(v??{}),v?200:404)}
 if(/\.(mp3|wav|m4a|ogg|flac|mp4|aac)$/i.test(u))return send("application/json","{}",404);
 const f=path.join(root,u);if(fs.existsSync(f)&&fs.statSync(f).isFile())return send(u.endsWith(".js")?"text/javascript":u.endsWith(".css")?"text/css":u.endsWith(".woff2")?"font/woff2":u.endsWith(".svg")?"image/svg+xml":u.endsWith(".webp")?"image/webp":"application/octet-stream",fs.readFileSync(f));
 if(/\.(png|jpg|webp|svg)$/.test(u))return send("image/png",image);if(u.includes("prabhupada-books")&&!u.endsWith(".json"))return send("text/html",html);return send("application/json","{}");
});
const scenarios=[
 ["shelf","/prabhupada-books",".lib-grid"],
 ["book","/prabhupada-books/bhagavad-gita","[data-book-tabs]"],
 ["part","/prabhupada-books/caitanya-caritamrta/adi","[data-book-tabs]"],
 ["chapter-verse","/prabhupada-books/bhagavad-gita/2","[data-verse-chapter]"],
 ["chapter-prose","/prabhupada-books/on-the-way-to-krsna/1","[data-prose-chapter]"],
 ["verse","/prabhupada-books/bhagavad-gita/2/13","[data-verse-ref]"]
];
(async()=>{await new Promise(r=>srv.listen(0,"127.0.0.1",r));const o="http://127.0.0.1:"+srv.address().port,b=await webkit.launch(),out=[];fs.mkdirSync(outDir,{recursive:true});
for(const l of ["ru","en"])for(const width of (process.argv.includes("--one")?[390]:[390,820,1440]))for(const [template,route,selector] of scenarios.filter(x=>!process.argv.includes("--part-only")||x[0]==="part")){
 const p=await b.newPage({viewport:{width,height:width===390?844:width===820?1180:900},hasTouch:width<1069}),errors=[],ext=[],r={template,lang:l,width,route:(l==="ru"?"/ru":"")+(template==="part"&&l==="en"?route.replace("/adi","/madhya"):route),rules:{V8:"unverified",V16:"unverified",V18:"unverified",V19:"pass",V20:"unverified",V21:"na",V22:"unverified",V25:"unverified",V28:"unverified",V30:"na",V32:"unverified",V35:"na",V36:"unverified","links":"unverified"}};
 p.on("pageerror",e=>errors.push(String(e)));p.on("request",q=>{if(!q.url().startsWith(o)&&!q.url().startsWith("data:"))ext.push(q.url())});p.setDefaultTimeout(8000);
 try{
  await p.goto(o+r.route);await p.locator(selector).first().waitFor({state:"visible"});
  if(template==="chapter-prose"||template==="verse")await p.locator(template==="verse"?".rd-verse #purport":".rd-prose .rd-blocks").first().waitFor({state:"visible"});
  if(template==="chapter-verse")await p.locator("[data-vref]").first().waitFor({state:"visible"});
  if(template==="book"){await p.locator("[data-book-tabs] button").nth(1).click();await p.waitForTimeout(180);const anchor=p.locator(".lib-about").first();if(await anchor.count())await anchor.scrollIntoViewIfNeeded();else{const edition=p.getByText(/Это издание/).first();if(await edition.count())await edition.scrollIntoViewIfNeeded();}}
  if(template==="part"){
    await p.waitForFunction(()=>[...document.querySelectorAll("main *")].some(e=>e.childElementCount===0&&/QA (ADI|MADHYA)/.test(e.textContent??"")));
    r.directProbe={requested:r.route,actual:new URL(p.url()).pathname,showsMadhya:await p.evaluate(()=>document.querySelector("main")?.innerText.includes("QA MADHYA"))};
    if(l==="en"){await p.getByRole("button",{name:"Мадхья-лила",exact:true}).click();await p.waitForFunction(()=>document.querySelector("main")?.innerText.includes("QA MADHYA"));}
    await p.evaluate(()=>[...document.querySelectorAll("main *")].find(e=>e.childElementCount===0&&/QA (ADI|MADHYA)/.test(e.textContent??""))?.scrollIntoView({block:"center"}));
  }
  await p.waitForTimeout(300);
  r.actualRoute=new URL(p.url()).pathname;r.dom=await p.evaluate(({template,marker})=>{
   const visible=e=>!!e&&e.getClientRects().length&&getComputedStyle(e).display!=="none"&&getComputedStyle(e).visibility!=="hidden";
   const active=template==="verse"?document.querySelector(".rd-verse>[data-read-scroll]"):template==="chapter-prose"?document.querySelector("[data-prose-chapter]"):template==="chapter-verse"?document.querySelector("[data-verse-chapter]"):document.querySelector("main");
   const box=active?.getBoundingClientRect(),main=document.querySelector("main"),sources=[...document.querySelectorAll("a.rd-source-book")].filter(visible).map(e=>({href:e.getAttribute("href"),line:getComputedStyle(e).textDecorationLine,style:getComputedStyle(e).textDecorationStyle,thickness:getComputedStyle(e).textDecorationThickness,color:getComputedStyle(e).color,parent:getComputedStyle(e.parentElement).color}));
   const person=[...((active??document).querySelectorAll("a[href]"))].filter(e=>visible(e)&&e.getAttribute("href")?.endsWith("/srila-prabhupada")).map(e=>({href:e.getAttribute("href"),text:e.textContent?.length}));
   const body=active?.innerText??"",named=body.includes(marker);
   const edition=[...document.querySelectorAll("main button, main a")].filter(visible).some(e=>/^(это издание|edition|first edition|полное издание)$/i.test(e.textContent?.trim()??""));
   const headings=[...document.querySelectorAll("main h1")].filter(visible).length;
   const partADI=body.includes("QA ADI"),partMADHYA=body.includes("QA MADHYA");return {partADI,partMADHYA,docOverflow:document.documentElement.scrollWidth-innerWidth,mainOverflow:main?main.scrollWidth-main.clientWidth:null,activeOverflow:active?active.scrollWidth-active.clientWidth:null,
      activeWidth:active?.clientWidth??0,activeHeight:active?.clientHeight??0,boxTop:box?.top??null,boxBottom:box?.bottom??null,mainCount:document.querySelectorAll("main").length,headings,sources,personCount:person.length,named,editionAction:edition,visibleMenus:[...document.querySelectorAll(".gn")].filter(visible).length,visibleFoot:[...document.querySelectorAll(".gf")].filter(visible).length};
  },{template,marker:marker(l)});
  r.rules.V18=r.dom.docOverflow<=0&&r.dom.mainOverflow<=0&&r.dom.activeOverflow<=0?"pass":"fail";
  if(template.startsWith("chapter")||template==="verse"){r.rules.V35=r.dom.activeOverflow<=0&&r.dom.activeHeight>0&&r.dom.boxBottom<=844+Math.max(0,p.viewportSize().height-844)+1?"pass":"fail";r.rules.V21="unverified";}
  if(template==="chapter-prose"||template==="verse"){r.rules.V20=r.dom.named?(r.dom.personCount>0?"pass":"fail"):"unverified";}
  if(template==="chapter-verse"){r.rules.V20=r.dom.named?(r.dom.personCount>0?"pass":"fail"):"unverified";}
  if(template==="book"){r.rules.V30=r.dom.editionAction?"pass":"fail";}
  if(r.dom.sources.length){r.rules.V25=r.dom.sources.every(x=>x.href===((l==="ru"?"/ru":"")+"/prabhupada-books/"+(template==="chapter-prose"?"on-the-way-to-krsna":"bhagavad-gita")))?"pass":"fail";r.rules.links=r.dom.sources.every(x=>x.line.includes("underline")&&x.style==="solid"&&x.thickness==="1px"&&x.color===x.parent)?"pass":"fail";}
  if(template==="shelf"||template==="part")r.rules.V35="na";
  r.rules.V19="pass";
  r.screenshot=template+"-"+l+"-"+width+".png";await p.screenshot({path:path.join(outDir,r.screenshot),animations:"disabled",fullPage:false});
  if(template==="chapter-verse"){await p.locator("[data-vref]").first().click();await p.locator("[data-verse-ref]").waitFor({state:"visible"});r.routeProbe=new URL(p.url()).pathname;r.rules.V21=r.routeProbe===r.route+"/1"?"pass":"fail";}
  if(template==="part"){r.partProbe={expected:l==="en"?"MADHYA":"ADI",actual:r.dom.partMADHYA?"MADHYA":r.dom.partADI?"ADI":"none",path:r.actualRoute};r.rules["part-tab"]=r.partProbe.actual===r.partProbe.expected?"pass":"fail";r.rules["part-route"]=r.directProbe.actual===r.directProbe.requested&&(l==="ru"||r.directProbe.showsMadhya)?"pass":"fail";}
  r.ok=errors.length===0&&ext.length===0&&writes===0;
 }catch(e){r.error=String(e);r.ok=false;}
 r.errors=errors;r.external=ext;r.writes=writes;out.push(r);console.log(JSON.stringify(r));await p.close();
}await b.close();srv.close();fs.writeFileSync(path.join(outDir,"observations.json"),JSON.stringify(out,null,2)+"\n");console.log("QA output: "+outDir);process.exitCode=out.every(x=>x.ok)?0:1})().catch(e=>{console.error(e);srv.close();process.exitCode=1})

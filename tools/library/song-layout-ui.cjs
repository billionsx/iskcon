/** Neutral fixture only. Never imports the actual text or work-data files. */
const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),os=require("node:os"),http=require("node:http"),esbuild=require("esbuild"),{webkit}=require("playwright");
const repo=path.resolve(__dirname,"../.."),tmp=fs.mkdtempSync(path.join(os.tmpdir(),"song-layout-"));
const src=path.join(repo,"apps/web/src/library/acharya"),url=id=>"/acharya-books/works/"+id;
const ids=["qa-small","qa-medium","qa-long"];
const fixture={};
for(const [i,id] of ids.entries()){
 const n=[2,8,24][i],items=Array.from({length:n},(_,k)=>k+1);
 fixture[id]={bn:items.map(k=>"মূল নমুনা "+k),iast:items.map(k=>"Original neutral field "+k+" — é Ā"),cyr:items.map(k=>"Нейтральный образец "+k),ru:items.map(k=>("Нейтральное описание интерфейса для проверки ширины строки. ").repeat(i+2)+k),en:items.map(k=>("Neutral interface description to test line width and wrapping. ").repeat(i+2)+k),num:items.map(k=>k+2),refrain:[n-1],notes:["Neutral note"],source:{en:"Neutral source",ru:"Нейтральный источник"}};
}
const data={works:[...ids.map((id,i)=>({id,by:"bvt",kind:"song",title:{en:"Neutral fixture "+i,ru:"Проверочный образец "+i},open:true,text:true,href:url(id)})),{id:"qa-collection",by:"bvt",kind:"songs",title:{en:"Neutral collection",ru:"Нейтральная подборка"},open:true,text:false,href:url("qa-collection")}]};
const fixturePlugin={name:"neutral-only",setup(b){
 b.onResolve({filter:/^\.\/(?:texts|works)\.json$/},a=>a.importer.endsWith("works.ts")||a.importer.endsWith("works.build.ts")?{path:a.path,namespace:"neutral-fixture"}:null);
 b.onLoad({filter:/.*/,namespace:"neutral-fixture"},a=>({loader:"json",contents:JSON.stringify(a.path.includes("texts")?fixture:data)}));
}};
const compile=async(contents)=>{const result=await esbuild.build({absWorkingDir:repo,stdin:{contents,resolveDir:repo,loader:"ts",sourcefile:"song-neutral.ts"},bundle:true,format:"cjs",platform:"node",write:false,plugins:[fixturePlugin]});const m={exports:{}};new Function("require","module","exports",result.outputFiles[0].text)(require,m,m.exports);return m.exports};
(async()=>{
 const m=await compile('export * from "./apps/web/src/library/acharya/works"; export {build,check} from "./apps/web/src/library/acharya/works.build";');
 assert.deepEqual(m.check(),[]);m.build(src,tmp);
 const pages={};
 const full=(l,id,t,mode=m.isSongPage(id))=>{const route=(l==="ru"?"/ru":l==="en"?"":"/"+l)+url(id),p=m.worksAt(route).page;return m.fill(fs.readFileSync(path.join(tmp,"works-shell/"+l+".html"),"utf8"),p,"http://127.0.0.1",m.textHtml(t,l,mode))};
 for(const l of ["en","ru","hi","bn"])for(const id of ids){
  const html=full(l,id,fixture[id]);assert(!html.includes("@@"));
  if(l!=="ru")assert(!/[А-Яа-яЁё]/.test(html.match(/<main[\s\S]*?<\/main>/)[0]));
  assert.equal(html.includes("data-song-reading"),l==="en"||l==="ru");
  assert.equal(m.isSongPage(id),true);
  if(l==="hi"||l==="bn")assert.equal(m.textHtml(fixture[id],l,true),m.textHtml(fixture[id],l,false));
  pages[(l==="ru"?"/ru":l==="en"?"":"/"+l)+url(id)]=html;
 }
 assert.equal(m.isSongPage("qa-collection"),false);assert.equal(m.isSongPage("unknown"),false);
 const mismatch={bn:["Neutral original 1","Neutral original 2"],iast:["Neutral mismatched"],cyr:["Нейтральный первый","Нейтральный второй"],ru:["Первый нейтральный","Второй нейтральный"],refrain:[1]};
 const mismatchHtml=m.textHtml(mismatch,"ru",true);assert(mismatchHtml.includes("song-unmatched"));assert.equal((mismatchHtml.match(/Neutral mismatched/g)||[]).length,1);assert.equal((mismatchHtml.match(/class="song-refrain"/g)||[]).length,1);
 const headings={bn:["## Neutral title","Neutral field"],iast:["## Neutral transcription","Neutral field"],to:{en:{v:["## Neutral translated title","Neutral translation"]}},en:["## Neutral translated title","Neutral translation"]};
 const headingsHtml=m.textHtml(headings,"en",true);assert.equal((headingsHtml.match(/Neutral translation<\/p>/g)||[]).length,1);assert(headingsHtml.includes("song-heading"));assert(!headingsHtml.includes("## "));
 const distinct={...headings,en:["Different neutral heading","Different neutral edition"]};assert(m.textHtml(distinct,"en",true).includes("Different neutral edition"));
 const fallback={iast:["Neutral Latin original"],cyr:["Нейтральное произношение"]};assert.equal((m.textHtml(fallback,"ru",true).match(/Neutral Latin original/g)||[]).length,1);
 const own=m.textHtml({own:["Neutral English original"],ownRu:["Нейтральный русский перевод"]},"ru",true);assert.equal((own.match(/Neutral English original/g)||[]).length,1);assert.equal((own.match(/Нейтральный русский перевод/g)||[]).length,1);
 const enOnly=m.textHtml({en:["Neutral English translation only"]},"ru",true);assert.equal((enOnly.match(/Neutral English translation only/g)||[]).length,1);assert(enOnly.includes('data-song-layer="translation" lang="en"'));
 const noScripts=pages[url(ids[0])];assert(noScripts.includes("Neutral interface description"));assert(noScripts.includes("data-song-reading"));
 // Exercise the same checker and its approved song-mode call using generated neutral assets only.
 const argv=process.argv; try { process.argv=[argv[0],argv[1],tmp,path.join(tmp,"verified-pages")]; await compile('import "./tools/library/works-pages";'); } finally { process.argv=argv; }
 if(process.argv.includes("--metadata-only")) { console.log("Neutral metadata and works-pages: PASS"); return; }
 const srv=http.createServer((req,res)=>{const p=new URL(req.url,"http://local").pathname;res.setHeader("Content-Security-Policy","default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self'; media-src 'none'; connect-src 'self'");
 if(!["GET","HEAD"].includes(req.method)){res.writeHead(405);res.end();return;}
 if(pages[p]) {res.setHeader("Content-Type","text/html;charset=utf-8");res.end(pages[p]);return}
 const file=path.join(tmp,p);
 if(p.startsWith("/assets/")&&fs.existsSync(file)){res.setHeader("Content-Type",p.endsWith(".css")?"text/css":"text/javascript");res.end(fs.readFileSync(file));return}res.writeHead(404);res.end()});
 await new Promise(r=>srv.listen(0,"127.0.0.1",r));const origin="http://127.0.0.1:"+srv.address().port,browser=await webkit.launch();
 let count=0,zoom=0,ext=0,errors=0,posts=0;
 try{
 for(const l of ["ru","en"])for(const profile of [[390,844],[390,664],[820,1180],[1440,900]])for(const id of ids){
 const [width,height]=profile,c=await browser.newContext({viewport:{width,height},hasTouch:width<1069,colorScheme:"light",reducedMotion:"reduce"}),p=await c.newPage();
 p.on("pageerror",()=>errors++);p.on("request",r=>{if(!r.url().startsWith(origin+"/"))ext++;if(!["GET","HEAD"].includes(r.method()))posts++});
 const route=(l==="ru"?"/ru":"")+url(id);await p.goto(origin+route);const scope=p.locator(".song-reading"),toggle=scope.locator("summary");
 await toggle.waitFor();assert.equal(await scope.locator(".song-stanza").count(),fixture[id].bn.length);assert.equal(await scope.locator(".song-stanza-no").first().textContent(),"3");assert.equal(await scope.locator(".song-refrain").count(),1);
 const dims=()=>scope.evaluate(e=>({doc:document.documentElement.scrollWidth,view:document.documentElement.clientWidth,w:e.clientWidth,max:getComputedStyle(e).maxWidth,body:getComputedStyle(document.body).backgroundColor,stanza:[...e.querySelectorAll(".song-stanza")].every(r=>r.scrollWidth<=r.clientWidth+1)}));
 let d=await dims();assert(d.doc<=d.view+1&&d.stanza);assert.equal(d.body,"rgb(0, 0, 0)");assert(d.w<=parseFloat(d.max)+1);
 await toggle.focus();await toggle.press("Enter");assert(await scope.locator("details").evaluate(e=>e.open));
 const original=scope.locator('[data-song-choice="original"]'),pron=scope.locator('[data-song-choice="pronunciation"]'),translation=scope.locator('[data-song-choice="translation"]'),latin=scope.locator('[data-song-choice="latin"]');
 for(const h of await scope.locator(".song-choices label").evaluateAll(es=>es.map(e=>e.getBoundingClientRect().height)))assert(h>=44);
 if(l==="ru"){assert.equal(await latin.count(),1);assert.equal(await latin.isChecked(),false);await latin.check();assert(await scope.locator('[data-song-layer="latin"]').first().isVisible());await latin.uncheck();}else assert.equal(await latin.count(),0);
 await original.uncheck();await pron.uncheck();assert.equal(await translation.isDisabled(),true);assert(await scope.locator('[data-song-layer="translation"]').first().isVisible());assert.equal(await scope.locator('[data-song-layer="original"]').first().isVisible(),false);
 await p.reload();await toggle.waitFor();assert.equal(await scope.locator('[data-song-layer="original"]').first().isVisible(),false);assert(await scope.locator('[data-song-layer="translation"]').first().isVisible());await toggle.click();await original.check();assert(await scope.locator('[data-song-layer="original"]').first().isVisible());
 if(id===ids[2]){await p.addStyleTag({content:"main{zoom:2}"});d=await dims();assert(d.doc<=d.view+1&&d.stanza);zoom++;}
 if(id===ids[1]&&process.env.SONG_QA_SHOTS)await p.screenshot({path:path.join(process.env.SONG_QA_SHOTS,l+"-"+width+"-"+height+".png")});
 count++;await c.close();
 }
 assert.equal(count,24);assert.equal(zoom,8);assert.equal(ext+errors+posts,0);console.log(JSON.stringify({profiles:count,zoom,external:ext,errors,posts,metadataChecks:"PASS"}));
 }finally{await browser.close();await new Promise(r=>srv.close(r));}
})().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>fs.rmSync(tmp,{recursive:true,force:true}));

#!/usr/bin/env node
// Neutral metadata and history fixtures; no API, private notes or corpus.
const assert=require("node:assert/strict");
const pairs=[["prabhupada-lilamrita","spl"],["manah-shiksha","manah-siksa"],["harinama-chintamani","harinama-cintamani"],["chaitanya-shikshamrita","caitanya-siksamrta"],["shikshashtaka","siksastaka"]];
function run(books,catalog,paths,search) {
 const raw=books.LIBRARY, before=JSON.stringify(raw), visible=catalog.presentationCatalog(raw);
 assert.equal(raw.length-visible.length,pairs.length);
 assert.equal(JSON.stringify(raw),before);assert.equal(new Set(raw.map(b=>b.id)).size,raw.length);
 let passed=0;
 for(const [old,id] of pairs){
  const a=raw.find(x=>x.id===old),b=raw.find(x=>x.id===id),v=visible.find(x=>x.id===id);
  assert.ok(a&&!a.readable&&b?.readable&&v?.readable);assert.ok(!visible.some(x=>x.id===old));
  assert.equal(v.title,b.title);assert.equal(v.authorId,b.authorId??a.authorId);assert.ok(v.also.includes(old));passed++;
  for(const q of [a.title,a.iast,old].filter(Boolean)){
   const hits=search.searchBooks(q,visible);assert.ok(hits.some(h=>h.book.id===id));assert.ok(!hits.some(h=>h.book.id===old));passed++;
  }
  const only={id:old,name_ru:a.title,type:"scripture",name_iast:a.iast};
  const direct={...only,id,name_ru:b.title},other={id:"unrelated",name_ru:"Synthetic",type:"scripture",name_iast:null};
  const mapped=catalog.canonicalCatalogScriptures([only,other],visible);assert.equal(mapped[0].id,id);assert.equal(mapped[0].name_ru,b.title);assert.deepEqual(mapped[1],other);assert.equal(only.id,old);passed++;
  assert.deepEqual(catalog.canonicalCatalogScriptures([only,direct,other],visible),[direct,other]);passed++;
  assert.deepEqual(catalog.presentationCatalog([a]),[a]);assert.deepEqual(catalog.presentationCatalog([{...b,readable:false},a]),[{...b,readable:false},a]);passed++;
  assert.deepEqual(catalog.presentationCatalog([b,{...a,readable:true}]),[b,{...a,readable:true}]);passed++;
  const canonical=paths.bookPath(id);
  assert.equal(paths.bookPath(old),canonical);assert.equal(books.bookWork(old),id);assert.equal(paths.parseBookPath(canonical).work,id);passed++;
  assert.equal(books.catalogAliasPath("/entity/"+old),canonical);assert.equal(books.catalogAliasPath("/books/"+old),canonical);assert.equal(books.catalogAliasPath("/"+old),canonical==="/"+old?null:canonical);passed++;
  assert.equal(books.catalogAliasPath("/"+old+"/2/13"),null);
  if(canonical!=="/"+old)assert.equal(paths.parseBookPath("/"+old+"/2/13"),null);
  else assert.equal(paths.parseBookPath(canonical+"/2/13").work,id);
  assert.equal(paths.parseBookPath(canonical+"/2/13").work,id);passed++;
 }
 assert.equal(visible.filter(x=>!pairs.some(([,id])=>id===x.id)).length,raw.length-2*pairs.length);
 assert.equal(books.catalogAliasPath("/unrelated-entity"),null);
 assert.equal(books.catalogAliasPath("/entity/unrelated-entity"),null);
 assert.equal(books.catalogAliasPath("/book/bg/2"),null);
 assert.equal(paths.parseBookPath("/bhagavad-gita/2/13").work,"bg");passed++;
 return passed;
}
async function browserRun(a,read,ts,playwright){
 const opts={target:ts.ScriptTarget.ES2020,module:ts.ModuleKind.CommonJS,esModuleInterop:true,jsx:ts.JsxEmit.ReactJSX};
 const app=read("apps/web/src/App.tsx"),start=app.indexOf("  function applyPath(path: string) {"),end=app.indexOf("    readLang();",start);
 assert.ok(start>=0&&end>start);
 const appBody=ts.transpileModule(app.slice(start,end)+" window.__screen = parseBookPath(clean)?.work ?? clean; }",{compilerOptions:opts}).outputText;
 const navJS=ts.transpileModule(read("apps/web/src/nav.ts"),{compilerOptions:opts}).outputText;
 const src=read("apps/web/src/FavoritesScreen.tsx"),f=src.indexOf("function hrefFor("),e=src.indexOf("\n}\n",f)+2;
 const favFn=ts.transpileModule(src.slice(f,e),{compilerOptions:opts}).outputText;
 const hrefFor=new Function("BOOKS","bookPath",favFn+"return hrefFor;")(a.books.BOOKS,a.paths.bookPath);
 assert.ok(read("apps/web/src/NoteDetail.tsx").includes("if (note.srcHref) onNavigate(note.srcHref)"));
 const notes=read("apps/web/src/notes.ts"),nf=notes.indexOf("export function notesForRef("),ne=notes.indexOf("\n}\n",nf)+2;
 const noteFn=ts.transpileModule(notes.slice(nf,ne),{compilerOptions:opts}).outputText;
 const aliases=Object.fromEntries(pairs),slim=Object.fromEntries(Object.entries(a.books.BOOKS).map(([id,b])=>[id,{hierarchical:b.hierarchical,slug:b.slug,work:b.work}]));
 const funcs=[a.books.canonicalCatalogWork,a.books.bookSlug,a.books.bookWork,a.books.catalogAliasPath,a.paths.isHierBook,a.paths.parseBookPath].map(x=>x.toString()).join("\n");
 const js='const exports={};const CATALOG_BOOK_ALIASES='+JSON.stringify(aliases)+';const BOOKS='+JSON.stringify(slim)+';const SLUG_TO_WORK='+JSON.stringify(a.books.SLUG_TO_WORK)+';const WORK_TO_SLUG='+JSON.stringify(a.books.WORK_TO_SLUG)+';exports.BOOKS=BOOKS;exports.SLUG_TO_WORK=SLUG_TO_WORK;exports.WORK_TO_SLUG=WORK_TO_SLUG;'+funcs+';const books_1={BOOKS,bookSlug,bookWork,canonicalCatalogWork};const i18n_1={offBase:s=>s};const fromPop={current:false};const nav={exports:{}}; new Function("exports",'+JSON.stringify(navJS)+')(nav.exports); const {replaceUrl}=nav.exports;'+appBody+';window.__nav=nav.exports; nav.exports.navInit();nav.exports.setRouter(applyPath);nav.exports.rememberNavState({qaOrigin:true});window.addEventListener("popstate",e=>{nav.exports.navSetIdxFromState(e.state);nav.exports.applyRoute(location.pathname)});';
 const br=await playwright.webkit.launch({headless:true});let passed=0,boundary=0;
 try{
  for(const width of [390,820,1440])for(const [old,id] of pairs){
   const p=await br.newPage({viewport:{width,height:width===390?844:width===820?1180:900}});
   await p.route("**/*",r=>r.request().url().startsWith("http://fixture.test/")?r.fulfill({contentType:"text/html",body:"<!doctype html><title>Neutral fixture</title>"}):r.abort());
   await p.goto("http://fixture.test/favorites");await p.addScriptTag({content:js});
   const favorite={type:"book",id:old},legacy={type:"entity",id:old,href:"/"+old+"?saved=1#fixture"},note={id:"neutral-note",kind:"book",ref:"book:"+old,srcHref:"/entity/"+old+"?saved=2#fixture"};
   const lookup=new Function("exports","readAll",noteFn+"return notesForRef;")({},()=>[note]);
   assert.equal(lookup("book",note.ref).length,1);assert.equal(lookup("book","book:"+id).length,0);boundary++;
   const raw=JSON.stringify({favorite,legacy,note});
   const size=await p.evaluate(v=>{localStorage.setItem("qa-neutral",v);return history.length},raw);
   for(const [from,href,suffix] of [["/favorites",hrefFor(favorite),""],["/favorites",hrefFor(legacy),"?saved=1#fixture"],["/note/fixture",note.srcHref,"?saved=2#fixture"]]){
    await p.evaluate(({from,href})=>{window.__nav.replaceUrl(from,true);window.__nav.applyRoute(from);window.__nav.pushUrl(href)}, {from,href});
    const expected=a.paths.bookPath(id)+suffix;
    const now=await p.evaluate(()=>({url:location.pathname+location.search+location.hash,screen:window.__screen,idx:history.state.appIdx,length:history.length,stored:localStorage.getItem("qa-neutral")}));
    assert.deepEqual(now,{url:expected,screen:id,idx:1,length:size+1,stored:raw});
    await p.evaluate(()=>history.back());await p.waitForFunction(f=>location.pathname===f&&history.state.appIdx===0,from);
    assert.deepEqual(await p.evaluate(()=>({screen:window.__screen,remember:history.state.qaOrigin,idx:history.state.appIdx})),{screen:from,remember:true,idx:0});
    await p.evaluate(()=>history.forward());await p.waitForFunction(e=>location.pathname+location.search+location.hash===e&&history.state.appIdx===1,expected);
    assert.deepEqual(await p.evaluate(()=>({screen:window.__screen,length:history.length,stored:localStorage.getItem("qa-neutral")})),{screen:id,length:size+1,stored:raw});
    await p.evaluate(()=>history.back());await p.waitForFunction(f=>location.pathname===f&&history.state.appIdx===0,from);passed++;
   }
   await p.close();
  }
 }finally{await br.close()}
 return {passed,boundary};
}
module.exports={run,pairs,browserRun};
if(require.main===module){
 const fs=require("node:fs"),path=require("node:path"),Module=require("node:module"),req=Module.createRequire(path.join(process.cwd(),"package.json")),ts=req("typescript");
 const opts={target:ts.ScriptTarget.ES2020,module:ts.ModuleKind.CommonJS,esModuleInterop:true,jsx:ts.JsxEmit.ReactJSX};
 require.extensions[".ts"]=require.extensions[".tsx"]=(m,f)=>m._compile(ts.transpileModule(fs.readFileSync(f,"utf8"),{compilerOptions:opts}).outputText,f);
 const originalLoad=Module._load;
 Module._load=function(q,parent,isMain){if(q==="./api"&&parent?.filename.endsWith("/bookCatalog.ts"))return {api:()=>{throw Error("API should not be used")}};return originalLoad.call(this,q,parent,isMain)};
 try{const a={books:req("./apps/web/src/books.ts"),catalog:req("./apps/web/src/bookCatalog.ts"),paths:req("./apps/web/src/bookPath.ts"),search:req("./apps/web/src/bookSearch.ts")};
  console.log("Catalog aliases: "+run(a.books,a.catalog,a.paths,a.search)+" passed");
  if(process.argv.includes("--webkit"))browserRun(a,p=>fs.readFileSync(p,"utf8"),ts,req("playwright")).then(r=>console.log("WebKit aliases: "+JSON.stringify(r)),e=>{console.error(e);process.exitCode=1});
 }finally{Module._load=originalLoad}
}

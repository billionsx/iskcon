#!/usr/bin/env node
// Neutral audio-overview fixtures; only own link/structure, never audio or book text.
const assert=require("node:assert/strict");
const pairs=[["prema-pradipa","prema-pradipa",10],["harinama-cintamani","sri-harinama-cintamani",16]];
function setup(read,req) {
 const ts=req("typescript"),React=req("react"),{renderToStaticMarkup}=req("react-dom/server");
 const opts={target:ts.ScriptTarget.ES2020,module:ts.ModuleKind.CommonJS,esModuleInterop:true,jsx:ts.JsxEmit.React};
 let diagnostics=0;
 const transpile=(s,f)=>{const x=ts.transpileModule(s,{fileName:f,compilerOptions:opts,reportDiagnostics:true});diagnostics+=(x.diagnostics||[]).length;return x.outputText};
 const mod={exports:{}};new Function("exports",transpile(read("apps/web/src/library/inlineBookRead.ts"),"inlineBookRead.ts"))(mod.exports);
 const href=mod.exports.inlineBookReadHref,book=read("apps/web/src/BookDetailPage.tsx");
 const start=book.indexOf("function AudiobookOverview("),end=book.indexOf("function GenericOverview(",start);assert.ok(start>=0&&end>start);
 const section=book.slice(start,end);
 const jsx=transpile(section,"overview.tsx");
 const render=(work,lang)=>{const component=new Function("React","BOOK_ABOUT","inlineBookReadHref","LANG","GOLDT","INK","INK2","PAPER","LINE","tx","renderTerms","SectionTitle",jsx+"return AudiobookOverview;")(React,{},href,lang,"#9c7c15","var(--rd-ink, #1f2024)","#70727b","var(--rd-paper, #ffffff)","rgba(0,0,0,0.08)",s=>lang==="en"&&s==="Читать"?"Read":s,s=>s,({children})=>React.createElement("h2",null,children));
 return renderToStaticMarkup(React.createElement(component,{book:{work,description:"Neutral overview",chips:["Neutral metadata"],author:"Neutral author"}}))};
 // Only metadata fields are used from works registry, no compiled text.
 const metadata=JSON.parse(read("apps/web/src/library/acharya/works.json")).works;
 let count=0;
 for(const [work,id,children] of pairs){
  const root=metadata.find(x=>x.id===id),xs=metadata.filter(x=>x.in===id);
  assert.ok(root?.open&&root.href==="/acharya-books/works/"+id&&xs.length===children&&xs.every(x=>x.open&&x.text));count++;
  for(const l of ["ru","en"]){const expected=(l==="ru"?"/ru":"")+root.href;assert.equal(href(work,l),expected);const html=render(work,l);assert.ok(html.includes('href="'+expected+'"')&&html.includes(l==="ru"?">Читать<":">Read<"));assert.equal((html.match(/<a /g)||[]).length,1);count++}
  assert.equal(href(work,"hi"),null);count++;
 }
 const source=ts.createSourceFile("books.ts",read("apps/web/src/books.ts"),ts.ScriptTarget.Latest,true);
 let keys=[];
 function visit(n){if(ts.isPropertyAssignment(n)&&n.name.getText(source)==="work"&&ts.isStringLiteral(n.initializer))keys.push(n.initializer.text);ts.forEachChild(n,visit)}
 visit(source);
 for(const work of new Set(keys)){if(pairs.some(x=>x[0]===work))continue;for(const l of ["ru","en"]){assert.equal(href(work,l),null);assert.ok(!render(work,l).includes("<a "));count++}}
 assert.equal(href("synthetic-missing","ru"),null);count++;
 return {render,href,count,diagnostics};
}
async function browserRun(ctx,read,playwright){
 const css=read("apps/web/src/ui/globals.css")+"\n"+read("apps/web/src/styles.css");
 const browser=await playwright.webkit.launch({headless:true});let count=0;
 try{for(const w of [390,820,1440])for(const [work] of pairs)for(const lang of ["ru","en"]){
  const p=await browser.newPage({viewport:{width:w,height:w===390?844:w===820?1180:900}});
  const target=ctx.href(work,lang),root="http://fixture.test",initial="/"+work;
  await p.route("**/*",route=>{const url=new URL(route.request().url());if(url.origin!==root)return route.abort();if(url.pathname===initial)return route.fulfill({contentType:"text/html; charset=utf-8",body:'<!doctype html><html lang="'+lang+'"><head><style>'+css+'</style></head><body><main>'+ctx.render(work,lang)+'</main></body></html>'});if(url.pathname===target)return route.fulfill({contentType:"text/html; charset=utf-8",body:"<!doctype html><title>Neutral destination</title>"});return route.abort()});
  await p.goto(root+initial);const link=p.getByRole("link",{name:lang==="ru"?"Читать":"Read",exact:true});assert.equal(await link.count(),1);
  const box=await link.boundingBox();assert.ok(box&&box.height>=44&&box.width>=44&&box.x>=0&&box.x+box.width<=w+1);
  await link.focus();assert.equal(await link.evaluate(e=>document.activeElement===e),true);
  const len=await p.evaluate(()=>history.length);
  await link.press("Enter");await p.waitForURL(root+target);assert.equal(await p.evaluate(()=>history.length),len+1);
  await p.goBack();await p.waitForURL(root+initial);
  await link.click();await p.waitForURL(root+target);await p.goBack();await p.waitForURL(root+initial);count++;
  await p.close();
 }}finally{await browser.close()}return count;
}
module.exports={setup,browserRun};
if(require.main===module){
 const fs=require("node:fs"),path=require("node:path"),Module=require("node:module"),req=Module.createRequire(path.join(process.cwd(),"package.json"));
 const read=p=>fs.readFileSync(p,"utf8"),ctx=setup(read,req);console.log("Inline read: "+ctx.count+" structural checks, diagnostics "+ctx.diagnostics);
 if(process.argv.includes("--webkit"))browserRun(ctx,read,req("playwright")).then(n=>console.log("Neutral WebKit: "+n+" passed"),e=>{console.error(e);process.exitCode=1});
}

#!/usr/bin/env node
// Neutral structural fixtures. No real works JSON, texts, media, or network.
const assert=require("node:assert/strict");
function run(candidate, baseline){
 const count=(x,re)=>(x.match(re)||[]).length;
 const original=Array.from({length:10},(_,i)=>"Sample original "+i);
 const ru=original.map((_,i)=>"Проверка "+i), en=original.map((_,i)=>"Check "+i);
 const fixture={iast:original,ru,to:{en:{v:en}}};
 const controls=[
  {iast:original,ru:ru.slice(0,2)},
  {iast:original},
  {iast:original,en,own:["Neutral supplied historical version"],ownRu:["Нейтральная версия"]},
  {bn:original,iast:original,ru,to:{en:{v:en}}},
  {prose:["Neutral prose"],proseRu:["Проверка прозы"],notes:["Neutral note"],notesRu:["Проверка примечания"]},
  {iast:original,own:en,ownRu:ru},
  {iast:original,to:{hi:{v:original},bn:{v:original}}}
 ];
 let passed=0;
 for(const l of ["ru","en","hi","bn"]){
  const after=candidate(fixture,l);
  if(l==="ru"||l==="en"){
   assert.equal(count(after,/class="bn" lang="bn-Latn"/g),10);
   assert.equal(count(after,new RegExp('class="mean" lang="'+l+'"','g')),10);
   if(baseline){assert.equal(count(baseline(fixture,l),/class="mean"/g),0)}
  } else if(baseline) assert.equal(after,baseline(fixture,l));
  else assert.equal(count(after,/class="mean"/g),0);
  passed++;
  for(const control of controls){
   const actual=candidate(control,l);
   if(baseline)assert.equal(actual,baseline(control,l));
   else if(control.bn)assert.equal(count(actual,/class="bn" lang="bn"/g),10);
   else if(control.iast&&!control.to?.[l]?.v)assert.equal(count(actual,/class="mean"/g),0);
   passed++;
  }
 }
 const heading={iast:["## Neutral label","Neutral sample"],ru:["Проверка заголовка","Проверка записи"],num:[0,3]};
 const html=candidate(heading,"ru");
 assert.match(html,/<h2 class="side pair"><span lang="bn-Latn">Neutral label<\/span>/);
 assert.match(html,/<li value="3">/);
 assert.equal(count(html,/class="mean(?: side)?" lang="ru"/g),2);
 return {passed:passed+1,fixture};
}
async function browserRun(render,fixture,playwright,css){
 const b=await playwright.webkit.launch({headless:true});
 let count=0;
 try{
  for(const w of [390,820,1440])for(const l of ["ru","en"]){
   const p=await b.newPage({viewport:{width:w,height:w===390?844:w===820?1180:900}});
   let external=0;
   await p.route("**/*",r=>{external++;return r.abort()});
   await p.setContent('<!doctype html><html lang="'+l+'"><head><style>'+css+'</style></head><body class="dhs"><main><article class="work">'+render(fixture,l)+'</article></main></body></html>');
   const state=await p.evaluate(()=>({original:document.querySelectorAll('[lang="bn-Latn"]').length,translated:document.querySelectorAll("p.mean").length,overflow:Math.max(0,document.documentElement.scrollWidth-innerWidth),inside:[...document.querySelectorAll("li,p.mean")].filter(e=>e.scrollWidth>e.clientWidth+1).length}));
   assert.deepEqual(state,{original:10,translated:10,overflow:0,inside:0});
   assert.equal(external,0);count++;await p.close();
  }
 }finally{await b.close()}
 return count;
}
module.exports={run,browserRun};
if(require.main===module){
 const fs=require("node:fs"),path=require("node:path"),Module=require("node:module"),repo=Module.createRequire(path.join(process.cwd(),"package.json")),ts=repo("typescript");
 const opts={target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.CommonJS,esModuleInterop:true};
 const transpile=s=>ts.transpileModule(s,{compilerOptions:opts}).outputText;
 const fn=path.join(process.cwd(),"apps/web/src/dhama/translit.ts"),nat={exports:{}};
 new Function("require","module","exports",transpile(fs.readFileSync(fn,"utf8")))(require,nat,nat.exports);
 const f=path.join(process.cwd(),"apps/web/src/library/acharya/works.ts"),m={exports:{}};
 const load=q=>q==="./works.json"?{works:[]}:q==="../../dhama/langs"?{indic:l=>l==="hi"||l==="bn"}:q==="../../dhama/translit"?nat.exports:q==="./native"?{saidOf:(x,l)=>x[l],aboutOf:()=>"",titleOf:()=>"",latin:()=>""}:q==="../../dhama/persons/heads"?{HEADS:[]}:q==="../seo"||q==="../server"?{}:(()=>{throw Error("Unexpected import "+q)})();
 new Function("require","module","exports",transpile(fs.readFileSync(f,"utf8")))(load,m,m.exports);
 const result=run(m.exports.textHtml);console.log("IAST-only structural checks: "+result.passed+" passed");
 if(process.argv.includes("--webkit")){const css=fs.readFileSync("apps/web/src/dhama/standard.css","utf8")+"\n"+fs.readFileSync("apps/web/src/library/acharya/works.css","utf8");browserRun(m.exports.textHtml,result.fixture,repo("playwright"),css).then(n=>console.log("Neutral WebKit: "+n+" passed"),e=>{console.error(e);process.exitCode=1});}
}

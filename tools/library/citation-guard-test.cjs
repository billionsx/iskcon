#!/usr/bin/env node
// Neutral fixtures only, no live requests or corpus.
const assert = require("node:assert/strict");
async function run(api, server, path) {
 const {resolveCitation, libraryReader}=api, {libSides}=server, {versePath}=path;
 const edition=libSides.find(s=>s.books.some(b=>b.id==="cc")).ready.en.cc;
 const rev=edition.rev, root="/prabhupada-books/caitanya-caritamrta", prefix="library/app/cc/en/"+rev+"/";
 const entry=ref=>{const [l,c]=ref.split(".");return {ref,division:"cc."+l+"."+c,division_number:c,translation:"Neutral translation.",purport:"Neutral comment.",words:"Neutral words."}};
 const key={work:"cc",ref:"madhya.19.132",part:"purport"}, range={work:"cc",ref:"madhya.8.51-52",part:"translation",exactGroup:true}, closed={work:"cc",ref:"antya.1.103-104",part:"translation",exactGroup:true};
 const refs=["madhya.19.132","madhya.7.69","adi.10.160","madhya.8.90","madhya.8.23","adi.10.134","adi.10.134","adi.10.134","adi.10.134"];
 let passed=0;
 const pass=()=>passed++;
 const cases=refs.map(ref=>({...key,ref})).concat(range);
 for(const c of cases){
  const v=entry(c.ref),hits=[];
  const read=libraryReader(async p=>{hits.push(p);return p===prefix+"v/"+c.ref+".json"?v:null});
  const r=await resolveCitation(c,"en",read);
  assert.equal(r.href,versePath(c.work,{divisionId:v.division,number:v.division_number},v.ref,root)+(c.part==="purport"?"#purport":""));
  assert.equal(r.rev,rev);assert.equal(r.ref,c.ref);assert.equal(r.cut,false);assert.equal(hits.length,1);pass();
  assert.equal(await resolveCitation(c,"ru",read),null);assert.equal(hits.length,1);pass();
  await assert.rejects(resolveCitation(c,"en",libraryReader(async()=>null)),/нет стиха/);pass();
  await assert.rejects(resolveCitation(c,"en",async()=>({...v,purport:null,translation:null,blocks:[]})),/нет текста/);pass();
 }
 let attempts=0; assert.equal(await resolveCitation(closed,"en",async()=>{attempts++;return null}),null);assert.equal(attempts,0);pass();
 await assert.rejects(resolveCitation(key,"en",libraryReader(async()=>{throw Error("synthetic denial")})),/synthetic denial/);pass();
 for(const ref of refs){
  const v={...entry(ref),purport:null,blocks:[["h","Neutral heading"]]};
  await assert.rejects(resolveCitation({...key,ref},"en",async()=>v),/нет тела комментария/);pass();
 }
 for(const blocks of [[["g",""]],[["h","Neutral heading"],["p","<i> </i>"]]]){
  await assert.rejects(resolveCitation(key,"en",async()=>({...entry(key.ref),blocks})),/нет тела комментария/);pass();
 }
 const withBody={...entry(key.ref),blocks:[["h","Neutral heading"],["p","Neutral body"]]};
 assert.equal((await resolveCitation({...key,from:"Neutral body"},"en",async()=>withBody)).text,"Neutral body");pass();
 const intro={work:"cc",ref:"@madhya.8",part:"intro"}, prose={...intro,part:"prose"};
 const section=blocks=>{const r=async()=>null;r.section=async()=>({id:"cc.madhya.8",number:8,title:"Neutral header",intro:blocks,blocks});return r};
 for(const c of [intro,prose]){await assert.rejects(resolveCitation(c,"en",section([["h","Neutral heading"]])),/нет текста/);pass();assert.equal((await resolveCitation(c,"en",section([["p","Neutral body"]]))).text,"Neutral body");pass()}
 const first=entry("madhya.8.51"),reads=[];
 const reader=libraryReader(async p=>{reads.push(p);return p.endsWith("/v/madhya.8.51.json")?first:null});
 await assert.rejects(resolveCitation(range,"en",reader),/нет стиха/);assert.equal(reads.length,1);pass();
 const normal=await resolveCitation({...range,exactGroup:undefined},"en",reader);assert.equal(normal.href,root+"/madhya/8/51");assert.equal(normal.cut,true);pass();
 await assert.rejects(resolveCitation(range,"en",async()=>first),/нет точной группы/);pass();
 const invalid=[{...key,exactGroup:true},{...intro,exactGroup:true},{...range,ref:"madhya.8.52-51"}];
 for(const c of invalid){let io=0;await assert.rejects(resolveCitation(c,"en",async()=>{io++;return null}),/точная группа|границы диапазона/);assert.equal(io,0);pass()}
 try{
  for(const bad of [undefined,""," \t"]){edition.rev=bad;let io=0;
   await assert.rejects(resolveCitation(key,"en",async()=>{io++;return entry(key.ref)}),/нет версии книги/);assert.equal(io,0);pass();
   assert.equal(await resolveCitation(closed,"en",async()=>{io++;return null}),null);assert.equal(io,0);pass();
  }
 }finally{edition.rev=rev}
 const group=entry(range.ref);const member={...range,ref:"madhya.8.52",exactGroup:undefined};
 const combined=await resolveCitation(member,"en",libraryReader(async p=>p.endsWith("/l/madhya.8.json")?{verses:[{ref:group.ref}]}:p.endsWith("/v/"+group.ref+".json")?group:null));
 assert.equal(combined.href,root+"/madhya/8/51-52");pass();
 const synonyms=await resolveCitation({...key,part:"synonyms"},"en",async()=>entry(key.ref));assert.equal(synonyms.href,root+"/madhya/19/132#synonyms");pass();
 await assert.rejects(resolveCitation({...key,part:"?"},"en",async()=>entry(key.ref)),/нет текста/);pass();
 return passed;
}
module.exports={run};
if(require.main===module){
 const fs=require("node:fs"),path=require("node:path"),Module=require("node:module"),repo=Module.createRequire(path.join(process.cwd(),"package.json")),ts=repo("typescript");
 const opt={target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.CommonJS,esModuleInterop:true,jsx:ts.JsxEmit.ReactJSX};
 require.extensions[".ts"]=require.extensions[".tsx"]=(m,f)=>m._compile(ts.transpileModule(fs.readFileSync(f,"utf8"),{compilerOptions:opt}).outputText,f);
 run(repo("./apps/web/src/library/citation.ts"),repo("./apps/web/src/library/server.ts"),repo("./apps/web/src/bookPath.ts")).then(n=>console.log("citation guard: "+n+" passed"),e=>{console.error(e);process.exitCode=1});
}

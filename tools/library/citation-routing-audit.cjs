#!/usr/bin/env node
// Run from repository root: node tools/library/citation-routing-audit.cjs
// Deterministic neutral fixtures only. Proposed patch is evaluated in memory, never saved.
const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),crypto=require("node:crypto"),Module=require("node:module");
const repo=Module.createRequire(path.join(process.cwd(),"package.json")),ts=repo("typescript");
const opt={target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.CommonJS,esModuleInterop:true,jsx:ts.JsxEmit.ReactJSX};
const file=path.join(process.cwd(),"apps/web/src/library/citation.ts");
for(const [p,expected] of [["apps/web/src/library/citation.ts","49d10117be080f69673d50304285ff08092727489de59cb62075823082e6027b"],["apps/web/src/bookPath.ts","ddf067c55b257653fb4e1c57d316e836093c5f12f8c2469084d9af273c34eb5c"],["apps/web/src/library/ready.json","d9dbfe4f18e378300bdf043e9cc192c123e909542baefdbdc580aea45c6d2515"]])assert.equal(crypto.createHash("sha256").update(fs.readFileSync(p)).digest("hex"),expected,"Re-establish baseline: "+p);
require.extensions[".ts"]=require.extensions[".tsx"]=(m,f)=>m._compile(ts.transpileModule(fs.readFileSync(f,"utf8"),{compilerOptions:opt}).outputText,f);
const original=fs.readFileSync(file,"utf8");
function replaceOnce(source,a,b){assert.equal(source.split(a).length,2,"unexpected source shape");return source.replace(a,b)}
let proposed=original;
const changes=[
 ["export async function resolveCitation(","function matchesNumberedChapter(work: string, v: Verse): boolean {\n  const pattern = work === 'cc' ? /^(adi|madhya|antya)\\.\\d+\\.\\d+(?:-\\d+)?$/ : work === 'sb' ? /^\\d+\\.\\d+\\.\\d+(?:-\\d+)?$/ : work === 'bg' ? /^\\d+\\.\\d+(?:-\\d+)?$/ : null;\n  if (!pattern?.test(v.ref)) return true;\n  const chapter = v.ref.slice(0, v.ref.lastIndexOf('.'));\n  return v.division === work + '.' + chapter && String(v.division_number) === chapter.split('.').at(-1);\n}\n\nexport async function resolveCitation("],
 ['  const path = versePath(work, { divisionId: v.division, number: v.division_number },','  if (!matchesNumberedChapter(work, v)) throw error("несогласованный раздел стиха");\n  const path = versePath(work, { divisionId: v.division, number: v.division_number },'],
 ['  const text = source.slice(start, end + (to?.length ?? 0));','  if ((from !== undefined && source.indexOf(from, start + 1) !== -1) || (to !== undefined && source.indexOf(to, end + 1) !== -1)) throw error("неоднозначные границы отрывка");\n  const text = source.slice(start, end + (to?.length ?? 0));'],
 ["  mark?: string;\n}","  mark?: string;\n  /** Known canonical merged verse, not a semantic interval. */\n  exactGroup?: boolean;\n}"],
 ["export async function resolveCitation(","function hasBody(blocks: [string,string][] | undefined): boolean {\n  return !!blocks?.some(([kind,body]) => ['p','i','v','c','e'].includes(kind) && !!plain(body).trim());\n}\n\nexport async function resolveCitation("],
 [ '  const work = id === "nod" ? "brs" : id;', '  if (typeof edition.rev !== "string" || !edition.rev.trim()) throw error("нет версии книги");\n  if (key.exactGroup && (prose || !/^(?:[\\w-]+\\.)*\\d+-\\d+$/.test(ref))) throw error("ожидается точная группа стихов");\n  const work = id === "nod" ? "brs" : id;'],
 ['    if (!body?.trim() || !row.title?.trim()) throw error("нет текста или названия раздела");','    if (!hasBody(blocks) || !body?.trim() || !row.title?.trim()) throw error("нет текста или названия раздела");'],
 ["  if (!v && range) {","  if (!v && range && !key.exactGroup) {"],
 ['  if (!v) throw error("нет стиха в открытой книге");','  if (!v) throw error("нет стиха в открытой книге");\n  if (key.exactGroup && v.ref !== ref) throw error("нет точной группы стихов");'],
 ['  const part = key.part;\n  const source =','  const part = key.part;\n  if (part === "purport" && v.blocks?.length && !hasBody(v.blocks)) throw error("нет тела комментария");\n  const source =']
];for(const [a,b] of changes)proposed=replaceOnce(proposed,a,b);
function loadVariant(source){const m=new Module(file,module);m.filename=file;m.paths=Module._nodeModulePaths(path.dirname(file));m._compile(ts.transpileModule(source,{compilerOptions:opt}).outputText,file);return m.exports}
const before=loadVariant(original),after=loadVariant(proposed+"\nexport { matchesNumberedChapter as _auditChapter };\n");
const {versePath}=repo("./apps/web/src/bookPath.ts"),{libSides}=repo("./apps/web/src/library/server.ts");
const edition=libSides.find(s=>s.books.some(b=>b.id==="cc")).ready.en.cc,rev=edition.rev;
const root="/prabhupada-books/caitanya-caritamrta",prefix="library/app/cc/en/"+rev+"/";
const cases=[["bhaktisiddhanta/books","madhya.19.132"],["bhaktivinoda/cc-7-69","madhya.7.69"],["bhaktivinoda/cc-10-160","adi.10.160"],["praudha-maya/cc-2-8-90","madhya.8.90"],["ramananda-raya/m23p","madhya.8.23"],...["a134ggd","a134st","a134pm","a134nat"].map(k=>["ramananda-raya/"+k,"adi.10.134"])].map(([id,ref])=>({id,work:"cc",ref,part:"purport"}));
cases.push({id:"ramananda-raya/m8_51-52",work:"cc",ref:"madhya.8.51-52",part:"translation",exactGroup:true}); // Technical fixture, never actual editorial assignment.
function entry(ref){const [l,c]=ref.split(".");return {ref,division:"cc."+l+"."+c,division_number:c,translation:"Neutral translation placeholder.",purport:"Neutral comment placeholder."}}
const table=new Map(cases.map(c=>[c.ref,entry(c.ref)]));const direct=async p=>{const m=/\/v\/(.+)\.json$/.exec(p);return p.startsWith(prefix)&&m?table.get(m[1])??null:null};
const key=cases[0],group=cases.at(-1),closed={work:"cc",ref:"antya.1.103-104",part:"translation",exactGroup:true};
async function runVariant(api,name){
 let valid=0,closedCount=0,missing=0,empty=0,wrongRev=0;
 const hits=[];const reader=api.libraryReader(async p=>{hits.push(p);return direct(p)});
 for(const c of cases){
  const v=table.get(c.ref),r=await api.resolveCitation(c,"en",reader);
  assert.equal(r.href,versePath(c.work,{divisionId:v.division,number:v.division_number},v.ref,root)+(c.part==="purport"?"#purport":""));
  assert.equal(r.rev,rev);assert.equal(r.ref,c.ref);assert.equal(r.cut,false);valid++;
  const n=hits.length;assert.equal(await api.resolveCitation(c,"ru",reader),null);assert.equal(hits.length,n);closedCount++;
  await assert.rejects(api.resolveCitation(c,"en",api.libraryReader(async()=>null)),/нет стиха/);missing++;
  const blank={...v,purport:null,translation:null,blocks:[]};await assert.rejects(api.resolveCitation(c,"en",api.libraryReader(async p=>p.endsWith("/v/"+c.ref+".json")?blank:null)),/нет текста/);empty++;
  await assert.rejects(api.resolveCitation(c,"en",api.libraryReader(async p=>p.startsWith("library/app/cc/en/previous/")?v:null)),/нет стиха/);wrongRev++;
 }
 const count=hits.length;assert.equal(await api.resolveCitation(closed,"en",reader),null);assert.equal(hits.length,count);closedCount++;
 await assert.rejects(api.resolveCitation(key,"en",api.libraryReader(async()=>{throw Error("synthetic denial")})),/synthetic denial/);
 assert.equal(hits.length,10);
 return {name,valid,closedCount,missing,empty,wrongRev};
}
async function audit(){
 const baseline=await runVariant(before,"baseline"),candidate=await runVariant(after,"candidate");
 const heading={...entry(key.ref),purport:null,blocks:[["h","Neutral heading"]]};
 let baselineHeadingAccepted=0,candidateHeadingDenied=0;
 for(const c of cases.slice(0,-1)){
  const v={...heading,ref:c.ref,division:entry(c.ref).division,division_number:entry(c.ref).division_number};
  assert.equal((await before.resolveCitation(c,"en",async()=>v)).text,"Neutral heading");baselineHeadingAccepted++;
  await assert.rejects(after.resolveCitation(c,"en",async()=>v),/нет тела комментария/);candidateHeadingDenied++;
 }
 for(const blocks of [[["g",""]],[["h","Neutral heading"],["p","<i> </i>"]]]){
  await assert.rejects(after.resolveCitation(key,"en",async()=>({...heading,blocks})),/нет тела комментария/);
 }
 const withBody={...heading,blocks:[["h","Neutral heading"],["p","Neutral body"]]};
 assert.equal((await after.resolveCitation({...key,from:"Neutral body"},"en",async()=>withBody)).text,"Neutral body");
 const intro={work:"cc",ref:"@madhya.8",part:"intro"};
 const section=api=>{const r=async()=>null;r.section=async()=>({id:"cc.madhya.8",number:8,title:"Neutral header",intro:api});return r};
 await assert.rejects(after.resolveCitation(intro,"en",section([["h","Neutral header"]])),/нет текста/);
 assert.equal((await after.resolveCitation(intro,"en",section([["p","Neutral body"]]))).text,"Neutral body");
 const first=entry("madhya.8.51"),reads=[];
 const missingGroup=api=>api.libraryReader(async p=>{reads.push(p);return p.endsWith("/v/madhya.8.51.json")?first:null});
 const oldFallback=await before.resolveCitation(group,"en",missingGroup(before));assert.equal(oldFallback.href,root+"/madhya/8/51");assert.equal(oldFallback.cut,true);
 reads.length=0;await assert.rejects(after.resolveCitation(group,"en",missingGroup(after)),/нет стиха/);assert.equal(reads.length,1);
 const normal=await after.resolveCitation({...group,exactGroup:undefined},"en",missingGroup(after));assert.equal(normal.href,root+"/madhya/8/51");assert.equal(normal.cut,true);
 await assert.rejects(after.resolveCitation(group,"en",async()=>first),/нет точной группы/);
 const badReads=[];for(const c of [{...key,exactGroup:true},{...intro,exactGroup:true},{...group,ref:"madhya.8.52-51"}])await assert.rejects(after.resolveCitation(c,"en",async(...x)=>{badReads.push(x);return null}),/точная группа|границы диапазона/);assert.equal(badReads.length,0);
 let invalidRevBefore=0,invalidRevAfter=0,invalidRevIO=0;const originalRev=edition.rev;
 try{
  for(const bad of [undefined,""," \t"]){edition.rev=bad;const b=[];const a=[];
   const accepted=await before.resolveCitation(key,"en",async(...x)=>{b.push(x);return entry(key.ref)});
   assert.equal(accepted.rev,bad);assert.equal(b.length,1);invalidRevBefore++;
   await assert.rejects(after.resolveCitation(key,"en",async(...x)=>{a.push(x);return entry(key.ref)}),/нет версии книги/);
   invalidRevIO+=a.length;invalidRevAfter++;
   assert.equal(await after.resolveCitation(closed,"en",async(...x)=>{a.push(x);return null}),null);assert.equal(a.length,0);
  }
 }finally{edition.rev=originalRev}
 // Exact missing manifest revision with actual reader would build /undefined/ in old code.
 const undefinedPaths=[];delete edition.rev;
 try{await assert.rejects(before.resolveCitation(key,"en",before.libraryReader(async p=>{undefinedPaths.push(p);return null})),/нет стиха/)}finally{edition.rev=originalRev}
 assert.ok(undefinedPaths.length>0&&undefinedPaths.every(p=>p.includes("/undefined/")));
 assert.equal(invalidRevIO,0);
 // The known part collisions must never share a rendered citation solely by work/ref.
 let partSeparated=0;
 for(const ref of ["adi.10.134","madhya.8.23"]){
  const v=entry(ref),k={work:"cc",ref:""+ref};
  for(const api of [before,after]){
   const a=await api.resolveCitation({...k,part:"translation"},"en",async()=>v);
   const b=await api.resolveCitation({...k,part:"purport"},"en",async()=>v);
   assert.equal(a.ref,b.ref);assert.equal(a.text,v.translation);assert.equal(b.text,v.purport);
   assert.equal(b.href,a.href+"#purport");assert.notEqual(a.text,b.text);
   await assert.rejects(api.resolveCitation({...k,part:"?"},"en",async()=>v),/нет текста/);
   partSeparated++;
  }
 }
 const repeated={...entry(key.ref),purport:"BEGIN alpha END. BEGIN beta END."};
 const bounds={...key,from:"BEGIN",to:"END"};
 let baselineAmbiguous=0,candidateAmbiguousDenied=0,uniqueBoundaryOK=0,missingBoundaryDenied=0,markMismatchDenied=0;
 // Zero boundary matches: rejection in both paths.
 for(const api of [before,after]){
  await assert.rejects(api.resolveCitation({...bounds,from:"absent"},"en",async()=>repeated),/границы отрывка/);missingBoundaryDenied++;
  await assert.rejects(api.resolveCitation({...bounds,to:"absent"},"en",async()=>repeated),/границы отрывка/);missingBoundaryDenied++;
 }
 // Two matching pairs: old picks first; mark from the later pair fails instead of disambiguating.
 assert.equal((await before.resolveCitation(bounds,"en",async()=>repeated)).text,"BEGIN alpha END");baselineAmbiguous++;
 assert.equal((await before.resolveCitation({...bounds,mark:"alpha"},"en",async()=>repeated)).text,"BEGIN alpha END");baselineAmbiguous++;
 await assert.rejects(before.resolveCitation({...bounds,mark:"beta"},"en",async()=>repeated),/выделение не найдено/);
 for(const mark of [undefined,"alpha","beta","absent"]){
  await assert.rejects(after.resolveCitation({...bounds,mark},"en",async()=>repeated),/неоднозначные границы/);candidateAmbiguousDenied++;
 }
 // Repeated end alone, or repeated start alone, is not a unique selection.
 for(const [body,k] of [["START x END y END",{from:"START",to:"END"}],["START x START y FINISH",{from:"START",to:"FINISH"}]]){
  await assert.rejects(after.resolveCitation({...key,...k},"en",async()=>({...entry(key.ref),purport:body})),/неоднозначные границы/);candidateAmbiguousDenied++;
 }
 // Explicitly longer, unique source boundaries (not a guess based on mark).
 for(const [from,to,mark,expected] of [["BEGIN alpha","alpha END","alpha","BEGIN alpha END"],["BEGIN beta","END","beta","BEGIN beta END"]]){
  for(const api of [before,after]){
   assert.equal((await api.resolveCitation({...key,from,to,mark},"en",async()=>repeated)).text,expected);uniqueBoundaryOK++;
   await assert.rejects(api.resolveCitation({...key,from,to,mark:"not present"},"en",async()=>repeated),/выделение не найдено/);markMismatchDenied++;
  }
 }
 // Correct ref alone cannot authenticate a conflicting division/number.
 const crossed=[
  ["cc","madhya.8.23","cc.madhya.7",7,"madhya/7/23"],
  ["cc","adi.10.134","cc.madhya.10",10,"madhya/10/134"],
  ["cc","madhya.8.51-52","cc.madhya.9",9,"madhya/9/51-52"],
  ["bg","2.40","bg.2",3,"3/40"],
  ["bg","2.40","bg.3",3,"3/40"]
 ];
 let crossedBefore=0,crossedAfterDenied=0,correctChapterControls=0;
 for(const [work,ref,division,division_number,wrong] of crossed){
  const v={ref,division,division_number,purport:"Neutral body"},k={work,ref,part:"purport"};
  const r=await before.resolveCitation(k,"en",async()=>v);
  assert.ok(r.href.endsWith("/"+wrong+"#purport"));crossedBefore++;
  await assert.rejects(after.resolveCitation(k,"en",async()=>v),/несогласованный раздел/);crossedAfterDenied++;
  const n=ref.split(".").slice(0,-1),correct={...v,division:work+"."+n.join("."),division_number:n.at(-1)};
  assert.equal((await after.resolveCitation(k,"en",async()=>correct)).href,(work==="cc"?root:"/prabhupada-books/bhagavad-gita")+"/"+n.join("/")+"/"+ref.split(".").at(-1)+"#purport");
  correctChapterControls++;
 }
 // SB is closed in the real ready manifest: pure shape guard checks, never pretend to open it.
 assert.equal(await after.resolveCitation({work:"sb",ref:"1.2.17",part:"purport"},"ru",async()=>assert.fail("closed SB read")),null);
 assert.equal(after._auditChapter("sb",{ref:"1.2.17",division:"sb.1.2",division_number:"2"}),true);
 assert.equal(after._auditChapter("sb",{ref:"1.2.17",division:"sb.1.3",division_number:3}),false);
 assert.equal(after._auditChapter("sb",{ref:"1.2.17",division:"sb.1.2",division_number:3}),false);
 assert.equal(after._auditChapter("cc",{ref:"madhya.8.23",division:"cc.madhya.8",division_number:9}),false);
 // Do not impose numeric chapter equality on unrelated single-ref/prose schemas.
 assert.equal(after._auditChapter("noi",{ref:"4",division:"noi.1",division_number:1}),true);
 assert.equal(after._auditChapter("iso",{ref:"invocation",division:"iso.invocation",division_number:"invocation"}),true);
 console.log(JSON.stringify({crossedBefore,crossedAfterDenied,correctChapterControls,sbShapeControls:3,ccNumberControl:1,unrelatedShapeControls:2,partSeparated,baselineAmbiguous,candidateAmbiguousDenied,uniqueBoundaryOK,missingBoundaryDenied,markMismatchDenied,baseline,candidate,baselineHeadingAccepted,candidateHeadingDenied,extraCandidateBodyCases:4,baselineFallback:oldFallback.href,candidateStrictDenied:2,ordinaryRangePreserved:normal.href,invalidExactFlagNoIO:3,invalidRevBefore,invalidRevAfter,invalidRevIO,baselineUndefinedPathReads:undefinedPaths.length}));
}
if(process.argv.includes("--legacy")){
  const legacy=path.join(process.cwd(),"tools/library/citation-test.cjs");
  assert.equal(crypto.createHash("sha256").update(fs.readFileSync(legacy)).digest("hex"),"b5e945efa8eb66197d4a0441738269c7d2b4efa1721b45528a0e4debb5cfa9ea");
  const cached=new Module(file,module);cached.exports=after;cached.loaded=true;require.cache[file]=cached;repo("./tools/library/citation-test.cjs");
}else audit().catch(e=>{console.error(e);process.exit(1)});

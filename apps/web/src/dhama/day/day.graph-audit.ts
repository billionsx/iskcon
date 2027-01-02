import {readFileSync,existsSync} from "node:fs";import {join,resolve} from "node:path";import {pathToFileURL} from "node:url";import {createHash} from "node:crypto";import {gzipSync} from "node:zlib";
const [root,dist,adapter]=process.argv.slice(2).map(x=>resolve(x));
const {Index,onDay,card}=await import(pathToFileURL(join(root,"apps/web/src/dhama/graph/find.ts")).href), {loadPublicSource}=await import(pathToFileURL(join(adapter,"apps/web/src/dhama/events/compile.ts")).href);
let maxRaw=0,maxGzip=0;
const idx=new Index(async(f)=>{const p=join(dist,"find",f);if(!existsSync(p))return null;const b=readFileSync(p);return b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength);});
const src=loadPublicSource(join(adapter,"apps/web/src/dhama")), core=await idx.base(), graph=new Map<string,any>(), perDay=[];
for(let month=1;month<=12;month++)for(let day=1;day<=31;day++){
 const md=[month,day].map(n=>String(n).padStart(2,"0")).join("-"), d=new Date("2000-"+md+"T00:00:00Z");if(Number.isNaN(+d)||d.toISOString().slice(5,10)!==md)continue;
 const en=await onDay(idx,md,"en"),ru=await onDay(idx,md,"ru"); for(const value of [en,ru]){const raw=JSON.stringify(value);maxRaw=Math.max(maxRaw,Buffer.byteLength(raw));maxGzip=Math.max(maxGzip,gzipSync(raw).length);}if(en.hits.length!==ru.hits.length||en.hits.some((x,i)=>x.k!==ru.hits[i].k))throw Error("locale result mismatch "+md);
 let potential=0;const want=month*100+day;for(let i=0;i<core.n;i++)if(core.kind[i]===core.kinds.indexOf("event")&&core.rank[i]>=15&&core.date[i]%10000===want)potential++;
 perDay.push({md,hits:en.hits.length,potential});for(const h of en.hits){if(graph.has(h.k))throw Error("duplicate graph key");graph.set(h.k,h);}
}
const key=(date,en)=>"event:sp-"+date+"-"+createHash("sha256").update(date+en).digest("hex").slice(0,10);
const expected=new Map<string,any>(), partial=new Map<string,any>(), conflict=new Map<string,any>();
for(const e of src.events){if(!["life","recording"].includes(e.kind))continue;const k=key(e.iso,e.en);if(e.dayEligible)expected.set(k,e);else if(e.conflict)conflict.set(k,e);else partial.set(k,e);}
const first=src.events.find(e=>e.iso==="1966-09-09"&&e.kind==="initiation"&&e.context?.length===1);const mergedKey=key(first.iso,first.context[0].en);
const lifeHits=[...graph.values()].filter(h=>h.k.startsWith("event:sp-")),riteHits=[...graph.values()].filter(h=>h.k.startsWith("event:initiation-"));
const expectedMissing=[...expected].filter(([k])=>!graph.has(k));const missingByKind=Object.fromEntries(["life","recording"].map(k=>[k,expectedMissing.filter(([,e])=>e.kind===k).length]));
const includedPartial=lifeHits.filter(h=>partial.has(h.k)), includedConflict=lifeHits.filter(h=>conflict.has(h.k)), unknownLife=lifeHits.filter(h=>!expected.has(h.k)&&!partial.has(h.k)&&!conflict.has(h.k)&&h.k!==mergedKey);
const exactGroups=src.events.filter(e=>e.dayEligible&&e.kind==="initiation"), groupByStep=Object.fromEntries([1,2,3].map(n=>[n,{groups:exactGroups.filter(e=>e.step===n).length,members:exactGroups.filter(e=>e.step===n).reduce((a,e)=>a+e.count,0),unknown:exactGroups.filter(e=>e.step===n&&!e.place).length}]));
const dayFirst=[...graph.values()].filter(h=>h.d==="1966-09-09"&&(h.k.startsWith("event:sp-")||h.k.startsWith("event:initiation-"))&&(/initiat/i.test(h.t)||h.k.startsWith("event:initiation-")));
const sept23=riteHits.filter(h=>h.d==="1966-09-23");const firstCard=dayFirst.find(h=>h.k.startsWith("event:initiation-"));const c=firstCard?await card(idx,firstCard.k,"ru"):null;
const stageSet=new Set<string>(), actualSet=new Set<string>(), unknownIds:string[]=[];
for(const e of exactGroups.filter(e=>e.step===1))for(const m of e.members){const id=await idx.id("person:"+m.id);if(id<0)unknownIds.push(m.id);else stageSet.add(e.iso+"|"+id);}
const who=core.rels.indexOf("who"), prabhupada=await idx.id("person:prabhupada");
for(const h of riteHits){const id=await idx.id(h.k);for(let i=core.out[id];i<core.out[id+1];i++)if(core.rel[i]===who&&core.to[i]!==prabhupada)actualSet.add(h.d+"|"+core.to[i]);}
const stageDiff={expected:stageSet.size,actual:actualSet.size,missing:[...stageSet].filter(k=>!actualSet.has(k)).length,extra:[...actualSet].filter(k=>!stageSet.has(k)).map(k=>k.split("|")[0]),unknownIds:unknownIds.length};
const payload={maxRaw,maxGzip,stageDiff,days:perDay.length,graphHits:graph.size,graphLife:lifeHits.length,graphRites:riteHits.length,otherGraph:graph.size-lifeHits.length-riteHits.length,graphCaps:perDay.filter(x=>x.potential>200),expectedLifeRecording:expected.size,matchedLifeRecording:[...expected.keys()].filter(k=>graph.has(k)).length,missingByKind,includedPartial:includedPartial.length,approximate:includedPartial.filter(h=>partial.get(h.k).approximate).length,ranges:includedPartial.filter(h=>partial.get(h.k).to).length,includedConflict:includedConflict.map(h=>({k:h.k,d:h.d})),unknownLife:unknownLife.length,mergedNarrativeReturned:graph.has(mergedKey),groupByStep,summaryExact:src.events.filter(e=>e.dayEligible&&["letter-summary","initiation-summary"].includes(e.kind)).length,dayFirst:dayFirst.map(h=>({k:h.k,t:h.t,s:h.s,d:h.d})),sept23,firstCard:c&&{key:c.k,groups:c.groups.map(g=>({rel:g.rel,n:g.n,hits:g.hits.length}))},sampleMissing:expectedMissing.slice(0,5).map(([k,e])=>({k,iso:e.iso,kind:e.kind})),samplePartial:includedPartial.slice(0,5).map(h=>({k:h.k,d:h.d,range:partial.get(h.k).to,approximate:partial.get(h.k).approximate}))};
console.log(JSON.stringify(payload,null,2));

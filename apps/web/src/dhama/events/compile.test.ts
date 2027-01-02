import {test} from "bun:test";
import assert from "node:assert/strict";
import {join} from "node:path";
import {gzipSync} from "node:zlib";
import {compile, loadPublicSource, eventFiles, type Event, type Rite} from "./compile";
import {readFileSync, readdirSync} from "node:fs";

const root=join(import.meta.dir,"..");
const data=loadPublicSource(root);
test("all public dates retain provenance and do not broaden precision",()=>{
  const s=data.stats;
  assert.equal(s.stages,s.exactStages+s.partialStages+s.letterOnlyExcluded+s.undatedExcluded+s.boundExcluded);
  assert.equal(s.exactStages+s.partialStages,data.events.reduce((n,e)=>n+(e.members?.length||0),0));
  assert.equal(new Set(data.events.map(e=>e.id)).size,data.events.length);
  assert.equal(s.dayEventCount+s.chronicleEventCount,data.events.length);
  const memberIds=new Set<string>();
  for(const e of data.events){
    assert.ok(e.ru&&e.en&&e.source.length&&e.page&&e.who.length);
    assert.equal(e.tithi,null);
    if(e.dayEligible){assert.equal(e.precision,"day");assert.equal(e.calendar,"gregorian");assert.ok(!e.approximate&&!e.to&&!e.conflict);}
    if(e.members){
      assert.equal(e.members.length,e.count);
      for(const m of e.members){
        const key=m.id+":"+e.step;
        assert.ok(!memberIds.has(key));memberIds.add(key);
        assert.ok(m.page.endsWith("#"+m.id));
      }
    }
    if(e.place)assert.match(e.place,/^place-[a-z0-9-]+$/);
  }
});
test("independent day payloads, no duplicated events or dangling year-index entries",()=>{
  const files=new Map(eventFiles(root));
  const occurrences=new Map<string,number>(), days=new Map<string,Event[]>();
  let max=0,maxGzip=0;
  for(const [name,json] of files){
    if(name.startsWith("events-years/"))continue;
    const value=JSON.parse(json);
    for(const e of value.events)occurrences.set(e.id,(occurrences.get(e.id)||0)+1);
    if(name.startsWith("events-days/")){
      assert.equal(name,"events-days/"+value.date+".json");
      for(const e of value.events)assert.ok(e.dayEligible&&e.iso===value.date);
      days.set(value.date,value.events);
      max=Math.max(max,Buffer.byteLength(json));maxGzip=Math.max(maxGzip,gzipSync(json).length);
    }else for(const e of value.events)assert.equal(e.dayEligible,false);
  }
  for(const [name,json] of files)if(name.startsWith("events-years/")){
    const value=JSON.parse(json);
    for(const [date, ids] of Object.entries(value.days))assert.deepEqual(ids,days.get(date)?.map(e=>e.id));
    for(const p of value.partial)assert.equal(JSON.parse(files.get(p.file)!).events.length,p.count);
  }
  assert.equal(occurrences.size,data.events.length);
  for(const e of data.events)assert.equal(occurrences.get(e.id),1);
  assert.ok(max<=30000,"day payload currently exceeds 30,000 bytes; assess bounded splitting before deployment");
  console.log({stats:data.stats,files:files.size,maxDayBytes:max,maxDayGzipBytes:maxGzip});
});
test("reviewed first ceremony merged, disputed rites never forced to exact day",()=>{
  const day=data.days["1966-09-09"];
  const first=day.find(e=>e.kind==="initiation"&&e.step===1&&e.place==="place-new-york")!;
  assert.equal(first.count,11);assert.equal(first.sourceEntries,1);assert.equal(first.context?.length,1);
  assert.ok(first.source.some(s=>s.urls?.some(u=>u.includes("backtogodhead.in"))));
  assert.equal(day.filter(e=>e.kind==="initiation-summary").length,0);
  const held=data.events.filter(e=>e.conflict);
  assert.equal(held.reduce((n,e)=>n+(e.count||0),0),7);
  assert.ok(held.every(e=>!e.dayEligible));
  assert.ok(data.days["1966-09-22"].some(e=>e.kind==="recording"));
  assert.ok(data.days["1975-12-06"].some(e=>e.kind==="recording"));
});
test("synthetic invalid/partial/approximate dates and record order",()=>{
  const people={places:[],people:[]};
  const fx:[number,string,string]=[0,"Пример","Example"];
  const rows=[{d:"2024-02-29",e:[fx]},{d:"2024-03-01",a:1 as const,e:[fx]},{d:"2024-04-01",to:"2024-04-03",e:[fx]},{d:"2024-05",e:[fx]}];
  const result=compile({"2024":rows},people,{});
  assert.deepEqual(Object.keys(result.days),["2024-02-29"]);
  assert.equal(result.events.filter(e=>!e.dayEligible).length,3);
  assert.deepEqual(compile({"2024":[...rows].reverse()},people,{}).events,result.events);
  assert.throws(()=>compile({"2027":[{d:"2027-02-29",e:[fx]}]},people,{}));
  assert.throws(()=>compile({"2026":[{d:"2027-01-01",e:[fx]}]},people,{}));
  assert.equal(compile({"1486":[{d:"1486-02-18",e:[fx]}]},people,{}).events[0].calendar,null);
  assert.equal(compile({"2024":[{d:"2024-01-01",w:["Место","Place"],e:[fx],l:2}]},people,{"place-a":{name:{ru:"Место",en:"Place"},where:{ru:"",en:""}}}).events.every(e=>!e.place),true);
});


test("permanent life ID survives changed text, day and place; duplicates fail closed",()=>{
  const people={places:[],people:[]};
  const f:[number,string,string,string|null,string|null,string]=[1,"До","Before",null,null,"lf-0123456789abcdef01234567"];
  const before=compile({"1966":[{d:"1966-09-09",e:[f],l:2,ids:{l:"lf-abcdef0123456789abcdef01"}}]},people,{});
  const changed:[number,string,string,string|null,string|null,string]=[1,"После","After","Нью-Йорк","New York",f[5]];
  const after=compile({"1967":[{d:"1967-01-01",e:[changed],l:5,ids:{l:"lf-abcdef0123456789abcdef01"}}]},people,{});
  assert.deepEqual(after.events.map(e=>e.id).sort(),before.events.map(e=>e.id).sort());
  assert.throws(()=>compile({"1966":[{d:"1966-09-09",e:[f],l:1,ids:{l:f[5]}}]},people,{}),/Duplicate permanent/);
});
test("a reviewed pair merges one chronology entry into its ceremony and nothing else",()=>{
  const json=(f:string)=>JSON.parse(readFileSync(join(root,f),"utf8")),folder="persons/content/prabhupada/life";
  const life=Object.fromEntries(readdirSync(join(root,folder)).filter(f=>/^\d{4}\.json$/.test(f)).map(f=>[f.slice(0,4),json(folder+"/"+f)]));
  const run=(rites:Rite[])=>compile(life,json("disciples/disciples.json"),json("persons/places.json"),rites);
  const bare=run([]),target=bare.events.find(e=>e.kind==="initiation"&&e.dayEligible&&!e.conflict&&bare.events.some(x=>x.iso===e.iso&&x.kind==="life"&&x.dayEligible&&x.id.startsWith("ev-life-")&&e.iso!=="1966-09-09"))!;
  const fact=bare.events.find(x=>x.iso===target.iso&&x.kind==="life"&&x.dayEligible)!;
  const row:Rite={factId:"lf-"+fact.id.slice(8),eventId:target.id,iso:target.iso,sourceUrls:["https://example.org/a"],basis:{ru:"Тот же обряд",en:"The same ceremony"}};
  const merged=run([row]),e=merged.events.find(x=>x.id===target.id)!;
  assert.equal(merged.events.length,bare.events.length-1);assert.ok(!merged.events.some(x=>x.id===fact.id));
  assert.deepEqual(e.absorbed,[fact.id]);assert.equal(e.count,target.count);assert.equal(e.context?.slice(-1)[0]?.en,fact.en);
  assert.throws(()=>run([row,row]));assert.throws(()=>run([{...row,iso:"1970-01-01"}]));assert.throws(()=>run([{...row,sourceUrls:[]}]));
  assert.throws(()=>run([{...row,factId:"lf-"+"0".repeat(24)}]));
});

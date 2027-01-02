const assert = require("node:assert/strict");
const {phraseCursor,parsePhrase,phraseMarks,phraseCut} = require("../../apps/web/src/library/phraseSearch.ts");
const plain=s=>s.normalize("NFC").toLowerCase().replace(/ё/g,"е").replace(/й/g,"\u0001").normalize("NFD").replace(/\p{M}/gu,"").replace(/\u0001/g,"й");
const synthetic = [["alpha beta gamma","delta beta alpha"],["beta alpha beta"],["alpha x beta"],["a a b"],["й край еж кришна"],["alpha beta","gamma delta"],["alpha alpha beta"],["other"],["alpha beta","alpha beta"]];
const units=synthetic.map((_,i)=>"fixture."+i),segments=synthetic.map(x=>x.map(s=>s.split(" ").length));
const postings=new Map();
synthetic.forEach((bl,u)=>bl.forEach((s,j)=>s.split(" ").forEach((w,p)=>{let a=postings.get(w)??[];a.push([u,j,p]);postings.set(w,a)})));
const parts=[],shards=[];
for(const [word,rows] of [...postings].sort((a,b)=>a[0]<b[0]?-1:1))for(let i=0;i<rows.length;i+=3){const r=rows.slice(i,i+3),us=r.map(x=>x[0]);parts.push([word,word,Math.min(...us),Math.max(...us)]);shards.push({[word]:r.flat()})}
const meta={version:1,units,segments,positions:segments.flat().reduce((a,b)=>a+b,0),parts};
const finish=async c=>{let result=c.snapshot();while(!result.complete)result=await c.next();return result.units};
async function run(){
 let count=0;
 const queries=["alpha beta","beta alpha","alpha beta gamma","alpha beta gamma delta","alpha x beta","a a","a a b","alpha alpha beta","й край еж кришна","alpha beta alpha","beta gamma","alpha","alpha bet","unknown","кришна","beta beta","gamma delta","alpha x beta gamma","a","other","alpha alpha alpha"];
 for(const q of queries){const terms=q.split(" "),want=synthetic.flatMap((bl,u)=>bl.some(s=>{let a=s.split(" ");return a.some((_,i)=>terms.every((w,j)=>a[i+j]===w))})?[units[u]]:[]);assert.deepEqual(await finish(phraseCursor(meta,terms,async i=>shards[i],new AbortController().signal)),want,q);count++}
 let calls=0,c=phraseCursor(meta,["alpha","beta"],async i=>{if(calls++===1)throw Error("synthetic 503");return shards[i]},new AbortController().signal);
 await assert.rejects(c.next(),/503/);assert.deepEqual(c.snapshot(),{units:[],complete:false});assert.deepEqual(await finish(c),["fixture.0","fixture.1","fixture.5","fixture.6","fixture.8"]);count++;
 const ac=new AbortController();c=phraseCursor(meta,["alpha","beta"],async i=>{ac.abort();return shards[i]},ac.signal);await assert.rejects(c.next());assert.deepEqual(c.snapshot(),{units:[],complete:false});count++;
 for(const bad of [{...meta,version:2},{...meta,positions:0},{...meta,segments:[[1]]},{...meta,units:units.map(()=>"same")},{...meta,parts:parts.map((p,i)=>i===0?[...p.slice(0,2),-1,p[3]]:p)}]){assert.throws(()=>phraseCursor(bad,["alpha"],async i=>shards[i],new AbortController().signal));count++}
 for(const change of [()=>({}),a=>({...a,zz:[0,0,0]}),a=>{let [w,v]=Object.entries(a)[0];return {[w]:[...v.slice(0,2),99999,...v.slice(3)]}},a=>{let [w,v]=Object.entries(a)[0];return {[w]:[...v.slice(0,3),...v.slice(0,3)]}}]){
  const c=phraseCursor(meta,["alpha"],async i=>change(shards[i]),new AbortController().signal);await assert.rejects(c.next());assert.deepEqual(c.snapshot(),{units:[],complete:false});count++;
 }
 const manyUnits=Array.from({length:100},(_,i)=>"test."+i),manySegments=manyUnits.map(()=>[2]),manyParts=[],manyShards=[];
 for(let i=0;i<100;i+=5){manyParts.push(["common","common",i,i+4]);manyShards.push({common:Array.from({length:5},(_,j)=>[i+j,0,0]).flat()})}
 manyParts.push(["filler","filler",0,99]);manyShards.push({filler:manyUnits.flatMap((_,u)=>u===42?[]:[u,0,1])});manyParts.push(["rare","rare",42,42]);manyShards.push({rare:[42,0,1]});
 let reads=[];assert.deepEqual(await finish(phraseCursor({version:1,units:manyUnits,segments:manySegments,positions:200,parts:manyParts},["common","rare"],async i=>{reads.push(i);return manyShards[i]},new AbortController().signal)),["test.42"]);assert.deepEqual(reads,[21,8]);count++;
 for(const [raw,expected] of [["alpha beta",{kind:"words"}],['"alpha beta"',{kind:"phrase",terms:["alpha","beta"]}],["«КРАИ\u0306 Ёж»",{kind:"phrase",terms:["край","еж"]}],["“a a b”",{kind:"phrase",terms:["a","a","b"]}],["„a b“",{kind:"phrase",terms:["a","b"]}],['"alpha beta',{kind:"waiting"}],['alpha "beta"',{kind:"waiting"}],['""',{kind:"waiting"}],['"a b" x',{kind:"waiting"}]]){assert.deepEqual(parsePhrase(raw,plain),expected);count++}
 assert.equal(phraseMarks("beta before alpha X beta; alpha-beta followed alpha beta.",["alpha","beta"],plain).chunks.filter(x=>x.on).map(x=>x.t).join(""),"alpha-betaalpha beta");count++;
 assert.equal(phraseCut("alpha X beta",["alpha","beta"],plain),null);count++;
 const long=Array.from({length:40},(_,i)=>"token"+i);assert.ok(phraseCut("before "+long.join(" ")+" after",long,plain).includes(long.join(" ")));count++;
 console.log("exact phrase checks",count);
}
run().catch(e=>{console.error(e);process.exitCode=1});

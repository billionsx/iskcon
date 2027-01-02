const assert = require('node:assert/strict');
const {resolveCitation,libraryReader} = require('../../apps/web/src/library/citation.ts');
const ready = require('../../apps/web/src/library/ready.json');
const run = async () => {
const verse={ref:"2.40-41",division:"bg.2",division_number:"2",translation:"One. Two. Three.",words:"<i>test</i> &amp; a",devanagari:"V",translit:"T",blocks:[["p","<b>Part</b>"],["p","B"]]};
const read=libraryReader(async path=>{
 assert.ok(path.startsWith("library/app/bg/ru/"+ready.ru.bg.rev+"/"));
 return path.endsWith("/v/2.40-41.json")?verse:path.endsWith("/l/2.json")?{verses:[verse]}:null;
});
const base={work:"bg",ref:"2.40",part:"translation"};
const cite=change=>resolveCitation({...base,...change},"ru",read);
for(const ref of ["2.40","2.41","2.40–41"])for(const [part,text] of Object.entries({translation:verse.translation,synonyms:"test & a",purport:"Part\nB",verse:"V",translit:"T"})){
 const x=await cite({ref,part});
 assert.deepEqual(x,{line:"Бхагавад-гита как она есть · Глава 2 · Тексты 40-41",cut:false,ref:verse.ref,text,rev:ready.ru.bg.rev,href:"/ru/prabhupada-books/bhagavad-gita/2/40-41"+(["purport","synonyms"].includes(part)?"#"+part:"")});
}
assert.equal((await cite({from:"Two",to:"Two.",mark:"wo"})).text,"Two.");
for(const change of [{mark:"three"},{from:"Three",to:"One"},{ref:"../1"},{from:"missing"}])await assert.rejects(cite(change));
await assert.rejects(cite({ref:"2.42"}));
assert.equal((await cite({from:"Two"})).cut,true);
if (!ready.ru.cc) assert.equal(await cite({work:"cc"}),null);
await assert.rejects(cite({work:"invalid"}));
const iso=await resolveCitation({work:"iso",ref:"1",part:"verse"},"en",async()=>({...verse,division:"iso.1",division_number:1,ref:"1"}));
assert.match(iso.line,/ · Mantra 1$/);
assert.doesNotMatch(iso.line,/Chapter/);
const cc={work:"cc",ref:"madhya.8.292",part:"translation"};
const row={...verse,division:"cc.madhya.8",division_number:8,ref:cc.ref};
assert.equal((await resolveCitation(cc,"en",async()=>row)).href,"/prabhupada-books/caitanya-caritamrta/madhya/8/292");
await assert.rejects(resolveCitation(cc,"en",async()=>verse));
await assert.rejects(resolveCitation(cc,"en",async()=>({...row,translation:null})));
assert.equal((await resolveCitation(cc,"en",async()=>row)).line,"Śrī Caitanya-caritāmṛta · Madhya-līlā · Chapter 8 · Text 292");
if (ready.en.cc.parts === 2) assert.equal(await resolveCitation({...cc,ref:"antya.1.1"},"en",async()=>assert.fail()),null);
const sections=libraryReader(async path=>{
 if(path.endsWith("/l/preface.json"))return {id:"bg.preface",number:-2,title:"Предисловие",blocks:[["p","А&nbsp;Б&#160;В\u00a0Г"]]};
 if(path.endsWith("/l/madhya.8.json"))return {id:"cc.madhya.8",number:8,title:"Chapter Eight",intro:[["p","One&#xA0;two"]]};
 return null;
});
const pre={work:"bg",ref:"@preface",part:"prose",from:"Б В",to:"В Г",mark:"Б\u00a0В"};
const section=await resolveCitation(pre,"ru",sections);
assert.equal(section.href,"/ru/prabhupada-books/bhagavad-gita/-2");
assert.equal(section.text,"Б В Г");
assert.equal(section.cut,true);
for(const bad of [{ref:"@../preface"},{ref:"preface"},{ref:"@absent"},{part:"intro"},{part:"translation"}])
 await assert.rejects(resolveCitation({...pre,...bad},"ru",sections));
const intro=await resolveCitation({work:"cc",ref:"@madhya.8",part:"intro"},"en",sections);
assert.equal(intro.href,"/prabhupada-books/caitanya-caritamrta/madhya/8");
assert.equal(intro.text,"One two");
const range=await cite({ref:"2.41–57"});
assert.equal(range.href,"/ru/prabhupada-books/bhagavad-gita/2/40-41");
assert.match(range.line,/41-57$/);
await assert.rejects(cite({ref:"2.57-41"}));
const span=await resolveCitation({...cc,ref:"madhya.8.57-196"},"en",async(_l,_w,_r,v)=>
 v==="madhya.8.57"?{...row,ref:v,translation:"A\u00a0B"}:null);
assert.equal(span.href,"/prabhupada-books/caitanya-caritamrta/madhya/8/57");
assert.equal(span.text,"A B");
assert.equal(span.cut,true);
assert.match(span.line,/57-196$/);
const proseOnly=await resolveCitation({work:"bbd",ref:"@first",part:"prose"},"en",
 libraryReader(async path=>path.endsWith("/l/first.json")?{id:"bbd.first",number:1,title:"Opening",blocks:[["p","Text"]]}:assert.fail()));
assert.match(proseOnly.href,/\/1$/);
console.log("OK");
};
run().catch(e=>{console.error(e);process.exitCode=1});
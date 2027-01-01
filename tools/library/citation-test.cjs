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
 assert.deepEqual(x,{ref:verse.ref,text,rev:ready.ru.bg.rev,href:"/ru/prabhupada-books/bhagavad-gita/2/40-41"+(["purport","synonyms"].includes(part)?"#"+part:"")});
}
assert.equal((await cite({from:"Two",to:"Two.",mark:"wo"})).text,"Two.");
for(const change of [{mark:"three"},{from:"Three",to:"One"},{ref:"../1"},{from:"missing"}])await assert.rejects(cite(change));
assert.equal(await cite({ref:"2.42"}),null);
assert.equal(await cite({work:"cc"}),null);
const cc={work:"cc",ref:"madhya.8.292",part:"translation"};
const row={...verse,division:"cc.madhya.8",division_number:8,ref:cc.ref};
assert.equal((await resolveCitation(cc,"en",async()=>row)).href,"/prabhupada-books/caitanya-caritamrta/madhya/8/292");
await assert.rejects(resolveCitation(cc,"en",async()=>verse));
await assert.rejects(resolveCitation(cc,"en",async()=>({...row,translation:null})));
console.log("OK");
};
run().catch(e=>{console.error(e);process.exitCode=1});
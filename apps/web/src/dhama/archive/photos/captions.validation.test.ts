import { strict as assert } from "node:assert";
import { mkdtempSync, readFileSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { readRolls, readCaptions, captionFact, type Caption } from "./catalogue";
const root=import.meta.dirname,rolls=readRolls(root),original=JSON.parse(readFileSync(join(root,"captions.json"),"utf8")) as Caption[],temp=mkdtempSync(join(tmpdir(),"caption-check-"));
try{
 const check=(rows:Caption[])=>{writeFileSync(join(temp,"captions.json"),JSON.stringify(rows));return readCaptions(temp,rolls);};
 assert.equal(Object.keys(check(original)).length,414);
 assert.throws(()=>check([...original,original[0]]),/Invalid caption/);
 assert.throws(()=>check([{...original[0],id:"ct01-999"}]),/Invalid caption/);
 assert.throws(()=>check([{...original[0],source:original[1].source}]),/Caption source mismatch/);
 assert.throws(()=>check([{...original[0],source:original[0].source+"&session=unexpected"}]),/Caption source mismatch/);
 assert.throws(()=>check([{...original[0],place:"London",placeRu:"Лондон"}]),/Caption conflicts/);
 assert.throws(()=>check([{...original[0],activityRu:""}]),/Invalid caption/);
 assert.throws(()=>check([{...original[0],year:"1976-01-01"}]),/Invalid caption/);
 const c=check(original)["ct08-006"],r=rolls.find(x=>x.film==="ct08")!,base=r.groups[r.rows.find(x=>x[0]===6)![6]];
 assert.equal(captionFact(base,c).year,"");assert.equal(captionFact(base,c).author,"");
 const day=original.find(c=>c.id==="ct05-099")!;
 assert.equal(check(original)[day.id].date,"1973-08-10");
 for(const invalid of [{date:"1973-02-30"},{date:"1974-08-10"},{dateSource:"https://example.com"},{dateSource:undefined},{event:""},{date:"1973-8-10"}])assert.throws(()=>check([{...day,...invalid}]),/Invalid caption/);
 const bbt=original.find(c=>c.id==="ct38-112")!;assert.equal(check(original)[bbt.id].date,"1976-07-09");assert(!("sourceFilename" in check(original)[bbt.id]));
 for(const invalid of [{sourceFilename:"x101/SP-CT038/113"},{sourceFilename:undefined},{sourceKind:undefined,sourceFilename:undefined},{source:bbt.source+"?x=1"},{source:"https://example.com/node/29989"}])assert.throws(()=>check([{...bbt,...invalid} as Caption]),/Caption source mismatch/);
 const ra=original.find(c=>c.id==="ct13-058")!;assert.equal(check(original)[ra.id].date,undefined);assert.throws(()=>check([{...ra,eventSource:"https://example.com"}]),/Invalid caption/);assert.throws(()=>check([{...ra,event:"",eventRu:""}]),/Invalid caption/);console.log("Caption source validation: 20 fail-closed cases; distinguish exact day and historical event source.");
}finally{rmSync(temp,{recursive:true,force:true});}

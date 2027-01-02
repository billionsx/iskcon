import { strict as assert } from "node:assert";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { build, render } from "./build";
import { CT14, CT08_CATALOGUE, compileCatalogue, publishedCatalogue, validatePendingCT08, type ArchiveGroup } from "./catalogue";
validatePendingCT08();
const root=import.meta.dirname;
const production=publishedCatalogue();
assert.equal(production.photos.length,216);
assert.equal(production.photos[0].id,"ct14-001");assert.equal(production.photos.at(-1)?.id,"ct14-216");
assert.equal(CT08_CATALOGUE.records.length,202);
const ct08Fixture:ArchiveGroup={id:"ct08",first:7,last:208,place:{en:"Paris",ru:"Париж",hi:"पेरिस",bn:"প্যারিস"},author:{en:"Murali Vadana",ru:"Мурали Вадана",hi:"मुरली वदन",bn:"মুরলী বদন"},year:"1976",datePrecision:"year",sourceScope:"series-range",indexLine:21,showExistingRightsCredit:false,photos:CT08_CATALOGUE.records.map(p=>({id:p.id,width:p.cut2.width,height:p.cut2.height,year:"1976",place:"Paris",author:"Murali Vadana",indexLine:21,source:p.source}))};
const multi=compileCatalogue([CT14,ct08Fixture]);
assert.equal(multi.photos.length,418);assert.equal(new Set(multi.photos.map(p=>p.id)).size,418);
assert.deepEqual(multi.photos.slice(0,216),production.photos);
for(const [index,photo] of multi.photos.slice(216).entries()){
 assert.equal(photo.id,"ct08-"+String(index+7).padStart(3,"0"));
 assert.equal(photo.group,"ct08");assert.equal(photo.indexLine,21);
}
assert.throws(()=>compileCatalogue([CT14,CT14]));
assert.throws(()=>compileCatalogue([{...ct08Fixture,photos:ct08Fixture.photos.slice(1)}]));
assert.throws(()=>compileCatalogue([{...ct08Fixture,photos:ct08Fixture.photos.map((p,i)=>i===0?{...p,place:"New York"}:p)}]));
assert.throws(()=>compileCatalogue([{...ct08Fixture,photos:ct08Fixture.photos.map((p,i)=>i===0?{...p,author:"Visakha"}:p)}]));
assert.throws(()=>compileCatalogue([{...ct08Fixture,photos:ct08Fixture.photos.map((p,i)=>i===0?{...p,source:ct08Fixture.photos[1].source}:p)}]));
assert.throws(()=>compileCatalogue([{...ct08Fixture,photos:ct08Fixture.photos.map((p,i)=>i===0?{...p,year:"1976-07-27"}:p)}]));
const out=process.argv[2];
if(out){
 build(root,out);
 const html=readFileSync(join(out,"photo-pages/en.html"),"utf8");
 const css=html.match(/<link rel="stylesheet" href="([^"]+)"/)![1],js=html.match(/<script src="([^"]+)" defer/ )![1],theme=html.match(/name="theme-color" content="([^"]+)"/)![1];
 for(const l of ["ru","en"] as const){
  const p=readFileSync(join(out,"photo-pages/"+l+".html"),"utf8");
  assert(!p.includes("ct08-"));assert(!p.includes("Murali Vadana"));
  assert(p.includes("ct14-216"));assert(p.includes("216"));
  mkdirSync(join(out,"fixture-pages"),{recursive:true});writeFileSync(join(out,"fixture-pages/"+l+".html"),render(l,css,js,theme,multi));
 }
}
console.log("CT14 216 published; CT08 202 pending; synthetic mixed 418; six catalogue guards");

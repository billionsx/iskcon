import { strict as assert } from "node:assert";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { build, render } from "./build";
import { CT14, CT08, CT08_CATALOGUE, compileCatalogue, publishedCatalogue, validatePendingCT08, type ArchiveGroup } from "./catalogue";
validatePendingCT08();
const root=import.meta.dirname;
const production=publishedCatalogue();
assert.equal(production.photos.length,418);
assert.equal(production.photos[0].id,"ct14-001");assert.equal(production.photos[215]?.id,"ct14-216");assert.equal(production.photos[production.photos.length-1]?.id,"ct08-208");
assert.equal(CT08_CATALOGUE.records.length,202);
const ct08Fixture:ArchiveGroup=CT08;
const multi=compileCatalogue([CT14,ct08Fixture]),legacy=compileCatalogue([CT14]);
assert.equal(multi.photos.length,418);assert.equal(new Set(multi.photos.map(p=>p.id)).size,418);
assert.deepEqual(multi.photos.slice(0,216),legacy.photos);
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
  assert(p.includes("ct08-208"));assert(p.includes("data-total-group=\"ct08\""));
  assert(p.includes("ct14-216"));assert(p.includes("418"));
  mkdirSync(join(out,"fixture-pages"),{recursive:true});writeFileSync(join(out,"fixture-pages/"+l+".html"),render(l,css,js,theme,legacy));
 }
}
console.log("CT14 216 + CT08 202 = 418 candidate; CT14-only legacy fixture; six catalogue guards");

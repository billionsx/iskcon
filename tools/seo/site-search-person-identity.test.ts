/** Only existing HEADS metadata, exact registered IDs and the current route resolver. */
import assert from "node:assert/strict";
import {HEADS} from "../../apps/web/src/dhama/persons/heads";
import {pathOf,personaAt} from "../../apps/web/src/dhama/persons/address";
import {siteSearchIndex,searchSiteIndex,foldSearch,registeredPersonHit} from "../../apps/web/src/dhama/search/index";
import {isOpen} from "../../apps/web/src/dhama/langs";
let names=0,forms=0,ids=0;
for(const l of ["ru","en"] as const){
 const index=siteSearchIndex(l);
 for(const h of HEADS.filter(h=>h.status==="live")){
  const href=pathOf(h,isOpen(l,h.slug)?l:"en"),hit=index.find(x=>x.href===href);
  assert(hit,h.slug);assert.equal(personaAt(href)?.kind,"page",href);
  const expectedIds=new Set([h.id,h.slug,...h.aliases,...h.aliasesRu,...(h.library.length===1?h.library:[])]);
  const expectedNames=new Set([...expectedIds,h.name.ru,h.name.en,h.short.ru,h.short.en].filter(x=>x.trim()));
  assert.deepEqual(new Set(hit.identityIds),expectedIds);assert.deepEqual(new Set(hit.identityTerms),expectedNames);
  for(const id of expectedIds){assert.equal(registeredPersonHit(index,id)?.href,href,id);ids++;}
  for(const name of expectedNames){names++;for(const q of new Set([name,name.normalize("NFD"),name.normalize("NFC").toUpperCase(),foldSearch(name)])){const first=searchSiteIndex(index,q)[0];assert.equal(first?.href,href,`${l}: ${q}`);forms++;}}
  if(h.library.length>1)for(const id of h.library)assert(!registeredPersonHit(index,id),id);
 }
 assert(!registeredPersonHit(index,"neutral-unregistered-person"));
 const h=index.find(x=>x.identityIds?.includes("prabhupada"))!;
 assert(!registeredPersonHit([h,{...h,id:"other",href:"/fixture-person"}],"prabhupada"));
}
console.log({names,forms,ids});

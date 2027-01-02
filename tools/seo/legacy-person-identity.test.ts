import { exactRegisteredPerson,personIdentity } from "../../apps/web/src/dhama/search/identity";
import { HEADS } from "../../apps/web/src/dhama/persons/heads";
import { personaAt } from "../../apps/web/src/dhama/persons/address";
import { strict as assert } from "node:assert";
let n=0;
for(const l of ["ru","en"] as const)for(const h of HEADS.filter(h=>h.status==="live"))for(const term of personIdentity(h).identityTerms){
 for(const q of [term,term.normalize("NFD"),term.toUpperCase()]){
  const hit=exactRegisteredPerson(q,l);
  assert.equal(hit?.id,h.id,q);assert.equal(hit?.href,(l==="ru"?"/ru":"")+"/"+h.slug);
  assert.equal(personaAt(hit!.href)?.kind,"page");n++;
 }
}
for(const q of ["69-05","Гоур-Кишор-дас-Бабаджи лекция","shiva","yogamaya","paurnamasi"])assert.equal(exactRegisteredPerson(q,"ru"),undefined,q);
console.log("Exact registered identity",n,"checks");

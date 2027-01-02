/** Exact registered page identity, not an inferred spelling or a new person record. */
import { HEADS, type Head } from "../persons/heads";
import { at, isOpen } from "../langs";
import { foldSearch, type SearchLang } from "./query";
const unique=(a:string[])=>[...new Set(a.filter(Boolean))];
export function personIdentity(h:Head){
 const identityIds=unique([h.id,h.slug,...h.aliases,...h.aliasesRu,...(h.library.length===1?h.library:[])]);
 return {identityIds,identityTerms:unique([...identityIds,h.name.en,h.name.ru,h.short.en,h.short.ru])};
}
export function exactRegisteredPerson(q:string,l:SearchLang){
 const needle=foldSearch(q);if(needle.length<2)return undefined;
 const matches=HEADS.filter(h=>h.status==="live"&&isOpen(l,h.slug)&&personIdentity(h).identityTerms.some(x=>foldSearch(x)===needle));
 if(matches.length!==1)return undefined;
 const h=matches[0];return {id:h.id,href:at(l,h.slug),name_ru:h.name.ru,name_iast:h.name.en,...personIdentity(h)};
}

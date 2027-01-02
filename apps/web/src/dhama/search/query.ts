import { canonicalPath, ORIGIN } from "../../routes";
export type SearchLang = "en" | "ru";
type Source = "section" | "page" | "book" | "work";
export interface CatalogHit {
  id: string; href: string; language: SearchLang; title: string;
  section: string; sectionId: string; kind: string; kindId: string;
  source: Source; context?: string; availability?: "text" | "catalogue" | "card"; textLanguage?: string;
  terms: string[]; titleTerms: string[]; snippet?: string | null;
  identityTerms?: string[]; identityIds?: string[];
}
export const foldSearch = (s: string) => s.normalize("NFD").replace(/\p{M}/gu,"").toLowerCase().replace(/ё/g,"е").replace(/[^\p{L}\p{N}]+/gu," ").trim();
/** One ranked metadata pool; all tokens must match, title matches outrank context/author. */
export function searchSiteIndex(index:readonly CatalogHit[],q:string): CatalogHit[] {
  const needle=foldSearch(q.slice(0,120)),tokens=needle.split(" ").filter(Boolean);
  if(needle.length<2||!tokens.length)return [];
  return index.flatMap(hit=>{
    const title=foldSearch(hit.title),titles=hit.titleTerms.map(foldSearch),terms=hit.terms.map(foldSearch).join(" ");
    const match=tokens.every(t=>terms.includes(t)||titles.some(x=>x.includes(t)));if(!match)return [];
    const slug=foldSearch(hit.href.split("/").filter(Boolean).at(-1)??"");
    const personCore=(hit.kindId==="person"||hit.kindId==="acharya")?title.replace(/^(?:srila|шрила)\s+/,""):title;
    const score=hit.identityTerms?.some(name=>foldSearch(name)===needle)?110:title===needle?100:titles.includes(needle)?95:slug===needle?90:title.startsWith(needle)?85:slug.startsWith(needle)||personCore.startsWith(needle)?80:titles.some(x=>x.startsWith(needle))?75:tokens.every(t=>title.includes(t))?65:tokens.every(t=>titles.some(x=>x.includes(t)))?55:30;
    return [{hit,score}];
  }).sort((a,b)=>b.score-a.score||a.hit.title.localeCompare(b.hit.title)||a.hit.id.localeCompare(b.hit.id)).map(x=>x.hit);
}
/** Stable record/slug/explicit single-card identity only; no inferred name match. */
export function registeredPersonHit(index:readonly CatalogHit[],id:string):CatalogHit|undefined{
 const hits=index.filter(h=>h.identityIds?.includes(id));return hits.length===1?hits[0]:undefined;
}
/** Reconcile only demonstrable same addresses, keeping API hits and original href.
 * A legacy hit without a registered page keeps its kind but has no invented section. */
export interface RemoteSearchHit { href:string; title:string; kind:string; snippet?:string|null; }
export type UnifiedHit = CatalogHit | (RemoteSearchHit & { source:"api"; section:null; language:null });
export function canonicalSearchKey(href:string):string|null{
  if(!href.startsWith("/")||href.startsWith("//"))return null;
  try { const u=new URL(href,ORIGIN); if(u.origin!==ORIGIN)return null;
    const path=u.pathname, canonical=canonicalPath(path)??path;return canonical+u.search+u.hash;
  }catch{return null;}
}
export function mergeSiteHits(local:readonly CatalogHit[],remote:readonly RemoteSearchHit[],index:readonly CatalogHit[]=local):UnifiedHit[]{
  const byHref=new Map<string,CatalogHit>();for(const hit of index){const key=canonicalSearchKey(hit.href);if(key)byHref.set(key,hit);}
  const out:UnifiedHit[]=[],seen=new Map<string,number>();
  const add=(key:string,hit:UnifiedHit)=>{seen.set(key,out.length);out.push(hit);};
  for(const hit of local){const k=canonicalSearchKey(hit.href);if(!k||seen.has(k))continue;add(k,hit);}
  for(const hit of remote){
    const k=canonicalSearchKey(hit.href);if(!k)continue;
    const n=seen.get(k);
    if(n!==undefined){if(hit.snippet&&!out[n].snippet)out[n]={...out[n],snippet:hit.snippet};continue;}
    const actual=byHref.get(k);
    add(k,actual?{...actual,...(hit.snippet?{snippet:hit.snippet}:{})}:{...hit,source:"api",section:null,language:null});
  }
  return out;
}

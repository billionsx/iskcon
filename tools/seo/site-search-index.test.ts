/** bun tools/seo/site-search-index.test.ts. Metadata + synthetic API hits, no fetch. */
import assert from "node:assert/strict";
import {siteSearchIndex,searchSiteIndex,mergeSiteHits,canonicalSearchKey,foldSearch} from "../../apps/web/src/dhama/search/index";
import {SECTIONS,SITE_PAGES,sitePage} from "../../apps/web/src/dhama/pages";
import {isOpen,langAt,say} from "../../apps/web/src/dhama/langs";
import {libraryAt,libSides} from "../../apps/web/src/library/server";
import {WORKS,worksAt,KINDS} from "../../apps/web/src/library/acharya/works";

const indexes={en:siteSearchIndex("en"),ru:siteSearchIndex("ru")};let routes=0,negative=0,queries=0;
for(const l of ["en","ru"] as const){
  const index=indexes[l];assert.equal(index.length,new Set(index.map(h=>h.href)).size);assert.equal(index.length,new Set(index.map(h=>h.id)).size);
  for(const h of index){
    assert(h.title&&h.section&&h.kind,h.id);assert.equal(h.section,say(l,SECTIONS.find(x=>x.id===h.sectionId)!.name));const [lang,slug]=langAt(h.href);assert.equal(lang,h.language);assert(isOpen(h.language,slug),h.href);
    if(h.source==="page"||h.source==="section"){let p=sitePage(slug);if(p){assert.equal(h.kindId,p.kind);assert.equal(h.sectionId,p.under);}else assert(SECTIONS.some(s=>s.slug===slug));}
    if(h.source==="book"){assert(libraryAt(h.href)?.page?.open,h.href);assert.equal(h.sectionId,"books");assert(h.textLanguage);}
    if(h.source==="work"){const p=worksAt(h.href)?.page,w=WORKS.find(x=>x.id===p?.id);assert(p&&w,h.href);assert.equal(h.kind,KINDS.find(k=>k[0]===w.kind)![1][l]);assert.equal(h.availability,p.text?"text":p.open?"catalogue":"card");}
    routes++;
  }
  const pfx=l==="ru"?"/ru":"";
  for(const p of SITE_PAGES.filter(p=>isOpen(l,p.slug)))assert(index.some(h=>h.href===pfx+"/"+p.slug),p.slug);
  for(const q of [l==="ru"?"Рамананда":"Ramananda",l==="ru"?"Рай Рамананда":"Rai Ramananda",l==="ru"?"Бхагавад-гита":"Bhagavad-gītā"]){
    const x=searchSiteIndex(index,q),y=searchSiteIndex(index,q.normalize("NFD").toUpperCase());assert.deepEqual(x.map(h=>h.id),y.map(h=>h.id));assert(x.length);queries++;
  }
  assert.equal(searchSiteIndex(index,l==="ru"?"Рамананда":"Ramananda")[0].href,pfx+"/ramananda-ray");
  assert.equal(searchSiteIndex(index,l==="ru"?"Рай Рамананда":"Rai Ramananda")[0].href,pfx+"/acharya-books/works/rai-ramananda");
  assert(searchSiteIndex(index,l==="ru"?"Бхагавад-гита":"Bhagavad-gita").some(h=>h.href===pfx+"/prabhupada-books/bhagavad-gita"));
  for(const bad of [""," ","x","<script>qxxunmatchable</script>","not-a-real-fixture-zzzzz"])assert.equal(searchSiteIndex(index,bad).length,0),negative++;
  assert(index.some(h=>h.href.startsWith("/ru/dasa/")&&h.language==="ru"));
}
assert.equal(foldSearch("Śrīla Rāmānanda".normalize("NFD")),foldSearch("SRILA RAMANANDA"));
const local=indexes.en.filter(h=>h.href==="/ramananda-ray");
const remote=[
  {href:"/ramananda-ray",title:"Existing API spelling",kind:"person",snippet:"Neutral fixture"},
  {href:"/center/fixture-managed",title:"Managed fixture",kind:"centre"},
  {href:"/iskcon/centers/fixture-managed",title:"Same canonical managed",kind:"centre"},
  {href:"/place/fixture-alpha",title:"Same city, distinct A",kind:"centre"},
  {href:"/place/fixture-beta",title:"Same city, distinct B",kind:"centre"},
  {href:"/book/bg/2/13",title:"Synthetic verse",kind:"verse",snippet:"Neutral verse"},
  {href:"/book/bg/2/14",title:"Synthetic verse",kind:"verse"},
  {href:"/ramananda-ray#meeting",title:"Different reading position",kind:"page"},
  {href:"https://other.example/fiction",title:"Unsafe route",kind:"page"},
  {href:"//other.example/fiction",title:"Unsafe route",kind:"page"},
];
const merged=mergeSiteHits(local,remote,indexes.en);
assert.equal(merged.filter(h=>h.href==="/ramananda-ray").length,1);
assert.equal(merged[0].snippet,"Neutral fixture");assert.equal(merged[0].section,"Personalities");
assert.equal(merged.filter(h=>h.href.includes("fixture-managed")).length,1);
for(const id of ["fixture-alpha","fixture-beta"])assert(merged.some(h=>h.href==="/place/"+id&&h.section===null));
assert(merged.some(h=>h.href==="/book/bg/2/13"&&h.section===null&&h.snippet==="Neutral verse"));
assert(merged.some(h=>h.href==="/book/bg/2/14"));assert(merged.some(h=>h.href==="/ramananda-ray#meeting"));
assert(!merged.some(h=>h.href.includes("other.example")));
assert.equal(canonicalSearchKey("/center/fixture-managed"),canonicalSearchKey("/iskcon/centers/fixture-managed"));
assert.notEqual(canonicalSearchKey("/fixture/path"),canonicalSearchKey("/fixture/path/"));
assert.notEqual(canonicalSearchKey("/ramananda-ray#a"),canonicalSearchKey("/ramananda-ray#b"));
console.log({routes,queries,negative,merged:merged.length,indexEN:indexes.en.length,indexRU:indexes.ru.length});
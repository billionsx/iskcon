/** bun tools/seo/work-author-search.test.ts — existing public metadata only. */
import assert from "node:assert/strict";
import {ACHARYAS,WORKS,worksAt,worksHtml} from "../../apps/web/src/library/acharya/works";
import {HEADS} from "../../apps/web/src/dhama/persons/heads";

const root="/acharya-books/works", esc=(s:string)=>s.replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/"/g,"&quot;");
let attrs=0,rows=0,controls=0;
for(const l of ["en","ru","hi","bn"] as const){
  const path=(l==="en"?"":"/"+l)+root, page=worksAt(path)?.page;assert(page,path);
  const html=worksHtml(page);
  for(const [by,author] of Object.entries(ACHARYAS)){
    const h=HEADS.find(x=>x.slug===author.slug);assert(h,by);
    const expected=esc([h.name.en,h.name.ru,h.slug,...h.aliases].join(" "));
    const start=html.match(new RegExp('<section id="'+by+'"(.*?)>'))?.[1];assert(start!==undefined,by);
    assert.equal(start,l==="ru"||l==="en"?` data-author-search="${expected}"`:"");
    if(l==="ru"||l==="en")attrs++;else controls++;
    const section=html.match(new RegExp('<section id="'+by+'".*?</section>',"s"))?.[0];assert(section,by);
    const expectedCount=WORKS.filter(w=>w.by===by&&w.kind!=="chapter").length;
    assert.equal((section.match(/<li>/g)??[]).length,expectedCount);rows+=expectedCount;
  }
  // Author data lives only on the catalog index, never in individual work markup.
  for(const w of WORKS){
    const p=worksAt(path+"/"+w.id)?.page;assert(p,w.id);
    assert(!worksHtml(p).includes("data-author-search"),w.id);
  }
}
assert.equal(attrs,8);assert.equal(controls,8);assert.equal(rows,4*837);
console.log({ruEnSections:attrs,otherLocaleSections:controls,rows,individualCards:4*990});

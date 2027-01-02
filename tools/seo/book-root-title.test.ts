/** bun tools/seo/book-root-title.test.ts — synthetic TOC only. */
import assert from "node:assert/strict";
import {libraryAt,libSides,libBase} from "../../apps/web/src/library/server";
import {fillLibrary,authorOf} from "../../apps/web/src/library/seo";
const expected=new Set(["en/tlk","en/bvlife","ru/bvlife","en/bvbhagavat","ru/bvbhagavat","en/bstharmonist","ru/bstharmonist"]);
const normalized=(s:string)=>s.normalize("NFD").replace(/\p{M}/gu,"").toLowerCase().replace(/[^\p{L}\p{N}]/gu,"");
const store={async get(k:string){const data=k.endsWith("/toc.json")?{chapters:[{id:"fixture.1",number:"1",title_ru:"Fixture chapter"}]}:k.endsWith("/l/1.json")?{number:"1",title:"Fixture chapter",verses:[]}:null;return data?{async json<T>(){return data as T;}}:null;}};
let count=0,changed=0;
for(const l of ["en","ru"] as const){
  const catalogNames=new Set<string>(),titles=new Set<string>();
  for(const side of libSides)for(const b of side.books){
    // Every full book name is distinct across the two catalogs before any title shortening.
    const full=normalized(b.title[l]);assert(!catalogNames.has(full),"Ambiguous full book title; review SEO identity "+b.id);catalogNames.add(full);
    const key=l+"/"+b.id,override=b.seoTitle?.[l];
    assert.equal(override!==undefined,expected.has(key),key);
    if(override!==undefined){assert.equal(override,b.title[l],key);assert(override.length<=60,key);changed++;}
    if(!side.ready[l][b.id])continue;
    const path=libBase(side,l)+"/"+b.slug, metadata=libraryAt(path)?.page, page=await fillLibrary(path,"https://mahabhava.com",store), who=authorOf(b,l);
    assert(metadata&&page&&"html" in page&&page.ld,key);
    assert.equal(page.title,override??b.title[l]+". "+who,key);assert(page.title.length<=60,key+" length "+page.title.length);
    assert(!titles.has(normalized(page.title)),key+" duplicate title");titles.add(normalized(page.title));
    if(override)assert.equal(metadata.title,override,key+" shell");
    const book=page.ld as any;assert.equal(book.name,b.title[l]);assert.equal(book.author.name,who);assert.equal(book.url,"https://mahabhava.com"+path);
    count++;
  }
}
assert.equal(count,41);assert.equal(changed,7);
console.log({rootEditions:count,explicitTitleOverrides:changed,over60:0,duplicate:0});

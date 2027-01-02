/** bun tools/seo/library-slash.test.ts — local metadata only. */
import assert from "node:assert/strict";
import {librarySlash} from "../../apps/web/src/seo/library-slash";
import {libraryAt,libSides,libBase,libraryBooks,shelfAt} from "../../apps/web/src/library/server";
import {worksAt,WORKS} from "../../apps/web/src/library/acharya/works";
import {isOpen} from "../../apps/web/src/seo/policy";
import {ALL_LANGS,at} from "../../apps/web/src/dhama/langs";
const origin="https://mahabhava.com",query="?x=a%2Fb&x=2&space=+&empty=&u=%C4%81";
const get=(path:string)=>librarySlash(new URL(origin+path));
const opened=new Set<string>(),closed=new Set<string>();let checked=0,neg=0;
for(const l of ALL_LANGS) for(const slug of ["acharya-books/works",...WORKS.map(w=>"acharya-books/works/"+w.id)]){
  const p=at(l,slug);if(worksAt(p)?.page?.open&&isOpen(p)) opened.add(p);else closed.add(p);
}
for(const row of libraryBooks())for(const p of Object.values(row)){
  if(!p)continue;if(shelfAt(p+"/")?.move)closed.add(p);else if(libraryAt(p)?.page?.open&&isOpen(p))opened.add(p);else closed.add(p);
}
for(const p of opened){
  assert.equal(get(p+"/"),origin+p,p);
  assert.equal(get(p+"/"+query),origin+p+query,p);
  assert.equal(get(p),null,p);assert.equal(get(p+query),null,p);
  assert.equal(get(p+"//"),null,p);assert.equal(get(p+"/?"),origin+p+"?",p);
  checked++;
}
for(const p of closed)if(!opened.has(p)){assert.equal(get(p+"/"+query),null,p);neg++;}
for(const side of libSides)for(const l of ["en","ru"] as const)for(const b of side.books){
  const p=libBase(side,l)+"/"+b.slug;
  if(!side.ready[l][b.id]){assert.equal(get(p+"/"+query),null,p);neg++;}
  for(const tail of ["/1/","/1/1/","/antya/20/12/"]){assert.equal(get(p+tail+query),null,p+tail);neg++;}
}
for(const p of ["/","/ru/","/hi/prabhupada-books/","/bn/acharya-books/","/library/","/library.html/","/prabhupada-books/search/","/ru/prabhupada-books/notes/","/acharya-books/print/","/acharya-books/favorites/","/acharya-books/note/qa/","/acharya-books/works/qa-missing/","/acharya-books/works/our-wants/","/ru/acharya-books/works/our-wants/qa/","/media/library/app/bg/","/api/library/","/assets/library.css/","/prabhupada-books/unknown-book/","/prabhupada-books//","/prabhupada-books/%62hagavad-gita/","/prabhupada-books/bhagavad-gita%2F/","/prabhupada-books/%XX/","/prabhupada-books-other/","/en/prabhupada-books/","/ru/dasa/"]){assert.equal(get(p+query),null,p);neg++;}
assert(checked>1900);
console.log({openAlternates:checked,negativeCases:neg,queryPreserved:checked,cycles:0});

/** bun tools/seo/shelf-works-link.test.ts. Metadata only; no R2, protected song text, media or network. */
import assert from "node:assert/strict";
import {mkdtempSync,readFileSync,rmSync} from "node:fs";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {fillLibrary} from "../../apps/web/src/library/seo";
import {pre} from "../../apps/web/src/seo/pre";
import {libraryAt,shelfAt} from "../../apps/web/src/library/server";
import {worksAt} from "../../apps/web/src/library/acharya/works";
import {sitePage} from "../../apps/web/src/dhama/pages";
import {at,isOpen,langsOf,say} from "../../apps/web/src/dhama/langs";
import {build} from "../../apps/web/src/library/shelf.build";

const record=sitePage("acharya-books/works")!, origin="https://mahabhava.com", store={async get(){return null;}};
function hrefs(html:string,to:string){return [...html.matchAll(/<a\b[^>]*href="([^"]*)"/g)].filter(m=>m[1]===to).length;}
const samples:Record<string,string>={};let generated=0,controls=0;
for(const l of ["en","ru"] as const){
  const root=at(l,"acharya-books"),to=at(l,record.slug),fill=await fillLibrary(root,origin,store);
  assert(fill&&"html" in fill);assert.equal(libraryAt(root)?.page?.open,true);
  assert.equal(worksAt(to)?.page?.open,true);assert(isOpen(l,record.slug));
  assert.equal(hrefs(fill.html,to),1);assert(fill.html.includes(say(l,record.name)));
  const html=pre(root,fill.html);assert.equal(hrefs(html,to),1);
  samples[l]=html;generated++;
  const other=await fillLibrary(at(l,"prabhupada-books"),origin,store);assert(other&&"html" in other);
  assert.equal(hrefs(other.html,to),0);controls++;
}
const tmp=mkdtempSync(join(tmpdir(),"shelf-works-link-"));try{
  build("apps/web/src/library",tmp);
  for(const l of langsOf("acharya-books").filter(x=>x==="hi"||x==="bn")){
    const to=at(l,record.slug),route=shelfAt(at(l,"acharya-books"));assert(route?.page&&isOpen(l,record.slug));
    assert.equal(worksAt(to)?.page?.open,true);
    const html=readFileSync(join(tmp,route.page.replace(/^\//,"")+".html"),"utf8");
    const main=html.match(/<main\b[\s\S]*?<\/main>/)?.[0];assert(main);
    assert.equal(hrefs(main,to),1);samples[l]=html;controls++;
  }
}finally{rmSync(tmp,{recursive:true,force:true});}
console.log({generated,controls});
if(process.env.SHELF_WORKS_FIXTURE)await Bun.write(process.env.SHELF_WORKS_FIXTURE,JSON.stringify(samples));

/** bun tools/seo/work-neighbors.test.ts — metadata only. */
import assert from "node:assert/strict";
import {WORKS,worksAt,worksHtml} from "../../apps/web/src/library/acharya/works";
import {near as local} from "../../apps/web/src/dhama/langs";
import {libraryAt,placeAt} from "../../apps/web/src/library/server";

const rank=(w:typeof WORKS[number])=>w.end?1000:(w.ord??0);
let pages=0,arrows=0,edges=0,bridged=0;
for(const l of ["en","ru"] as const){
  for(const w of WORKS){
    const path=local(l,"/acharya-books/works/"+w.id), page=worksAt(path)?.page;assert(page!==undefined,path);
    const html=worksHtml(page), nav=html.match(/<nav class="near">([\s\S]*?)<\/nav>/)?.[1];
    const near=w.in?WORKS.filter(x=>x.in===w.in).sort((a,b)=>rank(a)-rank(b)):[],index=near.indexOf(w);
    const expected=(d:number)=>{
      for(let i=index+d;index>=0&&i>=0&&i<near.length;i+=d){
        const x=near[i],href=local(l,x.href);if(!x.open)continue;
        const wp=worksAt(href)?.page;
        if(wp?.open && wp.id===x.id)return {href,i};
        const p=placeAt(href);
        if(!p?.book||p.lang!==l||p.tail.length!==1||!libraryAt(href)?.page?.open)continue;
        const r=p.side.ready[l][p.book.id] as {chapters?:number;in?:string}|undefined;
        if(r&&!r.in&&/^[1-9]\d*$/.test(p.tail[0])&&Number(p.tail[0])<=(r.chapters??0))return {href,i};
      }
      return undefined;
    };
    const prev=expected(-1),next=expected(1);
    assert.equal(nav!==undefined,!!(prev||next),path);
    for(const [name,hit] of [["prev",prev],["next",next]] as const){
      const actual=nav?.match(new RegExp('<a class="'+name+'" href="([^"]+)">'))?.[1];
      assert.equal(actual,hit?.href,path+" "+name);
      if(hit){arrows++;if(Math.abs(hit.i-index)>1)bridged++;}else if(index>=0)edges++;
    }
    pages++;
  }
}
assert.equal(pages,1980);
console.log({pages,arrows,edges,skippedClosed:bridged});

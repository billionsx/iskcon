/** bun tools/seo/author-links.test.ts — only metadata and neutral fixtures. */
import assert from "node:assert/strict";
import {dress} from "../../apps/web/src/seo/dress";
import {noteSlugs} from "../../apps/web/src/dhama/langs";
import {libraryAuthorPath} from "../../apps/web/src/library/author-link";
import {fillLibrary} from "../../apps/web/src/library/seo";
import {libSides,libBase} from "../../apps/web/src/library/server";
import {personaAt} from "../../apps/web/src/dhama/persons/address";
import {isOpen} from "../../apps/web/src/seo/policy";

const origin="https://mahabhava.com", esc=(s:string)=>s.replace(/&/g,"&amp;").replace(/"/g,"&quot;");
async function graph(path:string,heading:string){
  const look=new HTMLRewriter();
  dress(look,path,{});
  const response=new Response('<html><head><title>Fixture shortened</title><meta name="description" content="Fixture description"><meta property="og:image" content="/share/fixture.jpg"><meta property="og:title" content="'+esc(heading)+'"></head><body>Fixture</body></html>',{headers:{"content-type":"text/html"}});
  const text=await look.transform(response).text(), ld=JSON.parse(text.match(/<script type="application\/ld\+json">([^<]*)<\/script>/)![1]);
  return ld["@graph"];
}
let notes=0,books=0,untouched=0,deep=0,negative=0;
assert.equal(noteSlugs.length,54);
for(const [i,slug] of noteSlugs.entries()){
  const path="/ru/dasa/"+slug, heading="Fixture full heading & «"+(i+1)+"»", nodes=await graph(path,heading);
  const page=nodes.find((n:any)=>n["@type"]==="WebPage"), crumbs=nodes.find((n:any)=>n["@type"]==="BreadcrumbList").itemListElement;
  assert.equal(page.mainEntity.author.name,"dāsa");assert.equal(page.mainEntity.author.url,origin+"/ru/dasa");assert.equal(page.mainEntity.url,origin+path);
  assert.equal(crumbs[crumbs.length-1].name,heading);assert.equal(crumbs[crumbs.length-1].item,origin+path);assert.equal(crumbs[crumbs.length-2].item,origin+"/ru/dasa");
  notes++;
}
for(const l of ["","/ru","/hi","/bn"]) for(const tail of ["","/read"]){
  const path=l+"/gauranga-book"+tail;if(!isOpen(path))continue;
  const nodes=await graph(path,"Fixture book"),page=nodes.find((n:any)=>n["@type"]==="WebPage"),author=page.mainEntity.author;
  assert.equal(author.name,"dāsa");
  if(l===""||l==="/ru"){assert.equal(author.url,origin+l+"/dasa");books++;}else{assert.equal(author.url,undefined);untouched++;}
}
for(const l of ["","/ru"]){
  const nodes=await graph(l+"/s-class","Fixture unrelated book"),page=nodes.find((n:any)=>n["@type"]==="WebPage");
  assert(Array.isArray(page.mainEntity.author));assert(page.mainEntity.author.every((a:any)=>a.url===undefined));untouched++;
}
const store={async get(key:string){
  const verse={ref:"1.1",label:"Fixture verse",translation:"Neutral fixture",blocks:[]};
  const value=key.endsWith("/toc.json")?{chapters:[{id:"fixture.1",number:"1",title_ru:"Fixture chapter"}]}:key.endsWith("/l/1.json")?{number:"1",title:"Fixture chapter",verses:[verse]}:key.endsWith("/v/1.1.json")?verse:null;
  return value?{async json<T>(){return value as T;}}:null;
}};
for(const side of libSides) for(const l of ["en","ru"] as const) for(const b of side.books){
  const url=libraryAuthorPath(side,b,l);
  const authorSlug=side.root==="/prabhupada-books"?"srila-prabhupada":b.by==="bvt"?"bhaktivinoda":b.by==="bst"?"bhaktisiddhanta":null;
  if(authorSlug){assert.equal(url,(l==="ru"?"/ru":"")+"/"+authorSlug);assert.equal(personaAt(url!)?.kind,"page");}
  for(const bad of [{...b,slug:"qa-missing"},{...b,id:"qa-missing"},{...b,by:"qa-unknown"}]){assert.equal(libraryAuthorPath(side,bad,l),null);negative++;}
  assert.equal(libraryAuthorPath({...side},b,l),null);negative++;
  if(!side.ready[l][b.id])continue;
  const root=libBase(side,l)+"/"+b.slug;
  for(const tail of ["","/1","/1/1"]){
    const page=await fillLibrary(root+tail,origin,store);
    assert(page&&"html" in page&&page.ld,root+tail);
    const ld=page.ld as any,author=tail===""?ld.author:tail==="/1"?ld.isPartOf.author:ld.isPartOf.isPartOf.author;
    assert.equal(author["@type"],"Person");assert.equal(author.url,url?origin+url:undefined);
    deep++;
  }
}
assert.equal(notes,54);assert.equal(books,4);assert.equal(deep,120);
console.log({notes,books,untouched,deep,negative});

/** bun tools/seo/library-road.test.ts. Metadata and neutral storage fixtures only. */
import assert from "node:assert/strict";
import {SECTIONS,DHAMA_NAME} from "../../apps/web/src/dhama/pages";
import {say} from "../../apps/web/src/dhama/langs";
import {libSides,libBase,type Side,type LibBook} from "../../apps/web/src/library/server";
import {libraryRoad,fillLibrary,type Fill} from "../../apps/web/src/library/seo";
import {dress} from "../../apps/web/src/seo/dress";
import type {Hint} from "../../apps/web/src/seo/policy";

const origin="https://mahabhava.com", section=SECTIONS.find(s=>s.id==="books")!, lead="/"+section.slug;
type Lang="en"|"ru";
type Crumb=[string,string];
function expected(s:Side,l:Lang,b?:LibBook):Crumb[]{
  const shelf:Crumb[] = s.root===lead?[[say(l,section.title),lead]]:[[say(l,section.name),lead],[s.name[l],s.root]];
  return b?[...shelf,[b.title[l],s.root+"/"+b.slug]]:shelf;
}
const url=(l:Lang,path:string)=>origin+(l==="ru"?"/ru":"")+(path==="/"&&l==="ru"?"":path);
async function page(path:string,hint:Hint={},body="Neutral fixture"){
  const rewriter=new HTMLRewriter();dress(rewriter,path,hint);
  const html=await rewriter.transform(new Response('<!doctype html><html><head><title>Fixture title</title><meta name="description" content="Fixture description"></head><body>'+body+'</body></html>',{headers:{"Content-Type":"text/html"}})).text();
  const ld=JSON.parse(html.match(/<script type="application\/ld\+json">([^<]*)<\/script>/)![1]),crumbs=ld["@graph"].find((x:any)=>x["@type"]==="BreadcrumbList").itemListElement;
  return {html,crumbs};
}
const checked=(crumbs:any[],l:Lang,way:Crumb[],path:string)=>{
  const names=[DHAMA_NAME,...way.map(x=>x[0])],items=[url(l,"/"),...way.map(x=>url(l,x[1]))];
  assert.deepEqual(crumbs.map(x=>x.name),names,path);
  assert.deepEqual(crumbs.map(x=>x.item),items,path);
  assert.deepEqual(crumbs.map(x=>x.position),items.map((_,i)=>i+1),path);
  assert.equal(new Set(items).size,items.length,path+" duplicate item");
  assert.equal(items.at(-1),origin+path,path+" wrong last item");
};
const fixture={
  async get(key:string){
    const id=key.split("/")[2],div=id==="cc",cid=div?"adi.1":"1",ref=cid+".1";
    const row={id:id+"."+cid,number:"1",title_ru:"Fixture chapter"},verse={ref,label:"Fixture verse",translation:"Neutral fixture",blocks:[]};
    const value=key.endsWith("/toc.json")?(div?{divisions:[{slug:"adi",kick:"Fixture part",title_ru:"Fixture part",chapters:[row]}]}:{chapters:[row]})
      :key.endsWith("/l/"+cid+".json")?{number:"1",title:"Fixture chapter",verses:[verse]}
      :key.endsWith("/v/"+ref+".json")?verse:null;
    return value?{async json<T>(){return value as T;}}:null;
  }
};
let fallback=0,actual=0,negative=0;const samples:any[]=[];
for(const l of ["en","ru"] as const)for(const side of libSides){
  const root=libBase(side,l),top=expected(side,l);
  assert.deepEqual(libraryRoad(root),top);
  checked((await page(root,{way:libraryRoad(root)})).crumbs,l,top,root);fallback++;
  for(const b of side.books){
    const home=root+"/"+b.slug,own=side.ready[l][b.id];
    if(!own){assert.equal(libraryRoad(home),undefined);negative++;continue;}
    const path=expected(side,l,b);
    assert.deepEqual(libraryRoad(home),path);
    checked((await page(home,{way:libraryRoad(home)})).crumbs,l,path,home);fallback++;
  }
  const select=side.root===lead?["bg","cc"]:["bvlife"];
  for(const id of select){
    const b=side.books.find(x=>x.id===id)!,home=root+"/"+b.slug,base=expected(side,l,b),tail=id==="cc"?"/adi/1":"/1";
    for(const [suffix,extra] of [["",[]],[tail,[["Fixture chapter",side.root+"/"+b.slug+tail]]],[tail+"/1",[["Fixture chapter",side.root+"/"+b.slug+tail],["Fixture verse",side.root+"/"+b.slug+tail+"/1"]]]] as [string,Crumb[]][]){
      const path=home+suffix,value=await fillLibrary(path,origin,fixture);assert(value&&"html" in value,path);const fill=value as Fill;
      const way=[...base,...extra];assert.deepEqual(fill.hint.way,way,path);
      const result=await page(path,fill.hint,fill.html);
      checked(result.crumbs,l,way,path);assert.equal(fill.html.match(/<h1>/g)?.length,1);actual++;
      // Standalone fallback helper contract: caller must explicitly supply its hint; no automatic dress integration in this PR.
      const bare=suffix.slice(1),known=bare?[...base,[bare,side.root+"/"+b.slug+suffix] as Crumb]:base;
      assert.deepEqual(libraryRoad(path),known);const supplied=await page(path,{way:libraryRoad(path)},fill.html);
      checked(supplied.crumbs,l,known,path);fallback++;
      assert.equal(result.html.split("<body>")[1],supplied.html.split("<body>")[1],path+" body altered by metadata");
      if(id==="bg"||id==="bvlife")samples.push({l,path,html:result.html,crumbs:result.crumbs});
    }
  }
}
for(const p of ["/prabhupada-books/search","/ru/prabhupada-books/notes","/acharya-books/works","/prabhupada-books/unknown-book","/prabhupada-books/caitanya-caritamrta/antya/20/12","/hi/prabhupada-books"]){assert.equal(libraryRoad(p),undefined,p);negative++;}
console.log({fallback,actual,negative});
if(process.env.ROAD_FIXTURE)await Bun.write(process.env.ROAD_FIXTURE,JSON.stringify(samples));

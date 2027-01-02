/** bun tools/library/catalog-subject-test.ts — only catalog metadata and neutral controls. */
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import ts from "typescript";
import primary from "../../apps/web/src/library/catalog.json";
import acharya from "../../apps/web/src/library/acharya/catalog.json";
import primaryReady from "../../apps/web/src/library/ready.json";
import acharyaReady from "../../apps/web/src/library/acharya/ready.json";
import works from "../../apps/web/src/library/acharya/works.json";
import {subjectField, type CatalogSubject, type CatalogWaiting} from "../../apps/web/src/library/catalog-schema";
import {libSides, type LibBook} from "../../apps/web/src/library/server";
import {libraryAuthorPath} from "../../apps/web/src/library/author-link";
import {sitePage} from "../../apps/web/src/dhama/pages";
import {personaAt} from "../../apps/web/src/dhama/persons/address";

const waiting: CatalogWaiting[][] = [primary.waiting,acharya.waiting];
const books: LibBook[][] = libSides.map(s=>s.books);
const rows = [...books.flat(),...waiting.flat()];
const explicit=rows.filter(r=>Object.prototype.hasOwnProperty.call(r,"subjectSlug"));
assert.equal(explicit.length,1);
const target=waiting[1].find(w=>w.title.en==="Rai Ramananda"&&w.year==="1932")!;
assert.equal(target.subjectSlug,"ramananda-ray");
assert.deepEqual(explicit,[target]);
assert.equal(sitePage(target.subjectSlug!)?.kind,"person");
for(const l of ["en","ru"] as const){
  const path=(l==="ru"?"/ru":"")+"/"+target.subjectSlug;
  const hit=personaAt(path);
  assert.equal(hit?.kind,"page");
  if(hit?.kind==="page"){assert.equal(hit.head.slug,target.subjectSlug);assert.equal(hit.lang,l);}
}
const work=works.works.find(w=>w.id==="rai-ramananda")!;
assert.equal(work.title.en,target.title.en);assert.equal(work.title.ru,target.title.ru);
assert.equal(work.year,target.year);assert.equal(work.by,"bst");assert.equal(work.open,false);
assert.equal(work.href,"/acharya-books/works/rai-ramananda");
for(const ready of [primaryReady,acharyaReady])for(const l of ["en","ru"] as const)
  assert(!Object.prototype.hasOwnProperty.call(ready[l],"rai-ramananda"));
// Author and subject are independent. Every current readable catalog row
// has an established author; none is a biography with a confirmed subject slug.
let authors=0;
for(const side of libSides) for(const book of side.books) for(const l of ["en","ru"] as const){
  assert(libraryAuthorPath(side,book,l));
  assert.deepEqual(subjectField(book),{});authors++;
}
assert(!rows.some(r=>r.subjectSlug==="srila-prabhupada")); // SPL is not in these two catalogs.
assert.deepEqual(subjectField({subjectSlug:"ramananda-ray"}),{subjectSlug:"ramananda-ray"});
assert.deepEqual(subjectField(Object.freeze({by:"bst"}) as unknown as CatalogSubject),{});
const snapshot=JSON.stringify(rows);
// Execute the actual waiting projection without loading the rest of the app.
const s=readFileSync(new URL("../../apps/web/src/library/shell.ts",import.meta.url),"utf8");
const start=s.indexOf("export const waiting ="),end=s.indexOf("/** Книги, которые пока",start);
assert(start>=0&&end>start);
const js=ts.transpileModule(s.slice(start,end),{compilerOptions:{target:ts.ScriptTarget.ES2020,module:ts.ModuleKind.CommonJS}}).outputText;
const project=new Function("FACTS","READY","catalog","LANG","subjectField","exports",js+";return exports.waiting();");
let projections=0;
for(let i=0;i<2;i++)for(const l of ["en","ru"] as const){
  const catalog=i===0?primary:acharya,ready=i===0?primaryReady:acharyaReady;
  const result=project(books[i],ready,catalog,l,subjectField,{});
  const expected=[...books[i].filter(b=>!Object.prototype.hasOwnProperty.call(ready.en,b.id)&&!Object.prototype.hasOwnProperty.call(ready.ru,b.id)).map(b=>({title:b.title[l],year:b.year?.[l].split(",")[0]})),
    ...catalog.waiting.map(w=>({title:w.title[l],year:w.year,...(("subjectSlug" in w)?{subjectSlug:w.subjectSlug}:{})}))];
  assert.deepEqual(result,expected);
  assert.equal(result.filter((w:CatalogSubject)=>w.subjectSlug!==undefined).length,i);
  projections++;
}
assert.equal(JSON.stringify(rows),snapshot);
console.log({bookRows:books.map(b=>b.length),waitingRows:waiting.map(w=>w.length),confirmedSubjects:explicit.length,authorOnlyControls:authors,waitingProjections:projections});

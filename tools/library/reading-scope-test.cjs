// Only synthetic records in a fake storage; no account, browser or network.
const assert=require("node:assert/strict"),vm=require("node:vm"),path=require("node:path");
const {buildSync}=require("esbuild");
const root=path.resolve(__dirname,"../..");
const js=buildSync({stdin:{contents:'export * from "./apps/web/src/reading"; export * from "./apps/web/src/library/readingScope";',resolveDir:root,loader:"ts"},absWorkingDir:root,bundle:true,platform:"node",format:"cjs",write:false,define:{"import.meta.env.VITE_API_BASE":"undefined"}}).outputFiles[0].text;
const mem=new Map(),reads=[],writes=[];
const storage={getItem:k=>{reads.push(k);return mem.get(k)??null},setItem:(k,v)=>{writes.push(k);mem.set(k,v)},removeItem:k=>mem.delete(k)};
function load(prefix,rev="1111111111",textLang=prefix.startsWith("/ru/")?"ru":"en"){
 const m={exports:{}},c={module:m,exports:m.exports,window:{location:{pathname:prefix},localStorage:storage,dispatchEvent(){}},Event:class{},localStorage:storage,
 __LIBAPI:rev? p=>p==="/books/bg/toc"?"/media/library/app/bg/"+textLang+"/"+rev+"/toc.json":null:()=>null};
 vm.runInNewContext(js,c);return m.exports;
}
const legacy='{"bg":{"ref":"OLD","posFrac":0.99}}';
mem.set("mdb:iol:reading:v2",legacy);mem.set("mdb:iol:chapter-anchor:v1:ru:bg","old anchor");
const ru=load("/ru/prabhupada-books"),en=load("/prabhupada-books"),otherRev=load("/ru/prabhupada-books","2222222222"),otherShelf=load("/ru/acharya-books"),missing=load("/ru/prabhupada-books",null);
const open=(r,ref,base,idx=1)=>r.noteOpen({work:"bg",ref,label:ref,href:base+"/fixture/"+ref,kind:"chapter",idx,total:3,weight:10,totalWeight:30});
const set=(r,ref,frac)=>r.notePosition({work:"bg",ref,frac});
const ruBase="/ru/prabhupada-books",enBase="/prabhupada-books";
assert.equal(ru.getReading("bg"),null);assert.equal(en.getReading("bg"),null);
const a=ru.readingNamespace("prabhupada","ru",{kind:"profile",id:"A"}),b=ru.readingNamespace("prabhupada","ru",{kind:"profile",id:"B"});
assert.notEqual(a,b);assert.notEqual(a,ru.libraryReadingNamespace());mem.set(a,'{"synthetic":"private A"}');mem.set(b,'{"synthetic":"private B"}');
open(ru,"2",ruBase);set(ru,"2",.42);ru.noteProgress({work:"bg",idx:1,frac:.65,weight:10,total:3,totalWeight:30});
open(ru,"3",ruBase,2);set(ru,"3",.18);
assert.equal(ru.getReading("bg").ref,"3");assert.equal(ru.getReadingPosition("bg","2"),.42);assert.equal(ru.getReadingPosition("bg","3"),.18);
set(ru,"2",.99);assert.equal(ru.getReadingPosition("bg","2"),.42); // inactive layer
open(ru,"2",ruBase);assert.equal(ru.getReading("bg").posFrac,.42);assert.equal(ru.getReading("bg").chapters[1].frac,.65);
set(ru,"2",.004);assert.equal(ru.getReadingPosition("bg","2"),.004);set(ru,"2",0);assert.equal(ru.getReadingPosition("bg","2"),0);set(ru,"2",.42);
assert.equal(en.getReading("bg"),null);open(en,"2",enBase);assert.equal(en.getReadingPosition("bg","2"),null);set(en,"2",.15);
assert.equal(en.getReading("bg").posFrac,.15);assert.equal(ru.getReading("bg").posFrac,.42);
assert.equal(otherRev.getReading("bg"),null);assert.equal(otherShelf.getReading("bg"),null);
open(otherRev,"2",ruBase);set(otherRev,"2",.11);assert.equal(ru.getReadingPosition("bg","2"),.42);
assert.equal(otherRev.recentReadings().length,1);assert.equal(ru.recentReadings().length,1);
open(otherShelf,"2","/ru/acharya-books");set(otherShelf,"2",.21);assert.equal(ru.getReadingPosition("bg","2"),.42);
const before=writes.length;open(missing,"2",ruBase);missing.noteProgress({work:"bg",idx:1,frac:.99});assert.equal(writes.length,before);
open(ru,"fake","/prabhupada-books");assert.equal(ru.getReading("bg").ref,"2");assert.equal(ru.getReadingPosition("bg","fake"),null);
assert.notEqual(ru.readingAnchorKey("chapter-anchor","bg","2"),ru.readingAnchorKey("chapter-anchor","bg","3"));
assert.notEqual(ru.readingAnchorKey("chapter-anchor","bg","2"),en.readingAnchorKey("chapter-anchor","bg","2"));
assert.notEqual(ru.readingAnchorKey("chapter-anchor","bg","2"),otherRev.readingAnchorKey("chapter-anchor","bg","2"));
assert.notEqual(ru.readingAnchorKey("chapter-anchor","bg","2"),otherShelf.readingAnchorKey("chapter-anchor","bg","2"));
assert.equal(mem.get("mdb:iol:reading:v2"),legacy);assert.equal(mem.get("mdb:iol:chapter-anchor:v1:ru:bg"),"old anchor");
assert.ok(!reads.includes("mdb:iol:reading:v2")&&!reads.includes(a)&&!reads.includes(b));assert.ok(!writes.includes("mdb:iol:reading:v2")&&!writes.includes(a)&&!writes.includes(b));
otherRev.forgetReading("bg");assert.equal(otherRev.getReading("bg"),null);assert.equal(ru.getReadingPosition("bg","2"),.42);
const app=load("/book/bg/2",null);open(app,"2","/book");set(app,"2",.32);assert.equal(app.getReading("bg").posFrac,.32);
assert.ok(mem.has("iol:reading:v2"));assert.ok(!("refPositions" in app.getReading("bg")));
console.log("reading scope: all synthetic assertions passed", { reads:reads.length,writes:writes.length });

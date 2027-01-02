const fs=require("node:fs"), path=require("node:path"), assert=require("node:assert/strict"), ts=require("typescript");
const root=path.join(__dirname,"../../apps/web/src/library"), read=p=>fs.readFileSync(path.join(root,p),"utf8");
const source=read("acharya/works.ts"), WORKS=JSON.parse(read("acharya/works.json")).works;
const catalog=JSON.parse(read("acharya/catalog.json")), ready=JSON.parse(read("acharya/ready.json"));
const ids=[...source.slice(source.indexOf("export const KINDS"),source.indexOf("const LANGS")).matchAll(/\["([a-z]+)", \{/g)].map(x=>x[1]);
const authors=[...source.slice(source.indexOf("const ACHARYAS"),source.indexOf("const shareOf")).matchAll(/^  ([a-z]+): \{/gm)].map(x=>x[1]);
const KINDS=ids.map(id=>[id,{},Object.fromEntries(["ru","en","hi","bn"].map(l=>[l,id]))]);
const ACHARYAS=Object.fromEntries(authors.map(by=>[by,{slug:by,name:Object.fromEntries(["ru","en","hi","bn"].map(l=>[l,by]))}]));
const PARENTS=new Set(WORKS.filter(w=>w.text&&w.in).map(w=>w.in));
const page=w=>"/acharya-books/works/"+w.id, nearest=(l,p)=>(l==="en"?"":"/"+l)+p;
const placeAt=p=>{const m=/^(\/ru)?\/acharya-books\/([^/]+)(?:\/(.*))?$/.exec(p);if(!m)return null;
  return {lang:m[1]?"ru":"en",book:catalog.books.find(b=>b.slug===m[2]),side:{ready},tail:m[3]?.split("/")??[]};};
const isOpen=(l,slug)=>l==="ru"||l==="en"; // langs.ts explicitly opens the RU/EN library.
const words=Object.fromEntries(["ru","en","hi","bn"].map(l=>[l,l])), UI={all:words,find:words,about:words,none:words};
const row=(l,w)=>'<li data-id="'+w.id+'" data-href="'+nearest(l,w.href)+'"></li>', place=w=>w.end?1000:w.ord??0;
const code=source.slice(source.indexOf("function indexReadable"),source.indexOf("/** Текст, который стоит на самой странице"));
const fn=Function("WORKS","PARENTS","page","isOpen","placeAt","nearest","KINDS","ACHARYAS","UI","HEADS","esc","glue","place","row",ts.transpile(code,{target:ts.ScriptTarget.ES2020})+"\nreturn {index,indexReadable};");
const {index,indexReadable}=fn(WORKS,PARENTS,page,isOpen,placeAt,nearest,KINDS,ACHARYAS,UI,[],s=>s,s=>s,place,row);
const baseline=WORKS.filter(w=>w.kind!=="chapter");
assert.equal(new Set(baseline.map(w=>w.id)).size,baseline.length);
for(const l of ["ru","en","hi","bn"]){
  const html=index(l), actual=[...html.matchAll(/<li data-id="([^"]+)" data-href="([^"]+)"/g)].map(x=>[x[1],x[2]]);
  assert.deepEqual(actual.sort(),baseline.map(w=>[w.id,nearest(l,w.href)]).sort());
  const groups=[...html.matchAll(/<summary>(.*?)<span>(\d+)<\/span><\/summary><ol class="list">(.*?)<\/ol><\/details>/g)];
  let open=0,closed=0;
  for(const g of groups){const rows=[...g[3].matchAll(/data-id="([^"]+)"/g)].map(x=>WORKS.find(w=>w.id===x[1]));assert.equal(rows.length,+g[2]);if(l==="ru"||l==="en"){
    const isClosed=/^(Только сведения о трудах|Catalogue records without text)$/.test(g[1]);
    assert(rows.every(w=>indexReadable(w,l)!==isClosed));if(isClosed)closed+=rows.length;else open+=rows.length;
  }}
  if(l==="ru"||l==="en"){assert.equal(open+closed,baseline.length);assert(open>0&&closed>0);console.log(l,open,closed);}
  else assert(!html.includes("Catalogue records without text")&&!html.includes("Только сведения о трудах"));
}
console.log("4/4 index partitions: all "+baseline.length+" IDs and hrefs preserved per language");

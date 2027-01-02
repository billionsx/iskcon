const assert=require("node:assert/strict"), fs=require("node:fs"), path=require("node:path");
const root=path.join(__dirname,"../../apps/web/src");
const read=p=>fs.readFileSync(path.join(root,p),"utf8");
const source=read("library/LibShelf.tsx"), search=read("library/search.ts"), catalog=read("books.ts");
const plain=Function("return "+search.match(/^export const plain = (.*);$/m)[1].replace("(s: string): string","(s)"))();
const flat=Function("plain","return "+source.match(/^const flat = (.*);$/m)[1].replace("(s: string)","(s)"))(plain);
const items=[...catalog.matchAll(/\{ id: "([^"]+)"[^\n]*?also: "([^"]+)"[^\n]*?\}/g)].map(x=>({id:x[1],also:x[2]}));
const check=source.match(/\.filter\(\(x\) => !w \|\| (.*)\);/)[1];
const sp=JSON.parse(read("library/catalog.json")), ready=JSON.parse(read("library/ready.json"));
const facts=x=>sp.books.find(b=>b.id===x);
const BOOKS=Object.fromEntries(sp.books.map(b=>[b.id,b.title.en]));
const bookFullTitle=x=>x;
const matches=Function("flat","LIBRARY","BOOKS","facts","bookFullTitle","x","w","return "+check);
let n=0;
for(const [id,q] of [["bg","Bhagavadgita"],["cc","Chaitanya"],["owk","Krishna"],["tlc","Chaitanya"]]){
  const exact=items.filter(x=>x.id===id);assert.equal(exact.length,1);
  for(const lang of ["en","ru"]) if(ready[lang][id]) {
    assert(matches(flat,items,BOOKS,facts,bookFullTitle,id,flat(q)));
    assert(!matches(flat,items.filter(x=>x.id!==id),BOOKS,facts,bookFullTitle,id,flat(q)));n++;
  }
}
assert.equal(n,7);
assert(!matches(flat,items,BOOKS,facts,bookFullTitle,"bg","theology"));
assert(!matches(flat,items,BOOKS,facts,bookFullTitle,"bg","chaitanya"));
assert(matches(flat,items,BOOKS,facts,bookFullTitle,"bg","bhagavad gita"));
console.log("10/10 registered-alias and title controls");

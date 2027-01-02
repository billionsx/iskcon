const fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict");
const root=path.join(__dirname,"../../"),read=p=>fs.readFileSync(path.join(root,p),"utf8");
const at="apps/web/src/library/acharya/", works=read(at+"works.ts"), names=read("docs/dhama/names.md");
const authors={bvt:["Śrīla Bhaktivinoda Ṭhākura","Шрила Бхактивинода Тхакур"],bst:["Śrīla Bhaktisiddhānta Sarasvatī Ṭhākura Prabhupāda","Шрила Бхактисиддханта Сарасвати Тхакур Прабхупада"],gkdb:["Śrīla Gaurakiśora dāsa Bābājī Mahārāja","Шрила Гаура Кишора дас Бабаджи Махарадж"],jdb:["Śrīla Jagannātha dāsa Bābājī Mahārāja","Шрила Джаганнатха дас Бабаджи Махарадж"]};
const catalog=JSON.parse(read(at+"catalog.json")),shelf=JSON.parse(read(at+"shelf.json")),records=JSON.parse(read(at+"works.json")).works, explanations=JSON.parse(read(at+"explanations.ru-en.json"));
for(const [id,[en,ru]] of Object.entries(authors)){
 assert(names.includes("| "+en+" | "+ru+" |"));
 assert(works.includes(id+': { name: { en: "'+en+'", ru: "'+ru+'"'));
 if(catalog.authors[id])assert.deepEqual(catalog.authors[id],{en,ru});
}
assert(records.every(x=>Object.hasOwn(authors,x.by)));
const map=new Map(records.map(x=>[x.id,x]));
for(const x of catalog.books){assert(Object.hasOwn(authors,x.by));assert(x.about?.ru&&x.about?.en);}
for(const x of shelf){
 const r=map.get(x.id);assert(r&&r.by===x.by&&Object.hasOwn(authors,x.by));
 assert((r.about?.ru??explanations[x.id]?.ru)&&(r.about?.en??explanations[x.id]?.en));
}
const editions=records.filter(x=>x.kind==="edition");
assert(editions.every(x=>!x.author&&!x.authorName));
console.log("4 canonical names; "+(catalog.books.length+shelf.length)+" book/shelf records have verified by and bilingual description; "+editions.length+" edition records not assigned an unverified author");

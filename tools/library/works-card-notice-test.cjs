const fs=require("node:fs"), path=require("node:path"), ts=require("typescript"), assert=require("node:assert/strict");
const root=path.join(__dirname,"../../apps/web/src/library/acharya"), read=p=>fs.readFileSync(path.join(root,p),"utf8");
const src=read("works.ts"), WORKS=JSON.parse(read("works.json")).works;
const start=src.indexOf("function cardNotice"), end=src.indexOf("\nfunction ",src.indexOf("function one(",start)+15);
const code=src.slice(start,end);
const original=code.slice(code.indexOf("function one(")).replace(/^  const notice = .*\n/m,"")
 .replace('notice !== null ? `<p class="soon">\${glue(notice)}</p>` : ""','`<p class="soon">\${glue(journalAvailability(w, l, own) || (w.note ? saidOf(w.note, l) : UI.soon[l]))}</p>`');
assert.notEqual(original,code.slice(code.indexOf("function one(")));
const langs=["ru","en","hi","bn"], BY_ID=new Map(WORKS.map(w=>[w.id,w])), kids=id=>WORKS.filter(w=>w.in===id);
const label=x=>Object.fromEntries(langs.map(l=>[l,x+"-"+l])), UI=new Proxy({}, {get:(o,k)=>o[k]??(o[k]=label(String(k)))});
const ACHARYAS=Object.fromEntries([...new Set(WORKS.map(w=>w.by))].map(b=>[b,{slug:b,name:label(b)}]));
const KINDS=[...new Set(WORKS.map(w=>w.kind))].map(k=>[k,label(k),label(k)]), LANGS=new Proxy({}, {get:(o,k)=>label(k)});
const page=w=>"/acharya-books/works/"+w.id, go=(l,p)=>(l==="en"?"":"/"+l)+p, saidOf=(v,l)=>v[l]??v.en;
const funcs={ROOT:"/acharya-books/works",ACHARYAS,BY_ID,kids,KINDS,LANGS,UI,page,go,nearest:go,saidOf,
  isPart:w=>w.kind==="chapter",titleOf:(w,l)=>saidOf(w.title,l),aboutOf:(w,l)=>w.about&&saidOf(w.about,l),
  esc:s=>String(s).replace(/&/g,"&amp;").replace(/</g,"&lt;"),glue:s=>String(s),live:()=>true,
  secondTitleLang:()=>"en",worksAt:()=>({page:{open:true}}),harmonistChapter:()=>"",
  journalAvailability:(w,l)=>["sri-sajjana-tosani","the-harmonist-shree-sajjanatoshani"].includes(w.id)&&!w.open?"partial journal "+l:"",
  row:(l,w)=>'<li><a href="'+go(l,w.href)+'">'+w.id+'</a></li>'};
const compile=body=>Function(...Object.keys(funcs),ts.transpile(body,{target:ts.ScriptTarget.ES2020})+"\nreturn one;")(...Object.values(funcs));
const old=compile(original), current=compile(code);let changed=0, count=0;
for(const w of WORKS)for(const l of langs){
 const a=old(w,l,""), b=current(w,l,"");count++;
 const removed=(l==="ru"||l==="en")&&!w.open&&!w.text&&w.note&&(
  w.note.ru==="Текст не найден."&&w.note.en==="The text has not been found."||
  w.note.ru==="Здесь собраны сведения об этом труде."&&w.note.en==="Details of the work are gathered here.");
 if(removed){assert(a.includes('<p class="soon">'+w.note[l]+'</p>'));assert.equal(b,a.replace('<p class="soon">'+w.note[l]+'</p>',""));assert(!b.includes('<p class="soon"></p>'));changed++;}
 else assert.equal(a,b,w.id+" "+l);
}
assert.equal(changed,52);
console.log(count+" card controls; "+changed+" exact placeholders removed, all other markup and links unchanged");

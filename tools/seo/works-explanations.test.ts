/** bun tools/seo/works-explanations.test.ts — catalogue metadata only. */
import assert from "node:assert/strict";
import {WORKS,worksAt,worksHtml,workDescription,type Text} from "../../apps/web/src/library/acharya/works";
import explanations from "../../apps/web/src/library/acharya/explanations.ru-en.json";

const expected=WORKS.filter(w=>!w.about?.en||!w.about?.ru), keys=Object.keys(explanations), rows=explanations as Record<string,{en:string;ru:string;scope:string;sources:string[]}>;
// 246 песен сборников стоят без пояснения: «песня № 19 в оглавлении» читателю ничего не говорит. Своё пояснение появится по тексту песни.
const songs=expected.filter(w=>!explanations[w.id as keyof typeof explanations]);assert.equal(expected.length,303);assert.equal(keys.length,57);assert.equal(songs.length,246);assert(keys.every(k=>expected.some(w=>w.id===k)));
const kinds=new Map<string,number>();for(const id of keys){const x=rows[id];
  assert(x.en.trim()&&x.ru.trim()&&!/[А-Яа-яЁё]/.test(x.en)&&/[А-Яа-яЁё]/.test(x.ru),id);
  assert(x.sources.length>0&&x.sources.every(s=>s.length>0),id);
  kinds.set(x.scope,(kinds.get(x.scope)??0)+1);
}
assert.equal(kinds.get("collection"),undefined);assert.equal(kinds.get("title-and-scripture"),26);
assert.equal(kinds.get("source"),9);assert.equal(kinds.get("bibliographic"),22);
const neutral:Text[]=[{prose:["Neutral fixture."],source:{en:"Neutral source",ru:"Нейтральный источник"}},{bn:["Neutral text"],iast:["Neutral reading"],ru:["Нейтральный перевод"],to:{en:{v:["Neutral translation"]}}}];
let pages=0,checks=0,localeControls=0;
for(const l of ["en","ru"] as const){
  const notes=new Set<string>(),meta=new Map<string,string>();
  for(const w of WORKS){
    const path=(l==="ru"?"/ru":"")+"/acharya-books/works/"+w.id,p=worksAt(path)?.page;assert(p,path);
    const y=workDescription(p,null), prior=meta.get(y);
    if(prior&&(rows[w.id]||rows[prior]))assert.fail("New description collision "+w.id+" / "+prior);
    meta.set(y,w.id);
    const x=rows[w.id];if(!x)continue;
    assert(!notes.has(x[l]),path);notes.add(x[l]);
    assert.equal(p.description,x[l]);assert(/<p class="about">/.test(worksHtml(p)),path);
    for(const t of [null,...neutral]){
      const desc=workDescription(p,t);
      assert(desc.length>=120&&desc.length<=160,path+" length "+desc.length);
      assert(desc.includes(x[l].replace(/[.!?…»]$/,"")),path+" explanation lost");
      checks++;
    }
    pages++;
  }
}
for(const l of ["hi","bn"] as const)for(const w of expected){
  const p=worksAt("/"+l+"/acharya-books/works/"+w.id)?.page;assert(p,w.id);
  assert(!worksHtml(p).includes('<p class="about">'),w.id+" unexpected RU/EN note on "+l);
  localeControls++;
}
assert.equal(pages,114);assert.equal(checks,342);assert.equal(localeControls,606);
console.log({pages,checks,localeControls});

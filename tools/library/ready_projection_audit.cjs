#!/usr/bin/env node
// Read-only audit of an EXISTING ready projection. No corpus, network, R2 or legal checks.
// A match verifies ready metadata, not input snapshot, actual content, edition or rights.
// Usage: node ready_projection_audit.cjs EXPECTED_READY OBSERVED_READY LASTMOD
//        node ready_projection_audit.cjs EXPECTED_READY --self-test LASTMOD
'use strict';
function verify(expected, observed, revisions) {
 const issues=[];
 const fields=['rev','words','verses','chapters','parts','prose','soon'];
 if(!expected||!observed||!revisions||typeof observed!=='object'||Array.isArray(observed))return ['invalid projection'];
 const langs=new Set([...Object.keys(expected),...Object.keys(observed)]);
 for(const lang of langs){
  const ex=expected[lang]||{}, got=observed[lang]||{};
  if(!['en','ru'].includes(lang)){issues.push('unexpected language '+lang);continue}
  if(!Object.hasOwn(expected,lang)||!Object.hasOwn(observed,lang)||typeof got!=='object'||Array.isArray(got)||got===null){issues.push('missing/invalid language '+lang);continue}
  for(const id of new Set([...Object.keys(ex),...Object.keys(got)])){
   const e=ex[id],m=got[id],prefix=lang+'/'+id;
   if(!e){issues.push(prefix+': unexpected');continue}
   if(!m||typeof m!=='object'||Array.isArray(m)){issues.push(prefix+': missing/invalid');continue}
   for(const field of fields){
    if(Object.hasOwn(e,field)!==Object.hasOwn(m,field)||e[field]!==m[field])issues.push(prefix+': '+field+' differs');
   }
   for(const field of Object.keys(m))if(!fields.includes(field))issues.push(prefix+': unexpected field '+field);
   if(typeof m.rev!=='string'||!/^([a-f0-9]{10})$/.test(m.rev)){issues.push(prefix+': invalid rev');continue}
   if(!/^\d{4}-\d{2}-\d{2}$/.test(revisions[prefix+'/'+m.rev]||''))issues.push(prefix+': first-seen date missing');
  }
 }
 return issues;
}
function selfTest(expected,revisions){
 const clone=()=>JSON.parse(JSON.stringify(expected));
 let good=0,total=0;
 const cases=[
  ['exact',()=>{},true],['missing id',x=>delete x.ru.bg],['wrong revision',x=>x.ru.bg.rev=x.en.bg.rev],
  ['wrong language',x=>{x.en.bg=x.ru.bg;delete x.ru.bg}],['wrong count',x=>x.en.bg.chapters++],
  ['missing partial flag',x=>delete x.en.cc.soon],['wrong prose flag',x=>delete x.ru.nod.prose],
  ['unknown extra',x=>x.ru.__synthetic=x.ru.bg],['missing word count',x=>delete x.en.cc.words],
  ['unsupported edition',x=>x.en.bg.edition='fictive'],['missing entire language',x=>delete x.ru],
  ['invalid rev',x=>x.ru.bg.rev='notsha']
 ];
 for(const [name,mut,ok] of cases){const o=clone();mut(o);const pass=(verify(expected,o,revisions).length===0)===Boolean(ok);total++;good+=Number(pass);if(!pass)throw Error(name)}
 const d={...revisions};delete d['en/cc/'+expected.en.cc.rev];total++;
 const errors=verify(expected,clone(),d);if(errors.length!==1||!errors[0].includes('first-seen date missing'))throw Error('missing current date');
 good++;return {good,total};
}
if(require.main===module){
 try{
  const fs=require('node:fs'),[expectedFile,observedFile,lastmodFile]=process.argv.slice(2);
  if(process.argv.length!==5)throw Error('expected 3 arguments: EXPECTED_READY OBSERVED_READY|--self-test LASTMOD');
  const read=f=>JSON.parse(fs.readFileSync(f,'utf8'));
  const expected=read(expectedFile),revisions=read(lastmodFile).revisions;
  if(observedFile==='--self-test'){console.log(JSON.stringify(selfTest(expected,revisions)));} 
  else{const errs=verify(expected,read(observedFile),revisions);console.log(JSON.stringify({mismatches:errs.length,errors:errs},null,2));if(errs.length)process.exitCode=1;}
 }catch(e){console.error(String(e));process.exitCode=1;}
}
module.exports={verify,selfTest};

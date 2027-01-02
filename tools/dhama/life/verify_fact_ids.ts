/** Offline migration proof using both exact compiler versions and the existing landing packer.
 * Usage: bun tools/dhama/life/verify_fact_ids.ts <before-repo-root> <after-repo-root>
 */
import assert from "node:assert/strict";
import {createHash} from "node:crypto";
import {readFileSync,readdirSync} from "node:fs";
import {join,resolve} from "node:path";
import {pathToFileURL} from "node:url";
const [before,after]=process.argv.slice(2).map(x=>resolve(x));
if(!before||!after)throw Error("Pass both repository roots");
const dhama=(root:string)=>join(root,"apps/web/src/dhama");
const h=(s:string)=>createHash("sha256").update(s).digest("hex");
async function manifest(root:string){
  const d=dhama(root),lib=await import(pathToFileURL(join(d,"events/compile.ts")).href);
  const x=lib.loadPublicSource(d),records=createHash("sha256");
  for(const e of x.events)records.update(JSON.stringify(e)+"\n");
  const files=createHash("sha256");let count=0;
  for(const [path,json] of lib.eventFiles(d)){files.update(path+"\n"+json+"\n");count++;}
  return {events:x.events.length,records:records.digest("hex"),files:files.digest("hex"),count,stats:x.stats};
}
const left=await manifest(before),right=await manifest(after);
assert.deepEqual(left,right);
console.log("Event records and every derived file are byte-identical",left.events,left.count,left.records,left.files);
function packed(root:string){
 const d=dhama(root),folder=join(d,"persons/content/prabhupada/life");
 const source=readFileSync(join(d,"persons/blocks/prabhupada.ts"),"utf8");
 // Execute the unmodified production packer, not a second interpretation of its logic.
 const start=source.indexOf("type Fact = "),end=source.indexOf("let photoPath",start);
 if(start<0||end<0)throw Error("Production packer changed; review this proof");
 const code=source.slice(start,end)+`\nreturn (rows,translations)=>{life=rows;lives={ru:life,en:life,hi:told("hi",translations.hi),bn:told("bn",translations.bn)};return ["ru","en","hi","bn"].map(l=>packed(l));};`;
 const pack=new Function(new Bun.Transpiler({loader:"ts"}).transformSync(code))();
 const rows=Object.fromEntries(readdirSync(folder).sort().filter(f=>/^\d{4}\.json$/.test(f)).map(f=>[f.slice(0,4),JSON.parse(readFileSync(join(folder,f),"utf8"))]));
 const words=Object.fromEntries(["hi","bn"].map(l=>[l,JSON.parse(readFileSync(join(folder,"..","life-words",l+".json"),"utf8"))]));
 return {source:h(source),hashes:pack(rows,words).map(h)};
}
const a=packed(before),b=packed(after);assert.deepEqual(a,b);
console.log("Unchanged landing packer outputs RU/EN/HI/BN",a.hashes);

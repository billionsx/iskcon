/** Called by the site build with its own hashed client module; writes only public search metadata and HTML. */
import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { siteSearchIndex, type SearchLang } from "./index";
import { searchPage } from "./view";
const text=(path:string)=>readFileSync(new URL(path,import.meta.url),"utf8");
const named=(kind:string,content:string)=>`assets/search-${createHash("sha256").update(content).digest("hex").slice(0,16)}.${kind}`;
export function buildSearch(out:string,client:string){
 if(!/^\/assets\/[\w.-]+\.js$/.test(client))throw new Error("Expected the built search client module URL");
 const put=(path:string,value:string)=>{const file=join(out,path);mkdirSync(dirname(file),{recursive:true});writeFileSync(file,value);return "/"+path;};
 const css=text("../standard.css")+"\n"+text("../menu/menu.css")+"\n"+text("./search.css");
 const sheet=put(named("css",css),css);
 const menuJS=text("../menu/menu.client.js").replace(/^export /gm,"")+"\n"+text("./menu.js"),menu=put(named("js",menuJS),menuJS);
 const langs:readonly SearchLang[]=["ru","en"];
 for(const l of langs){
  const json=JSON.stringify(siteSearchIndex(l)),index=put(named("json",json),json);
  put(`search-pages/${l}.html`,searchPage(l,{css:sheet,client,index,menu}));
 }
}

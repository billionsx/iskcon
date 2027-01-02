import { createHash } from "node:crypto";
import { readFileSync,writeFileSync,mkdirSync } from "node:fs";
import { dirname,join } from "node:path";
import { gzipSync } from "node:zlib";
import { globalBar,localBar,footBar,type Menu } from "../menu/menu";
import { loadPublicSource } from "../events/compile";
import { dayUI,dayBuckets,escapeHtml,type DayLang } from "./day";

export function dayPage(l:DayLang,css:string,js:string,base:string):string{
 const u=dayUI[l],path=l==="ru"?"/ru/calendar":"/calendar";
 const menu:Menu={l,here:"calendar",name:u.title,title:u.title,tongues:{en:"/calendar",ru:"/ru/calendar"},places:[{label:u.solar,href:"#day-solar"},{label:u.lunar,href:"#day-lunar"}]};
 const esc=escapeHtml;
 return `<!doctype html><html lang="${l}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover"><title>${esc(u.title)}</title><meta name="description" content="${esc(u.description)}"><meta name="robots" content="noindex,nofollow,noarchive"><meta name="theme-color" content="#000000"><meta property="og:title" content="${esc(u.title)}"><meta property="og:description" content="${esc(u.description)}"><meta property="og:type" content="website"><link rel="stylesheet" href="${esc(css)}"></head><body class="dhs dd-page">
 ${globalBar(menu)}${localBar(menu)}
 <main id="calendar-day" data-base="${esc(base)}"><header class="dd-head"><h1 class="t-hero">${esc(u.title)}</h1><p>${esc(u.description)}</p></header>
 <form id="day-form" action="${path}" method="get"><label for="day-input">${esc(u.date)}<input id="day-input" name="date" type="date" required></label><button class="dd-button" type="submit">${esc(u.open)}</button></form>
 <p id="day-default" class="dd-note" hidden>${esc(u.dateDefault)}</p><p id="day-status" role="status" aria-live="polite"></p><button id="day-retry" class="dd-button" type="button" hidden>${esc(u.retry)}</button>
 <div id="day-results" hidden><section class="dd-section"><h2 id="day-heading" class="t-title"></h2></section>
 <section id="day-solar" class="dd-section"><h2 class="t-title2">${esc(u.solar)}</h2><p id="day-no-events" hidden>${esc(u.noEvents)}</p><section id="day-selected-section" class="dd-subsection" hidden><h3 class="t-sub">${esc(u.selected)}</h3><ul class="dd-list" id="day-selected"></ul></section><section id="day-other-section" class="dd-subsection" hidden><h3 class="t-sub">${esc(u.otherYears)}</h3><ul class="dd-list" id="day-other"></ul></section></section>
 <section id="day-lunar" class="dd-section"><h2 class="t-title2">${esc(u.lunar)}</h2><div class="dd-panel"><p id="day-lunar-text">${esc(u.lunarUnavailable)}</p><div id="day-hold" hidden><h3 class="t-sub">${esc(u.conflict)}</h3><ul id="day-disputes"></ul></div></div></section></div>
 </main><dialog id="day-dialog" aria-label="${esc(u.details)}"><button type="button" id="day-close">${esc(u.close)}</button><div id="day-dialog-content"></div></dialog>
 ${footBar(menu)}<script type="application/json" id="day-ui">${JSON.stringify(u).replace(/</g,"\\u003c")}</script><script src="${esc(js)}" defer></script></body></html>`;
}
export function build(root:string,out:string,controlsFile:string){
 const dhama=join(root,".."),data=loadPublicSource(dhama),controls=JSON.parse(readFileSync(controlsFile,"utf8"));
 const buckets=dayBuckets(data.events,controls.rows);
 const names:string[]=[];let maxRaw=0,maxGzip=0;
 const put=(f:string,s:string)=>{const path=join(out,f);mkdirSync(dirname(path),{recursive:true});writeFileSync(path,s);names.push(f);return "/"+f;};
 const text=(f:string)=>readFileSync(join(root,f),"utf8");
 const named=(n:string,ext:string,s:string)=>put("assets/"+n+"-"+createHash("sha256").update(s).digest("hex").slice(0,10)+"."+ext,s);
 const bare=(f:string)=>text(f).replace(/^export /gm,"");
 const css=named("calendar-day","css",text("../standard.css")+"\n"+text("../menu/menu.css")+"\n"+text("day.css")),js=named("calendar-day","js",bare("../menu/menu.client.js")+"\n"+text("day.client.js"));
 // Hash index across all buckets so the generated URLs are coherent for one release.
 const entries=[...buckets].map(([k,v])=>[k,JSON.stringify(v)] as const), rev=createHash("sha256").update(entries.map(x=>x[1]).join("\n")).digest("hex").slice(0,10),base="calendar-day-data/"+rev;
 for(const [md,json] of entries){maxRaw=Math.max(maxRaw,Buffer.byteLength(json));maxGzip=Math.max(maxGzip,gzipSync(json).length);put(base+"/"+md+".json",json);}
 if(maxRaw>30000)throw Error("Day bucket exceeds 30,000 bytes; review size before connecting");
 for(const l of ["ru","en"] as const)put("calendar-day-pages/"+l+".html",dayPage(l,css,js,"/"+base));
 return {files:names.length,buckets:buckets.size,maxRaw,maxGzip};
}
if(import.meta.main){const out=process.argv[2],controls=process.argv[3];if(!out||!controls)throw Error("Usage: bun day/build.ts <out> <historical-controls.json>");console.log(build(import.meta.dir,out,controls));}


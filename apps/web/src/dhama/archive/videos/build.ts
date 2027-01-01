import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { ORIGIN } from "../../../routes";
import { at } from "../../langs";
import { globalBar, localBar, nextBar, footBar, type Menu } from "../../menu/menu";
import { VIDEOS } from "./address";
import places from "./places.json";
import { videoYears } from "./year.js";
const fields = "title|speaker|about|date|date_to|precision|place|language|kind|topic|duration|moments|author|owner|owner_evidence|url|other_urls|quality|color|sound|license|open_for_public|notes".split("|");
const kinds: Record<string,[string,string]> = {lecture:["Lecture","Лекция"],compilation:["Compilation","Сборник"],other:["Other","Другое"],raw:["Archive footage","Архивная съёмка"],documentary:["Documentary","Документальный фильм"],festival:["Festival","Фестиваль"],conversation:["Conversation","Беседа"],arrival:["Arrival","Прибытие"],walk:["Walk","Прогулка"],kirtan:["Kirtan","Киртан"],tv:["Television","Телевидение"],installation:["Installation","Установление Божеств"]};
const words={
 en:{title:"Śrīla Prabhupāda Video Catalogue",short:"Video catalogue",intro:"Explore archival records by date, place and type. Playback is unavailable until rights are verified.",search:"Search titles, dates, places and types",placeFind:"Find a recorded place",year:"Year",kind:"Type",all:"All",unknown:"Unknown",reset:"Reset",apply:"Search",results:"Records",empty:"No matching records. Change your search or reset the filters.",next:"Next page",previous:"Previous page",details:"Record details",unavailable:"Playback unavailable",note:"Film titles are shown as recorded. Dates and locations remain provisional unless independently verified.",owner:"Rights holder",author:"Credited author",source:"Source domain",place:"Place",placeSource:"Place as recorded",date:"Date",duration:"Duration",back:"Back to results",rights:"Rights not verified. This is a bibliographic record, not a playable video.",notFound:"Record not found"},
 ru:{title:"Видеокаталог Шрилы Прабхупады",short:"Видеокаталог",intro:"Изучайте архивные записи по датам, местам и видам. Просмотр недоступен до подтверждения прав.",search:"Поиск по названиям, датам, местам и видам",placeFind:"Найти указанное место",year:"Год",kind:"Вид",all:"Все",unknown:"Неизвестно",reset:"Сбросить",apply:"Найти",results:"Записи",empty:"Ничего не найдено. Измените запрос или сбросьте фильтры.",next:"Следующая страница",previous:"Предыдущая страница",details:"Сведения о записи",unavailable:"Просмотр недоступен",note:"Названия фильмов приведены по исходной описи. Даты и места предварительные, если не подтверждены независимо.",owner:"Правообладатель",author:"Указанный автор",source:"Домен источника",place:"Место",placeSource:"Место в источнике",date:"Дата",duration:"Продолжительность",back:"К результатам",rights:"Права не подтверждены. Это библиографическая запись, а не видео для просмотра.",notFound:"Запись не найдена"}
};
type L=keyof typeof words;
const esc=(s: string)=>s.replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;").replace(/'/g,"&#39;");
const dictionary=places as Record<string,{ru:string;aliases:string[]}>;
export function catalog(root:string) {
 const [header,...lines]=readFileSync(join(root,"../../../../../../docs/chatgpt/video/catalog.psv"),"utf8").trimEnd().split(/\r?\n/);
 if(header!==fields.join("|"))throw Error("Unexpected video catalogue schema");
 const rows=lines.map(line=>{
  const parts=line.split("|");if(parts.length!==fields.length)throw Error("Invalid row");
  const x=Object.fromEntries(fields.map((k,i)=>[k,parts[i]]));
  if(!x.title||!kinds[x.kind]||x.owner!=="unknown"|| (x.place&&!dictionary[x.place]))throw Error("Unreviewed catalogue change");
  const d=dictionary[x.place];const id=createHash("sha256").update(x.title+"\0"+x.url).digest("hex").slice(0,20);
  // Strict allowlist: no media address or source URL included in emitted records.
  return {id,title:x.title,date:x.date,dateTo:x.date_to,kind:x.kind,place:x.place,ruPlace:d?.ru||"",placeAliases:d?[d.ru,...d.aliases,...(x.place.includes(", USA")?["United States","United States of America"]:[])]:[],author:x.author,duration:x.duration,source:new URL(x.url).hostname,availability:"unavailable" as const};
 });
 if(!rows.length||new Set(rows.map(x=>x.id)).size!==rows.length)throw Error("Empty or duplicate video catalogue");
 return rows.sort((a,b)=>b.date.localeCompare(a.date)||b.title.localeCompare(a.title));
}
type Row=ReturnType<typeof catalog>[number];
function render(l:L,rows:Row[],css:string,js:string){
 const u=words[l],lang=l==="ru"?1:0;
 const menu:Menu={l,here:VIDEOS,name:u.short,title:u.title,places:[{label:u.short,href:"#catalogue"}]};
 const date=(x:Row)=>x.date+(x.dateTo?" – "+x.dateTo:"");
 const card=(x:Row)=>`<li><a class="va-record" href="#record-${x.id}" data-record="${x.id}"><span class="t-card va-muted">${esc(kinds[x.kind][lang])} · ${esc(date(x)||u.unknown)}</span><h2 class="t-sub">${esc(x.title)}</h2><span class="t-body va-muted">${esc((lang?x.ruPlace:x.place)||u.unknown)}</span><span class="t-note va-status">${u.unavailable}</span></a></li>`;
 const options=(items:string[][])=>`<option value="">${u.all}</option>`+items.map(([v,label])=>`<option value="${esc(v)}">${esc(label)}</option>`).join("");
 const years=videoYears(rows);
 const url=at(l,VIDEOS);
 return `<!doctype html><html lang="${l}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><meta name="robots" content="noindex,nofollow"><title>${u.title} · Mahābhāva Dhāma</title><meta name="description" content="${u.intro}"><link rel="canonical" href="${ORIGIN+url}"><link rel="stylesheet" href="${css}"></head><body class="dhs va-page">${globalBar(menu)}${localBar(menu)}<main class="va-main" id="catalogue"><div class="va-listview"><header class="va-intro"><h1 class="t-hero">${u.title}</h1><p class="t-sub2">${u.intro}</p></header><section class="va-catalogue"><form class="va-form"><label class="t-body">${u.search}<input type="search" name="q" class="t-body"></label><label class="t-body">${u.placeFind}<input type="search" name="p" class="t-body"></label><div class="va-filters"><label class="t-body">${u.year}<select name="y" class="t-body">${options([...years.map(y=>[y,y]),["unknown",u.unknown]])}</select></label><label class="t-body">${u.kind}<select name="k" class="t-body">${options(Object.entries(kinds).map(([key,names])=>[key,names[lang]]))}</select></label><button type="submit" class="t-body va-action va-primary">${u.apply}</button><button type="reset" class="t-body va-action">${u.reset}</button></div></form><p class="t-title2 va-count" aria-live="polite">${u.results}: ${rows.length}</p><p class="t-note va-muted">${u.note}</p><ul class="va-grid">${rows.slice(0,10).map(card).join("")}</ul><p class="t-body va-empty" hidden>${u.empty}</p><nav class="va-pagination" aria-label="${u.results}"><button class="va-action t-body va-prev" type="button" disabled>${u.previous}</button><span class="t-body va-number">1 / ${Math.ceil(rows.length/10)}</span><button class="va-action t-body va-next" type="button">${u.next}</button></nav></section></div><section class="va-detail" hidden tabindex="-1"></section></main>${nextBar(menu)}${footBar(menu)}<script type="application/json" id="va-data">${JSON.stringify({rows,u,kinds,lang}).replace(/</g,"\\u003c")}</script><script src="${js}" defer></script></body></html>`;
}
export function build(root:string,out:string|null) {
 const rows=catalog(root);if(!out)return [];
 const put=(f:string,s:string)=>{const to=join(out,f);mkdirSync(dirname(to),{recursive:true});writeFileSync(to,s);return "/"+f;};
 const text=(f:string)=>readFileSync(join(root,f),"utf8");
 const named=(ext:string,s:string)=>put(`assets/videos-${createHash("sha256").update(s).digest("hex").slice(0,10)}.${ext}`,s);
 const css=named("css",["../../standard.css","../../menu/menu.css","videos.css"].map(text).join("\n"));
 const js=named("js",text("../../menu/menu.client.js").replace(/^export /gm,"")+"\n"+text("year.js").replace(/^export /gm,"")+"\n"+text("client.js")+"\nwireMenu(document.body);wireFoot(document.body);wireVideos();");
 return (["en","ru"] as const).map(l=>put(`video-pages/${l}.html`,render(l,rows,css,js)));
}
if((import.meta as unknown as {main?:boolean}).main)console.log(build(import.meta.dirname,process.argv[2]??null));

import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { url as siteURL } from "../../../routes";
import { at, twins } from "../../langs";
import { globalBar, localBar, footBar, type Menu } from "../../menu/menu";
import { PHOTOS } from "./address";
import placesData from "../../persons/places.json";
import { HEADS } from "../../persons/heads";
import { placeSheets, personSheets, personPages } from "../../persons/blocks/landing";
import type { Ctx } from "../../persons/kit";
import { compileCatalogue, captionFact, code, photoOf, type Caption, type Photo, type Roll } from "./catalogue";
const esc=(s:string)=>s.replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/"/g,"&quot;");
const json=(v:unknown)=>JSON.stringify(v).replace(/</g,"\\u003c");
const labels={
 en:{info:"Info",share:"Share",copied:"Link copied",shareError:"Could not copy the link.",zoom:"Zoom in",fit:"Show whole photo",title:"Śrīla Prabhupāda Photo Archive",description:"Archival photographs of Śrīla Prabhupāda.",search:"Year, place or caption",reset:"Reset",open:"View photograph",close:"Close",previous:"Previous photograph",next:"Next photograph",rights:"Rights: BBT",source:"Vanimedia",captionSource:"BBT caption",personMonth:"July",journalContext:"Archive group",journalSource:"BBT archive",eventSource:"Historical source",dateSource:"Date source",original:"Original scan",empty:"No photographs match. Reset your search.",result:"photographs",one:"photograph",loading:"Loading photograph…",unknownAddress:"Photograph not found.",previewError:"Preview unavailable",error:"Photograph unavailable. Try the original scan.",allYears:"All years",allPlaces:"All places",year:"Year",place:"Place",unknown:"Not recorded",loadError:"Archive data unavailable. Try again.",retry:"Retry",unknownYear:"Year not recorded",square:"Square",whole:"Entire photo",smaller:"Smaller thumbnails",larger:"Larger thumbnails",years:"Years",trips:"Trips",allPhotos:"All photos",filter:"Filter",done:"Done",author:"Photographer",allAuthors:"All photographers",unknownMonth:"Month not recorded",map:"Map",mapUnavailable:"Map unavailable. Try again.",placeUnavailable:"Location details unavailable. Try again.",mapLoading:"Loading map…",mapZoomIn:"Zoom in on map",mapZoomOut:"Zoom out on map",mapReset:"Show all locations",cities:"Cities",oneCity:"City",knownCity:"City known",noPlace:"Place not recorded",noCity:"City not confirmed",showMap:"Show on map",location:"Location",removeFilter:"Remove location filter",mapCredit:"City coordinates",mapLand:"Land geometry"},
 ru:{info:"Сведения",share:"Поделиться",copied:"Ссылка скопирована",shareError:"Не удалось скопировать ссылку.",zoom:"Увеличить",fit:"Весь снимок",title:"Фотоархив Шрилы Прабхупады",description:"Архивные фотографии Шрилы Прабхупады.",search:"Год, место или подпись",reset:"Сбросить",open:"Открыть фотографию",close:"Закрыть",previous:"Предыдущая фотография",next:"Следующая фотография",rights:"Правообладатель: BBT",source:"Vanimedia",captionSource:"Подпись BBT",personMonth:"июль",journalContext:"Контекст серии",journalSource:"Архив BBT",eventSource:"Исторический источник",dateSource:"Источник даты",original:"Оригинал скана",empty:"Ничего не найдено. Сбросьте поиск.",result:"фото",one:"фото",loading:"Фотография загружается…",unknownAddress:"Фотография не найдена.",previewError:"Миниатюра недоступна",error:"Фотография недоступна. Попробуйте открыть оригинал скана.",allYears:"Все годы",allPlaces:"Все места",year:"Год",place:"Место",unknown:"Не записано",loadError:"Данные архива недоступны. Повторите попытку.",retry:"Повторить",unknownYear:"Год не записан",square:"Квадрат",whole:"Весь кадр",smaller:"Уменьшить миниатюры",larger:"Увеличить миниатюры",years:"Годы",trips:"Поездки",allPhotos:"Все фото",filter:"Отбор",done:"Готово",author:"Автор",allAuthors:"Все авторы",unknownMonth:"Месяц не записан",map:"Карта",mapUnavailable:"Карта недоступна. Повторите попытку.",placeUnavailable:"Сведения о месте недоступны. Повторите попытку.",mapLoading:"Карта загружается…",mapZoomIn:"Приблизить карту",mapZoomOut:"Отдалить карту",mapReset:"Показать все места",cities:"Города",oneCity:"Город",knownCity:"Город известен",noPlace:"Место не записано",noCity:"Город не подтверждён",showMap:"Показать на карте",location:"Место",removeFilter:"Снять отбор по месту",mapCredit:"Координаты городов",mapLand:"Очертания суши"}
};
type MapCity={id:string;name:{ru:string;en:string};lat:number;lng:number;aliases:string[];exclude:string[];coords:string};
function photoCities():MapCity[]{
 const aliases=new Set<string>();const cities:MapCity[]=[];
 for(const [id,raw] of Object.entries(placesData)){
  if(!("photo" in raw))continue;
  const p=raw as {name:{ru:string;en:string};lat:number;lng:number;precision:string;coords:string;photo:{aliases:string[];exclude?:string[]}};
  if(p.precision!=="city"||!Number.isFinite(p.lat)||Math.abs(p.lat)>90||!Number.isFinite(p.lng)||Math.abs(p.lng)>180||!/^https:\/\/www\.geonames\.org\/\d+\/$/.test(p.coords)||!p.name.en||!p.name.ru||!Array.isArray(p.photo.aliases)||!p.photo.aliases.length||p.photo.aliases.some(a=>typeof a!=="string"||!a.trim()||aliases.has(a))||p.photo.exclude?.some(x=>!/^ct\d{2}-\d{3}$/.test(x)))throw Error("Invalid photo city "+id);
  for(const a of p.photo.aliases)aliases.add(a);
  cities.push({id,name:{ru:p.name.ru,en:p.name.en},lat:p.lat,lng:p.lng,aliases:p.photo.aliases,exclude:p.photo.exclude??[],coords:p.coords});
 }
 return cities;
}
function citySheets(root:string,l:"en"|"ru",cities:MapCity[]){
 const head=HEADS.find(h=>h.id==="prabhupada");if(!head)throw Error("Missing Prabhupada head");
 const editions=JSON.parse(readFileSync(join(root,"../../persons/content/editions.json"),"utf8"));
 const ui=JSON.parse(readFileSync(join(root,"../../persons/ui.json"),"utf8"));
 const c:Ctx={p:{head,story:[],sources:{},notes:{},media:{},series:[],editions},lang:l,base:"",ui:k=>ui[k]?.[l]??""};
 const ids=new Set(cities.map(p=>p.id));
 const sheets=[...placeSheets(c).matchAll(/<dialog class="pl-sheet" id="([^"]+)"[\s\S]*?<\/dialog>/g)].filter(m=>ids.has(m[1])).map(m=>m[0]).join("");
 const persons=personPages(personSheets(c,sheets),l,head.slug,id=>HEADS.filter(h=>h.id===id&&h.status==="live").map(h=>({slug:h.slug,name:h.short[l]})));
 return sheets+persons;
}
type FilmSummary={id:string;count:number;path:string;years:string[];places:{en:string;ru:string}[];authors:{en:string;ru:string}[]};
// The archive does not have distinct trip dates for most photographs. Group the recorded
// place within each year by its first occurrence in the numbered rolls; do not invent trips.
// Unknown years and unknown places follow the known ones; all IDs remain internal.
function chronological(photos:Photo[], captions:Record<string,Caption>){
 const ranked=photos.map(p=>({p,g:captionFact(p.fact,captions[p.id])})).sort((a,b)=>a.p.id.localeCompare(b.p.id,"en"));
 const first=new Map<string,string>();
 for(const {p,g} of ranked){const key=JSON.stringify([g.year,g.place]);if(!first.has(key))first.set(key,p.id);}
 return ranked.sort((a,b)=>(a.g.year||"9999").localeCompare(b.g.year||"9999","en")||Number(!a.g.place)-Number(!b.g.place)||first.get(JSON.stringify([a.g.year,a.g.place]))!.localeCompare(first.get(JSON.stringify([b.g.year,b.g.place]))!,"en")||a.p.id.localeCompare(b.p.id,"en")).map(x=>x.p);
}
function summary(r:Roll,path:string,captions:Record<string,Caption>):FilmSummary{
 const unique=(a:{en:string;ru:string}[])=>a.filter((x,i)=>x.en&&a.findIndex(y=>y.en===x.en)===i);
 const facts=r.rows.map(row=>captionFact(r.groups[row[6]],captions[code(r.film,row[0])]));
 return {id:r.film,count:r.rows.length,path,years:[...new Set(facts.map(g=>g.year).filter(Boolean))].sort(),places:unique(facts.map(g=>({en:g.place,ru:g.placeRu}))),authors:unique(facts.map(g=>({en:g.author,ru:g.authorRu})))};
}
const num=(n:number)=>String(n).replace(/\B(?=(\d{3})+(?!\d))/g,"\u00a0");
function render(l:"en"|"ru",css:string,js:string,theme:string,first:Photo[],yearCovers:Photo[],films:FilmSummary[],total:number,indexUrl:string,captions:Record<string,Caption>,cities:MapCity[],mapUrl:string,placeCssUrl:string,sheets:string){
 const u=labels[l],url=at(l,PHOTOS),menu:Menu={l,here:PHOTOS,name:u.title,title:u.title,places:[{label:u.title,href:"#archive"}]};
 const fact=(p:Photo)=>captionFact(p.fact,captions[p.id]);
 const place=(p:Photo)=>l==="ru"?fact(p).placeRu:fact(p).place;
 const card=(p:Photo,i:number)=>`<article id="${p.id}"><a class="ph-tile" style="--ph-focus:${p.width>=p.height?`50% 50%`:`50% ${Math.min(100,Math.max(0,((p.height/p.width)/3-.5)/(p.height/p.width-1)*100))}%`}" href="#${p.id}" data-photo="${p.id}" aria-label="${esc([u.open,place(p),fact(p).year].filter(Boolean).join(", "))}"><img src="/media/sp-archive/small/${p.id}.webp" width="${p.width}" height="${p.height}" loading="${i<2?"eager":"lazy"}" decoding="async" alt="${esc([u.title,place(p),fact(p).year].filter(Boolean).join(", "))}"></a><noscript>${esc([place(p),fact(p).year,l==="ru"?captions[p.id]?.activityRu:captions[p.id]?.activity,l==="ru"?captions[p.id]?.eventRu:captions[p.id]?.event].filter(Boolean).join(" · "))}</noscript></article>`;
 const years=[...new Set(films.flatMap(f=>f.years))].sort(), places=films.flatMap(f=>f.places).filter((p,i,a)=>a.findIndex(x=>x.en===p.en)===i).sort((a,b)=>a[l].localeCompare(b[l],l));
 const options=(xs:{v:string;t:string}[])=>xs.map(x=>`<option value="${esc(x.v)}">${esc(x.t)}</option>`).join("");
 const authors=films.flatMap(f=>f.authors).filter((p,i,a)=>a.findIndex(x=>x.en===p.en)===i).sort((a,b)=>a[l].localeCompare(b[l],l));
 const fields=[{key:"year",label:u.year,all:u.allYears,values:years.map(y=>({v:y,t:y}))},{key:"place",label:u.place,all:u.allPlaces,values:places.map(p=>({v:p.en,t:p[l]}))},{key:"author",label:u.author,all:u.allAuthors,values:authors.map(p=>({v:p.en,t:p[l]}))}];
 const facets=fields.map(field=>{const vals=[{v:"",t:field.all},...field.values,{v:"unknown",t:u.unknown}];return `<details class="ph-facet" data-facet="${field.key}"><summary class="ph-filter-chip"><span>${field.label}</span><b>${field.all}</b></summary><div class="ph-facet-options">${vals.map(v=>`<button type="button" class="ph-filter-chip" data-field="${field.key}" data-value="${esc(v.v)}" aria-pressed="${!v.v}">${esc(v.t)}</button>`).join("")}</div></details><select name="${field.key}" aria-label="${field.label}" hidden>${options(vals)}</select>`;}).join("");
 const overview=yearCovers.map(p=>{const g=fact(p),y=g.year||"unknown",label=g.year||u.unknownYear;return `<a class="ph-overview-card" href="?view=trips&amp;year=${y}" data-overview-year="${y}" aria-label="${esc([label,place(p)].filter(Boolean).join(", "))}"><img src="/media/sp-archive/small/${p.id}.webp" alt="" width="${p.width}" height="${p.height}" loading="lazy" decoding="async"><span class="ph-overview-label"><b>${esc(label)}</b><small>${esc(place(p))}</small></span></a>`;}).join("");
 return `<!doctype html><html lang="${l}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover"><title>${u.title} · Mahābhāva Dhāma</title><meta name="description" content="${num(total)} ${l==="ru"?"архивных фотографий.":"archival photographs."}"><meta name="theme-color" content="${theme}"><meta property="og:title" content="${u.title}"><meta property="og:description" content="${u.description}"><meta property="og:url" content="${siteURL(url)}"><meta property="og:image" content="${siteURL("/media/sp-archive/full/"+first[0].id+".webp")}"><meta name="twitter:card" content="summary_large_image"><link rel="canonical" href="${siteURL(url)}">${twins(PHOTOS).map(([h,a])=>`<link rel="alternate" hreflang="${h}" href="${siteURL(a)}">`).join("")}<link rel="stylesheet" href="${css}"></head>
<body class="dhs ph-page">${globalBar(menu)}${localBar(menu)}
<main class="ph-main" id="archive"><header><h1 class="t-hero">${u.title}</h1></header>
<form class="ph-filter"><label class="ph-find"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.8" cy="10.8" r="6"/><path d="M15.4 15.4L20 20"/></svg><input class="t-body" type="search" name="q" aria-label="${u.search}" placeholder="${u.search}" autocomplete="off" enterkeyhint="search"></label><button type="button" class="ph-open-filters ph-filter-chip" aria-haspopup="dialog">${u.filter}</button><button type="reset" class="ph-filter-chip" hidden>${u.reset}</button>
<dialog class="ph-filter-dialog" aria-label="${u.filter}"><div class="ph-filter-head"><h2 class="t-sub2">${u.filter}</h2><button type="button" class="ph-filter-done ph-filter-chip">${u.done}</button></div><div class="ph-facets">${facets}<button type="button" class="ph-filter-chip ph-remove-month" hidden></button></div></dialog><input type="hidden" name="film"><input type="hidden" name="month"><input type="hidden" name="city"></form><div id="ph-address-status" class="t-body" role="status" aria-live="polite" aria-atomic="true"></div>
<section class="ph-library" aria-label="${u.title}"><div class="ph-toolbar"><div class="ph-toolbar-copy"><p class="t-card" id="ph-period">${esc([fact(first[0]).year||u.unknownYear,place(first[0])].filter(Boolean).join(" · "))}</p><p class="t-note" role="status" id="ph-count">${num(total)} ${u.result}</p></div><div class="ph-grid-tools" hidden><button class="ph-density" type="button" data-step="1" aria-label="${u.smaller}">−</button><button class="ph-density" type="button" data-step="-1" aria-label="${u.larger}">+</button><button type="button" class="ph-crop t-note" aria-label="${u.whole}" aria-pressed="false">${u.square}</button></div><nav class="ph-view-bar" aria-label="${u.title}" hidden><button type="button" data-view="years" aria-pressed="true">${u.years}</button><button type="button" data-view="trips" aria-pressed="false">${u.trips}</button><button type="button" data-view="photos" aria-pressed="false">${u.allPhotos}</button><button type="button" data-view="map" aria-pressed="false">${u.map}</button><button type="button" class="ph-city-filter ph-filter-chip" hidden></button></nav></div>
<div id="ph-index-error" role="status" hidden><span class="t-body">${u.loadError}</span><button class="t-body" id="ph-retry" type="button">${u.retry}</button></div>
<div class="ph-overview" aria-label="${u.years}">${overview}</div><div class="ph-grid" tabindex="-1" hidden>${first.map(card).join("")}</div><section class="ph-map-section" aria-label="${u.map}" hidden>
<div class="ph-map-wrap" tabindex="0" role="region" aria-label="${u.map}">
<svg class="ph-world" aria-hidden="true" viewBox="0 0 1000 500"><path class="ph-land"/></svg><div class="ph-markers"></div>
<div class="ph-map-controls"><button type="button" data-map-zoom="out" aria-label="${u.mapZoomOut}">−</button><button type="button" data-map-zoom="in" aria-label="${u.mapZoomIn}">+</button><button type="button" data-map-reset aria-label="${u.mapReset}">↺</button></div>
<p class="ph-map-state t-body" role="status">${u.mapLoading}</p><button type="button" class="ph-map-retry" hidden>${u.retry}</button>
</div>
<p class="ph-map-credit t-note">${u.mapCredit}: <a href="https://www.geonames.org/export/" target="_blank" rel="noopener">GeoNames CC BY</a> · ${u.mapLand}: <a href="https://www.naturalearthdata.com/about/terms-of-use/" target="_blank" rel="noopener">Natural Earth</a></p>
<details class="ph-map-list"><summary class="t-body">${u.cities}</summary><div class="ph-city-list"></div></details>
<div class="ph-map-missing"><button type="button" data-missing="unknown"></button><button type="button" data-missing="unmapped"></button></div>
</section></section>
<dialog class="ph-dialog" aria-label="${u.title}">
<div class="ph-scrim" aria-hidden="true"></div>
<div class="ph-viewport">
<div class="ph-tools">
<button class="ph-close ph-icon" aria-label="${u.close}"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M5 5l10 10M15 5L5 15"/></svg></button>
<button class="ph-share ph-icon" aria-label="${u.share}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 15V2m-4 4 4-4 4 4M7 10H4v11h16V10h-3"/></svg></button>
<p class="ph-title"><b></b><span></span></p><p class="ph-share-status t-note" role="status"></p></div>
<div class="ph-image-stage" aria-busy="false"><div class="ph-track"><img class="ph-before" alt="" draggable="false" hidden><div class="ph-frame"><img class="ph-preview" alt="" hidden draggable="false"><img class="ph-large" alt="" draggable="false" hidden></div><img class="ph-after" alt="" draggable="false" hidden></div><p class="ph-loading t-body" role="status" hidden>${u.loading}</p><p class="ph-error t-body" role="status" hidden>${u.error}</p></div>
<div class="ph-actions">
<button class="ph-prev ph-icon" aria-label="${u.previous}"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M12 4l-6 6 6 6"/></svg></button>
<button class="ph-info ph-icon" aria-label="${u.info}" aria-controls="ph-info" aria-expanded="false"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10"/><path d="M12 16V11h-1m0 5h2M12 7v.4"/></svg></button>
<button class="ph-zoom ph-icon" aria-label="${u.zoom}"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10" cy="10" r="7"/><path d="M15 15l6 6M7 10h6"/><path class="ph-plus" d="M10 7v6"/></svg></button>
<button class="ph-next ph-icon" aria-label="${u.next}"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M8 4l6 6-6 6"/></svg></button>
</div></div>
<div id="ph-info" class="ph-cap" role="region" aria-label="${u.info}" hidden><div class="ph-info-head"><span class="t-body">${u.info}</span><button class="ph-done ph-icon" aria-label="${u.close}: ${u.info}"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M5 5l10 10M15 5L5 15"/></svg></button></div><div class="ph-info-body"><p id="ph-caption">${u.title}</p><p class="ph-activity" hidden></p><p class="ph-people" hidden></p><div class="ph-photo-place" hidden><button type="button" class="ph-photo-place-open"><svg aria-hidden="true" viewBox="0 0 1000 500"><path class="ph-land"/><circle class="ph-minimap-point"/></svg><span class="ph-photo-place-name"></span><small>${u.knownCity}</small></button><button type="button" class="ph-show-map">${u.showMap}</button><p class="ph-place-error" role="status" hidden>${u.placeUnavailable}</p><small class="ph-mini-credit">GeoNames CC BY · Natural Earth</small></div><p class="ph-journal-context" hidden></p><p class="ph-credit"><a class="ph-source" href="${esc(first[0].source)}" target="_blank" rel="noopener" title="${u.source}" hidden></a><span class="ph-credit-separator" hidden> · </span><span>${u.rights}</span></p><p class="ph-links"><a class="ph-caption-source" href="${esc(Object.values(captions)[0]?.source||"#archive")}" target="_blank" rel="noopener" hidden>${u.captionSource} ↗︎</a><a class="ph-journal-source" href="#archive" target="_blank" rel="noopener" hidden>${u.journalSource} ↗︎</a><a class="ph-event-source" href="#archive" target="_blank" rel="noopener" hidden>${u.eventSource} ↗︎</a><a class="ph-date-source" href="#archive" target="_blank" rel="noopener" hidden>${u.dateSource} ↗︎</a><a class="ph-original" href="/media/sp-archive/o/${first[0].id}.jpg" target="_blank" rel="noopener">${u.original} ↗︎</a></p>
</div></div></dialog>${sheets}</main>${footBar(menu)}<script id="ph-data" type="application/json">${json({first,films:films.map(({id,count,path})=>({id,count,path})),total,indexUrl,u,l,cities,mapUrl,placeCssUrl})}</script><script src="${js}" defer></script></body></html>`;
}
export function build(root:string,out:string|null){
 const {rolls,total,captions,journalEvents,people}=compileCatalogue(root);
 const sorted=chronological(rolls.flatMap(r=>r.rows.map(row=>photoOf(r,row))),captions),first=sorted.slice(0,12);
 const byYear=new Map<string,Photo>();for(const p of sorted){const y=captionFact(p.fact,captions[p.id]).year||"unknown";if(!byYear.has(y))byYear.set(y,p);}const yearCovers=[...byYear.values()];
 const standard=readFileSync(join(root,"../../standard.css"),"utf8"), theme=standard.match(/(?:^|[;\s])--ground:\s*(#[0-9a-f]{6})\s*;/i)?.[1];
 if(!theme)throw Error("Missing --ground color in standard.css");
 if(!out)return [];
 const put=(f:string,s:string)=>{const to=join(out,f);mkdirSync(dirname(to),{recursive:true});writeFileSync(to,s);return "/"+f;};
 const text=(f:string)=>readFileSync(join(root,f),"utf8"), named=(key:string,ext:string,s:string)=>put(`assets/photos${key?"-"+key:""}-${createHash("sha256").update(s).digest("hex").slice(0,10)}.${ext}`,s);
 const css=named("","css",[standard,text("../../menu/menu.css"),text("photos.css")].join("\n"));
 const js=named("","js",text("../../menu/menu.client.js").replace(/^export /gm,"")+"\n"+text("map.client.js")+"\n"+text("client.js")+"\nwireMenu(document.body); wireFoot(document.body); wirePhotos();");
 const films=rolls.map(r=>summary(r,named(r.film,"json",json(r)),captions));
 const indexUrl=named("index","json",json({total,captions,journalEvents,people,films:rolls.map(r=>({id:r.film,groups:r.groups,rows:r.rows.map(([n,w,h,,, ,g])=>[n,w,h,g])}))}));
 const cities=photoCities(),mapUrl=named("map","json",text("world-map.json")),placeCssUrl=named("places","css",text("../../persons/landing.css"));
 return (["en","ru"] as const).map(l=>put(`photo-pages/${l}.html`,render(l,css,js,theme,first,yearCovers,films,total,indexUrl,captions,cities,mapUrl,placeCssUrl,citySheets(root,l,cities))));
}
if((import.meta as unknown as { main?:boolean }).main)console.log(build(import.meta.dirname,process.argv[2]??null));

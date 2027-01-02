import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { url as siteURL } from "../../../routes";
import { at, twins } from "../../langs";
import { globalBar, localBar, footBar, type Menu } from "../../menu/menu";
import { PHOTOS } from "./address";
import { compileCatalogue, captionFact, code, type Caption, type Photo, type Roll } from "./catalogue";
const esc=(s:string)=>s.replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/"/g,"&quot;");
const json=(v:unknown)=>JSON.stringify(v).replace(/</g,"\\u003c");
const labels={
 en:{title:"Śrīla Prabhupāda Photo Archive",description:"Archival photographs of Śrīla Prabhupāda.",search:"Number, year, place or caption",reset:"Reset",open:"View photograph",close:"Close",previous:"Previous photograph",next:"Next photograph",rights:"Rights: BBT",source:"Source",captionSource:"BBT caption",journalContext:"Archive group",journalSource:"BBT archive",eventSource:"Historical source",dateSource:"Date source",original:"Original scan",empty:"No photographs match. Reset your search.",result:"photographs",one:"photograph",loading:"Loading photograph…",unknownAddress:"Photograph not found:",previewError:"Preview unavailable",error:"Photograph unavailable. Try the original scan.",allYears:"All years",allPlaces:"All places",allFilms:"All films",year:"Year",place:"Place",film:"Film",films:"Films",unknown:"Not recorded",loadError:"Archive data unavailable. Try again.",retry:"Retry"},
 ru:{title:"Фотоархив Шрилы Прабхупады",description:"Архивные фотографии Шрилы Прабхупады.",search:"Номер, год, место или подпись",reset:"Сбросить",open:"Открыть фотографию",close:"Закрыть",previous:"Предыдущая фотография",next:"Следующая фотография",rights:"Правообладатель: BBT",source:"Источник",captionSource:"Подпись BBT",journalContext:"Контекст серии",journalSource:"Архив BBT",eventSource:"Исторический источник",dateSource:"Источник даты",original:"Оригинал скана",empty:"Ничего не найдено. Сбросьте поиск.",result:"фото",one:"фото",loading:"Фотография загружается…",unknownAddress:"Фотография не найдена:",previewError:"Миниатюра недоступна",error:"Фотография недоступна. Попробуйте открыть оригинал скана.",allYears:"Все годы",allPlaces:"Все места",allFilms:"Все плёнки",year:"Год",place:"Место",film:"Плёнка",films:"Плёнки",unknown:"Не записано",loadError:"Данные архива недоступны. Повторите попытку.",retry:"Повторить"}
};
type FilmSummary={id:string;count:number;path:string;years:string[];places:{en:string;ru:string}[];authors:{en:string;ru:string}[]};
function summary(r:Roll,path:string,captions:Record<string,Caption>):FilmSummary{
 const unique=(a:{en:string;ru:string}[])=>a.filter((x,i)=>x.en&&a.findIndex(y=>y.en===x.en)===i);
 const facts=r.rows.map(row=>captionFact(r.groups[row[6]],captions[code(r.film,row[0])]));
 return {id:r.film,count:r.rows.length,path,years:[...new Set(facts.map(g=>g.year).filter(Boolean))].sort(),places:unique(facts.map(g=>({en:g.place,ru:g.placeRu}))),authors:unique(facts.map(g=>({en:g.author,ru:g.authorRu})))};
}
const num=(n:number)=>String(n).replace(/\B(?=(\d{3})+(?!\d))/g,"\u00a0");
function render(l:"en"|"ru",css:string,js:string,theme:string,first:Photo[],films:FilmSummary[],total:number,indexUrl:string,captions:Record<string,Caption>){
 const u=labels[l],url=at(l,PHOTOS),menu:Menu={l,here:PHOTOS,name:u.title,title:u.title,places:[{label:u.title,href:"#archive"}]};
 const fact=(p:Photo)=>captionFact(p.fact,captions[p.id]);
 const place=(p:Photo)=>l==="ru"?fact(p).placeRu:fact(p).place;
 const card=(p:Photo,i:number)=>`<article id="${p.id}"><a class="ph-tile" style="--ph-ratio:${p.width} / ${p.height}" href="#${p.id}" data-photo="${p.id}" aria-label="${u.open} ${p.id.toUpperCase()}"><img src="/media/sp-archive/small/${p.id}.webp" width="${p.width}" height="${p.height}" loading="${i<2?"eager":"lazy"}" decoding="async" alt="${esc([u.title,place(p),fact(p).year,p.id.toUpperCase()].filter(Boolean).join(", "))}"></a><p class="t-card">${p.id.toUpperCase()}</p></article>`;
 const years=[...new Set(films.flatMap(f=>f.years))].sort(), places=films.flatMap(f=>f.places).filter((p,i,a)=>a.findIndex(x=>x.en===p.en)===i).sort((a,b)=>a[l].localeCompare(b[l],l));
 const options=(xs:{v:string;t:string}[])=>xs.map(x=>`<option value="${esc(x.v)}">${esc(x.t)}</option>`).join("");
 const filmSummary=(f:FilmSummary)=>[f.places.map(p=>p[l]).join(", "),f.years.join(", "),f.authors.map(a=>a[l]).join(", ")].filter(Boolean).join(" · ");
 return `<!doctype html><html lang="${l}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover"><title>${u.title} · Mahābhāva Dhāma</title><meta name="description" content="${num(total)} ${l==="ru"?"архивных фотографий.":"archival photographs."}"><meta name="theme-color" content="${theme}"><meta property="og:title" content="${u.title}"><meta property="og:description" content="${u.description}"><meta property="og:url" content="${siteURL(url)}"><meta property="og:image" content="${siteURL("/media/sp-archive/full/"+first[0].id+".webp")}"><meta name="twitter:card" content="summary_large_image"><link rel="canonical" href="${siteURL(url)}">${twins(PHOTOS).map(([h,a])=>`<link rel="alternate" hreflang="${h}" href="${siteURL(a)}">`).join("")}<link rel="stylesheet" href="${css}"></head>
<body class="dhs ph-page">${globalBar(menu)}${localBar(menu)}
<main class="ph-main" id="archive"><header><h1 class="t-title">${u.title}</h1></header>
<form class="ph-filter"><label class="ph-find"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.8" cy="10.8" r="6"/><path d="M15.4 15.4L20 20"/></svg><input class="t-body" type="search" name="q" aria-label="${u.search}" placeholder="${u.search}" autocomplete="off" enterkeyhint="search"></label><button type="reset" class="t-body" hidden>${u.reset}</button>
<div class="ph-selects"><select name="year" class="t-body" aria-label="${u.year}"><option value="">${u.allYears}</option>${options(years.map(y=>({v:y,t:y})))}<option value="unknown">${u.unknown}</option></select><select name="place" class="t-body" aria-label="${u.place}"><option value="">${u.allPlaces}</option>${options(places.map(p=>({v:p.en,t:p[l]})))}<option value="unknown">${u.unknown}</option></select><select name="film" class="t-body" aria-label="${u.film}"><option value="">${u.allFilms}</option>${options(films.map(f=>({v:f.id,t:f.id.toUpperCase()+" · "+num(f.count)})))}</select></div></form><div id="ph-address-status" class="t-body" role="status" aria-live="polite" aria-atomic="true"></div>
<section aria-label="${u.title}"><p class="t-card" role="status" id="ph-count">${num(total)} ${u.result}</p>
<details class="ph-films"><summary class="t-body"><span>${u.films} · ${films.length}</span><svg width="11" height="6" viewBox="0 0 11 6" aria-hidden="true"><path d="M0.8 0.7L5.5 5.2L10.2 0.7" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round"/></svg></summary><ul>${films.map(f=>`<li data-film-summary="${f.id}"><button class="t-body" type="button" data-film="${f.id}"><span>${f.id.toUpperCase()}</span><span data-count>${num(f.count)} ${u.result}</span><small class="t-card">${esc(filmSummary(f))}</small></button></li>`).join("")}</ul></details>
<div id="ph-index-error" role="status" hidden><span class="t-body">${u.loadError}</span><button class="t-body" id="ph-retry" type="button">${u.retry}</button></div>
<div class="ph-grid" tabindex="-1">${first.map(card).join("")}</div></section>
<dialog class="ph-dialog" aria-labelledby="ph-caption">
<button class="ph-close ph-icon" aria-label="${u.close}"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M5 5l10 10M15 5L5 15"/></svg></button>
<button class="ph-prev ph-icon" aria-label="${u.previous}"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M12 4l-6 6 6 6"/></svg></button>
<button class="ph-next ph-icon" aria-label="${u.next}"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M8 4l6 6-6 6"/></svg></button>
<div class="ph-image-stage" aria-busy="false"><img class="ph-large" alt="" hidden><p class="ph-loading t-body" role="status" hidden>${u.loading}</p><p class="ph-error t-body" role="status" hidden>${u.error}</p></div>
<div class="ph-cap"><p id="ph-caption">${first[0].id.toUpperCase()}</p><p class="ph-activity" hidden></p><p class="ph-journal-context" hidden></p><p class="ph-credit"><a class="ph-source" href="${esc(first[0].source)}" target="_blank" rel="noopener" title="${u.source}" hidden></a><span class="ph-credit-separator" hidden> · </span><span>${u.rights}</span><span class="ph-caption-separator" hidden> · </span><a class="ph-caption-source" href="${esc(Object.values(captions)[0]?.source||"#archive")}" target="_blank" rel="noopener" hidden>${u.captionSource} ↗︎</a><span class="ph-journal-separator" hidden> · </span><a class="ph-journal-source" target="_blank" rel="noopener" hidden>${u.journalSource} ↗︎</a><span class="ph-event-separator" hidden> · </span><a class="ph-event-source" target="_blank" rel="noopener" hidden>${u.eventSource} ↗︎</a><span class="ph-date-separator" hidden> · </span><a class="ph-date-source" target="_blank" rel="noopener" hidden>${u.dateSource} ↗︎</a></p>
<p class="ph-counter" aria-live="polite" aria-atomic="true"><span></span> · <a href="/media/sp-archive/o/${first[0].id}.jpg" target="_blank" rel="noopener" class="ph-original" title="${u.original}"></a></p>
</div></dialog></main>${footBar(menu)}<script id="ph-data" type="application/json">${json({first,films:films.map(({id,count,path})=>({id,count,path})),total,indexUrl,u,l})}</script><script src="${js}" defer></script></body></html>`;
}
export function build(root:string,out:string|null){
 const {rolls,total,first,captions,journalEvents}=compileCatalogue(root);
 const standard=readFileSync(join(root,"../../standard.css"),"utf8"), theme=standard.match(/(?:^|[;\s])--ground:\s*(#[0-9a-f]{6})\s*;/i)?.[1];
 if(!theme)throw Error("Missing --ground color in standard.css");
 if(!out)return [];
 const put=(f:string,s:string)=>{const to=join(out,f);mkdirSync(dirname(to),{recursive:true});writeFileSync(to,s);return "/"+f;};
 const text=(f:string)=>readFileSync(join(root,f),"utf8"), named=(key:string,ext:string,s:string)=>put(`assets/photos${key?"-"+key:""}-${createHash("sha256").update(s).digest("hex").slice(0,10)}.${ext}`,s);
 const css=named("","css",[standard,text("../../menu/menu.css"),text("photos.css")].join("\n"));
 const js=named("","js",text("../../menu/menu.client.js").replace(/^export /gm,"")+"\n"+text("client.js")+"\nwireMenu(document.body); wireFoot(document.body); wirePhotos();");
 const films=rolls.map(r=>summary(r,named(r.film,"json",json(r)),captions));
 const indexUrl=named("index","json",json({total,captions,journalEvents,films:rolls.map(r=>({id:r.film,groups:r.groups,rows:r.rows.map(([n,w,h,,, ,g])=>[n,w,h,g])}))}));
 return (["en","ru"] as const).map(l=>put(`photo-pages/${l}.html`,render(l,css,js,theme,first,films,total,indexUrl,captions)));
}
if((import.meta as unknown as { main?:boolean }).main)console.log(build(import.meta.dirname,process.argv[2]??null));

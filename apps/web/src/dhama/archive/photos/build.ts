import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { url as siteURL } from "../../../routes";
import { at, twins } from "../../langs";
import { globalBar, localBar, nextBar, footBar, type Menu } from "../../menu/menu";
import { PHOTOS } from "./address";
import { publishedCatalogue, validatePendingCT08, type Photo, type ArchiveGroup } from "./catalogue";
const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;");

const labels = {
 en: { title:"Śrīla Prabhupāda Photo Archive", groups:"Photo archive", groupCredit:"group credit", journal:"Scanning journal", description:"216 archival photographs, New York, 1976.", search:"Number, year or place", reset:"Reset", more:"Show more", open:"View photograph", close:"Close", previous:"Previous photograph", next:"Next photograph", rights:"Rights: BBT", source:"Source", original:"Original scan", empty:"No photographs match. Reset your search.", result:"photographs", one:"photograph", loading:"Loading photograph…", unknownAddress:"Photograph not found:", previewError:"Preview unavailable", error:"Photograph unavailable. Try the original scan." },
 ru: { title:"Фотоархив Шрилы Прабхупады", groups:"Фотоархив", groupCredit:"групповая атрибуция", journal:"Журнал архива", description:"216 архивных фотографий, Нью‑Йорк, 1976 год.", search:"Номер, год или место", reset:"Сбросить", more:"Показать ещё", open:"Открыть фотографию", close:"Закрыть", previous:"Предыдущая фотография", next:"Следующая фотография", rights:"Правообладатель: BBT", source:"Источник", original:"Оригинал скана", empty:"Ничего не найдено. Сбросьте поиск.", result:"фото", one:"фото", loading:"Фотография загружается…", unknownAddress:"Фотография не найдена:", previewError:"Миниатюра недоступна", error:"Фотография недоступна. Попробуйте открыть оригинал скана." }
};
export function render(l: "en" | "ru", css: string, js: string, theme: string, catalogue = publishedCatalogue()) {
  const {photos:batch,groups}=catalogue, multi=groups.length>1;
  const u={...labels[l],description:multi?(l==="ru"?batch.length+" архивных фотографий.":batch.length+" archival photographs."):l==="ru"?batch.length+" архивных фотографий, "+groups[0].place[l]+", "+groups[0].year+" год.":batch.length+" archival photographs, "+groups[0].place[l]+", "+groups[0].year+"."};
  const localGroups=Object.fromEntries(groups.map((g:ArchiveGroup)=>[g.id,{place:g.place[l],placeAliases:[g.place.en,g.place.ru],author:g.author[l],authorAliases:[g.author.en,g.author.ru],date:l==="ru"?g.year+" год":g.year,year:g.year,scope:g.sourceScope,precision:g.datePrecision,indexLine:g.indexLine,showExistingRightsCredit:g.showExistingRightsCredit}]));
  const first=localGroups[batch[0].group], label=(p:Photo)=>localGroups[p.group];
  const groupHeading=(id:string,n:number)=>{const g=localGroups[id];return `<div class="ph-series" data-group="${id}"><h3 class="t-sub">${esc(g.place)} · ${g.date}</h3><p class="t-card">${n} ${n===1?u.one:u.result}</p></div>`;};
  const summary=groups.map(g=>`<li data-total-group="${g.id}">${esc(localGroups[g.id].place)} · ${localGroups[g.id].date} — <span>${g.photos.length} ${g.photos.length===1?u.one:u.result}</span></li>`).join("");
  const url=at(l,PHOTOS), menu:Menu={l,here:PHOTOS,name:u.title,title:u.title,places:[{label:u.title,href:"#archive"}]};
  const card=(p:Photo,i:number)=>`<article id="${p.id}"><a class="ph-tile" style="--ph-ratio:${p.width} / ${p.height}" href="#${p.id}" data-photo="${p.id}" aria-label="${u.open} ${p.id.toUpperCase()}"><img src="/media/sp-archive/small/${p.id}.webp" width="${p.width}" height="${p.height}" loading="${i<2?"eager":"lazy"}" decoding="async" alt="${esc(u.title)}, ${esc(label(p).place)}, ${p.year}, ${p.id.toUpperCase()}"></a><p class="t-card">${p.id.toUpperCase()}${multi?" · "+esc(label(p).place)+" · "+p.year:""}</p></article>`;
  return `<!doctype html><html lang="${l}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover"><title>${u.title} · Mahābhāva Dhāma</title><meta name="description" content="${u.description}"><meta name="theme-color" content="${theme}"><meta property="og:title" content="${u.title}"><meta property="og:description" content="${u.description}"><meta property="og:url" content="${siteURL(url)}"><meta property="og:image" content="${siteURL(`/media/sp-archive/full/${batch[0].id}.webp`)}"><meta name="twitter:card" content="summary_large_image"><link rel="canonical" href="${siteURL(url)}">${twins(PHOTOS).map(([h,a])=>`<link rel="alternate" hreflang="${h}" href="${siteURL(a)}">`).join("")}<link rel="stylesheet" href="${css}"></head>
<body class="dhs ph-page">${globalBar(menu)}${localBar(menu)}
<main class="ph-main" id="archive"><header><h1 class="t-title">${u.title}</h1></header>
<form class="ph-filter"><label class="ph-find"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.8" cy="10.8" r="6"/><path d="M15.4 15.4L20 20"/></svg><input class="t-body" type="search" name="q" aria-label="${u.search}" placeholder="${u.search}" autocomplete="off" enterkeyhint="search"></label><button type="reset" class="t-body" hidden>${u.reset}</button></form><div id="ph-address-status" class="t-body" role="status" aria-live="polite" aria-atomic="true"></div>
<section aria-labelledby="ph-group"><h2 class="t-title2" id="ph-group">${multi?u.groups:esc(first.place)+" · "+first.date}</h2><p class="t-card" role="status" id="ph-count">${batch.length} ${u.result}</p>${multi?`<ul class="ph-groups t-card">${summary}</ul>`:""}<div class="ph-grid">${batch.slice(0,12).map((p,i)=>(multi&&(i===0||batch[i-1].group!==p.group)?groupHeading(p.group,groups.find(g=>g.id===p.group)!.photos.length):"")+card(p,i)).join("")}</div><div class="ph-tail"><button class="ph-more t-body" type="button">${u.more}</button></div></section>
<dialog class="ph-dialog" aria-labelledby="ph-caption">
<button class="ph-close ph-icon" aria-label="${u.close}"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M5 5l10 10M15 5L5 15"/></svg></button>
<button class="ph-prev ph-icon" aria-label="${u.previous}"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M12 4l-6 6 6 6"/></svg></button>
<button class="ph-next ph-icon" aria-label="${u.next}"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M8 4l6 6-6 6"/></svg></button>
<div class="ph-image-stage" aria-busy="false"><img class="ph-large" alt="" hidden><p class="ph-loading t-body" role="status" hidden>${u.loading}</p><p class="ph-error t-body" role="status" hidden>${u.error}</p></div>
<div class="ph-cap">
<p id="ph-caption">${esc(first.place)} · ${first.date}</p>
<p class="ph-credit"><a href="${esc(batch[0].source)}" target="_blank" rel="noopener" class="ph-source" title="${u.source}">${esc(first.author)}${multi?" · "+u.groupCredit:""} ↗︎</a> · <a href="https://yoga.krishna.com/sp/_index.pdf" target="_blank" rel="noopener" title="Archives Photo Scanning - LOG" class="ph-journal">${first.showExistingRightsCredit?u.rights:u.journal+" · "+first.indexLine}</a></p>
<p class="ph-counter" aria-live="polite" aria-atomic="true"><span></span> · <a href="/media/sp-archive/o/${batch[0].id}.jpg" target="_blank" rel="noopener" class="ph-original" title="${u.original}"></a></p>
</div></dialog></main>${nextBar(menu)}${footBar(menu)}<script id="ph-data" type="application/json">${JSON.stringify({photos:batch,u,groups:localGroups,multi}).replace(/</g,"\\u003c")}</script><script src="${js}" defer></script></body></html>`;
}
export function build(root:string,out:string|null) {
 validatePendingCT08();publishedCatalogue();
 // HTML status bar must use the same canvas color as the CSS before any JS runs.
 const standard=readFileSync(join(root,"../../standard.css"),"utf8");
 const theme=standard.match(/(?:^|[;\s])--ground:\s*(#[0-9a-f]{6})\s*;/i)?.[1];
 if(!theme)throw Error("Missing --ground color in standard.css");
 if(!out)return [];
 const put=(f:string,s:string)=>{ const to=join(out,f);mkdirSync(dirname(to),{recursive:true});writeFileSync(to,s);return "/"+f; };
 const text=(f:string)=>readFileSync(join(root,f),"utf8");
 const named=(ext:string,s:string)=>put(`assets/photos-${createHash("sha256").update(s).digest("hex").slice(0,10)}.${ext}`,s);
 const css=named("css",[standard,text("../../menu/menu.css"),text("photos.css")].join("\n"));
 const js=named("js",text("../../menu/menu.client.js").replace(/^export /gm,"")+"\n"+text("client.js")+"\nwireMenu(document.body); wireFoot(document.body); wirePhotos();");
 return (["en","ru"] as const).map(l=>put(`photo-pages/${l}.html`,render(l,css,js,theme)));
}
if((import.meta as unknown as { main?: boolean }).main)console.log(build(import.meta.dirname,process.argv[2]??null));

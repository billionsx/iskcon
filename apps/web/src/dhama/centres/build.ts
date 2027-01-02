/** Separate, unpublished site-standard directory of ISKCON centers.
 * Build-only template; Claude connects it to the worker, page list and SEO at acceptance. */
import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { globalBar, localBar, footBar, type Menu } from "../menu/menu";
import { LANGS, at, isOpen } from "../langs";
import { HEADS } from "../persons/heads";
import { COUNTRY_RU } from "../../placesShared";
import { centrePath, CENTRE_LANGS, type CentreLang } from "./address";
import { makeCentresView } from "./view";
import { ORIGIN } from "../../routes";

type UI = Record<string, [string,string]>;
const jsonForHTML = (v: unknown) => JSON.stringify(v).replace(/</g, "\\u003c").replace(/>/g, "\\u003e").replace(/&/g, "\\u0026");
const SLUG = "iskcon/centers";
export function renderCentres(l: CentreLang, mode: "list" | "detail", ui: UI, css: string, js: string, land: string): string {
  const relations=Object.fromEntries(HEADS.filter(h=>h.status==="live"&&isOpen(l,h.slug)).map(h=>[h.id,at(l,h.slug)]));
  const V = makeCentresView(l, ui, COUNTRY_RU,relations), a = key => V.esc(V.label(key)), esc = V.esc;
  // The detail is an internal address of the catalogue, not another SITE_PAGES row.
  // The worker must supply its exact SEO/language addresses when this route is opened.
  const menu: Menu = {l,here:SLUG,name:V.label("title"),title:V.label("title"),
    tongues:{en:centrePath("en"),ru:centrePath("ru")},
    places:mode==="list"?[{label:V.label("map"),href:"#centres-map"},{label:V.label("list"),href:"#centres-list"}]:[]};
  const name = mode==="list"?a("title"):a("detail");
  const config = jsonForHTML({l,mode,w:ui,countries:COUNTRY_RU,relations});
  const select = (id,key,all) => `<label class="ce-filter"><span class="t-card">${a(key)}</span><select id="ce-${id}" aria-label="${a(key)}"><option value="">${a(all)}</option></select></label>`;
  const catalogue = `<section class="ce-hero ce-directory-hero"><h1 class="t-title">${name}</h1></section><div class="ce-layout">
<form class="ce-controls" id="ce-search" role="search"><div class="ce-searchbox"><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><circle cx="10.8" cy="10.8" r="6"/><path d="M15.4 15.4L20 20"/></svg><input type="search" id="ce-q" maxlength="160" aria-label="${a("search")}" placeholder="${a("search")}" autocomplete="off" spellcheck="false"><button type="button" id="ce-clear" aria-label="${a("clear")}" hidden><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><path d="M6 6L18 18M18 6L6 18"/></svg></button></div>
<details id="ce-filter-panel"><summary class="ce-filter-toggle">${a("filters")}</summary><div class="ce-filters">${select("country","country","allCountries")}${select("city","city","allCities")}${select("type","type","allTypes")}</div></details></form>
<section class="ce-map-area" id="centres-map" aria-labelledby="ce-map-title"><h2 class="t-title" id="ce-map-title">${a("map")}</h2><figure class="ce-map"><div class="ce-map-frame"><div class="ce-map-canvas"><svg viewBox="0 0 1440 720" aria-hidden="true" focusable="false"><path class="ce-land" fill-rule="evenodd" d="${esc(land)}"/><g id="ce-pins"></g></svg><div id="ce-map-buttons" role="group" aria-label="${a("map")}"></div></div></div><figcaption class="t-card ce-muted"><p id="ce-map-count" role="status" aria-atomic="true"></p><p>${a("mapNote")}</p><p class="t-note">${a("mapSource")}</p></figcaption></figure></section>
<section class="ce-list-area" id="centres-list" aria-labelledby="ce-list-title"><header><h2 id="ce-list-title" class="t-title">${a("list")}</h2><p id="ce-count" class="t-card ce-muted" role="status" aria-atomic="true"></p></header>
<div id="ce-map-selection" hidden><p id="ce-selected-count" class="t-card ce-muted" role="status"></p><button id="ce-map-clear" class="ce-filter-toggle" type="button">${a("clearSelection")}</button></div><div class="ce-state"><p id="ce-status" role="status" class="t-body ce-muted">${a("loading")}</p><button type="button" id="ce-retry" class="ce-pill" hidden>${a("retry")}</button></div>
<div id="ce-results" class="ce-grid"></div><button type="button" id="ce-more" class="ce-pill" hidden>${a("more")}</button><p class="ce-source t-note">${a("source")}</p></section></div>`;
  const detail = `<section class="ce-hero ce-detail-hero"><a class="ce-back t-body" href="${centrePath(l)}">${a("catalogue")}</a><h1 id="ce-name" class="t-hero" tabindex="-1">${name}</h1><p id="ce-place" class="ce-lead t-body"></p><p id="ce-status" class="t-body ce-muted" role="status">${a("loading")}</p><button type="button" id="ce-retry" class="ce-pill" hidden>${a("retry")}</button></section><div id="ce-detail"></div>`;
  return `<!doctype html><html lang="${LANGS[l].tag}"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover"><title>${name}</title><meta name="description" content="${a("description")}"><meta name="robots" content="noindex, nofollow, noarchive"><meta name="theme-color" content="rgb(0, 0, 0)">
<meta property="og:type" content="website"><meta property="og:site_name" content="Mahābhāva Dhāma"><meta property="og:title" content="${name}"><meta property="og:description" content="${a("description")}"><meta property="og:locale" content="${LANGS[l].og}">${mode==="list"?'<meta property="og:url" content="'+esc(ORIGIN+centrePath(l))+'">':""}
<link rel="icon" type="image/svg+xml" href="/favicon.svg"><link rel="apple-touch-icon" href="/apple-touch-icon.png"><link rel="stylesheet" href="${esc(css)}">
</head><body class="dhs centres">
${globalBar(menu)}${localBar(menu)}
<main>${mode==="list"?catalogue:detail}</main>
${footBar(menu)}
<script id="ce-config" type="application/json">${config}</script><script src="${esc(js)}" defer></script>
</body></html>`;
}
export function build(root: string, out: string | null): string[] {
  const text = (f: string) => readFileSync(join(root,f),"utf8"), ui = JSON.parse(text("ui.json")) as UI;
  for (const [k,v] of Object.entries(ui)) if (!Array.isArray(v)||v.length!==2||v.some(x=>typeof x!=="string"||!x.trim())||/[А-Яа-яЁё]/.test(v[0])) throw new Error("centres ui: "+k);
  if (!out) return [];
  const put = (f:string,s:string) => { const to=join(out,f); mkdirSync(dirname(to),{recursive:true});writeFileSync(to,s);return "/"+f; };
  const named=(n:string,ext:string,s:string)=>put(`assets/${n}-${createHash("sha256").update(s).digest("hex").slice(0,10)}.${ext}`,s);
  const land=text("land.path").trim(); if (!/^M[0-9lMz -]+$/.test(land)||!land.endsWith("z")) throw new Error("centres map path");
  const bare=(f:string)=>text(f).replace(/^export /gm,"");
  const css=named("centres","css",text("../standard.css")+"\n"+text("../menu/menu.css")+"\n"+text("centres.css"));
  const js=named("centres","js",bare("../menu/menu.client.js")+"\n"+bare("view.ts")+"\n"+text("client.js"));
  return CENTRE_LANGS.flatMap(l=>[put(`centres-pages/${l}.html`,renderCentres(l,"list",ui,css,js,land)),put(`centres-pages/${l}-detail.html`,renderCentres(l,"detail",ui,css,js,land))]);
}
if ((import.meta as unknown as {main?:boolean}).main) {
  try {console.log(build(import.meta.dirname,process.argv[2]??null).join("\n"));}catch(e){console.error((e as Error).message);process.exit(1);}
}


import { globalBar, localBar, footBar, type Menu } from "../menu/menu";
import { LANGS } from "../langs";
import type { SearchLang } from "./index";
import { searchHref } from "./address";
const WORDS={en:{title:"Search",description:"Search Mahābhāva Dhāma: pages, personalities, books and works.",hint:"Enter a name, title or topic."},ru:{title:"Поиск",description:"Поиск по Махабхаве Дхаме: страницы, личности, книги и труды.",hint:"Введите имя, название или тему."}};
const escape=(s:string)=>s.replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/"/g,"&quot;");
export interface SearchAssets { css:string; client:string; index:string; menu:string }
export function searchPage(l:SearchLang,assets:SearchAssets):string{
 const w=WORDS[l],menu:Menu={l,here:"search",name:w.title,tongues:{en:searchHref("en"),ru:searchHref("ru")},places:[],more:[]};
 return `<!doctype html>
<html lang="${LANGS[l].tag}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>${escape(w.title)} · Mahābhāva Dhāma</title><meta name="description" content="${escape(w.description)}">
<meta name="theme-color" content="black"><meta property="og:type" content="website"><meta property="og:site_name" content="Mahābhāva Dhāma"><meta property="og:title" content="${escape(w.title)}"><meta property="og:description" content="${escape(w.description)}"><meta property="og:locale" content="${LANGS[l].og}">
<link rel="icon" type="image/svg+xml" href="/favicon.svg"><link rel="stylesheet" href="${escape(assets.css)}">
</head><body class="dhs site-search" data-search-index="${escape(assets.index)}">
${globalBar(menu)}${localBar(menu)}
<main><section class="search-hero"><h1>${escape(w.title)}</h1><div id="site-search-content"><form class="search-entry" role="search" action="${searchHref(l)}" method="get"><input name="q" type="search" aria-label="${escape(w.title)}" maxlength="120" placeholder="${escape(w.hint)}" enterkeyhint="search"><button type="submit">${escape(w.title)}</button></form><noscript><p>${l==="ru"?"Для выдачи результатов нужен JavaScript.":"JavaScript is required for results."}</p></noscript></div></section></main>
${footBar(menu)}
<script defer src="${escape(assets.menu)}"></script><script type="module" src="${escape(assets.client)}"></script></body></html>`;
}

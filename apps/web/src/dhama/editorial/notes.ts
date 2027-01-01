/** Архив опубликованных авторских заметок, не пользовательские записи приложения. */
import { at } from "../langs";
import { url } from "../../routes";
import { globalBar, localBar, nextBar, footBar, type Menu } from "../menu/menu";
import { noteSlugs as slugs } from "../langs";
import a from "./sources/dasa-01.json";
import b from "./sources/dasa-02.json";
import c from "./sources/dasa-03.json";
import d from "./sources/dasa-04.json";
import e from "./sources/dasa-05.json";
import f from "./sources/dasa-06.json";

type Entry = { slug: string; date: string; author: string; source: string; articleMedia: unknown[]; translations: { ru: { title: string; paragraphs: string[]; sourceStrongText?: string[] } } };
export const articles: Entry[] = [...a,...b,...c,...d,...e,...f].sort((x,y)=>y.date.localeCompare(x.date));
if (articles.length !== slugs.length || new Set(articles.map(x => x.slug)).size !== slugs.length || articles.some(x => !slugs.includes(x.slug) || x.articleMedia.length || x.author !== "dāsa" || !x.source.startsWith("https://iskcone.com/dasa/"))) throw Error("Не совпал архив заметок");
const esc = (s:string) => s.replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;");
const path = (x: Entry) => at("ru","dasa/" + x.slug);
export function notePage(x: Entry, i: number, css: string, js: string) {
  const v=x.translations.ru, title=esc(v.title), link=path(x), canonical=url(link);
  const branded = v.title + " · dāsa · Махабхава Дхама";
  const metaTitle = branded.length <= 60 ? branded : v.title.length <= 60 ? v.title : x.slug === "chto-mne-do-vsego-etogo-esli-pryamo-seychas-aindra-baba" ? "Что мне до всего этого, если Аиндра Баба играет…" : v.title;
  const summary=esc(v.paragraphs.join(" ").slice(0,155).replace(/\s+\S*$/, ""));
  const date=new Date(x.date+"T00:00:00Z").toLocaleDateString("ru",{day:"numeric",month:"long",year:"numeric",timeZone:"UTC"});
  const menu: Menu={ l:"ru",here:"dasa/"+x.slug,name:"Заметки",title,places:[{label:"Заметка",href:"#note"}],more:[{label:"Все заметки",href:at("ru","dasa","notes")}],tongues:{ru:link} };
  const body=v.paragraphs.map(p=>{
    let text=esc(p);
    for (const strong of v.sourceStrongText ?? []) if (p.includes(strong)) text=text.replace(esc(strong),()=>"<strong>"+esc(strong)+"</strong>");
    return "<p>"+text+"</p>";
  }).join("");
  const next=articles[i+1],prev=articles[i-1];
  return `<!doctype html><html lang="ru"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${esc(metaTitle)}</title><meta name="description" content="${summary}">
<meta name="robots" content="noindex, nofollow, noarchive"><link rel="canonical" href="${canonical}"><link rel="alternate" hreflang="ru" href="${canonical}">
<meta property="og:type" content="article"><meta property="og:title" content="${title}"><meta property="og:description" content="${summary}"><meta property="og:url" content="${canonical}"><meta property="og:image" content="${url("/media/site/9f5feb0637d2f6c112c6.png")}">
<link rel="stylesheet" href="${css}"><link rel="icon" href="/favicon.svg"></head><body class="dhs">
${globalBar(menu)}${localBar(menu)}<main class="journal"><article class="entry" id="note"><header><time datetime="${x.date}">${date}</time><h1 class="t-title">${title}</h1><a class="out" href="${at("ru","dasa")}">dāsa</a></header>
<div class="prose t-sub2">${body}</div>
<nav aria-label="Заметки">${prev?`<a href="${path(prev)}">Новее</a>`:""}<a href="${at("ru","dasa","notes")}">Все заметки</a>${next?`<a href="${path(next)}">Раньше</a>`:""}</nav></article></main>
${nextBar({...menu,here:"dasa"})}${footBar(menu)}<script src="${js}" defer></script></body></html>`;
}

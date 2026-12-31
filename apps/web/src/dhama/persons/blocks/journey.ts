import { atlas } from "../atlas";
import { personHref, personText } from "../person-links";
import { personTitle } from "../person-title";
/** Пять биографий: та же карточка для главы, фотографии, событий и обратных ссылок. */
import { esc, set, type Block, type Persona } from "../kit";
import { HEADS, type Words } from "../heads";
import { at, near, isMore, tonguesOf, type AnyLang } from "../../langs";
import labels from "../journey-ui.json";
import visits from "../visits.json";
import { PLACES, ROAD } from "../../travelsData";

type Ref = { label: string; url: string };
type Item = { name: string; source: number; url?: string; traditional?: boolean; translation?: boolean };
type Part = {
  related?: { href: string; person?: string; label: string }[];
  gallery?: { src:string; author:string; url:string; license:string; licenseUrl:string; date:string; people:string[]; w:number; h:number }[];
  credit?: { place: string; url: string; author: string; license: string; licenseUrl: string };
  moments?: { title: Words; text: Words; source: number }[];
  works?: Item[]; places?: Item[]; people?: { id: string; role: number }[]; sources?: Ref[];
};
const web = (url: string) => { if (!/^https:\/\//.test(url)) throw Error("URL: "+url); return esc(url); };
export const journey: Block = ({ p, lang, ui:common }, s) => {
  const cClose=common("close");
  const l: AnyLang = lang, ui = labels[l], h = p.head, own = s.own as Part;
  const txt = (v: Words) => isMore(lang) ? esc(v[lang]) : set(v[lang], lang);
  const photoNote=(label:string, x:{url:string;author:string;license:string;licenseUrl:string},i:number) => {
    const key="image-info-"+i;
    return `<figcaption><span>${label}</span><button class="jr-info" type="button" aria-label="${ui[10]} · ${ui[4]}" aria-haspopup="dialog" aria-controls="${key}"><span aria-hidden="true">+</span></button></figcaption>
    <dialog id="${key}" class="jr-dialog" aria-labelledby="${key}-name"><form method="dialog"><button type="submit" aria-label="${esc(p.head.short[lang])} · ${esc(cClose)}"><span aria-hidden="true">×</span></button></form>
    <div><h2 class="t-title2" id="${key}-name">${label}</h2><a href="${web(x.url)}">${ui[10]}: ${esc(x.author)} ↗︎</a><br><a href="${web(x.licenseUrl)}">${esc(x.license)} · WebP ↗︎</a></div></dialog>`;
  };
  const refs = (p.story.find(x => x.id === "sources")!.own as Part).sources!;
  const src = (n: number) => {
    if (!refs[n]) throw Error(h.id + ": " + n);
    return `<a class="jr-ref t-card" href="${web(refs[n].url)}" aria-label="${ui[4]}: ${esc(refs[n].label)}">${esc(refs[n].label)} ↗︎</a>`;
  };
  const wrap = (body: string) => `<div class="jr-wrap"><h2 class="t-title">${txt(s.chapter!)}</h2>${body}</div>`;
  if (own.credit) {
    const c = own.credit, img = p.media.view;
    return `<div class="jr-head"><h1>${personTitle(h.name[lang], lang, false)}</h1><p class="t-sub2">${txt(h.description)}</p></div>
    <figure><img src="${esc(h.localImage!)}" width="${img.w}" height="${img.h}" alt="${esc(img.alt![lang])}" fetchpriority="high">
    ${photoNote(txt(s.text!),c,0)}</figure>`;
  }
  if (own.moments) return wrap(`<ol class="jr-time">${own.moments.map((x,i)=>`<li id="moment-${i+1}"><h3 class="t-title2">${txt(x.title)}</h3><p>${personText(txt(x.text),lang,h.id,h.status==="hidden")}</p>${src(x.source)}</li>`).join("")}</ol>`);
  if (own.gallery) return wrap(`<ul class="jr-gallery">${own.gallery.map((x,i)=>`<li><figure><a href="${web(x.url)}"><img loading="lazy" width="${x.w}" height="${x.h}" src="${esc(x.src)}" alt="${esc(x.people.join(", "))}"></a>${photoNote(`<bdi>${esc(x.date)}</bdi> ${esc(x.people.join(", "))}`,x,i+1)}</figure></li>`).join("")}</ul>`);
  if (own.related) return wrap(`<ul class="jr-spots">${own.related.map(x=>`<li><a href="${esc(x.person ? personHref(x.person,lang,h.status==="hidden")! : near(lang,x.href))}"><bdi>${esc(x.person ? HEADS.find(t=>t.id===x.person)!.name[lang] : x.label)}</bdi> ↗︎</a></li>`).join("")}</ul>`);
  if (own.works) return wrap(`<ul class="jr-grid">${own.works.map(x=>`<li><a href="${web(x.url || refs[x.source].url)}"><bdi class="t-sub">${esc(x.name)}</bdi><small class="t-card">${x.translation ? ui[15] : x.traditional ? ui[9] : ui[4]} · ${esc(refs[x.source].label)} ↗︎</small></a></li>`).join("")}</ul>`);
  if (own.places) return wrap(`${atlas(h.id,l,own.places.map(x=>x.name))}<ul class="jr-spots">${own.places.map(x=>`<li><a href="${web(refs[x.source].url)}"><bdi>${esc(x.name)}</bdi> ↗︎</a></li>`).join("")}</ul>`);
  if (own.people) return wrap(`<ul class="jr-grid">${own.people.map(x=>{
    const to = HEADS.find(a=>a.id===x.id)!;
    if(!to || (h.status==="live" && to.status!=="live")) throw Error(h.id+" → "+x.id);
    return `<li><a href="${near(lang,"/"+to.slug)}${to.status==="live"?"":"?preview"}"><small class="t-card">${ui[x.role]}</small><strong class="t-sub">${to.name[lang] ? txt(to.name) : esc(to.name.en)}</strong></a></li>`;
  }).join("")}</ul>`);
  return wrap(`<ol class="jr-refs">${refs.map((x,i)=>`<li><a href="${web(x.url)}"><bdi>${i+1}. ${esc(x.label)} · ${esc(decodeURI(new URL(x.url).pathname).split("/").filter(Boolean).pop() || x.label)}</bdi> ↗︎</a></li>`).join("")}</ol>`);
};

export function verifyJourney(p: Persona) {
  if (!p.head.localImage) return;
  for (const lang of tonguesOf(p.head.slug)) {
    const check = (w?: Words) => { if (!(w as Record<string,string>)?.[lang]?.trim()) throw Error(p.head.id+" "+lang); };
    [p.head.name,p.head.short,p.head.title,p.head.description,p.media.view.alt].forEach(check);
    for (const s of p.story.slice(1)) { check(s.chapter); (s.own as Part).moments?.forEach(x=>{check(x.title);check(x.text);}); }
  }
}
export const hasVisits = (id:string) => Object.prototype.hasOwnProperty.call(visits,id);
export const visitsLabel = (l:AnyLang) => labels[l][2];
export function placesFor(id:string, l: AnyLang) {
  const steps = visits[id as keyof typeof visits];
  if (!steps) return "";
  const rest = id==="prabhupada" ? [...new Set(ROAD.map(x=>parseInt(x,10)))].map(i=>PLACES[i][l==="ru"?0:1]).filter(x=>x&&!steps.some(v=>v.place===x)) : [];
  return `<section class="b-journey" id="visit-index"><div class="jr-wrap"><h2 class="t-title">${visitsLabel(l)}</h2>${atlas(id,l,steps.map(x=>x.place))}<ul class="jr-spots">${steps.map(x=>`<li><a href="#${esc(x.anchor)}"><bdi>${esc(x.place)}</bdi></a></li>`).join("")}</ul>${rest.length?`<details><summary>${labels[l][0]} · 1965–1977</summary><p>${rest.map(esc).join(" · ")}</p></details>`:""}</div></section>`;
}

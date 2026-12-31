import data from "./archive.json";
import labels from "./journey-ui.json";
import { esc } from "./kit";
import type { AnyLang } from "../langs";

export function archive(id:string,l:AnyLang) {
  const ui=labels[l];
  const section=(title:string,body:string)=>`<section class="b-journey"><div class="jr-wrap"><h2 class="t-title">${esc(title)}</h2>${body}</div></section>`;
  const link=(url:string,title:string)=>`<li><a href="${esc(url)}"><bdi>${esc(title)}</bdi> ↗︎</a></li>`;
  const list=(s:string)=>`<ul class="jr-spots">${s}</ul>`;
  if(id==="bhaktisiddhanta") return section(ui[4],list(link("https://archive.org/details/in.ernet.dli.2015.514568","Dainik Nadia Prakash · 1928")+link("https://archive.org/details/in.ernet.dli.2015.92639","The Harmonist · XXVI")+link(data.letter,"B. G. Narasingha · 2006-01-28")+link(data.film,"The Universal Teacher · 2006")));
  if(id==="radhanath-swami") return section(ui[13],list(link("https://listen.kathasindhu.com/","Katha Sindhu")));
  if(id!=="prabhupada") return "";
  return section(ui[12],`<ul class="jr-gallery">${data.photos.map((p,i)=>{
    const caption=esc(p.place+" · "+p.date);
    return `<li><figure><a href="${esc(p.url)}"><img alt="${caption} · ${i+1}" loading="lazy" src="${esc(p.src)}" width="${p.w}" height="${p.h}"></a><figcaption><span><bdi>${caption}</bdi><br><a href="${esc(p.url)}">${esc(p.author)} · ${esc(p.license)} ↗︎</a>${i===0?`<br><a href="${esc(data.lecture)}">${ui[13]} · Allen Ginsberg ↗︎</a>`:""}</span></figcaption></figure></li>`;
  }).join("")}</ul>`);
}

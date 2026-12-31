import feed from "./archive-cities.json";
import { esc } from "./kit";
import { PLACES, ROAD } from "../travelsData";
import coords from "./coordinates.json";
import type { AnyLang } from "../langs";
import labels from "./journey-ui.json";

type Position = { lat:number; lon:number; source:string; precision:string };
const table:Record<string,Position> = coords;
type Sample = { date:string; title:string; url:string };
type Stop = Position & { sample?:Sample[]; count?:number; name:string; dates:string[] };
export function atlas(id:string,l:AnyLang, places:string[]) {
  const all = new Map<string,Stop>();
  for(const name of places) {
    const point = table[name]; if(!point || point.precision==="region") continue;
    all.set(name,{...point,name,dates:[]});
  }
  if(id==="prabhupada") for (const row of ROAD) {
    const [key,ymd] = row.split(" "), pl = PLACES[parseInt(key,10)], name = pl[l==="ru"?0:1];
    if (!name || !pl[1]) continue;
    const point = all.get(name) || { name,lat:pl[2],lon:pl[3],dates:[] as string[],source:"#life",precision:"city" };
    point.dates.push("19"+ymd.slice(0,2)+"-"+ymd.slice(2,4)+(key.endsWith("m")?"":"-"+ymd.slice(4)));
    all.set(name,point);
  }
  const catalog:Record<string,(Position & {name:string;sample:Sample[];count:number})[]>=feed;
  for(const x of catalog[id] || []) {
    const existing=Array.from(all.values()).find(a=>a.name===x.name || (a.lat===x.lat && a.lon===x.lon && id==="prabhupada"));
    if(existing){existing.sample=x.sample;existing.count=x.count;}
    else all.set(x.name,{...x,dates:[]});
  }
  const points=[...all.values()]; if (!points.length) return "";
  const label=labels[l][2], href=(x:Stop)=>`https://www.openstreetmap.org/?mlat=${x.lat}&amp;mlon=${x.lon}#map=${x.precision==="site"?16:11}/${x.lat}/${x.lon}`;
  const details=points.map((x,i)=>`<div class="jr-location"${i?" hidden":""}><a href="${href(x)}" rel="noreferrer"><bdi>${esc(x.name)}</bdi> ↗︎</a> ${x.source.startsWith("https://")?`<a class="t-card" href="${esc(x.source)}">${labels[l][4]} ↗︎</a>`:""}${x.dates.length?`<p dir="ltr">${Array.from(new Set(x.dates)).join(" · ")}</p>`:""}${x.sample?`<details><summary>${labels[l][11]} · ${x.count}</summary>${x.sample.map(a=>`<p><a href="${esc(a.url)}"><bdi>${esc(a.date)}</bdi> · <bdi>${esc(a.title)}</bdi> ↗︎</a></p>`).join("")}</details>`:""}</div>`).join("");
  return `<div class="jr-map"><div class="jr-planet" dir="ltr"><img loading="lazy" alt="" width="2048" height="1024" src="/media/earth/land.webp">${points.map((x,i)=>`<i data-index="${i}" title="${esc(x.name)}" style="left:${(x.lon+180)/3.6}%;top:${(90-x.lat)/1.8}%" class="${i?"":"current"}"></i>`).join("")}</div><select aria-label="${label}">${points.map((x,i)=>`<option value="${i}">${esc(x.name)}</option>`).join("")}</select><div aria-live="polite">${details}</div></div>`;
}

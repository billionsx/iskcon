/** Библиографические записи — не утверждение о наличии текста. Открытие читалки отделено от показа каталога. */
import { useState, type ReactNode } from "react";
import { LANG, tie, tx } from "../../i18n";
import { HubEmpty, HubHeader, HubSearch } from "../../ui/HubHeader";
import { FilterChips } from "../../ui/nav4";
import { plain } from "../search";
import { aboutCard, aboutCards, aboutCounts, aboutGroup, aboutLabels, aboutRoot, aboutSearch, aboutTitle, type AboutCard } from "./cards";
import "./catalog.css";

const flat = (s: string) => plain(s).replace(/[^\p{L}\p{N}]+/gu, " ").trim();
const l = LANG;
function Card({ entry }: { entry: AboutCard }) {
  const v = aboutCard(entry,l);
  return <article className="lib-about-card" data-book={entry.id}>
    <div className="lib-about-cover">
      <span className="lib-about-cover-mark">{v.group}</span>
      <h3>{tie(v.title)}</h3>
      <span className="lib-about-cover-author">{tie(v.author)}</span>
    </div>
    <div className="lib-about-data">
      {v.original && <p className="lib-about-original" lang="en">{v.original}</p>}
      <p>{v.edition}</p>
      <p className="lib-about-state">{v.state}</p>
      {v.note && <p>{v.note}</p>}
      {v.href && <a className="lib-about-read" href={v.href}>{aboutLabels[l].read}</a>}
    </div>
  </article>;
}

export function CatalogShelf({ tools, foot }: { tools?: ReactNode; foot?: ReactNode }) {
 const [q,setQ]=useState(""); const [group,setGroup]=useState("all"); const match=flat(q), groups=aboutGroup(l), counts=aboutCounts(l);
 const entries=aboutCards.filter((e)=>(group==="all"||e.group===group)&&(!match||flat(aboutSearch(e)).includes(match)));
 return <>
   <div className="lib-shelf lib-about-catalog">
     {tools&&<div className="lib-tools">{tools}</div>}
     <a className="lib-about-up" href={(l==="ru"?"/ru":"")+"/prabhupada-books"}>{aboutLabels[l].back}</a>
     <HubHeader eyebrow={tx("Библиотека")} title={tie(aboutTitle[l])} />
     <p className="lib-about-intro">{aboutLabels[l].intro}</p>
     {l==="ru"&&<p className="lib-about-intro-note">{aboutLabels[l].translation}</p>}
     <HubSearch value={q} onChange={setQ} placeholder={tx("Название книги")} ariaLabel={tx("Поиск по библиотеке")} />
     <FilterChips ariaLabel={tx("Разделы")} active={group} onChange={setGroup} items={[{id:"all",label:tx("Все"),count:counts.all},...groups.map(g=>({id:g.id,label:g.name,count:counts[g.id]}))]} />
     {!entries.length?<HubEmpty query={q.trim()} />:<div className="lib-grid lib-about-grid">{entries.map(entry=><Card key={entry.id} entry={entry}/>)}</div>}
   </div>
   {foot}
 </>;
}

export function CatalogLink() {
 return <nav className="lib-about-link" aria-label={aboutTitle[l]}><a href={aboutRoot(l)}>{tie(aboutTitle[l])} <span aria-hidden="true">›</span></a></nav>;
}

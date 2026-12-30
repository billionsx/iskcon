/** Исторические страницы: только личности с достаточной подтверждённой жизненной хронологией. */
import { ORIGIN } from "../../routes";
import { globalBar, localBar, nextBar, footBar, type Menu } from "../menu/menu";
import { LANGS, at, near, type Lang } from "../langs";
import { typeset } from "../type";
import { sitePage } from "../pages";
import { renderHistory } from "./history-view";
import { profileHistory, historyLabels } from "./history";
import profiles from "./profiles.json";
export { profiles };
const esc=(s:string)=>s.replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/"/g,"&quot;");
const label={ en:"Disciples",ru:"Ученики",hi:"शिष्य",bn:"শিষ্য" };
const teacher={
 bhaktisiddhanta:{en:"Śrīla Bhaktisiddhānta Sarasvatī Ṭhākura Prabhupāda",ru:"Шрила Бхактисиддханта Сарасвати Тхакур Прабхупада",hi:"श्रील भक्तिसिद्धान्त सरस्वती ठाकुर प्रभुपाद",bn:"শ্রীল ভক্তিসিদ্ধান্ত সরস্বতী ঠাকুর প্রভুপাদ"},
 "srila-prabhupada":{en:"Śrīla Prabhupāda",ru:"Шрила Прабхупада",hi:"श्रील प्रभुपाद",bn:"শ্রীল প্রভুপাদ"}
};
const returnTo={en:"Back to the disciples",ru:"К ученикам",hi:"शिष्यों की सूची",bn:"শিষ্যদের তালিকা"};
export function profilePage(p: typeof profiles[number],l:Lang,css:string,js:string) {
 const history=profileHistory(p.id,l), words=historyLabels(l);
 const registered=sitePage(p.slug); if(!registered||registered.name[0]!==p.name.en||registered.name[1]!==p.name.ru)throw Error("История: имя страницы не совпадает с единым списком "+p.slug);
 if(history.years!==p.years)throw Error("История: годы жизни не совпадают "+p.id);
 const title=typeset(p.name[l],l), intro=typeset(p.intro[l].replace(/[০-৯]/g,c=>String("০১২৩৪৫৬৭৮৯".indexOf(c))),l), url=ORIGIN+at(l,p.slug), image=ORIGIN+"/share/disciples/"+p.id+"-"+l+".jpg";
 const menu:Menu={l,here:p.slug,name:p.name[l],title:p.name[l],places:[{label:words.chronology,href:"#chronology"}]};
 return `<!doctype html>
<html lang="${LANGS[l].tag}"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover"><meta name="theme-color" content="#000000">
<title>${esc(p.name[l])}</title><meta name="description" content="${esc(p.intro[l])}">
<link rel="canonical" href="${url}">
<meta property="og:type" content="profile"><meta property="og:site_name" content="Mahābhāva Dhāma"><meta property="og:title" content="${esc(p.name[l])}"><meta property="og:description" content="${esc(p.intro[l])}"><meta property="og:url" content="${url}"><meta property="og:image" content="${image}"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta name="twitter:card" content="summary_large_image">
<link rel="icon" type="image/svg+xml" href="/favicon.svg"><link rel="apple-touch-icon" href="/apple-touch-icon.png"><link rel="stylesheet" href="${css}">
</head><body class="dhs disciple-profile">
${globalBar(menu)}${localBar(menu)}
<main class="profile-main">
<section class="profile-hero">
<p class="profile-eyebrow">${esc(label[l])}</p><h1>${esc(title)}</h1><p class="profile-years">${history.years}</p><p class="profile-intro">${esc(intro)}</p>
<a class="profile-teacher" href="${near(l,p.teacher)}">${esc(typeset(teacher[p.teacher as keyof typeof teacher][l],l))}<span aria-hidden="true">&nbsp;›</span></a>
</section>
<section id="chronology">${renderHistory(history,words,true)}</section>
<p class="profile-return"><a class="pill" href="${near(l,p.rosterLink)}">${esc(returnTo[l])}</a></p>
</main>${nextBar(menu)}${footBar(menu)}<script src="${js}" defer></script></body></html>`;
}

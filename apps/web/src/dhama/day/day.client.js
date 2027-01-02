/* Common date window and day page. Only reads one local month/day index. */
(() => {
 const root=document.querySelector("#calendar-day"); if(!root)return;
 const ui=JSON.parse(document.querySelector("#day-ui").textContent), ru=document.documentElement.lang==="ru", lang=ru?"ru":"en";
 const path=ru?"/ru/calendar":"/calendar", $=id=>document.getElementById(id);
 const valid=s=>{if(!/^\d{4}-\d{2}-\d{2}$/.test(s))return false;const [y,m,d]=s.split("-").map(Number),t=new Date(0);t.setUTCFullYear(y,m-1,d);return y>0&&t.getUTCFullYear()===y&&t.getUTCMonth()===m-1&&t.getUTCDate()===d;};
 const format=s=>new Intl.DateTimeFormat(lang,{day:"numeric",month:"long",year:"numeric",timeZone:"UTC"}).format(new Date(s+"T00:00:00Z"));
 const dateInAddress=()=>{const m=location.pathname.match(/^\/(?:ru\/)?calendar\/(\d{4}-\d{2}-\d{2})\/?$/);return m?.[1]||new URLSearchParams(location.search).get("date");};
 const mayapurToday=()=>{const p=new Intl.DateTimeFormat("en-CA",{timeZone:"Asia/Kolkata",year:"numeric",month:"2-digit",day:"2-digit"}).formatToParts(new Date());return ["year","month","day"].map(k=>p.find(v=>v.type===k).value).join("-");};
 const make=(tag,text,cls)=>{const e=document.createElement(tag);if(text!==undefined)e.textContent=text;if(cls)e.className=cls;return e;};
 const localLink=(href,label,cls)=>{if(!/^\/(?:srila-prabhupada|disciples)(?:[?#]|$)/.test(href))return make("span",label,cls);const a=make("a",label,cls);a.href=(ru?"/ru":"")+href;return a;};
 const external=(u,label)=>{try{const x=new URL(u);if(x.protocol!=="https:")return null;const a=make("a",label||x.hostname);a.href=x.href;a.rel="noopener noreferrer";return a;}catch{return null;}};
 const dialog=$("day-dialog"), retry=$("day-retry"), status=$("day-status"), input=$("day-input"), cache=new Map();
 let current=null, revision=0, selected=null, priorFocus=null, controller=null;
 const sources=(entries)=>{const box=make("details",undefined,"dd-sources");box.append(make("summary",ui.sources));const list=make("ul");const used=new Set();for(const s of entries||[]){if(!s)continue;for(const url of s.urls||[]){if(used.has(url))continue;used.add(url);const a=external(url);if(a){const li=make("li");li.append(a);list.append(li);}}}const pages=[...new Set((entries||[]).map(s=>s.page).filter(Boolean))];for(const p of pages.slice(0,1)){const li=make("li");li.append(localLink(p,ui.entry));list.append(li);}box.append(list);return box;};
 const eventTitle=e=>e[lang]||"";
 const placeName=e=>e.uncertainPlace?ui.unsurePlace:e.placeContextOnly?(ui.contextPlace+(e.rawPlace?.[lang]?": "+e.rawPlace[lang]:"")):e.rawPlace?.[lang]||ui.noPlace;
 const detail=e=>{
  priorFocus=document.activeElement; const content=$("day-dialog-content");content.replaceChildren();
  content.append(make("p",format(e.iso),"dd-note"),make("h2",eventTitle(e),"t-title2"),make("p",placeName(e),"dd-note"));
  if(e.count!==undefined)content.append(make("p",ui.members+": "+e.count));
  if(e.context)for(const c of e.context)content.append(make("p",c[lang]));
  if(e.members?.length){const ul=make("ul",undefined,"dd-members");for(const m of e.members){const li=make("li");li.append(localLink(m.page,m.name[lang]));ul.append(li);}content.append(ul);}
  content.append(sources(e.source));
  const a=make("a",ui.datePage,"dd-action");a.href=path+"?date="+e.iso;content.append(a);
  if(!dialog.open)dialog.showModal();$("day-close").focus({preventScroll:true});
 };
 const card=e=>{const li=make("li",undefined,"dd-row"),meta=make("p",format(e.iso)+" · "+placeName(e),"dd-note");li.append(meta);const b=make("button",eventTitle(e),"dd-event");b.type="button";b.addEventListener("click",()=>detail(e));li.append(b);
  if(e.count!==undefined)li.append(make("p",ui.members+": "+e.count,"dd-note"));const a=localLink(e.page,ui.entry,"dd-action");li.append(a);return li;};
 function render(bucket,date){
  const exact=bucket.events.filter(e=>e.iso===date), past=bucket.events.filter(e=>e.iso!==date);
  $("day-heading").textContent=format(date);$("day-selected").replaceChildren(...exact.map(card));$("day-other").replaceChildren(...past.map(card));
  $("day-no-events").hidden=exact.length>0||past.length>0;$("day-selected-section").hidden=!exact.length;$("day-other-section").hidden=!past.length;
  const holds=bucket.disputes.filter(h=>h.iso===date);$("day-disputes").replaceChildren();
  for(const h of holds){const li=make("li");li.append(make("p",h.place?.[lang]||ui.noPlace),make("p",ui.hold));for(const url of h.urls||[]){const a=external(url);if(a)li.append(a);} $("day-disputes").append(li);}
  $("day-hold").hidden=!holds.length;
  $("day-lunar-text").textContent=holds.length?ui.hold:ui.lunarUnavailable;
  $("day-results").hidden=false; status.textContent="";retry.hidden=true;
 }
 async function load(date,force=false){
  const rev=++revision;controller?.abort();controller=null; current=date; selected=null;
  $("day-results").hidden=true;retry.hidden=true;
  if(!valid(date)){status.textContent=ui.invalid;return;}
  input.value=date;$("day-heading").textContent=format(date);status.textContent=ui.loading;
  const md=date.slice(5);let bucket=force?null:cache.get(md);
  if(!bucket){const ac=new AbortController();controller=ac;const timeout=setTimeout(()=>ac.abort(),12000);
   try{const r=await fetch(root.dataset.base+"/"+md+".json",{signal:ac.signal,cache:force?"reload":"default"});if(!r.ok)throw Error("HTTP");bucket=await r.json();if(bucket.md!==md||!Array.isArray(bucket.events)||!Array.isArray(bucket.disputes)||bucket.events.some(e=>!valid(e.iso)||e.iso.slice(5)!==md||!e.dayEligible||e.calendar!=="gregorian"||!e.id||typeof e[lang]!=="string"))throw Error("Format");cache.set(md,bucket);}
   catch{if(rev===revision){status.textContent=ui.error;retry.hidden=false;}return;}finally{clearTimeout(timeout);}
  }
  if(rev!==revision)return;selected=bucket;render(bucket,date);
 }
 function openDate(date){if(!valid(date)){status.textContent=ui.invalid;return;}const u=path+"?date="+date;if(location.pathname+location.search!==u)history.pushState(history.state,"",u);$("day-default").hidden=true;load(date);}
 $("day-form").addEventListener("submit",e=>{e.preventDefault();openDate(input.value);});retry.addEventListener("click",()=>load(current,true));
 dialog.addEventListener("close",()=>{if(priorFocus?.isConnected)priorFocus.focus({preventScroll:true});priorFocus=null;});$("day-close").addEventListener("click",()=>dialog.close());
 dialog.addEventListener("click",e=>{if(e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close();}});
 document.addEventListener("click",e=>{const a=e.target.closest?.("a[data-day-event]");if(!a||e.defaultPrevented||e.button||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;const event=selected?.events.find(x=>x.id===a.dataset.dayEvent&&x.iso===a.dataset.dayIso);if(event){e.preventDefault();detail(event);}});
 window.addEventListener("popstate",()=>{if(dialog.open)dialog.close();const d=dateInAddress();$("day-default").hidden=!!d;load(d??mayapurToday());});
 const onLang=(_e,l)=>{if(!["ru","en"].includes(l)||!current||!valid(current))return false;location.href=(l==="ru"?"/ru":"")+"/calendar?date="+current;return true;};
 wireMenu(document.body,{onLang});wireFoot(document.body,{onLang});
 const initial=dateInAddress();$("day-default").hidden=!!initial;load(initial??mayapurToday());
})();


/* Common date window and shared graph day client. No independent event store. */
(() => {
 const root=document.querySelector("#calendar-day");if(!root)return;
 const config=JSON.parse(document.querySelector("#day-ui").textContent),ui=config.ui,holds=config.holds,ru=document.documentElement.lang==="ru",lang=ru?"ru":"en",prefix=ru?"/ru":"",path=prefix+"/calendar",$=id=>document.getElementById(id);
 const valid=s=>{if(!/^\d{4}-\d{2}-\d{2}$/.test(s))return false;const [y,m,d]=s.split("-").map(Number),t=new Date(0);t.setUTCFullYear(y,m-1,d);return y>0&&t.getUTCFullYear()===y&&t.getUTCMonth()===m-1&&t.getUTCDate()===d;};
 const keyOK=k=>typeof k==="string"&&/^[a-z]+:[A-Za-z0-9._-]{1,110}$/.test(k);
 const format=s=>new Intl.DateTimeFormat(lang,{day:"numeric",month:"long",year:"numeric",timeZone:"UTC"}).format(new Date(s+"T00:00:00Z"));
 const dateInAddress=()=>{const m=location.pathname.match(/^\/(?:ru\/)?calendar\/(\d{4}-\d{2}-\d{2})\/?$/);return m?.[1]||new URLSearchParams(location.search).get("date");};
 const mayapurToday=()=>{const p=new Intl.DateTimeFormat("en-CA",{timeZone:"Asia/Kolkata",year:"numeric",month:"2-digit",day:"2-digit"}).formatToParts(new Date());return ["year","month","day"].map(k=>p.find(v=>v.type===k).value).join("-");};
 const make=(tag,text,cls)=>{const e=document.createElement(tag);if(text!==undefined)e.textContent=text;if(cls)e.className=cls;return e;};
 const graphHref=k=>keyOK(k)?prefix+"/search#"+k:null;
 const internal=(href,label,cls)=>{try{if(typeof href!=="string"||!href.startsWith("/")||href.startsWith("//"))return make("span",label,cls);const u=new URL(href,location.origin);if(u.origin!==location.origin)return make("span",label,cls);const a=make("a",label,cls);a.href=u.pathname+u.search+u.hash;return a;}catch{return make("span",label,cls);}};
 const external=(u,label)=>{try{const x=new URL(u);if(x.protocol!=="https:")return null;const a=make("a",label||x.hostname);a.href=x.href;a.rel="noopener noreferrer";return a;}catch{return null;}};
 const dialog=$("day-dialog"),retry=$("day-retry"),status=$("day-status"),input=$("day-input"),cache=new Map();let current=null,revision=0,selected=null,priorFocus=null,controller=null,cardController=null,cardRevision=0;
 const validHit=h=>h&&keyOK(h.k)&&typeof h.t==="string"&&typeof h.kind==="string";
 const statusLine=(text)=>{const p=make("p",text,"dd-note");p.setAttribute("role","status");return p;};
 async function fetchJson(url,ac,force=false){const timeout=setTimeout(()=>ac.abort(),12000);try{const r=await fetch(url,{signal:ac.signal,cache:force?"reload":"default"});if(!r.ok)throw Error("HTTP");return await r.json();}finally{clearTimeout(timeout);}}
 const groupLinks=(g)=>{const sec=make("section",undefined,"dd-subsection");sec.append(make("h3",g.t+" · "+g.n,"t-sub"));const ul=make("ul",undefined,"dd-members");
 for(const h of g.hits){const li=make("li");li.append(internal(h.href||graphHref(h.k),h.t));if(h.s)li.append(make("p",h.s,"dd-note"));ul.append(li);}sec.append(ul);return sec;};
 function baseDetail(h){const box=$("day-dialog-content");box.replaceChildren(make("p",format(h.d),"dd-note"),make("h2",h.t,"t-title2"));
 if(h.s)box.append(make("p",h.s,"dd-note"));
 if(holds.some(x=>x.iso===h.d))box.append(statusLine(holds.find(x=>x.iso===h.d).kind==="event-date"?ui.recordHold:ui.hold));
 if(h.href)box.append(internal(h.href,ui.entry,"dd-action"));
 box.append(internal(graphHref(h.k),ui.moreInGraph,"dd-action"));
 const a=make("a",ui.datePage,"dd-action");a.href=path+"?date="+h.d;box.append(a);return box;};
 async function cardDetails(h,force=false){const rev=++cardRevision;cardController?.abort();const ac=new AbortController();cardController=ac;const box=baseDetail(h),state=statusLine(ui.loading);box.append(state);
  try{const c=await fetchJson("/api/find/card?"+new URLSearchParams({l:lang,k:h.k}),ac,force);
   if(!validHit(c)||c.k!==h.k||c.kind!=="event"||!Array.isArray(c.groups)||c.groups.some(g=>!g||typeof g.t!=="string"||!Number.isInteger(g.n)||g.n<0||!Array.isArray(g.hits)||g.hits.some(x=>!validHit(x))))throw Error("Format");
   if(rev!==cardRevision||!dialog.open)return;state.remove();if(c.text)box.append(make("p",String(c.text)));
   for(const g of c.groups)if(g.hits.length)box.append(groupLinks(g));
  }catch{if(rev!==cardRevision||!dialog.open)return;state.textContent=ui.error;const btn=make("button",ui.retry,"dd-button");btn.type="button";btn.addEventListener("click",()=>cardDetails(h,true));box.append(btn);}
 }
 const detail=h=>{priorFocus=document.activeElement;baseDetail(h);if(!dialog.open)dialog.showModal();$("day-close").focus({preventScroll:true});cardDetails(h);};
 const eventRow=(h,exact=false)=>{const li=make("li",undefined,"dd-row");if(!exact)li.append(make("p",format(h.d),"dd-note"));const b=make("button",h.t,"dd-event");b.type="button";b.addEventListener("click",()=>detail(h));li.append(b);if(h.s)li.append(make("p",h.s,"dd-note"));return li;};
 function render(bucket,date){const exact=bucket.hits.filter(e=>e.d===date),past=bucket.hits.filter(e=>e.d!==date);
  $("day-heading").textContent=format(date);$("day-selected").replaceChildren(...exact.map(e=>eventRow(e,true)));$("day-other").replaceChildren(...past.map(e=>eventRow(e)));
  $("day-no-events").hidden=exact.length>0||past.length>0;$("day-selected-section").hidden=!exact.length;$("day-other-section").hidden=!past.length;$("day-truncated").hidden=bucket.hits.length<200;
  const conflict=holds.filter(h=>h.iso===date);$("day-disputes").replaceChildren();
  for(const h of conflict){const li=make("li");li.append(make("p",h.place?.[lang]||ui.noPlace),make("p",h.kind==="event-date"?ui.recordHold:ui.hold));for(const u of h.urls||[]){const a=external(u);if(a)li.append(a);}$("day-disputes").append(li);}
  $("day-hold").hidden=!conflict.length;$("day-lunar-text").textContent=conflict.some(h=>h.kind!=="event-date")?ui.hold:ui.lunarUnavailable;
  $("day-results").hidden=false;status.textContent="";retry.hidden=true;
 }
 async function load(date,force=false){const rev=++revision;controller?.abort();controller=null;current=date;selected=null;if(dialog.open)dialog.close();$("day-results").hidden=true;retry.hidden=true;
  if(!valid(date)){$("day-heading").textContent=ui.title;status.textContent=ui.invalid;return;}
  input.value=date;$("day-heading").textContent=format(date);status.textContent=ui.loading;
  const md=date.slice(5);let bucket=force?null:cache.get(md);
  if(!bucket){const ac=new AbortController();controller=ac;
   try{const v=await fetchJson("/api/find/day?"+new URLSearchParams({l:lang,d:md}),ac,force);if(v.d!==md||!Array.isArray(v.hits)||v.hits.some(h=>!validHit(h)||h.kind!=="event"||!valid(h.d)||h.d.slice(5)!==md)||new Set(v.hits.map(h=>h.k)).size!==v.hits.length)throw Error("Format");bucket=v;cache.set(md,bucket);}
   catch{if(rev===revision){status.textContent=ui.error;retry.hidden=false;}return;}
  }
  if(rev!==revision)return;selected=bucket;render(bucket,date);
 }
 function openDate(date){if(!valid(date)){status.textContent=ui.invalid;return;}const u=path+"?date="+date;if(location.pathname+location.search!==u)history.pushState(history.state,"",u);$("day-default").hidden=true;load(date);}
 $("day-form").addEventListener("submit",e=>{e.preventDefault();openDate(input.value);});retry.addEventListener("click",()=>load(current,true));
 dialog.addEventListener("close",()=>{cardRevision++;cardController?.abort();if(priorFocus?.isConnected)priorFocus.focus({preventScroll:true});priorFocus=null;});$("day-close").addEventListener("click",()=>dialog.close());
 dialog.addEventListener("click",e=>{if(e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close();}});
 // Existing day links outside this review surface remain ordinary exact calendar links.
 window.addEventListener("popstate",()=>{const d=dateInAddress();$("day-default").hidden=!!d;load(d??mayapurToday());});
 const onLang=(_e,l)=>{if(!["ru","en"].includes(l)||!current||!valid(current))return false;location.href=(l==="ru"?"/ru":"")+"/calendar?date="+current;return true;};
 wireMenu(document.body,{onLang});wireFoot(document.body,{onLang});
 const initial=dateInAddress();$("day-default").hidden=!!initial;load(initial??mayapurToday());
})();

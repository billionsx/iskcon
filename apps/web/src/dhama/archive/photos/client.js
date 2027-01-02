async function wirePhotos() {
 const {first,films,total,indexUrl,u,l,cities,mapUrl,placeCssUrl}=JSON.parse(document.getElementById("ph-data").textContent);
 const $=s=>document.querySelector(s),grid=$(".ph-grid"),form=$(".ph-filter"),dialog=$(".ph-dialog"),stage=$(".ph-image-stage"),count=$("#ph-count"),reset=form.querySelector('[type=reset]');
 const toolbar=$(".ph-toolbar"),period=$("#ph-period"),tools=$(".ph-grid-tools"),crop=$(".ph-crop");
 const status=$("#ph-address-status"),indexError=$("#ph-index-error"),retry=$("#ph-retry");
 const esc=s=>s.replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/"/g,"&quot;");
 const num=n=>String(n).replace(/\B(?=(\d{3})+(?!\d))/g,"\u00a0");
 const photoURL=(p,kind)=>"/media/sp-archive/"+kind+"/"+p.id+(kind==="o"?".jpg":".webp");
 const fields=["q","year","place","author","film","month","city"];
 const loc=g=>l==="ru"?g.placeRu:g.place,credit=g=>l==="ru"?g.authorRu:g.author;
 const facts=p=>p.caption?{...p.fact,year:p.caption.year||p.fact.year,place:p.caption.place||p.fact.place,placeRu:p.caption.placeRu||p.fact.placeRu,author:p.caption.author||p.fact.author,authorRu:p.caption.authorRu||p.fact.authorRu}:p.fact;
 const description=p=>p.caption?[l==="ru"?p.caption.activityRu:p.caption.activity,l==="ru"?p.caption.eventRu:p.caption.event].filter(Boolean).join(" · "):"";
 const dateLabel=p=>p.caption?.date?new Intl.DateTimeFormat(l==="ru"?"ru-RU":"en-US",{year:"numeric",month:"long",day:"numeric",timeZone:"UTC"}).format(new Date(p.caption.date+"T00:00:00Z")):facts(p).year;
 const alt=p=>[u.title,loc(facts(p)),dateLabel(p),description(p)].filter(Boolean).join(", ");
 const norm=s=>String(s||"").normalize("NFKD").replace(/\p{M}/gu,"").toLowerCase().replace(/[-‐‑‒–—−_]/g," ").trim().replace(/\s+/g," ");
 const filmBy=new Map(films.map(f=>[f.id,f])),firstBy=new Map(first.map(p=>[p.id,p]));
 const overview=$(".ph-overview"),views=$(".ph-view-bar"),filterDialog=$(".ph-filter-dialog"),filterButton=$(".ph-open-filters");
 let viewMode="years",pendingMap=null;
 const mapSection=$(".ph-map-section"),cityFilter=$(".ph-city-filter");
 const maps=wirePhotoMap({cities,mapUrl,placeCssUrl,u,l,photoURL,facts,localFetch,openCity,showLocation:fromPhotoToMap});
 function cityMatches(p,city){if(!city)return true;const c=maps.cityFor(p);return city==="unknown"?!facts(p).place:city==="unmapped"?!!facts(p).place&&!c:c?.id===city;}
 function openCity(id){if(id!=="unknown"&&id!=="unmapped"&&!maps.byId.has(id))return;nav("photos",{city:id,mapPlace:""});views.querySelector('[data-view="photos"]').focus({preventScroll:true});}
 function fromPhotoToMap(id){if(!current||!dialog.open)return;pendingMap=id;dialog.close();}
 function syncCity(){const key=form.elements.city.value,c=maps.byId.get(key);cityFilter.hidden=!key;cityFilter.textContent=key?(c?.name[l]||(key==="unknown"?u.noPlace:u.noCity))+" ×":"";if(key)cityFilter.setAttribute("aria-label",u.removeFilter+": "+cityFilter.textContent.slice(0,-2));}
 if("ResizeObserver" in window)new ResizeObserver(()=>$(".ph-library").style.setProperty("--ph-view-h",views.offsetHeight+"px")).observe(views);

 const monthFor=p=>p.caption?.date?.slice(0,7)||(p.personLink?.month&&p.personLink.year?p.personLink.year+"-"+p.personLink.month:"");
 function viewFromURL(){
  const params=new URLSearchParams(location.search),v=params.get("view");
  if(/^#ct\d{2}-\d{3}$/i.test(location.hash))return "photos";
  return ["years","trips","photos","map"].includes(v)?v:fields.some(k=>params.get(k))?"photos":"years";
 }
 function useView(v){const prev=viewMode;viewMode=v;grid.hidden=v!=="photos";overview.hidden=v==="photos"||v==="map";mapSection.hidden=v!=="map";tools.hidden=v!=="photos";overview.setAttribute("aria-label",v==="years"?u.years:u.trips);for(const b of views.querySelectorAll("[data-view]"))b.setAttribute("aria-pressed",String(b.dataset.view===v));if(v==="map"&&prev!=="map"){period.textContent=u.map;maps.activate(true,filtered);}else if(prev==="map"&&v!=="map")maps.activate(false,[]);syncCity();}
 function nav(v,values={}){
  history.replaceState({...history.state,phReturn:{top:scrollY,focus:document.activeElement?.dataset?.overviewKey||""}},"",location.href);
  const params=new URLSearchParams(location.search);params.set("view",v);if(v!=="map")params.delete("mapPlace");
  for(const [k,value] of Object.entries(values)){if(value)params.set(k,value);else params.delete(k);}
  history.pushState(null,"",location.pathname+"?"+params);hash();
  window.scrollTo({top:Math.max(0,scrollY+$(".ph-library").getBoundingClientRect().top-stickyBottom()+toolbar.offsetHeight),behavior:"instant"});
 }
 function renderOverview(){
  const groups=new Map();
  for(const p of filtered){const g=facts(p),year=g.year||"unknown",place=g.place||"unknown",month=monthFor(p)||"unknown",key=viewMode==="years"?year:JSON.stringify([year,place,month]);let entry=groups.get(key);
   if(!entry)groups.set(key,entry={p,year,place,month,n:0,key});entry.n++;
  }
  // Years are ordered by the chronology; trips retain the recorded place and only
  // split into a month when the picture itself has reliable month evidence.
  const rows=[...groups.values()];
  if(viewMode==="trips")rows.sort((a,b)=>(a.year==="unknown"?"9999":a.year).localeCompare(b.year==="unknown"?"9999":b.year)||Number(a.place==="unknown")-Number(b.place==="unknown")||a.place.localeCompare(b.place,"en")||Number(a.month==="unknown")-Number(b.month==="unknown")||a.month.localeCompare(b.month));
  const nodes=rows.map(row=>{
   const p=row.p,g=facts(p),b=document.createElement("a");b.className="ph-overview-card";b.dataset.overviewKey=row.key;
   const values=viewMode==="years"?{year:row.year,place:"",month:""}:{year:row.year,place:row.place,month:row.month};
   let target=new URLSearchParams(location.search);target.set("view",viewMode==="years"?"trips":"photos");for(const [k,v] of Object.entries(values)){if(v)target.set(k,v);else target.delete(k);}
   b.href="?"+target;const img=new Image();img.alt="";img.width=p.width;img.height=p.height;img.loading="lazy";img.decoding="async";img.src=photoURL(p,"small");img.style.objectPosition=attention(p);
   const label=document.createElement("span");label.className="ph-overview-label";const title=document.createElement("b"),sub=document.createElement("small");
   const y=row.year==="unknown"?u.unknownYear:row.year,month=row.month==="unknown"?"":new Intl.DateTimeFormat(l==="ru"?"ru-RU":"en-US",{month:"long",year:"numeric",timeZone:"UTC"}).format(new Date(row.month+"-01T00:00:00Z"));
   title.textContent=viewMode==="years"?y:(loc(g)||u.unknown);sub.textContent=viewMode==="years"?loc(g):month||y;label.append(title,sub);b.append(img,label);
   b.setAttribute("aria-label",[title.textContent,sub.textContent,num(row.n)+" "+(row.n===1?u.one:u.result)].filter(Boolean).join(", "));
   b.addEventListener("click",e=>{if(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey||e.button!==0)return;e.preventDefault();nav(viewMode==="years"?"trips":"photos",values);});return b;
  });
  overview.replaceChildren(...nodes);
  period.textContent=viewMode==="years"?u.years:u.trips;
 }
 views.addEventListener("click",e=>{const b=e.target.closest("[data-view],.ph-city-filter");if(!b||!ready)return;if(b===cityFilter){form.elements.city.value="";save();apply(true);return;}if(b.dataset.view===viewMode)return;nav(b.dataset.view,b.dataset.view==="years"?{year:"",place:"",month:"",city:""}:b.dataset.view==="trips"?{place:"",month:"",city:""}:{});});
 if("IntersectionObserver" in window){const observer=new IntersectionObserver(entries=>views.classList.toggle("ph-nav-away",!entries[0].isIntersecting));observer.observe($(".ph-library"));}
 function syncFacets(){
  const q=query(),n=["year","place","author","month","city"].filter(k=>q[k]).length;filterButton.textContent=u.filter+(n?" · "+n:"");filterButton.setAttribute("aria-pressed",String(n>0));const monthButton=$(".ph-remove-month");monthButton.hidden=!q.month;monthButton.textContent=q.month?(q.month==="unknown"?u.unknownMonth:new Intl.DateTimeFormat(l==="ru"?"ru-RU":"en-US",{month:"long",year:"numeric",timeZone:"UTC"}).format(new Date(q.month+"-01T00:00:00Z")))+" ×":"";
  for(const facet of filterDialog.querySelectorAll("[data-facet]")){const k=facet.dataset.facet,select=form.elements[k],v=select.value;facet.querySelector("summary b").textContent=select.selectedOptions[0]?.textContent||"";for(const b of facet.querySelectorAll("[data-value]"))b.setAttribute("aria-pressed",String(b.dataset.value===v));}
 }
 filterButton.addEventListener("click",()=>{if(!ready)return;syncFacets();filterDialog.showModal();filterDialog.querySelector(".ph-filter-done").focus();});
 filterDialog.querySelector(".ph-filter-done").addEventListener("click",()=>filterDialog.close());
 filterDialog.addEventListener("close",()=>{filterButton.focus({preventScroll:true});});
 filterDialog.addEventListener("click",e=>{if(e.target===filterDialog){filterDialog.close();return;}if(e.target=== $(".ph-remove-month")){form.elements.month.value="";save();apply(true);return;}const b=e.target.closest("[data-field][data-value]");if(!b)return;form.elements[b.dataset.field].value=b.dataset.value;if(b.dataset.field==="year"||b.dataset.field==="place")form.elements.month.value="";save();apply(true);syncFacets();});

 let photos=[],byId=new Map(),filtered=[],position=new Map(),ready=false,initBusy=false,cols=3,tileWidth=0,rowGap=1,offsets=[],rows=[],rowByIndex=[],extent=0,raf=0,layoutW=0,focusCode=null;
 let periodFx=null,density=null,leading=0,unknownLeading=0,whole=false,pinch=null,suppressClickUntil=0,wheelTime=-Infinity;
 const gridClamp=(n,a,b)=>Math.min(b,Math.max(a,n));
 let image=$(".ph-large"),epoch=0,pending=null,timer=null,current=null,openerCode=null,openerY=0,openerW=0,openerH=0,ownHistory=false;
 const rollCache=new Map(),rollWait=new Map(),queue=[];let activeLoads=0;
 function validPath(path,film){return typeof path==="string"&&new RegExp("^/assets/photos-"+film+"-[a-f0-9]{10}\\.json$").test(path);}
 function localFetch(path){return fetch(path,{credentials:"same-origin"}).then(r=>{if(!r.ok)throw Error("archive "+r.status);return r.json()});}
 function parseIndex(data){
  if(data.total!==total||!Array.isArray(data.films)||data.films.length!==films.length)throw Error("archive count");
  const all=[],by=new Map();
  for(let i=0;i<data.films.length;i++){
   const f=data.films[i],m=films[i];if(f.id!==m.id||f.rows.length!==m.count||!validPath(m.path,m.id)||!Array.isArray(f.groups))throw Error("film index");
   for(const g of f.groups)if(!g||![g.year,g.place,g.placeRu,g.author,g.authorRu].every(s=>typeof s==="string"))throw Error("group index");
   let last=0;
   for(const [n,width,height,gid,attention] of f.rows){let id=f.id+"-"+String(n).padStart(3,"0");if(![n,width,height,gid].every(Number.isInteger)||n<=last||n>999||width<=0||height<=0||!f.groups[gid]||by.has(id))throw Error("photo index");let p={id,film:f.id,width,height,gid,fact:f.groups[gid]};if(attention!==undefined){if(!Array.isArray(attention)||attention.length!==2||!attention.every(v=>Number.isFinite(v)&&v>=0&&v<=1))throw Error("photo attention");p.attention=attention;}all.push(p);by.set(id,p);last=n;}
  }
  if(all.length!==total||first.some(p=>!by.has(p.id)||by.get(p.id).width!==p.width||by.get(p.id).height!==p.height||JSON.stringify(by.get(p.id).fact)!==JSON.stringify(p.fact)))throw Error("archive bootstrap");
  if(!data.captions||typeof data.captions!=="object"||Array.isArray(data.captions))throw Error("caption index");
  for(const [id,c] of Object.entries(data.captions)){
   const p=by.get(id);if(!p||!c||c.id!==id||![c.source,c.year,c.place,c.placeRu,c.author,c.authorRu,c.activity,c.activityRu,c.event,c.eventRu].every(v=>typeof v==="string")||c.year&&!/^\d{4}$/.test(c.year)||!!c.place!==!!c.placeRu||!!c.author!==!!c.authorRu||!!c.activity!==!!c.activityRu||!!c.event!==!!c.eventRu||!c.year&&!c.place&&!c.author&&!c.activity&&!c.event)throw Error("caption identity");
   const u=new URL(c.source);if(u.origin!=="https://yoga.krishna.com"||u.pathname!=="/cgi-bin/ImageFolio42/imageFolio.cgi"||u.searchParams.get("action")!=="view"||u.searchParams.get("image")!==id.toUpperCase()+".jpg"||u.searchParams.get("link")!=="Prabhupada_Photos"||[...u.searchParams.keys()].join(",")!=="action,image,img,link,tt"||!/^\d+$/.test(u.searchParams.get("img")||"")||u.searchParams.get("tt")!==""||u.hash||u.username||u.password)throw Error("caption source");
   if(c.eventSource!==undefined&&(!c.event||typeof c.eventSource!=="string"||!/^https:\/\/vedabase\.io\/en\/library\/(?:letters|transcripts|spl)\/[a-z0-9/-]+\/$/.test(c.eventSource)))throw Error("caption event source");
   if(c.date!==undefined||c.dateSource!==undefined){if(typeof c.date!=="string"||!/^\d{4}-\d{2}-\d{2}$/.test(c.date)||c.date.slice(0,4)!==c.year||!c.event||typeof c.dateSource!=="string"||!/^https:\/\/vedabase\.io\/en\/library\/(?:letters|transcripts|spl)\/[a-z0-9/-]+\/$/.test(c.dateSource))throw Error("caption day");const d=new Date(c.date+"T00:00:00Z");if(!Number.isFinite(d.getTime())||d.toISOString().slice(0,10)!==c.date)throw Error("caption day");}
   for(const k of ["year","place","placeRu","author","authorRu"])if(c[k]&&p.fact[k]&&c[k]!==p.fact[k])throw Error("caption conflict");
   p.caption=c;
  }
  if(!Array.isArray(data.journalEvents))throw Error("journal events index");
  for(const e of data.journalEvents){
   if(!e||!filmBy.has(e.film)||!Number.isInteger(e.first)||!Number.isInteger(e.last)||e.first<1||e.last<e.first||e.last>999||!Number.isInteger(e.journalRow)||e.journalRow<1||!/^\d{4}$/.test(e.year)||![e.place,e.placeRu,e.event,e.eventRu].every(v=>typeof v==="string"&&v.trim())||e.scope!=="journal-range"||e.source!=="https://yoga.krishna.com/sp/_index.pdf#page=1"||!/^https:\/\/vedabase\.io\/en\/library\/(?:letters|transcripts|spl)\/[a-z0-9/-]+\/$/.test(e.corroboration))throw Error("journal events identity");
   for(let n=e.first;n<=e.last;n++){
    const p=by.get(e.film+"-"+String(n).padStart(3,"0")),g=p?.fact;
    if(!g||p.journalEvent||g.journalRow!==e.journalRow||g.year!==e.year||g.place!==e.place||g.placeRu!==e.placeRu)throw Error("journal event conflict");
    p.journalEvent=e;
   }
  }
  if(!Array.isArray(data.people))throw Error("photo people index");
  for(const r of data.people){const p=by.get(r.frame);if(!p||p.personLink||r.relation!=="pictured"||r.status!=="accepted"||r.frame!=="ct14-094"||r.person!=="sp-f77f6b2cdd2e0c51cf598819"||r.source!=="https://devoteesvaishnava.blogspot.com/2010_03_08_archive.html?m=0"||r.sourceAuthor!=="Hari Sauri dāsa"||r.sourceAuthorRu!=="Хари Шаури дас"||r.sourceImageCode!==r.frame.toUpperCase()||r.name!=="Buddhimanta"||r.nameRu!=="Буддхиманта"||r.month!=="07"||p.fact.year!==r.year||p.fact.place!==r.place||p.fact.placeRu!==r.placeRu||![r.description,r.descriptionRu].every(v=>typeof v==="string"&&v.trim()))throw Error("photo person identity");p.personLink=r;}
  // Exactly the same grouping/order as the bootstrap, independent of interface language.
  const ranked=all.map(p=>({p,g:facts(p)})).sort((a,b)=>a.p.id.localeCompare(b.p.id,"en")),firstPlace=new Map();
  for(const {p,g} of ranked){const key=JSON.stringify([g.year,g.place]);if(!firstPlace.has(key))firstPlace.set(key,p.id);}
  const chronological=ranked.sort((a,b)=>(a.g.year||"9999").localeCompare(b.g.year||"9999","en")||Number(!a.g.place)-Number(!b.g.place)||firstPlace.get(JSON.stringify([a.g.year,a.g.place])).localeCompare(firstPlace.get(JSON.stringify([b.g.year,b.g.place])),"en")||a.p.id.localeCompare(b.p.id,"en")).map(x=>x.p);
  if(first.some((p,i)=>chronological[i]?.id!==p.id))throw Error("archive order");
  return [chronological,by];
 }
 function validateRoll(data,id){
  const m=filmBy.get(id);if(data.film!==id||data.rows.length!==m.count||!Array.isArray(data.groups))throw Error("roll mismatch");
  const map=new Map();
  for(const [n,width,height,sourceWidth,sourceHeight,source,gid] of data.rows){
   const code=id+"-"+String(n).padStart(3,"0"),p=byId.get(code),fact=data.groups[gid];
   if(!p||map.has(code)||p.width!==width||p.height!==height||p.gid!==gid||JSON.stringify(p.fact)!==JSON.stringify(fact)||!Number.isInteger(sourceWidth)||!Number.isInteger(sourceHeight)||sourceWidth<width||sourceHeight<height||!/^https:\/\/vanimedia\.org\/w\/images\//.test(source)||!source.endsWith("/"+code.toUpperCase()+".JPG"))throw Error("roll identity");
   map.set(code,{...p,sourceWidth,sourceHeight,source});
  }
  return map;
 }
 function wanted(id){return current?.film===id&&dialog.open||!!grid.querySelector('[data-film-id="'+id+'"]');}
 function pump(){
  while(activeLoads<4&&queue.length){const job=queue.shift();
   if(!wanted(job.id)){rollWait.delete(job.id);job.reject(Error("stale film"));continue;}
   activeLoads++;
   localFetch(filmBy.get(job.id).path).then(data=>{
    const value=validateRoll(data,job.id);rollCache.set(job.id,value);
    while(rollCache.size>8)rollCache.delete(rollCache.keys().next().value);
    job.resolve(value);
   },job.reject).catch(job.reject).finally(()=>{activeLoads--;rollWait.delete(job.id);pump();});
  }
 }
 function roll(id){
  if(rollCache.has(id)){const v=rollCache.get(id);rollCache.delete(id);rollCache.set(id,v);return Promise.resolve(v);}
  if(rollWait.has(id))return rollWait.get(id);
  const promise=new Promise((resolve,reject)=>queue.push({id,resolve,reject}));rollWait.set(id,promise);pump();return promise;
 }
 function getPhoto(p){return firstBy.has(p.id)?Promise.resolve({...p,...firstBy.get(p.id)}):roll(p.film).then(m=>{if(!m.has(p.id))throw Error("missing photograph");return m.get(p.id);});}
 function markPreviewFailure(img){
  const tile=img.closest(".ph-tile");if(!tile||tile.classList.contains("ph-unavailable"))return;
  tile.classList.add("ph-unavailable");img.hidden=true;
  const notice=document.createElement("span");notice.className="ph-preview-status t-card";notice.textContent=u.previewError;notice.setAttribute("aria-hidden","true");tile.append(notice);
  tile.setAttribute("aria-label",tile.getAttribute("aria-label")+" · "+u.previewError);
 }
 grid.addEventListener("error",e=>{if(e.target instanceof HTMLImageElement)markPreviewFailure(e.target);},true);
 function checkPreviews(){grid.querySelectorAll("img:not([hidden])").forEach(img=>{if(img.complete&&!img.naturalWidth)markPreviewFailure(img);});}
 // Crop around an optional normalized attention point, otherwise upper third.
 // This is a geometric fallback, not facial recognition. Do not manufacture points.
 function attention(p){
  const focus=p.attention;
  const [x,y]=Array.isArray(focus)&&focus.length===2&&focus.every(v=>Number.isFinite(v)&&v>=0&&v<=1)?focus:[.5,1/3];
  const pos=(n,v)=>n<=1?50:gridClamp((n*v-.5)/(n-1)*100,0,100);
  return pos(p.width/p.height,x)+"% "+pos(p.height/p.width,y)+"%";
 }
 function tile(p,eager=false){
  const article=document.createElement("article");article.id=p.id;article.dataset.filmId=p.film;
  const a=document.createElement("a");a.className="ph-tile";a.href="#"+p.id;a.dataset.photo=p.id;a.style.setProperty("--ph-focus",attention(p));a.setAttribute("aria-label",[u.open,loc(facts(p)),dateLabel(p)].filter(Boolean).join(", "));article.append(a);
  article.dataset.state="pending";
  return article;
 }
 function hydrateTile(article,p,eager){
  const a=article.querySelector("a");if(!a.style.getPropertyValue("--ph-focus")||p.attention)a.style.setProperty("--ph-focus",attention(p));
  const existing=article.querySelector("img");if(existing){if(eager&&existing.loading!=="eager")existing.loading="eager";return;}if(article.dataset.state==="error")return;
  // Preview address, geometry and caption are already available from the compact index.
  // Full roll details remain lazy until opening a photograph.
  const img=new Image();img.width=p.width;img.height=p.height;img.loading=eager?"eager":"lazy";img.decoding="async";img.alt=alt(p);img.src=photoURL(p,"small");
  a.replaceChildren(img);article.dataset.state="ready";
  if(img.complete&&!img.naturalWidth)markPreviewFailure(img);
 }
 function columnRange(){
  const css=getComputedStyle(grid),gap=parseFloat(css.columnGap)||1,w=grid.clientWidth;
  return {min:Math.min(2,Math.max(1,Math.floor((w+gap)/(44+gap)))),max:Math.max(1,Math.min(12,Math.floor((w+gap)/(80+gap))))};
 }
 function layout(){
  const css=getComputedStyle(grid),range=columnRange();cols=gridClamp(density??(matchMedia("(min-width:1069px)").matches?6:matchMedia("(min-width:735px)").matches?5:3),range.min,range.max);
  leading=gridClamp(leading,0,cols-1);grid.style.setProperty("--ph-cols",cols);
  rowGap=parseFloat(css.rowGap)||1;const colGap=parseFloat(css.columnGap)||1;layoutW=grid.clientWidth;tileWidth=(layoutW-colGap*(cols-1))/cols;
  offsets=[0];rows=[];rowByIndex=[];
  const unknown=filtered.findIndex(p=>!facts(p).year);
  function add(start,end,lead,h,heading=false){
   const i=rows.length;rows.push({start,end,lead,heading});offsets.push(offsets[i]+h+rowGap);
   for(let j=start;j<end;j++)rowByIndex[j]=i;
  }
  function part(start,end,lead){
   for(let i=start;i<end;){const next=Math.min(end,i+cols-lead);add(i,next,lead,tileWidth);lead=0;i=next;}
  }
  if(unknown<0)part(0,filtered.length,leading);
  else{
   part(0,unknown,leading);
   add(unknown,unknown,0,44,true);
   part(unknown,filtered.length,unknown===0?leading:gridClamp(unknownLeading,0,cols-1));
  }
  extent=Math.max(0,offsets[offsets.length-1]-rowGap);
  tools.querySelector('[data-step="1"]').disabled=cols>=range.max;
  tools.querySelector('[data-step="-1"]').disabled=cols<=range.min;
 }
 function gridTop(){return grid.getBoundingClientRect().top+scrollY;}
 function rowAt(y){if(!rows.length)return 0;let a=0,b=rows.length-1;while(a<b){let m=Math.ceil((a+b)/2);if(offsets[m]<=y)a=m;else b=m-1;}return a;}
 function readingTop(){return toolbar.getBoundingClientRect().bottom;}
 function stickyBottom(){return (parseFloat(getComputedStyle(toolbar).top)||52)+toolbar.offsetHeight;}
 function periodAt(row){
  const p=filtered[rows[row]?.start];
  return p?[dateLabel(p)||u.unknownYear,loc(facts(p))].filter(Boolean).join(" · "):"";
 }
 function renderWindow(forceIndex=null){
  if(!ready||viewMode!=="photos"||dialog.open&&forceIndex===null)return;
  if(!rows.length){grid.style.paddingTop=grid.style.paddingBottom="0px";grid.replaceChildren();period.textContent="";return;}
  const visibleTop=Math.max(0,readingTop()+scrollY-gridTop());
  let top=visibleTop,end=Math.max(top,scrollY+innerHeight-gridTop());
  if(forceIndex!==null){top=offsets[rowByIndex[forceIndex]];end=top+innerHeight;}
  const startRow=Math.max(0,rowAt(top-innerHeight)),endRow=Math.min(rows.length,rowAt(end+innerHeight)+1);
  const wanted=[];
  for(let r=startRow;r<endRow;r++){
   const row=rows[r];
   if(row.heading){wanted.push({id:"ph-undated",heading:true});continue;}
   for(let j=row.start;j<row.end;j++)wanted.push({id:filtered[j].id,p:filtered[j],col:j===row.start?row.lead+1:null,eager:offsets[r+1]>=top&&offsets[r]<=end});
  }
  const ids=new Set(wanted.map(x=>x.id));
  grid.style.paddingTop=offsets[startRow]+"px";grid.style.paddingBottom=Math.max(0,extent-(offsets[endRow]-rowGap))+"px";
  const active=document.activeElement?.closest?.("[data-photo]"),activeCode=active?.dataset.photo;
  if(activeCode&&!ids.has(activeCode)){focusCode=activeCode;grid.focus({preventScroll:true});}
  const existing=new Map([...grid.children].map(el=>[el.id,el]));
  for(const el of [...grid.children])if(!ids.has(el.id)){el.remove();existing.delete(el.id);}
  let cursor=grid.firstElementChild;
  for(const item of wanted){
   let el=existing.get(item.id);
   if(item.heading){if(!el){el=document.createElement("h2");el.id=item.id;el.className="ph-undated t-card";el.textContent=u.unknownYear;}}
   else{
    if(!el)el=tile(item.p);else if(!el.dataset.filmId)el.dataset.filmId=item.p.film;
    el.style.gridColumnStart=item.col?String(item.col):"";
   }
   if(el!==cursor)grid.insertBefore(el,cursor);cursor=el.nextElementSibling;
  }
  for(const {id,p,eager} of wanted)if(p){const el=document.getElementById(id);if(el)hydrateTile(el,p,eager);}
  checkPreviews();
  const label=periodAt(rowAt(forceIndex===null?visibleTop:top));if(period.textContent!==label){period.textContent=label;periodFx?.cancel();if(!matchMedia("(prefers-reduced-motion: reduce)").matches)periodFx=period.animate([{opacity:.5},{opacity:1}],{duration:160,easing:"ease-out"});}
 }
 function scrollToIndex(i){if(!Number.isInteger(i)||i<0||i>=filtered.length)return;renderWindow(i);window.scrollTo({top:Math.max(0,gridTop()+offsets[rowByIndex[i]]-stickyBottom()),behavior:"instant"});}
 function focusIndex(i){scrollToIndex(i);let a=grid.querySelector('[data-photo="'+filtered[i]?.id+'"]');if(a){a.focus({preventScroll:true});focusCode=filtered[i].id;}}
 function schedule(){if(!raf)raf=requestAnimationFrame(()=>{raf=0;if(ready&&!dialog.open&&viewMode==="photos"){if(layoutW!==grid.clientWidth)layout();renderWindow();}});}
 window.addEventListener("scroll",schedule,{passive:true});
 window.addEventListener("resize",()=>{if(!ready||viewMode!=="photos")return;const oldIndex=rows[rowAt(Math.max(0,scrollY+readingTop()-gridTop()))]?.start,anchor=filtered[oldIndex]?.id;leading=unknownLeading=0;layout();if(!dialog.open&&anchor&&scrollY+readingTop()>gridTop())scrollToIndex(position.get(anchor));else schedule();},{passive:true});
 function pointAt(x,y){
  const el=document.elementFromPoint(x,y)?.closest("[data-photo]"),idx=position.get(el?.dataset.photo);
  if(idx===undefined||!grid.contains(el))return null;
  const box=el.getBoundingClientRect();
  return {idx,x,y,fy:gridClamp((y-box.top)/box.height,0,1)};
 }
 function centerAnchor(){
  const x=grid.getBoundingClientRect().left+grid.clientWidth/2,y=(Math.max(readingTop(),grid.getBoundingClientRect().top)+Math.min(innerHeight,grid.getBoundingClientRect().bottom))/2;
  const point=pointAt(x,y);if(point)return point;
  const row=rows[rowAt(Math.max(0,scrollY+readingTop()-gridTop()))];
  return row&&{idx:row.start,x,y:Math.max(y,readingTop()+tileWidth/2),fy:.5};
 }
 function reflow(n,anchor){
  if(!ready||!anchor||!filtered[anchor.idx])return;
  const range=columnRange();n=gridClamp(n,range.min,range.max);if(n===cols)return;
  density=n;leading=0;layout();
  const gap=parseFloat(getComputedStyle(grid).columnGap)||1;
  const target=gridClamp(Math.floor((anchor.x-grid.getBoundingClientRect().left)/(tileWidth+gap)),0,cols-1);
  const unknown=filtered.findIndex(p=>!facts(p).year);
  // One partial initial row preserves the focal column. For the undated section,
  // maintain its own row alignment independently of preceding dated photographs.
  const sectionStart=unknown>0&&anchor.idx>=unknown?unknown:0;
  leading=(target-(anchor.idx-sectionStart)%cols+cols)%cols;
  if(sectionStart){leading=0;unknownLeading=(target-(anchor.idx-sectionStart)%cols+cols)%cols;}else unknownLeading=0;
  layout();renderWindow(anchor.idx);
  window.scrollTo({top:Math.max(0,gridTop()+offsets[rowByIndex[anchor.idx]]+anchor.fy*tileWidth-anchor.y),behavior:"instant"});
  renderWindow();
 }
 tools.addEventListener("click",e=>{
  const button=e.target.closest("[data-step]");if(button)reflow(cols+Number(button.dataset.step),centerAnchor());
 });
 crop.addEventListener("click",()=>{whole=!whole;grid.classList.toggle("ph-whole",whole);crop.setAttribute("aria-pressed",String(whole));crop.textContent=whole?u.whole:u.square;});
 const distance=(a,b)=>Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY);
 grid.addEventListener("touchstart",e=>{
  if(!ready||e.touches.length!==2)return;const [a,b]=e.touches,x=(a.clientX+b.clientX)/2,y=(a.clientY+b.clientY)/2,anchor=pointAt(x,y);
  if(!anchor)return;e.preventDefault();pinch={anchor,start:distance(a,b),cols};suppressClickUntil=performance.now()+400;
 },{passive:false});
 grid.addEventListener("touchmove",e=>{
  if(!pinch||e.touches.length!==2)return;e.preventDefault();const [a,b]=e.touches;
  if(pinch.start>8){pinch.anchor.x=(a.clientX+b.clientX)/2;pinch.anchor.y=(a.clientY+b.clientY)/2;reflow(Math.round(pinch.cols/(distance(a,b)/pinch.start)),pinch.anchor);}
 },{passive:false});
 const endPinch=()=>{if(pinch)suppressClickUntil=performance.now()+400;pinch=null;};
 grid.addEventListener("touchend",endPinch);grid.addEventListener("touchcancel",endPinch);
 // Trackpad pinching is exposed either as a control-wheel or Safari gesture event.
 grid.addEventListener("wheel",e=>{if(!ready||!e.ctrlKey)return;const anchor=pointAt(e.clientX,e.clientY);if(!anchor)return;e.preventDefault();if(performance.now()-wheelTime>140){wheelTime=performance.now();reflow(cols+(e.deltaY<0?-1:1),anchor);}}, {passive:false});
 grid.addEventListener("gesturestart",e=>{const anchor=pointAt(e.clientX,e.clientY);if(pinch){e.preventDefault();return;}if(!anchor)return;e.preventDefault();pinch={anchor,cols,trackpad:true};},{passive:false});
 grid.addEventListener("gesturechange",e=>{if(!pinch)return;e.preventDefault();if(!pinch.trackpad)return;if(Number.isFinite(e.scale)&&e.scale>0)reflow(Math.round(pinch.cols/e.scale),pinch.anchor);},{passive:false});
 grid.addEventListener("gestureend",endPinch);
 function query(){return Object.fromEntries(fields.map(k=>[k,form.elements[k].value]));}
 function matches(p,q){
  const g=facts(p);if(!cityMatches(p,q.city))return false;if(q.author&&(q.author==="unknown"?!!g.author:g.author!==q.author)||q.month&&(q.month==="unknown"?!!monthFor(p):monthFor(p)!==q.month))return false;if(q.film&&p.film!==q.film||q.year&&(q.year==="unknown"?!!g.year:g.year!==q.year)||q.place&&(q.place==="unknown"?!!g.place:g.place!==q.place))return false;
  let text=q.q,dayTokens=[...text.matchAll(/(?:^|\s)(\d{4}-\d{2}-\d{2}|\d{2}\.\d{2}\.\d{4})(?=\s|$)/g)];
  for(const match of dayTokens){const raw=match[1],day=raw.includes(".")?raw.split(".").reverse().join("-"):raw;if(p.caption?.date!==day)return false;text=text.replace(raw," ");}
  const terms=norm(text).split(" ").filter(Boolean),words=[p.id,g.year,g.place,g.placeRu,g.author,g.authorRu,p.caption?.activity,p.caption?.activityRu,p.caption?.event,p.caption?.eventRu,p.journalEvent?.event,p.journalEvent?.eventRu,p.personLink?.name,p.personLink?.nameRu,p.personLink?.description,p.personLink?.descriptionRu].map(norm),frame=p.id.split("-")[1];
  for(let i=0;i<terms.length;i++){let t=terms[i];if(/^ct\d{2}$/.test(t)&&/^\d{1,6}$/.test(terms[i+1]||"")){let n=terms[++i];if(p.film!==t||!(n.length<3?frame.startsWith(n):Number(n)===Number(frame)))return false;}else if(/^\d{1,6}$/.test(t)){if(t!==g.year&&Number(t)!==Number(frame))return false;}else if(!words.some(w=>w.includes(t)))return false;}return true;
 }
 function save(){const p=new URLSearchParams(location.search);for(const k of fields){const v=form.elements[k].value;if(v)p.set(k,v);else p.delete(k);}p.set("view",viewMode==="map"?"map":fields.some(k=>form.elements[k].value)?"photos":viewMode);useView(p.get("view"));history.replaceState(history.state,"",location.pathname+(p.size?"?"+p:"")+location.hash);}
 function apply(moveTop=false){
  const q=query();filtered=photos.filter(p=>matches(p,q));position=new Map(filtered.map((p,i)=>[p.id,i]));
  count.textContent=filtered.length?num(filtered.length)+" "+(filtered.length===1?u.one:u.result):u.empty;reset.hidden=!fields.some(k=>q[k]);
  syncFacets();syncCity();if(viewMode==="map"){maps.update(filtered);return;}if(viewMode!=="photos"){renderOverview();return;}
  leading=unknownLeading=0;if(moveTop&&scrollY>gridTop())window.scrollTo({top:Math.max(0,gridTop()-readingTop()),behavior:"instant"});layout();renderWindow();
 }
 form.addEventListener("submit",e=>e.preventDefault());
 form.addEventListener("input",()=>{if(ready){save();apply(true);}});
 form.addEventListener("change",e=>{if(ready&&e.target.matches("select")){save();apply(true);}});
 form.addEventListener("reset",()=>requestAnimationFrame(()=>{if(ready){form.elements.film.value=form.elements.month.value=form.elements.city.value="";save();apply(true);form.elements.q.focus();}}));
 grid.addEventListener("keydown",e=>{if(e.key!=="Tab"||!ready||dialog.open)return;const p=document.activeElement?.dataset?.photo||focusCode,idx=position.get(p),next=idx+(e.shiftKey?-1:1);if(idx!==undefined&&next>=0&&next<filtered.length&&(document.activeElement===grid||!grid.querySelector('[data-photo="'+filtered[next].id+'"]'))){e.preventDefault();focusIndex(next);}});
 grid.addEventListener("focusin",e=>{if(e.target.dataset.photo)focusCode=e.target.dataset.photo;});
 // The tile, not the scroll offset of the first photo, anchors the return.
 // A ring shows only for the keyboard: a tap opens the photo without it.
 let keys=false;addEventListener("keydown",()=>{keys=true;dialog.classList.remove("ph-pointer");},true);addEventListener("pointerdown",()=>{keys=false;},true);
 const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));
 const frame=$(".ph-frame"),track=$(".ph-track"),scrim=$(".ph-scrim"),panel=$(".ph-cap");
 const zoomButton=$(".ph-zoom"),infoButton=$(".ph-info"),preview=$(".ph-preview");
 const reduced=matchMedia("(prefers-reduced-motion: reduce)");

 const pointers=new Map();
 let scale=1,x=0,y=0,drag=null,dx=0,dy=0,closing=false,tapTimer,lastTap,notice;
 function animate(el,frames,ms=300){
  if(reduced.matches||!el.animate)return;
  return el.animate(frames,{duration:ms,easing:"cubic-bezier(0,0,.5,1)"});
 }
 function interrupt(){
  for(const el of [frame,track,scrim,panel])el.getAnimations().forEach(a=>a.cancel());
 }
 function fit(){
  const w=stage.clientWidth,h=stage.clientHeight;
  const ratio=Math.min(w/current.width,h/current.height);
  return {w,h,pw:current.width*ratio,ph:current.height*ratio};
 }
 function paint(){
  const {w,h,pw,ph}=fit();
  const mx=Math.max(0,(pw*scale-w)/2),my=Math.max(0,(ph*scale-h)/2);
  x=clamp(x,-mx,mx);y=clamp(y,-my,my);
  frame.style.transform="translate("+x+"px,"+y+"px) scale("+scale+")";
  dialog.classList.toggle("ph-zoomed",scale>1);
  zoomButton.setAttribute("aria-label",scale>1?u.fit:u.zoom);
 }
 function zoom(next,cx=0,cy=0,oldX=cx,oldY=cy){
  const {pw}=fit(),to=clamp(next,1,Math.max(3,current.width/Math.max(1,pw)));
  x=cx+(x-oldX)*to/scale;y=cy+(y-oldY)*to/scale;scale=to;
  paint();
 }
 function centre(clientX,clientY){
  const r=stage.getBoundingClientRect();
  return [clientX-r.left-r.width/2,clientY-r.top-r.height/2];
 }
 function toggleZoom(cx,cy){
  const before=frame.style.transform;
  zoom(scale>1?1:2.5,cx,cy);
  animate(frame,[{transform:before},{transform:frame.style.transform}]);
 }
 function clearTaps(){clearTimeout(tapTimer);lastTap=null;}
 function quiet(on){
  if(on&&!panel.hidden){info(false);return;}
  if(on)dialog.focus({preventScroll:true});
  dialog.classList.toggle("ph-quiet",on);
  paint();
 }
 function info(open){
  if(open)quiet(false);
  infoButton.setAttribute("aria-expanded",String(open));
  panel.hidden=!open;maps.info(open);paint();
  if(open){
   $(".ph-info-body").scrollTop=0;
   $(".ph-done").focus({preventScroll:true});
   const from=matchMedia("(min-width:1069px)").matches?"translateX(100%)":"translateY(100%)";
   animate(panel,[{transform:from},{transform:"none"}],400);
  }else infoButton.focus({preventScroll:true});
 }
 function positionTile(){
  if(viewMode!=="photos")return null;
  const idx=position.get(current.id);
  if(idx===undefined)return null;
  if(layoutW!==grid.clientWidth)layout();
  const find=()=>grid.querySelector('[data-photo="'+current.id+'"]');
  const r=find()?.getBoundingClientRect();
  if(!r||r.bottom<=stickyBottom()||r.top>=innerHeight)scrollToIndex(idx);
  return find();
 }
 function tileTransform(el){
  const a=el.getBoundingClientRect(),b=stage.getBoundingClientRect(),{pw}=fit();
  return "translate("+(a.left+a.width/2-b.left-b.width/2)+"px,"+(a.top+a.height/2-b.top-b.height/2)+"px) scale("+(a.width/pw)+")";
 }
 function fly(tile,back=false){
  if(!tile||!tile.clientWidth||!stage.clientWidth)return;
  const reverseIfNeeded=list=>back?list.reverse():list;
  const normal=frame.style.transform;
  const small=tileTransform(tile);
  animate(scrim,reverseIfNeeded([{opacity:0},{opacity:1}]));
  if(reduced.matches)return;
  stage.classList.add("ph-flight");
  const a=animate(frame,reverseIfNeeded([{transform:small},{transform:normal}]));
  const cleanup=()=>{stage.classList.remove("ph-flight");};
  if(a)a.finished.then(cleanup,cleanup);else cleanup();
  return a;
 }
 function resetGesture(){
  pointers.clear();drag=null;dx=dy=0;
  track.style.transform="";scrim.style.opacity="";
 }
 function clearMedia(){
  epoch++;clearTimeout(timer);timer=null;
  if(pending){pending.removeAttribute("src");pending=null;}
  image.hidden=true;image.removeAttribute("src");image.alt="";
  $(".ph-loading").hidden=true;$(".ph-error").hidden=true;stage.setAttribute("aria-busy","false");
 }
 function fillPreview(el,p){
  el.hidden=true;el.removeAttribute("src");
  if(!p)return;
  el.onload=()=>{el.hidden=false;};
  el.onerror=()=>{el.hidden=true;};
  el.src=photoURL(p,"small");
  if(el.complete&&el.naturalWidth)el.hidden=false;
 }
 function loadMedia(p){
  const request=epoch,candidate=new Image();
  candidate.className="ph-large";candidate.alt=alt(p);candidate.draggable=false;candidate.decoding="async";pending=candidate;
  const relevant=()=>epoch===request&&dialog.open&&current?.id===p.id;
  function finish(ok){
   if(!relevant())return;
   epoch++;clearTimeout(timer);timer=null;pending=null;$(".ph-loading").hidden=true;
   stage.setAttribute("aria-busy","false");
   if(ok){image.replaceWith(candidate);image=candidate;image.hidden=false;}
   else{candidate.removeAttribute("src");$(".ph-error").hidden=false;info(true);}
  }
  timer=setTimeout(()=>finish(false),10000);
  candidate.addEventListener("error",()=>finish(false),{once:true});
  candidate.addEventListener("load",()=>{if(candidate.decode)candidate.decode().then(()=>finish(true),()=>finish(false));else finish(candidate.naturalWidth>0);},{once:true});
  candidate.src=photoURL(p,"full");
 }
 function setFor(p){return position.has(p.id)?filtered:photos;}
 function show(id,push,clicked=null){
  const p=byId.get(id);if(!p)return;status.textContent="";if(!push&&dialog.open&&current?.id===id)return;
  if(closing)return;
  const firstOpen=!dialog.open;current=p;
  interrupt();resetGesture();clearTaps();clearMedia();
  clearTimeout(notice);$(".ph-share-status").textContent="";
  scale=1;x=y=0;$(".ph-info-body").scrollTop=0;
  if(firstOpen){
   const saved=!push&&history.state?.photo===true?history.state:null;openerCode=saved?.openerPhoto||clicked?.dataset.photo||p.id;openerY=saved?.openerY??scrollY;openerW=saved?.openerW??innerWidth;openerH=saved?.openerH??innerHeight;ownHistory=!!saved;
   dialog.showModal();document.documentElement.style.overflow="hidden";dialog.classList.toggle("ph-pointer",!keys);$(".ph-close").focus();
  }
  if(push){if(firstOpen){history.pushState({...history.state,photo:true,openerPhoto:openerCode,openerY,openerW,openerH},"","#"+p.id);ownHistory=true;}else history.replaceState(history.state,"","#"+p.id);}
  const g=facts(p);$("#ph-caption").textContent=[loc(g),p.caption?.date?dateLabel(p):g.year&&(p.personLink?.year===g.year?u.personMonth+" "+(l==="ru"?g.year+" года":g.year):l==="ru"?g.year+" год":g.year)].filter(Boolean).join(" · ");$("#ph-caption").hidden=!$("#ph-caption").textContent;dialog.dataset.current=p.id;
  const activity=$(".ph-activity"),evidence=$(".ph-caption-source");activity.textContent=description(p);activity.hidden=!activity.textContent;$(".ph-title b").textContent=$("#ph-caption").textContent;$(".ph-title span").textContent=[activity.textContent,p.personLink?(l==="ru"?p.personLink.nameRu+" дас":p.personLink.name+" dāsa"):""].filter(Boolean).join(" · ");evidence.hidden=!p.caption;if(p.caption)evidence.href=p.caption.source;else evidence.removeAttribute("href");
  const group=p.journalEvent,context=$(".ph-journal-context");context.hidden=!group||!!p.caption?.event&&p.caption.event===group.event;context.textContent=group?u.journalContext+": "+(l==="ru"?group.eventRu:group.event):"";
  for(const [cls,url] of [["journal",group?.source],["event",p.caption?.eventSource||group?.corroboration],["date",p.caption?.dateSource===(p.caption?.eventSource||group?.corroboration)?null:p.caption?.dateSource]]){const a=$(".ph-"+cls+"-source");a.hidden=!url;if(url)a.href=url;else a.removeAttribute("href");}
  maps.photo(p,!panel.hidden);
  const person=p.personLink,personRow=$(".ph-people");personRow.replaceChildren();personRow.hidden=!person;
  $(".ph-person-source")?.remove();
  if(person){const link=document.createElement("a");link.className="ph-person";link.href=(l==="ru"?"/ru":"")+"/disciples#"+person.person;link.textContent=l==="ru"?person.nameRu+" дас":person.name+" dāsa";const description=document.createElement("span");description.textContent=" · "+(l==="ru"?person.descriptionRu:person.description);personRow.append(link,description);const source=document.createElement("a");source.className="ph-person-source";source.href=person.source;source.target="_blank";source.rel="noopener";source.textContent=(l==="ru"?person.sourceAuthorRu:person.sourceAuthor)+" ↗︎";$(".ph-links").append(source);}
  $(".ph-source").hidden=true;$(".ph-credit-separator").hidden=true;
  const original=$(".ph-original");original.href=photoURL(p,"o");
  const marker=history.state?.personReturn;
  if(marker&&marker.frame===p.id&&person&&marker.person===person.person&&performance.getEntriesByType("navigation")[0]?.type==="back_forward")requestAnimationFrame(()=>restorePersonFocus());
  const set=setFor(p),index=set.indexOf(p);
  $(".ph-prev").disabled=index<=0;$(".ph-next").disabled=index>=set.length-1;
  if(document.activeElement?.matches(".ph-prev:disabled,.ph-next:disabled"))infoButton.focus({preventScroll:true});
  paint();
  fillPreview(preview,p);
  fillPreview($(".ph-before"),set[index-1]);
  fillPreview($(".ph-after"),set[index+1]);
  if(firstOpen)fly(clicked||positionTile());
  $(".ph-loading").hidden=false;stage.setAttribute("aria-busy","true");
  const request=epoch;
  getPhoto(p).then(detail=>{
   if(epoch!==request||!dialog.open||current?.id!==p.id)return;
   const source=$(".ph-source");
   source.href=detail.source;source.textContent=(credit(g)||u.source)+" ↗︎";
   source.hidden=false;$(".ph-credit-separator").hidden=false;
   loadMedia(detail);
  },()=>{
   if(epoch!==request||!dialog.open||current?.id!==p.id)return;
   $(".ph-loading").hidden=true;$(".ph-error").hidden=false;
   stage.setAttribute("aria-busy","false");info(true);
  });
 }
 function move(n,speed=0){
  if(!current||closing)return;
  const set=setFor(current),p=set[set.indexOf(current)+n];
  if(!p)return rebound();
  const from=dx+n*stage.clientWidth;
  show(p.id,true);
  animate(track,[{transform:"translateX("+from+"px)"},{transform:"none"}],speed?clamp(Math.abs(from/speed),100,300):300);
 }
 function dismiss(){
  if(!dialog.open||closing)return;
  closing=true;interrupt();clearTaps();
  const offset=dy;
  resetGesture();
  frame.style.transform="translate("+x+"px,"+(y+offset)+"px) scale("+scale+")";
  const a=fly(positionTile(),true);
  const done=()=>{
   if(!dialog.open||!closing)return;
   if(ownHistory){ownHistory=false;history.back();}
   else{history.replaceState(history.state,"",location.pathname+location.search);dialog.close();}
  };
  if(a)a.finished.then(done,done);else done();
 }
 grid.addEventListener("click",e=>{
  if(performance.now()<suppressClickUntil){e.preventDefault();return;}
  const a=e.target.closest("[data-photo]");
  if(!a||!ready||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey||e.button!==0)return;
  e.preventDefault();show(a.dataset.photo,true,a);
 });
 grid.addEventListener("keydown",e=>{
  if(e.key===" "&&ready&&e.target.dataset.photo){e.preventDefault();if(!e.repeat)show(e.target.dataset.photo,true,e.target);}
 });
 $(".ph-close").addEventListener("click",dismiss);
 $(".ph-prev").addEventListener("click",()=>move(-1));$(".ph-next").addEventListener("click",()=>move(1));
 infoButton.addEventListener("click",()=>info(panel.hidden));
 $(".ph-done").addEventListener("click",()=>info(false));
 zoomButton.addEventListener("click",()=>toggleZoom(0,0));
 $(".ph-share").addEventListener("click",async()=>{
  const id=current.id,url=location.origin+location.pathname+"#"+id;
  if(navigator.share){
   try{await navigator.share({title:u.title,url});return;}
   catch(e){if(e.name==="AbortError")return;}
  }
  let message=u.copied;
  try{await navigator.clipboard.writeText(url);}catch{message=u.shareError;}
  if(id!==current?.id)return;
  const msg=$(".ph-share-status");msg.textContent=message;
  clearTimeout(notice);notice=setTimeout(()=>msg.textContent="",2500);
 });
 dialog.addEventListener("cancel",e=>{e.preventDefault();dismiss();});
 dialog.addEventListener("click",e=>{if(e.target===dialog||e.target===scrim||e.target===$(".ph-viewport"))dismiss();});
 dialog.addEventListener("close",()=>{
  if(dialog.open)return;
  interrupt();clearMedia();resetGesture();clearTaps();
  document.documentElement.style.overflow="";closing=false;ownHistory=false;
  dialog.classList.remove("ph-quiet","ph-zoomed");
  panel.hidden=true;maps.photo(null,false);infoButton.setAttribute("aria-expanded","false");
  for(const el of [preview,$(".ph-before"),$(".ph-after")])fillPreview(el,null);
  const same=innerWidth===openerW&&innerHeight===openerH&&current.id===openerCode;
  if(same)window.scrollTo({top:openerY,behavior:"instant"});
  const a=positionTile();current=null;delete dialog.dataset.current;
  if(pendingMap){const id=pendingMap;pendingMap=null;nav("map",{q:"",film:"",year:"",place:"",author:"",month:"",city:"",mapPlace:id});views.querySelector('[data-view="map"]').focus({preventScroll:true});return;}
  if(!a){form.elements.q.focus({preventScroll:true});return;}
  a.focus({preventScroll:true});focusCode=a.dataset.photo;
  const top=scrollY;
  requestAnimationFrame(()=>requestAnimationFrame(()=>{
   if(!dialog.open&&a===document.activeElement&&a.isConnected)window.scrollTo({top,behavior:"instant"});
  }));
 });
 dialog.addEventListener("keydown",e=>{
  if(e.altKey||e.ctrlKey||e.metaKey)return;
  if(e.key==="Tab"){
   if(dialog.classList.contains("ph-quiet"))quiet(false);
   const stops=[...dialog.querySelectorAll("button:not(:disabled),a[href]")].filter(el=>el.getClientRects().length>0);
   const first=stops[0],last=stops[stops.length-1];if(!first)return;
   if(e.shiftKey&&(document.activeElement===first||!stops.includes(document.activeElement))){e.preventDefault();last.focus();}
   else if(!e.shiftKey&&(document.activeElement===last||!stops.includes(document.activeElement))){e.preventDefault();first.focus();}
  }else if(e.key==="ArrowLeft"||e.key==="ArrowRight"){e.preventDefault();move(e.key==="ArrowLeft"?-1:1);}
  else if(e.key===" "&&(e.target===dialog||e.target.matches(".ph-close,.ph-image-stage"))){e.preventDefault();if(!e.repeat)dismiss();}
  else if(e.key==="i")info(panel.hidden);
  else if(e.key==="+"||e.key==="="||e.key==="-"){e.preventDefault();zoom(scale*(e.key==="-"?.7:1.4));}
 });
 // A single pointer pans a zoomed photo; only overshoot turns the page.
 function pair(){
  const [a,b]=pointers.values();
  const [cx,cy]=centre((a.clientX+b.clientX)/2,(a.clientY+b.clientY)/2);
  return {cx,cy,distance:Math.max(1,Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY))};
 }
 function rebound(){
  const transform=track.style.transform;
  resetGesture();
  if(transform)animate(track,[{transform},{transform:"none"}]);
 }
 function tap(e){
  const [cx,cy]=centre(e.clientX,e.clientY),{pw,ph}=fit();
  if(Math.abs(cx-x)>pw*scale/2||Math.abs(cy-y)>ph*scale/2){dismiss();return;}
  if(lastTap&&Math.hypot(cx-lastTap.cx,cy-lastTap.cy)<32){
   clearTaps();
   if(e.pointerType==="mouse")dismiss();else toggleZoom(cx,cy);
   return;
  }
  clearTaps();lastTap={cx,cy};
  tapTimer=setTimeout(()=>{lastTap=null;if(dialog.open&&!closing)quiet(!dialog.classList.contains("ph-quiet"));},280);
 }
 stage.addEventListener("pointerdown",e=>{
  if(closing||e.button!==0||pointers.size>=2)return;
  interrupt();
  if(stage.hasPointerCapture&&e.isTrusted)stage.setPointerCapture(e.pointerId);
  pointers.set(e.pointerId,e);
  if(pointers.size===2){
   clearTaps();drag={pair:pair()};dx=dy=0;track.style.transform="";scrim.style.opacity="";
  }else drag={sx:e.clientX,sy:e.clientY,x,y,last:e,vx:0,vy:0};
 });
 function follow(e){
  if(!drag||!pointers.has(e.pointerId))return;
  pointers.set(e.pointerId,e);
  if(drag.pair){
   const a=drag.pair,b=pair();
   zoom(scale*b.distance/a.distance,b.cx,b.cy,a.cx,a.cy);drag.pair=b;return;
  }
  const tx=e.clientX-drag.sx,ty=e.clientY-drag.sy;
  if(!drag.axis){
   if(Math.hypot(tx,ty)<6)return;
   drag.axis=Math.abs(tx)>Math.abs(ty)?"x":"y";clearTaps();
  }
  const dt=e.timeStamp-drag.last.timeStamp;
  if(dt>0&&(e.clientX!==drag.last.clientX||e.clientY!==drag.last.clientY)){
   drag.vx=(e.clientX-drag.last.clientX)/dt;drag.vy=(e.clientY-drag.last.clientY)/dt;drag.last=e;
  }
  if(scale>1){x=drag.x+tx;y=drag.y+ty;paint();}
  const w=stage.clientWidth,h=stage.clientHeight;
  dx=drag.axis==="x"?clamp(drag.x+tx-x,-w,w):0;
  dy=drag.axis==="y"&&scale===1?clamp(ty,-h,h):0;
  if(dx>0&&$(".ph-prev").disabled||dx<0&&$(".ph-next").disabled)dx*=.18;
  if(dy>0)scrim.style.opacity=String(1-dy/h);else scrim.style.opacity="";
  track.style.transform="translate("+dx+"px,"+dy+"px)";
 }
 stage.addEventListener("pointermove",follow);
 stage.addEventListener("pointercancel",rebound);
 stage.addEventListener("lostpointercapture",e=>{if(pointers.has(e.pointerId))rebound();});
 stage.addEventListener("pointerup",e=>{
  if(!drag||!pointers.has(e.pointerId))return;
  follow(e);pointers.delete(e.pointerId);
  if(drag.pair){
   const [last]=pointers.values();
   drag={sx:last.clientX,sy:last.clientY,x,y,last,vx:0,vy:0,pinched:true};return;
  }
  if(!drag.axis){
   if(!drag.pinched)tap(e);drag=null;return;
  }
  const fresh=e.timeStamp-drag.last.timeStamp<90;
  const vx=fresh?clamp(drag.vx,-3,3):0,vy=fresh?clamp(drag.vy,-3,3):0;
  if(Math.abs(dx)>12&&Math.abs(dx+vx*130)>stage.clientWidth*.2&&dx*(dx+vx*130)>0)move(dx>0?-1:1,Math.abs(vx));
  else if(dy>12&&dy+vy*130>stage.clientHeight*.17)dismiss();
  else{if(dy< -12&&dy+vy*130< -stage.clientHeight*.12)info(true);rebound();}
 });
 stage.addEventListener("wheel",e=>{
  if(!e.metaKey&&!e.ctrlKey)return;
  e.preventDefault();interrupt();
  zoom(scale*Math.exp(-.01*e.deltaY),...centre(e.clientX,e.clientY));
 },{passive:false});
 let startScale;
 stage.addEventListener("gesturestart",e=>{if(!pointers.size){e.preventDefault();startScale=scale;}},{passive:false});
 stage.addEventListener("gesturechange",e=>{
  if(!pointers.size&&startScale){e.preventDefault();zoom(startScale*e.scale,...centre(e.clientX,e.clientY));}
 },{passive:false});
 stage.addEventListener("gestureend",()=>{startScale=null;});
 window.addEventListener("resize",()=>{if(dialog.open&&current&&!closing){interrupt();resetGesture();paint();}});
 function restorePersonFocus(){const marker=history.state?.personReturn,link=$(".ph-person");if(!marker||!dialog.open||current?.id!==marker.frame||current.personLink?.person!==marker.person||!link?.hasAttribute("href"))return;const state={...history.state};delete state.personReturn;history.replaceState(state,"",location.href);if(panel.hidden)info(true);link.focus({preventScroll:true});}
 dialog.addEventListener("click",e=>{const link=e.target.closest(".ph-person");if(!link||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey||e.button!==0||!current?.personLink)return;history.replaceState({...history.state,personReturn:{frame:current.id,person:current.personLink.person}},"",location.href);});
 window.addEventListener("pageshow",e=>{if(e.persisted)requestAnimationFrame(()=>restorePersonFocus());});
 function fromURL(keepEarly=false){const params=new URLSearchParams(location.search);let changed=false;for(const k of fields){let v=params.get(k)||"";if(k==="city"&&v!=="unknown"&&v!=="unmapped"&&!maps.byId.has(v))v="";if(k==="month"&&v!=="unknown"&&!/^\d{4}-(0[1-9]|1[0-2])$/.test(v))v="";if(keepEarly&&form.elements[k].value&&form.elements[k].value!==v){params.set(k,form.elements[k].value);changed=true;}else form.elements[k].value=v;}if(changed)history.replaceState(history.state,"",location.pathname+"?"+params+location.hash);}
 function hash(){
  if(!ready)return;maps.closeSheets();
  const old=JSON.stringify(query()),before=viewMode;fromURL();useView(viewFromURL());
  if(JSON.stringify(query())!==old||before!==viewMode)apply();
  if(viewMode==="map"){const key=new URLSearchParams(location.search).get("mapPlace");if(key)maps.focusCity(key);}
  const raw=location.hash.slice(1),isPhoto=/^ct\d{2}-\d{3}$/i.test(raw),id=isPhoto?raw.toLowerCase():raw;
  if(byId.has(id)){if(!dialog.open){const i=position.get(id);if(i!==undefined)scrollToIndex(i);}show(id,false);}
  else{if(dialog.open){dialog.close();ownHistory=false;}status.textContent=isPhoto?u.unknownAddress:"";}
 }
 window.addEventListener("popstate",()=>{hash();const r=history.state?.phReturn;if(r&&!dialog.open){requestAnimationFrame(()=>{window.scrollTo({top:r.top,behavior:"instant"});if(r.focus)[...overview.querySelectorAll("[data-overview-key]")].find(b=>b.dataset.overviewKey===r.focus)?.focus({preventScroll:true});});}});window.addEventListener("hashchange",hash);
 function restoreModalFocus(){if(dialog.open&&!document.querySelector("dialog.pl-sheet[open]")&&document.hasFocus()&&!dialog.contains(document.activeElement))(dialog.classList.contains("ph-quiet")?dialog:$(".ph-close")).focus({preventScroll:true});}
 dialog.addEventListener("focusout",()=>{setTimeout(restoreModalFocus,0);requestAnimationFrame(restoreModalFocus);});window.addEventListener("pageshow",()=>requestAnimationFrame(()=>requestAnimationFrame(restoreModalFocus)));
 async function init(){
  if(initBusy||ready)return;initBusy=true;indexError.hidden=true;
  try{if(!validPath(indexUrl,"index"))throw Error("bad index path");[photos,byId]=parseIndex(await localFetch(indexUrl));ready=true;views.hidden=false;fromURL(true);useView(viewFromURL());apply();hash();}
  catch{indexError.hidden=false;ready=false;}finally{initBusy=false;}
 }
 retry.addEventListener("click",init);await init();
}

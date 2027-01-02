async function wirePhotos() {
 const {first,films,total,indexUrl,u,l}=JSON.parse(document.getElementById("ph-data").textContent);
 const $=s=>document.querySelector(s),grid=$(".ph-grid"),form=$(".ph-filter"),dialog=$(".ph-dialog"),stage=$(".ph-image-stage"),count=$("#ph-count"),reset=form.querySelector('[type=reset]');
 const status=$("#ph-address-status"),indexError=$("#ph-index-error"),retry=$("#ph-retry");
 const esc=s=>s.replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/"/g,"&quot;");
 const num=n=>String(n).replace(/\B(?=(\d{3})+(?!\d))/g,"\u00a0");
 const photoURL=(p,kind)=>"/media/sp-archive/"+kind+"/"+p.id+(kind==="o"?".jpg":".webp");
 const fields=["q","year","place","film"];
 const loc=g=>l==="ru"?g.placeRu:g.place,credit=g=>l==="ru"?g.authorRu:g.author;
 const facts=p=>p.caption?{...p.fact,year:p.caption.year||p.fact.year,place:p.caption.place||p.fact.place,placeRu:p.caption.placeRu||p.fact.placeRu,author:p.caption.author||p.fact.author,authorRu:p.caption.authorRu||p.fact.authorRu}:p.fact;
 const description=p=>p.caption?[l==="ru"?p.caption.activityRu:p.caption.activity,l==="ru"?p.caption.eventRu:p.caption.event].filter(Boolean).join(" · "):"";
 const dateLabel=p=>p.caption?.date?new Intl.DateTimeFormat(l==="ru"?"ru-RU":"en-US",{year:"numeric",month:"long",day:"numeric",timeZone:"UTC"}).format(new Date(p.caption.date+"T00:00:00Z")):facts(p).year;
 const alt=p=>[u.title,loc(facts(p)),dateLabel(p),description(p),p.id.toUpperCase()].filter(Boolean).join(", ");
 const norm=s=>String(s||"").normalize("NFKD").replace(/\p{M}/gu,"").toLowerCase().replace(/[-‐‑‒–—−_]/g," ").trim().replace(/\s+/g," ");
 const filmBy=new Map(films.map(f=>[f.id,f])),firstBy=new Map(first.map(p=>[p.id,p]));
 let photos=[],byId=new Map(),filtered=[],position=new Map(),ready=false,initBusy=false,cols=2,tileWidth=0,rowGap=20,captionHeight=0,offsets=[],rowHeights=[],extent=0,raf=0,layoutW=0,focusCode=null;
 let image=$(".ph-large"),epoch=0,pending=null,timer=null,current=null,openerCode=null,openerY=0,openerW=0,openerH=0,ownHistory=false,start=null,adjacent=[];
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
   for(const [n,width,height,gid] of f.rows){let id=f.id+"-"+String(n).padStart(3,"0");if(![n,width,height,gid].every(Number.isInteger)||n<=last||n>999||width<=0||height<=0||!f.groups[gid]||by.has(id))throw Error("photo index");let p={id,film:f.id,width,height,gid,fact:f.groups[gid]};all.push(p);by.set(id,p);last=n;}
  }
  if(all.length!==total||first.some(p=>!by.has(p.id)||by.get(p.id).width!==p.width||by.get(p.id).height!==p.height||JSON.stringify(by.get(p.id).fact)!==JSON.stringify(p.fact)))throw Error("archive bootstrap");
  if(!data.captions||typeof data.captions!=="object"||Array.isArray(data.captions))throw Error("caption index");
  for(const [id,c] of Object.entries(data.captions)){
   const p=by.get(id);if(!p||!c||c.id!==id||![c.source,c.year,c.place,c.placeRu,c.author,c.authorRu,c.activity,c.activityRu,c.event,c.eventRu].every(v=>typeof v==="string")||c.year&&!/^\d{4}$/.test(c.year)||!!c.place!==!!c.placeRu||!!c.author!==!!c.authorRu||!!c.activity!==!!c.activityRu||!!c.event!==!!c.eventRu||!c.year&&!c.place&&!c.author&&!c.activity&&!c.event)throw Error("caption identity");
   const u=new URL(c.source);if(u.origin!=="https://yoga.krishna.com"||u.pathname!=="/cgi-bin/ImageFolio42/imageFolio.cgi"||u.searchParams.get("action")!=="view"||u.searchParams.get("image")!==id.toUpperCase()+".jpg"||u.searchParams.get("link")!=="Prabhupada_Photos"||[...u.searchParams.keys()].join(",")!=="action,image,img,link,tt"||!/^\d+$/.test(u.searchParams.get("img")||"")||u.searchParams.get("tt")!==""||u.hash||u.username||u.password)throw Error("caption source");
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
  return [all,by];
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
 function tile(p,eager=false){
  const article=document.createElement("article");article.id=p.id;article.dataset.filmId=p.film;
  const a=document.createElement("a");a.className="ph-tile";a.href="#"+p.id;a.dataset.photo=p.id;a.style.setProperty("--ph-ratio",p.width+" / "+p.height);a.setAttribute("aria-label",u.open+" "+p.id.toUpperCase());article.append(a);
  const label=document.createElement("p");label.className="t-card";label.textContent=p.id.toUpperCase();article.append(label);
  article.dataset.state="pending";
  return article;
 }
 function hydrateTile(article,p,eager){
  if(article.querySelector("img")||article.dataset.loading)return;
  article.dataset.loading="true";
  getPhoto(p).then(d=>{
   if(!article.isConnected||article.id!==p.id)return;
   const img=new Image();img.width=d.width;img.height=d.height;img.loading=eager?"eager":"lazy";img.decoding="async";img.alt=alt(d);img.src=photoURL(d,"small");
   article.querySelector("a").replaceChildren(img);article.dataset.state="ready";delete article.dataset.loading;
   if(img.complete&&!img.naturalWidth)markPreviewFailure(img);
  },()=>{
   if(!article.isConnected)return;
   const a=article.querySelector("a");a.classList.add("ph-unavailable");const span=document.createElement("span");span.className="ph-preview-status t-card";span.textContent=u.previewError;a.replaceChildren(span);article.dataset.state="error";delete article.dataset.loading;
  });
 }
 function layout(){
  const css=getComputedStyle(grid);cols=matchMedia("(min-width:1069px)").matches?4:matchMedia("(min-width:735px)").matches?3:2;
  rowGap=parseFloat(css.rowGap)||20;const colGap=parseFloat(css.columnGap)||12;layoutW=grid.clientWidth;tileWidth=(layoutW-colGap*(cols-1))/cols;
  const sample=grid.querySelector("article p"),rootStyle=getComputedStyle(document.body);
  captionHeight=(sample?parseFloat(getComputedStyle(sample).lineHeight):parseFloat(rootStyle.getPropertyValue("--l-card")))||18;
  captionHeight+=8;offsets=[0];rowHeights=[];
  for(let i=0;i<filtered.length;i+=cols){let h=0;for(let j=i;j<Math.min(filtered.length,i+cols);j++){const p=filtered[j];h=Math.max(h,Math.max(44,tileWidth*p.height/p.width)+captionHeight);}rowHeights.push(h);offsets.push(offsets[offsets.length-1]+h+rowGap);}
  extent=Math.max(0,offsets[offsets.length-1]-rowGap);
 }
 function gridTop(){return grid.getBoundingClientRect().top+scrollY;}
 function rowAt(y){if(!rowHeights.length)return 0;let a=0,b=rowHeights.length-1;while(a<b){let m=Math.ceil((a+b)/2);if(offsets[m]<=y)a=m;else b=m-1;}return a;}
 function renderWindow(forceIndex=null){
  if(!ready||dialog.open&&forceIndex===null)return;
  if(!rowHeights.length){grid.style.paddingTop=grid.style.paddingBottom="0px";grid.replaceChildren();return;}
  let top=Math.max(0,scrollY-gridTop()),end=top+innerHeight;
  if(forceIndex!==null){top=offsets[Math.floor(forceIndex/cols)];end=top+innerHeight;}
  const startRow=Math.max(0,rowAt(top-innerHeight)),endRow=Math.min(rowHeights.length,rowAt(end+innerHeight)+1);
  const lo=startRow*cols,hi=Math.min(filtered.length,endRow*cols),selected=filtered.slice(lo,hi),ids=new Set(selected.map(p=>p.id));
  grid.style.paddingTop=offsets[startRow]+"px";grid.style.paddingBottom=Math.max(0,extent-(offsets[endRow]-rowGap))+"px";
  const active=document.activeElement?.closest?.("[data-photo]"),activeCode=active?.dataset.photo;
  if(activeCode&&!ids.has(activeCode)){focusCode=activeCode;grid.focus({preventScroll:true});}
  const existing=new Map([...grid.children].map(el=>[el.id,el]));
  for(const el of [...grid.children])if(!ids.has(el.id)){el.remove();existing.delete(el.id);}
  let cursor=grid.firstElementChild;
  for(let i=0;i<selected.length;i++){
   const p=selected[i];let el=existing.get(p.id);if(!el)el=tile(p);else if(!el.dataset.filmId)el.dataset.filmId=p.film;
   if(el!==cursor)grid.insertBefore(el,cursor);cursor=el.nextElementSibling;
  }
  for(let i=0;i<selected.length;i++){const p=selected[i],el=document.getElementById(p.id);if(el)hydrateTile(el,p,lo+i<cols);}
  checkPreviews();
 }
 function scrollToIndex(i){if(!Number.isInteger(i)||i<0||i>=filtered.length)return;renderWindow(i);window.scrollTo({top:Math.max(0,gridTop()+offsets[Math.floor(i/cols)]-96),behavior:"instant"});}
 function focusIndex(i){scrollToIndex(i);let a=grid.querySelector('[data-photo="'+filtered[i]?.id+'"]');if(a){a.focus({preventScroll:true});focusCode=filtered[i].id;}}
 function schedule(){if(!raf)raf=requestAnimationFrame(()=>{raf=0;if(ready&&!dialog.open){if(layoutW!==grid.clientWidth)layout();renderWindow();}});}
 window.addEventListener("scroll",schedule,{passive:true});
 window.addEventListener("resize",()=>{if(!ready)return;const oldIndex=Math.max(0,rowAt(Math.max(0,scrollY-gridTop())))*cols,anchor=filtered[oldIndex]?.id;layout();if(!dialog.open&&anchor&&scrollY>gridTop())scrollToIndex(position.get(anchor));else schedule();},{passive:true});
 function query(){return Object.fromEntries(fields.map(k=>[k,form.elements[k].value]));}
 function matches(p,q){
  const g=facts(p);if(q.film&&p.film!==q.film||q.year&&(q.year==="unknown"?!!g.year:g.year!==q.year)||q.place&&(q.place==="unknown"?!!g.place:g.place!==q.place))return false;
  let text=q.q,dayTokens=[...text.matchAll(/(?:^|\s)(\d{4}-\d{2}-\d{2}|\d{2}\.\d{2}\.\d{4})(?=\s|$)/g)];
  for(const match of dayTokens){const raw=match[1],day=raw.includes(".")?raw.split(".").reverse().join("-"):raw;if(p.caption?.date!==day)return false;text=text.replace(raw," ");}
  const terms=norm(text).split(" ").filter(Boolean),words=[p.id,g.year,g.place,g.placeRu,g.author,g.authorRu,p.caption?.activity,p.caption?.activityRu,p.caption?.event,p.caption?.eventRu,p.journalEvent?.event,p.journalEvent?.eventRu,p.personLink?.name,p.personLink?.nameRu,p.personLink?.description,p.personLink?.descriptionRu].map(norm),frame=p.id.split("-")[1];
  for(let i=0;i<terms.length;i++){let t=terms[i];if(/^ct\d{2}$/.test(t)&&/^\d{1,6}$/.test(terms[i+1]||"")){let n=terms[++i];if(p.film!==t||!(n.length<3?frame.startsWith(n):Number(n)===Number(frame)))return false;}else if(/^\d{1,6}$/.test(t)){if(t!==g.year&&Number(t)!==Number(frame))return false;}else if(!words.some(w=>w.includes(t)))return false;}return true;
 }
 function save(){const p=new URLSearchParams(location.search);for(const k of fields){const v=form.elements[k].value;if(v)p.set(k,v);else p.delete(k);}history.replaceState(history.state,"",location.pathname+(p.size?"?"+p:"")+location.hash);}
 function apply(moveTop=false){
  const q=query();filtered=photos.filter(p=>matches(p,q));position=new Map(filtered.map((p,i)=>[p.id,i]));
  count.textContent=filtered.length?num(filtered.length)+" "+(filtered.length===1?u.one:u.result):u.empty;reset.hidden=!fields.some(k=>q[k]);
  const counts=new Map();for(const p of filtered)counts.set(p.film,(counts.get(p.film)||0)+1);
  for(const el of document.querySelectorAll("[data-film-summary]")){const n=counts.get(el.dataset.filmSummary)||0;el.hidden=!n;el.querySelector("[data-count]").textContent=num(n)+" "+(n===1?u.one:u.result);}
  if(moveTop&&scrollY>gridTop())window.scrollTo({top:Math.max(0,gridTop()-96),behavior:"instant"});layout();renderWindow();
 }
 form.addEventListener("submit",e=>e.preventDefault());
 form.addEventListener("input",()=>{if(ready){save();apply(true);}});
 form.addEventListener("change",e=>{if(ready&&e.target.matches("select")){save();apply(true);}});
 form.addEventListener("reset",()=>requestAnimationFrame(()=>{if(ready){save();apply(true);form.elements.q.focus();}}));
 $(".ph-films").addEventListener("click",e=>{const b=e.target.closest("[data-film]");if(!b||!ready)return;form.elements.film.value=b.dataset.film;save();apply(true);$(".ph-films").open=false;form.elements.film.focus();});
 grid.addEventListener("keydown",e=>{if(e.key!=="Tab"||!ready||dialog.open)return;const p=document.activeElement?.dataset?.photo||focusCode,idx=position.get(p),next=idx+(e.shiftKey?-1:1);if(idx!==undefined&&next>=0&&next<filtered.length&&(document.activeElement===grid||!grid.querySelector('[data-photo="'+filtered[next].id+'"]'))){e.preventDefault();focusIndex(next);}});
 grid.addEventListener("focusin",e=>{if(e.target.dataset.photo)focusCode=e.target.dataset.photo;});
 function clearMedia(){epoch++;clearTimeout(timer);timer=null;if(pending){pending.removeAttribute("src");pending=null;}image.hidden=true;image.removeAttribute("src");image.alt="";$(".ph-loading").hidden=true;$(".ph-error").hidden=true;stage.setAttribute("aria-busy","false");}
 function loadMedia(p){
  clearMedia();const request=epoch,candidate=new Image();candidate.className="ph-large";candidate.alt=alt(p);candidate.decoding="async";pending=candidate;
  $(".ph-loading").hidden=false;stage.setAttribute("aria-busy","true");
  const relevant=()=>epoch===request&&dialog.open&&current?.id===p.id;
  function finish(ok){if(!relevant())return;epoch++;clearTimeout(timer);timer=null;pending=null;$(".ph-loading").hidden=true;stage.setAttribute("aria-busy","false");if(ok){image.replaceWith(candidate);image=candidate;image.hidden=false;}else{candidate.removeAttribute("src");$(".ph-error").hidden=false;}}
  timer=setTimeout(()=>finish(false),10000);candidate.addEventListener("error",()=>finish(false),{once:true});candidate.addEventListener("load",()=>{if(typeof candidate.decode==="function")candidate.decode().then(()=>finish(true),()=>finish(false));else finish(candidate.naturalWidth>0);},{once:true});candidate.src=photoURL(p,"full");
 }
 function setFor(p){return position.has(p.id)?filtered:photos;}
 function show(id,push,clicked=null){
  const p=byId.get(id);if(!p)return;status.textContent="";if(!push&&dialog.open&&current?.id===id)return;
  const firstOpen=!dialog.open;current=p;
  if(firstOpen){
   const saved=!push&&history.state?.photo===true?history.state:null;openerCode=saved?.openerPhoto||clicked?.dataset.photo||p.id;openerY=saved?.openerY??scrollY;openerW=saved?.openerW??innerWidth;openerH=saved?.openerH??innerHeight;ownHistory=!!saved;
   dialog.showModal();document.documentElement.style.overflow="hidden";$(".ph-close").focus();
  }
  if(push){if(firstOpen){history.pushState({...history.state,photo:true,openerPhoto:openerCode,openerY,openerW,openerH},"","#"+p.id);ownHistory=true;}else history.replaceState(history.state,"","#"+p.id);}
  const g=facts(p);$("#ph-caption").textContent=[p.id.toUpperCase(),loc(g),p.caption?.date?dateLabel(p):g.year&&(l==="ru"?g.year+" год":g.year)].filter(Boolean).join(" · ");
  const activity=$(".ph-activity"),evidence=$(".ph-caption-source");activity.textContent=description(p);activity.hidden=!activity.textContent;evidence.hidden=!p.caption;if(p.caption)evidence.href=p.caption.source;else evidence.removeAttribute("href");
  const group=p.journalEvent,context=$(".ph-journal-context");context.hidden=!group||!!p.caption?.event&&p.caption.event===group.event;context.textContent=group?u.journalContext+": "+(l==="ru"?group.eventRu:group.event):"";
  for(const [cls,url] of [["journal",group?.source],["event",group?.corroboration],["date",p.caption?.dateSource===group?.corroboration?null:p.caption?.dateSource]]){const a=$(".ph-"+cls+"-source");a.hidden=!url;if(url)a.href=url;else a.removeAttribute("href");}
  const person=p.personLink,personRow=$(".ph-people");personRow.replaceChildren();personRow.hidden=!person;
  $(".ph-person-source")?.remove();
  if(person){const link=document.createElement("a");link.className="ph-person";link.href=(l==="ru"?"/ru":"")+"/disciples#"+person.person;link.textContent=l==="ru"?person.nameRu+" дас":person.name+" dāsa";const description=document.createElement("span");description.textContent=" · "+(l==="ru"?person.descriptionRu:person.description)+" · "+u.personMonth+" "+person.year;personRow.append(link,description);const source=document.createElement("a");source.className="ph-person-source";source.href=person.source;source.target="_blank";source.rel="noopener";source.textContent=(l==="ru"?person.sourceAuthorRu:person.sourceAuthor)+" ↗︎";$(".ph-links").append(source);}
  $(".ph-source").hidden=true;$(".ph-credit-separator").hidden=true;
  const original=$(".ph-original");original.href=photoURL(p,"o");original.textContent=p.id.toUpperCase();original.setAttribute("aria-label",u.original+": "+original.textContent);
  const marker=history.state?.personReturn;
  if(marker&&marker.frame===p.id&&person&&marker.person===person.person&&performance.getEntriesByType("navigation")[0]?.type==="back_forward")requestAnimationFrame(()=>restorePersonFocus());
  const set=setFor(p),index=set.indexOf(p);$(".ph-counter span").textContent=(index+1)+" / "+num(set.length);$(".ph-prev").disabled=index<=0;$(".ph-next").disabled=index>=set.length-1;
  if(document.activeElement?.matches(".ph-prev:disabled"))($(".ph-next").disabled?$(".ph-close"):$(".ph-next")).focus();
  if(document.activeElement?.matches(".ph-next:disabled"))($(".ph-prev").disabled?$(".ph-close"):$(".ph-prev")).focus();
  clearMedia();$(".ph-loading").hidden=false;stage.setAttribute("aria-busy","true");const request=epoch;
  getPhoto(p).then(detail=>{if(epoch!==request||!dialog.open||current?.id!==p.id)return;const source=$(".ph-source");source.href=detail.source;source.textContent=(credit(g)?credit(g):u.source)+" ↗︎";source.hidden=false;$(".ph-credit-separator").hidden=false;loadMedia(detail);},()=>{if(epoch!==request||!dialog.open||current?.id!==p.id)return;$(".ph-loading").hidden=true;$(".ph-error").hidden=false;stage.setAttribute("aria-busy","false");});
 }
 function move(n){if(!current)return;const set=setFor(current),p=set[set.indexOf(current)+n];if(p)show(p.id,true);}
 function dismiss(){clearMedia();if(ownHistory){ownHistory=false;history.back();}else{history.replaceState(history.state,"",location.pathname+location.search);dialog.close();}}
 grid.addEventListener("click",e=>{const a=e.target.closest("[data-photo]");if(!a||!ready||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey||e.button!==0)return;e.preventDefault();show(a.dataset.photo,true,a);});
 $(".ph-close").addEventListener("click",dismiss);$(".ph-prev").addEventListener("click",()=>move(-1));$(".ph-next").addEventListener("click",()=>move(1));
 dialog.addEventListener("cancel",e=>{e.preventDefault();dismiss();});
 dialog.addEventListener("click",e=>{if(e.target===dialog||e.target===stage){dismiss();return;}if(e.target===image&&image.naturalWidth&&image.naturalHeight){const box=image.getBoundingClientRect(),scale=Math.min(box.width/image.naturalWidth,box.height/image.naturalHeight),w=image.naturalWidth*scale,h=image.naturalHeight*scale;if(Math.abs(e.clientX-box.left-box.width/2)>w/2||Math.abs(e.clientY-box.top-box.height/2)>h/2)dismiss();}});
 dialog.addEventListener("close",()=>{
  clearMedia();document.documentElement.style.overflow="";current=null;
  const idx=position.get(openerCode);layout();
  if(idx===undefined){form.elements.q.focus({preventScroll:true});return;}
  const same=innerWidth===openerW&&innerHeight===openerH;
  if(same){window.scrollTo({top:openerY,behavior:"instant"});renderWindow();}else scrollToIndex(idx);
  let a=grid.querySelector('[data-photo="'+openerCode+'"]');
  if(!a){scrollToIndex(idx);a=grid.querySelector('[data-photo="'+openerCode+'"]');}
  if(a){a.focus({preventScroll:true});focusCode=openerCode;}
  requestAnimationFrame(()=>requestAnimationFrame(()=>{
   if(dialog.open||a!==document.activeElement||!a.isConnected)return;
   if(same)window.scrollTo({top:openerY,behavior:"instant"});
   else a.scrollIntoView({block:"nearest",inline:"nearest",behavior:"instant"});
  }));
 });
 dialog.addEventListener("keydown",e=>{if(e.key==="Tab"){const stops=[...dialog.querySelectorAll("button:not(:disabled),a[href]")].filter(el=>el.getClientRects().length>0);const first=stops[0],last=stops[stops.length-1];if(!first)return;if(e.shiftKey&&(document.activeElement===first||!stops.includes(document.activeElement))){e.preventDefault();last.focus();}else if(!e.shiftKey&&(document.activeElement===last||!stops.includes(document.activeElement))){e.preventDefault();first.focus();}}else if(e.key==="ArrowLeft"||e.key==="ArrowRight"){e.preventDefault();move(e.key==="ArrowLeft"?-1:1);}});
 stage.addEventListener("touchstart",e=>start=e.changedTouches[0].clientX,{passive:true});stage.addEventListener("touchend",e=>{if(start!==null){const delta=e.changedTouches[0].clientX-start;if(Math.abs(delta)>50)move(delta>0?-1:1);start=null;}},{passive:true});
 function fromURL(keepEarly=false){const params=new URLSearchParams(location.search);let changed=false;for(const k of fields){let v=params.get(k)||"";if(keepEarly&&form.elements[k].value&&form.elements[k].value!==v){params.set(k,form.elements[k].value);changed=true;}else form.elements[k].value=v;}if(changed)history.replaceState(history.state,"",location.pathname+"?"+params+location.hash);}
 function hash(){if(!ready)return;const old=JSON.stringify(query());fromURL();if(JSON.stringify(query())!==old)apply();
  const raw=location.hash.slice(1),isPhoto=/^ct\d{2}-\d{3}$/i.test(raw),id=isPhoto?raw.toLowerCase():raw;
  if(byId.has(id)){if(!dialog.open){const i=position.get(id);if(i!==undefined)scrollToIndex(i);}show(id,false);}else{if(dialog.open){dialog.close();ownHistory=false;}status.textContent=isPhoto?u.unknownAddress+" "+id.toUpperCase():"";}
 }
 function restorePersonFocus(){const marker=history.state?.personReturn,link=$(".ph-person");if(!marker||!dialog.open||current?.id!==marker.frame||current.personLink?.person!==marker.person||!link?.hasAttribute("href"))return;const state={...history.state};delete state.personReturn;history.replaceState(state,"",location.href);if(document.activeElement===$(".ph-close")||document.activeElement===document.body||document.activeElement===link)link.focus({preventScroll:true});}
 dialog.addEventListener("click",e=>{const link=e.target.closest(".ph-person");if(!link||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey||e.button!==0||!current?.personLink)return;history.replaceState({...history.state,personReturn:{frame:current.id,person:current.personLink.person}},"",location.href);});
 window.addEventListener("pageshow",e=>{if(e.persisted)requestAnimationFrame(()=>restorePersonFocus());});
 window.addEventListener("popstate",hash);window.addEventListener("hashchange",hash);
 function restoreModalFocus(){if(dialog.open&&document.hasFocus()&&!dialog.contains(document.activeElement))$(".ph-close").focus({preventScroll:true});}
 dialog.addEventListener("focusout",()=>{setTimeout(restoreModalFocus,0);requestAnimationFrame(restoreModalFocus);});window.addEventListener("pageshow",()=>requestAnimationFrame(()=>requestAnimationFrame(restoreModalFocus)));
 async function init(){
  if(initBusy||ready)return;initBusy=true;indexError.hidden=true;
  try{if(!validPath(indexUrl,"index"))throw Error("bad index path");[photos,byId]=parseIndex(await localFetch(indexUrl));ready=true;fromURL(true);apply();hash();}
  catch{indexError.hidden=false;ready=false;}finally{initBusy=false;}
 }
 retry.addEventListener("click",init);await init();
}

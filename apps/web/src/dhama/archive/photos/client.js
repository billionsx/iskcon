function wirePhotos() {
 const {photos,u,groups,multi} = JSON.parse(document.getElementById("ph-data").textContent);
 const $=s=>document.querySelector(s), grid=$(".ph-grid"), form=$(".ph-filter"), dialog=$(".ph-dialog"), stage=$(".ph-image-stage"), count=$("#ph-count"), more=$(".ph-more"), reset=form.querySelector('[type=reset]');
 let image=$(".ph-large"), epoch=0, pending=null, timer=null;
 let keyboardBrowse=false,morePointerHadFocus=false,visible=12, filtered=photos, current=null, opener=null, openerY=0, openerW=0, openerH=0, revealOpener=false, start=null, ownHistory=false, observer=null, adjacent=[];
 const params=new URLSearchParams(location.search);
 const input=form.elements.q,urlQuery=params.get("q")||"";
 // Preserve a non-empty search entered before the deferred script arrived.
 if(input.value&&input.value!==urlQuery){
  params.set("q",input.value);history.replaceState(history.state,"",location.pathname+"?"+params+location.hash);
 }else input.value=urlQuery;
 const esc=s=>s.replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/"/g,"&quot;");
 const photoURL=(p,kind)=>"/media/sp-archive/"+kind+"/"+p.id+".webp";
 const group=p=>groups[p.group];
 const groupCounts=new Map();
 function countGroups(){groupCounts.clear();for(const p of filtered)groupCounts.set(p.group,(groupCounts.get(p.group)||0)+1);
  document.querySelectorAll("[data-total-group]").forEach(el=>{const n=groupCounts.get(el.dataset.totalGroup)||0;el.querySelector("span").textContent=n+" "+(n===1?u.one:u.result);el.hidden=!n;});
 }
 function heading(p){const g=group(p),n=groupCounts.get(p.group)||0;return `<div class="ph-series" data-group="${p.group}"><h3 class="t-sub">${esc(g.place)} · ${esc(g.date)}</h3><p class="t-card">${n} ${n===1?u.one:u.result}</p></div>`;}
 const firstRow=()=>matchMedia("(min-width:1069px)").matches?4:matchMedia("(min-width:735px)").matches?3:2;
 function card(p,i) { return `<article id="${p.id}"><a class="ph-tile" style="--ph-ratio:${p.width} / ${p.height}" href="#${p.id}" data-photo="${p.id}" aria-label="${u.open} ${p.id.toUpperCase()}"><img src="${photoURL(p,"small")}" width="${p.width}" height="${p.height}" loading="${i<firstRow()?"eager":"lazy"}" decoding="async" alt="${esc(u.title)}, ${esc(group(p).place)}, ${p.year}, ${p.id.toUpperCase()}"></a><p class="t-card">${p.id.toUpperCase()}${multi?" · "+esc(group(p).place)+" · "+p.year:""}</p></article>`; }
 function markPreviewFailure(img){
  const tile=img.closest(".ph-tile");if(!tile||tile.classList.contains("ph-unavailable"))return;
  tile.classList.add("ph-unavailable");img.hidden=true;
  const notice=document.createElement("span");notice.className="ph-preview-status t-card";notice.textContent=u.previewError;notice.setAttribute("aria-hidden","true");tile.append(notice);
  tile.setAttribute("aria-label",tile.getAttribute("aria-label")+" · "+u.previewError);
 }
 function checkPreviews(){grid.querySelectorAll("img:not([hidden])").forEach(img=>{if(img.complete&&!img.naturalWidth)markPreviewFailure(img);});}
 grid.addEventListener("error",e=>{if(e.target instanceof HTMLImageElement)markPreviewFailure(e.target);},true);
 function updateTail() { more.hidden=visible>=filtered.length; $(".ph-tail").hidden=more.hidden; if(observer){observer.disconnect(); if(!more.hidden&&!dialog.open&&!keyboardBrowse)observer.observe(more);} }
 function append(upTo) {
  const old=grid.querySelectorAll('article').length; visible=Math.min(upTo,filtered.length);
  if(visible>old)grid.insertAdjacentHTML("beforeend",filtered.slice(old,visible).map((p,i)=>(multi&&(old+i===0||filtered[old+i-1].group!==p.group)?heading(p):"")+card(p,old+i)).join(""));
  checkPreviews();updateTail();
 }
 const norm=s=>s.normalize("NFKD").replace(/\p{M}/gu,"").toLowerCase().replace(/[‐‑‒–—−_-]/g," ").trim().replace(/\s+/g," ");
 function matchesPhoto(p,raw,u){
  const q=norm(raw);if(!q)return true;
  const g=group(p),fields=[p.id,p.year,...g.placeAliases,...g.authorAliases].map(norm);
  const id=Number(p.id.split("-")[1]),year=p.year;
  // Preserve explicit shorter archive prefix semantics. Full codes are exact.
  const terms=q.split(" ");
  for(let i=0;i<terms.length;i++){
   const t=terms[i];
   if(/^ct\d{2,3}$/.test(t)&&/^\d{1,6}$/.test(terms[i+1]||"")){
    const n=terms[++i];if(p.group!==t||!(n.length<3?p.id.split("-")[1].startsWith(n):Number(n)===id))return false;
   }else if(/^\d{1,6}$/.test(t)){if(t!==year&&Number(t)!==id)return false;}
   else if(!fields.some(s=>s.includes(t)))return false;
  }
  return true;
 }
 function apply() {
  filtered=photos.filter(p=>matchesPhoto(p,form.elements.q.value,u));
  count.textContent=filtered.length?filtered.length+" "+(filtered.length===1?u.one:u.result):u.empty;
  reset.hidden=!form.elements.q.value;countGroups();
  grid.replaceChildren();append(visible);
 }
 function save() { const p=new URLSearchParams();if(form.elements.q.value)p.set("q",form.elements.q.value);history.replaceState(history.state,"",location.pathname+(p.size?"?"+p:"")+location.hash); }
 form.addEventListener("submit",e=>e.preventDefault());
 form.addEventListener("input",()=>{visible=12;save();apply()});
 form.addEventListener("reset",()=>{const returnFocus=document.activeElement===reset;requestAnimationFrame(()=>{visible=12;save();apply();if(returnFocus)form.elements.q.focus();})});
 more.addEventListener("click",e=>{const firstNew=visible,restoreFocus=morePointerHadFocus;morePointerHadFocus=false;if(e.detail>0)keyboardBrowse=false;append(visible+24);if(e.detail===0||restoreFocus){const tile=grid.querySelectorAll("article")[firstNew]?.querySelector("a");if(tile){tile.focus({preventScroll:true});const reveal=()=>{if(document.activeElement===tile&&tile.isConnected)tile.scrollIntoView({block:"nearest",inline:"nearest",behavior:"instant"});};reveal();requestAnimationFrame(()=>requestAnimationFrame(reveal));}}});
 // Do not move a trailing action ahead of keyboard focus while tabbing through the grid.
 document.addEventListener("keydown",e=>{if(e.key==="Tab"&&!dialog.open&&!keyboardBrowse){keyboardBrowse=true;observer?.disconnect();}},true);
 function resumeAuto(){if(keyboardBrowse&&!dialog.open){keyboardBrowse=false;updateTail();}}
 document.addEventListener("pointerdown",e=>{const onMore=e.target.closest?.(".ph-more");morePointerHadFocus=!!onMore&&keyboardBrowse&&document.activeElement===more;if(!onMore)resumeAuto();},{capture:true,passive:true});
 document.addEventListener("pointercancel",()=>{morePointerHadFocus=false;},{passive:true});
 document.addEventListener("wheel",resumeAuto,{passive:true});
 if("IntersectionObserver" in window)observer=new IntersectionObserver(entries=>{if(entries.some(e=>e.isIntersecting)&&!dialog.open&&!keyboardBrowse&&visible<filtered.length)append(visible+24);},{rootMargin:"200px"});
 function clearMedia() {
  epoch++;
  clearTimeout(timer);timer=null;
  if(pending){pending.removeAttribute("src");pending=null;}
  image.hidden=true;image.removeAttribute("src");image.alt="";
  $(".ph-loading").hidden=true;$(".ph-error").hidden=true;
  stage.setAttribute("aria-busy","false");
 }
 function loadMedia(p) {
  clearMedia();
  const request=epoch, candidate=new Image();
  candidate.className="ph-large";candidate.alt=u.title+", "+group(p).place+", "+p.year;
  candidate.decoding="async";pending=candidate;
  $(".ph-loading").hidden=false;stage.setAttribute("aria-busy","true");
  const relevant=()=>epoch===request&&dialog.open&&current?.id===p.id;
  function finish(ok) {
   if(!relevant())return;
   // Invalidate late load/decode callbacks from this request including timeout.
   epoch++;clearTimeout(timer);timer=null;pending=null;
   $(".ph-loading").hidden=true;stage.setAttribute("aria-busy","false");
   if(ok) { image.replaceWith(candidate);image=candidate;image.hidden=false; }
   else { candidate.removeAttribute("src");$(".ph-error").hidden=false; }
  }
  timer=setTimeout(()=>finish(false),10000);
  candidate.addEventListener("error",()=>finish(false),{once:true});
  candidate.addEventListener("load",()=>{if(typeof candidate.decode==="function")candidate.decode().then(()=>finish(true),()=>finish(false));else finish(candidate.naturalWidth>0);},{once:true});
  candidate.src=photoURL(p,"full");
 }
 function show(id,push,clicked=null) {
  const p=photos.find(x=>x.id===id);if(!p)return;
  const status=$("#ph-address-status");if(status.textContent)status.textContent="";
  if(!push&&dialog.open&&current?.id===p.id)return;
  const first=!dialog.open;current=p;
  if(first){
   const saved=!push&&history.state?.photo===true?history.state:null;
   const code=saved?.openerPhoto||p.id;
   // The opening tile is distinct from the photograph selected while viewing.
   const original=photos.some(x=>x.id===code)?grid.querySelector('[data-photo="'+code+'"]'):null;
   opener=clicked||original||form.elements.q;
   ownHistory=!!saved;
   openerY=saved?.openerY??scrollY;openerW=saved?.openerW??innerWidth;openerH=saved?.openerH??innerHeight;revealOpener=!push&&!saved;
   dialog.showModal();document.documentElement.style.overflow="hidden";observer?.disconnect();$(".ph-close").focus();}
  if(push){if(first){history.pushState({...history.state,photo:true,openerPhoto:opener?.dataset.photo||p.id,openerY,openerW,openerH},"","#"+p.id);ownHistory=true;}else history.replaceState(history.state,"","#"+p.id);}
  loadMedia(p);
  const g=group(p);$("#ph-caption").textContent=g.place+" · "+g.date;
  $(".ph-source").href=p.source;$(".ph-source").textContent=g.author+(multi?" · "+u.groupCredit:"")+" ↗︎";
  $(".ph-journal").textContent=g.showExistingRightsCredit?u.rights:u.journal+" · "+g.indexLine;
  const original=$(".ph-original");
  original.href="/media/sp-archive/o/"+p.id+".jpg";
  original.textContent=p.id.toUpperCase();
  original.setAttribute("aria-label",u.original+": "+original.textContent);
  const set=filtered.includes(p)?filtered:photos,index=set.indexOf(p);
  $(".ph-counter span").textContent=(index+1)+" / "+set.length;
  $(".ph-prev").disabled=index<=0;$(".ph-next").disabled=index>=set.length-1;
  if(document.activeElement?.matches(".ph-prev:disabled"))($(".ph-next").disabled?$(".ph-close"):$(".ph-next")).focus();
  if(document.activeElement?.matches(".ph-next:disabled"))($(".ph-prev").disabled?$(".ph-close"):$(".ph-prev")).focus();
  adjacent=[set[index-1],set[index+1]].filter(Boolean).map(n=>{const pre=new Image();pre.src=photoURL(n,"full");return pre;});
 }
 function move(n){const set=filtered.includes(current)?filtered:photos,p=set[set.indexOf(current)+n];if(p)show(p.id,true);}
 function dismiss(){clearMedia();if(ownHistory){ownHistory=false;history.back();}else{history.replaceState(history.state,"",location.pathname+location.search);dialog.close();}}
 grid.addEventListener("click",e=>{const a=e.target.closest("[data-photo]");if(!a||e.metaKey||e.ctrlKey||e.shiftKey)return;e.preventDefault();show(a.dataset.photo,true,a);});
 $(".ph-close").addEventListener("click",dismiss);$(".ph-prev").addEventListener("click",()=>move(-1));$(".ph-next").addEventListener("click",()=>move(1));
 dialog.addEventListener("cancel",e=>{e.preventDefault();dismiss()});
 dialog.addEventListener("click",e=>{
  if(e.target===dialog||e.target===$(".ph-image-stage")){dismiss();return;}
  if(e.target===image&&image.naturalWidth&&image.naturalHeight){
   const box=image.getBoundingClientRect(),scale=Math.min(box.width/image.naturalWidth,box.height/image.naturalHeight);
   const w=image.naturalWidth*scale,h=image.naturalHeight*scale;
   if(Math.abs(e.clientX-box.left-box.width/2)>w/2||Math.abs(e.clientY-box.top-box.height/2)>h/2)dismiss();
  }
 });
 dialog.addEventListener("close",()=>{
  if(dialog.open)return;clearMedia();document.documentElement.style.overflow="";adjacent=[];
  const el=opener instanceof HTMLElement&&document.contains(opener)?opener:form.elements.q;
  const y=openerY,sameSize=innerWidth===openerW&&innerHeight===openerH,reveal=revealOpener||el!==opener;
  el.focus({preventScroll:true});updateTail();
  const restore=()=>{
   if(dialog.open||document.activeElement!==el||!el.isConnected)return;
   if(sameSize&&!reveal)window.scrollTo(0,y);
   else el.scrollIntoView({block:"center",inline:"nearest",behavior:"instant"});
  };
  restore();requestAnimationFrame(()=>requestAnimationFrame(restore));
 });
 dialog.addEventListener("keydown",e=>{
  if(e.key==="Tab"){
   const stops=[...dialog.querySelectorAll("button:not(:disabled),a[href]")].filter(el=>el.getClientRects().length>0);
   const first=stops[0],last=stops.at(-1);
   if(!first)return;
   if(e.shiftKey&&(document.activeElement===first||!stops.includes(document.activeElement))){e.preventDefault();last.focus();}
   else if(!e.shiftKey&&(document.activeElement===last||!stops.includes(document.activeElement))){e.preventDefault();first.focus();}
  }else if(e.key==="ArrowLeft"||e.key==="ArrowRight"){e.preventDefault();move(e.key==="ArrowLeft"?-1:1);}
 });
 stage.addEventListener("touchstart",e=>start=e.changedTouches[0].clientX,{passive:true});
 stage.addEventListener("touchend",e=>{if(start!==null){const delta=e.changedTouches[0].clientX-start;if(Math.abs(delta)>50)move(delta>0?-1:1);start=null;}},{passive:true});
 function hash(){
  const q=new URLSearchParams(location.search).get("q")||"";
  if(q!==form.elements.q.value){form.elements.q.value=q;visible=12;apply();}
  const raw=location.hash.slice(1), isPhoto=/^ct\d{2,3}-\d{3}$/i.test(raw), id=isPhoto?raw.toLowerCase():raw;
  const found=photos.some(p=>p.id===id), status=$("#ph-address-status");
  const message=isPhoto&&!found?u.unknownAddress+" "+id.toUpperCase():"";
  if(found){
   const original=history.state?.photo===true&&history.state.openerPhoto;
   const i=Math.max(filtered.findIndex(p=>p.id===id),filtered.findIndex(p=>p.id===original));
   if(i>=visible)append(Math.ceil((i+1)/12)*12);
   show(id,false);
  }
  else {
   if(dialog.open){clearMedia();dialog.close();ownHistory=false;}
   // Update after closing the dialog so the live region is not in an inert background.
   if(status.textContent!==message)status.textContent=message;
  }
 }
 window.addEventListener("popstate",hash);window.addEventListener("hashchange",hash);
 // Fragment navigation may restore page focus after the modal opened during parsing.
 function restoreModalFocus(){if(dialog.open&&document.hasFocus()&&!dialog.contains(document.activeElement))$(".ph-close").focus({preventScroll:true});}
 dialog.addEventListener("focusout",()=>{setTimeout(restoreModalFocus,0);requestAnimationFrame(restoreModalFocus);});
 window.addEventListener("pageshow",()=>requestAnimationFrame(()=>requestAnimationFrame(restoreModalFocus)));
 if(form.elements.q.value)apply();else {countGroups();grid.querySelectorAll("img").forEach((img,i)=>img.loading=i<firstRow()?"eager":"lazy");checkPreviews();updateTail();}hash();
}

function wirePhotos() {
 const {photos,u} = JSON.parse(document.getElementById("ph-data").textContent);
 const $=s=>document.querySelector(s), grid=$(".ph-grid"), form=$(".ph-filter"), dialog=$(".ph-dialog"), image=$(".ph-large"), count=$("#ph-count"), more=$(".ph-more"), reset=form.querySelector('[type=reset]');
 let visible=12, filtered=photos, current=null, opener=null, start=null, ownHistory=false, observer=null, adjacent=[];
 const params=new URLSearchParams(location.search);
 form.elements.q.value=params.get("q")||"";
 const esc=s=>s.replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/"/g,"&quot;");
 const photoURL=(p,kind)=>"/media/sp-archive/"+kind+"/"+p.id+".webp";
 const firstRow=()=>matchMedia("(min-width:1069px)").matches?4:matchMedia("(min-width:735px)").matches?3:2;
 function card(p,i) { return `<article id="${p.id}"><a class="ph-tile" href="#${p.id}" data-photo="${p.id}" aria-label="${u.open} ${p.id.toUpperCase()}"><img src="${photoURL(p,"small")}" width="${p.width}" height="${p.height}" loading="${i<firstRow()?"eager":"lazy"}" decoding="async" alt="${esc(u.title)}, ${u.place}, ${p.year}, ${p.id.toUpperCase()}"></a><p class="t-card">${p.id.toUpperCase()}</p></article>`; }
 function updateTail() { more.hidden=visible>=filtered.length; $(".ph-tail").hidden=more.hidden; if(observer){observer.disconnect(); if(!more.hidden&&!dialog.open)observer.observe(more);} }
 function append(upTo) {
  const old=grid.children.length; visible=Math.min(upTo,filtered.length);
  if(visible>old)grid.insertAdjacentHTML("beforeend",filtered.slice(old,visible).map((p,i)=>card(p,old+i)).join(""));
  updateTail();
 }
 function apply() {
  const q=form.elements.q.value.trim().toLowerCase().replace(/[‑–]/g,"-");
  filtered=photos.filter(p=>!q||[p.id,p.year,p.place,u.place.replace(/[‑–]/g,"-"),p.author].some(s=>s.toLowerCase().includes(q)));
  count.textContent=filtered.length?filtered.length+" "+u.result:u.empty;
  reset.hidden=!form.elements.q.value;
  grid.replaceChildren();append(visible);
 }
 function save() { const p=new URLSearchParams();if(form.elements.q.value)p.set("q",form.elements.q.value);history.replaceState(history.state,"",location.pathname+(p.size?"?"+p:"")+location.hash); }
 form.addEventListener("submit",e=>e.preventDefault());
 form.addEventListener("input",()=>{visible=12;save();apply()});
 form.addEventListener("reset",()=>requestAnimationFrame(()=>{visible=12;save();apply()}));
 more.addEventListener("click",()=>append(visible+24));
 if("IntersectionObserver" in window)observer=new IntersectionObserver(entries=>{if(entries.some(e=>e.isIntersecting)&&!dialog.open&&visible<filtered.length)append(visible+24);},{rootMargin:"200px"});
 function show(id,push) {
  const p=photos.find(x=>x.id===id);if(!p)return;
  const first=!dialog.open;current=p;
  if(first){opener=document.activeElement;dialog.showModal();document.documentElement.style.overflow="hidden";observer?.disconnect();$(".ph-close").focus();}
  if(push){if(first){history.pushState({photo:true},"","#"+p.id);ownHistory=true;}else history.replaceState(history.state,"","#"+p.id);}
  $(".ph-error").hidden=true; image.src=photoURL(p,"full");image.alt=u.title+", "+u.place+", "+p.year;
  $("#ph-caption").textContent=u.place+" · "+p.year+" · "+p.id.toUpperCase();
  $(".ph-credit").textContent=u.credit+": "+p.author+" · "+u.rights;$(".ph-source").href=p.source;$(".ph-original").href="/media/sp-archive/o/"+p.id+".jpg";
  const set=filtered.includes(p)?filtered:photos,index=set.indexOf(p);
  $(".ph-counter").textContent=(index+1)+" "+u.of+" "+set.length;
  $(".ph-prev").disabled=index<=0;$(".ph-next").disabled=index>=set.length-1;
  adjacent=[set[index-1],set[index+1]].filter(Boolean).map(n=>{const pre=new Image();pre.src=photoURL(n,"full");return pre;});
 }
 function move(n){const set=filtered.includes(current)?filtered:photos,p=set[set.indexOf(current)+n];if(p)show(p.id,true);}
 function dismiss(){if(ownHistory){ownHistory=false;history.back();}else{history.replaceState(history.state,"",location.pathname+location.search);dialog.close();}}
 image.addEventListener("error",()=>$(".ph-error").hidden=false);
 grid.addEventListener("click",e=>{const a=e.target.closest("[data-photo]");if(!a||e.metaKey||e.ctrlKey||e.shiftKey)return;e.preventDefault();show(a.dataset.photo,true);});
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
 dialog.addEventListener("close",()=>{document.documentElement.style.overflow="";adjacent=[];if(opener instanceof HTMLElement&&document.contains(opener))opener.focus();else form.elements.q.focus();updateTail();});
 dialog.addEventListener("keydown",e=>{if(e.key==="ArrowLeft"||e.key==="ArrowRight"){e.preventDefault();move(e.key==="ArrowLeft"?-1:1);}});
 image.addEventListener("touchstart",e=>start=e.changedTouches[0].clientX,{passive:true});
 image.addEventListener("touchend",e=>{if(start!==null){const delta=e.changedTouches[0].clientX-start;if(Math.abs(delta)>50)move(delta>0?-1:1);start=null;}},{passive:true});
 function hash(){const id=location.hash.slice(1);if(photos.some(p=>p.id===id)){const i=filtered.findIndex(p=>p.id===id);if(i>=visible)append(Math.ceil((i+1)/12)*12);show(id,false);}else if(dialog.open){dialog.close();ownHistory=false;}}
 window.addEventListener("popstate",hash);window.addEventListener("hashchange",hash);
 if(form.elements.q.value)apply();else {grid.querySelectorAll("img").forEach((img,i)=>img.loading=i<firstRow()?"eager":"lazy");updateTail();}hash();
}

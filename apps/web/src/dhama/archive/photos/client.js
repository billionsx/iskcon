function wirePhotos() {
 const {photos,u} = JSON.parse(document.getElementById("ph-data").textContent);
 const $=s=>document.querySelector(s), grid=$(".ph-grid"), form=$(".ph-filter"), dialog=$(".ph-dialog"), image=$(".ph-large"), count=$("#ph-count"), more=$(".ph-more");
 let visible=12, filtered=photos, current=null, opener=null, start=null, ownHistory=false;
 const params=new URLSearchParams(location.search);
 form.elements.q.value=params.get("q")||""; form.elements.year.value=params.get("year")||""; form.elements.place.value=params.get("place")||"";
 const esc=s=>s.replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/"/g,"&quot;");
 function apply() {
  const q=form.elements.q.value.trim().toLowerCase(), year=form.elements.year.value, place=form.elements.place.value;
  filtered=photos.filter(p=>(!year||p.year===year)&&(!place||p.place===place)&&(!q||[p.id,p.year,p.place,u.place,p.author].some(s=>s.toLowerCase().includes(q))));
  count.textContent=filtered.length?filtered.length+" "+u.result:u.empty;
  grid.innerHTML=filtered.slice(0,visible).map(p=>`<article id="${p.id}"><a class="ph-tile" href="#${p.id}" data-photo="${p.id}" aria-label="${u.open} ${p.id.toUpperCase()}"><img src="/media/sp-archive/small/${p.id}.webp" width="${p.width}" height="${p.height}" loading="lazy" decoding="async" alt="${esc(u.title)}, ${u.place}, ${p.year}, ${p.id.toUpperCase()}"></a><p class="t-card">${u.place} · ${p.year}<br><span>${p.id.toUpperCase()}</span></p></article>`).join("");
  more.hidden=visible>=filtered.length;
 }
 function save() { const p=new URLSearchParams(); for(const k of ["q","year","place"])if(form.elements[k].value)p.set(k,form.elements[k].value);history.replaceState(history.state,"",location.pathname+(p.size?"?"+p:"")+location.hash); }
 form.addEventListener("submit",e=>e.preventDefault());
 form.addEventListener("input",()=>{visible=12;save();apply()});
 form.addEventListener("reset",()=>requestAnimationFrame(()=>{visible=12;save();apply()}));
 more.addEventListener("click",()=>{visible+=12;apply()});
 function show(id, push) {
  const p=photos.find(x=>x.id===id);if(!p)return;
  const first=!dialog.open;current=p;
  if(first){opener=document.activeElement;dialog.showModal();document.documentElement.style.overflow="hidden";$(".ph-close").focus();}
  if(push){if(first){history.pushState({photo:true},"","#"+p.id);ownHistory=true;}else history.replaceState(history.state,"","#"+p.id);}
  $(".ph-error").hidden=true; image.src="/media/sp-archive/full/"+p.id+".webp";image.alt=u.title+", "+u.place+", "+p.year;$("#ph-caption").textContent=u.place+" · "+p.year+" · "+p.id.toUpperCase();
  $(".ph-credit").textContent=u.credit+": "+p.author+" · "+u.rights;$(".ph-source").href=p.source;$(".ph-original").href="/media/sp-archive/o/"+p.id+".jpg";
  const index=filtered.indexOf(p);$(".ph-prev").disabled=index<=0;$(".ph-next").disabled=index<0||index===filtered.length-1;
 }
 function move(n){const p=filtered[filtered.indexOf(current)+n];if(p)show(p.id,true);}
 function dismiss(){if(ownHistory){ownHistory=false;history.back();}else{history.replaceState(history.state,"",location.pathname+location.search);dialog.close();}}
 image.addEventListener("error",()=>$(".ph-error").hidden=false);
 grid.addEventListener("click",e=>{const a=e.target.closest("[data-photo]");if(!a||e.metaKey||e.ctrlKey||e.shiftKey)return;e.preventDefault();show(a.dataset.photo,true);});
 $(".ph-close").addEventListener("click",dismiss);$(".ph-prev").addEventListener("click",()=>move(-1));$(".ph-next").addEventListener("click",()=>move(1));
 dialog.addEventListener("cancel",e=>{e.preventDefault();dismiss()});
 dialog.addEventListener("click",e=>{if(e.target===dialog&&!(e.clientX>=dialog.getBoundingClientRect().left&&e.clientX<dialog.getBoundingClientRect().right&&e.clientY>=dialog.getBoundingClientRect().top&&e.clientY<dialog.getBoundingClientRect().bottom))dismiss()});
 dialog.addEventListener("close",()=>{document.documentElement.style.overflow="";if(opener instanceof HTMLElement&&document.contains(opener))opener.focus();else form.elements.q.focus();});
 dialog.addEventListener("keydown",e=>{if(e.key==="ArrowLeft"||e.key==="ArrowRight"){e.preventDefault();move(e.key==="ArrowLeft"?-1:1);}});
 image.addEventListener("touchstart",e=>start=e.changedTouches[0].clientX,{passive:true});
 image.addEventListener("touchend",e=>{if(start!==null){const delta=e.changedTouches[0].clientX-start;if(Math.abs(delta)>50)move(delta>0?-1:1);start=null;}},{passive:true});
 function hash(){const id=location.hash.slice(1);if(photos.some(p=>p.id===id)){const i=filtered.findIndex(p=>p.id===id);if(i>=visible){visible=Math.ceil((i+1)/12)*12;apply();}show(id,false);}else if(dialog.open){dialog.close();ownHistory=false;}}
 window.addEventListener("popstate",hash);window.addEventListener("hashchange",hash);apply();hash();
}

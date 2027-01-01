function wireVideos() {
 const {rows,u,kinds,lang}=JSON.parse(document.querySelector("#va-data").textContent);
 const main=document.querySelector(".va-main"), form=main.querySelector(".va-form"), list=main.querySelector(".va-listview"), grid=main.querySelector(".va-grid"), detail=main.querySelector(".va-detail"), count=main.querySelector(".va-count"), pagination=main.querySelector(".va-pagination"), empty=main.querySelector(".va-empty"), number=main.querySelector(".va-number"), prev=main.querySelector(".va-prev"), next=main.querySelector(".va-next");
 const norm=s=>s.toLowerCase().normalize("NFKD").replace(/\p{M}/gu,"").replace(/[^\p{L}\p{N}]+/gu," ").trim();
 const includes=(val,q)=>!q.trim()||norm(q).split(/\s+/).every(w=>norm(val).includes(w));
 const date=x=>x.date+(x.dateTo?" – "+x.dateTo:"");
 const place=x=>lang?x.ruPlace:x.place;
 const placeWords=x=>[x.place,...x.placeAliases].join(" ");
 const make=(tag,txt,cls)=>{const el=document.createElement(tag);el.textContent=txt;if(cls)el.className=cls;return el;};
 const state=()=>{const q=new URLSearchParams(location.search);return {q:(q.get("q")||"").slice(0,200),p:(q.get("p")||"").slice(0,200),y:q.get("y")==="unknown"||rows.some(x=>x.date.slice(0,4)===q.get("y"))?q.get("y"):"",k:Object.prototype.hasOwnProperty.call(kinds,q.get("k"))?q.get("k"):"",page:Math.max(1,Number(q.get("page"))||1),id:location.hash.startsWith("#record-")?location.hash.slice(8):null};};
 const link=(s)=>{const params=new URLSearchParams();for(const k of ["q","p","y","k"])if(s[k])params.set(k,s[k]);if(s.page>1)params.set("page",String(s.page));return location.pathname+(params.size?"?"+params:"")+(s.id!==null?"#record-"+s.id:"");};
 const replace=(s)=>history.replaceState(history.state,"",link(s));
 function select(s){return rows.filter(x=>(!s.y||(s.y==="unknown"?!x.date:x.date.slice(0,4)===s.y))&&(!s.k||x.kind===s.k)&&(!s.p||x.place&&includes(placeWords(x),s.p))&&includes([x.title,date(x),placeWords(x),...kinds[x.kind]].join(" "),s.q));}
 let rendered="", opened=false;
 function render(s,focus=false) {
  if(s.id!==null) {
   const x=rows.find(r=>r.id===s.id);list.hidden=true;detail.hidden=false;opened=true;rendered="";
   const title=make("h1",x?.title||u.notFound,"t-hero");detail.replaceChildren(make("p",u.details,"t-eyebrow"),title);
   if(x){
    detail.append(make("p",u.rights,"t-body va-notice"));
    const dl=make("dl","","va-fields");
    const fields=[[u.date,date(x)],[u.place,place(x)],...(lang&&x.place?[[u.placeSource,x.place]]:[]),[u.kind,kinds[x.kind][lang]],[u.author,x.author],[u.owner,""],[u.duration,x.duration],[u.source,x.source]];
    for(const [label,v] of fields){const block=make("div","","");block.append(make("dt",label,"t-body va-muted"),make("dd",v||u.unknown,"t-body"));dl.append(block);}
    detail.append(dl);
   }
   const back=make("a",u.back,"va-action t-body va-back");back.href=link({...s,id:null});detail.append(back);
   if(focus){window.scrollTo(0,0);detail.focus({preventScroll:true});}
  } else {
   list.hidden=false;detail.hidden=true;
   for(const k of ["q","p","y","k"])form.elements[k].value=s[k];
   const matches=select(s), pages=Math.max(1,Math.ceil(matches.length/10));s.page=Math.min(pages,Math.max(1,Math.floor(s.page)));if(link(s)!==location.pathname+location.search+location.hash)replace(s);
   count.textContent=u.results+": "+matches.length;empty.hidden=!!matches.length;pagination.hidden=!matches.length;
   const key=JSON.stringify(s);
   if(rendered!==key||opened){
    grid.replaceChildren();
    for(const x of matches.slice((s.page-1)*10,s.page*10)){
     const li=make("li","",""), a=make("a","","va-record");a.href=link({...s,id:x.id});a.dataset.record=x.id;
     a.append(make("span",kinds[x.kind][lang]+" · "+(date(x)||u.unknown),"t-card va-muted"),make("h2",x.title,"t-sub"),make("span",place(x)||u.unknown,"t-body va-muted"),make("span",u.unavailable,"t-note va-status"));li.append(a);grid.append(li);
    }
    rendered=key;
   }
   number.textContent=s.page+" / "+pages;prev.disabled=s.page<=1;next.disabled=s.page>=pages;opened=false;
  }
  // Only RU/EN counterpart links can preserve the archive state. Registration of these links belongs to shared navigation.
  for(const a of document.querySelectorAll(".gn-tongue,.gf-tongue")){
   if(a.hreflang==="ru"||a.hreflang==="en"){
    const base=a.hreflang==="ru"?"/ru/srila-prabhupada/videos":"/srila-prabhupada/videos";
    a.href=base+link(s).slice(location.pathname.length);
   }
  }
 }
 function saveList(id=""){history.replaceState({...history.state,vaList:true,scroll:scrollY,focusRecord:id},"",location.href);}
 function go(s,{record="",top=false}={}){if(!opened)saveList(record);history.pushState({vaFromList:!!record},"",link(s));render(s,s.id!==null);if(top&&s.id===null)count.scrollIntoView({block:"start"});}
 form.addEventListener("submit",e=>{e.preventDefault();const s=state();for(const k of ["q","p","y","k"])s[k]=form.elements[k].value;s.page=1;s.id=null;go(s,{top:true});});
 form.addEventListener("reset",e=>{e.preventDefault();go({q:"",p:"",y:"",k:"",page:1,id:null},{top:true});});
 prev.addEventListener("click",()=>go({...state(),page:state().page-1},{top:true}));
 next.addEventListener("click",()=>go({...state(),page:state().page+1},{top:true}));
 main.addEventListener("click",e=>{
  if(e.defaultPrevented||e.button||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;
  const a=e.target.closest("a[data-record]");if(a){e.preventDefault();go({...state(),id:a.dataset.record},{record:a.dataset.record});return;}
  const back=e.target.closest(".va-back");if(back){e.preventDefault();if(history.state?.vaFromList)history.back();else go({...state(),id:null},{top:true});}
 });
 history.scrollRestoration="manual";
 window.addEventListener("popstate",()=>{
  const s=state(), old=history.state;render(s,s.id!==null);
  if(s.id===null){requestAnimationFrame(()=>{window.scrollTo(0,old?.scroll||0);if(old?.focusRecord)grid.querySelector('[data-record="'+CSS.escape(old.focusRecord)+'"]')?.focus({preventScroll:true});});}
 });
 render(state(),state().id!==null);
}

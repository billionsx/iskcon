/* Same-origin catalogue and exact detail. No location permission, external tiles or embedded external media. */
(() => {
  wireMenu(document.body); wireFoot(document.body);
  const $ = s => document.querySelector(s), config = JSON.parse($("#ce-config").textContent);
  const V = makeCentresView(config.l,config.w,config.countries,config.relations), u = V.label;
  const status = $("#ce-status"), retry = $("#ce-retry");
  const deadlineJSON = async url => {
    const controller = new AbortController();
    const timer = setTimeout(()=>controller.abort(),12000);
    try {
      const r = await fetch(url,{signal:controller.signal});
      if (!r.ok) throw Object.assign(new Error("request"),{status:r.status});
      return await r.json();
    } finally {clearTimeout(timer);}
  };
  if(config.mode==="detail") {
    const prefix = V.path()+"/", slug = location.pathname.startsWith(prefix)?location.pathname.slice(prefix.length):"";
    let loading = false;
    const load = async (event) => {
      const keyboard=event?.detail===0;
      if(loading)return; loading=true; retry.hidden=true; status.textContent=u("loading");
      if(!V.publicSlug(slug)){status.textContent=u("unavailable");loading=false;return;}
      try{
        const data=await deadlineJSON("/api/centers/"+encodeURIComponent(slug));
        const row=V.normalise(data?.center);
        if(!row || row.slug!==slug || data.center.status!=="live")throw new Error("identity");
        $("#ce-name").textContent=row.name; $("#ce-place").textContent=V.place(row);
        $("#ce-detail").innerHTML=V.detail(data); document.title=row.name+" · "+u("title");
        status.textContent=""; if(keyboard&&document.activeElement===document.body)$("#ce-name").focus({preventScroll:true});
      }catch(e){status.textContent=e.status===404?u("unavailable"):u("detailError");retry.hidden=e.status===404;}
      finally{loading=false;}
    };
    retry.addEventListener("click",load);load();return;
  }
  const q=$("#ce-q"), country=$("#ce-country"), city=$("#ce-city"), type=$("#ce-type"), clear=$("#ce-clear"), list=$("#ce-results"), more=$("#ce-more"), counter=$("#ce-count");
  const panel=$("#ce-filter-panel"), mapButtons=$("#ce-map-buttons"), mapCanvas=$(".ce-map-canvas");
  const restored=history.state?.centreCatalogue, validState=restored&&restored.entry===location.pathname;
  const string=v=>typeof v==="string"?v:"";
  const f={q:validState?string(restored.q).slice(0,160):"",country:validState?string(restored.country):"",city:validState?string(restored.city):"",type:validState?string(restored.type):""};
  let selected=validState&&Array.isArray(restored.selected)?restored.selected.filter(V.validSlug):[];
  panel.open=!!(validState&&restored.filterOpen);
  let shown=validState&&Number.isSafeInteger(restored.shown)&&restored.shown>=30?restored.shown:30;
  let rows=[], offset=0, complete=false, loading=false, failed=false, restarting=false, renderSig="", mapSig="", intent=0;
  const cardData=new WeakMap();
  let pending=validState&&V.validSlug(restored.slug)?restored:null;
  const noteIntent=()=>{intent++;pending=null;};
  document.addEventListener("pointerdown",noteIntent,{capture:true,passive:true});
  document.addEventListener("keydown",noteIntent,{capture:true});
  document.addEventListener("wheel",noteIntent,{capture:true,passive:true});
  const optionText={country:u("allCountries"),city:u("allCities"),type:u("allTypes")};
  const applyOptions=(el,field,values)=>{
    const options=V.options(values,field);
    if(f[field]&&!options.some(x=>x.value===f[field]))options.push({value:f[field],label:f[field]});
    const sig=JSON.stringify(options);
    if(el.dataset.options!==sig){
      const first=new Option(optionText[field],"");
      el.replaceChildren(first,...options.map(o=>new Option(o.label,o.value)));el.dataset.options=sig;
    }
    el.value=f[field];
  };
  const save=(row=null,keyboard=false)=>{
    const r=row?.getBoundingClientRect();
    try{history.replaceState({...history.state,centreCatalogue:{entry:location.pathname,...f,shown,selected,filterOpen:panel.open,scroll:window.scrollY,slug:row?.dataset.centre||"",top:r?.top??0,keyboard:!!keyboard}},"");}catch{/* private browsing */}
  };
  const restore=()=>{
    if(!pending)return;
    const wanted=pending, row=list.querySelector('[data-centre="'+wanted.slug+'"]');
    if(!row){if(complete)pending=null;return;}
    pending=null;const before=intent;
    requestAnimationFrame(()=>requestAnimationFrame(()=>{
      if(before!==intent||!row.isConnected)return;
      const top=Number.isFinite(wanted.top)?wanted.top:0;
      window.scrollTo({top:Math.max(0,window.scrollY+row.getBoundingClientRect().top-top),behavior:"instant"});
      if(wanted.keyboard&&row.tagName==="A")row.focus({preventScroll:true});
    }));
  };
  const drawTargets=filtered=>{
    const {width,height}=mapCanvas.getBoundingClientRect();if(width<48||height<48)return;
    const groups=[];
    for(const row of filtered){const pt=V.project(row);if(!pt)continue;
      const x=Math.max(24,Math.min(width-24,pt[0]*width/1440)),y=Math.max(24,Math.min(height-24,pt[1]*height/720));
      const g=groups.find(g=>Math.abs(g.x-x)<48&&Math.abs(g.y-y)<48);
      if(g)g.rows.push(row);else groups.push({x,y,rows:[row]});
    }
    const active=document.activeElement, old=active?.dataset?.points?.split(" ")||[];
    const sig=JSON.stringify(groups.map(g=>[g.x,g.y,g.rows.map(r=>r.slug),g.rows.map(r=>r.name)]));
    if(mapButtons.dataset.sig!==sig){
      mapButtons.replaceChildren(...groups.map(g=>{
        const b=document.createElement("button");b.type="button";b.className="ce-map-point";
        b.dataset.points=g.rows.map(r=>r.slug).join(" ");b.style.left=g.x+"px";b.style.top=g.y+"px";
        b.setAttribute("aria-label",g.rows.length===1?g.rows[0].name:u("mapGroup")+": "+g.rows.length);
        if(g.rows.length>1){const n=document.createElement("span");n.textContent=String(g.rows.length);b.append(n);}
        return b;
      }));mapButtons.dataset.sig=sig;
      if(old.length){const target=[...mapButtons.children].find(b=>b.dataset.points.split(" ").some(x=>old.includes(x)));target?.focus({preventScroll:true});}
    }
    for(const b of mapButtons.children)b.setAttribute("aria-pressed",String(b.dataset.points.split(" ").every(x=>selected.includes(x))));
  };
  const render=()=>{
    if(q.value!==f.q)q.value=f.q;clear.hidden=!f.q;
    applyOptions(country,"country",rows);
    applyOptions(city,"city",f.country?rows.filter(r=>r.country===f.country):rows);
    applyOptions(type,"type",rows);
    const filtered=rows.filter(r=>V.matches(r,f));
    const listed=selected.length?filtered.filter(r=>selected.includes(r.slug)):filtered;
    const visible=listed.slice(0,shown),sig=JSON.stringify(visible);
    if(sig!==renderSig){
      // Keep mounted cards when later pages append; do not steal focus from a person browsing.
      const active=document.activeElement,focused=active?.matches("a[data-centre]")&&list.contains(active),before=focused?active.getBoundingClientRect():null;
      const prior=new Map([...list.children].map(el=>[el.querySelector("[data-centre]")?.dataset.centre,el]));
      visible.forEach((row,index)=>{let card=prior.get(row.slug);const data=JSON.stringify(row);if(!card||cardData.get(card)!==data){const t=document.createElement("template");t.innerHTML=V.card(row);const next=t.content.firstElementChild;if(card){const old=card.querySelector("[data-centre]"),fresh=next.querySelector("[data-centre]");old.replaceChildren(...fresh.childNodes);}else card=next;cardData.set(card,data);}if(list.children[index]!==card)list.insertBefore(card,list.children[index]||null);prior.delete(row.slug);});
      for(const card of prior.values())card.remove();
      // Moving an already-focused card can blur it in WebKit. Restore only the same still-connected anchor, never an unrelated card or a focus that has left the list.
      if(focused&&active.isConnected&&document.activeElement!==active){active.focus({preventScroll:true});const after=active.getBoundingClientRect();if(before.bottom>0&&before.top<innerHeight&&(after.top<0||after.bottom>innerHeight))active.scrollIntoView({block:"nearest",inline:"nearest",behavior:"instant"});}
      renderSig=sig;}
    const pts=filtered.map(V.project),pointSig=JSON.stringify(pts);
    if(pointSig!==mapSig){const g=$("#ce-pins");g.replaceChildren(...pts.filter(Boolean).map(([x,y])=>{const el=document.createElementNS("http://www.w3.org/2000/svg","circle");el.setAttribute("cx",String(x));el.setAttribute("cy",String(y));el.setAttribute("r","4");return el;}));mapSig=pointSig;}
    drawTargets(filtered);
    $("#ce-map-selection").hidden=!selected.length;$("#ce-selected-count").textContent=u("mapSelected")+": "+listed.length;
    const n=pts.filter(Boolean).length;$("#ce-map-count").textContent=u("mapped")+": "+n.toLocaleString(config.l)+" · "+u("unmapped")+": "+(filtered.length-n).toLocaleString(config.l);
    counter.textContent=(complete?u("matches"):u("loaded"))+": "+(complete?listed.length:rows.length).toLocaleString(config.l);
    status.textContent=failed?(restarting?u("changed"):rows.length?u("partialError"):u("error")):loading?(rows.length?u("loadingPartial"):u("loading")):!filtered.length?(complete?u("none"):u("partialNone")):"";
    retry.hidden=!failed;
    more.hidden=visible.length>=listed.length;
    restore();
  };
  const PAGE=100;
  const load=async()=>{
    if(loading||complete)return;loading=true;failed=false;render();
    // For a changed/overlapping page, rebuild a fresh candidate snapshot; preserve previously loaded rows and active filters until a complete coherent pass.
    const scan=restarting?[]:rows;let at=restarting?0:offset,done=false;
    try{
      // Exact source values and all facets; server q is name-only and its country parameter
      // is ISO2. Do not infer missing codes or omit same-city identities.
      while(!done){
        const data=await deadlineJSON("/api/centers?"+new URLSearchParams({limit:String(PAGE),offset:String(at)}));
        if(!data||!Array.isArray(data.items)||data.items.length>PAGE||(data.count!=null&&data.count!==data.items.length))throw new Error("format");
        const page=data.items.map(V.normalise);
        if(page.some(x=>!x))throw new Error("row");
        const ids=new Set(scan.map(r=>r.id)),slugs=new Set(scan.map(r=>r.slug));
        for(const r of page){if(ids.has(r.id)||slugs.has(r.slug))throw Object.assign(new Error("repeat"),{repeat:true});ids.add(r.id);slugs.add(r.slug);}
        scan.push(...page);at+=page.length;done=page.length<PAGE;
        if(!restarting){offset=at;complete=done;render();}
      }
      rows=scan;offset=at;complete=done;restarting=false;
    }catch(e){failed=true;if(e?.repeat)restarting=true;}finally{loading=false;render();}
  };
  const changed=()=>{selected=[];shown=30;pending=null;render();save();};
  mapButtons.addEventListener("click",e=>{
    const b=e.target.closest?.("button[data-points]");if(!b||!mapButtons.contains(b))return;
    selected=b.dataset.points.split(" ");shown=30;pending=null;render();save();
  });
  $("#ce-map-clear").addEventListener("click",e=>{selected=[];shown=30;render();save();if(e.detail===0)mapButtons.querySelector("button")?.focus();});
  panel.addEventListener("toggle",()=>{if(!pending)save();});
  new ResizeObserver(()=>drawTargets(rows.filter(r=>V.matches(r,f)))).observe(mapCanvas);
  $("#ce-search").addEventListener("submit",e=>{e.preventDefault();});
  q.addEventListener("input",()=>{f.q=q.value;changed();});
  clear.addEventListener("click",()=>{f.q="";changed();q.focus();});
  country.addEventListener("change",()=>{f.country=country.value;f.city="";changed();});
  city.addEventListener("change",()=>{f.city=city.value;changed();});
  type.addEventListener("change",()=>{f.type=type.value;changed();});
  more.addEventListener("click",e=>{
    const prev=shown;shown+=30;render();
    if(e.detail===0&&more.hidden){const all=[...list.querySelectorAll("[data-centre]")],node=all.slice(prev).find(x=>x.tagName==="A")||all.slice(0,prev).reverse().find(x=>x.tagName==="A");if(node){node.focus({preventScroll:true});node.scrollIntoView({block:"nearest",inline:"nearest",behavior:"instant"});}}
    save();
  });
  retry.addEventListener("click",e=>{if(e.detail===0)q.focus();load();});
  list.addEventListener("click",e=>{
    const row=e.target.closest?.("[data-centre]");
    if(row?.tagName==="A"&&list.contains(row)&&e.button===0&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&!e.shiftKey){save(row,e.detail===0);}
  },true);
  // A native link click saves before the browser leaves; pagehide may be too late on Safari.
  window.addEventListener("pagehide",()=>{
    const saved=history.state?.centreCatalogue;
    if(!saved?.slug&&!pending)save();
  });
  render();load();
})();


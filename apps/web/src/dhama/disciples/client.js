/* Страница учеников: годы, места, поиск и карточка. Разметку списка даёт view.ts, данные приходят одним файлом. */
(() => {
  const $ = (s) => document.querySelector(s), body = document.body, list = $("#list"), q = $("#q"), hits = $("#hits"), rail = $("#rail"), who = $("#who"), stage = $("#years"), calm = matchMedia("(prefers-reduced-motion: reduce)");
  let D = null, V = null, search = null, mode = "y", now = "1966", selected = 0, shown = 60, found = [];
  // A pending history scroll/focus must not override a new user action or input.
  let userIntent = 0, queryRevision = 0; for (const type of ["pointerdown","keydown","input","wheel","touchstart"]) document.addEventListener(type, () => { userIntent++; }, { capture:true, passive:true });

  let ready, loading = false;
  const notice = $("#catalogue-state"), status = $("#catalogue-status"), retry = $("#catalogue-retry");
  const load = async (again) => {
    const controller = new AbortController(); let timer;
    try {
      const request = fetch(body.dataset.list, { signal: controller.signal, cache: again ? "reload" : "default" })
        .then(r => { if (!r.ok) throw new Error(r.status); return r.json(); });
      const deadline = new Promise((_, reject) => { timer = setTimeout(() => { controller.abort(); reject(new Error("catalogue timeout")); }, 12000); });
      const d = await Promise.race([request, deadline]);
      if (!d || !Array.isArray(d.p) || !d.p.length || !Array.isArray(d.at) || !Array.isArray(d.at2) || !d.w || d.l !== document.documentElement.lang) throw new Error("catalogue format");
      const view = makeView(d); D = d; V = view; return d;
    } catch { return null; } finally { clearTimeout(timer); }
  };
  const disableCatalogue = off => {
    document.querySelectorAll("#q, #clear, #facet, #step-filter, button[data-i], button[data-y], button[data-p], #all-places").forEach(el => { el.disabled = off; });
  };
  const message = failed => { notice.hidden = false; status.textContent = notice.dataset[failed ? "error" : "loading"]; retry.hidden = !failed && !retry.disabled; };


  /* ── год или место ── */
  const mark = () => { if (mode === "p" && !rail.querySelector(`[data-p="${now}"]`)) { const b = document.createElement("button"); b.type = "button"; b.dataset.p = now; b.textContent = V.placeName(+now); rail.querySelector(".r-p").prepend(b); }
    document.querySelectorAll("[data-y], [data-p]").forEach((b) => { if (b.closest(".go-on")) return; const on = mode === "y" ? b.dataset.y === now : b.dataset.p === now; if (on) b.setAttribute("aria-current", "true"); else b.removeAttribute("aria-current"); });
    const c = rail.querySelector("[aria-current]"), box = c && c.closest("div"); if (box) box.scrollTo({ left: c.offsetLeft - (box.clientWidth - c.offsetWidth) / 2, behavior: calm.matches ? "auto" : "smooth" }); };
  const pick = m => { stage.dataset.mode=m; document.querySelectorAll("#facet input").forEach(x=>{x.checked=x.value===m;}); };
  const facet = m => { pick(m); rail.dataset.mode=m; };
  /* History contains the selected stage, year/place, focus and scroll. */
  const catalogueVersion=body.dataset.list;
  const focusKey = () => { const el=document.activeElement; if(!el)return ""; for(const k of ["y","p","i"])if(el.dataset[k]!==undefined)return '[data-'+k+'="'+el.dataset[k]+'"]'; if(el.matches("#list nav a")&&/^#m19\d{2}-\d{2}$/.test(el.hash))return '#list nav a[href="'+el.hash+'"]'; if(el.name==="facet")return '#facet input[value="'+el.value+'"]'; if(el.name==="initiation-step")return '#step-filter input[value="'+el.value+'"]'; if(el.id)return '#'+el.id; return ""; };
  const step = (state, url) => { try { history.replaceState({ ...history.state, y: scrollY, width: innerWidth, focus: focusKey(), focusData:catalogueVersion, q: q.value }, ""); history.pushState(state, "", url); } catch(e) { /* address unavailable */ } };
  const stageAt = () => { const n=new URL(location.href).searchParams.get("step"); return ["1","2","3"].includes(n)?+n:0; };
  const urlOf = (n,m,v) => { const u=new URL(location.href); if(n)u.searchParams.set("step",String(n));else u.searchParams.delete("step"); u.hash=m==="y"?(v||"undated"):"p"+v;return u.pathname+u.search+u.hash; };
  // The open picker is UI state, not a different year/place result or URL.
  const rememberPicker = (capture=false) => { try { history.replaceState({...history.state,placeBrowse:{version:catalogueVersion,step:selected,mode:stage.dataset.mode,expanded:$("#at").classList.contains("whole")},...(capture?{focus:focusKey(),focusData:catalogueVersion,y:scrollY}:{})},""); }catch{} };
  const restorePicker = () => { const s=history.state?.placeBrowse, valid=s?.version===catalogueVersion&&s.step===selected&&["y","p"].includes(s.mode), expanded=valid&&s.expanded===true;
    pick(valid?s.mode:mode); $("#at").classList.toggle("whole",expanded); $("#all-places").hidden=expanded||V.byPlace.size<=24; };
  const renderControls = () => {
    const C=V.controls(now,mode); $("#bars").innerHTML=C.bars; $("#at ul").innerHTML=C.at; rail.querySelector(".r-y").innerHTML=C.ry; rail.querySelector(".r-p").innerHTML=C.rp;
    $("#at").classList.remove("whole"); $("#all-places").hidden=V.byPlace.size<=24;
    $(".total").textContent=V.num(V.ids.length)+" "+V.many(V.ids.length)+" "+D.w[["orderAll","orderFirst","orderSecond","orderThird"][selected]];
    $("#step-exact").hidden=selected<2;
    document.querySelectorAll("#step-filter input").forEach(x=>{x.checked=+x.value===selected;});
  };
  const show = async (m,v,go,quiet,n=selected) => { if (!await ready) return;
    const change=n!==selected; if(change){selected=n;V=makeView(D,n);search=null;}
    if(m==="p"&&!V.byPlace.has(+v)||m==="y"&&!V.byYear.has(v)){m="y";v=V.DEFAULT;if(quiet)try{history.replaceState(history.state,"",urlOf(n,m,v));}catch(e){}}
    if(!quiet&&(change||m!==mode||v!==now))step({},urlOf(n,m,v));
    mode=m;now=v;if(change)renderControls();facet(m);list.innerHTML=m==="y"?V.year(v):V.place(+v);mark();if(!quiet)rememberPicker();
    if(change&&q.value)await ask();
    if(go){const h=(m==="y"&&v?list.querySelector('[data-year-head="'+v+'"] h2'):null)||list.querySelector("h2"); if(h){window.scrollTo({top:h.getBoundingClientRect().top+scrollY-96,behavior:"instant"});h.focus({preventScroll:true});}}
  };
  document.addEventListener("click",async e=>{const b=e.target.closest("[data-y], [data-p]");if(b){e.preventDefault();show(b.dataset.y!==undefined?"y":"p",b.dataset.y??b.dataset.p,true);return;}const n=e.target.closest("[data-i]");if(n){if (!await ready) return;if(!V.ids.includes(+n.dataset.i))return;step({card:+n.dataset.i,cardData:catalogueVersion,q:q.value,resultPage:q.value.trim()?pageState():undefined});open(+n.dataset.i);}});
  document.querySelectorAll("#facet input").forEach(x=>x.addEventListener("change",()=>{pick(x.value);rememberPicker(true);}));
  const stepFilter=$("#step-filter");
  stepFilter.addEventListener("keydown",e=>{if(e.target.matches("input")&&["ArrowLeft","ArrowRight","ArrowUp","ArrowDown"," ","Home","End"].includes(e.key))stepFilter.dataset.keyboard="true";});
  stepFilter.addEventListener("pointerdown",()=>{delete stepFilter.dataset.keyboard;});
  const revealStep = x=>{if(document.activeElement!==x)return;const label=x.closest("label"),r=label.getBoundingClientRect(),gap=parseFloat(getComputedStyle(stepFilter).getPropertyValue("--sp-2"))||0,top=(parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop)||0)+gap,bottom=innerHeight-gap;const dy=r.bottom>bottom?r.bottom-bottom:r.top<top?r.top-top:0;if(dy)window.scrollBy({top:dy,behavior:"instant"});};
  stepFilter.addEventListener("focusin",e=>{if(e.target.matches("input")&&(stepFilter.dataset.keyboard||e.target.matches(":focus-visible")))requestAnimationFrame(()=>requestAnimationFrame(()=>revealStep(e.target)));});
  stepFilter.addEventListener("focusout",()=>{requestAnimationFrame(()=>{if(!stepFilter.contains(document.activeElement))delete stepFilter.dataset.keyboard;});});
  document.querySelectorAll("#step-filter input").forEach(x=>x.addEventListener("change",async()=>{if (!await ready) return;const n=+x.value;if(n===selected)return;const next=makeView(D,n);await show("y",next.DEFAULT,false,false,n);
    if(stepFilter.dataset.keyboard||x.matches(":focus-visible"))revealStep(x);
  }));
  const all=$("#all-places");if(all)all.addEventListener("click",e=>{const first=[...$("#at").querySelectorAll("button[data-p]")].find(x=>!x.getClientRects().length), move=e.detail===0||document.activeElement===all;$("#at").classList.add("whole");all.hidden=true;if(move&&first)revealControl(first);rememberPicker(true);});

  /* ── полоска внизу: видна, пока человек идёт по списку ── */
  const seen = { list: false, bars: true }; const strip = () => rail.classList.toggle("on", seen.list && !seen.bars && !body.classList.contains("asking"));
  new IntersectionObserver((es) => { seen.list = es[es.length - 1].isIntersecting; strip(); }, { rootMargin: "-78% 0px -21% 0px" }).observe(list);
  new IntersectionObserver((es) => { seen.bars = es[es.length - 1].isIntersecting; strip(); }).observe($("#pick"));

  /* ── поиск ── */
  const find = text => (search ??= makeSearch(D, V))(text);
  // Expanded results belong to this query, initiation stage and exact catalogue version.
  const pageState = () => ({ q:q.value, step:selected, version:catalogueVersion, shown });
  const pageLimit = () => { const s=history.state?.resultPage; return s?.q===q.value&&s.step===selected&&s.version===catalogueVersion&&Number.isInteger(s.shown)&&s.shown>=60&&(s.shown-60)%120===0&&s.shown<=D.p.length+120?s.shown:60; };
  const restoreLimit = () => { if(q.value.trim()&&!hits.hidden){const n=pageLimit();if(n!==shown){shown=n;draw();}} };
  const revealControl = first => { first.focus({preventScroll:true}); const r=first.getBoundingClientRect(), gap=parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--sp-2"))||0,top=(parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop)||0)+gap,bottom=innerHeight-gap;const dy=r.bottom>bottom?r.bottom-bottom:r.top<top?r.top-top:0;if(dy)window.scrollBy({top:dy,behavior:"instant"}); };
  const draw = () => { hits.innerHTML = `<p class="sum" role="status">${found.length ? `${D.w.found} ${V.num(found.length)}` : D.w.none}</p>${found.length ? `<ul>${found.slice(0, shown).map(V.hit).join("")}</ul>` : ""}${found.length > shown ? `<p class="go-on"><button type="button" class="pill" id="more">${D.w.more}</button></p>` : ""}`; };
  const ask = async () => { const v = q.value; if (!await ready) return; if (v !== q.value) return; const on = !!v.trim(); body.classList.toggle("asking", on); hits.hidden = !on; $("#clear").hidden = !on; strip(); if (!on) { hits.innerHTML = ""; return; } found = find(v); shown = pageLimit(); draw(); };
  const rememberQuery = () => { queryRevision++; try { const {resultPage,...state}=history.state||{}; history.replaceState({ ...state, q:q.value, focus:"#q", y:scrollY }, ""); } catch{} };
  q.addEventListener("input", () => { rememberQuery(); void ask(); }); $("#ask").addEventListener("submit", (e) => { e.preventDefault(); q.blur(); });
  q.addEventListener("focus", () => { if (innerWidth < 735) setTimeout(() => window.scrollTo({ top: q.getBoundingClientRect().top + scrollY - 76, behavior: calm.matches ? "auto" : "smooth" }), 60); });
  $("#clear").addEventListener("click", () => { q.value = ""; rememberQuery(); void ask(); q.focus(); });
  hits.addEventListener("click", e => {
    const more=e.target.closest("#more"), ul=hits.querySelector("ul");if(!more||!ul)return;
    const start=shown, end=Math.min(start+120,found.length);if(end<=start)return;
    const moveFocus=e.detail===0||document.activeElement===more;
    ul.insertAdjacentHTML("beforeend",found.slice(start,end).map(V.hit).join(""));shown+=120;
    const first=ul.children[start]?.querySelector("button");if(found.length<=shown)more.closest(".go-on")?.remove();
    if(moveFocus&&first)revealControl(first);
    try{history.replaceState({...history.state,q:q.value,resultPage:pageState(),focus:focusKey(),focusData:catalogueVersion,y:scrollY},"");}catch{}
  });

  /* ── карточка ── */
  let back = null; const keepClose = () => { if (who.open && who.scrollHeight > who.clientHeight + 1) who.classList.add("long-card"); };
  if (typeof ResizeObserver === "function") { const cardSize = new ResizeObserver(keepClose); cardSize.observe(who); cardSize.observe($("#who-in")); }
  addEventListener("resize", keepClose);
  const returnContext=()=>{const saved=history.state?.contextReturn,link=who.querySelector(".context-person");if(!saved||!link||!who.open)return;requestAnimationFrame(()=>{if(!who.open)return;link.focus({preventScroll:true});who.scrollTop=saved.scroll;});};const open = async (i) => { if (!await ready) return; const saved=history.state?.contextReturn;if(saved&&q.value!==saved.q){q.value=saved.q;await ask();} back = document.activeElement; who.classList.remove("long-card"); $("#who-in").innerHTML = V.card(i); who.showModal(); who.scrollTop = 0; keepClose(); returnContext(); };
  who.addEventListener("click",e=>{if(e.target.closest(".context-person")&&e.button===0&&!e.metaKey&&!e.ctrlKey&&!e.shiftKey&&!e.altKey){try{history.replaceState({...history.state,contextReturn:{q:q.value,scroll:who.scrollTop}},"");}catch{}}});
  addEventListener("pageshow",e=>{if(e.persisted)returnContext();});
  const hide = () => { if (!who.open || who.classList.contains("bye")) return; if (calm.matches) { who.close(); return; } who.classList.add("bye"); setTimeout(() => { who.classList.remove("bye"); who.close(); }, 220); }, shut = () => { if (!who.open || who.classList.contains("bye")) return; if (history.state && history.state.card !== undefined) history.back(); else hide(); };
  who.addEventListener("cancel", (e) => { e.preventDefault(); shut(); }); who.addEventListener("click", (e) => { if (e.target === who || e.target.closest(".x")) shut(); }); who.addEventListener("close", () => { if (back) back.focus({ preventScroll: true }); });

  /* ── year, place and stage from address ── */
  const place=()=>{let h="";try{h=decodeURIComponent(location.hash.slice(1));}catch(e){}const m=/^m?(19\d{2})(?:-\d\d)?$/.exec(h);return m?["y",m[1]]:h==="undated"?["y",""]:/^p-?\d+$/.test(h)?["p",h.slice(1)]:["y",null];};
  const month=(focus=false)=>{const h=location.hash.slice(1),e=h[0]==="m"&&document.getElementById(h);if(!e)return; e.scrollIntoView({behavior:"instant"});if(focus){const title=e.querySelector("h3");if(title){title.tabIndex=-1;title.focus({preventScroll:true});const intent=userIntent;requestAnimationFrame(()=>requestAnimationFrame(()=>{if(intent===userIntent&&document.activeElement===title&&location.hash==="#"+h){e.scrollIntoView({behavior:"instant"});rememberMonth();}}));}}};
  document.addEventListener("click",e=>{const a=e.target.closest("#list nav a");if(!a||!/^#m19\d{2}-\d{2}$/.test(a.hash)||e.button!==0||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;if(!document.getElementById(a.hash.slice(1)))return;e.preventDefault();a.focus({preventScroll:true});if(location.hash!==a.hash)step({monthJump:true},a.hash);month(true);});
  // Keep an explicitly reached month pinned across width changes, never after browsing away.
  let pin="", pinWidth=innerWidth; const rememberMonth=()=>{if(innerWidth!==pinWidth||who.open)return;const h=location.hash.slice(1),e=h[0]==="m"&&document.getElementById(h);pin=e&&Math.abs(e.getBoundingClientRect().top-parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop))<3?h:"";}; addEventListener("scroll",rememberMonth,{passive:true}); addEventListener("resize",()=>{if(innerWidth===pinWidth)return;pinWidth=innerWidth;if(pin&&location.hash==="#"+pin&&!who.open){month();requestAnimationFrame(rememberMonth);}else pin="";});
  const langMemory = "mds-disciples-language";
  const arrivingQuery = () => { try { const item=sessionStorage.getItem(langMemory);sessionStorage.removeItem(langMemory);const saved=item&&JSON.parse(item);return saved?.to===location.pathname+location.search+location.hash&&typeof saved.q==="string"&&typeof saved.at==="number"&&Date.now()-saved.at>=0&&Date.now()-saved.at<60000?saved.q:null; }catch{return null;} };
  // History row indices are scoped to the exact content-hashed catalogue. A legacy or different catalogue cannot prove identity.
  const safeState=()=>{const s=history.state||{};if(s.card===undefined||s.cardData===catalogueVersion&&Number.isInteger(s.card)&&D.p[s.card])return s;
    const {card,cardData,contextReturn,...rest}=s,q0=typeof rest.q==="string"?rest.q:contextReturn?.q;
    const clean={...rest,q:typeof q0==="string"?q0:"",focus:q0?"#q":"#list h2",focusData:catalogueVersion};try{history.replaceState(clean,"");}catch{}return clean;};
  const safeFocus=s=>typeof s.focus==="string"&&s.focus.startsWith("[data-i=")&&s.focusData!==catalogueVersion?(q.value?"#q":"#list h2"):s.focus;
  const restoreList = async () => {const state=safeState(), incoming=arrivingQuery(), value=incoming??state.q;if(typeof value==="string"&&q.value!==value){q.value=value;await ask();}
    if(incoming!==null){try{history.replaceState({...history.state,q:incoming},"");}catch{}return;}
    if(state.card===undefined&&state.focus){const intent=userIntent, active=document.activeElement, restore=()=>{if(intent!==userIntent||active!==document.activeElement)return;try{const el=document.querySelector(safeFocus(state));if(el&&el.getClientRects().length)el.focus({preventScroll:true});if(typeof state.y==="number")window.scrollTo({top:state.y,behavior:"instant"});}catch{}};requestAnimationFrame(()=>requestAnimationFrame(restore));}
  };

  const initialise = async () => {
    const [m,v]=place(), n=stageAt(), monthArrival=/^#m19\d{2}-\d{2}$/.test(location.hash); if(n||v!==null||m!=="y")await show(m,v??makeView(D,n).DEFAULT,!monthArrival,true,n);
    restorePicker(); const arrival=safeState(); if(!monthArrival||!userIntent||arrival.card!==undefined||arrival.focus)month(monthArrival&&!userIntent&&arrival.card===undefined&&!arrival.focus); await restoreList(); if(q.value.trim()&&hits.hidden)await ask();
    const state=safeState(); if(state.card!==undefined&&V.data[state.card])await open(state.card);
  };
  const begin = again => {
    if (loading) return;
    loading = true; const retryFocus = document.activeElement === retry;
    if (again) { retry.disabled = true; message(false); }
    const wait = setTimeout(() => { if (loading) message(false); }, 500);
    ready = load(again);
    void ready.then(async d => {
      clearTimeout(wait);
      if (!d) {
        const oldFocus = document.activeElement, focusLost = oldFocus?.closest("#ask, #facet, #step-filter, #pick, #list, #rail");
        disableCatalogue(true); facet(mode); document.querySelectorAll("#step-filter input").forEach(x => { x.checked = +x.value === selected; });
        if (!q.value && typeof history.state?.q === "string") q.value = history.state.q;
        message(true); retry.disabled = false; loading = false;
        if (focusLost || retryFocus && (document.activeElement === document.body || document.activeElement === retry)) retry.focus();
        return;
      }
      disableCatalogue(false); notice.hidden = true; retry.hidden = true; retry.disabled = false;
      await initialise(); loading = false;
      if (retryFocus && (document.activeElement === document.body || document.activeElement === retry)) q.focus({preventScroll:true});
    }).catch(() => {
      D = V = null; ready = Promise.resolve(null); disableCatalogue(true); message(true); retry.disabled = false; loading = false;
    });
  };
  retry.addEventListener("click", () => begin(true)); begin(false);

  const closeForHistory = () => who.open ? new Promise(resolve => { who.addEventListener("close",resolve,{once:true});hide(); }) : Promise.resolve();
  addEventListener("popstate",async()=>{if (!await ready) return;const state=safeState(),[m,v0]=place(),n=stageAt(),v=v0??makeView(D,n).DEFAULT;
    const changed=m!==mode||v!==now||n!==selected, closing=who.open, intent=userIntent, rev=queryRevision;
    if(closing)await closeForHistory();
    if(state.card!==undefined){
      if(changed)await show(m,v,false,true,n);
      if(intent===userIntent)restorePicker();
      if(rev===queryRevision){if(typeof state.q==="string"&&q.value!==state.q){q.value=state.q;await ask();}else restoreLimit();}
      if(V.data[state.card])open(state.card);return;
    }
    if(changed)await show(m,v,state.y===undefined,true,n);
    if(intent===userIntent)restorePicker();
    if(rev===queryRevision){if(q.value!==(state.q||"")){q.value=state.q||"";await ask();}else restoreLimit();}
    if(!changed&&!closing&&!state.monthJump&&!(typeof state.focus==="string"&&state.focus.startsWith("#list nav a[")))return;
    const y=state.y;if(y===undefined){if(state.monthJump)month(true);else if(changed)month();return;}
    const to=()=>{if(state.width&&state.width!==innerWidth&&typeof safeFocus(state)==="string"&&(safeFocus(state).startsWith("[data-i=")||safeFocus(state).startsWith("#list nav a["))){const el=document.querySelector(safeFocus(state)); if(el&&el.getClientRects().length){el.scrollIntoView({block:"center",behavior:"instant"});return;}}window.scrollTo({top:y,behavior:"instant"});};const restore=()=>{if(state.focus){try{const el=document.querySelector(safeFocus(state));if(el&&el.getClientRects().length)el.focus({preventScroll:true});}catch(e){}}};if(intent!==userIntent||rev!==queryRevision)return;restore();to();const active=document.activeElement;requestAnimationFrame(()=>requestAnimationFrame(()=>{if(intent===userIntent&&rev===queryRevision&&active===document.activeElement){to();restore();}}));
  });

  /* меню одно на весь сайт (../menu/) */
  const tongue = (e) => {
    const a = e.target.closest("a"); if(!a)return;
    try { localStorage.setItem("mds-lang", a.hreflang); } catch (x) { /* память закрыта */ }
    // Only another language of this same catalogue inherits its filter and year/place.
    const u=new URL(a.href,location.href);
    if(u.origin===location.origin && /^\/(?:(?:ru|hi|bn)\/)?disciples\/?$/.test(u.pathname)){
      const n=stageAt(); if(n)u.searchParams.set("step",String(n));else u.searchParams.delete("step");
      const h=location.hash; if(/^#(?:m?19\d{2}(?:-\d{2})?|undated|p-?\d+)$/.test(h))u.hash=h;
      a.href=u.href;
      if(e.button===0&&!e.metaKey&&!e.ctrlKey&&!e.shiftKey&&!e.altKey&&(!a.target||a.target==="_self")){try{const state=history.state||{},current=q.value;history.replaceState({...state,q:current,focus:state.q===current&&state.focus?state.focus:"#q",y:state.q===current&&typeof state.y==="number"?state.y:scrollY},"");sessionStorage.setItem(langMemory,JSON.stringify({to:u.pathname+u.search+u.hash,q:current,at:Date.now()}));}catch{}}
    }
  }, menu = wireMenu(body, { onLang: tongue }); wireFoot(body, { onLang: tongue });
  const spots = ["years", "words"], past = (id) => document.getElementById(id).getBoundingClientRect().top < innerHeight * .5; addEventListener("scroll", () => menu.place(spots.filter(past).length - 1), { passive: true });
})();

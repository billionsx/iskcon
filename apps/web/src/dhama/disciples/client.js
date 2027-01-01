/* Страница учеников: годы, места, поиск и карточка. Разметку списка даёт view.ts, данные приходят одним файлом. */
(() => {
  const $ = (s) => document.querySelector(s), body = document.body, list = $("#list"), q = $("#q"), hits = $("#hits"), rail = $("#rail"), who = $("#who"), stage = $("#years"), calm = matchMedia("(prefers-reduced-motion: reduce)");
  let D = null, V = null, keys = null, mode = "y", now = "1966", selected = 0, shown = 60, found = [];
  const ready = fetch(body.dataset.list).then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); }).then((d) => { D = d; V = makeView(D); return d; });
  ready.catch(() => { /* без связи остаётся первый год, он уже в странице */ });

  /* ── год или место ── */
  const mark = () => { if (mode === "p" && !rail.querySelector(`[data-p="${now}"]`)) { const b = document.createElement("button"); b.type = "button"; b.dataset.p = now; b.textContent = V.placeName(+now); rail.querySelector(".r-p").prepend(b); }
    document.querySelectorAll("[data-y], [data-p]").forEach((b) => { if (b.closest(".go-on")) return; const on = mode === "y" ? b.dataset.y === now : b.dataset.p === now; if (on) b.setAttribute("aria-current", "true"); else b.removeAttribute("aria-current"); });
    const c = rail.querySelector("[aria-current]"), box = c && c.closest("div"); if (box) box.scrollTo({ left: c.offsetLeft - (box.clientWidth - c.offsetWidth) / 2, behavior: calm.matches ? "auto" : "smooth" }); };
  const facet = (m) => { stage.dataset.mode = rail.dataset.mode = m; document.querySelectorAll("#facet input").forEach((x) => { x.checked = x.value === m; }); };
  /* History contains the selected stage, year/place, focus and scroll. */
  const focusKey = () => { const el=document.activeElement; if(!el)return ""; for(const k of ["y","p","i"])if(el.dataset[k]!==undefined)return '[data-'+k+'="'+el.dataset[k]+'"]'; if(el.name==="initiation-step")return '#step-filter input[value="'+el.value+'"]'; if(el.id)return '#'+el.id; return ""; };
  const step = (state, url) => { try { history.replaceState({ ...history.state, y: scrollY, focus: focusKey(), q: q.value }, ""); history.pushState(state, "", url); } catch(e) { /* address unavailable */ } };
  const stageAt = () => { const n=new URL(location.href).searchParams.get("step"); return ["1","2","3"].includes(n)?+n:0; };
  const urlOf = (n,m,v) => { const u=new URL(location.href); if(n)u.searchParams.set("step",String(n));else u.searchParams.delete("step"); u.hash=m==="y"?(v||"undated"):"p"+v;return u.pathname+u.search+u.hash; };
  const renderControls = () => {
    const C=V.controls(now,mode); $("#bars").innerHTML=C.bars; $("#at ul").innerHTML=C.at; rail.querySelector(".r-y").innerHTML=C.ry; rail.querySelector(".r-p").innerHTML=C.rp;
    $("#at").classList.remove("whole"); $("#all-places").hidden=V.byPlace.size<=24;
    $(".total").textContent=V.num(V.ids.length)+" "+V.many(V.ids.length)+" "+D.w[["orderAll","orderFirst","orderSecond","orderThird"][selected]];
    $("#step-exact").hidden=selected<2;
    document.querySelectorAll("#step-filter input").forEach(x=>{x.checked=+x.value===selected;});
  };
  const show = async (m,v,go,quiet,n=selected) => { await ready;
    const change=n!==selected; if(change){selected=n;V=makeView(D,n);keys=null;}
    if(m==="p"&&!V.byPlace.has(+v)||m==="y"&&!V.byYear.has(v)){m="y";v=V.DEFAULT;if(quiet)try{history.replaceState(history.state,"",urlOf(n,m,v));}catch(e){}}
    if(!quiet&&(change||m!==mode||v!==now))step({},urlOf(n,m,v));
    mode=m;now=v;if(change)renderControls();facet(m);list.innerHTML=m==="y"?V.year(v):V.place(+v);mark();
    if(change&&q.value)await ask();
    if(go){const h=(m==="y"&&v?list.querySelector('[data-year-head="'+v+'"] h2'):null)||list.querySelector("h2"); if(h){window.scrollTo({top:h.getBoundingClientRect().top+scrollY-96,behavior:"instant"});h.focus({preventScroll:true});}}
  };
  document.addEventListener("click",async e=>{const b=e.target.closest("[data-y], [data-p]");if(b){e.preventDefault();show(b.dataset.y!==undefined?"y":"p",b.dataset.y??b.dataset.p,true);return;}const n=e.target.closest("[data-i]");if(n){await ready;if(!V.ids.includes(+n.dataset.i))return;step({card:+n.dataset.i});open(+n.dataset.i);}});
  document.querySelectorAll("#facet input").forEach(x=>x.addEventListener("change",()=>{stage.dataset.mode=rail.dataset.mode=x.value;}));
  const stepFilter=$("#step-filter");
  stepFilter.addEventListener("keydown",e=>{if(e.target.matches("input")&&["ArrowLeft","ArrowRight","ArrowUp","ArrowDown"," ","Home","End"].includes(e.key))stepFilter.dataset.keyboard="true";});
  stepFilter.addEventListener("pointerdown",()=>{delete stepFilter.dataset.keyboard;});
  const revealStep = x=>{if(document.activeElement!==x)return;const label=x.closest("label"),r=label.getBoundingClientRect(),gap=parseFloat(getComputedStyle(stepFilter).getPropertyValue("--sp-2"))||0,top=(parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop)||0)+gap,bottom=innerHeight-gap;const dy=r.bottom>bottom?r.bottom-bottom:r.top<top?r.top-top:0;if(dy)window.scrollBy({top:dy,behavior:"instant"});};
  stepFilter.addEventListener("focusin",e=>{if(e.target.matches("input")&&(stepFilter.dataset.keyboard||e.target.matches(":focus-visible")))requestAnimationFrame(()=>requestAnimationFrame(()=>revealStep(e.target)));});
  stepFilter.addEventListener("focusout",()=>{requestAnimationFrame(()=>{if(!stepFilter.contains(document.activeElement))delete stepFilter.dataset.keyboard;});});
  document.querySelectorAll("#step-filter input").forEach(x=>x.addEventListener("change",async()=>{await ready;const n=+x.value;if(n===selected)return;const next=makeView(D,n);await show("y",next.DEFAULT,false,false,n);
    if(stepFilter.dataset.keyboard||x.matches(":focus-visible"))revealStep(x);
  }));
  const all=$("#all-places");if(all)all.addEventListener("click",()=>{$("#at").classList.add("whole");all.hidden=true;});

  /* ── полоска внизу: видна, пока человек идёт по списку ── */
  const seen = { list: false, bars: true }; const strip = () => rail.classList.toggle("on", seen.list && !seen.bars && !body.classList.contains("asking"));
  new IntersectionObserver((es) => { seen.list = es[es.length - 1].isIntersecting; strip(); }, { rootMargin: "-78% 0px -21% 0px" }).observe(list);
  new IntersectionObserver((es) => { seen.bars = es[es.length - 1].isIntersecting; strip(); }).observe($("#pick"));

  /* ── поиск ── */
  const prepare = () => { if (!keys) keys = D.p.map((p,i) => { const x = p[4], a=V.data[i]; return [fold(p[0]), fold([p[0], p[5], x.s3 ? x.s3[2] + " " + x.s3[3] : ""].join(" ")), a ? fold((a.at < 0 ? "" : D.at[a.at] + " " + D.at2[a.at])) + " " + a.order.slice(0,4) : ""]; }); };
  const EMPTY = new Set(["das", "dasa", "dasi", "devi", "dasidevi", "prabu", "prabhu", "mataji", "maharaj", "maharaja", "दास", "दासी", "देवी", "प्रभु", "महाराज", "দাস", "দাসী", "দেবী", "প্রভু", "মহারাজ"].map(fold));
  const find = (text) => { prepare(); let t = text.trim().split(/[\s,.]+/).map(fold).filter(Boolean); const m = t.filter((x) => !EMPTY.has(x)); if (m.length) t = m; if (!t.length) return [];
    const out = []; keys.forEach(([a, b, c], i) => { if(!V.data[i])return; let s = 0; for (const x of t) { const k = a.startsWith(x) ? 0 : (" " + b).includes(" " + x) ? 1 : b.includes(x) ? 3 : (" " + c).includes(" " + x) ? 2 : -1; if (k < 0) return; s += k; } if (a === t.join(" ")) s -= 1; out.push([s, i]); });
    return out.sort((a, b) => a[0] - b[0] || a[1] - b[1]).map((x) => x[1]); };
  const draw = () => { hits.innerHTML = `<p class="sum" role="status">${found.length ? `${D.w.found} ${V.num(found.length)}` : D.w.none}</p>${found.length ? `<ul>${found.slice(0, shown).map(V.hit).join("")}</ul>` : ""}${found.length > shown ? `<p class="go-on"><button type="button" class="pill" id="more">${D.w.more}</button></p>` : ""}`; };
  const ask = async () => { const v = q.value; await ready; if (v !== q.value) return; const on = !!v.trim(); body.classList.toggle("asking", on); hits.hidden = !on; $("#clear").hidden = !on; strip(); if (!on) { hits.innerHTML = ""; return; } shown = 60; found = find(v); draw(); };
  q.addEventListener("input", ask); $("#ask").addEventListener("submit", (e) => { e.preventDefault(); q.blur(); });
  q.addEventListener("focus", () => { if (innerWidth < 735) setTimeout(() => window.scrollTo({ top: q.getBoundingClientRect().top + scrollY - 76, behavior: calm.matches ? "auto" : "smooth" }), 60); });
  $("#clear").addEventListener("click", () => { q.value = ""; ask(); q.focus(); });
  hits.addEventListener("click", (e) => { if (e.target.id === "more") { shown += 120; draw(); } });

  /* ── карточка ── */
  let back = null; const open = async (i) => { await ready; back = document.activeElement; $("#who-in").innerHTML = V.card(i); who.showModal(); };
  const hide = () => { if (!who.open || who.classList.contains("bye")) return; if (calm.matches) { who.close(); return; } who.classList.add("bye"); setTimeout(() => { who.classList.remove("bye"); who.close(); }, 220); }, shut = () => { if (!who.open || who.classList.contains("bye")) return; if (history.state && history.state.card !== undefined) history.back(); else hide(); };
  who.addEventListener("cancel", (e) => { e.preventDefault(); shut(); }); who.addEventListener("click", (e) => { if (e.target === who || e.target.closest(".x")) shut(); }); who.addEventListener("close", () => { if (back) back.focus({ preventScroll: true }); });

  /* ── year, place and stage from address ── */
  const place=()=>{let h="";try{h=decodeURIComponent(location.hash.slice(1));}catch(e){}const m=/^m?(19\d{2})(?:-\d\d)?$/.exec(h);return m?["y",m[1]]:h==="undated"?["y",""]:/^p-?\d+$/.test(h)?["p",h.slice(1)]:["y",null];};
  const month=()=>{const h=location.hash.slice(1),e=h[0]==="m"&&document.getElementById(h);if(e)e.scrollIntoView({behavior:"instant"});};
  ready.then(async()=>{const [m,v]=place(), n=stageAt(); if(n||v!==null||m!=="y")await show(m,v??makeView(D,n).DEFAULT,true,true,n);month();if(history.state?.card!==undefined&&V.data[history.state.card])open(history.state.card);});
  addEventListener("popstate",async()=>{await ready;const state=history.state||{},[m,v0]=place(),n=stageAt(),v=v0??makeView(D,n).DEFAULT;
    if(state.card!==undefined){if(!who.open&&V.data[state.card])open(state.card);return;}
    if(who.open){hide();return;}
    if(q.value!==(state.q||"")){q.value=state.q||"";await ask();}
    if(m===mode&&v===now&&n===selected)return;
    const y=state.y;await show(m,v,y===undefined,true,n);if(y===undefined){month();return;}
    const to=()=>window.scrollTo({top:y,behavior:"instant"});const restore=()=>{if(state.focus){try{const el=document.querySelector(state.focus);if(el&&el.getClientRects().length)el.focus({preventScroll:true});}catch(e){}}};restore();to();requestAnimationFrame(()=>requestAnimationFrame(()=>{to();restore();}));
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
    }
  }, menu = wireMenu(body, { onLang: tongue }); wireFoot(body, { onLang: tongue });
  const spots = ["years", "words"], past = (id) => document.getElementById(id).getBoundingClientRect().top < innerHeight * .5; addEventListener("scroll", () => menu.place(spots.filter(past).length - 1), { passive: true });
})();

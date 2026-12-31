/* Движение и звук страницы личности. Без библиотек. На прокрутке ничего не считается: кто на экране, говорит наблюдатель. */
(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const saves = navigator.connection && navigator.connection.saveData, still = matchMedia("(prefers-reduced-motion: reduce)").matches;

  // фильм: слово на экране ставит свой кадр
  $$(".b-film").forEach((f) => {
    const shots = $$(".shot", f), io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) shots.forEach((s, i) => s.classList.toggle("on", i === +e.target.dataset.to)); }), { rootMargin: "-50% 0px -50% 0px" });
    $$(".step", f).forEach((s) => io.observe(s));
    new IntersectionObserver((es, o) => { if (es.some((e) => e.isIntersecting)) { o.disconnect(); $$("img", f).forEach((i) => { i.loading = "eager"; }); } }, { rootMargin: "150% 0px" }).observe(f);
  });

  // слова видны только в нижней половине экрана: на храм в середине картины они не заходят
  $$(".steps").forEach((f) => { f.classList.add("watched"); const io = new IntersectionObserver((es) => es.forEach((e) => e.target.closest(".step-words").classList.toggle("in", e.isIntersecting)), { rootMargin: "-50% 0px -6% 0px" }); $$(".step-words", f).forEach((s) => { const p = $("p", s); if (p) io.observe(p); }); });

  // карта: слово на экране ведёт взгляд к своему месту
  $$(".b-map").forEach((f) => { const st = $(".stage", f), io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) st.dataset.at = e.target.dataset.to; }), { rootMargin: "-50% 0px -50% 0px" }); $$(".step", f).forEach((s) => io.observe(s)); });
  // огонь горит один раз, за ним шила; нет видео или просят меньше движения: шила сразу
  $$(".b-birth").forEach((f) => { const st = $(".stage", f), v = $("video", f), lit = () => st.classList.add("lit"); if (still || saves) { lit(); return; } v.addEventListener("ended", lit); v.addEventListener("error", lit); v.addEventListener("timeupdate", () => { if (v.duration && v.currentTime > v.duration - .7) lit(); });
    new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) setTimeout(() => { if (v.paused) lit(); }, 2500); else if (e.boundingClientRect.top < 0) lit(); }), { threshold: .6 }).observe(st); });

  // съёмка идёт, пока она на экране
  const vids = $$("video[data-src]"), hush = (keep) => vids.forEach((v) => { if (v !== keep && !v.muted) { v.muted = true; label(v); } });
  const label = (v) => { const b = v.parentElement.querySelector(".hear"); if (b) { b.setAttribute("aria-pressed", String(!v.muted)); b.lastElementChild.textContent = v.muted ? document.body.dataset.sound : document.body.dataset.mute; } };
  const arm = (v) => { if (!v.src) { v.preload = "auto"; v.src = v.dataset.src; } };   // быстрая прокрутка: видео на экране раньше, чем успело получить адрес
  const near = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) arm(e.target); }), { rootMargin: "80% 0px" });
  const seen = new IntersectionObserver((es) => es.forEach((e) => { const v = e.target; if (e.isIntersecting) { if (!still && !saves && !v.ended) { arm(v); v.play().catch(() => {}); } } else { v.pause(); if (!v.muted) { v.muted = true; label(v); } } }), { threshold: .35 });
  vids.forEach((v) => { near.observe(v); seen.observe(v); });
  $$(".hear").forEach((b) => b.addEventListener("click", () => { const v = b.parentElement.querySelector("video"); v.muted = !v.muted; if (!v.muted) { hush(v); stopVoice(); v.currentTime = 0; v.play().catch(() => {}); } label(v); }));

  // подлинная запись
  let voice = null, raf = 0; const box = $(".voice"), over = box && $(".over", box), seek = box && $("input", box), now = box && $(".voice-now", box); let held = false, from = 0;
  const clock = (t) => { t = Math.floor(t); const h = Math.floor(t / 3600), m = Math.floor(t / 60) % 60, p = (x) => String(x).padStart(2, "0"); now.textContent = (h ? h + ":" + p(m) : m) + ":" + p(t % 60); };
  // длинная запись: полоса ведётся пальцем, место запоминается и до первого нажатия
  if (seek) { seek.addEventListener("input", () => { held = true; clock(+seek.value); over.style.clipPath = `inset(0 ${(100 - 100 * seek.value / seek.max).toFixed(2)}% 0 0)`; }); seek.addEventListener("change", () => { held = false; if (voice) voice.currentTime = +seek.value; else from = +seek.value; }); }
  const draw = () => { if (!voice) return; over.style.clipPath = `inset(0 ${(100 - 100 * voice.currentTime / (isFinite(voice.duration) && voice.duration || +box.dataset.seconds || 1)).toFixed(2)}% 0 0)`; if (seek && !held) { seek.value = voice.currentTime; clock(voice.currentTime); } if (!voice.paused) raf = requestAnimationFrame(draw); };
  const stopVoice = () => { if (voice && !voice.paused) voice.pause(); };
  if (box) $(".voice-play", box).addEventListener("click", () => {
    if (!voice) { voice = new Audio(box.dataset.audio); if (from) voice.addEventListener("loadedmetadata", () => { voice.currentTime = from; }, { once: true }); voice.addEventListener("play", () => { box.classList.add("playing"); cancelAnimationFrame(raf); draw(); }); voice.addEventListener("pause", () => box.classList.remove("playing")); voice.addEventListener("ended", () => { voice.currentTime = 0; over.style.clipPath = "inset(0 100% 0 0)"; }); }
    if (voice.paused) { hush(null); voice.play().catch(() => {}); } else voice.pause();
  });

  // все произведения: виды по одному, длинный список открывается кнопкой, поиск идёт по всем видам сразу
  $$(".works").forEach((box) => {
    const FEW = 8, q = $("input[type=search]", box), tabs = $$("[data-tab]", box), parts = $$(".wk-part", box), none = $(".wk-none", box); let at = parts[0] && parts[0].dataset.part; box.classList.add("live");
    const plainly = (v) => v.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
    $$(".wk-group", box).forEach((g) => { if ($$("li", g).length <= FEW + 2) return; g.dataset.few = "1"; const b = document.createElement("button"); b.type = "button"; b.className = "wk-more"; b.textContent = box.dataset.all; b.addEventListener("click", () => { delete g.dataset.few; show(); }); g.append(b); });
    const show = () => {
      const want = plainly(q.value).split(/\s+/).filter(Boolean), asked = want.length > 0; let found = 0; box.classList.toggle("asked", asked);
      parts.forEach((p) => { let any = 0; $$(".wk-group", p).forEach((g) => { let n = 0; $$("li", g).forEach((li, i) => { const ok = asked ? want.every((x) => li.dataset.q.includes(x)) : !g.dataset.few || i < FEW; li.hidden = !ok; if (ok) n++; }); g.hidden = !n; const m = $(".wk-more", g); if (m) m.hidden = asked || !g.dataset.few; any += n; }); p.hidden = asked ? !any : p.dataset.part !== at; found += any; });
      tabs.forEach((t) => t.setAttribute("aria-pressed", String(!asked && t.dataset.tab === at))); none.hidden = !asked || found > 0;
    };
    tabs.forEach((t) => t.addEventListener("click", () => { q.value = ""; at = t.dataset.tab; show(); })); q.addEventListener("input", show); show();
  });

  // тогда и сегодня: край открывается сам один раз, дальше его ведёт человек
  $$(".then-frame").forEach((f) => { const r = $("input", f); r.addEventListener("input", () => f.style.setProperty("--x", r.value + "%")); });

  // меню одно на весь сайт (../menu/). Строка страницы парит всегда; над сценой во весь экран она уходит, пока читают вниз
  let here = "", stage = false, was = scrollY, run = 0, away = false; const all = $$("main > section");
  const tongue = (e) => { const a = e.target.closest("a"); try { localStorage.setItem("mds-lang", a.hreflang); } catch (x) { /* память закрыта */ } if (here && scrollY > innerHeight / 2) a.hash = here; }, menu = wireMenu(document.body, { onLang: tongue });   // язык: та же страница и то же место
  wireFoot(document.body, { onLang: tongue });
  const marks = $$(".ln-places a").map((a) => document.getElementById(a.hash.slice(1)));
  addEventListener("scroll", () => { const y = Math.max(0, scrollY), d = y - was; was = y; run = (run > 0) === (d > 0) ? run + d : d; const want = stage && (away ? run > -14 : run > 46); if (want !== away) { away = want; menu.quiet(away); } }, { passive: true });
  const line = new IntersectionObserver((es) => es.forEach((e) => { if (!e.isIntersecting) return; here = e.target.id; stage = !!$(".stage", e.target); const i = all.indexOf(e.target); let k = -1; marks.forEach((m, j) => { if (all.indexOf(m) <= i) k = j; }); menu.place(k); }), { rootMargin: "-45% 0px -55% 0px" });
  all.forEach((s) => line.observe(s));

  // серия открывается здесь же
  const d = $("dialog:not(.jr-dialog)"); if (d && d.showModal) {
    const bye = (d) => { if (!d.open || d.classList.contains("bye")) return; if (matchMedia("(prefers-reduced-motion: reduce)").matches) { d.close(); return; } d.classList.add("bye"); setTimeout(() => { d.classList.remove("bye"); if (d.open) d.close(); }, 240); };   // окно гаснет, а не пропадает
    const v = $("video", d); const shut = () => { v.pause(); v.removeAttribute("src"); v.load(); };
    $$("a[data-film]").forEach((a) => a.addEventListener("click", (e) => { if (e.metaKey || e.ctrlKey || e.shiftKey) return; e.preventDefault(); hush(null); stopVoice(); v.src = a.dataset.film; d.showModal(); v.play().catch(() => {}); }));
    v.addEventListener("error", () => {}); $("button", d).addEventListener("click", () => bye(d)); d.addEventListener("click", (e) => { if (e.target === d) bye(d); }); d.addEventListener("cancel", (e) => { e.preventDefault(); bye(d); }); d.addEventListener("close", shut);
  }
  const s = $(".share"); if (s) s.addEventListener("click", async () => { const url = location.origin + location.pathname; try { if (navigator.share) await navigator.share({ title: document.title, url }); else { await navigator.clipboard.writeText(url); const was = s.textContent; s.textContent = s.dataset.done; setTimeout(() => { s.textContent = was; }, 1800); } } catch (e) { /* человек передумал */ } });
})();

for (const map of document.querySelectorAll(".jr-map")) {
  const sel = map.querySelector("select"), pins = [...map.querySelectorAll("[data-index]")], items = [...map.querySelectorAll(".jr-location")];
  const choose = i => {
    sel.selectedIndex = i;
    pins.forEach((p,n)=>p.classList.toggle("current", n === i));
    items.forEach((p,n)=>p.hidden = n !== i);
  };
  sel.addEventListener("change",()=>choose(sel.selectedIndex));
  map.querySelector(".jr-planet").addEventListener("click", e=>{
    const box=e.currentTarget.getBoundingClientRect();
    const distances=pins.map(p=>Math.hypot(e.clientX-box.left-box.width*parseFloat(p.style.left)/100,e.clientY-box.top-box.height*parseFloat(p.style.top)/100));
    const best=Math.min(...distances);
    if(best<=22) choose(distances.indexOf(best));
  });
}

for (const button of document.querySelectorAll(".jr-info")) {
  const panel=document.getElementById(button.getAttribute("aria-controls"));
  if(!panel) continue;
  let closing=false, token=0;
  const tween=(reverse,done)=>{
    const id=++token, reduce=matchMedia("(prefers-reduced-motion: reduce)").matches;
    const start=performance.now(), duration=reduce?10:800;
    const curve=t=>t<.5?4*t*t*t:1-4*(1-t)**3;
    const initial=Number(panel.style.getPropertyValue("--jr-phase")||0);
    function frame(now){
      if(id!==token) return;
      const t=Math.min(1,Math.max(0,(now-start)/duration)), x=reverse?initial*(1-t):t;
      panel.style.setProperty("--jr-phase",x);
      panel.style.setProperty("--jr-dim",curve(x));
      panel.style.opacity=String(curve(Math.max(0,(x-.25)/.75)));
      if(t<1) requestAnimationFrame(frame); else done();
    }
    frame(start);
  };
  const dismiss=()=>{
    if(closing || !panel.open) return;
    closing=true;
    tween(true,()=>{panel.close(); closing=false;});
  };
  button.addEventListener("click",()=>{
    if(panel.open)return;
    panel.setAttribute("tabindex","-1");
    panel.showModal();
    panel.focus({preventScroll:true});
    tween(false,()=>{});
  });
  panel.addEventListener("cancel",e=>{e.preventDefault();dismiss();});
  panel.addEventListener("submit",e=>{e.preventDefault();dismiss();});
  panel.addEventListener("close",()=>button.focus({preventScroll:true}));
  panel.addEventListener("click",e=>{
    const r=panel.getBoundingClientRect();
    if(e.target===panel && (e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)) dismiss();
  });
}

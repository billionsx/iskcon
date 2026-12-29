/* Поведение меню Махабхава Дхамы. Разметку даёт menu.ts, вид — menu.css. Один файл на презентацию и на страницы личностей: без библиотек. */
function wireMenu(root, hooks) {
  const h = hooks || {}, scroller = h.scroller || null, off = [], $ = (s, r) => (r || root).querySelector(s), $$ = (s, r) => [...(r || root).querySelectorAll(s)];
  const on = (el, ev, f, o) => { el.addEventListener(ev, f, o); off.push(() => el.removeEventListener(ev, f, o)); };
  const gn = $(".gn"), list = $(".gn-list"), sheet = $(".gn-sheet"), burger = $(".gn-burger"), items = $$(".gn-item"), ln = $(".ln"), card = $(".ln-card"), strip = $(".ln-strip"), opener = $(".ln-open");
  const wide = matchMedia("(min-width: 834px)"), box = scroller || document.documentElement, topOf = () => (scroller ? scroller.scrollTop : window.scrollY);
  let held = null; const hold = (on1) => { if (on1 && held === null) { held = box.style.overflowY; box.style.overflowY = "hidden"; } else if (!on1 && held !== null) { box.style.overflowY = held; held = null; } };
  const see = (x) => x.offsetParent !== null || getComputedStyle(x).position === "fixed";
  const ring = (e, el) => { const all = $$("a, button", el).filter((x) => see(x) && getComputedStyle(x).visibility === "visible"); if (!all.length) return; const a = document.activeElement, z = all[all.length - 1]; if (e.shiftKey && (a === all[0] || !el.contains(a))) { e.preventDefault(); z.focus(); } else if (!e.shiftKey && (a === z || !el.contains(a))) { e.preventDefault(); all[0].focus(); } };

  /* ── верхняя строка ── */
  let cur = -1, late = 0, full = false; const pace = (px) => gn.style.setProperty("--rate", `${Math.round(px / 2)}ms`);   // у Apple лист высотой 552 раскрывается за 276 мс, весь экран iPhone — за 422
  const panel = (k, by) => {   // лист под пунктом на Маке; лист части на iPhone и iPad
    clearTimeout(late); if (k === cur) return; const first = cur < 0; items.forEach((x, j) => { x.classList.toggle("on", j === k); $(".gn-more", x).setAttribute("aria-expanded", String(j === k)); });
    gn.toggleAttribute("data-swap", !first && k >= 0); gn.classList.toggle("was", k < 0 && full); cur = k; gn.classList.toggle("sub", !wide.matches && k >= 0);
    if (wide.matches) { gn.classList.toggle("open", k >= 0); const tall = k >= 0 ? $(".gn-panel", items[k]).offsetHeight : 0; if (tall) pace(tall + 44); sheet.style.height = tall ? `${tall}px` : ""; } else if (k >= 0) { $(".gn-panel", items[k]).scrollTop = 0; if (by === "key") $(".gn-back").focus(); }
  };
  const whole = (on1, focus) => { if (on1) pace(innerHeight); full = on1; gn.classList.remove("was"); gn.classList.toggle("open", on1); gn.classList.toggle("full", on1); burger.setAttribute("aria-expanded", String(on1)); burger.setAttribute("aria-label", burger.dataset[on1 ? "close" : "open"]); if (!on1) panel(-1); hold(on1); if (on1) list.scrollTop = 0; if (focus) burger.focus(); };
  const shut = (focus) => { if (full) whole(false, focus); else if (cur >= 0) { const b = $(".gn-more", items[cur]); panel(-1); if (focus) b.focus(); } };
  on(burger, "click", () => whole(!full));
  on($(".gn-back"), "click", () => { const k = cur; panel(-1); if (k >= 0) $(".gn-top", items[k]).focus({ preventScroll: true }); });
  if ($(".gn-exit")) on($(".gn-exit"), "click", () => h.onBack && h.onBack());
  items.forEach((x, k) => {
    const link = $(".gn-top", x); let touch = false;
    on(link, "pointerdown", (e) => { touch = e.pointerType !== "mouse"; });
    on(x, "pointerenter", (e) => { if (e.pointerType !== "mouse" || !wide.matches || cur === k) return; clearTimeout(late); if (e.target.closest && $(".gn-panel", x).contains(e.target)) return; late = setTimeout(() => panel(k), cur < 0 ? 110 : 60); });
    on(link, "click", (e) => { if (e.metaKey || e.ctrlKey || e.shiftKey) return; if (!wide.matches) { e.preventDefault(); e.stopPropagation(); panel(k, e.detail === 0 ? "key" : ""); } else if (touch && cur !== k) { e.preventDefault(); e.stopPropagation(); panel(k); } });
    on($(".gn-more", x), "click", () => panel(cur === k ? -1 : k));
  });
  on(gn, "pointerleave", (e) => { if (e.pointerType === "mouse" && wide.matches) { clearTimeout(late); late = setTimeout(() => panel(-1), 90); } });
  on(gn, "pointerover", (e) => { if (e.pointerType === "mouse" && wide.matches && e.target.closest(".gn-panel, .gn-sheet")) clearTimeout(late); });
  on(gn, "focusout", (e) => { if (wide.matches && cur >= 0 && e.relatedTarget && !items[cur].contains(e.relatedTarget)) panel(-1); });
    /* лист, открытый клавишей, не закрывается от мыши, которая просто лежит над страницей: сравнивается место указателя */
  let spot = ""; const seat = (e) => `${e.clientX} ${e.clientY}`;
  on($(".gn-veil"), "pointermove", (e) => { if (e.pointerType === "mouse" && spot && seat(e) !== spot) panel(-1); }); on(document, "pointermove", (e) => { spot = seat(e); }, { passive: true }); on($(".gn-veil"), "click", () => shut());
  const flip = () => { whole(false); card && spread(false); }; wide.addEventListener("change", flip); off.push(() => wide.removeEventListener("change", flip));

  /* ── строка страницы ── */
  let big = false, shown = false, quiet = false;
  const set = () => { const can = big || (shown && !quiet); ln.classList.toggle("on", can); ln.inert = !can; };
  const spread = (on1, focus) => { if (on1 === big) return; big = on1; ln.classList.toggle("open", on1); card.inert = !on1; strip.inert = on1; opener.setAttribute("aria-expanded", String(on1)); hold(on1);
    if (on1) { $(".ln-in").scrollTop = 0; $(".ln-close").focus({ preventScroll: true }); } else if (focus) opener.focus({ preventScroll: true }); set(); };
  on(opener, "click", () => spread(true)); on($(".ln-close"), "click", () => spread(false, true)); on($(".ln-veil"), "click", () => spread(false));
  /* над светлым разделом строка светлеет, над тёмным темнеет: раздел под ней находит наблюдатель пересечений */
  const under = new Set(), light = new IntersectionObserver((es) => { es.forEach((e) => { if (e.isIntersecting) under.add(e.target); else under.delete(e.target); }); ln.classList.toggle("lit", under.size > 0); }, { root: scroller, rootMargin: "-4% 0px -95% 0px" });
  const seen = new WeakSet(), scan = () => (scroller || document).querySelectorAll("[data-light]").forEach((x) => { if (!seen.has(x)) { seen.add(x); light.observe(x); } }); scan();
  const fresh = new MutationObserver(scan); fresh.observe(scroller || document.body, { childList: true, subtree: true }); off.push(() => { light.disconnect(); fresh.disconnect(); });
  const roll = () => { const y = topOf(), want = y > innerHeight * .5; if (y > 60 && cur >= 0 && !full) panel(-1); if (want !== shown) { shown = want; set(); } };
  on(scroller || window, "scroll", roll, { passive: true }); roll();

  /* ── общее: ссылки и клавиатура ── */
  on(root, "click", (e) => {
    const x = e.target.closest("a"); if (!x || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button) return;
    if (x.matches(".gn-lang")) { if (h.onLang && h.onLang(e)) { e.preventDefault(); whole(false); } return; }
    if (x.hasAttribute("data-top")) { e.preventDefault(); if (h.onTop) h.onTop(); else window.scrollTo(0, 0); return; }
    const inside = x.dataset.to !== undefined, near = !inside && x.getAttribute("href").startsWith("#"); if (!inside && !near) return;
    if (inside && h.onGo && h.onGo(x.dataset.to, x.dataset.hash)) { e.preventDefault(); shut(); spread(false); } else if (near) { shut(); spread(false); }
  });
  on(document, "keydown", (e) => { if (e.key === "Escape") { if (big) { e.preventDefault(); spread(false, true); } else if (cur >= 0 || full) { e.preventDefault(); if (full && cur >= 0) { const k = cur; panel(-1); $(".gn-top", items[k]).focus(); } else shut(true); } } else if (e.key === "Tab") { if (big) ring(e, card); else if (full) ring(e, gn); } });
  return {
    place(k) { $$(".ln-places a").forEach((x, j) => { if (j === k) x.setAttribute("aria-current", "true"); else x.removeAttribute("aria-current"); }); },
    quiet(on1) { if (quiet !== on1) { quiet = on1; set(); } },
    close() { shut(); spread(false); },
    stop() { clearTimeout(late); hold(false); off.forEach((f) => f()); },
  };
}

/** Подвал и переход к следующей странице: раздел раскрывается на месте (до 833 точек), ссылка внутри презентации открывается без перезагрузки. */
function wireFoot(root, hooks) {
  const h = hooks || {}, click = (e) => {
    const b = e.target.closest(".gf h3 button"); if (b) { const s = b.closest("section"), open = s.classList.toggle("on"); b.setAttribute("aria-expanded", String(open)); return; }
    const x = e.target.closest(".gf a, .nx a"); if (!x || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button) return;
    if (x.matches(".gf-tongue")) { if (h.onLang && h.onLang(e)) e.preventDefault(); } else if (x.dataset.to !== undefined && h.onGo && h.onGo(x.dataset.to, x.dataset.hash)) e.preventDefault();
  };
  /* «Дальше» проявляется, когда до него дошли, строка за строкой, как у Apple */
  const nx = root.querySelector(".nx"), seen = nx && nx.getBoundingClientRect().top > innerHeight ? new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { nx.classList.remove("wait"); seen.disconnect(); } }, { rootMargin: "0px 0px -12% 0px" }) : null; if (seen) { nx.classList.add("wait"); seen.observe(nx); }
  /* тема: выбор живёт в этом браузере, «Авто» идёт за устройством и меняется вместе с ним */
  const KEY = "ol-theme", dark = matchMedia("(prefers-color-scheme: dark)"), kept = () => { try { const v = localStorage.getItem(KEY); return v === "light" || v === "dark" ? v : "auto"; } catch { return "auto"; } };
  const paint = (want) => { const t = want === "auto" ? (dark.matches ? "dark" : "light") : want, meta = document.querySelector('meta[name="theme-color"]'); document.documentElement.dataset.theme = t; if (meta) meta.content = t === "dark" ? "#000000" : "#ffffff"; root.querySelectorAll(".gf-theme input").forEach((x) => { x.checked = x.value === want; }); };
  const pick = (e) => { if (!e.target.matches(".gf-theme input")) return; const v = e.target.value; try { if (v === "auto") localStorage.removeItem(KEY); else localStorage.setItem(KEY, v); } catch { /* выбор живёт до перезагрузки */ } paint(v); }, turn = () => { if (kept() === "auto") paint("auto"); };
  paint(kept()); root.addEventListener("change", pick); dark.addEventListener("change", turn);
  root.addEventListener("click", click); return () => { if (seen) { seen.disconnect(); nx.classList.remove("wait"); } root.removeEventListener("click", click); root.removeEventListener("change", pick); dark.removeEventListener("change", turn); };
}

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
  const d = $("dialog"); if (d && d.showModal) {
    const v = $("video", d); const shut = () => { v.pause(); v.removeAttribute("src"); v.load(); };
    $$("a[data-film]").forEach((a) => a.addEventListener("click", (e) => { if (e.metaKey || e.ctrlKey || e.shiftKey) return; e.preventDefault(); hush(null); stopVoice(); v.src = a.dataset.film; d.showModal(); v.play().catch(() => {}); }));
    v.addEventListener("error", () => {}); $("button", d).addEventListener("click", () => d.close()); d.addEventListener("click", (e) => { if (e.target === d) d.close(); }); d.addEventListener("close", shut);
  }
  const s = $(".share"); if (s) s.addEventListener("click", async () => { const url = location.origin + location.pathname; try { if (navigator.share) await navigator.share({ title: document.title, url }); else { await navigator.clipboard.writeText(url); const was = s.textContent; s.textContent = s.dataset.done; setTimeout(() => { s.textContent = was; }, 1800); } } catch (e) { /* человек передумал */ } });
})();

/* Живая вода сцены потопа. Картины те же, что стоят в разметке; карта высот говорит, что над водой и что под ней:
   Ганга поднимается вслед за прокруткой, заходит на берег, а не проступает поверх кадра. Рябь считается в координатах земли, поэтому вдали мельче.
   Нет WebGL, просят меньше движения или бережётся трафик: остаются сами картины, они сменяются мягко. */
(() => {
  const f = document.querySelector(".b-film[data-water]"); if (!f) return;
  const net = navigator.connection; if (matchMedia("(prefers-reduced-motion: reduce)").matches || (net && net.saveData)) return;
  const stage = f.querySelector(".stage"), imgs = [...f.querySelectorAll(".shot img")], steps = [...f.querySelectorAll(".step")], cams = JSON.parse(f.dataset.water);
  const VS = "attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}";
  const FS = `precision highp float;uniform sampler2D A,B,C,M;uniform vec2 res,org,size;uniform vec3 loc,fw,rt,up;uniform vec2 fo;uniform float t,s;
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n(vec2 p){vec2 i=floor(p),q=fract(p);q=q*q*(3.-2.*q);return mix(mix(h(i),h(i+vec2(1,0)),q.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),q.x),q.y);}
mat2 r2=mat2(.8,.6,-.6,.8);
float w(vec2 p,float k){float a=n(p*5.+vec2(-.30,.18)*t)*.60;p=r2*p;a+=n(p*vec2(13.,9.)+vec2(.42,-.36)*t)*.26*k;p=r2*p;return a+n(p*vec2(27.,19.)+vec2(-.7,.6)*t)*.12*k*k;}
void main(){vec2 px=vec2(gl_FragCoord.x,res.y-gl_FragCoord.y),u=(px-org)/size;vec3 m=texture2D(M,u).rgb;
float up1=clamp(s,0.,1.),dn=clamp(s-1.,0.,1.),L=.567*(s<1.?up1:1.-dn);
vec3 d=fw+rt*(u.x-.5)*fo.x+up*(.5-u.y)*fo.y;float k=(L*.30-loc.z)/min(d.z,-.02);vec2 g=(loc+d*k).xy;float far=length(d)*k;
float hh=s<1.?m.r:m.g,wet=s<1.?max(1.-smoothstep(.0,.05,hh),step(.001,L)*(1.-smoothstep(L-.035,L,hh))):max(m.b*step(dn,.001),max(1.-smoothstep(0.,.05,hh),step(.001,L)*(1.-smoothstep(L-.035,L,hh))));
float calm=smoothstep(13.,5.,far),e=.02;float a0=w(g,calm),ax=w(g+vec2(e,0.),calm)-a0,ay=w(g+vec2(0.,e),calm)-a0;vec2 gr=vec2(ax,ay)/e;
vec2 off=gr*wet*(.0008+.0016*calm)*vec2(.5,1.);vec2 q=u+off;vec3 mq=texture2D(M,q).rgb;float hq=s<1.?mq.r:mq.g;float ok=1.-smoothstep(L+.02,L+.08,hq);q=mix(u,q,ok);
vec3 a=texture2D(A,q).rgb,b=texture2D(B,q).rgb,c=texture2D(C,q).rgb;
float drown=step(.045,m.r)*(1.-smoothstep(.567*up1-.03,.567*up1+.004,m.r)),bare=step(.045,m.g)*(1.-smoothstep(L-.03,L+.004,m.g));
vec3 o=s<1.?mix(a,b,max(smoothstep(0.,1.,up1),drown)):mix(b,c,smoothstep(.3,.95,dn)*(1.-bare*(1.-dn)));
float sl=dot(gr,normalize(vec2(.96,.20)));o*=1.+wet*clamp(sl*(.012+.030*calm),-.10,.16);
float edge=(s<1.?up1*(1.-up1):dn*(1.-dn))*4.*smoothstep(.045,.0,abs(hh-L))*step(.045,hh);o+=edge*vec3(.055,.047,.04);
gl_FragColor=vec4(o,1.);}`;
  let gl, cv, U = {}, on = false, raf = 0, s = 0, last = 0, t = 0, box = null, tops = [];
  const wide = () => !matchMedia("(max-aspect-ratio: 4/5)").matches;
  const load = (src) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
  const place = () => { // где лежит картина: то же, что object-fit: cover у самого снимка
    const r = stage.getBoundingClientRect(), i = imgs[0].getBoundingClientRect(), nw = imgs[0].naturalWidth || 16, nh = imgs[0].naturalHeight || 10, k = Math.max(i.width / nw, i.height / nh), d = Math.min(devicePixelRatio || 1, 1.5, 2048 / Math.max(r.width, r.height));
    cv.width = Math.round(r.width * d); cv.height = Math.round(r.height * d); box = [(i.left - r.left + (i.width - nw * k) / 2) * d, (i.top - r.top + (i.height - nh * k) / 2) * d, nw * k * d, nh * k * d];
    const y = f.getBoundingClientRect().top + scrollY; tops = steps.map((e) => y + e.offsetTop + e.offsetHeight); gl.viewport(0, 0, cv.width, cv.height);
  };
  const want = () => { // между двумя словами картина переходит из своего состояния в следующее
    const y = scrollY + innerHeight; let v = +steps[0].dataset.level; for (let i = 1; i < steps.length; i++) { const a = tops[i - 1], b = tops[i] - innerHeight * .35, k = Math.min(1, Math.max(0, (y - a) / (b - a))); v += (+steps[i].dataset.level - +steps[i - 1].dataset.level) * k; } return v; };
  const draw = (now) => { raf = 0; if (!on) return; const dt = Math.min(.05, (now - last) / 1000 || .016); last = now; t += dt; s += (want() - s) * (1 - Math.exp(-dt * 7));
    gl.uniform2f(U.res, cv.width, cv.height); gl.uniform2f(U.org, box[0], box[1]); gl.uniform2f(U.size, box[2], box[3]); gl.uniform1f(U.t, t); gl.uniform1f(U.s, Math.min(1.9999, Math.max(0, s))); gl.drawArrays(gl.TRIANGLES, 0, 3); raf = requestAnimationFrame(draw); };
  const begin = async () => {
    const key = wide() ? "wide" : "tall", c = cams[key]; let ps;
    try { ps = await Promise.all([...imgs.map((i) => load(i.currentSrc || i.src)), load(c.map)]); } catch (e) { return; }
    if (!cv) { cv = document.createElement("canvas"); cv.className = "water"; cv.setAttribute("aria-hidden", "true"); gl = cv.getContext("webgl", { alpha: false, antialias: false, powerPreference: "high-performance" }); if (!gl) return;
      const pr = gl.createProgram(); for (const [k, x] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]]) { const o = gl.createShader(k); gl.shaderSource(o, x); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) { console.warn(gl.getShaderInfoLog(o)); return; } gl.attachShader(pr, o); }
      gl.linkProgram(pr); if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return; gl.useProgram(pr); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); const l = gl.getAttribLocation(pr, "a"); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 2, gl.FLOAT, false, 0, 0);
      for (const k of ["A", "B", "C", "M", "res", "org", "size", "loc", "fw", "rt", "up", "fo", "t", "s"]) U[k] = gl.getUniformLocation(pr, k); cv.addEventListener("webglcontextlost", (e) => { e.preventDefault(); on = false; cv.remove(); }); }
    ps.forEach((i, k) => { gl.activeTexture(gl.TEXTURE0 + k); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, i); for (const [p, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, p, v); gl.uniform1i(U["ABCM"[k]], k); });
    gl.uniform3f(U.loc, ...c.loc); gl.uniform3f(U.fw, ...c.fw); gl.uniform3f(U.rt, ...c.rt); gl.uniform3f(U.up, ...c.up); gl.uniform2f(U.fo, ...c.fo);
    place(); s = want(); stage.append(cv); f.dataset.key = key; new IntersectionObserver((es) => { on = es[es.length - 1].isIntersecting; if (on && !raf) { last = performance.now(); raf = requestAnimationFrame(draw); } }).observe(stage); requestAnimationFrame(() => cv.classList.add("on"));
    let w = innerWidth; addEventListener("resize", () => { if (innerWidth === w && !matchMedia("(hover: hover)").matches) return; w = innerWidth; if ((wide() ? "wide" : "tall") !== f.dataset.key) { on = false; cv.remove(); return; } place(); });
    new ResizeObserver(() => place()).observe(document.body);
  };
  const io = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { io.disconnect(); Promise.all(imgs.map((i) => { i.loading = "eager"; return i.decode().catch(() => 0); })).then(begin); } }, { rootMargin: "120% 0px" }); io.observe(f);
})();

/* Поведение меню Махабхава Дхамы. Разметку даёт menu.ts, вид — menu.css. Один файл на презентацию и на страницы личностей: без библиотек. */
export function wireMenu(root, hooks) {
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
    clearTimeout(late); if (k === cur) return; const first = cur < 0; items.forEach((x, j) => { x.classList.toggle("on", j === k); $(".gn-more", x).setAttribute("aria-expanded", String(j === k)); $(".gn-top", x).setAttribute("aria-expanded", String(j === k)); $(".gn-panel", x).inert = j !== k; });
    gn.toggleAttribute("data-swap", !first && k >= 0); gn.classList.toggle("was", k < 0 && full); cur = k; gn.classList.toggle("sub", !wide.matches && k >= 0);
    if (wide.matches) { gn.classList.toggle("open", k >= 0); const tall = k >= 0 ? $(".gn-panel", items[k]).offsetHeight : 0; if (tall) pace(tall + 44); sheet.style.height = tall ? `${tall}px` : ""; } else if (k >= 0) { $(".gn-panel", items[k]).scrollTop = 0; if (by === "key") $(".gn-back").focus(); }
  };
  const whole = (on1, focus) => { if (on1) pace(innerHeight); full = on1; gn.classList.remove("was"); gn.classList.toggle("open", on1); gn.classList.toggle("full", on1); burger.setAttribute("aria-expanded", String(on1)); burger.setAttribute("aria-label", burger.dataset[on1 ? "close" : "open"]); if (!on1) { panel(-1); direct = false; } hold(on1); if (on1) list.scrollTop = 0; if (focus) burger.focus(); };
  const shut = (focus) => { if (full) whole(false, focus); else if (cur >= 0) { const b = $(".gn-top", items[cur]); panel(-1); if (focus) b.focus(); } };
  on(burger, "click", () => { whole(!full); if (full) $(".gn-top", items[0])?.focus({ preventScroll: true }); });
  /* знак языка в строке на iPhone и iPad: сразу лист языков на весь экран, шаг назад закрывает его */
  const world = $(".gn-lang"), last = items.length - 1; let direct = false; if (world) on(world, "click", () => { if (wide.matches) return; whole(true); panel(last, "key"); direct = true; });
  on($(".gn-back"), "click", () => { const k = cur; if (direct) { direct = false; whole(false); world.focus({ preventScroll: true }); return; } panel(-1); if (k >= 0) $(".gn-top", items[k]).focus({ preventScroll: true }); });
  if ($(".gn-exit")) on($(".gn-exit"), "click", () => h.onBack && h.onBack());
  items.forEach((x, k) => {
    const link = $(".gn-top", x); let touch = false;
    on(link, "pointerdown", (e) => { touch = e.pointerType !== "mouse"; });
    on(x, "pointerenter", (e) => { if (e.pointerType !== "mouse" || !wide.matches || cur === k) return; clearTimeout(late); if (e.target.closest && $(".gn-panel", x).contains(e.target)) return; late = setTimeout(() => panel(k), cur < 0 ? 110 : 60); });
    on(link, "click", (e) => { if (e.metaKey || e.ctrlKey || e.shiftKey) return; if (link.tagName === "BUTTON" && wide.matches) { clearTimeout(late); if (e.detail === 0 || touch) panel(cur === k ? -1 : k, "key"); else panel(k); } else if (!wide.matches) { e.preventDefault(); e.stopPropagation(); panel(k, e.detail === 0 ? "key" : ""); } else if (touch && cur !== k) { e.preventDefault(); e.stopPropagation(); panel(k); } });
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
    if (x.matches(".gn-tongue")) { if (x.hasAttribute("aria-current")) { e.preventDefault(); shut(); } else if (h.onLang && h.onLang(e, x.hreflang)) { e.preventDefault(); shut(); } return; }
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
export function wireFoot(root, hooks) {
  const h = hooks || {}, click = (e) => {
    const b = e.target.closest(".gf h3 button"); if (b) { const s = b.closest("section"), open = s.classList.toggle("on"); b.setAttribute("aria-expanded", String(open)); return; }
    const x = e.target.closest(".gf a, .nx a"); if (!x || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button) return;
    if (x.matches(".gf-tongue")) { if (h.onLang && h.onLang(e, x.hreflang)) e.preventDefault(); } else if (x.dataset.to !== undefined && h.onGo && h.onGo(x.dataset.to, x.dataset.hash)) e.preventDefault();
  };
  /* «Дальше» проявляется, когда до него дошли, строка за строкой, как у Apple */
  const nx = root.querySelector(".nx"), seen = nx && nx.getBoundingClientRect().top > innerHeight ? new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { nx.classList.remove("wait"); seen.disconnect(); } }, { rootMargin: "0px 0px -12% 0px" }) : null; if (seen) { nx.classList.add("wait"); seen.observe(nx); }
  // Заголовок и ссылки подвала меняют вид на границе iPad/desktop; удерживаем только живую цель клавиатуры.
  const wide = matchMedia("(min-width: 834px)"), section = (a) => a?.closest?.(".gf-map section"), shown = (a) => a?.isConnected && a.getClientRects().length && getComputedStyle(a).visibility === "visible";
  let desktop = wide.matches, last = section(document.activeElement) && root.contains(document.activeElement) ? document.activeElement : null;
  const remember = (e) => { last = section(e.target) && root.contains(e.target) ? e.target : null; };
  const leave = (e) => { if (e.target === last && !e.relatedTarget && wide.matches === desktop && shown(last)) last = null; };
  const outside = (e) => { if (!section(e.target) || !root.contains(e.target)) last = null; };
  const flip = () => {
    desktop = wide.matches; const a = document.activeElement, s = section(last);
    if (!s || !last?.isConnected || !root.contains(last) || !document.hasFocus() || (a !== last && (a !== document.body && a !== document.documentElement || shown(last)))) return;
    const b = s.querySelector("h3 button"), target = desktop && last === b ? s.querySelector("ul a") : last;
    if (!desktop && target !== b && b && !s.classList.contains("on")) { s.classList.add("on"); b.setAttribute("aria-expanded", "true"); }
    if (!shown(target)) return; target.focus({ preventScroll: true }); if (document.activeElement !== target) return;
    const r = target.getBoundingClientRect(), hit = document.elementFromPoint((r.left + r.right) / 2, (r.top + r.bottom) / 2);
    if (r.top < 0 || r.bottom > innerHeight || r.left < 0 || r.right > innerWidth || !target.contains(hit)) target.scrollIntoView({ block: "center", inline: "nearest", behavior: "instant" });
  };
  document.addEventListener("focusin", remember); document.addEventListener("focusout", leave); document.addEventListener("pointerdown", outside, true); wide.addEventListener("change", flip);
  root.addEventListener("click", click); return () => { if (seen) { seen.disconnect(); nx.classList.remove("wait"); } root.removeEventListener("click", click); document.removeEventListener("focusin", remember); document.removeEventListener("focusout", leave); document.removeEventListener("pointerdown", outside, true); wide.removeEventListener("change", flip); };
}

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
  let voice = null, raf = 0; const box = $(".voice"), over = box && $(".over", box);
  const draw = () => { if (!voice) return; over.style.clipPath = `inset(0 ${(100 - 100 * voice.currentTime / (isFinite(voice.duration) && voice.duration || +box.dataset.seconds || 1)).toFixed(2)}% 0 0)`; if (!voice.paused) raf = requestAnimationFrame(draw); };
  const stopVoice = () => { if (voice && !voice.paused) voice.pause(); };
  if (box) $(".voice-play", box).addEventListener("click", () => {
    if (!voice) { voice = new Audio(box.dataset.audio); voice.addEventListener("play", () => { box.classList.add("playing"); cancelAnimationFrame(raf); draw(); }); voice.addEventListener("pause", () => box.classList.remove("playing")); voice.addEventListener("ended", () => { voice.currentTime = 0; over.style.clipPath = "inset(0 100% 0 0)"; }); }
    if (voice.paused) { hush(null); voice.play().catch(() => {}); } else voice.pause();
  });

  // тогда и сегодня: край открывается сам один раз, дальше его ведёт человек
  $$(".then-frame").forEach((f) => { const r = $("input", f); r.addEventListener("input", () => f.style.setProperty("--x", r.value + "%")); });

  // шапка: как на главной. Вниз прячется, вверх возвращается; на телефоне в ней имя главы
  const nav = $(".nav"), now = $(".nav-now span"), marks = $$(".menu a").map((a) => document.getElementById(a.hash.slice(1))), togs = $$(".nav-now, .burger");
  const open = (on) => { nav.classList.toggle("open", on); togs.forEach((b) => b.setAttribute("aria-expanded", String(on))); document.documentElement.style.overflow = on ? "hidden" : ""; };
  togs.forEach((b) => b.addEventListener("click", () => open(!nav.classList.contains("open"))));
  $$(".menu a").forEach((a) => a.addEventListener("click", () => open(false)));
  document.addEventListener("click", (e) => { if (nav.classList.contains("open") && !nav.contains(e.target)) open(false); });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") open(false); });
  matchMedia("(min-width: 1069px)").addEventListener("change", () => open(false));
  let was = scrollY, run = 0, away = false;
  const roll = () => { const y = Math.max(0, scrollY), d = y - was; was = y; run = (run > 0) === (d > 0) ? run + d : d; nav.toggleAttribute("data-lit", y > 24); const want = y > innerHeight * .9 && (away ? run > -14 : run > 46); if (want !== away) { away = want; nav.toggleAttribute("data-away", away); } };
  addEventListener("scroll", roll, { passive: true }); roll();
  let here = ""; const all = $$("main > section");
  const line = new IntersectionObserver((es) => es.forEach((e) => { if (!e.isIntersecting) return; here = e.target.id; const i = all.indexOf(e.target); let k = -1; marks.forEach((m, j) => { if (all.indexOf(m) <= i) k = j; });
    $$(".parts a, .menu a").forEach((a) => { if (k >= 0 && a.hash === "#" + marks[k].id) a.setAttribute("aria-current", "true"); else a.removeAttribute("aria-current"); }); now.textContent = k >= 0 ? $$(".menu a")[k].textContent : now.dataset.name; }), { rootMargin: "-45% 0px -55% 0px" });
  all.forEach((s) => line.observe(s));

  // язык: та же страница и то же место
  $$("a.lang").forEach((a) => a.addEventListener("click", () => { try { localStorage.setItem("mds-lang", a.hreflang); } catch (e) { /* память закрыта */ } if (here && scrollY > innerHeight / 2) a.hash = here; }));

  // серия открывается здесь же
  const d = $("dialog"); if (d && d.showModal) {
    const v = $("video", d); const shut = () => { v.pause(); v.removeAttribute("src"); v.load(); };
    $$("a[data-film]").forEach((a) => a.addEventListener("click", (e) => { if (e.metaKey || e.ctrlKey || e.shiftKey) return; e.preventDefault(); hush(null); stopVoice(); v.src = a.dataset.film; d.showModal(); v.play().catch(() => {}); }));
    v.addEventListener("error", () => {}); $("button", d).addEventListener("click", () => d.close()); d.addEventListener("click", (e) => { if (e.target === d) d.close(); }); d.addEventListener("close", shut);
  }
  const s = $(".share"); if (s) s.addEventListener("click", async () => { const url = location.origin + location.pathname; try { if (navigator.share) await navigator.share({ title: document.title, url }); else { await navigator.clipboard.writeText(url); const was = s.textContent; s.textContent = s.dataset.done; setTimeout(() => { s.textContent = was; }, 1800); } } catch (e) { /* человек передумал */ } });
})();

/* Лендинг личности: лента глав показывает, где читатель; ряды под пальцем знают свою карточку; «Главное» листается само, пока его видно. */
(() => {
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  /* ряд и его точки */
  document.querySelectorAll(".pl-row").forEach((row) => {
    const dots = row.nextElementSibling && row.nextElementSibling.classList.contains("pl-dots") ? row.nextElementSibling : null; if (!dots) return;
    const items = [...row.querySelectorAll(":scope > ol > li")], btns = [...dots.querySelectorAll("li button")], play = dots.querySelector(".pl-play");
    let at = 0, seen = false, held = calm, timer = 0;
    const left = (i) => items[i].offsetLeft - items[0].offsetLeft;
    const mark = () => { const x = row.scrollLeft; let best = 0; items.forEach((_, i) => { if (Math.abs(left(i) - x) < Math.abs(left(best) - x)) best = i; }); if (x > row.scrollWidth - row.clientWidth - 8) best = Math.max(best, items.length - 1); if (best !== at) { at = best; btns.forEach((b, i) => (i === at ? b.setAttribute("aria-current", "true") : b.removeAttribute("aria-current"))); } };
    const go = (i) => row.scrollTo({ left: left(i), behavior: calm ? "auto" : "smooth" });
    btns.forEach((b, i) => b.addEventListener("click", () => { hold(); go(i); }));
    row.addEventListener("scroll", mark, { passive: true });
    if (!play || !row.classList.contains("pl-auto")) return;
    const show = () => { play.classList.toggle("paused", held); play.setAttribute("aria-label", held ? play.dataset.play : play.dataset.pause); };
    const tick = () => { clearInterval(timer); if (!held && seen) timer = setInterval(() => go((at + 1) % items.length), 4500); };
    function hold() { held = true; show(); tick(); }
    play.addEventListener("click", () => { held = !held; show(); tick(); });
    ["pointerdown", "wheel", "keydown"].forEach((e) => row.addEventListener(e, hold, { passive: true }));
    new IntersectionObserver((es) => { seen = es[0].isIntersecting; tick(); }, { threshold: .6 }).observe(row);
    show();
  });
  /* рассмотреть вблизи: на iPhone часть выбирает ряд карточек, на iPad и MacBook капсула */
  document.querySelectorAll(".pl-look").forEach((box) => {
    const row = box.querySelector(".pl-look-row"), items = [...row.querySelectorAll("li")], shots = [...box.querySelectorAll(".pl-look-shot")], phone = matchMedia("(max-width: 734px)"); let at = "-";
    const show = (id) => { if (id === at) return; at = id; box.dataset.at = id; shots.forEach((x) => x.classList.toggle("on", (x.dataset.part || "") === id)); items.forEach((x) => { const on = x.dataset.part === id; x.classList.toggle("on", on); x.querySelector("button").setAttribute("aria-expanded", on || phone.matches); }); };
    const near = () => { const w = items[1] ? items[1].offsetLeft - items[0].offsetLeft : 1; show(items[Math.max(0, Math.min(items.length - 1, Math.round(row.scrollLeft / w)))].dataset.part); };
    items.forEach((x) => x.querySelector("button").addEventListener("click", () => { if (!phone.matches) show(at === x.dataset.part ? "" : x.dataset.part); }));
    row.addEventListener("scroll", () => { if (phone.matches) near(); }, { passive: true });
    show(""); new IntersectionObserver((es, o) => { if (es[0].isIntersecting && phone.matches) { o.disconnect(); setTimeout(near, 900); } }, { threshold: .7 }).observe(row);
    phone.addEventListener("change", () => { at = "-"; if (phone.matches) near(); else show(""); });
  });
  /* появление: блок проявляется, когда входит в экран */
  const count = (li) => { const b = li.querySelector("b"), t = b && b.textContent.trim(), m = t && /^(\d+)(\D*)$/.exec(t); if (!m || calm) return; const n = +m[1]; let i = 0; b.textContent = "0"; const id = setInterval(() => { i++; b.textContent = i >= n ? t : String(i); if (i >= n) clearInterval(id); }, Math.max(60, 700 / n)); };
  const seen = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("on"); if (e.target.classList.contains("num")) count(e.target); seen.unobserve(e.target); } }), { rootMargin: "0px 0px -8% 0px" });
  document.querySelectorAll(".pl-io").forEach((x) => seen.observe(x));
  /* в лестнице открыта одна ступень */
  document.querySelectorAll(".pl-ladder details").forEach((d) => d.addEventListener("toggle", () => { if (d.open) document.querySelectorAll(".pl-ladder details[open]").forEach((o) => { if (o !== d) o.open = false; }); }));
  /* день личности: ближайшая дата календаря от сегодняшнего дня */
  document.querySelectorAll("[data-days]").forEach((b) => { const t = new Date().toISOString().slice(0, 10), all = b.dataset.days.split(","), d = all.find((x) => x >= t) || all[all.length - 1], lab = b.previousElementSibling; b.textContent = new Intl.DateTimeFormat(b.dataset.lang, { day: "numeric", month: "long", timeZone: "UTC" }).format(new Date(d + "T00:00:00Z")); if (lab && lab.dataset.dayLabel) lab.textContent = lab.dataset.dayLabel.replace("{y}", d.slice(0, 4)); });
  /* место, личность, издание: имя открывает своё окно (окно из окна встаёт поверх); нажатие мимо окна закрывает */
  document.addEventListener("click", (e) => { const b = e.target.closest && e.target.closest(".pl-place"); if (b) { const d = document.getElementById(b.dataset.place); if (d && d.showModal) { e.preventDefault(); const f = d.querySelector(".pl-full"); if (f) f.textContent = b.dataset.ref || ""; d.showModal(); } return; } if (e.target.matches && e.target.matches("dialog.pl-sheet")) { e.target.close(); return; } /* ссылка из окна к стиху на этой же странице: окна закрываются, страница идёт к стиху */ const a = e.target.closest && e.target.closest("dialog.pl-sheet a[href^='#']"); if (a) document.querySelectorAll("dialog.pl-sheet[open]").forEach((d) => d.close()); });
  /* чтение: ссылка на стихи главы раскрывает эту главу */
  const openAt = (h) => { if (!h || !/^#(read|v)-/.test(h)) return; const e = document.getElementById(h.slice(1)), d = e && e.closest("details"); if (d) d.open = true; };
  document.querySelectorAll("a[data-open]").forEach((a) => a.addEventListener("click", () => openAt(a.getAttribute("href")))); openAt(location.hash);
  /* прокрутка ведёт сцены: у каждой своя доля пути от 0 до 1 */
  const sp = [...document.querySelectorAll("[data-sp]")], pins = calm ? [] : [...document.querySelectorAll("[data-pin]")];
  pins.forEach((x) => x.classList.add("live"));
  if (!calm && (sp.length || pins.length)) {
    let wait = false; const cut = (v) => Math.min(1, Math.max(0, v));
    const run = () => { wait = false; const vh = innerHeight;
      sp.forEach((x) => { const r = x.getBoundingClientRect(); if (!r.height || r.bottom < -300 || r.top > vh + 300) return; x.style.setProperty("--p", cut(x.dataset.sp === "out" ? -r.top / r.height : (vh - r.top) / (vh + r.height)).toFixed(4)); });
      pins.forEach((x) => { const r = x.getBoundingClientRect(); if (r.bottom < -300 || r.top > vh + 300) return; const inn = x.firstElementChild, top = parseFloat(getComputedStyle(inn).top) || 0, n = +x.style.getPropertyValue("--n") || 1, p = cut((top - r.top) / Math.max(1, r.height - inn.offsetHeight)), at = Math.min(n - 1, Math.floor(p * n));
        x.style.setProperty("--p", cut((p * n) / Math.max(1, n - 1)).toFixed(4)); if (x.dataset.at === String(at)) return; x.dataset.at = at;
        x.querySelectorAll(".pl-stops > li").forEach((li, i) => li.classList.toggle("at", i === at)); x.querySelectorAll(".pl-pin").forEach((b, i) => b.classList.toggle("lit", i <= at)); x.querySelectorAll("circle").forEach((c, i) => c.classList.toggle("lit", i <= at)); }); };
    const ask = () => { if (!wait) { wait = true; requestAnimationFrame(run); } };
    addEventListener("scroll", ask, { passive: true }); addEventListener("resize", ask); document.querySelectorAll(".pl-act").forEach((d) => d.addEventListener("toggle", ask)); run();
  }
  /* лента глав */
  const tabs = document.querySelector(".pl-tabs"); if (!tabs) return;
  const links = [...tabs.querySelectorAll("a")], parts = links.map((a) => document.getElementById(a.getAttribute("href").slice(1))).filter(Boolean);
  const light = (cur) => links.forEach((a) => { const on = a.getAttribute("href") === "#" + cur.id; if (on) { a.setAttribute("aria-current", "true"); tabs.scrollTo({ left: a.offsetLeft - (tabs.clientWidth - a.offsetWidth) / 2, behavior: calm ? "auto" : "smooth" }); } else a.removeAttribute("aria-current"); });
  const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) light(e.target); }), { rootMargin: "-38% 0px -60% 0px" });
  parts.forEach((x) => io.observe(x));
})();

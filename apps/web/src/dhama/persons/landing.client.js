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
  /* появление: блок проявляется, когда входит в экран */
  const seen = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("on"); seen.unobserve(e.target); } }), { rootMargin: "0px 0px -8% 0px" });
  document.querySelectorAll(".pl-io").forEach((x) => seen.observe(x));
  /* в лестнице открыта одна ступень */
  document.querySelectorAll(".pl-ladder details").forEach((d) => d.addEventListener("toggle", () => { if (d.open) document.querySelectorAll(".pl-ladder details[open]").forEach((o) => { if (o !== d) o.open = false; }); }));
  /* лента глав */
  const tabs = document.querySelector(".pl-tabs"); if (!tabs) return;
  const links = [...tabs.querySelectorAll("a")], parts = links.map((a) => document.getElementById(a.getAttribute("href").slice(1))).filter(Boolean);
  const light = (cur) => links.forEach((a) => { const on = a.getAttribute("href") === "#" + cur.id; if (on) { a.setAttribute("aria-current", "true"); tabs.scrollTo({ left: a.offsetLeft - (tabs.clientWidth - a.offsetWidth) / 2, behavior: calm ? "auto" : "smooth" }); } else a.removeAttribute("aria-current"); });
  const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) light(e.target); }), { rootMargin: "-38% 0px -60% 0px" });
  parts.forEach((x) => io.observe(x));
})();

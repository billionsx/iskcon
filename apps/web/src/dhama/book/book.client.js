/* Страница книги: продолжить с того места, где человек остановился, и поделиться. */
(() => {
  const $ = (s) => document.querySelector(s); let m = {}; try { m = JSON.parse(localStorage.getItem("gauranga-book") || "{}"); } catch (e) { /* память закрыта */ }
  if (m.pos && m.pct > 0) {
    const a = $("[data-read]"), p = $("[data-place]"); a.textContent = a.dataset.resume;
    if (m.name) { p.textContent = ""; const s = document.createElement("span"); s.lang = "ru"; s.textContent = m.name; p.append(s, ` · ${m.pct}%`); p.hidden = false; }
    const c = /^c(\d+)$/.exec(m.pos.s), li = c && $(`.contents a[data-n="${c[1]}"]`); if (li) { li.setAttribute("aria-current", "true"); document.querySelectorAll(".contents details").forEach((d) => { d.open = d.contains(li); }); }
  }
  /* на широком экране первая часть раскрыта сразу */
  if (innerWidth > 734 && !$(".contents details[open]")) $(".contents details").open = true;
  /* меню одно на весь сайт (../menu/) */
  const spots = ["about", "contents", "download"], seen = (id) => document.getElementById(id).getBoundingClientRect().top < innerHeight * .5;
  const tongue = (e) => { const a = e.target.closest("a"); try { localStorage.setItem("mds-lang", a.hreflang); } catch (x) { /* память закрыта */ } }, menu = wireMenu(document.body, { onLang: tongue }); wireFoot(document.body, { onLang: tongue });
  addEventListener("scroll", () => menu.place(spots.filter(seen).length - 1), { passive: true });
  const s = $(".share"); s.addEventListener("click", async () => { const url = location.origin + location.pathname; try { if (navigator.share) await navigator.share({ title: document.title, url }); else { await navigator.clipboard.writeText(url); const was = s.textContent; s.textContent = s.dataset.done; setTimeout(() => { s.textContent = was; }, 1800); } } catch (e) { /* человек передумал */ } });
})();

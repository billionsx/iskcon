/**
 * Поведение хронологии: время идёт за прокруткой, строка у середины экрана светится, а с ней светятся те, кто жил в одно время.
 * Прокрутку не держит и не перехватывает. Движение в устройстве выключено: график стоит целиком, во всю ширину времени.
 */
export function wireChrono(root, scroller) {
  const $ = (s) => root.querySelector(s), $$ = (s) => [...root.querySelectorAll(s)], body = $(".chr-body"), view = $(".chr-field .chr-view"), tracks = $$(".chr-track"), rows = $$(".chr-row"), axis = $(".chr-axis"), box = scroller || window, off = [];
  if (!body) return () => {};
  const on = (el, ev, f, o) => { el.addEventListener(ev, f, o); off.push(() => el.removeEventListener(ev, f, o)); }, quiet = matchMedia("(prefers-reduced-motion: reduce)");
  const from = +body.dataset.from, to = +body.dataset.to, bars = new Map($$(".chr-bar").map((x) => [x.dataset.id, x])), ties = $$(".chr-tie"), at = rows.map((x) => +x.dataset.at), near = rows.map((x) => x.dataset.with.split(" "));
  // время у строки: своё и немного соседних, чтобы ход был ровным
  const aim = at.map((y, i) => { let s = 0, n = 0; for (let j = Math.max(0, i - 2); j <= Math.min(at.length - 1, i + 2); j++) { const k = [6, 3, 1][Math.abs(i - j)]; s += at[j] * k; n += k; } return s / n; });
  let W = 0, wide = 0, tops = [], cur = -1, x = NaN, raf = 0, seen = false;
  const size = () => {
    const span = quiet.matches ? to - from : innerWidth >= 1069 ? 330 : innerWidth >= 735 ? 240 : 172; W = view.clientWidth; wide = (W * (to - from)) / span; body.style.setProperty("--z", String((to - from) / span)); body.classList.toggle("live", !quiet.matches);
    const y0 = body.getBoundingClientRect().top; tops = rows.map((r) => { const q = r.getBoundingClientRect(); return q.top - y0 + q.height / 2; }); x = NaN;
  };
  const light = (k) => {
    if (k === cur) return; cur = k; const id = k < 0 ? "" : rows[k].dataset.id, mate = new Set(k < 0 ? [] : near[k]);
    rows.forEach((r) => { r.classList.toggle("on", r.dataset.id === id); r.classList.toggle("mate", mate.has(r.dataset.id)); }); bars.forEach((b, n) => { b.classList.toggle("on", n === id); b.classList.toggle("mate", mate.has(n)); });
    ties.forEach((t) => { t.classList.toggle("on", t.dataset.a === id || t.dataset.b === id); });
  };
  const tick = () => {
    raf = 0; if (!seen) return; const r = body.getBoundingClientRect(), eye = innerHeight * 0.5 - r.top; let i = 0; while (i < tops.length - 1 && tops[i + 1] <= eye) i++;
    const f = i < tops.length - 1 ? Math.max(0, Math.min(1, (eye - tops[i]) / (tops[i + 1] - tops[i]))) : 0, year = aim[i] + (f ? (aim[i + 1] - aim[i]) * f : 0), want = quiet.matches ? 0 : Math.max(W - wide, Math.min(0, W / 2 - ((year - from) / (to - from)) * wide));
    x = Number.isNaN(x) ? want : x + (want - x) * 0.22; if (Math.abs(want - x) < 0.3) x = want; for (const t of tracks) t.style.transform = `translateX(${x.toFixed(2)}px)`;
    // линии встают, когда до строки ученика дошла прокрутка
    const low = innerHeight * 0.82 - r.top; ties.forEach((t) => { if (!t.dataset.in && low > tops[t.k ??= rows.findIndex((q) => q.dataset.id === t.dataset.b)]) { t.dataset.in = "1"; t.classList.add("in"); } });
    light(quiet.matches ? -1 : eye < tops[0] - 90 ? -1 : f > 0.5 ? i + 1 : i); if (x !== want) raf = requestAnimationFrame(tick);
  };
  const ask = () => { if (!raf) raf = requestAnimationFrame(tick); };
  const eye = new IntersectionObserver((es) => { seen = es[es.length - 1].isIntersecting; if (seen) ask(); }, { root: scroller || null, rootMargin: "20% 0px" }); eye.observe(body); on(box, "scroll", ask, { passive: true });
  const fit = new ResizeObserver(() => { size(); ask(); }); fit.observe(body); on(quiet, "change", () => { size(); cur = -2; ask(); }); size();

  /* окно с подробностями: имя внутри окна ведёт к следующему имени */
  const dlg = $("dialog.chr-card"), room = dlg.querySelector("div"); let back = null;
  const bye = (d) => { if (!d.open || d.classList.contains("bye")) return; if (matchMedia("(prefers-reduced-motion: reduce)").matches) { d.close(); return; } d.classList.add("bye"); setTimeout(() => { d.classList.remove("bye"); if (d.open) d.close(); }, 240); };   // окно гаснет, а не пропадает
  const show = (id, first) => { const a = root.querySelector("#chr-" + id); if (!a) return; const c = a.cloneNode(true); c.hidden = false; c.removeAttribute("id"); room.replaceChildren(c); if (first) dlg.showModal(); dlg.scrollTop = 0; c.querySelector("h3").focus({ preventScroll: true }); };
  on(root, "click", (e) => {
    const b = e.target.closest("[data-open]"); if (b && root.contains(b)) { if (!dlg.open) { back = b; show(b.dataset.open, true); } else show(b.dataset.open, false); return; }
    if (e.target === dlg || e.target.closest(".chr-x")) bye(dlg);
  });
  on(dlg, "cancel", (e) => { e.preventDefault(); bye(dlg); });
  on(dlg, "close", () => { room.replaceChildren(); if (back) back.focus({ preventScroll: true }); back = null; });
  return () => { eye.disconnect(); fit.disconnect(); cancelAnimationFrame(raf); off.forEach((f) => f()); if (dlg.open) dlg.close(); };
}

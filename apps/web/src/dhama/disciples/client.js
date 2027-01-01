/* Страница учеников: годы, места, поиск и карточка. Разметку списка даёт view.ts, данные приходят одним файлом. */
(() => {
  const $ = (s) => document.querySelector(s), body = document.body, list = $("#list"), q = $("#q"), hits = $("#hits"), rail = $("#rail"), who = $("#who"), stage = $("#years"), calm = matchMedia("(prefers-reduced-motion: reduce)");
  let D = null, V = null, keys = null, mode = "y", now = "1966", shown = 60, found = [];
  const ready = fetch(body.dataset.list).then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); }).then((d) => { D = d; V = makeView(D); return d; });
  ready.catch(() => { /* без связи остаётся первый год, он уже в странице */ });

  /* ── год или место ── */
  const mark = () => { if (mode === "p" && !rail.querySelector(`[data-p="${now}"]`)) { const b = document.createElement("button"); b.type = "button"; b.dataset.p = now; b.textContent = D.at[now]; rail.querySelector(".r-p").prepend(b); }
    document.querySelectorAll("[data-y], [data-p]").forEach((b) => { if (b.closest(".go-on")) return; const on = mode === "y" ? b.dataset.y === now : b.dataset.p === now; if (on) b.setAttribute("aria-current", "true"); else b.removeAttribute("aria-current"); });
    const c = rail.querySelector("[aria-current]"), box = c && c.closest("div"); if (box) box.scrollTo({ left: c.offsetLeft - (box.clientWidth - c.offsetWidth) / 2, behavior: calm.matches ? "auto" : "smooth" }); };
  const facet = (m) => { stage.dataset.mode = rail.dataset.mode = m; document.querySelectorAll("#facet input").forEach((x) => { x.checked = x.value === m; }); };
  /* каждый выбранный год, место и карточка остаются в истории: «Назад» возвращает к прежнему виду и месту, а не уводит со страницы */
  const step = (state, hash) => { try { const active = document.activeElement, group = active?.closest("#bars, #at, #rail"), key = active?.dataset.y !== undefined ? "y" : active?.dataset.p !== undefined ? "p" : "";
    history.replaceState({ ...history.state, y: scrollY, picker: group && key ? [group.id, key, active.dataset[key]] : null }, ""); history.pushState(state, "", hash); } catch (e) { /* адрес не меняется */ } };
  // 1953 и 1966 показаны в общем списке, но выбор каждого года ведёт к его собственному заголовку.
  const heading = () => (mode === "y" && Array.from(list.querySelectorAll("h2")).find((h) => h.textContent === now)) || list.querySelector("h2");
  const show = async (m, v, go, quiet) => { await ready; if (m === "p" && !D.at[v]) { m = "y"; v = "1966"; } const hash = m === "y" ? (v ? "#" + v : "#undated") : "#p" + v; if (!quiet && (m !== mode || v !== now || location.hash !== hash)) step({}, hash); mode = m; now = v; facet(m); list.innerHTML = m === "y" ? V.year(v === "1953" ? "1966" : v) : V.place(+v); mark();
    if (go) { const h = heading(); window.scrollTo({ top: h.getBoundingClientRect().top + scrollY - 96, behavior: "instant" }); h.focus({ preventScroll: true }); } };
  document.addEventListener("click", (e) => { const b = e.target.closest("[data-y], [data-p]"); if (b) { e.preventDefault(); show(b.dataset.y !== undefined ? "y" : "p", b.dataset.y ?? b.dataset.p, true); return; } const n = e.target.closest("[data-i]"); if (n) { step({ card: +n.dataset.i }); open(+n.dataset.i); } });
  document.querySelectorAll("#facet input").forEach((x) => x.addEventListener("change", () => { stage.dataset.mode = rail.dataset.mode = x.value; }));
  const all = $("#all-places"); if (all) all.addEventListener("click", () => { $("#at").classList.add("whole"); all.remove(); });

  /* ── полоска внизу: видна, пока человек идёт по списку ── */
  const seen = { list: false, bars: true }; const strip = () => rail.classList.toggle("on", seen.list && !seen.bars && !body.classList.contains("asking"));
  new IntersectionObserver((es) => { seen.list = es[es.length - 1].isIntersecting; strip(); }, { rootMargin: "-78% 0px -21% 0px" }).observe(list);
  new IntersectionObserver((es) => { seen.bars = es[es.length - 1].isIntersecting; strip(); }).observe($("#pick"));

  /* ── поиск ── */
  const prepare = () => { if (!keys) keys = D.p.map((p) => { const x = p[4]; return [fold(p[0]), fold([p[0], p[5], x.s3 ? x.s3[2] + " " + x.s3[3] : ""].join(" ")), fold((p[3] < 0 ? "" : D.at[p[3]] + " " + D.at2[p[3]])) + " " + p[2].slice(0, 4)]; }); };
  const EMPTY = new Set(["das", "dasa", "dasi", "devi", "dasidevi", "prabu", "prabhu", "mataji", "maharaj", "maharaja", "दास", "दासी", "देवी", "प्रभु", "महाराज", "দাস", "দাসী", "দেবী", "প্রভু", "মহারাজ"].map(fold));
  const find = (text) => { prepare(); let t = text.trim().split(/[\s,.]+/).map(fold).filter(Boolean); const m = t.filter((x) => !EMPTY.has(x)); if (m.length) t = m; if (!t.length) return [];
    const out = []; keys.forEach(([a, b, c], i) => { let s = 0; for (const x of t) { const k = a.startsWith(x) ? 0 : (" " + b).includes(" " + x) ? 1 : b.includes(x) ? 3 : (" " + c).includes(" " + x) ? 2 : -1; if (k < 0) return; s += k; } if (a === t.join(" ")) s -= 1; out.push([s, i]); });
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
  who.addEventListener("cancel", (e) => { e.preventDefault(); shut(); }); who.addEventListener("click", (e) => { if (e.target === who || e.target.closest(".x")) shut(); }); who.addEventListener("close", () => {
    const a = back; if (!a?.isConnected) return; a.focus({ preventScroll: true });
    if (document.activeElement !== a || !a.matches("button[data-i]")) return;
    const r = a.getBoundingClientRect(); if (!r.width || !r.height) return; let top = 0, bottom = innerHeight;
    for (const el of document.querySelectorAll(".gn .gn-bar, .ln.on .ln-strip, #rail.on > div")) {
      const b = el.getBoundingClientRect(); if (getComputedStyle(el).visibility !== "visible" || !b.width || !b.height || b.left >= r.right || b.right <= r.left) continue;
      if (el.closest("#rail")) bottom = Math.min(bottom, b.top); else if (b.top <= 0 && b.bottom > 0) top = Math.max(top, b.bottom);
    }
    if (r.top >= top && r.bottom <= bottom) return;
    window.scrollBy({ top: r.height > bottom - top - 8 || r.top < top ? r.top - top - 8 : r.bottom - bottom + 8, behavior: "instant" });
  });

  /* ── место из адреса ── */
  const place = () => { const h = decodeURIComponent(location.hash.slice(1)), m = /^m?(19(?:53|6[6-9]|7[0-7]))(?:-\d\d)?$/.exec(h); return m ? ["y", m[1]] : h === "undated" ? ["y", ""] : /^p\d+$/.test(h) ? ["p", h.slice(1)] : ["y", "1966"]; };
  const month = () => { const h = location.hash.slice(1), e = h[0] === "m" && document.getElementById(h); if (e) e.scrollIntoView({ behavior: "instant" }); };
  const [m0, v0] = place(); if (m0 !== "y" || v0 !== "1966" || /^#(?:m)?1966(?:-\d\d)?$/.test(location.hash)) show(m0, v0, true, true).then(month); if (history.state && history.state.card !== undefined) open(history.state.card);
  addEventListener("popstate", async () => { const s = history.state || {}, [m, v] = place(); if (s.card !== undefined) { if (!who.open) open(s.card); return; } if (who.open) { hide(); return; }
    const y = s.y; if (m === mode && v === now && y === undefined && location.hash !== "#" + v) return;
    if (q.value) { q.value = ""; ask(); } await show(m, v, y === undefined, true); if (y === undefined) { month(); return; } const to = () => window.scrollTo({ top: y, behavior: "instant" }); to(); const [group, key, value] = Array.isArray(s.picker) ? s.picker : [], picker = ["bars", "at", "rail"].includes(group) && ["y", "p"].includes(key) && Array.from(document.getElementById(group).querySelectorAll("button")).find((b) => b.dataset[key] === value && b.getClientRects().length);
    const visible = (el) => { const r = el.getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight && r.left >= 0 && r.right <= innerWidth; };
    const h = heading(); if (group !== "rail" && picker && visible(picker)) picker.focus({ preventScroll: true }); else if (group !== "rail" && picker && visible(h)) h.focus({ preventScroll: true });
    const active = document.activeElement, hash = location.hash; requestAnimationFrame(() => requestAnimationFrame(() => { if (location.hash !== hash || document.activeElement !== active) return; to(); if (group !== "rail" || !picker?.isConnected || !rail.classList.contains("on") || history.state?.picker?.join() !== s.picker?.join() || getComputedStyle(picker).visibility !== "visible") return;
      const box = picker.parentElement, r = picker.getBoundingClientRect(), b = box.getBoundingClientRect();
      if (!visible(box) || !r.width || !r.height) return; box.scrollBy({ left: r.left < b.left + 4 ? r.left - b.left - 4 : r.right > b.right - 4 ? r.right - b.right + 4 : 0, behavior: "instant" }); if (visible(picker)) picker.focus({ preventScroll: true }); })); });

  /* меню одно на весь сайт (../menu/) */
  const tongue = (e) => { const a = e.target.closest("a"); try { localStorage.setItem("mds-lang", a.hreflang); } catch (x) { /* память закрыта */ } }, menu = wireMenu(body, { onLang: tongue }); wireFoot(body, { onLang: tongue });
  const spots = ["years", "words"], past = (id) => document.getElementById(id).getBoundingClientRect().top < innerHeight * .5; addEventListener("scroll", () => menu.place(spots.filter(past).length - 1), { passive: true });
})();

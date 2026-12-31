/* Чтение книги «GAURANGA!». Без библиотек.
   Место в книге: раздел (id), абзац в нём и буква в абзаце. Поэтому оно не сбивается от размера букв, поворота экрана и смены вида. */
(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)], H = document.documentElement, KEY = document.body.dataset.key;
  const book = $("#book"), track = $("#track"), S = $$(".s"), W_ = JSON.parse(document.body.dataset.words), at = new Map(S.map((s, i) => [s.id, i]));
  const still = matchMedia("(prefers-reduced-motion: reduce)"), mouse = matchMedia("(hover: hover) and (pointer: fine)"), SIZES = [15, 17, 19, 21, 23, 26, 29, 33, 38];
  let mem = {}; try { mem = JSON.parse(localStorage.getItem(KEY) || "{}"); } catch (e) { /* память закрыта: место держится, пока открыта страница */ }
  mem.set = mem.set || {}; mem.marks = Array.isArray(mem.marks) ? mem.marks : [];
  const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(mem)); } catch (e) { /* память закрыта */ } };
  const paged = () => H.dataset.mode === "paged", bars = (on) => H.toggleAttribute("data-bars", on), hasBars = () => H.hasAttribute("data-bars");

  /* ── буквы и абзацы ── */
  const blocks = S.map((s) => (s.classList.contains("ch") ? [...s.children] : s.id === "cover" ? [s] : $$("p, h2, footer", s).filter((e) => e.textContent.trim() && !(e.tagName === "FOOTER" && $("p", e)))));
  const size = blocks.map((bs) => bs.map((b) => b.textContent.length)), whole = size.map((x) => x.reduce((a, n) => a + n, 0)), before = whole.map((_, i) => whole.slice(0, i).reduce((a, n) => a + n, 0)), all = whole.reduce((a, n) => a + n, 0);
  const R = document.createRange();
  const spot = (el, o) => { const w = document.createTreeWalker(el, 4); let n, last = null; while ((n = w.nextNode())) { last = n; if (o < n.length) return [n, o]; o -= n.length; } return last ? [last, Math.max(0, last.length - 1)] : null; };
  /** Прямоугольник буквы; у схлопнутого пробела его нет, тогда берётся соседняя буква. */
  const glyph = (el, o) => { for (let d = 0; d < 12; d++) for (const x of d ? [o + d, o - d] : [o]) { if (x < 0) continue; const p = spot(el, x); if (!p) break; R.setStart(p[0], p[1]); R.setEnd(p[0], p[1] + 1); const r = R.getClientRects(); for (const q of r) if (q.width > .5) return q; } return el.getBoundingClientRect(); };

  /* ── страницы ── */
  let W = 0, cols = 1, i = 0, k = 0, n = 1, nPrev = 1, X = 0, busy = null, counts = null, spin = 0, here = { s: 0, b: 0, o: 0 };
  const flat = (s) => !s.classList.contains("ch") && !s.classList.contains("flow");
  const colOf = (s, el, o) => (flat(S[s]) ? 0 : Math.max(0, Math.floor((glyph(el, o).left - S[s].getBoundingClientRect().left + 1) / (W / cols))));
  const pageOf = (s, b, o) => { const el = blocks[s][Math.min(b, blocks[s].length - 1)]; return el ? Math.floor(colOf(s, el, Math.min(o, Math.max(0, el.textContent.length - 1))) / cols) : 0; };
  const pagesOf = (s) => { const bs = blocks[s]; let b = bs.length - 1; while (b > 0 && !size[s][b]) b--; return pageOf(s, b, size[s][b] - 1) + 1; };
  const fit = (s) => { const el = S[s], box = $(":scope > div", el); if (!box) return; el.classList.remove("flow"); if (box.scrollHeight > track.clientHeight) el.classList.add("flow"); };
  const slide = (x, soft) => { X = x; track.style.transition = soft ? "transform .36s cubic-bezier(.22, .8, .24, 1)" : "none"; track.style.transform = `translate3d(${x}px, 0, 0)`; };
  function show(s) {
    S.forEach((e, j) => { const on = Math.abs(j - s) < 2; if (e.classList.contains("on") !== on) e.classList.toggle("on", on); if (on) { e.inert = j !== s; if (j !== s) e.setAttribute("aria-hidden", "true"); else e.removeAttribute("aria-hidden"); } });
    i = s; [s - 1, s, s + 1].forEach((j) => S[j] && fit(j)); n = pagesOf(s); nPrev = s ? pagesOf(s - 1) : 0;
    S[s].style.left = "0"; if (S[s + 1]) S[s + 1].style.left = n * W + "px"; if (S[s - 1]) S[s - 1].style.left = -nPrev * W + "px";
  }
  /** Первая буква на открытой странице. */
  function first() {
    if (flat(S[i])) return { s: i, b: 0, o: 0 }; const want = k * cols, bs = blocks[i];
    for (let b = 0; b < bs.length; b++) { const len = size[i][b]; if (!len || colOf(i, bs[b], len - 1) < want) continue; let a = 0, z = len - 1; while (a < z) { const m = (a + z) >> 1; if (colOf(i, bs[b], m) >= want) z = m; else a = m + 1; } return { s: i, b, o: a }; }
    return { s: i, b: 0, o: 0 };
  }
  function done() { if (!busy) return; const f = busy; busy = null; clearTimeout(f.t); f.go(); }
  function turn(d) {
    done(); const cross = d > 0 ? k >= n - 1 : k <= 0, j = i + d; if (cross && !S[j]) { slide(-k * W, true); return; }
    unhit(); const to = -(k + d) * W, end = () => { if (cross) { show(j); k = d > 0 ? 0 : n - 1; } else k += d; slide(-k * W); here = first(); tell(); keepHere(); };
    if (still.matches) { end(); return; } slide(to, true); busy = { go: end, t: setTimeout(done, 370) };
  }
  /** Переносит ли этот браузер слова на языке книги: словарь есть в Safari и не везде в Chrome. */
  const INDIC = /^(hi|bn)/.test(H.lang), probe = Object.assign(document.createElement("p"), { textContent: H.lang === "ru" ? "достопримечательность" : "incomprehensibility" }); probe.style.cssText = "position:absolute;visibility:hidden;width:6em;margin:0;overflow-wrap:normal;-webkit-hyphens:auto;hyphens:auto"; probe.setAttribute("aria-hidden", "true"); document.body.append(probe);
  /* в индийском наборе слов не переносят: они короткие, и правый край ровняют без переноса */
  const breaks = () => INDIC || probe.getClientRects()[0].height > parseFloat(getComputedStyle(probe).fontSize) * 1.9;
  function measure() {
    const cs = getComputedStyle(H), fs = parseFloat(cs.getPropertyValue("--fs")), w = innerWidth, h = innerHeight; W = book.clientWidth || w;
    cols = paged() && w >= 1000 && w / h > 1.15 ? 2 : 1; const side = w < 735 ? 26 : 56, pad = paged() ? Math.max(side, (W / cols - fs * (cols > 1 ? 28 : 31)) / 2) : side; H.style.setProperty("--cols", cols); H.style.setProperty("--pad", Math.round(pad) + "px"); H.toggleAttribute("data-even", breaks() && (Math.min(W, paged() ? W : fs * 31 + 2 * side) / cols - 2 * pad) / fs >= 25);
  }
  /** Номера страниц всей книги: считаются понемногу, пока человек читает. */
  function number() {
    counts = null; const me = ++spin, out = []; if (!paged()) return; let s = 0;
    const step = () => { if (me !== spin) return; if (busy || drag) { setTimeout(step, 80); return; } const t = performance.now();
      while (s < S.length && performance.now() - t < 7) { const e = S[s], on = e.classList.contains("on"); if (!on) { e.style.visibility = "hidden"; e.classList.add("on"); fit(s); } out.push(pagesOf(s)); if (!on) { e.classList.remove("on"); e.style.visibility = ""; } s++; }
      if (s < S.length) setTimeout(step, 16); else { counts = out; tell(); } };
    setTimeout(step, 250);
  }

  /* ── прокрутка ── */
  const topLine = () => $("#top").offsetHeight + 24;
  function firstScroll() { const y = topLine(); for (let s = 0; s < S.length; s++) { if (S[s].getBoundingClientRect().bottom <= y) continue; for (let b = 0; b < blocks[s].length; b++) { const el = blocks[s][b], len = size[s][b]; if (!len || el.getBoundingClientRect().bottom <= y) continue; if (el.getBoundingClientRect().top >= y) return { s, b, o: 0 }; let a = 0, z = len - 1; while (a < z) { const m = (a + z) >> 1; if (glyph(el, m).bottom > y) z = m; else a = m + 1; } return { s, b, o: a }; } return { s, b: 0, o: 0 }; } return here; }

  /* ── место ── */
  const share = (p) => { let c = before[p.s] + p.o; for (let b = 0; b < p.b; b++) c += size[p.s][b]; return all ? c / all : 0; };
  const from = (f) => { let c = Math.min(all - 1, Math.max(0, Math.round(f * all))), s = 0; while (s < S.length - 1 && c >= whole[s]) c -= whole[s++]; let b = 0; while (b < size[s].length - 1 && c >= size[s][b]) c -= size[s][b++]; return { s, b, o: c }; };
  const last = () => (paged() ? i === S.length - 1 && k === n - 1 : scrollY + innerHeight >= H.scrollHeight - 4);
  function go(p, o = {}) {
    done(); const s = Math.min(Math.max(p.s, 0), S.length - 1); here = { s, b: p.b || 0, o: p.o || 0 };
    if (paged()) { show(s); k = Math.min(n - 1, pageOf(s, here.b, here.o)); slide(-k * W); }
    else { const el = blocks[s][here.b]; const r = here.b || here.o ? glyph(el, here.o) : S[s].getBoundingClientRect(); scrollTo(0, Math.max(0, r.top + scrollY - topLine())); }
    tell(); if (!o.quiet) keepHere();
  }
  function keepHere() { mem.pos = { s: S[here.s].id, b: here.b, o: here.o }; mem.pct = last() ? 100 : Math.floor(share(here) * 100); mem.name = S[here.s].dataset.t; keep(); }
  const same = (m) => { const s = at.get(m.s); if (s === undefined) return false; if (paged()) return s === i && pageOf(s, m.b, m.o) === k; return s === here.s && m.b === here.b; };
  function tell() {
    $("#now").textContent = S[here.s].dataset.t; const seek = $("#seek"), f = last() ? 1 : share(here); if (document.activeElement !== seek || !seek.dataset.live) seek.value = Math.round(f * 1000); seek.style.setProperty("--at", seek.value / 10 + "%"); seek.setAttribute("aria-valuetext", `${S[here.s].dataset.t}, ${Math.round(f * 100)}%`);
    if (paged()) {
      const l = n - 1 - k; $("#rest").textContent = !S[i].classList.contains("ch") ? "" : l ? `${l * cols} ${l * cols === 1 ? W_.left1 : W_.left}` : W_.last;
      if (counts) { const c = counts.reduce((a, x) => a + x, 0) * cols, p = (counts.slice(0, i).reduce((a, x) => a + x, 0) + k) * cols + 1; $("#page").textContent = `${W_.page} ${cols > 1 ? `${p}–${p + 1}` : p} ${W_.of} ${c}`; } else $("#page").textContent = `${Math.round(f * 100)}%`;
      $("#prev").disabled = !i && !k; $("#next").disabled = last();
    } else { $("#page").textContent = `${Math.round(f * 100)}%`; $("#rest").textContent = ""; }
    const on = mem.marks.some(same), b = $("#mark-b"); b.setAttribute("aria-pressed", String(on)); b.setAttribute("aria-label", on ? W_.dropMark : W_.addMark); b.title = b.getAttribute("aria-label");
  }
  function relay() { const p = { ...here }; done(); const step = mem.set.size ?? (innerWidth < 735 ? 2 : 3); H.style.setProperty("--fs", SIZES[step] + "px"); measure(); if (!paged()) { track.style.transform = track.style.transition = ""; S.forEach((s) => { s.inert = false; s.removeAttribute("aria-hidden"); s.style.left = ""; s.classList.remove("on", "flow"); }); } go(p, { quiet: true }); number(); $$("#step i").forEach((x, j) => x.classList.toggle("on", j <= step)); $("#less").disabled = step === 0; $("#more").disabled = step === SIZES.length - 1; }

  /* ── рука, клавиши, трекпад ── */
  let drag = null; const chosen = () => { const s = getSelection(); return s && !s.isCollapsed; };
  book.addEventListener("pointerdown", (e) => { if (e.button || !e.isPrimary || H.hasAttribute("data-zoom")) { drag = null; return; } drag = { x: e.clientX, y: e.clientY, t: e.timeStamp, id: e.pointerId, on: false, far: false, was: chosen(), hand: e.pointerType !== "mouse" }; });
  book.addEventListener("pointermove", (e) => { if (!drag || e.pointerId !== drag.id) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y; if (Math.hypot(dx, dy) > 9) drag.far = true;
    if (!paged() || !drag.hand || drag.was) return; if (!drag.on) { if (Math.abs(dx) < 9 || Math.abs(dx) < Math.abs(dy) || chosen()) return; done(); drag.on = true; drag.base = X; drag.x0 = e.clientX; try { book.setPointerCapture(e.pointerId); } catch (x) { /* палец уже поднят */ } }
    const d = e.clientX - drag.x0, edge = (d > 0 && !i && !k) || (d < 0 && last()); drag.v = (e.clientX - (drag.px ?? drag.x)) / Math.max(1, e.timeStamp - (drag.pt ?? drag.t)); drag.px = e.clientX; drag.pt = e.timeStamp; drag.d = d; slide(drag.base + (edge ? d * .25 : d)); });
  const lift = (e) => { const g = drag; if (!g || e.pointerId !== g.id) return; drag = null;
    if (g.on) { const d = g.d || 0; if (e.type === "pointerup" && (Math.abs(d) > W * .22 || (Math.abs(g.v || 0) > .3 && Math.sign(g.v) === Math.sign(d) && Math.abs(d) > 14))) { bars(mouse.matches); turn(d < 0 ? 1 : -1); } else slide(-k * W, true); return; }
    if (e.type !== "pointerup" || g.far || g.was || chosen() || e.timeStamp - g.t > 450 || !g.hand) return; const x = e.clientX / innerWidth;
    if (paged() && (x < .22 || x > .78)) { bars(false); turn(x < .5 ? -1 : 1); } else bars(!hasBars()); };
  ["pointerup", "pointercancel"].forEach((t) => book.addEventListener(t, lift));
  $("#next").addEventListener("click", () => turn(1)); $("#prev").addEventListener("click", () => turn(-1));
  addEventListener("keydown", (e) => { if (e.metaKey || e.ctrlKey || e.altKey || $("dialog[open]") || e.target.closest("input")) return; const K = e.key; if (!paged()) return;
    if (["ArrowRight", "PageDown"].includes(K) || (K === " " && !e.shiftKey && !e.target.closest("button, a"))) { e.preventDefault(); turn(1); } else if (["ArrowLeft", "PageUp"].includes(K) || (K === " " && e.shiftKey && !e.target.closest("button, a"))) { e.preventDefault(); turn(-1); } else if (K === "Home") { e.preventDefault(); go({ s: 0 }); } else if (K === "End") { e.preventDefault(); go({ s: S.length - 1 }); } });
  let sum = 0, quiet = 0, held = false; book.addEventListener("wheel", (e) => { if (!paged() || e.ctrlKey) return; e.preventDefault(); clearTimeout(quiet); quiet = setTimeout(() => { sum = 0; held = false; }, 140); if (held) return; sum += Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY; if (Math.abs(sum) > 40) { held = true; turn(sum > 0 ? 1 : -1); } }, { passive: false });
  book.addEventListener("scroll", () => { book.scrollLeft = book.scrollTop = 0; });
  if (window.visualViewport) visualViewport.addEventListener("resize", () => H.toggleAttribute("data-zoom", visualViewport.scale > 1.02));
  let y0 = 0, rest = 0; addEventListener("scroll", () => { if (paged()) return; const y = scrollY; if (Math.abs(y - y0) > 12) { if (!mouse.matches) bars(y < y0 || y < 40); y0 = y; } clearTimeout(rest); rest = setTimeout(() => { if (paged()) return; here = firstScroll(); tell(); keepHere(); }, 140); }, { passive: true });
  let rz = 0, box = ""; addEventListener("resize", () => { if (H.hasAttribute("data-zoom")) return; clearTimeout(rz); rz = setTimeout(() => { const b = innerWidth + (paged() ? "x" + innerHeight : ""); if (b === box) return; box = b; relay(); }, 90); });

  /* ── место на линейке ── */
  const seek = $("#seek"); seek.addEventListener("input", () => { seek.dataset.live = "1"; seek.style.setProperty("--at", seek.value / 10 + "%"); $("#now").textContent = S[from(seek.value / 1000).s].dataset.t; }); seek.addEventListener("change", () => { delete seek.dataset.live; go(+seek.value >= 1000 ? { s: S.length - 1 } : from(seek.value / 1000)); });

  /* ── листы ── */
  const bye = (d) => { if (!d.open || d.classList.contains("bye")) return; if (matchMedia("(prefers-reduced-motion: reduce)").matches) { d.close(); return; } d.classList.add("bye"); setTimeout(() => { d.classList.remove("bye"); if (d.open) d.close(); }, 240); };   // окно гаснет, а не пропадает
  const open = (d) => { d.showModal(); }, shut = () => $$("dialog[open]").forEach(bye);
  $$("dialog").forEach((d) => { d.addEventListener("click", (e) => { if (e.target === d) { const r = d.getBoundingClientRect(); if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) bye(d); } }); d.addEventListener("cancel", (e) => { e.preventDefault(); bye(d); }); const x = $(".x", d); if (x) x.addEventListener("click", () => bye(d)); });
  $("#toc-b").addEventListener("click", () => { $$("#list a").forEach((a) => a.toggleAttribute("aria-current", a.hash === "#" + S[here.s].id)); drawMarks(); open($("#toc")); const c = $("#list a[aria-current]"); if (c) c.scrollIntoView({ block: "center" }); });
  $("#list").addEventListener("click", (e) => { const a = e.target.closest("a"); if (!a || !a.hash) return; e.preventDefault(); shut(); unhit(); go({ s: at.get(a.hash.slice(1)) }); });
  $$("input[name=tab]").forEach((r) => r.addEventListener("change", () => { $("#list").hidden = r.value !== "list"; $("#marks").hidden = r.value !== "marks"; }));
  const el = (t, o = {}, ...c) => { const x = Object.assign(document.createElement(t), o); x.append(...c); return x; };
  const line = (m) => { const s = at.get(m.s); if (s === undefined || !blocks[s][m.b]) return ""; const t = blocks[s][m.b].textContent, a = m.o ? t.slice(0, m.o).search(/\S+$/) : 0, x = t.slice(a < 0 ? m.o : a); return x.length > 110 ? x.slice(0, 110).replace(/[\s.,:;!?…—–]+\S*$/, "") + "…" : x; };
  function drawMarks() { const box = $("#marks"); box.textContent = ""; const xs = mem.marks.filter((m) => at.has(m.s)); if (!xs.length) { box.append(el("p", { className: "empty", lang: H.lang, textContent: W_.noMarks })); return; }
    xs.sort((a, b) => share({ ...a, s: at.get(a.s) }) - share({ ...b, s: at.get(b.s) })).forEach((m) => { const p = { s: at.get(m.s), b: m.b, o: m.o }, a = el("a", { href: "#" + m.s }, el("b", { textContent: `${S[p.s].dataset.t} · ${Math.floor(share(p) * 100)}%` }), line(m)); a.addEventListener("click", (e) => { e.preventDefault(); shut(); go(p); });
      const x = el("button", { type: "button", className: "x" }); x.setAttribute("aria-label", W_.dropMark); x.innerHTML = $(".x svg").outerHTML; x.addEventListener("click", () => { mem.marks = mem.marks.filter((q) => q !== m); keep(); drawMarks(); tell(); }); box.append(el("div", { className: "row" }, a, x)); }); }
  $("#mark-b").addEventListener("click", () => { if (mem.marks.some(same)) mem.marks = mem.marks.filter((m) => !same(m)); else mem.marks.push({ s: S[here.s].id, b: here.b, o: here.o }); keep(); tell(); });

  /* ── поиск: регистр, «ё», надстрочные знаки и вид апострофа не важны, длина текста та же ── */
  const plain = (s) => s.normalize("NFC").toLowerCase().replace(/ё/g, "е").replace(/[\u00c0-\u024f\u1e00-\u1eff]/g, (c) => c.normalize("NFD")[0]).replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/[–—]/g, "-").replace(/\u00a0/g, " "); let index = null, wait = 0;
  /** Что искать. На хинди и бенгали одно слово пишут по-разному (सम्बन्ध и संबंध, अहंकार и अहङ्कार, с точкой под буквой и без неё): находятся все. */
  const finder = (q) => new RegExp(INDIC ? [...q.replace(/[\u093c\u09bc]/g, "").replace(/[ङञणनम]\u094d(?=[क-ह])|[\u0901\u0902]/g, "\u0001").replace(/ঙ\u09cd(?=[ক-হ])|\u0982/g, "\u0002")].map((c) => (c === "\u0001" ? "(?:[\u0901\u0902]|[ङञणनम]\u094d)" : c === "\u0002" ? "(?:\u0982|ঙ\u09cd)" : /[क-ह]/.test(c) ? c + "\u093c?" : /[ক-হ]/.test(c) ? c + "\u09bc?" : c.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"))).join("") : q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "g");
  const unhit = () => { if (window.CSS && CSS.highlights) CSS.highlights.delete("hit"); };
  const hit = (p, len) => { if (!(window.CSS && CSS.highlights && window.Highlight)) return; const b = blocks[p.s][p.b], a = spot(b, p.o), z = spot(b, p.o + len - 1); if (!a || !z) return; const r = new Range(); r.setStart(...a); r.setEnd(z[0], z[1] + 1); CSS.highlights.set("hit", new Highlight(r)); };
  function seekWords() { const q = plain($("#q").value.trim()), rx = finder(q), box = $("#hits"); box.textContent = ""; box.scrollTop = 0; if (q.length < 2) return;
    index = index || blocks.flatMap((bs, s) => bs.map((b, j) => ({ s, b: j, raw: b.textContent, t: plain(b.textContent) }))); let c = 0; const bag = document.createDocumentFragment();
    for (const x of index) for (const m of x.t.matchAll(rx)) { const o = m.index, len = m[0].length; if (++c > 300) continue; const a0 = Math.max(0, x.raw.lastIndexOf(" ", Math.max(0, o - 44)) + (o > 44 ? 1 : 0)), z = o + len, p = { s: x.s, b: x.b, o };
      const a = el("a", { href: "#" + S[x.s].id, className: "hit" }, el("b", { textContent: S[x.s].dataset.t }), el("span", {}, (a0 ? "…" : "") + x.raw.slice(a0, o), el("mark", { textContent: x.raw.slice(o, z) }), x.raw.slice(z, z + 70) + (z + 70 < x.raw.length ? "…" : ""))); a.addEventListener("click", (e) => { e.preventDefault(); shut(); go(p); hit(p, len); }); bag.append(a); }
    box.append(el("p", { className: "empty", lang: H.lang, textContent: c ? `${W_.found} ${c}` : W_.none }), bag); }
  $("#find-b").addEventListener("click", () => { open($("#find")); $("#q").focus(); $("#q").select(); }); $("#q").addEventListener("input", () => { clearTimeout(wait); wait = setTimeout(seekWords, 120); }); $("#q").addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); $("#q").blur(); } });

  /* ── вид страницы ── */
  const tone = () => { $("meta[name=theme-color]").content = getComputedStyle(H).getPropertyValue("--bg").trim(); };
  $("#look-b").addEventListener("click", () => { const now = { theme: H.dataset.theme || (matchMedia("(prefers-color-scheme: dark)").matches ? "black" : "white"), font: H.dataset.font, mode: H.dataset.mode }; $$("#look [data-set]").forEach((f) => $$("input", f).forEach((r) => { r.checked = r.value === now[f.dataset.set]; })); open($("#look")); });
  $$("#look [data-set] input").forEach((r) => r.addEventListener("change", () => { mem.set[r.name] = H.dataset[r.name] = r.value; keep(); if (r.name === "theme") tone(); else relay(); }));
  const grow = (d) => { const c = mem.set.size ?? (innerWidth < 735 ? 2 : 3); mem.set.size = Math.min(SIZES.length - 1, Math.max(0, c + d)); keep(); relay(); }; $("#less").addEventListener("click", () => grow(-1)); $("#more").addEventListener("click", () => grow(1));
  matchMedia("(prefers-color-scheme: dark)").addEventListener("change", tone);
  { const had = breaks(); setTimeout(() => { if (breaks() !== had) relay(); }, 2500); }   // Chrome приносит словарь не сразу

  /* ── начало ── */
  const start = () => { const h = at.get(decodeURIComponent(location.hash.slice(1))); if (h !== undefined) { history.replaceState(null, "", location.pathname + location.search); return { s: h }; } const p = mem.pos && at.get(mem.pos.s); return p === undefined || p === null ? { s: 0 } : { s: p, b: mem.pos.b, o: mem.pos.o }; };
  H.dataset.mode = H.dataset.mode || "paged"; H.dataset.font = H.dataset.font || "serif"; const p0 = start(); here = { s: p0.s, b: p0.b || 0, o: p0.o || 0 }; bars(true); tone(); box = innerWidth + (paged() ? "x" + innerHeight : ""); relay(); H.setAttribute("data-ready", ""); keepHere(); y0 = scrollY; book.focus({ preventScroll: true });
  addEventListener("hashchange", () => { const p = start(); go(p); }); addEventListener("pagehide", keepHere);
})();

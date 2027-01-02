/* Раздел о Храме Ведического Планетария: осмотр, сцены на прокрутке, вся хронология, счёт дней, просмотр снимков. */
(() => {
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches, ru = document.documentElement.lang.startsWith("ru"), loc = ru ? "ru" : "en-GB";

  /* осмотр: открытая строка ведёт кадр; открыта всегда не больше одной */
  const look = document.querySelector(".tv-look");
  if (look) {
    const rows = [...look.querySelectorAll("details")], shots = [...look.querySelectorAll(".tv-shot")], stage = look.querySelector(".tv-stage");
    const show = () => { const d = rows.find((x) => x.open), id = d ? d.dataset.part : ""; look.dataset.at = id; shots.forEach((x) => x.classList.toggle("on", (x.dataset.part || "") === id)); };
    rows.forEach((d) => d.addEventListener("toggle", () => { if (d.open) { rows.forEach((o) => { if (o !== d) o.open = false; }); const r = stage.getBoundingClientRect(), bar = 110; if (innerWidth < 1069 && r.bottom < bar + r.height * .55) scrollTo({ top: scrollY + r.top - bar, behavior: calm ? "auto" : "smooth" }); } show(); }));
  }

  /* сцены, которые стоят, пока страница едет: номер шага считается из положения сцены */
  const films = [...document.querySelectorAll("[data-steps]")].map((box) => ({ box, n: +box.dataset.steps, at: -1, sets: [...box.querySelectorAll("ol")].map((o) => [...o.children]).concat([[...box.querySelectorAll(".tv-film-pic > picture")]]).filter((s) => s.length) }));
  if (films.length) {
    let busy = false;
    const step = () => { busy = false; for (const f of films) { const r = f.box.getBoundingClientRect(); if (r.bottom < -400 || r.top > innerHeight + 400) continue; const i = Math.max(0, Math.min(f.n - 1, Math.floor((-r.top + innerHeight * .12) / ((r.height - innerHeight * .86) / f.n)))); if (i === f.at) continue; f.at = i; for (const s of f.sets) s.forEach((x, k) => { x.classList.toggle("on", k === i); x.classList.toggle("was", k < i); }); const l = f.box.querySelector(".tv-levels"); if (l) l.style.setProperty("--y", l.children[i].offsetTop + "px"); } };
    addEventListener("scroll", () => { if (!busy) { busy = true; requestAnimationFrame(step); } }, { passive: true }); addEventListener("resize", () => { films.forEach((f) => { f.at = -1; }); step(); }); step();
  }

  /* сколько дней до открытия */
  const left = document.querySelector("[data-until]");
  if (left) { const [y, m, d] = left.dataset.until.split("-").map(Number), now = new Date(), n = Math.round((Date.UTC(y, m - 1, d) - Date.UTC(now.getFullYear(), now.getMonth(), now.getDate())) / 864e5); if (n > 0) { const f = left.dataset.words.split("|"), w = ru ? f[n % 10 === 1 && n % 100 !== 11 ? 0 : n % 10 > 1 && n % 10 < 5 && (n % 100 < 12 || n % 100 > 14) ? 1 : 2] : f[n === 1 ? 0 : 1], s = left.querySelector("span"); left.querySelector("b").textContent = n; s.textContent = w + " " + s.dataset.rest; left.hidden = false; } }

  /* вся летопись и все слова: собрание приходит по нажатию; выбор по году или по тому, чьи слова; поиск идёт по всему собранию */
  const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;"), plain = (s) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/ё/g, "е").replace(/chakra/g, "cakra").replace(/kalash/g, "kalas");
  const say = (d, long) => { const [y, m, n] = d.split("-").map(Number), o = n ? { day: "numeric", month: "long" } : m ? { month: "long" } : null, t = o ? new Intl.DateTimeFormat(loc, { timeZone: "UTC", ...o }).format(Date.UTC(y, m - 1, n || 1)) : ""; return (t ? t[0].toUpperCase() + t.slice(1) + (long ? " " + y : "") : String(y)); };
  const to = (u) => `class="pl-src-go" href="${esc(u)}"${u.startsWith("/") ? "" : ' target="_blank" rel="noopener"'}`, quo = ru ? ["«", "»"] : ["“", "”"];
  document.querySelectorAll(".tv-full").forEach((full) => {
    const opens = [...full.querySelectorAll(".tv-open")], body = full.querySelector(".tv-full-in"), chips = full.querySelector(".tv-chips"), list = full.querySelector(".tv-list"), ask = full.querySelector("input"), kind = full.dataset.kind, years = kind === "years", by = full.dataset.by ? JSON.parse(full.dataset.by) : []; let all = [], key = "";
    const row = years
      ? (x, q) => `<li><p class="tv-day"><a ${to(x.u)}>${say(x.d, !!q)}</a></p><p>${esc(x.t)}</p></li>`
      : kind === "archive"
      ? (x, q) => `<li><p class="tv-day">${x.d ? say(x.d, true) : ""}</p><div>${q ? `<p class="tv-by-who">${esc(by[x.k])}</p>` : ""}<p><a ${to(x.u)}>${esc(x.t)}</a></p></div></li>`
      : (x, q) => `<li class="tv-line"><p class="tv-day">${x.d ? say(x.d, true) : ""}</p><div>${q ? `<p class="tv-by-who">${esc(by[x.k])}</p>` : ""}<blockquote>${x.q.map((s) => `<p>${ru && /[^.]\.$/.test(s) ? quo[0] + esc(s.slice(0, -1)) + quo[1] + "." : quo[0] + esc(s) + quo[1]}</p>`).join("")}</blockquote><p class="pl-ref">${x.s ? `<a class="pl-src-go pl-place" href="${esc(x.u)}" data-place="src-tv-said" data-i="${all.indexOf(x)}" aria-haspopup="dialog">${esc(x.s)}</a>` : `<a ${to(x.u)}>${x.r.split(" · ").map((s) => `<span>${esc(s)}</span>`).join("")}</a>`}</p></div></li>`;
    const draw = () => { const q = plain(ask.value.trim()), rows = all.filter((x) => q ? x.f.includes(q) : x.k === key); list.innerHTML = rows.length ? rows.map((x) => row(x, q)).join("") : `<li><p></p><p>${esc(full.dataset.none)}</p></li>`; chips.hidden = !!q; };
    opens.forEach((open) => open.addEventListener("click", async () => { opens.forEach((x) => { x.disabled = true; }); try { const raw = await (await fetch(full.dataset.src)).json(); all = years ? raw.map(([d, , t, s, u]) => ({ k: d.slice(0, 4), d, t, u, f: plain(d + " " + t + " " + s) })) : kind === "archive" ? raw.map(([k, d, t, u]) => ({ k, d, t, u, f: plain([by[k], d, t].join(" ")) })) : raw.map(([k, d, r, q, u, s]) => ({ k, d, r, q, u, s, f: plain([by[k], d, r, ...q].join(" ")) })); } catch { opens.forEach((x) => { x.disabled = false; }); return; }
      const ks = [...new Set(all.map((x) => x.k))]; key = years ? ks[0] : +(open.dataset.k ?? 3); chips.innerHTML = ks.map((k) => `<button type="button" data-k="${k}" aria-pressed="${k === key}">${years ? k : esc(by[k])}</button>`).join(""); (open.closest(".tv-kinds") ?? open).remove(); body.hidden = false; draw(); const on = chips.querySelector('[aria-pressed="true"]'); chips.scrollLeft = on.offsetLeft - chips.firstElementChild.offsetLeft; }));
    chips.addEventListener("click", (e) => { const b = e.target.closest("button"); if (!b) return; key = years ? b.dataset.k : +b.dataset.k; chips.querySelectorAll("button").forEach((x) => x.setAttribute("aria-pressed", x === b)); draw(); });
    ask.addEventListener("input", draw);
    /* подпись под словами: имя; полное название, место и ссылка в окне, одном на весь список */
    const sheet = full.querySelector("dialog"); if (sheet) list.addEventListener("click", (e) => { const a = e.target.closest("[data-i]"); if (!a) return; const x = all[+a.dataset.i], [name, ...more] = x.r.split(" · "), [h, p, go] = ["h3", ".pl-ept", ".pl-ref a"].map((s) => sheet.querySelector(s)), m = more.join(" · "); sheet.setAttribute("aria-label", name); h.textContent = name; p.textContent = [m && m[0].toUpperCase() + m.slice(1), x.d && !/\d{4}/.test(m) ? say(x.d, true) : ""].filter(Boolean).join(" · "); p.hidden = !p.textContent; const here = x.u.startsWith("/"); go.href = x.u; go.textContent = here ? sheet.dataset.shelf : new URL(x.u).hostname.replace(/^www\./, ""); if (here) { go.removeAttribute("target"); } else { go.target = "_blank"; go.rel = "noopener"; } });
  });

  /* просмотр снимков: вырастает из своей клетки, листается пальцем, приближается двумя, закрывается вниз */
  const grid = document.querySelector(".tv-grid"), raw = document.querySelector(".tv-shots"); if (!grid || !raw) return;
  const S = JSON.parse(raw.textContent), U = JSON.parse(grid.dataset.ui), base = grid.dataset.base, cells = [...grid.children];
  const ic = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
  let dlg, track, strip, info, count, at = 0, z = 1, px = 0, py = 0, slides = [];
  const fit = (s) => { const r = Math.min(innerWidth / s.w, innerHeight / s.h); return [s.w * r, s.h * r]; };
  const set = (s) => [640, 1440, s.w].filter((x, i, a) => x <= s.w && a.indexOf(x) === i).map((x) => `${base}/${s.id}-${x}.webp ${x}w`).join(", ");
  const make = () => {
    dlg = document.createElement("dialog"); dlg.className = "tv-view"; dlg.setAttribute("aria-label", document.querySelector("#photos h2").textContent);
    dlg.innerHTML = `<div class="vw-track"></div><div class="vw-top"><button type="button" class="vw-x" aria-label="${U.close}">${ic("M6 6l12 12M18 6L6 18")}</button><p></p><button type="button" class="vw-i" aria-label="${U.info}">${ic("M12 11v6M12 7.2v.1M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z")}</button></div><button type="button" class="vw-side vw-prev" aria-label="${U.prev}">${ic("M14.5 5L8 12l6.5 7")}</button><button type="button" class="vw-side vw-next" aria-label="${U.next}">${ic("M9.5 5L16 12l-6.5 7")}</button><div class="vw-strip">${S.map((s, i) => `<button type="button" data-i="${i}" aria-label="${i + 1}"><img src="${base}/${s.id}-sq.webp" alt="" loading="lazy" width="44" height="44"></button>`).join("")}</div><div class="vw-info"></div>`;
    document.body.append(dlg); track = dlg.querySelector(".vw-track"); strip = dlg.querySelector(".vw-strip"); info = dlg.querySelector(".vw-info"); count = dlg.querySelector(".vw-top p");
    dlg.querySelector(".vw-x").addEventListener("click", () => shut()); dlg.querySelector(".vw-i").addEventListener("click", () => dlg.classList.toggle("told"));
    dlg.querySelector(".vw-prev").addEventListener("click", () => turn(-1)); dlg.querySelector(".vw-next").addEventListener("click", () => turn(1));
    strip.addEventListener("click", (e) => { const b = e.target.closest("button"); if (b) go(+b.dataset.i); });
    dlg.addEventListener("cancel", (e) => { e.preventDefault(); shut(); });
    dlg.addEventListener("keydown", (e) => { if (e.key === "ArrowRight") turn(1); if (e.key === "ArrowLeft") turn(-1); });
    addEventListener("resize", () => dlg.open && lay()); hands();
  };
  const slide = (i) => { const s = S[i]; if (!s) return null; const el = document.createElement("div"), im = new Image(); el.className = "vw-slide"; el.dataset.i = i; im.alt = s.c; im.draggable = false; im.sizes = "100vw"; im.srcset = set(s); im.src = `${base}/${s.id}-640.webp`; im.style.backgroundImage = `url(${base}/${s.id}-sq.webp)`; el.append(im); track.append(el); return el; };
  const size = (el) => { const [w, h] = fit(S[el.dataset.i]), im = el.firstChild; im.style.width = w + "px"; im.style.height = h + "px"; im.style.margin = `${-h / 2}px 0 0 ${-w / 2}px`; };
  const lay = (dx = 0, slow = false) => { slides.forEach((el) => { const k = el.dataset.i - at; el.style.transition = slow && !calm ? "transform .36s cubic-bezier(.22,.8,.24,1)" : "none"; el.style.transform = `translate3d(${k * (innerWidth + 24) + dx}px,0,0)`; size(el); }); paint(); };
  const paint = (slow) => { const el = slides.find((x) => +x.dataset.i === at); if (!el) return; const im = el.firstChild; im.style.transition = slow && !calm ? "transform .34s cubic-bezier(.22,.8,.24,1)" : "none"; im.style.transform = `translate3d(${px}px,${py}px,0) scale(${z})`; };
  const fill = () => { const want = [at - 1, at, at + 1].filter((i) => S[i]); slides = slides.filter((el) => want.includes(+el.dataset.i) || (el.remove(), false)); want.forEach((i) => { if (!slides.some((el) => +el.dataset.i === i)) slides.push(slide(i)); }); };
  const mark = (slow) => { const s = S[at]; count.textContent = s.d ? new Intl.DateTimeFormat(loc, { timeZone: "UTC", year: "numeric", ...(s.d.length > 4 ? { month: "long" } : {}), ...(s.d.length > 7 ? { day: "numeric" } : {}) }).format(new Date(s.d.length > 7 ? s.d : s.d.length > 4 ? s.d + "-01" : s.d + "-01-01")).replace(/\s?г\.$/, "") : ""; count.hidden = !s.d;
    const host = new URL(s.s).hostname.replace(/^www\./, ""); info.innerHTML = ""; const h = document.createElement("h3"), dl = document.createElement("dl"); h.textContent = s.c; const row = (t, v, u) => { if (!v) return; const d = document.createElement("div"), a = document.createElement("dt"), b = document.createElement("dd"); a.textContent = t; if (u) { const l = document.createElement("a"); l.href = u; l.target = "_blank"; l.rel = "noopener"; l.className = "pl-src-go"; l.textContent = v; b.append(l); } else b.textContent = v; d.append(a, b); dl.append(d); }; row(U.author, s.a); row(U.rights, s.r, s.u); row(U.source, host, s.s); info.append(h, dl);
    [...strip.children].forEach((b, i) => (i === at ? b.setAttribute("aria-current", "true") : b.removeAttribute("aria-current"))); const b = strip.children[at]; strip.scrollTo({ left: b.offsetLeft + 22 - innerWidth / 2, behavior: slow && !calm ? "smooth" : "auto" }); };
  const go = (i) => { z = 1; px = py = 0; paint(); at = i; fill(); lay(); mark(true); };
  const turn = (k) => { if (!S[at + k]) return lay(0, true); z = 1; px = py = 0; paint(true); at += k; fill(); slides.forEach((el) => { if (+el.dataset.i === at + k) { el.style.transition = "none"; el.style.transform = `translate3d(${k * 2 * (innerWidth + 24)}px,0,0)`; } }); requestAnimationFrame(() => lay(0, true)); mark(true); };
  const cellBox = () => cells[at].getBoundingClientRect();
  const grow = (i) => { if (!dlg) make(); at = i; z = 1; px = py = 0; slides.forEach((x) => x.remove()); slides = []; dlg.classList.remove("told", "bare"); dlg.showModal(); document.documentElement.style.overflow = "hidden"; fill(); lay(); mark();
    if (calm) return; const c = cellBox(), im = slides.find((x) => +x.dataset.i === at).firstChild, [w, h] = fit(S[at]), k = Math.max(c.width / w, c.height / h);
    im.animate([{ transform: `translate3d(${c.left + c.width / 2 - innerWidth / 2}px,${c.top + c.height / 2 - innerHeight / 2}px,0) scale(${k})`, clipPath: `inset(${Math.max(0, (h - c.height / k) / 2)}px ${Math.max(0, (w - c.width / k) / 2)}px)` }, { transform: "none", clipPath: "inset(0)" }], { duration: 380, easing: "cubic-bezier(.22,.8,.24,1)" }); dlg.animate([{ backgroundColor: "rgba(0,0,0,0)" }, { backgroundColor: "#000" }], { duration: 300 }); };
  const shut = () => { dlg.classList.remove("told"); dlg.classList.add("bare"); const c0 = cells[at], end = () => { dlg.close(); document.documentElement.style.overflow = ""; c0.focus({ preventScroll: true }); dlg.style.backgroundColor = ""; }; let c = cellBox(); if (c.bottom < 60 || c.top > innerHeight - 20) { c0.scrollIntoView({ block: "center", behavior: "instant" }); c = cellBox(); } if (calm) return end();
    const im = slides.find((x) => +x.dataset.i === at).firstChild, [w, h] = fit(S[at]), k = Math.max(c.width / w, c.height / h), was = im.style.transform || "none"; z = 1; px = py = 0;
    dlg.animate([{}, { backgroundColor: "rgba(0,0,0,0)" }], { duration: 300, fill: "forwards" }).onfinish = (e) => { end(); e.target.cancel(); a.cancel(); };
    const a = im.animate([{ transform: was, clipPath: "inset(0)" }, { transform: `translate3d(${c.left + c.width / 2 - innerWidth / 2}px,${c.top + c.height / 2 - innerHeight / 2}px,0) scale(${k})`, clipPath: `inset(${Math.max(0, (h - c.height / k) / 2)}px ${Math.max(0, (w - c.width / k) / 2)}px)` }], { duration: 300, easing: "cubic-bezier(.4,0,.2,1)", fill: "forwards" }); };
  const hold = () => { const [w, h] = fit(S[at]), mx = Math.max(0, (w * z - innerWidth) / 2), my = Math.max(0, (h * z - innerHeight) / 2); px = Math.max(-mx, Math.min(mx, px)); py = Math.max(-my, Math.min(my, py)); };
  const zoomAt = (x, y, to) => { const cx = x - innerWidth / 2, cy = y - innerHeight / 2; px = cx - (cx - px) * (to / z); py = cy - (cy - py) * (to / z); z = to; };
  const hands = () => {
    const on = new Map(); let from = null, kind = "", tap = 0, late = 0;
    track.addEventListener("pointerdown", (e) => { track.setPointerCapture(e.pointerId); on.set(e.pointerId, [e.clientX, e.clientY]); const p = [...on.values()]; from = on.size === 2 ? { d: Math.hypot(p[0][0] - p[1][0], p[0][1] - p[1][1]), z, px, py } : { x: e.clientX, y: e.clientY, px, py, t: e.timeStamp }; kind = on.size === 2 ? "pinch" : ""; });
    track.addEventListener("pointermove", (e) => { if (!on.has(e.pointerId) || !from) return; on.set(e.pointerId, [e.clientX, e.clientY]); const p = [...on.values()];
      if (kind === "pinch") { if (p.length < 2) return; const d = Math.hypot(p[0][0] - p[1][0], p[0][1] - p[1][1]), to = Math.max(.7, Math.min(5, from.z * d / from.d)); zoomAt((p[0][0] + p[1][0]) / 2, (p[0][1] + p[1][1]) / 2, to); return paint(); }
      const dx = e.clientX - from.x, dy = e.clientY - from.y; if (!kind && Math.hypot(dx, dy) > 8) kind = z > 1.02 ? "pan" : Math.abs(dx) > Math.abs(dy) ? "swipe" : dy > 0 ? "pull" : "up";
      if (kind === "pan") { px = from.px + dx; py = from.py + dy; paint(); } else if (kind === "swipe") lay(S[at - Math.sign(dx)] ? dx : dx * .3); else if (kind === "pull") { const el = slides.find((x) => +x.dataset.i === at).firstChild; el.style.transform = `translate3d(${dx}px,${dy}px,0) scale(${1 - Math.min(.35, dy / 900)})`; dlg.style.backgroundColor = `rgba(0,0,0,${1 - Math.min(.8, dy / 400)})`; dlg.classList.add("bare"); } });
    const up = (e) => { if (!on.delete(e.pointerId) || !from) return; if (kind === "pinch") { if (z < 1) { z = 1; px = py = 0; } hold(); paint(true); from = null; if (!on.size) kind = ""; return; }
      const dx = e.clientX - from.x, dy = e.clientY - from.y, v = dx / Math.max(1, e.timeStamp - from.t);
      if (kind === "swipe") { Math.abs(dx) > innerWidth * .28 || Math.abs(v) > .4 ? turn(dx < 0 ? 1 : -1) : lay(0, true); } else if (kind === "pan") { hold(); paint(true); } else if (kind === "pull") { if (dy > 110) shut(); else { dlg.style.backgroundColor = ""; dlg.classList.remove("bare"); paint(true); } } else if (kind === "up") dlg.classList.add("told");
      else if (e.type === "pointerup") { if (dlg.classList.contains("told")) dlg.classList.remove("told"); else if (e.timeStamp - tap < 300) { clearTimeout(late); tap = 0; if (z > 1.02) { z = 1; px = py = 0; } else { zoomAt(e.clientX, e.clientY, 2.6); hold(); } paint(true); } else { tap = e.timeStamp; late = setTimeout(() => dlg.classList.toggle("bare"), 280); } }
      kind = ""; from = null; };
    track.addEventListener("pointerup", up); track.addEventListener("pointercancel", up);
    track.addEventListener("wheel", (e) => { e.preventDefault(); if (e.ctrlKey) { zoomAt(e.clientX, e.clientY, Math.max(1, Math.min(5, z * Math.exp(-e.deltaY / 120)))); if (z <= 1) px = py = 0; hold(); paint(); } else if (z > 1) { px -= e.deltaX; py -= e.deltaY; hold(); paint(); } else if (Math.abs(e.deltaX) > 30 && e.timeStamp > late) { late = e.timeStamp + 500; turn(e.deltaX > 0 ? 1 : -1); } }, { passive: false });
  };
  grid.addEventListener("click", (e) => { const b = e.target.closest("button"); if (b) grow(+b.dataset.i); });
})();

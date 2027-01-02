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
})();

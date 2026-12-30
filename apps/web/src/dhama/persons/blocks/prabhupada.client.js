/* Фильм: полное качество тем, чей экран и браузер его берут; на iPhone сразу во весь экран. Окно открывает persona.client.js. */
(() => {
  const go = [...document.querySelectorAll("a[data-best]")], v = document.querySelector("dialog video"); if (!go.length || !v) return;
  const plain = new Map(go.map((a) => [a.dataset.best, a.dataset.film])), lean = navigator.connection && navigator.connection.saveData, times = new Map(); let now = "";
  if (!lean && Math.max(screen.width, screen.height) * devicePixelRatio > 1400 && v.canPlayType('video/mp4; codecs="hvc1.2.4.L120.90, mp4a.40.2"')) go.forEach((a) => { a.dataset.film = a.dataset.best; });
  if (matchMedia("(max-width: 734px)").matches) { v.removeAttribute("playsinline"); v.addEventListener("webkitendfullscreen", () => v.closest("dialog").close()); }
  /* закрыли на середине: в следующий раз фильм продолжится с того же места */
  v.addEventListener("loadedmetadata", () => { now = new URL(v.src).pathname; const t = times.get(now) || 0; if (t > 5 && t < v.duration - 20) v.currentTime = t; });
  v.addEventListener("timeupdate", () => { if (v.currentTime > 0) times.set(now, v.currentTime); });
  v.addEventListener("error", () => { const f = v.src && plain.get(new URL(v.src).pathname); if (f) { go.forEach((a) => { a.dataset.film = f; }); v.src = f; v.play().catch(() => {}); } });
})();
/* Ряд частей: кружки двигают его на карточки, на краю гаснут; всё видно сразу, кружков нет. */
(() => {
  const box = document.querySelector(".sp-parts"); if (!box) return;
  const row = box.querySelector("ol"), ways = box.querySelector(".sp-ways"), btn = [...ways.children], calm = matchMedia("(prefers-reduced-motion: reduce)");
  const look = () => { const far = row.scrollWidth - row.clientWidth; ways.hidden = far < 8; btn[0].disabled = row.scrollLeft < 4; btn[1].disabled = row.scrollLeft > far - 4; };
  btn.forEach((b) => b.addEventListener("click", () => { const one = row.children[0].offsetWidth + 20; row.scrollBy({ left: b.dataset.way * Math.max(1, Math.floor(row.clientWidth / one) - 1) * one, behavior: calm.matches ? "auto" : "smooth" }); }));
  row.addEventListener("scroll", look, { passive: true }); addEventListener("resize", look); look();
})();
/* Вся жизнь Шрилы Прабхупады по дням: год, месяц, день и поиск. Данные приходят одним файлом, когда человек подошёл к хронологии. */
(() => {
  const box = document.querySelector(".lf"); if (!box) return;
  const $ = (s) => box.querySelector(s), ru = document.documentElement.lang.startsWith("ru"), say = JSON.parse(box.dataset.say), loc = ru ? "ru" : "en-US", calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const pick = $(".lf-year"), range = $(".lf-wave input"), hits = $(".lf-hits"), field = $(".lf-ask input"), clear = $(".lf-ask button"), bars = [...box.querySelectorAll(".lf-wave rect")];
  const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;"), glue = (s) => esc(s).replace(/(^|[\s«(])(?!(?:же|ли|бы) )([А-Яа-яёЁ]{1,2}|для|при|под|the|a|of|to|in|at)(?= )/g, "$1$2\u2063").replace(/\u2063 /g, "\u00a0"), num = (n) => n.toLocaleString(loc);
  const fmt = (o) => { const f = new Intl.DateTimeFormat(loc, { timeZone: "UTC", ...o }); return (d) => { const [y, m, n] = d.split("-").map(Number); return f.format(Date.UTC(y, (m || 1) - 1, n || 1)); }; };
  const dayOf = fmt({ day: "numeric", month: "long" }), monthOf = fmt({ month: "long" }), cap = (s) => s[0].toUpperCase() + s.slice(1);
  const part = (d) => (d.length > 7 ? dayOf(d) : d.length > 4 ? monthOf(d) : d);
  /* «13 августа», «13–19 августа», «около мая», «октябрь 1965 – январь 1966»: год пишется, только когда он другой */
  const when = (x, y) => { const [d, to, about] = x; let s = part(d);
    if (to) { const ty = to.slice(0, 4); if (d.length > 7 && to.length > 7 && d.slice(0, 7) === to.slice(0, 7)) s = ru ? `${+d.slice(8)}–${part(to)}` : `${part(d)}–${+to.slice(8)}`; else s = `${s} – ${part(to)}${ty !== d.slice(0, 4) && to.length > 4 ? ` ${ty}` : ""}`; }
    if (d.length === 4) s = s.replace(" – ", "–");
    if (about && ru && d.length === 7) s = [d, to].filter((x) => x && x.length === 7).map((x) => dayOf(x + "-01").replace(/^\d+\s/, "")).join(" – ");   // «около января», «около июля – августа»
    return cap(about ? `${say.about} ${s}` : s); };
  const word = (n, a) => { const t = n % 100, o = n % 10; return ru ? a[o === 1 && t !== 11 ? 0 : o > 1 && o < 5 && (t < 12 || t > 14) ? 1 : 2] : a[n === 1 ? 0 : 1]; };
  const NAMES = ru ? { e: ["событие", "события", "событий"], r: ["запись", "записи", "записей"], l: ["письмо", "письма", "писем"], i: ["посвящение", "посвящения", "посвящений"] } : { e: ["event", "events"], r: ["recording", "recordings"], l: ["letter", "letters"], i: ["initiation", "initiations"] };
  let D = null, years = [], year = 0, month = null;
  const load = () => (load.p ??= fetch(box.dataset.life).then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); }).then((d) => { D = d; years = Object.keys(d.y).map(Number); return d; }).catch((e) => { load.p = null; pick.innerHTML = `<p class="lf-sum">${esc(say.fail)}</p>`; throw e; }));
  const place = (i) => (i < 0 ? "" : D.places[i].replace(/, (?=\d+$)/, ",\u00a0"));

  const row = (x) => { const [d, , , at, e, r, l, n] = x, spots = [...e.map((f) => f[2]), ...r.map((f) => f[1])].filter((i) => i >= 0), here = spots.sort((a, b) => spots.filter((i) => i === b).length - spots.filter((i) => i === a).length)[0] ?? at, main = place(here), one = (i) => i < 0 || i === here;
    const extra = []; if (r.length) extra.push(`${say.rec}: ${r.map((f) => glue(f[0]) + (one(f[1]) ? "" : ` (${esc(place(f[1]))})`)).join("; ")}.`); if (l) extra.push(`${say.lets}: ${l}.`); if (n) extra.push(`${say.ini}: ${n}.`);
    return `<li data-d="${d}${x[1] ? "/" + x[1] : ""}"><time datetime="${d}">${esc(when(x))}${main ? `<small>${esc(main)}</small>` : ""}</time><div>${e.map((f) => `<p${f[0] === 1 ? ' class="big1"' : ""}>${glue(f[1])}${one(f[2]) ? "" : `<small>${esc(place(f[2]))}</small>`}</p>`).join("")}${extra.map((t) => `<p class="lf-rec">${t}</p>`).join("")}</div></li>`; };
  const ARROW = (d) => `<svg viewBox="0 0 20 20" aria-hidden="true"><path d="${d}" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
  const monthsOf = (y) => [...new Set(D.y[y].map((x) => x[0].slice(5, 7)))].sort();   // «» — записи, у которых известен только год
  const days = () => { const list = D.y[year], ms = monthsOf(year), big = list.length > 45, show = big ? list.filter((x) => x[0].slice(5, 7) === month) : list, after = big ? ms[ms.indexOf(month) + 1] : undefined;
    return `<ol class="lf-days">${show.map(row).join("")}</ol>${after ? `<p class="lf-next"><button type="button" class="pill quiet" data-m="${after}" data-go>${say.on}: ${monthOf(`${year}-${after}`)}</button></p>` : years.indexOf(year) < years.length - 1 ? `<p class="lf-next"><button type="button" class="pill quiet" data-y="${years[years.indexOf(year) + 1]}" data-go>${say.on}: ${years[years.indexOf(year) + 1]}</button></p>` : ""}`; };
  const draw = () => { const list = D.y[year], sum = { e: 0, r: 0, l: 0, i: 0 }; list.forEach((x) => { sum.e += x[4].length; sum.r += x[5].length; sum.l += x[6]; sum.i += x[7]; });
    const i = years.indexOf(year), main = list.flatMap((x) => x[4].filter((f) => f[0] === 1).map((f) => `<li><i>${esc(x[0].length > 4 || x[1] ? when(x) : year + "")}</i><span>${glue(f[1])}</span></li>`)), ms = monthsOf(year), big = list.length > 45;
    pick.innerHTML = `<div class="lf-head"><button type="button" data-y="${years[i - 1] ?? ""}" aria-label="${esc(say.prev)}"${i ? "" : " disabled"}>${ARROW("M12.5 4.5L7 10l5.5 5.5")}</button><h3>${year}</h3><button type="button" data-y="${years[i + 1] ?? ""}" aria-label="${esc(say.next)}"${i < years.length - 1 ? "" : " disabled"}>${ARROW("M7.5 4.5L13 10l-5.5 5.5")}</button></div><p class="lf-sum">${Object.entries(sum).filter((x) => x[1]).map(([k, n]) => `${num(n)}\u00a0${word(n, NAMES[k])}`).join(" · ")}</p>${main.length && big ? `<ul class="lf-main">${main.join("")}</ul>` : ""}${big ? `<div class="lf-months">${ms.map((m) => `<button type="button" data-m="${m}"${m === month ? ' aria-current="true"' : ""}>${m ? cap(monthOf(`${year}-${m}`)) : esc(say.whole)}</button>`).join("")}</div>` : ""}<div class="lf-list">${days()}</div>`;
    bars.forEach((b) => b.classList.toggle("on", +b.dataset.y === year)); range.value = year; range.setAttribute("aria-valuetext", year); const strip = $(".lf-months"), on = strip?.querySelector("[aria-current]"); if (on) strip.scrollLeft = on.offsetLeft - strip.clientWidth / 2 + on.offsetWidth / 2; };
  const near = (y) => years.reduce((a, b) => (Math.abs(b - y) < Math.abs(a - y) ? b : a));
  const first = (y) => { const m = monthsOf(y); return m[0] === "" && m.length > 1 ? m[1] : m[0]; };
  const open = async (y, m) => { await load(); year = near(+y); month = m ?? first(year); draw(); };
  const to = (el, gap = 96) => el && scrollTo({ top: el.getBoundingClientRect().top + scrollY - gap, behavior: calm ? "auto" : "smooth" });

  range.addEventListener("input", () => { if (D && near(+range.value) !== year) open(range.value); });
  box.addEventListener("click", async (e) => { const b = e.target.closest("button"); if (!b) return;
    if (b.dataset.y) { await open(b.dataset.y); if ("go" in b.dataset) to(pick, 70); }
    else if (b.dataset.m !== undefined) { month = b.dataset.m; $(".lf-list").innerHTML = days(); box.querySelectorAll(".lf-months button").forEach((x) => x.toggleAttribute("aria-current", x.dataset.m === month)); const strip = $(".lf-months"), on = strip.querySelector("[aria-current]"); strip.scrollTo({ left: on.offsetLeft - strip.clientWidth / 2 + on.offsetWidth / 2, behavior: calm ? "auto" : "smooth" }); if ("go" in b.dataset || strip.getBoundingClientRect().top < 4) to($(".lf-list"), strip.offsetHeight); }
    else if (b.dataset.hit) { const [y, i] = b.dataset.hit.split(":"), x = D.y[y][i]; field.value = ""; ask(); await open(y, x[0].slice(5, 7)); const li = [...box.querySelectorAll(".lf-days > li")].find((n) => n.dataset.d === x[0] + (x[1] ? "/" + x[1] : "")); if (li) { li.classList.add("hit"); scrollTo({ top: li.getBoundingClientRect().top + scrollY - 190, behavior: "instant" }); } } });

  /* ── поиск: русское и латинское написание, с диакритикой и без ── */
  const flat = (s) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/ё/g, "е").replace(/[’'“”«»()]/g, "").replace(/-/g, " ");
  let index = null, found = [], shown = 40;
  const prepare = () => { index ??= years.flatMap((y) => D.y[y].flatMap((x, i) => { const t = flat(`${when(x)} ${y}`); return [...x[4].map((f) => [f[1], place(f[2]), f[0]]), ...x[5].map((f) => [f[0], place(f[1]), 3])].map(([s, p, k]) => [y, i, s, p, k, ` ${flat(s)} ${flat(p)} ${t}`]); })); };
  const list = () => { hits.innerHTML = `<p role="status">${found.length ? `${say.found}: ${num(found.length)}` : esc(say.none)}</p><ul>${found.slice(0, shown).map(([y, i, s, p]) => `<li><button type="button" data-hit="${y}:${i}"><i>${esc(when(D.y[y][i]))}${D.y[y][i][0].length > 4 ? `${!ru && D.y[y][i][0].length > 7 ? "," : ""} ${y}` : ""}${p ? ` · ${esc(p)}` : ""}</i><span>${glue(s)}</span></button></li>`).join("")}</ul>${found.length > shown ? `<button type="button" class="pill quiet more">${esc(say.more)}</button>` : ""}`; const m = hits.querySelector(".more"); if (m) m.addEventListener("click", (e) => { e.stopPropagation(); shown += 80; list(); }); };
  const ask = async () => { const v = field.value.trim(); clear.hidden = !v; box.classList.toggle("asking", v.length > 1); hits.hidden = v.length < 2; if (v.length < 2) { hits.innerHTML = ""; return; } await load(); if (v !== field.value.trim()) return; prepare(); shown = 40;
    /* русские окончания не мешают: у длинного слова сверяется начало */
    const ws = flat(v).split(/[\s,.]+/).filter(Boolean).map((x) => (/[а-я]{6,}/.test(x) ? x.slice(0, -2) : /[а-я]{5}/.test(x) ? x.slice(0, -1) : x)); found = index.filter((r) => ws.every((x) => r[5].includes(" " + x))).sort((a, b) => (a[4] === 1 ? 0 : 1) - (b[4] === 1 ? 0 : 1) || a[0] - b[0] || a[1] - b[1]); list(); };
  let wait = 0; field.addEventListener("input", () => { clearTimeout(wait); wait = setTimeout(ask, 120); }); clear.addEventListener("click", (e) => { e.stopPropagation(); field.value = ""; ask(); field.focus(); });
  $(".lf-ask").addEventListener("submit", (e) => { e.preventDefault(); field.blur(); ask(); });

  /* адрес может вести прямо в год: #1966 */
  const from = () => { const h = location.hash.slice(1); if (/^(18|19)\d\d$/.test(h)) open(h).then(() => scrollTo({ top: box.getBoundingClientRect().top + scrollY - 70, behavior: "instant" })).catch(() => {}); };
  pick.innerHTML = `<p class="lf-sum">${esc(say.wait)}</p>`; bars.forEach((b) => b.classList.toggle("on", b.dataset.y === "1965"));
  new IntersectionObserver((es, o) => { if (es.some((e) => e.isIntersecting)) { o.disconnect(); if (!year) open(1965, "08").catch(() => {}); } }, { rootMargin: "120% 0px" }).observe(box);
  from(); addEventListener("hashchange", from);
})();

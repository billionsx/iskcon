/* Поиск по всему сайту: запрос, вкладки, уточнения и окно связей. Всё состояние стоит в адресе, поэтому «Назад» и ссылка другу работают сами. */
(() => {
  const $ = (s) => document.querySelector(s), W = JSON.parse($("#words").textContent), U = W.u, ru = W.l === "ru", root = document.documentElement, calm = matchMedia("(prefers-reduced-motion: reduce)");
  const q = $("#q"), clear = $("#clear"), bar = $("#bar"), tabs = $("#tabs"), filters = $("#filters"), found = $("#found"), say = $("#say"), out = $("#out"), start = $("#start"), win = $("#win"), winIn = $("#win-in"), pick = $("#pick"), pickIn = $("#pick-in");
  const esc = (s) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;"), num = (n) => (ru ? String(n).replace(/\B(?=(\d{3})+$)/g, "\u00a0") : n.toLocaleString("en-US"));
  const PAGE = ["q", "tab", "at", "who", "from", "to", "dhama", "work", "sort", "how"], FILTER = ["at", "who", "from", "to", "dhama", "work"], KEY = /^[a-z]+:[\w.-]{1,110}$/;
  /* эти находки открываются сразу: сама страница и есть то, что ищут; остальные показывают окно связей */
  const DIRECT = new Set(["book", "work", "song", "text", "audio", "video", "page", "recipe", "center"]);

  /* ── адрес ── */
  const read = () => { const p = new URLSearchParams(location.search), s = {}; for (const k of PAGE) { const v = p.get(k); if (v) s[k] = v; } return s; };
  const urlOf = (s, hash = "") => { const p = new URLSearchParams(); for (const k of PAGE) if (s[k]) p.set(k, s[k]); const t = p.toString().replace(/%3A/g, ":"); return W.base + (t ? "?" + t : "") + (hash ? "#" + hash : ""); };
  const key = () => { let h; try { h = decodeURIComponent(location.hash.slice(1)); } catch { return ""; } return KEY.test(h) ? h : ""; };
  let S = read(), seq = 0;

  /* ── данные ── */
  const memory = new Map();
  const load = (path, p = {}) => {
    const t = new URLSearchParams({ ...p, l: W.l }); for (const [k, v] of [...t]) if (v === "") t.delete(k); const url = "/api/find" + path + "?" + t; let r = memory.get(url);
    if (!r) { r = fetch(url).then((x) => { if (!x.ok) throw new Error(String(x.status)); return x.json(); }); r.catch(() => memory.delete(url)); memory.set(url, r); if (memory.size > 80) memory.delete(memory.keys().next().value); } return r;
  };
  const ask = (s, more) => { const p = {}; for (const k of ["q", "at", "who", "from", "to", "dhama", "sort", "how"]) if (s[k]) p[k] = s[k]; if (s.tab) p.tab = s.tab; return load("", { ...p, ...more }); };
  const books = (s, skip) => (s.q && !["at", "who", "from", "to", "dhama"].some((k) => s[k]) && (!s.tab || s.tab === "verse") ? load("/books", { q: s.q, ...(s.work ? { work: s.work } : {}), ...(skip ? { skip } : {}) }) : Promise.resolve(null));

  /* ── находка ── */
  const lit = (t, m) => { if (!m?.length) return esc(t); let o = "", p = 0; for (const [a, b] of m) { if (a < p) continue; o += esc(t.slice(p, a)) + "<mark>" + esc(t.slice(a, b)) + "</mark>"; p = b; } return o + esc(t.slice(p)); };
  const date = (d) => { const [y, m, k] = d.split("-").map(Number); return m ? new Date(Date.UTC(y, m - 1, k || 1)).toLocaleDateString(ru ? "ru-RU" : "en-US", { timeZone: "UTC", year: "numeric", month: "long", ...(k ? { day: "numeric" } : {}) }).replace(/ г\.$/, " года") : String(y); };
  const row = (h, kind) => {
    const go = h.href && DIRECT.has(h.kind), sub = [kind && esc(W.kinds[h.kind]), h.note && esc(/^\d{4}(-\d\d){0,2}$/.test(h.note) ? date(h.note) : h.note), h.s && lit(h.s, h.sm)].filter(Boolean).join(" · ");
    return `<li><a class="go" href="${go ? esc(h.href) : "#" + esc(h.k)}"><span class="tx"><b>${lit(h.t, h.tm)}</b>${sub ? `<span>${sub}</span>` : ""}${h.x ? `<span class="x">${lit(h.x, h.xm)}</span>` : ""}</span>${h.img ? `<img src="${esc(h.img)}" alt="" loading="lazy" decoding="async">` : ""}</a>${go ? `<a class="ties" href="#${esc(h.k)}" aria-label="${esc(U.ties + ": " + h.t)}">${W.icon.ties}</a>` : ""}</li>`;
  };
  const shot = (h) => `<li><a href="#${esc(h.k)}" aria-label="${esc([h.t, h.s].filter(Boolean).join(". "))}"><img src="${esc(h.img)}" alt="" loading="lazy" decoding="async"></a></li>`;
  /* строка не рвётся внутри «Ади-лила» и между словом и числом: пробел перед числом неразрывный, у дефиса стоит соединитель. Длина отметок поиска меняется, поэтому только для заголовков без отметок */
  const whole = (t) => t.replace(/ (?=\d)/g, "\u00a0").replace(/([^\s-]{1,12})-(?=[^\s-]{1,8}(?:\s|,|$))/g, "$1\u2060-\u2060");
  const spot = (h) => `<li><a class="go" href="${esc(h.href)}"><span class="tx"><b>${esc(whole(h.t))}</b>${h.s ? `<span>${esc(whole(h.s))}</span>` : ""}<span class="x">${lit(h.x, h.xm)}</span></span></a></li>`;
  const MIXED = new Set(["text", "more", "book", "place"]);
  const list = (tab, hits) => (tab === "photo" ? `<ul class="shots">${hits.map(shot).join("")}</ul>` : `<ul class="rows">${hits.map(tab === "verse" ? spot : (h) => row(h, MIXED.has(tab))).join("")}</ul>`);
  const nameOf = (tab) => W.tabs.find(([t]) => t === tab)?.[1] ?? "";

  /* ── вкладки и уточнения ── */
  const keep = (x) => { const c = tabs.querySelector("[aria-current]"); if (c) tabs.scrollTo({ left: c.offsetLeft - (tabs.clientWidth - c.offsetWidth) / 2, behavior: x ? "instant" : "auto" }); };
  const drawTabs = (d, b) => {
    const n = { ...d?.tabs }; if (b) n.verse = b.total; const sum = Object.values(n).reduce((x, y) => x + y, 0), one = (t, label, c) => `<a href="${esc(urlOf({ ...S, tab: t, work: t === "verse" ? S.work : "", sort: "" }))}" data-tab="${t}"${(S.tab ?? "") === t ? ' aria-current="true"' : ""}>${esc(label)}${c === undefined ? "" : ` <span>${num(c)}</span>`}</a>`;
    tabs.innerHTML = one("", U.all, S.q || FILTER.some((k) => S[k]) ? sum : undefined) + W.tabs.filter(([t]) => n[t] || S.tab === t).map(([t, label]) => one(t, label, n[t] ?? 0)).join(""); keep(true);
  };
  const named = {};
  const drawFilters = (d, b) => {
    if (d?.at) named[S.at] = d.at; if (d?.who) named[S.who] = d.who; if (d?.how) named[S.how] = d.how; if (b?.books) for (const [id, t] of b.books) named[id] = t;
    const chip = (k, label, value) => (value ? `<span class="chip on"><button type="button" data-pick="${k}">${esc(value)}</button><button type="button" data-drop="${k}" aria-label="${esc(U.drop + ": " + value)}">${W.icon.cross}</button></span>` : `<span class="chip"><button type="button" data-pick="${k}">${esc(label)}${W.icon.down}</button></span>`);
    const years = S.from || S.to ? (S.from === S.to ? S.from : [S.from, S.to].map((x) => x || "…").join("–")) : "";
    filters.innerHTML = S.tab === "verse" ? chip("work", U.book, S.work && (named[S.work] || S.work)) : chip("at", U.place, S.at && (named[S.at] || "…")) + chip("who", U.person, S.who && (named[S.who] || "…")) + (S.how && named[S.how] ? `<span class="chip on"><button type="button" data-drop="how">${esc(named[S.how])}</button><button type="button" data-drop="how" aria-label="${esc(U.drop + ": " + named[S.how])}">${W.icon.cross}</button></span>` : "") + chip("years", U.years, years) + `<span class="chip${S.dhama ? " on" : ""}"><button type="button" data-dhama aria-pressed="${!!S.dhama}">${esc(U.dhama)}</button></span>` + (S.tab && S.q && S.tab !== "verse" ? `<span class="chip"><button type="button" data-sort>${esc(S.sort === "date" ? U.byDate : U.byName)}${W.icon.down}</button></span>` : "");
  };

  /* ── находки ── */
  let last = null, lastBooks = null;
  const best = (h) => `<article class="best" data-best="${esc(h.k)}"><a class="best-go" href="${h.href && DIRECT.has(h.kind) ? esc(h.href) : "#" + esc(h.k)}">${h.img ? `<img src="${esc(h.img)}" alt="">` : ""}<span class="tx"><i>${esc(W.kinds[h.kind])}</i><b>${esc(h.t)}</b></span>${h.s ? `<span>${esc(h.s)}</span>` : ""}</a><ul class="links"></ul></article>`;
  const filterLink = (k, kind, g) => urlOf({ [kind === "place" ? "at" : "who"]: k, tab: g.tab, how: g.how });
  const ties = async (h) => { const at = out.querySelector(".best .links"); try { const c = await load("/card", { k: h.k }); if (!at?.isConnected || c.missing) return; at.innerHTML = c.groups.filter((g) => g.tab && g.n > 1).sort((a, b) => b.n - a.n).slice(0, 7).map((g) => `<li><a href="${esc(filterLink(h.k, h.kind, g))}">${esc(g.t)} <span>${num(g.n)}</span></a></li>`).join("") + `<li><a href="#${esc(h.k)}">${esc(U.ties)}</a></li>`; } catch { /* карточка остаётся без ссылок */ } };
  const section = (tab, n, hits, skipFirst) => { const v = skipFirst ? hits.slice(1) : hits; return v.length ? `<section data-s="${tab}"><header><h2>${esc(nameOf(tab))}</h2>${n > hits.length ? `<a href="${esc(urlOf({ ...S, tab, sort: "" }))}">${esc(U.seeAll)} ${num(n)}</a>` : ""}</header>${list(tab, v)}</section>` : ""; };
  const nothing = () => `<div class="none"><h2>${esc(FILTER.some((k) => S[k]) ? U.noneFilters : U.none)}</h2>${FILTER.some((k) => S[k]) ? `<a class="pill" href="${esc(urlOf({ q: S.q, tab: S.tab }))}">${esc(U.dropAll)}</a>` : ""}</div>`;
  const draw = () => {
    const d = last, b = lastBooks; drawTabs(d, b); drawFilters(d, b); const total = (d?.total ?? 0) + (b?.total ?? 0);
    say.textContent = d?.close ? U.near : d?.any && !b?.total ? U.any : ""; say.hidden = !say.textContent;
    if (S.tab === "verse") { out.innerHTML = b?.hits.length ? list("verse", b.hits) + more(b.hits.length, b.total) : !S.q ? "" : b ? nothing() : ""; return; }
    if (S.tab) { out.innerHTML = d.hits?.length ? list(S.tab, d.hits) + more(d.hits.length, d.tabs[S.tab] ?? 0) : nothing(); return; }
    const gs = d?.groups ?? [], exact = b?.hits[0]?.exact; if (!total) { out.innerHTML = b === undefined ? "" : nothing(); return; }
    const first = gs[0]?.hits[0], big = !!first && !!S.q && !exact && !d.any && ["person", "place", "book", "work"].includes(first.kind) && !!first.tm?.length && !FILTER.some((k) => S[k]);
    const parts = gs.map((g, i) => section(g.tab, g.n, g.hits, big && !i)), verses = b?.hits.length ? section("verse", b.total, b.hits.slice(0, 4)) : ""; if (verses) parts.splice(exact ? 0 : Math.min(2, parts.length), 0, verses);
    out.innerHTML = (big ? best(first) : "") + parts.join(""); if (big) ties(first);
  };
  const more = (have, all) => (have < all ? `<p class="go-on"><button type="button" class="pill" id="more">${esc(U.more)}</button></p>` : "");
  const show = (on) => { root.classList.toggle("asked", on); bar.hidden = found.hidden = !on; start.hidden = on; clear.hidden = !q.value; };
  const fail = () => { out.innerHTML = `<div class="none"><h2>${esc(U.error)}</h2><button type="button" class="pill" id="again">${esc(U.retry)}</button></div>`; };
  const run = async (y) => {
    const my = ++seq, s = S, on = PAGE.some((k) => k !== "sort" && s[k]); show(on); if (!on) { last = lastBooks = null; out.innerHTML = ""; if (y !== undefined) scrollTo({ top: y, behavior: "instant" }); return; }
    found.setAttribute("aria-busy", "true"); const slow = setTimeout(() => { if (my === seq) root.classList.add("slow"); }, 250); document.title = s.q ? `${s.q}. ${U.title}` : U.title;
    try {
      const wantBooks = books(s), d = s.tab === "verse" ? await ask({ ...s, tab: "" }) : await ask(s); if (my !== seq) return; last = d; lastBooks = undefined; if (s.tab !== "verse") draw(); else { drawTabs(d); drawFilters(d); }
      if (s.tab === "verse" && !s.q) { out.innerHTML = ""; q.focus(); }
      const b = await wantBooks.catch(() => null); if (my !== seq) return; lastBooks = b; if (b?.total || s.tab === "verse" || !d.total) draw(); else drawTabs(d, b);
      const extra = history.state?.have; if (extra && s.tab) while (my === seq && out.querySelectorAll(".rows > li, .shots > li").length < extra && (await next())) { /* возвращаем уже раскрытый список */ }
    } catch { if (my === seq) { last = { tabs: {}, total: 0 }; drawTabs(last); drawFilters(last); fail(); } } finally { clearTimeout(slow); if (my === seq) { root.classList.remove("slow"); found.removeAttribute("aria-busy"); if (y !== undefined) scrollTo({ top: y, behavior: "instant" }); } }
  };
  let busy = false;
  const next = async () => {
    if (busy) return false; busy = true; const my = seq, box = out.querySelector(".rows, .shots"), have = box?.children.length ?? 0; try {
      const verse = S.tab === "verse", d = verse ? await books(S, have) : await ask(S, { skip: have }); if (my !== seq || !box || !d?.hits?.length) { $("#more")?.parentNode.remove(); return false; }
      box.insertAdjacentHTML("beforeend", d.hits.map(S.tab === "photo" ? shot : verse ? spot : (h) => row(h, MIXED.has(S.tab))).join("")); if (box.children.length >= (verse ? d.total : d.tabs[S.tab])) $("#more")?.parentNode.remove(); return true;
    } catch { return false; } finally { busy = false; }
  };

  /* ── переходы внутри поиска ── */
  const note = () => { try { history.replaceState({ ...history.state, y: scrollY, have: out.querySelectorAll(".rows > li, .shots > li").length }, ""); } catch { /* память закрыта */ } };
  const go = (s, how) => { if (!s.who && !s.at) s = { ...s, how: "" }; S = {}; for (const k of PAGE) if (s[k]) S[k] = String(s[k]); if (how !== "replace") note(); history[how === "replace" ? "replaceState" : "pushState"]({}, "", urlOf(S)); run(how === "replace" ? undefined : 0); };
  let typing = 0, fresh = true;
  q.addEventListener("input", () => { clear.hidden = !q.value; clearTimeout(typing); typing = setTimeout(() => { const v = q.value.trim(); if (v === (S.q ?? "")) return; const first = fresh; fresh = false; go({ ...S, q: v }, first ? "push" : "replace"); }, 140); });
  q.addEventListener("blur", () => { fresh = true; });
  $("#ask").addEventListener("submit", (e) => { e.preventDefault(); clearTimeout(typing); const v = q.value.trim(); if (v !== (S.q ?? "")) go({ ...S, q: v }); q.blur(); });
  clear.addEventListener("click", () => { q.value = ""; go({ ...S, q: "", tab: FILTER.some((k) => S[k]) ? S.tab : "" }); q.focus(); });

  /* ── окно связей ── */
  const depth = () => history.state?.depth ?? 0;
  const big = (src) => src.replace("/sp-archive/small/", "/sp-archive/full/");
  const openWord = (c) => (c.kind === "photo" ? U.openArchive : ["book", "work", "text", "song"].includes(c.kind) ? U.openBook : c.kind === "audio" ? U.listen : U.openPage);
  const windowOf = (c) => {
    const map = c.lat ? `${c.lat},${c.lng}` : "", text = (c.text ?? "").split("\n").filter(Boolean).map((p) => `<p>${esc(p)}</p>`).join("");
    const acts = (c.href ? `<a class="pill" href="${esc(c.href)}">${esc(openWord(c))}</a>` : "") + (map ? `<a class="out" href="https://www.google.com/maps/search/?api=1&query=${map}" target="_blank" rel="noopener noreferrer">${esc(U.google)}</a><a class="out" href="https://maps.apple.com/?ll=${map}&q=${encodeURIComponent(c.t)}" target="_blank" rel="noopener noreferrer">${esc(U.apple)}</a>` : "");
    const group = (g) => { const all = g.tab ? filterLink(c.k, c.kind, g) : "", most = g.kind === "photo" ? 18 : 4, v = g.hits.slice(0, most); return `<section><header><h3>${esc(g.t)}</h3>${g.n > v.length && all ? `<a href="${esc(all)}">${esc(U.seeAll)} ${num(g.n)}</a>` : ""}</header>${g.kind === "photo" ? `<ul class="strip">${v.map(shot).join("")}</ul>` : `<ul class="rows">${v.map((h) => row(h)).join("")}</ul>${g.hits.length > v.length && !all ? `<details><summary>${esc(U.more)}</summary><ul class="rows">${g.hits.slice(most).map((h) => row(h)).join("")}</ul></details>` : ""}`}</section>`; };
    const play = c.file && c.kind === "video" ? `<video class="photo" controls playsinline preload="metadata"${c.img ? ` poster="${esc(c.img)}"` : ""} src="${esc(c.file)}"></video>` : c.file && c.kind === "audio" ? `<audio controls preload="none" src="${esc(c.file)}"></audio>` : "";
    return `${play || (c.img ? `<img class="${c.kind === "photo" ? "photo" : "face"}" src="${esc(c.file || big(c.img))}" alt="${c.kind === "photo" ? esc(c.t) : ""}">` : "")}<p class="kind">${esc(c.kindName)}${c.dhama ? ` · ${esc(U.dhama)}` : ""}</p><h2 id="win-name">${esc(c.t)}</h2>${c.s ? `<p class="line">${esc(c.s)}</p>` : ""}${text ? `<div class="text">${text}</div><button type="button" class="read" hidden>${esc(U.read)}</button>` : ""}${acts ? `<div class="acts">${acts}</div>` : ""}${c.groups.map(group).join("")}`;
  };
  let shown = "", opener = null;
  const place = async () => {
    const k = key(); if (!k) { if (win.open) hide(); return; } if (k === shown && win.open) return; shown = k; $("#win-back").hidden = depth() < 2;
    try { const c = await load("/card", { k }); if (shown !== k) return; winIn.innerHTML = c.missing ? `<h2 id="win-name">${esc(U.missing)}</h2>` : windowOf(c); } catch { if (shown === k) winIn.innerHTML = `<h2 id="win-name">${esc(U.error)}</h2>`; }
    if (!win.open) { opener = document.activeElement; win.classList.remove("bye"); win.showModal(); root.classList.add("still"); } win.scrollTop = 0; const t = winIn.querySelector(".text"); if (t && t.scrollHeight > t.clientHeight + 8) winIn.querySelector(".read").hidden = false; else t?.classList.add("whole");
  };
  const hide = () => { shown = ""; root.classList.remove("still"); const end = () => { win.classList.remove("bye"); win.close(); winIn.innerHTML = ""; if (opener?.isConnected) opener.focus({ preventScroll: true }); opener = null; }; if (calm.matches) end(); else { win.classList.add("bye"); setTimeout(end, 220); } };
  const shut = () => { const n = depth(); if (n) history.go(-n); else { history.replaceState({}, "", urlOf(S)); place(); } };
  win.addEventListener("cancel", (e) => { e.preventDefault(); shut(); }); $("#win-x").addEventListener("click", shut); $("#win-back").addEventListener("click", () => history.back()); win.addEventListener("click", (e) => { if (e.target === win) shut(); });
  winIn.addEventListener("click", (e) => { const r = e.target.closest(".read"); if (r) { winIn.querySelector(".text").classList.add("whole"); r.remove(); } });

  /* ── уточнения ── */
  const closePick = () => { root.classList.remove("still"); pick.close(); pickIn.innerHTML = ""; };
  $("#pick-x").addEventListener("click", closePick); pick.addEventListener("cancel", (e) => { e.preventDefault(); closePick(); }); pick.addEventListener("click", (e) => { if (e.target === pick) closePick(); });
  const options = (v) => `<ul class="opts">${v.map(([k, t, n]) => `<li><button type="button" data-k="${esc(k)}"><span>${esc(t)}</span>${n ? `<i>${num(n)}</i>` : ""}</button></li>`).join("")}</ul>`;
  const openPick = (kind) => {
    const head = (t) => `<h2 id="pick-name">${esc(t)}</h2>`, set = (x) => { closePick(); go({ ...S, ...x }); }; root.classList.add("still");
    if (kind === "years") {
      const y = last?.years ?? [], most = Math.max(1, ...y.map((v) => v[1]));
      pickIn.innerHTML = head(U.years) + `<form class="span"><label>${esc(U.from)}<input inputmode="numeric" pattern="[0-9]{3,4}" maxlength="4" name="from" value="${esc(S.from ?? "")}"></label><label>${esc(U.to)}<input inputmode="numeric" pattern="[0-9]{3,4}" maxlength="4" name="to" value="${esc(S.to ?? "")}"></label><button class="pill">${esc(U.apply)}</button></form><ul class="bars">${y.map(([a, n]) => `<li><button type="button" data-y="${a}"><b>${a}</b><span style="--v:${(n / most).toFixed(3)}"></span><i>${num(n)}</i></button></li>`).join("")}</ul>`;
      pickIn.querySelector("form").onsubmit = (e) => { e.preventDefault(); let a = e.target.from.value.trim(), b = e.target.to.value.trim(); if (a && b && +a > +b) [a, b] = [b, a]; set({ from: a, to: b }); }; pickIn.onclick = (e) => { const b = e.target.closest("[data-y]"); if (b) set({ from: b.dataset.y, to: b.dataset.y }); };
    } else if (kind === "work") { pickIn.innerHTML = head(U.book) + options(lastBooks?.books ?? []); pickIn.onclick = (e) => { const b = e.target.closest("[data-k]"); if (b) set({ work: b.dataset.k }); }; }
    else {
      const at = kind === "at", first = (at ? last?.places : last?.people) ?? []; pickIn.innerHTML = head(at ? U.place : U.person) + `<label class="find">${W.icon.lens}<input type="search" autocomplete="off" autocorrect="off" spellcheck="false" placeholder="${esc(at ? U.findPlace : U.findPerson)}" aria-label="${esc(at ? U.findPlace : U.findPerson)}"></label><div>${options(first)}</div>`; const box = pickIn.lastElementChild, f = pickIn.querySelector("input"); let t = 0, n = 0;
      f.oninput = () => { clearTimeout(t); t = setTimeout(async () => { const my = ++n, v = f.value.trim(); if (!v) { box.innerHTML = options(first); return; } try { const d = await load("", { q: v, tab: at ? "place" : "person" }); if (my === n) box.innerHTML = d.hits?.length ? options(d.hits.map((h) => [h.k, h.t, 0])) : `<p class="sub">${esc(U.none)}</p>`; } catch { /* прежний список остаётся */ } }, 140); };
      pickIn.onclick = (e) => { const b = e.target.closest("[data-k]"); if (!b) return; named[b.dataset.k] = b.firstElementChild.textContent; set({ [kind]: b.dataset.k, how: "" }); };
    }
    pick.showModal(); pick.scrollTop = 0;
  };
  filters.addEventListener("click", (e) => { const b = e.target.closest("button"); if (!b) return; const x = b.dataset; if (x.drop) go(x.drop === "years" ? { ...S, from: "", to: "" } : { ...S, [x.drop]: "" }); else if (x.pick) openPick(x.pick); else if ("dhama" in x) go({ ...S, dhama: S.dhama ? "" : "1" }); else if ("sort" in x) go({ ...S, sort: S.sort === "date" ? "" : "date" }); });

  /* ── одна на всё нажатая ссылка ── */
  document.addEventListener("click", (e) => {
    const m = e.target.closest("#more"); if (m) { next(); return; } if (e.target.closest("#again")) { memory.clear(); run(); return; }
    const a = e.target.closest("main a[href], #win-in a[href]"); if (!a || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || a.target === "_blank") return; const to = new URL(a.href, location.href);
    if (to.origin !== location.origin || to.pathname !== location.pathname) { note(); return; }
    e.preventDefault(); const h = decodeURIComponent(to.hash.slice(1)); if (KEY.test(h)) { if (!depth()) note(); history.pushState({ depth: depth() + 1 }, "", location.pathname + location.search + "#" + h); place(); return; }
    const p = new URLSearchParams(to.search), s = {}; for (const k of PAGE) if (p.get(k)) s[k] = p.get(k); if (win.open) hide(); q.value = s.q ?? ""; go(s);
  });
  addEventListener("popstate", () => { const s = read(); if (JSON.stringify(s) !== JSON.stringify(S)) { S = s; q.value = S.q ?? ""; run(history.state?.y ?? 0); } place(); });

  /* ── в этот день ── */
  const day = new Date(), d2 = (n) => String(n).padStart(2, "0"); load("/day", { d: d2(day.getMonth() + 1) + "-" + d2(day.getDate()) }).then((d) => { if (!d.hits?.length) return; const box = $("#today"); box.querySelector(".sub").textContent = day.toLocaleDateString(ru ? "ru-RU" : "en-US", { day: "numeric", month: "long" }); const v = d.hits.map((h) => ({ ...h, s: [h.d.slice(0, 4), h.s?.replace(/^.*?\d{4}(?: года)?,?\s*/, "")].filter(Boolean).join(" · ") })); box.querySelector("ul").innerHTML = v.slice(0, 8).map((h) => row(h)).join(""); box.hidden = false; }).catch(() => { /* блок остаётся скрытым */ });

  q.value = S.q ?? ""; if ("scrollRestoration" in history) history.scrollRestoration = "manual"; run(history.state?.y); place();
  const tongue = (e) => { const a = e.target.closest("a"); if (!a) return; try { localStorage.setItem("mds-lang", a.hreflang); } catch { /* память закрыта */ } const u = new URL(a.href, location.href); if (/\/search$/.test(u.pathname)) { u.search = location.search; u.hash = location.hash; a.href = u.href; } };
  wireMenu(document.body, { onLang: tongue }); wireFoot(document.body, { onLang: tongue });
})();

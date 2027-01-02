/* Поиск по списку трудов: без различия диакритики, регистра и дефисов. Пока ищут, разделы с находками раскрыты. */
(() => {
  const field = document.querySelector(".works input[type=search]");
  if (!field) {
    if (!["ru", "en"].includes(document.documentElement.lang)) return;
    const article = document.querySelector(".work"); if (!article) return;
    const selector = ".list li a, .near a";
    const key = a => ({ group: a.closest(".near") ? "near" : "list", href: a.getAttribute("href") });
    const save = marker => { try {
      const s = history.state; if (s !== null && (typeof s !== "object" || Array.isArray(s))) return;
      history.replaceState({ ...s, worksCollectionReturn: marker }, "");
    } catch {} };
    document.addEventListener("click", e => {
      const a = e.target.closest("a[href]"); if (!a || e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey || e.shiftKey
        || (a.target && a.target !== "_self") || a.hasAttribute("download")) return;
      const marker = article.contains(a) && a.matches(selector) && e.detail === 0 && a === document.activeElement
        && a.origin === location.origin ? key(a) : null;
      save(marker);
    });
    const restore = () => {
      const m = history.state?.worksCollectionReturn;
      if (!m || (m.group !== "near" && m.group !== "list") || typeof m.href !== "string") return;
      const hits = [...article.querySelectorAll(m.group === "near" ? ".near a" : ".list li a")]
        .filter(a => a.getAttribute("href") === m.href && a.getClientRects().length);
      if (hits.length !== 1) return;
      if (document.activeElement === document.body || document.activeElement === document.documentElement)
        hits[0].focus({ preventScroll: true });
    };
    window.addEventListener("pageshow", e => { if (e.persisted || performance.getEntriesByType("navigation")[0]?.type === "back_forward") restore(); });
    if (performance.getEntriesByType("navigation")[0]?.type === "back_forward") restore();
    return;
  }
  const plain = (s) => s.normalize("NFD").replace(/[\u0300-\u036f\u093c\u09bc]/g, "").toLowerCase().replace(/ё/g, "е").replace(/[^a-zа-я0-9\u0900-\u09ff]+/g, " ").trim();
  const language = document.documentElement.lang;
  const authorNames = new Map();
  if (language === "ru" || language === "en") for (const section of document.querySelectorAll(".works section")) {
    authorNames.set(section, (section.querySelector("h2")?.textContent ?? "") + " " + (section.dataset.authorSearch ?? "") + " ");
  }
  const rows = [...document.querySelectorAll(".works .list li")].map((el) => [el, plain((authorNames.get(el.closest("section")) ?? "") + el.textContent)]), groups = [...document.querySelectorAll(".works details")], none = document.querySelector(".works .none");
  const key = (g) => (g.closest("section")?.id ?? "") + "/" + (g.querySelector("summary")?.firstChild?.textContent?.trim() ?? "");
  const opened = () => groups.filter(g => g.open).map(key);
  const list = x => Array.isArray(x) && x.every(k => typeof k === "string");
  let before = null;
  const spoken = language === "ru" || language === "en" ? document.createElement("p") : null;
  if (spoken) { spoken.className = "works-status"; spoken.setAttribute("role", "status"); spoken.setAttribute("aria-live", "polite"); spoken.setAttribute("aria-atomic", "true"); field.closest(".find").after(spoken); }
  let clearButton = null;
  if (spoken) {
    // Кнопка не может быть вложена в label другого поля.
    const label = field.closest(".find"), box = document.createElement("div");
    box.className = "find enhanced";
    label.replaceWith(box); box.append(...label.childNodes);
    clearButton = document.createElement("button"); clearButton.type = "button"; clearButton.className = "find-clear"; clearButton.hidden = !field.value;
    clearButton.setAttribute("aria-label", language === "ru" ? "Очистить поиск" : "Clear search");
    clearButton.innerHTML = '<span><svg viewBox="0 0 10 10" aria-hidden="true"><path d="M1.6 1.6l6.8 6.8M8.4 1.6l-6.8 6.8" /></svg></span>';
    box.append(clearButton);
    clearButton.addEventListener("click", () => {
      field.value = ""; field.dispatchEvent(new Event("input", { bubbles: true })); field.focus({ preventScroll: true });
    });
  }
  let announceTimer;
  const announce = (n, query) => {
    if (!spoken) return;
    clearTimeout(announceTimer);
    announceTimer = setTimeout(() => { spoken.textContent = query ? (n ? (language === "ru" ? "Найдено: " : "Results: ") + n : none.textContent) : (language === "ru" ? "Все труды: " : "All works: ") + n; }, 200);
  };
  const run = (restore = null) => {
    const q = plain(field.value).split(" ").filter(Boolean); let n = 0;
    if (q.length && before === null) before = opened();
    for (const [el, t] of rows) { const on = q.every((w) => t.includes(w)); el.hidden = !on; if (on) n++; }
    for (const g of groups) { const found = g.querySelectorAll("li:not([hidden])").length; g.hidden = !found; if (q.length) g.open = !!found && (restore === null || restore.includes(key(g))); else if (restore !== null || before !== null) g.open = (restore ?? before).includes(key(g)); g.querySelector("summary span").textContent = found; }
    for (const s of document.querySelectorAll(".works section")) s.hidden = !s.querySelector("details:not([hidden])"); none.hidden = n > 0; if (!q.length) before = null;
    if (clearButton) clearButton.hidden = !field.value;
    return [n, q.length > 0];
  };
  // History state stays authoritative; the cold cross-document reader Back can lose it in WebKit.
  const earlyReturn = language === "ru" || language === "en";
  let returnLink = null, returnRow = null, clickedSaved = false;
  const rowMarker = a => a ? { group: key(a.closest("details")), href: a.getAttribute("href") } : null;
  const resolveRow = marker => {
    if (!marker || typeof marker.href !== "string" || typeof marker.group !== "string") return null;
    const g = groups.find(g => key(g) === marker.group && g.open && !g.hidden);
    const hits = g && [...g.querySelectorAll("li:not([hidden]) a")].filter(a => a.getAttribute("href") === marker.href);
    return hits?.length === 1 ? hits[0] : null;
  };
  const restoreFocus = marker => {
    if (document.activeElement !== document.body && document.activeElement !== document.documentElement) return;
    resolveRow(marker)?.focus({ preventScroll: true });
  };
  const snapshot = () => {
    const marker = rowMarker(returnRow);
    const place = !earlyReturn ? undefined : marker ? { ...marker, top: returnRow.getBoundingClientRect().top, y: window.scrollY } : { y: window.scrollY };
    return { value: field.value, open: opened(), before, place, focus: returnLink === document.activeElement ? rowMarker(returnLink) : null };
  };
  const save = () => { try {
    const s = history.state; if (s !== null && (typeof s !== "object" || Array.isArray(s))) return false;
    history.replaceState({ ...s, worksIndexSearch: snapshot() }, "");
    return true;
  } catch { return false; } };
  // A real native jump into the reading app loses the outgoing history state on cold Back.
  // The one-shot reserve is scoped to this tab, this exact index and one forward entry.
  // No URL change, localStorage, shared storage or query persistence on ordinary entry.
  const reserveKey = "mah:works-reader-return:v1", entriesKey = "mah:works-reader-entries:v1", source = () => location.pathname + location.search + location.hash;
  const TTL = 30 * 60 * 1000, LIMIT = 8;
  const entryKey = () => { try { const k = window.navigation?.currentEntry?.key; return typeof k === "string" && k.length > 0 && k.length <= 128 ? k : null; } catch { return null; } };
  const expires = r => Number.isFinite(r?.expires) && r.expires >= Date.now() && r.expires <= Date.now() + TTL;
  const entries = () => { try { const raw=sessionStorage.getItem(entriesKey); if(!raw || raw.length>256000)return []; const all=JSON.parse(raw); if(!Array.isArray(all))return []; return all.filter(r=>r?.version===2&&typeof r.entry==="string"&&r.entry.length<=128&&expires(r)).slice(0,LIMIT); } catch {return [];} };
  const writeEntries = rows => { try { if(rows.length)sessionStorage.setItem(entriesKey,JSON.stringify(rows.slice(0,LIMIT))); else sessionStorage.removeItem(entriesKey); }catch{} };
  const discardEntry = () => { const k=entryKey();if(k)writeEntries(entries().filter(r=>r.entry!==k)); };
  const discardReserve = () => { try { sessionStorage.removeItem(reserveKey); } catch {} };
  const isReader = p => /^\/(?:ru\/)?acharya-books\/(?!works(?:\/|$))[^/?#]+\/\d+(?:\/\d+)?$/.test(p)
    && p.startsWith(language === "ru" ? "/ru/acharya-books/" : "/acharya-books/");
  const validState = s => !!s && typeof s.value === "string" && list(s.open) && (s.before === null || list(s.before));
  let resumed = null;
  const prepareReserve = (a, k) => {
    discardReserve();
    if (!earlyReturn || !/^\/(?:ru\/)?acharya-books\/works$/.test(location.pathname) || !isReader(a.pathname)
      || a.search || a.hash || !field.value.trim() || field.value.length > 256 || !plain(field.value)) { discardEntry(); return; }
    const shared={source:source(),language,destination:a.pathname,expires:Date.now()+TTL,memory:snapshot()};
    // Keep the accepted one-shot intact if the browser stops exposing the entry key.
    const reserve={version:1,entry:k,...shared,expected:history.length+1};
    try {sessionStorage.setItem(reserveKey,JSON.stringify(reserve));}catch{}
    if(k)writeEntries([{version:2,entry:k,...shared},...entries().filter(r=>r.entry!==k)]);
  };
  const takeReserve = back => {
    try {
      const k=entryKey(), raw=sessionStorage.getItem(reserveKey);sessionStorage.removeItem(reserveKey);
      if(!back){if(k)discardEntry();return null;}
      let r;
      if(k){ const all=entries();writeEntries(all);r=all.find(x=>x.entry===k); }
      if(!r){
        if(!raw||raw.length>32000)return null;
        const once=JSON.parse(raw);
        // A known different entry is not a fallback candidate. Missing key is different from mismatch.
        if(once?.version!==1||once.expected!==history.length||k&&once.entry&&once.entry!==k)return null;
        r=once;
      }
      const m=r?.memory, invalid = () => { if(k)discardEntry();return null; };
      if(!r||r.source!==source()||r.language!==language||!expires(r)||!isReader(r.destination)||
        !validState(m)||!m.value.trim()||m.value.length>256||(field.value&&field.value!==m.value)||
        m.place?.href!==r.destination||typeof m.place?.group!=="string"||!Number.isFinite(m.place.y)||!Number.isFinite(m.place.top)) return invalid();
      const keys=new Set(groups.map(key));if(!m.open.every(k=>keys.has(k))||m.before!==null&&!m.before.every(k=>keys.has(k)))return invalid();
      const owner=groups.find(g=>key(g)===m.place.group),hits=owner&&[...owner.querySelectorAll("li a")].filter(a=>a.getAttribute("href")===r.destination);
      if(hits?.length!==1||!m.open.includes(m.place.group))return invalid();
      const indexed=rows.find(([el])=>el.contains(hits[0]))?.[1];
      if(!indexed||!plain(m.value).split(" ").filter(Boolean).every(word=>indexed.includes(word)))return invalid();
      if(m.focus&&(m.focus.href!==m.place.href||m.focus.group!==m.place.group))return invalid();
      return m;
    } catch {return null;}
  };
  document.querySelector(".works").addEventListener("click", e => {
    const a = e.target.closest(".list li a");
    if (!a || e.defaultPrevented || e.button !== 0 || e.ctrlKey || e.metaKey || e.altKey || e.shiftKey
      || a.origin !== location.origin || (a.target && a.target !== "_self") || a.hasAttribute("download")) return;
    returnRow = a;
    returnLink = e.detail === 0 && a === document.activeElement ? a : null;
    // Safari may deny history writes in pagehide when crossing to the library shell.
    // Commit to the *outgoing* history entry while its link still has the user gesture.
    if (earlyReturn) { const k=entryKey(); clickedSaved = save(); prepareReserve(a,k); }
  });
  let restoredPlace = false;
  const restorePlace = marker => {
    if (restoredPlace || !marker || !Number.isFinite(marker.y)) return;
    restoredPlace = true;
    let cancelled = false;
    const cancel = () => { cancelled = true; };
    const types = ["wheel", "touchstart", "pointerdown", "keydown"];
    for (const t of types) window.addEventListener(t, cancel, { capture: true, once: true });
    requestAnimationFrame(() => {
      for (const t of types) window.removeEventListener(t, cancel, true);
      if (cancelled) return;
      const row = resolveRow(marker);
      const y = row && Number.isFinite(marker.top) ? window.scrollY + row.getBoundingClientRect().top - marker.top : marker.y;
      if (Math.abs(window.scrollY - y) > 1) window.scrollTo({ top: Math.max(0, y), behavior: "instant" });
    });
  };
  const restore = back => {
    let s = history.state?.worksIndexSearch;
    if(validState(s)) { if(earlyReturn) { discardReserve(); if(!back)discardEntry(); } }
    else if(earlyReturn) { s=resumed??takeReserve(back); if(s) {resumed=s;try {history.replaceState({...history.state,worksIndexSearch:s},"");}catch{}} }
    if (validState(s)) {
      field.value = s.value; before = s.before; run(s.open);
      if (back) { restoreFocus(s.focus); if (earlyReturn) restorePlace(s.place); }
    } else if (field.value) run();
  };
  field.addEventListener("input", () => { returnLink = returnRow = null; clickedSaved = false; resumed=null; if(earlyReturn){discardReserve();discardEntry();}announce(...run()); });
  window.addEventListener("pagehide", () => { clearTimeout(announceTimer); if (!clickedSaved) save(); restoredPlace = false; });
  window.addEventListener("pageshow", e => {
    const back = e.persisted || performance.getEntriesByType("navigation")[0]?.type === "back_forward";
    restore(back); returnLink = returnRow = null; clickedSaved = false; resumed=null;
  });
  restore(performance.getEntriesByType("navigation")[0]?.type === "back_forward");
})();

/* A single, local preference for the layers of the current language. No text, IDs or profile data. */
(() => {
  const root = document.querySelector("[data-song-reading]"); if (!root) return;
  const settings = root.querySelector(".song-settings"), choices = [...root.querySelectorAll("[data-song-choice]")];
  const key = "mdb:song-layers:v1:" + root.dataset.songLang;
  let saved = {}; try { saved = JSON.parse(localStorage.getItem(key) || "{}") || {}; } catch {}
  for (const box of choices) { const layer = box.dataset.songChoice; box.checked = typeof saved[layer] === "boolean" ? saved[layer] : layer !== "latin"; }
  if (!choices.some(box => box.checked)) choices[0].checked = true;
  function apply() {
    const active = new Set(choices.filter(box=>box.checked).map(box=>box.dataset.songChoice));
    for (const line of root.querySelectorAll("[data-song-layer]")) line.hidden = !active.has(line.dataset.songLayer);
    for (const row of root.querySelectorAll("[data-song-row]")) row.hidden = !row.querySelector("[data-song-layer]:not([hidden])");
    // The last available layer remains selected, but can immediately be replaced by another.
    for (const box of choices) box.disabled = active.size === 1 && box.checked;
  }
  for (const box of choices) box.addEventListener("change", () => { if (!choices.some(x=>x.checked)) box.checked=true; apply(); try {
    const values = {...saved}; for(const x of choices) values[x.dataset.songChoice] = x.checked;
    localStorage.setItem(key,JSON.stringify(values)); saved=values;
  } catch {} });
  apply(); settings.hidden = choices.length < 2;
})();

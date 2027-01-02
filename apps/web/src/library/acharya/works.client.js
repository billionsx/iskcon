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
  // Состояние только у текущей записи истории: не меняем URL, не создаём запись и не храним запросы глобально.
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
  const save = () => { try {
    const s = history.state; if (s !== null && (typeof s !== "object" || Array.isArray(s))) return false;
    const marker = rowMarker(returnRow);
    const place = !earlyReturn ? undefined : marker ? { ...marker, top: returnRow.getBoundingClientRect().top, y: window.scrollY } : { y: window.scrollY };
    history.replaceState({ ...s, worksIndexSearch: { value: field.value, open: opened(), before, place, focus: returnLink === document.activeElement ? rowMarker(returnLink) : null } }, "");
    return true;
  } catch { return false; } };
  document.querySelector(".works").addEventListener("click", e => {
    const a = e.target.closest(".list li a");
    if (!a || e.defaultPrevented || e.button !== 0 || e.ctrlKey || e.metaKey || e.altKey || e.shiftKey
      || a.origin !== location.origin || (a.target && a.target !== "_self") || a.hasAttribute("download")) return;
    returnRow = a;
    returnLink = e.detail === 0 && a === document.activeElement ? a : null;
    // Safari may deny history writes in pagehide when crossing to the library shell.
    // Commit to the *outgoing* history entry while its link still has the user gesture.
    if (earlyReturn) clickedSaved = save();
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
    const s = history.state?.worksIndexSearch;
    if (s && typeof s.value === "string" && list(s.open) && (s.before === null || list(s.before))) {
      field.value = s.value; before = s.before; run(s.open);
      if (back) { restoreFocus(s.focus); if (earlyReturn) restorePlace(s.place); }
    } else if (field.value) run();
  };
  field.addEventListener("input", () => { returnLink = returnRow = null; clickedSaved = false; announce(...run()); });
  window.addEventListener("pagehide", () => { clearTimeout(announceTimer); if (!clickedSaved) save(); restoredPlace = false; });
  window.addEventListener("pageshow", e => {
    const back = e.persisted || performance.getEntriesByType("navigation")[0]?.type === "back_forward";
    restore(back); returnLink = returnRow = null; clickedSaved = false;
  });
  restore(performance.getEntriesByType("navigation")[0]?.type === "back_forward");
})();

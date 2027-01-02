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
  let returnLink = null;
  document.querySelector(".works").addEventListener("click", e => {
    const a = e.target.closest(".list li a");
    returnLink = a && e.detail === 0 && !e.defaultPrevented && !e.ctrlKey && !e.metaKey && !e.altKey && !e.shiftKey
      && a.origin === location.origin && (!a.target || a.target === "_self") && !a.hasAttribute("download")
      ? a : null;
  });
  const restoreFocus = marker => {
    if (!marker || typeof marker.href !== "string" || typeof marker.group !== "string") return;
    if (document.activeElement !== document.body && document.activeElement !== document.documentElement) return;
    const g = groups.find(g => key(g) === marker.group && g.open && !g.hidden);
    const a = g && [...g.querySelectorAll("li:not([hidden]) a")].find(a => a.getAttribute("href") === marker.href);
    a?.focus({ preventScroll: true });
  };
  const save = () => { try {
    const s = history.state; if (s !== null && (typeof s !== "object" || Array.isArray(s))) return;
    history.replaceState({ ...s, worksIndexSearch: { value: field.value, open: opened(), before, focus: returnLink === document.activeElement && returnLink ? { group: key(returnLink.closest("details")), href: returnLink.getAttribute("href") } : null } }, "");
  } catch {} };
  const restore = () => {
    const s = history.state?.worksIndexSearch;
    if (s && typeof s.value === "string" && list(s.open) && (s.before === null || list(s.before))) {
      field.value = s.value; before = s.before; run(s.open);
      if (performance.getEntriesByType("navigation")[0]?.type === "back_forward") restoreFocus(s.focus);
    } else if (field.value) run();
  };
  field.addEventListener("input", () => announce(...run()));
  window.addEventListener("pagehide", () => { clearTimeout(announceTimer); save(); });
  window.addEventListener("pageshow", e => { if (!e.persisted) restore(); else restoreFocus(history.state?.worksIndexSearch?.focus); returnLink = null; });
  restore();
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

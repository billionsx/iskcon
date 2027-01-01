/* Поиск по списку трудов: обе формы имени, без различия диакритики, регистра и дефисов.
 * Каталог возвращает запрос, раскрытые группы и место, когда читатель возвращается из труда. */
(() => {
  const field = document.querySelector(".works input[type=search]"), stateKey = "worksIndex", detailKey = "worksFromIndex", returnKey = "mdb:works-return";
  const path = location.pathname.replace(/\/$/, ""), ordinary = (e) => e.button === 0 && !e.ctrlKey && !e.metaKey && !e.shiftKey && !e.altKey && !e.defaultPrevented;
  const readReturn = () => { try { return JSON.parse(sessionStorage.getItem(returnKey) || "null"); } catch { return null; } };
  const writeReturn = (v) => { try { if (v) sessionStorage.setItem(returnKey, JSON.stringify(v)); else sessionStorage.removeItem(returnKey); } catch { /* браузер запретил хранилище */ } };
  const remember = (k, v) => { try { const old = history.state; history.replaceState({ ...(old && typeof old === "object" ? old : {}), [k]: v }, ""); } catch { /* история доступна не всегда */ } };
  if (!field) {
    // Обычный переход из списка передаёт снимок ОДНОЙ записи истории труда.
    // Новой вкладке или прямому адресу нельзя подставлять состояние прошлого списка.
    const pending = readReturn(), from = document.referrer ? new URL(document.referrer) : null;
    if (!history.state?.[detailKey] && history.length > 1 && !pending?.returning && pending?.detail === path && from?.origin === location.origin && pending.list?.path === from.pathname.replace(/\/$/, "")) remember(detailKey, { detail: path, list: pending.list });
    writeReturn(null);
    const back = document.querySelector(".work .all a");
    back?.addEventListener("click", (e) => {
      if (!ordinary(e)) return;
      const saved = history.state?.[detailKey], to = new URL(back.href).pathname.replace(/\/$/, "");
      if (saved?.detail === path && saved.list?.path === to) writeReturn({ ...saved, returning: true });
    });
    // Без подтверждённой записи истории обычная ссылка ведёт к каталогу.
    return;
  }
  const plain = (s) => s.normalize("NFD").replace(/[\u0300-\u036f\u093c\u09bc]/g, "").toLowerCase().replace(/ё/g, "е").replace(/[^a-zа-я0-9\u0900-\u09ff]+/g, " ").trim();
  const words = () => plain(field.value).split(" ").filter(Boolean);
  const rows = [...document.querySelectorAll(".works .list li")].map((el) => [el, plain(el.textContent + " " + (el.dataset.search || ""))]), groups = [...document.querySelectorAll(".works details")], none = document.querySelector(".works .none");
  const key = (g) => `${g.closest("section").id}:${g.dataset.kind}`, opened = () => groups.filter((g) => g.open && !g.hidden).map(key);
  const hist = history.state?.[stateKey], returned = readReturn();
  const saved = hist?.path === path ? hist : returned?.returning && returned.list?.path === path ? returned.list : null;
  // Обычный новый вход остаётся чистым; отметка явного возврата одноразовая и в пределах вкладки.
  writeReturn(null);
  const keys = (v) => new Set(Array.isArray(v) ? v.filter((x) => typeof x === "string") : []);
  let manual = keys(saved?.manual), focusHref = typeof saved?.focus === "string" ? saved.focus : null;
  field.value = typeof saved?.query === "string" ? saved.query : "";
  let searching = words().length > 0;
  const run = (restore) => {
    const q = words(); searching = q.length > 0; let n = 0;
    for (const [el, t] of rows) { const on = q.every((w) => t.includes(w)); el.hidden = !on; if (on) n++; }
    for (const g of groups) { const found = g.querySelectorAll("li:not([hidden])").length; g.hidden = !found; g.open = !!found && (restore ? restore.has(key(g)) : searching || manual.has(key(g))); g.querySelector("summary span").textContent = found; }
    for (const s of document.querySelectorAll(".works section")) s.hidden = !s.querySelector("details:not([hidden])"); none.hidden = n > 0;
  };
  const snapshot = () => ({ path, query: field.value, manual: [...manual], open: opened(), scroll: window.scrollY, focus: focusHref });
  const save = () => {
    const view = snapshot();
    remember(stateKey, view);
    return view;
  };
  let pending = false;
  const later = () => { if (!pending) { pending = true; requestAnimationFrame(() => { pending = false; save(); }); } };
  if (saved) {
    run(keys(saved.open));
    requestAnimationFrame(() => {
      const a = focusHref ? rows.map(([el]) => el.querySelector("a")).find((x) => x?.getAttribute("href") === focusHref) : null;
      a?.focus({ preventScroll: true }); window.scrollTo(0, Number(saved.scroll) || 0);
    });
  }
  field.addEventListener("input", () => {
    if (!searching) manual = new Set(opened());
    focusHref = null; run(); save();
  });
  for (const g of groups) g.addEventListener("toggle", () => {
    if (!searching) { if (g.open) manual.add(key(g)); else manual.delete(key(g)); }
    later();
  });
  document.querySelector(".works").addEventListener("click", (e) => {
    const a = e.target.closest(".list a"); if (!a) return;
    if (!ordinary(e)) { writeReturn(null); return; }
    focusHref = a.getAttribute("href");
    writeReturn({ detail: new URL(a.href).pathname.replace(/\/$/, ""), list: save(), returning: false });
  });
  for (const type of ["auxclick", "contextmenu"]) document.querySelector(".works").addEventListener(type, (e) => { if (e.target.closest(".list a")) writeReturn(null); });
  window.addEventListener("pagehide", save);
})();

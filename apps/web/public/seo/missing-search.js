/* 404 search: only this history entry, never persistent storage or a custom submit. */
(() => {
  const form = document.querySelector(".missing-search");
  if (!form) return;
  const field = form.querySelector('input[name="q"]'), button = form.querySelector('button[type="submit"]');
  if (!field || !button) return;
  const key = "missingSearchReturn", entry = location.pathname + location.search + location.hash;
  const state = () => {
    const s = history.state;
    return s === null || (typeof s === "object" && !Array.isArray(s)) ? s ?? {} : null;
  };
  const clear = () => {
    try { const s = state(); if (s && Object.prototype.hasOwnProperty.call(s, key)) { const next = { ...s }; delete next[key]; history.replaceState(next, ""); } } catch {}
  };
  let pointer = false;
  form.addEventListener("click", e => { if (button.contains(e.target)) pointer = e.detail !== 0; });
  field.addEventListener("input", clear);
  form.addEventListener("submit", () => {
    try {
      const s = state(); if (!s) return;
      const active = document.activeElement;
      const focus = pointer ? null : active === field ? "input" : active === button ? "button" : null;
      history.replaceState({ ...s, [key]: { entry, query: field.value.slice(0, 120), focus } }, "");
    } catch {}
    pointer = false;
  });
  const restore = () => {
    const saved = state()?.[key];
    if (!saved || saved.entry !== entry || typeof saved.query !== "string" || saved.query.length > 120) return;
    field.value = saved.query;
    if (document.activeElement !== document.body && document.activeElement !== document.documentElement) return;
    if (saved.focus === "input") field.focus({ preventScroll: true });
    else if (saved.focus === "button") button.focus({ preventScroll: true });
  };
  const isBack = () => performance.getEntriesByType("navigation")[0]?.type === "back_forward";
  if (isBack()) restore(); else clear();
  window.addEventListener("pageshow", e => { if (e.persisted || isBack()) restore(); });
})();

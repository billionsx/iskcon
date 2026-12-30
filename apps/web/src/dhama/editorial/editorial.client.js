/* Editorial catalogue behaviour: URL state, filtered list, pagination and modal search.
   Run only on the editorial catalogue; native navigation preserves browser history. */
(function () {
  const root = document.querySelector("[data-editorial-catalogue]");
  if (!root) return;
  const year = root.querySelector("[data-year]"), month = root.querySelector("[data-month]"), reset = root.querySelector("[data-reset]");
  const rows = [...root.querySelectorAll(".editorial-list li")], pageLabel = root.querySelector("[data-page-label]"), prev = root.querySelector("[data-prev]"), next = root.querySelector("[data-next]"), empty = root.querySelector("[data-empty]");
  const search = root.querySelector("[data-search]"), open = root.querySelector("[data-search-open]"), close = root.querySelector("[data-search-close]"), input = search.querySelector("input");
  const params = new URLSearchParams(location.search);
  const y = params.get("year") || "", m = params.get("month") || "", q = (params.get("q") || "").trim(), n = Number(params.get("page") || 1);
  const valid = (control, value) => [...control.options].some(o => o.value === value) ? value : "";
  year.value = valid(year,y); month.value = valid(month,m);
  const norm = text => text.normalize("NFKC").toLocaleLowerCase(document.documentElement.lang);
  const hit = rows.filter(row => (!year.value || row.dataset.year === year.value) && (!month.value || row.dataset.month === month.value) && (!q || norm(row.textContent).includes(norm(q))));
  const pages = Math.max(1,Math.ceil(hit.length/10)), page = Math.max(1,Math.min(pages,Number.isInteger(n)?n:1)), visible = new Set(hit.slice((page-1)*10,page*10));
  rows.forEach(row => { row.hidden = !visible.has(row); }); pageLabel.textContent = page + " / " + pages;
  prev.disabled = page === 1; next.disabled = page === pages; empty.hidden = hit.length > 0;
  reset.hidden = !year.value && !month.value && !q;
  const go = (changes) => {
    const p = new URLSearchParams(location.search);
    for (const [k,v] of Object.entries(changes)) { if(v && !(k==="page" && v==="1")) p.set(k,v); else p.delete(k); }
    const query = p.toString(); location.assign(location.pathname + (query ? "?" + query : ""));
  };
  year.addEventListener("change", () => go({year:year.value,page:""}));
  month.addEventListener("change", () => go({month:month.value,page:""}));
  reset.addEventListener("click", () => location.assign(location.pathname));
  prev.addEventListener("click", () => go({page:String(page-1)}));
  next.addEventListener("click", () => go({page:String(page+1)}));
  open.addEventListener("click", () => { input.value=q; search.showModal(); input.focus(); });
  close.addEventListener("click", () => search.close());
  search.addEventListener("close", () => open.focus());
  search.querySelector("form").addEventListener("submit", e => { e.preventDefault(); const value=input.value.trim(); location.assign(location.pathname + (value ? "?"+new URLSearchParams({q:value}).toString():"")); });
})();

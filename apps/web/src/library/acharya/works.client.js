/* Поиск по списку трудов: без различия диакритики, регистра и дефисов. Пока ищут, разделы с находками раскрыты. */
(() => {
  const field = document.querySelector(".works input[type=search]"); if (!field) return;
  const plain = (s) => s.normalize("NFD").replace(/[\u0300-\u036f\u093c\u09bc]/g, "").toLowerCase().replace(/ё/g, "е").replace(/[^a-zа-я0-9\u0900-\u09ff]+/g, " ").trim();
  const rows = [...document.querySelectorAll(".works .list li")].map((el) => [el, plain(el.textContent)]), groups = [...document.querySelectorAll(".works details")], none = document.querySelector(".works .none");
  const run = () => {
    const q = plain(field.value).split(" ").filter(Boolean); let n = 0;
    for (const [el, t] of rows) { const on = q.every((w) => t.includes(w)); el.hidden = !on; if (on) n++; }
    for (const g of groups) { const found = g.querySelectorAll("li:not([hidden])").length; g.hidden = !found; g.open = !!q.length && !!found; g.querySelector("summary span").textContent = found; }
    for (const s of document.querySelectorAll(".works section")) s.hidden = !s.querySelector("details:not([hidden])"); none.hidden = n > 0;
  };
  field.addEventListener("input", run); if (field.value) run();
})();

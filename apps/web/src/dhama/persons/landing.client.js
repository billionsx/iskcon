/* Ряд «Главное» на лендинге личности: стрелки листают по одной карточке, палец листает сам. */
(() => {
  document.querySelectorAll(".b-pl-glance").forEach((b) => {
    const row = b.querySelector(".pl-row"), pads = b.querySelectorAll(".pl-pad button"); if (!row || pads.length < 2) return;
    const step = () => { const li = row.querySelector("li"); return li ? li.getBoundingClientRect().width + 20 : 320; };
    const mark = () => { pads[0].disabled = row.scrollLeft < 8; pads[1].disabled = row.scrollLeft > row.scrollWidth - row.clientWidth - 8; };
    pads[0].addEventListener("click", () => row.scrollBy({ left: -step(), behavior: "smooth" })); pads[1].addEventListener("click", () => row.scrollBy({ left: step(), behavior: "smooth" }));
    row.addEventListener("scroll", mark, { passive: true }); addEventListener("resize", mark); mark();
  });
})();

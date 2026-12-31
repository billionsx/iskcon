(() => {
  const onLang = (e) => {
    const a = e.target.closest("a[hreflang]");
    if (a) try { localStorage.setItem("mds-lang", a.hreflang); } catch { /* закрытая память */ }
  };
  const menu = wireMenu(document.body, { onLang });
  wireFoot(document.body, { onLang });
  const sections = [...document.querySelectorAll(".journal section h2")];
  const mark = () => menu.place(sections.filter(el => el.getBoundingClientRect().top < innerHeight * .45).length - 1);
  addEventListener("scroll", mark, { passive: true });
  mark();
})();

const edition = document.querySelector("#book-2016 [data-edition]");
if (edition) {
  const cover = document.querySelector("#book-2016 img");
  if (cover) {
    const reveal = () => { if (cover.naturalWidth) cover.hidden = false; };
    cover.addEventListener("load", reveal, { once: true });
    reveal();
  }
  fetch(edition.querySelector("a").href, { method: "HEAD", cache: "no-store" })
    .then(res => {
      if (res.ok && res.headers.get("content-type")?.startsWith("application/pdf") &&
          Number(res.headers.get("content-length")) > 0) edition.hidden = false;
    })
    .catch(() => {}); // Без файла оставляем описание книги.
}

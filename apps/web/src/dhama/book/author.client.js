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

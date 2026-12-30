/* Единое меню сайта и строка страницы; никакой отдельной навигации. */
(() => {
  const root = document.body;
  const menu = wireMenu(root, {});
  wireFoot(root);
  const section = document.getElementById("chronology");
  const update = () => menu.place(section.getBoundingClientRect().top < innerHeight * .5 ? 0 : -1);
  addEventListener("scroll", update, { passive: true }); update();
})();

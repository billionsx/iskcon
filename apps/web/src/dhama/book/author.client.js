(() => {
  const onLang = (e) => {
    const a = e.target.closest("a[hreflang]");
    if (a) try { localStorage.setItem("mds-lang", a.hreflang); } catch { /* закрытая память */ }
  };
  // Возврат в список заметок — к строке, из которой посетитель открыл статью.
  // Состояние принадлежит записи истории, а не вкладке или общей памяти.
  const listPath = "/ru/dasa", key = "mds-note-return";
  const list = document.querySelector(".journal .notes");
  if (location.pathname === listPath && list) {
    const links = [...list.querySelectorAll("a[href]")];
    // Только нормальный переход внутри вкладки; модифицированный клик и новая
    // вкладка не должны влиять на историю списка.
    document.addEventListener("click", (e) => {
      const a = e.target.closest("a[href]");
      if (!a || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey ||
          e.shiftKey || e.altKey || (a.target && a.target !== "_self") ||
          a.hasAttribute("download")) return;
      try {
        if (links.includes(a) && a.origin === location.origin && a.pathname.startsWith(listPath + "/")) {
          history.replaceState({ ...history.state, [key]: a.pathname }, "");
          history.scrollRestoration = "manual";
        } else if (history.state?.[key]) {
          const state = { ...history.state }; delete state[key];
          history.replaceState(state, "");
          history.scrollRestoration = "auto";
        }
      } catch { /* обычная навигация работает и при закрытой истории */ }
    });
    // При возврате без кэша defer уже видит весь список. Не показываем
    // сначала верх страницы, ожидая двух кадров после pageshow.
    const restore = () => {
      const a = links.find(x => x.pathname === history.state?.[key]);
      if (!a) return;
      a.focus({ preventScroll: true });
      a.scrollIntoView({ block: "center", behavior: "instant" });
    };
    if (performance.getEntriesByType("navigation")[0]?.type === "back_forward") restore();
    addEventListener("pageshow", (e) => { if (e.persisted) restore(); });
  }
  const menu = wireMenu(document.body, { onLang });
  wireFoot(document.body, { onLang });
  const sections = [...document.querySelectorAll(".journal section h2")];
  const mark = () => menu.place(sections.filter(el => el.getBoundingClientRect().top < innerHeight * .45).length - 1);
  addEventListener("scroll", mark, { passive: true });
  mark();
})();

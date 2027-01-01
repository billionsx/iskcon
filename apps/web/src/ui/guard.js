/* ФАЙЛ САЙТА НЕ ПРИШЁЛ — НЕ ПУСТОЙ ЭКРАН (29.12.2026). Стоит в шапке обеих страниц (vite.config.ts → guard), до остального кода.
 * Одна перезагрузка за десять минут; не помогла или хранилища нет — понятный экран с кнопкой. Круга не бывает. */
(function () {
  var KEY = "__file_retry", ru = /^\/ru(\/|$)/.test(location.pathname), done = 0;
  function root() { return document.getElementById("root"); }
  /* слова страницы для читателя без скриптов (src/seo/pre.ts) это ещё не открытая страница */
  function empty(r) { if (document.getElementById("first")) return false;   /* страница до скриптов (src/seo/pre.ts → first) уже открыта: в ней меню и слова, её не закрываем */
    for (var c = r.firstElementChild; c; c = c.nextElementSibling) if (c.id !== "pre" && !/^(STYLE|NOSCRIPT)$/.test(c.tagName)) return false; return true; }
  function say() {
    var r = root(); if (!r) return;
    var dark = document.documentElement.getAttribute("data-theme") === "dark";
    r.innerHTML = '<div role="alert" style="position:fixed;inset:0;z-index:99;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;padding:24px;text-align:center;font-family:-apple-system,system-ui,sans-serif;background:' + (dark ? "#000" : "#fff") + ";color:" + (dark ? "#f5f5f7" : "#1d1d1f") + '">'
      + '<b style="font-size:24px;line-height:28px;font-weight:600">' + (ru ? "Страница не загрузилась" : "The page didn’t load") + '</b><span style="font-size:17px;line-height:25px">' + (ru ? "Проверьте связь и обновите страницу." : "Check your connection and refresh the page.")
      + '</span><button type="button" style="margin-top:12px;min-height:44px;padding:0 22px;border:0;border-radius:980px;font:inherit;font-size:17px;background:' + (dark ? "#f5f5f7" : "#1d1d1f") + ";color:" + (dark ? "#1d1d1f" : "#fff") + '">' + (ru ? "Обновить" : "Refresh") + "</button></div>";
    r.querySelector("button").onclick = function () { location.reload(); };
  }
  function lost() {
    if (done || /[?&]pdf/.test(location.search)) return; done = 1;
    var fresh = false;
    try { fresh = Date.now() - Number(sessionStorage.getItem(KEY) || 0) > 600000; if (fresh) { sessionStorage.setItem(KEY, String(Date.now())); fresh = !!sessionStorage.getItem(KEY); } } catch (e) { fresh = false; }
    if (fresh && navigator.onLine !== false) setTimeout(function () { location.reload(); }, 1500);
    else setTimeout(function () { var r = root(); if (r && empty(r)) say(); }, 300);   // открытую страницу не стираем
  }
  window.__lost = lost;
  addEventListener("error", function (e) {
    var x = e.target, u = x && (x.src || x.href) || "";
    if (x && (x.tagName === "SCRIPT" || (x.tagName === "LINK" && x.rel === "stylesheet")) && /\/assets\/[^?]+\.(js|css)/.test(u)) return lost();
    if (x && x.tagName === "LINK") return;   // ранняя загрузка (preload) не пришла: файл попросят ещё раз, страница цела
    /* приложение упало целиком и ничего не показывает */
    setTimeout(function () { var r = root(); if (r && empty(r)) lost(); }, 800);
  }, true);
  /* связь висит: через двадцать секунд пустоты — тот же экран; если код всё же придёт, он встанет на его место */
  setTimeout(function () { var r = root(); if (r && empty(r) && !done) say(); }, 20000);
})();

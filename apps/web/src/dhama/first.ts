/**
 * Страница до скриптов. Воркер кладёт её рядом с #root (src/seo/pre.ts), собирает tools/seo/text.cjs: меню, первый экран, слова страницы и подвал видны
 * и листаются, пока скрипты ещё в пути. «Некрасиво, когда до анимации виден просто пустой экран» (владелец, 28.12.2026); «проходит примерно 20 секунд
 * прежде чем появится меню и возможность прокручивать» (владелец, 02.01.2027). Живая страница встаёт под ней точно на то же место, и она уходит:
 * наверху — когда снимок живой страницы раскрыт; ниже — когда читатель остановился, и живая страница открывается на том же заголовке, до которого он
 * дошёл. Открытое меню никто не закрывает. Повторно первый экран не въезжает: класс first на html.
 */
type First = HTMLElement & { __menu?: { stop: () => void } };
const plain = (s: string | null | undefined) => (s ?? "").replace(/[\u2060\u00ad]/g, "").replace(/\s+/g, " ").trim().toLowerCase();

export function unveil(el: HTMLElement): () => void {
  const f = document.getElementById("first") as First | null; if (!f) return () => { /* пришли с другой страницы сайта */ };
  let gone = false, ready = false, moved = performance.now(), tick = 0; const born = moved, free = { on: false }, stop = () => { free.on = true; };
  /** Где стоит читатель: последний заголовок выше середины окна и его высота на экране. */
  const seat = () => {
    if (f.scrollTop < 8 || window.location.hash) return null; let at: HTMLElement | null = null;
    for (const h of f.querySelectorAll<HTMLElement>(".mds-pre :is(h2, h3)")) { if (h.getBoundingClientRect().top > f.clientHeight * 0.5) break; at = h; }
    return { key: plain(at?.textContent), top: at?.getBoundingClientRect().top ?? 0, y: f.scrollTop, part: f.scrollTop / Math.max(1, f.scrollHeight - f.clientHeight) };
  };
  /** Живая страница встаёт на тот же заголовок на той же высоте; первый экран у обеих одной высоты; заголовка нет — на ту же долю страницы. */
  const land = (s: NonNullable<ReturnType<typeof seat>>) => {
    if (!s.key) { el.scrollTop = s.y; return; }
    const to = [...el.querySelectorAll<HTMLElement>(".mds-main [data-ch], .mds-main :is(h2, h3)")].find((x) => plain(x.dataset.ch) === s.key || plain(x.textContent) === s.key);
    if (!to) { el.scrollTop = s.part * Math.max(0, el.scrollHeight - el.clientHeight); return; }
    const room = to.closest<HTMLElement>(".mds-main > *"); room?.style.removeProperty("content-visibility"); room?.style.removeProperty("height");
    el.scrollTop += to.getBoundingClientRect().top - s.top;
  };
  const off = () => {
    if (gone) return; gone = true; window.clearInterval(tick); window.removeEventListener("hashchange", off); const s = seat();
    if (s) {
      land(s); el.addEventListener("wheel", stop, { once: true, passive: true }); el.addEventListener("touchstart", stop, { once: true, passive: true }); window.addEventListener("keydown", stop, { once: true });
      [60, 200, 520].forEach((ms) => window.setTimeout(() => { if (!free.on && s.key) land({ ...s, y: el.scrollTop }); }, ms));   // снимки выше доезжают после перехода: полсекунды держим место
    }
    f.__menu?.stop(); const had = f.contains(document.activeElement); f.remove(); if (had) el.focus({ preventScroll: true });
  };
  const im = el.querySelector<HTMLImageElement>(".mds-hero-img"), wait = (ms: number) => new Promise((ok) => { window.setTimeout(ok, ms); });
  const seen = im ? im.decode().catch(() => { /* снимок придёт сам */ }) : Promise.resolve(), done = Promise.all((f.getAnimations?.({ subtree: true }) ?? []).map((a) => a.finished.catch(() => null)));
  void Promise.race([Promise.all([seen, done]), wait(4000)]).then(() => requestAnimationFrame(() => requestAnimationFrame(() => { ready = true; })));
  f.addEventListener("scroll", () => { moved = performance.now(); }, { passive: true }); window.addEventListener("hashchange", off);   // выбрали место в меню: живая страница открывает его сама
  tick = window.setInterval(() => {
    const now = performance.now(), busy = !!f.querySelector(".gn.open, .ln.open"), near = f.scrollTop < f.clientHeight * 0.6, still = now - moved > 140;
    if (busy && now - born < 60000) return;   // меню раскрыто: человек выбирает страницу
    if ((near ? ready : true) && (still || now - born > 6000)) off();
  }, 70);
  return () => { off(); document.documentElement.classList.remove("first"); };
}

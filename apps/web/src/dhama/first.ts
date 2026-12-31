/**
 * Первый экран из самой страницы. Воркер кладёт его рядом с #root (src/seo/pre.ts), собирает tools/seo/text.cjs: снимок, знак и слова видны, пока
 * скрипты ещё в пути. «Некрасиво, когда до анимации виден просто пустой экран» (владелец, 28.12.2026). Живая страница встаёт под ним точно на то же
 * место, и он уходит, когда её снимок раскрыт. Повторно первый экран не въезжает: класс first на html.
 */
export function unveil(el: HTMLElement): () => void {
  const f = document.getElementById("first"); if (!f) return () => { /* пришли с другой страницы сайта */ };
  let gone = false; const off = () => { if (gone) return; gone = true; f.remove(); el.removeEventListener("scroll", off); };
  const im = el.querySelector<HTMLImageElement>(".mds-hero-img"), wait = (ms: number) => new Promise((ok) => { window.setTimeout(ok, ms); });
  const seen = im ? im.decode().catch(() => { /* снимок придёт сам */ }) : Promise.resolve(), done = Promise.all((f.getAnimations?.({ subtree: true }) ?? []).map((a) => a.finished.catch(() => null)));
  el.addEventListener("scroll", off, { passive: true });   // человек уже листает: живая страница сразу наверху
  void Promise.race([Promise.all([seen, done]), wait(4000)]).then(() => requestAnimationFrame(() => requestAnimationFrame(off)));
  return () => { off(); document.documentElement.classList.remove("first"); };
}

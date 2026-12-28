/**
 * Репетиция кистей браузера. Слово владельца 28.12.2026: «На маке жутко тормозит страница вся».
 *
 * Запись работы видеопроцессора на Маке показала причину каждой остановки: Chrome собирает кисть (программу видеопроцессора) в тот миг, когда
 * страница впервые просит её: скруглённый снимок, снимок под обрезкой, круговой свет, слой с прозрачностью. Одна сборка — от одной до четырёх
 * десятых секунды, и всё это время листание стоит. Кистей около двадцати, дальше они уже готовы. Здесь страница просит каждую заранее, в углу
 * первого экрана, на трёх почти чёрных точках, пока человек ещё не листает.
 */
const PIC = "data:image/webp;base64,UklGRjIAAABXRUJQVlA4ICYAAADQAgCdASogACAAPtFiqk+oJaOiKAgBABoJaQAAPaOgAP7zYgAAAA==";
const at = "position:absolute;left:0;top:0;width:24px;height:24px;";
let pic = PIC; const img = (css: string) => `<img alt="" src="${pic}" style="${at}object-fit:none;filter:none;${css}">`, box = (css: string, inside = "") => `<div style="${at}${css}">${inside}</div>`;
const many = "rgb(3,3,3), rgb(2,2,2) 20%, rgba(3,2,2,.8) 40%, rgb(2,2,3) 60%, rgba(2,2,2,.4) 80%, rgba(0,0,0,0)", few = "rgb(3,3,3), rgba(2,2,2,.6) 50%, rgba(0,0,0,0)", clip = "overflow:hidden;border-radius:7px;";
const brushes = (): string[] => [
  // снимки: прямой, скруглённый, под обрезкой, чуть сдвинутый, увеличенный
  img(""), img("border-radius:7px"), img("transform:translate(.4px,.3px) scale(1.03)"), box(clip, img("")), box(clip, img("transform:translate(.4px,.3px) scale(1.06)")), box("overflow:hidden", img("transform:scale(1.06)")), box("opacity:.6", img("")),
  // плоскости и свет
  box("background:rgb(3,3,3);border-radius:7px"), box(clip, box("background:rgb(3,3,3);border-radius:5px")), box(clip, box("background:rgb(3,3,3)")), box("border:1px solid rgb(4,4,4);border-radius:7px"),
  box(`border-radius:7px;background:radial-gradient(circle, ${many})`), box(`background:radial-gradient(circle, ${many})`), box(`border-radius:50%;background:radial-gradient(circle, ${few})`), box(`background:linear-gradient(100deg, ${many})`), box(`background:linear-gradient(${few})`), box(`border-radius:7px;background:linear-gradient(${many})`),
  // слова: обычные, золотые, огромные
  box("font:600 20px/24px var(--font-display);color:rgb(4,4,4)", "Ш"), box("font:600 40px/24px var(--font-display);color:transparent;background:linear-gradient(100deg,rgb(4,4,4),rgb(3,3,3) 55%,rgb(4,4,4));-webkit-background-clip:text;background-clip:text", "Ш"), box("font:600 90px/24px var(--font-display);color:rgb(4,4,4)", "Ш"), box("font:600 190px/24px var(--font-display);color:rgb(4,4,4)", "Ш"),
];
/** По две кисти за раз, каждая на своём слое: в одном слое соседи меняют способ рисования, и получаются не те программы, что нужны странице.
 *  Стеклянная точка сверху заставляет и сам экран один раз сложить слои кистью: сдвинутый, полупрозрачный, под обрезкой. Возвращает уборку. */
export function warmBrushes(host: HTMLElement): () => void {
  const c = document.createElement("div"); c.setAttribute("aria-hidden", "true"); c.style.cssText = "position:fixed;left:0;top:0;width:3px;height:3px;overflow:hidden;pointer-events:none;z-index:70;contain:strict"; host.appendChild(c);
  // снимок первого экрана уже пришёл: кисть для настоящих фото одна и та же, крошечной точкой её не вызвать
  const lead = host.querySelector<HTMLImageElement>(".mds-hero-img"); if (lead?.complete && lead.naturalWidth) pic = lead.currentSrc || lead.src; const list = brushes(); const LAYS = ["transform:translateZ(0)", "transform:translate3d(.4px,.3px,0) rotate(.6deg)", "opacity:.6;transform:translateZ(0)", "opacity:.5;transform:translate3d(.4px,.3px,0) scale(1.03)"];
  let i = 0, t = 0; const end = () => { clearTimeout(t); c.remove(); };
  const lay = (html: string, k: number) => { const p = document.createElement("div"); p.style.cssText = `position:absolute;left:0;top:0;width:24px;height:24px;will-change:transform,opacity;${LAYS[k % LAYS.length]}`; p.innerHTML = html; c.appendChild(p); };
  const next = () => {
    if (i === 0) { const g = document.createElement("div"); g.style.cssText = "position:absolute;left:0;top:0;width:3px;height:3px;z-index:9;-webkit-backdrop-filter:blur(1px);backdrop-filter:blur(1px)"; c.appendChild(g); LAYS.forEach((_, k) => { lay(img(""), k); lay(box(clip + "will-change:transform", box("will-change:transform;transform:scale(1.04)", img(""))), k); }); window.setTimeout(() => g.remove(), 900); }
    if (i >= list.length) { t = window.setTimeout(end, 1800); return; } lay(list[i], 0); if (list[i + 1]) lay(list[i + 1], 0); i += 2; t = window.setTimeout(next, 60);
  };
  next(); return end;
}

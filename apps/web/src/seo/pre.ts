/**
 * Слова страницы внутри #root: их видит поисковик, мессенджер и читатель без скриптов. React при первой отрисовке ставит на это место страницу.
 * Читателю со скриптами до той отрисовки экран виден прежним: слова начинаются ниже первого экрана. Сторож пустого экрана (ui/guard.js) их не считает.
 */
import { DHAMA_NAME, LEVELS, SECTIONS, pagesOf } from "../dhama/pages";
import { say } from "../dhama/langs";
import { join, split } from "./langs";

const LOOK = `<style>#pre{height:100%;overflow:auto;padding-top:100vh;font:17px/1.47 -apple-system,BlinkMacSystemFont,"Helvetica Neue",Arial,sans-serif;color:var(--color-label,#86868b)}#pre>div{max-width:692px;margin:0 auto;padding:44px 22px}#pre a{color:inherit}</style><noscript><style>#pre{padding-top:0}</style></noscript>`;
const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;");
/** Все страницы сайта на языке страницы: тот же указатель, что стоит внизу каждой из них. */
function index(path: string): string {
  const { l } = split(path), a = (slug: string, words: string) => `<a href="${join(l, "/" + slug)}">${esc(words)}</a>`;
  return `<nav><p><a href="${join(l, "/")}">${DHAMA_NAME}</a></p><ul>${SECTIONS.map((s) => `<li>${a(s.slug, say(l, s.name))}${pagesOf(s.id).length ? `<ul>${pagesOf(s.id).map((p) => `<li>${a(p.slug, say(l, p.name))}</li>`).join("")}</ul>` : ""}</li>`).join("")}</ul></nav>`;
}
export const pre = (path: string, html: string) => `${LOOK}<div id="pre"><div>${html}${index(path)}</div></div>`;
/** Место под слова страницы в файле первого экрана (tools/seo/text.cjs → SLOT): есть оно — слова стоят в самой странице до скриптов, а не в #root. */
export const SLOT = "<!--words-->";
/** Страница презентации до скриптов (dhama/first.ts, собирает tools/seo/text.cjs): стоит за #root поверх места под живую страницу. В ней меню, первый
 *  экран, слова страницы и подвал; она листается сразу, меню оживляет один свой файл (menu.client), не дожидаясь остального кода. Живая страница
 *  встаёт под ней на то же место и снимает её (first.ts → unveil). Открыли с якоря или вернулись «назад» на середину страницы — она не нужна.
 *  На главной у того, кто выбрал другой язык, слова ждут своего языка, снимок и знак общие. */
/** Файл поведения меню: четыре килобайта, от остального кода не зависит (vite.config.ts → manualChunks). Он приходит первым из скриптов и сразу
 *  оживляет меню страницы до скриптов. */
const MENU = /\/menu\.client-[\w-]+\.js$/;
const menuOf = (files: string): string => { try { return (JSON.parse(files) as { js?: string[] }).js?.find((x) => MENU.test(x)) ?? ""; } catch { return ""; } };
/** Просьба о файле меню: воркер ставит её в шапке раньше основного кода и стилей (worker.ts), чтобы меню ответило на нажатие, как только его видно. */
/* Два пути к живому меню: код меню в самой странице (tools/seo/text.cjs → window.__mw) и ранний модуль в шапке; меню оживляет тот, что успел первым. */
export const menuFirst = (files: string, path = ""): string => {
  const m = menuOf(files); if (!m) return "";
  const here = path ? split(path).slug : "";
  /* Модуль меню стоит в шапке сразу за просьбой о файле: файл меню уходит в сеть раньше снимка и остального кода в любом браузере; страница до скриптов к этому мигу может быть ещё не разобрана, тогда модуль ждёт её. */
  return `<link rel="modulepreload" crossorigin fetchpriority="high" href="/${m}"><script type="module" async>import{wireMenu as w,wireFoot as u}from"/${m}";function go(){var f=document.getElementById("first");if(f&&!f.__menu&&f.isConnected){var c=w(f,{scroller:f,onTop:function(){f.scrollTop=0},onGo:function(to,hash){if(to!==${JSON.stringify(here)})return false;if(hash)location.hash=hash;else f.scrollTop=0;return true}}),d=u(f);f.__menu={stop:function(){c.stop();d()}}}}(function t(){var f=document.getElementById("first");var e=f&&f.lastElementChild;if(f&&(f.nextSibling||e&&e.tagName==="SCRIPT")||document.readyState!=="loading")go();else setTimeout(t,40)})()</script>`;
};
export function first(path: string, html: string, words = "", files = ""): string {
  if (!html) return "";
  const { l } = split(path);   // файла нет — меню оживит основной код
  const live = "";   // модуль меню стоит в шапке (menuFirst)
  /* Модуль меню стоит раньше обычного скрипта: обычный скрипт ждёт всех стилей шапки и держит разбор страницы, а модулю стили не нужны. */
  return `<div id="first" class="mds" tabindex="-1" lang="${l === "en" ? "en" : "ru"}">${html.replace(SLOT, words)}</div>${live}<script>(function(){var f=document.getElementById("first"),s=history.state,k=null,W=window.__mw;if(W&&!f.__menu){var c=W.wireMenu(f,{scroller:f,onTop:function(){f.scrollTop=0},onGo:function(to,hash){if(to!==${JSON.stringify(split(path).slug)})return false;if(hash)location.hash=hash;else f.scrollTop=0;return true}}),d=W.wireFoot(f);f.__menu={stop:function(){c.stop();d()}}}try{k=localStorage.getItem("mds-lang")}catch(e){}if(location.hash||s&&s.dhama){if(f.__menu)f.__menu.stop();f.remove()}else{if(location.pathname==="/"&&k&&k!=="en")f.className+=" other";f.focus({preventScroll:true})}})()</script>`;
}
export const firstAt = (path: string): string => wordsAt(path) + ".first";
/** Файл со словами страницы презентации: его собирает tools/seo/text.cjs. */
export const wordsAt = (path: string): string => { const { t, bare } = split(path); return `/seo/${t.tag}/${bare === "/" ? "home" : bare.slice(1)}`; };

/** Снимок превью страницы презентации, 1200×630: public/share. У части без своего снимка стоит снимок Дхамы. */
const SHARES = ["about", "now", "lineage", "movement", "history", "companions", "goloka", LEVELS];
export const shareOf = (slug: string): string => `/share/${slug === "" ? "home" : SHARES.includes(slug) ? slug : "about"}.jpg`;

/** Стили страницы приходят до первого кадра, в том же порядке, в каком их ставит сам код: меню, страница, мерки. styles уже стоит в index.html. */
const sheets = (css: string[]) => { const at = (x: string) => (/\/standard-/.test(x) ? 2 : /\/ContentDetailPage-/.test(x) ? 1 : 0); return css.filter((x) => !/\/styles-/.test(x)).sort((a, b) => at(a) - at(b)); };
/** Файлы, которые страница презентации попросит следующими: браузер берёт их сразу, а не по цепочке один за другим. Список пишет сборка (vite.config.ts → words). */
export function early(path: string, words: string, files: string): string {
  if (!words || !files) return "";
  let f: { js: string[]; css: string[]; tongue: Record<string, string[]> }; try { f = JSON.parse(files); } catch { return ""; }
  const { t } = split(path);
  // Данные страницы едут один раз: их забирает ContentDetailPage (window.__detail), адрес тот же, что спрашивает приложение. Просьба уходит после первого
  // кадра (а во вкладке, которую не видно, через полторы секунды): первым по узкой связи идут стили, файл меню и снимок первого экрана.
  // Файл меню стоит в шапке раньше (menuFirst); остальной код страницы первому экрану не нужен и берётся с низким приоритетом.
  return `<script>window.__detail={slug:"mahabhava",data:new Promise(function(ok){var on=0,go=function(){if(on++)return;ok(fetch("/api/content/detail?slug=mahabhava").then(function(r){return r.json()}))};requestAnimationFrame(function(){setTimeout(go,0)});setTimeout(go,1500)})}</script>`
    + [...f.js, ...(f.tongue[t.tag] ?? [])].filter((x) => !MENU.test(x)).map((x) => `<link rel="modulepreload" crossorigin fetchpriority="low" href="/${x}">`).join("") + `<style>html.first,html.first body{background:rgb(0,0,0)}</style>` + sheets(f.css).map((x) => `<link rel="stylesheet" crossorigin href="/${x}">`).join("");
}

/**
 * Слова страницы внутри #root: их видит поисковик, мессенджер и читатель без скриптов. React при первой отрисовке ставит на это место страницу.
 * Читателю со скриптами до той отрисовки экран виден прежним: слова начинаются ниже первого экрана. Сторож пустого экрана (ui/guard.js) их не считает.
 */
import { DHAMA_NAME, SECTIONS, pagesOf } from "../dhama/pages";
import { join, say, split } from "./langs";

const LOOK = `<style>#pre{height:100%;overflow:auto;padding-top:100vh;font:17px/1.47 -apple-system,BlinkMacSystemFont,"Helvetica Neue",Arial,sans-serif;color:var(--color-label,#86868b)}#pre>div{max-width:692px;margin:0 auto;padding:44px 22px}#pre a{color:inherit}</style><noscript><style>#pre{padding-top:0}</style></noscript>`;
const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;");
/** Все страницы сайта на языке страницы: тот же указатель, что стоит внизу каждой из них. */
function index(path: string): string {
  const { t, k } = split(path), a = (slug: string, words: string) => `<a href="${join(t, "/" + slug)}">${esc(words)}</a>`;
  return `<nav><p><a href="${join(t, "/")}">${DHAMA_NAME}</a></p><ul>${SECTIONS.map((s) => `<li>${a(s.slug, say(s.name, k))}${pagesOf(s.id).length ? `<ul>${pagesOf(s.id).map((p) => `<li>${a(p.slug, say(p.name, k))}</li>`).join("")}</ul>` : ""}</li>`).join("")}</ul></nav>`;
}
export const pre = (path: string, html: string) => `${LOOK}<div id="pre"><div>${html}${index(path)}</div></div>`;
/** Файл со словами страницы презентации: его собирает tools/seo/text.cjs. */
export const wordsAt = (path: string): string => { const { t, bare } = split(path); return `/seo/${t.tag}/${bare === "/" ? "home" : bare.slice(1)}`; };

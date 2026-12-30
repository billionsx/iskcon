/**
 * Слова страницы внутри #root: их видит поисковик, мессенджер и читатель без скриптов. React при первой отрисовке ставит на это место страницу.
 * Читателю со скриптами до той отрисовки экран виден прежним: слова начинаются ниже первого экрана. Сторож пустого экрана (ui/guard.js) их не считает.
 */
import { DHAMA_NAME, SECTIONS, pagesOf } from "../dhama/pages";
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
/** Файл со словами страницы презентации: его собирает tools/seo/text.cjs. */
export const wordsAt = (path: string): string => { const { t, bare } = split(path); return `/seo/${t.tag}/${bare === "/" ? "home" : bare.slice(1)}`; };

/** Снимок превью страницы презентации, 1200×630: public/share. У части без своего снимка стоит снимок Дхамы. */
const SHARES = ["about", "now", "lineage", "movement", "history", "companions", "goloka"];
export const shareOf = (slug: string): string => `/share/${slug === "" ? "home" : SHARES.includes(slug) ? slug : "about"}.jpg`;

/** Файлы, которые страница презентации попросит следующими: браузер берёт их сразу, а не по цепочке один за другим. Список пишет сборка (vite.config.ts → words). */
export function early(path: string, words: string, files: string): string {
  if (!words || !files) return "";
  let f: { js: string[]; css: string[]; tongue: Record<string, string[]> }; try { f = JSON.parse(files); } catch { return ""; }
  const hero = /^<!--hero (\S+) (\S+)-->/.exec(words), { t } = split(path);
  return (hero ? `<link rel="preload" as="image" href="${hero[1]}" media="(min-aspect-ratio: 4001/5000)" fetchpriority="high"><link rel="preload" as="image" href="${hero[2]}" media="(max-aspect-ratio: 4/5)" fetchpriority="high">` : "")
    + `<link rel="preload" as="fetch" crossorigin href="/api/content/detail?slug=-mahabhava">`
    + [...f.js, ...(f.tongue[t.tag] ?? [])].map((x) => `<link rel="modulepreload" crossorigin href="/${x}">`).join("") + f.css.map((x) => `<link rel="preload" as="style" crossorigin href="/${x}">`).join("");
}

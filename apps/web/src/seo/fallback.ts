/** Только для HTML, до которого дошли после файлов, API, книг и адресных страниц.
 * ASSETS возвращает index.html даже для несуществующего адреса. */
import { globalBar, footBar, type Menu } from "../dhama/menu/menu";
import { ROOTS, canonicalPath } from "../routes";
import { bookWork } from "../books";
import { isHome, dhamaPage, DHAMA_SLUGS } from "../dhama/pages";
import { ALL_LANGS, langAt, at } from "../dhama/langs";
import { open } from "../dhama/closed";
import { SEARCH_WORDS, isSearchPath, searchPath } from "../searchLocale";

const roots = new Set<string>(ROOTS);
// Прямые входы App.applyPath, которых нет в ROOTS; это не записи в базе.
const screens = new Set(["bogatstva", "path", "puja", "privacy", "downloader", "stories-tool",
  "book", "read", "person", "entity", "note", "center", "centers", "place", "doc",
  "restaurant", "post", "lichnosti-collection", "index.html"]);

export function appScreen(path: string): boolean {
  if (isSearchPath(path)) return true;
  if (/^\/(?:ru\/)?search\//.test(path)) return false;
  if (isHome(path) || dhamaPage(path) || path === "/mahabhava" || canonicalPath(path)) return true;
  const [, root, child] = path.split("/");
  if (!root) return path === "/";
  // В App.applyPath эти экраны открываются только по точному адресу.
  if (child && /^\/(japa|story|verse|promise|progress|ekadashi|path|puja|privacy|favorites|notes|cart|donate)\//.test(path)) return false;
  // Языковой префикс и адрес презентации не открывают произвольные вложенные страницы.
  if (child && (ALL_LANGS.some(l => l === root) || DHAMA_SLUGS.includes(root))) return false;
  return roots.has(root) || screens.has(root) || !!bookWork(root);
}

/** Те же три вида адресов, что в apps/api/src/routes/content.ts, GET /resolve.
 * Отсутствие русского имени НЕ означает отсутствие самой записи. */
export const LOOKUP = `SELECT
  EXISTS(SELECT 1 FROM entities WHERE id = ?1 AND status = 'published' AND ${open("?1")}) AS entity,
  EXISTS(SELECT 1 FROM content_items WHERE slug = ?2 AND type IN ('article','personality','center')) AS content,
  EXISTS(SELECT 1 FROM prayers WHERE slug = ?2) AS prayer,
  (SELECT value FROM entity_names WHERE entity_id = ?1 AND lang = 'ru' AND kind = 'canonical' AND ${open("?1")} LIMIT 1) AS name,
  (SELECT summary FROM entity_profiles WHERE entity_id = ?1 AND ${open("?1")}) AS summary`;

export interface Match { entity: number; content: number; prayer: number; name: string | null; summary: string | null }

export function missingPage(path: string, head: boolean, styles: unknown = null): Response {
  const ru = langAt(path)[0] === "ru", lang = ru ? "ru" : "en";
  const title = ru ? "Страница не найдена" : "Page not found";
  const home = ru ? "На главную" : "Home";
  const words = SEARCH_WORDS[lang];
  const search = words.title, placeholder = words.placeholder404, submit = words.submit;
  const resultLanguage = words.sourceNote;
  const menu: Menu = { l: lang, here: "404", name: title, tongues: { en: at("en"), ru: at("ru") } };
  const css = Array.isArray(styles) && styles.find(s => typeof s === "string" && /^assets\/standard-[a-zA-Z0-9_-]+\.css$/.test(s));
  const html = `<!doctype html><html lang="${lang}"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex, nofollow"><title>${title} · Mahābhāva Dhāma</title>
${css ? `<link rel="stylesheet" href="/${css}">` : ""}
<link rel="stylesheet" href="/seo/menu.css"><script type="module" src="/seo/menu.js"></script><script type="module" src="/seo/missing-search.js"></script>
<style>html{color-scheme:dark;background:var(--ground,black);color:var(--ink,CanvasText);font-family:var(--font-text,system-ui)}
body{margin:0}
main{padding:var(--sp-24,96px) var(--side,24px);min-height:65svh;box-sizing:border-box;display:grid;align-content:center;justify-items:center;text-align:center}h1{font-family:var(--font-display,system-ui);text-wrap:balance}
main a{display:inline-flex;align-items:center;min-height:44px;color:var(--accent,inherit);text-underline-offset:.22em}
.missing-search{display:grid;gap:var(--sp-3,12px);width:min(100%,34em);margin-block:var(--sp-content,32px) var(--sp-4,16px);text-align:left}
.missing-search label{font-weight:600}
.missing-search .search-fields{display:flex;flex-wrap:wrap;gap:var(--sp-2,8px)}
.missing-search input,.missing-search button{font:inherit;min-height:44px;box-sizing:border-box;border:0;letter-spacing:var(--k-body,normal)}
.missing-search input{flex:1 1 12em;min-width:0;padding:0 var(--sp-4,16px);border-radius:var(--radius-s,18px);background:var(--ground-2,Canvas);color:var(--ink,CanvasText)}
.missing-search input::placeholder{color:inherit;opacity:.72}
.missing-search button{flex:0 0 auto;min-width:44px;padding:0 var(--sp-6,24px);border-radius:var(--radius-s,18px);background:var(--accent,CanvasText);color:var(--on-accent,Canvas);cursor:pointer}
.missing-search :focus-visible{outline:2px solid var(--accent,CanvasText);outline-offset:var(--sp-1,4px)}
.missing-search .search-language{margin:0;color:var(--ink-2,CanvasText)}</style></head>
<body class="dhs">${globalBar(menu)}<main><p class="t-body">Mahābhāva Dhāma · 404</p><h1 class="t-title">${title}</h1><form class="missing-search t-body" action="${searchPath(lang)}" method="get" role="search"><label for="missing-query">${search}</label><div class="search-fields"><input id="missing-query" type="search" name="q" maxlength="120" required pattern=".*\\S.*" autocomplete="off" enterkeyhint="search" placeholder="${placeholder}"${resultLanguage ? ' aria-describedby="missing-search-language"' : ""}><button type="submit">${submit}</button></div>${resultLanguage ? '<p class="search-language t-card" id="missing-search-language">' + resultLanguage + "</p>" : ""}</form><a class="t-body" href="${at(lang)}">${home}</a></main>${footBar(menu)}</body></html>`;
  return new Response(head ? null : html, { status: 404, headers: {
    "Content-Type": "text/html; charset=utf-8", "Content-Language": lang,
    "Cache-Control": "no-store", "X-Robots-Tag": "noindex, nofollow",
    "X-Content-Type-Options": "nosniff", "Content-Security-Policy": "default-src 'none'; script-src 'self'; font-src 'self'; img-src 'self' data:; style-src 'self' 'unsafe-inline'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'",
  } });
}

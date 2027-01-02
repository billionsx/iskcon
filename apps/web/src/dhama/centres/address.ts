import { LANG_LIST, type Lang } from "../langs";

const BASE = "iskcon/centers";
const PAGE = new RegExp(`^/(?:(${LANG_LIST.join("|")})/)?${BASE}(?:/([a-z0-9](?:[a-z0-9-]{0,62}[a-z0-9])?))?/?$`, "i");
export const CENTRE_LANGS = ["en", "ru"] as const;
export type CentreLang = typeof CENTRE_LANGS[number];
export function centrePath(l: CentreLang, slug?: string): string {
  return (l === "ru" ? "/ru/" : "/") + BASE + (slug ? "/" + slug : "");
}
/** Public directory and detail only. Legacy edit/schedule/etc. stay in their own routes.
 * Worker integration and the SITE_PAGES row are reserved for Claude's acceptance. */
export function centresAt(path: string): {page?: string;lang?: Lang;slug?: string;move?: string;temp?: boolean} | null {
  const m = PAGE.exec(path);
  if (!m) return null;
  const want = (m[1]?.toLowerCase() ?? "en") as Lang;
  const opened = want === "en" || want === "ru";
  const lang: CentreLang = want === "ru" ? "ru" : "en";
  const slug = m[2]?.toLowerCase();
  const to = centrePath(lang, slug);
  return path === to ? { page: `/centres-pages/${lang}${slug ? "-detail" : ""}`, lang, ...(slug ? { slug } : {}) } : {move:to,temp:!opened};
}


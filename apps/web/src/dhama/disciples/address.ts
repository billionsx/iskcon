/** Адреса страницы учеников Шрилы Прабхупады: /disciples, /ru/disciples, /hi/disciples, /bn/disciples. */
import { LANG_LIST, langsOf, type Lang } from "../langs";
const PAGE = new RegExp(`^/(?:(${LANG_LIST.join("|")})/)?disciples(/)?$`, "i");
export function disciplesAt(path: string): { page?: string; lang?: Lang; move?: string; temp?: boolean } | null {
  const m = PAGE.exec(path); if (!m) return null;
  const want = (m[1]?.toLowerCase() ?? "en") as Lang, open = langsOf("disciples").includes(want), lang = open ? want : "en", to = `${lang === "en" ? "" : "/" + lang}/disciples`;
  return path === to ? { page: `/disciples-pages/${lang}`, lang } : { move: to, temp: !open };
}

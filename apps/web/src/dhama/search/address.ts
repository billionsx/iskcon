/** Адреса поиска: /search и /ru/search. Запрос и уточнения стоят в адресе: ?q=…&tab=…&at=…&who=…&from=…&to=…&dhama=1, окно связей — #вид:номер. */
import { LANG_LIST, langsOf, type Lang } from "../langs";
const PAGE = new RegExp(`^/(?:(${LANG_LIST.join("|")})/)?search(/)?$`, "i");
export function searchAt(path: string): { page?: string; lang?: Lang; move?: string; temp?: boolean } | null {
  const m = PAGE.exec(path); if (!m) return null;
  const want = (m[1]?.toLowerCase() ?? "en") as Lang, open = langsOf("search").includes(want), lang = open ? want : "en", to = `${lang === "en" ? "" : "/" + lang}/search`;
  return path === to ? { page: `/search-pages/${lang}`, lang } : { move: to, temp: !open };
}

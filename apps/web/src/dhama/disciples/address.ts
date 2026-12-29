/** Адреса страницы учеников Шрилы Прабхупады: /disciples и /ru/disciples. */
const PAGE = /^\/(?:(ru|en)\/)?disciples(\/)?$/i;
export function disciplesAt(path: string): { page?: string; lang?: "ru" | "en"; move?: string } | null {
  const m = PAGE.exec(path); if (!m) return null;
  const lang = m[1]?.toLowerCase() === "ru" ? "ru" : "en", to = `${lang === "ru" ? "/ru" : ""}/disciples`;
  return path === to ? { page: `/disciples-pages/${lang}`, lang } : { move: to };
}

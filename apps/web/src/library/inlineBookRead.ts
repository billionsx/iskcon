/** Уже открытые отдельные страницы чтения двух аудиокниг.
 * Это переход к иной оболочке, не маршрут старого ридера или аудиоплеера. */
export function inlineBookReadHref(work: string, lang: "ru" | "en"): string | null {
  if (lang !== "ru" && lang !== "en") return null;
  const id = work === "prema-pradipa" ? "prema-pradipa"
    : work === "harinama-cintamani" ? "sri-harinama-cintamani" : null;
  return id ? (lang === "ru" ? "/ru" : "") + "/acharya-books/works/" + id : null;
}

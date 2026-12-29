/** Адреса книги dāsa «GAURANGA!»: /gauranga-book и /gauranga-book/read, русские под /ru. Файлы русской книги лежат в /gauranga-book, английской в /gauranga-book/en, и отдаются как загрузка. */
const PAGE = /^\/(?:(ru|en)\/)?gauranga-book(\/read)?(\/)?$/i;
export const BOOK_FILE = /^\/gauranga-book\/(en\/)?GAURANGA\.(epub|pdf)$/;
/** Имя скачанного файла на языке книги. */
export const bookName = (en: boolean) => (en ? "GAURANGA! The Path from Egoism to Pure Love" : "GAURANGA! Путь от эгоизма к чистой любви");

export function bookAt(path: string): { page?: string; lang?: "ru" | "en"; move?: string } | null {
  const m = PAGE.exec(path); if (!m) return null;
  const lang = m[1]?.toLowerCase() === "ru" ? "ru" : "en", to = `${lang === "ru" ? "/ru" : ""}/gauranga-book${m[2] ? "/read" : ""}`;
  return path === to ? { page: `/book-pages/${lang}-${m[2] ? "read" : "index"}`, lang } : { move: to };
}

/** Адреса книги dāsa «GAURANGA!»: /gauranga-book и /gauranga-book/read, на остальных языках под /ru, /hi, /bn. Файлы русской книги лежат в /gauranga-book, остальных в /gauranga-book/<язык>, и отдаются как загрузка. */
import { at, isOpen, type Lang } from "../langs";

const PAGE = /^\/(?:(ru|en|hi|bn)\/)?gauranga-book(\/read)?(\/)?$/i;
export const BOOK_FILE = /^\/gauranga-book\/(?:(en|hi|bn)\/)?GAURANGA\.(epub|pdf)$/;
/** Название книги на её языке: оно же имя скачанного файла. */
export const BOOK_NAME: Record<Lang, string> = {
  en: "GAURANGA! The Path from Egoism to Pure Love", ru: "GAURANGA! Путь от эгоизма к чистой любви",
  hi: "GAURANGA! अहंकार से शुद्ध प्रेम का मार्ग", bn: "GAURANGA! অহংকার থেকে শুদ্ধ প্রেমের পথ",
};
/** Папка с файлами книги. */
export const bookFiles = (l: Lang) => `/gauranga-book${l === "ru" ? "" : `/${l}`}`;

export function bookAt(path: string): { page?: string; lang?: Lang; move?: string } | null {
  const m = PAGE.exec(path); if (!m) return null;
  const want = (m[1]?.toLowerCase() ?? "en") as Lang, lang = isOpen(want, "gauranga-book") ? want : "en", to = at(lang, "gauranga-book" + (m[2] ? "/read" : ""));
  return path === to ? { page: `/book-pages/${lang}-${m[2] ? "read" : "index"}`, lang } : { move: to };
}

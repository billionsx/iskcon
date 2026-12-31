/** Адреса книги dāsa «GAURANGA!»: /gauranga-book и /gauranga-book/read, на остальных языках под /ru, /hi, /bn. Файлы русской книги лежат в /gauranga-book, остальных в /gauranga-book/<язык>, и отдаются как загрузка. */
import { noteSlugs as notes } from "../langs";
import { at, isOpen, langAt, tongueOf, type Lang } from "../langs";

const PAGE = /^\/(?:(ru|en|hi|bn)\/)?gauranga-book(\/read)?(\/)?$/i;
export const BOOK_FILE = /^\/gauranga-book\/(?:(en|hi|bn)\/)?GAURANGA\.(epub|pdf)$/;
/** Название книги на её языке: оно же имя скачанного файла. */
export const BOOK_NAME: Record<Lang, string> = {
  en: "GAURANGA! The Path from Egoism to Pure Love", ru: "GAURANGA! Путь от эгоизма к чистой любви",
  hi: "GAURANGA! अहंकार से शुद्ध प्रेम का मार्ग", bn: "GAURANGA! অহংকার থেকে শুদ্ধ প্রেমের পথ",
};
/** Папка с файлами книги. */
export const bookFiles = (l: Lang) => `/gauranga-book${l === "ru" ? "" : `/${l}`}`;

export function sClassAt(path: string): { page?: string; lang?: string; move?: string } | null {
  const [language, slug] = langAt(path.toLowerCase().replace(/^\/en\//, "/"));
  if (slug === "s-class") {
    const to = at(language, slug);
    return path === to ? { page: "/book-pages/" + language + "-s-class", lang: tongueOf(language).tag } : { move: to };
  }
  return null;
}

export function bookAt(path: string): { page?: string; lang?: Lang; move?: string } | null {
  const note = /^\/ru\/dasa\/([a-z0-9-]+)\/?$/.exec(path);
  if (note && notes.includes(note[1])) {
    const to = at("ru", "dasa/" + note[1]);
    return path === to ? { page: "/book-pages/notes/" + note[1], lang: "ru" } : { move: to };
  }
  const author = /^\/(?:(ru|en|hi|bn)\/)?dasa\/?$/i.exec(path);
  if (author) {
    const l = (author[1]?.toLowerCase() ?? "en") as Lang, to = at(l, "dasa");
    return path === to ? { page: "/book-pages/" + l + "-author", lang: l } : { move: to };
  }
  const m = PAGE.exec(path); if (!m) return null;
  const want = (m[1]?.toLowerCase() ?? "en") as Lang, lang = isOpen(want, "gauranga-book") ? want : "en", to = at(lang, "gauranga-book" + (m[2] ? "/read" : ""));
  return path === to ? { page: `/book-pages/${lang}-${m[2] ? "read" : "index"}`, lang } : { move: to };
}

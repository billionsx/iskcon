/**
 * ОБОЛОЧКА И ЯЗЫК ИНТЕРФЕЙСА (29.12.2026).
 *
 * Книжные экраны ISKCON ONE LOVE (полка, книга, глава, стих, избранное, заметки, плеер) работают в двух оболочках:
 *   · приложение ISKCON ONE LOVE — по-русски, в корне сайта, как и раньше;
 *   · «Книги Шрилы Прабхупады» на сайте Махабхава Дхамы (library.html) — на двух языках, без остальных служб приложения.
 *
 * Русская строка в коде и есть ключ: tx("Содержание"). В приложении она возвращается как есть. В библиотеке подпись берётся
 * из словаря (src/library/en.json, src/library/ru.json), который кладёт в globalThis.__TX её точка входа. Полноту словаря
 * сторожит tools/library/words-lint.cjs.
 */
export type Lang = "ru" | "en";

const at = typeof window === "undefined" ? "" : window.location.pathname;
/** Полки библиотеки и их корни без языка: английская стоит в корне сайта, русская под /ru. Экраны у полок одни, книги и закладки свои. */
export const SHELVES = { prabhupada: "/prabhupada-books", acharya: "/acharya-books", about: "/books-about-prabhupada" } as const;
export type Shelf = keyof typeof SHELVES;
const ROOTS = Object.values(SHELVES).join("|"), AT = new RegExp(`^(/ru)?(${ROOTS})(?=/|$)`);
const m = AT.exec(at);
export const SHELF: Shelf = m?.[2] === SHELVES.acharya ? "acharya" : m?.[2] === SHELVES.about ? "about" : "prabhupada";
export const BOOKS_ROOT: string = SHELVES[SHELF];

/** Открыта библиотека Махабхава Дхамы, а не приложение. */
export const LIB = !!m;
export const LANG: Lang = m && !m[1] ? "en" : "ru";
export const LOCALE = LANG === "en" ? "en-US" : "ru-RU";
/** Начало адресов книги: «» в приложении, «/prabhupada-books» и «/ru/prabhupada-books» в библиотеке. */
export const BASE = m ? m[0] : "";
export const baseOf = (lang: Lang): string => (lang === "ru" ? "/ru" : "") + BOOKS_ROOT;
/** Имя, которым подписаны заметки, карточки и файлы. */
export const BRAND = LIB ? "Mahābhāva Dhāma" : "ISKCON ONE LOVE";

const dict = (): Record<string, string> | undefined => (globalThis as { __TX?: Record<string, string> }).__TX;

/** Подпись на языке страницы; {0}, {1}… заменяются значениями. */
export function tx(ru: string, ...a: unknown[]): string {
  const s = dict()?.[ru] ?? ru.split("#")[0];      // после «#» стоит пометка для словаря: «Назад#глава» — предыдущая глава, а не возврат
  return a.length ? s.replace(/\{(\d)\}/g, (_, i: string) => String(a[+i] ?? "")) : s;
}

/** Слово при числе по-английски: в словаре под русским ключом лежит «chapter|chapters». */
export function txPlural(n: number, one: string): string | null {
  if (LANG !== "en") return null;
  const [s, p] = (dict()?.[one] ?? one).split("|");
  return n === 1 ? s : p ?? s;
}

/** Избранное, заметки, место чтения и плеер у двух оболочек свои: адрес сайта один, хранилище браузера тоже. */
export const OWN = !LIB ? "" : SHELF === "prabhupada" ? "mdb:" : `mdb-${SHELF}:`;

/** Подпись сохранена на другом языке: место чтения, избранное и заметки у двух языков общие, а показываем их на языке страницы. */
export const foreign = (s?: string | null): boolean => LIB && !!s && (LANG === "en" ? /[а-яё]/i.test(s) : !/[а-яё]/i.test(s) && /[a-z]{3}/i.test(s));

/** Адрес книги без корня библиотеки: «/ru/prabhupada-books/bhagavad-gita/2» → «/bhagavad-gita/2». Так место хранится на любом языке. */
export const offBase = (path: string): string => path.replace(/^https?:\/\/[^/]+/, "").replace(AT, "") || "/";
/** Сохранённый адрес на языке открытой страницы. */
export const onBase = (path: string): string => (LIB ? (BASE + offBase(path)).replace(/\/+$/, "") || BASE : path);
/** Предлог не остаётся в конце строки, короткое составное слово не рвётся по дефису: только на сайте Махабхава Дхамы, приложение показывает слова как есть. */
export const tie = (x: string): string => (LIB ? x.replace(/(^|[\s«„(])([А-Яа-яЁё]{1,2}|для|при|над|под|без|про|или) (?=\S)/g, "$1$2\u00a0").replace(/[\p{L}\d]+(?:-[\p{L}\d]+)+/gu, (w) => (w.length <= 18 ? w.replace(/-/g, "\u2011") : w)) : x);

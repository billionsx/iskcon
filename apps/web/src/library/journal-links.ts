/** Связь читаемой части журнала с каталогом всех зарегистрированных материалов.
 * Не отождествляет издания и не разрешает чтение других материалов. */
import { at, isOpen } from "../dhama/langs";

export const journalCollection = (work: string, l: "ru" | "en"): { href: string; label: string } | null => {
  const slug = "acharya-books/works/the-harmonist-shree-sajjanatoshani";
  if (work !== "bstharmonist" || (l !== "ru" && l !== "en") || !isOpen(l, slug)) return null;
  return { href: at(l, slug), label: l === "ru" ? "Все материалы журнала" : "All journal materials" };
};

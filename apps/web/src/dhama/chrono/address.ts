/** Адреса хронологии Парампары: /parampara-chronology, /ru/parampara-chronology и дальше на всех вариантах языков из ../langs.ts. */
import { at, isOpen, langAt, tongueOf, type AnyLang } from "../langs";
import { CHRONO } from "../pages";
export function chronoAt(path: string): { page?: string; lang?: string; move?: string; temp?: boolean } | null {
  const [l, slug] = langAt(path.toLowerCase()) as [AnyLang, string]; if (slug !== CHRONO) return null; if (!isOpen(l, slug)) return { move: at("en", slug), temp: true };
  const to = at(l, slug); return path === to ? { page: `/chrono-pages/${l}`, lang: tongueOf(l).tag } : { move: to };
}

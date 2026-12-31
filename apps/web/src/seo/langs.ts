/**
 * Адрес → язык и место страницы. Языки и то, какая страница на каком языке открыта, знает один список: ../dhama/langs.ts.
 */
import { at, tongueOf, langAt, type Lang, type Tongue } from "../dhama/langs";

/** /ru/history → { l: "ru", t, slug: "history", bare: "/history" }; /ru → { l: "ru", t, slug: "", bare: "/" }. */
export function split(path: string): { l: Lang; t: Tongue; slug: string; bare: string } { const [l, slug] = langAt(path) as [Lang, string]; return { l, t: tongueOf(l), slug, bare: "/" + slug }; }
/** Та же страница на языке: join("hi", "/history") → /hi/history. */
export const join = (l: Lang, bare: string): string => at(l, bare.slice(1));

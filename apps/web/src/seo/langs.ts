/**
 * Языки глазами поисковика. Своего списка здесь нет: языки сайта названы в LANGS (dhama/persons/address.ts).
 * Адрес на другом языке это та же страница с другим началом: /history, /ru/history, /hi/history. Есть ли она, решает policy.isOpen.
 */
import { LANGS } from "../dhama/persons/address";

export interface Tongue { prefix: string; tag: string; og: string; label: string; /** false — язык ещё собирается: его адреса поисковику закрыты. */ open?: boolean }
export const TONGUES = Object.values(LANGS) as Tongue[];
/** Адрес → язык и место страницы без языка: /ru/history → { ru, "/history" }; /ru → { ru, "/" }. */
export function split(path: string): { t: Tongue; k: number; bare: string } {
  const k = TONGUES.findIndex((x) => x.prefix && (path === x.prefix || path.startsWith(x.prefix + "/"))), n = k < 0 ? TONGUES.findIndex((x) => !x.prefix) : k, t = TONGUES[n];
  return { t, k: n, bare: path.slice(t.prefix.length) || "/" };
}
export const join = (t: Tongue, bare: string): string => (bare === "/" ? t.prefix || "/" : t.prefix + bare);
/** Слово на языке страницы из пары или списка по порядку языков; перевода нет — английское. */
export const say = (words: readonly string[], k: number): string => words[k] ?? words[0];

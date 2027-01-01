/** Exact BG citation lookup, deliberately separate from the full-text index.
 * An explicit citation never becomes a fuzzy word hit. No guessed range or language fallback.
 */
import { BOOKS } from "../books";
import { bookPath, versePath } from "../bookPath";
import { LANG, LIB } from "../i18n";
import { ready, store } from "./shell";
import type { Hit } from "./search";

type RequestRef = { chapter: number; first: number; last: number | null };
type Source = { lang: string; in?: string; root: string | null; route: string | null };
type Load = (url: string, signal: AbortSignal) => Promise<unknown | null>;
export type ExactMatch = { kind: "found"; hit: Hit; href: string; label: string; text: string };
export type ReferenceResult = ExactMatch | { kind: "absent" | "unavailable" };

export function parseBgReference(query: string): RequestRef | null {
  const q = query.normalize("NFC").replace(/[\u2010-\u2015\u2212\u2043\uFE58\uFE63\uFF0D]/g, "-").trim();
  const m = /^(?:bg|бг|bhagavad[- ]g[iī]t[aā]|бхагавад[- ]гита)\s+(\d{1,3})\s*\.\s*(\d{1,4})(?:\s*-\s*(\d{1,4}))?$/iu.exec(q);
  if (!m) return null;
  return { chapter: Number(m[1]), first: Number(m[2]), last: m[3] === undefined ? null : Number(m[3]) };
}
const obj = (x: unknown): x is Record<string, unknown> => !!x && typeof x === "object" && !Array.isArray(x);
const text = (x: unknown): string => typeof x === "string" ? x.replace(/<br\s*\/?>/gi, " ").replace(/<[^>]*>/g, "").replace(/&nbsp;|&#160;|&#xa0;/gi, " ").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&").replace(/\s+/g, " ").trim() : "";
const short = (s: string) => s.length > 220 ? s.slice(0, 220).replace(/\s+\S*$/, "") + " …" : s;

export async function resolveBgReference(ref: RequestRef, source: Source, load: Load, signal: AbortSignal): Promise<ReferenceResult> {
  signal.throwIfAborted();
  const { chapter, first, last } = ref;
  const { lang, root, route } = source;
  if ((lang !== "ru" && lang !== "en") || !root || !route || (source.in && source.in !== lang) || !new RegExp("^/media/library/app/bg/" + lang + "/[0-9a-f]{10}/$").test(root)) return { kind: "unavailable" };
  if (!Number.isSafeInteger(chapter) || !Number.isSafeInteger(first) || chapter < 1 || first < 1 || (last !== null && (!Number.isSafeInteger(last) || last <= first))) return { kind: "absent" };
  const data = await load(root + "l/" + chapter + ".json", signal);
  signal.throwIfAborted();
  if (data === null) return { kind: "absent" };
  if (!obj(data) || !Array.isArray(data.verses) || (data.number !== undefined && String(data.number) !== String(chapter))) throw new Error("Invalid chapter");
  const matches: string[] = [];
  for (const row of data.verses) {
    if (!obj(row) || typeof row.ref !== "string") continue;
    const m = /^([1-9]\d*)\.([1-9]\d*)(?:-([1-9]\d*))?$/.exec(row.ref);
    if (!m || Number(m[1]) !== chapter) continue;
    const a = Number(m[2]), b = m[3] === undefined ? a : Number(m[3]);
    if (!Number.isSafeInteger(a) || !Number.isSafeInteger(b) || b < a || (m[3] !== undefined && b === a)) continue;
    // A single number may name a member of one published group. An explicit
    // interval must equal one published group: never silently widen or combine it.
    if (last === null ? a <= first && first <= b : a === first && b === last) matches.push(row.ref);
  }
  if (!matches.length) return { kind: "absent" };
  if (matches.length !== 1) throw new Error("Ambiguous verse");
  const canonical = matches[0];
  const verse = await load(root + "v/" + encodeURIComponent(canonical) + ".json", signal);
  signal.throwIfAborted();
  if (verse === null) return { kind: "unavailable" };
  if (!obj(verse) || verse.ref !== canonical || verse.division !== "bg." + chapter || (verse.division_number !== undefined && String(verse.division_number) !== String(chapter))) throw new Error("Invalid verse");
  const blocks = Array.isArray(verse.blocks) ? verse.blocks.flatMap(b => Array.isArray(b) ? [b[1]] : []) : [];
  const snippet = [verse.translation, verse.translit, verse.devanagari, verse.words, verse.purport, ...blocks].map(text).find(Boolean);
  if (!snippet) return { kind: "unavailable" };
  const href = versePath("bg", { divisionId: "bg." + chapter, number: chapter }, canonical, route);
  if (!href) throw new Error("Invalid verse address");
  return { kind: "found", hit: { work: "bg", unit: canonical, exact: true }, href, label: text(verse.label) || canonical, text: short(snippet) };
}
const load: Load = async (url, signal) => {
  const r = await fetch(url, { signal });
  if (r.status === 404) return null;
  if (!r.ok) throw new Error(String(r.status));
  return r.json();
};
export function resolveLibraryBgReference(ref: RequestRef, signal: AbortSignal): Promise<ReferenceResult> {
  const edition = LIB && BOOKS.bg ? ready("bg") : undefined;
  return resolveBgReference(ref, { lang: LANG, in: edition?.in, root: edition ? store("bg") : null, route: edition ? bookPath("bg") : null }, load, signal);
}

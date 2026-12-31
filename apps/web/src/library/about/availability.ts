/** Полка и отдельная книга открываются лишь по сверенной ведомости двух полных сборок. */
import ready from "./ready.json";
import verified from "./verified.json";
export const ABOUT_ROOT = "/books-about-prabhupada";
type Entry = { rev: string; words: number; chapters: number; verses: number; parts?: number; prose?: number; soon?: number };
type ReadyPair = Record<"en" | "ru", Record<string, Entry>>;
export type Proof = { rev: string; chapters: string[]; additional: string[]; sourcePaths: string[]; sourceManifestSha256: string; compiledTocSha256: string };
type ProofPair = Record<"en" | "ru", Record<string, Proof>>;
// Шрила Прабхупада-лиламрита: официальные оглавления Vedabase /library/spl/{1,2}/ одинаковы по адресам.
export const SPL_CHAPTERS = Array.from({length: 65}, (_, i) => `${i < 36 ? 1 : 2}.${i + 1}`);
export const SPL_ADDITIONAL = [
  "1.preface", "1.acknowledgments", "1.introduction", "1.invocation", "1.foreword-1st-ed-vol-1", "1.foreword-1st-ed-vol-2", "1.foreword-1st-ed-vol-3", "1.foreword-1st-ed-vol-4", "1.prayer-lotus-feet-krsna", "1.markine-bhagavata-dharma",
  "2.preface", "2.acknowledgments", "2.introduction", "2.foreword-1st-ed-vol-5", "2.foreword-1st-ed-vol-6", "2.preface-1st-print-prabhupada-lila", "2.introduction-1st-print-prabhupada-lila", "2.gaura-arati", "2.letter-to-pope-paul-vi",
];
export const SPL_SOURCE = ["", "1", "2", ...SPL_CHAPTERS.map((x) => x.replace(".", "/")), ...SPL_ADDITIONAL.map((x) => x.replace(".", "/"))];
const exact = (got: string[], want: string[]) => got.length === want.length && new Set(got).size === got.length && want.every((x) => got.includes(x));
const sha = (s: string) => /^[a-f0-9]{64}$/.test(s);
function complete(id: string, x?: Entry, p?: Proof): boolean {
  if (!x || !p || !/^[a-f0-9]{10}$/.test(x.rev) || p.rev !== x.rev || !sha(p.sourceManifestSha256) || !sha(p.compiledTocSha256) || x.words <= 0 || x.chapters <= 0 || x.soon) return false;
  // Другие книги требуют собственной сверенной ведомости, не наследуют число глав первой книги.
  return id === "spl" && x.chapters === 65 && x.parts === 2 &&
    exact(p.chapters, SPL_CHAPTERS) && p.chapters.every((c, i) => c === SPL_CHAPTERS[i]) &&
    exact(p.additional, SPL_ADDITIONAL) && exact(p.sourcePaths, SPL_SOURCE);
}
export function completePairs(r: ReadyPair, p: ProofPair): ReadyPair {
  const ids = Object.keys(r.en).filter((id) => complete(id, r.en[id], p.en[id]) && complete(id, r.ru[id], p.ru[id]));
  return { en: Object.fromEntries(ids.map((id) => [id, r.en[id]])), ru: Object.fromEntries(ids.map((id) => [id, r.ru[id]])) };
}
export const ABOUT_READY = completePairs(ready as ReadyPair, verified as ProofPair);
export const ABOUT_OPEN = Object.keys(ABOUT_READY.en).length > 0;

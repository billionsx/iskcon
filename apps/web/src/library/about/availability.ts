/** Полка и отдельная книга открываются лишь по сверенной ведомости двух полных сборок. */
import ready from "./ready.json";
import verified from "./verified.json";
import approved from "./approved.json";
export const ABOUT_ROOT = "/books-about-prabhupada";
type Lang = "en" | "ru";
type Entry = { rev: string; words: number; chapters: number; verses: number; parts?: number; prose?: number; soon?: number; in?: string };
type ReadyPair = Record<"en" | "ru", Record<string, Entry>>;
export type FileProof = { path: string; sha256: string };
export type Proof = { language: Lang; rev: string; chapters: string[]; additional: string[]; sourcePaths: string[]; sourceFiles: FileProof[]; sourceManifestSha256: string; compiledTocSha256: string };
type ProofPair = Record<Lang, Record<string, Proof>>;
// Независимый pin приёмки: в approved.json только ведомость, проверенная по
// действительным байтам обоих изданий и принятая Claude. Не генерировать из ready/verified.
export type Approval = Pick<Proof, "language" | "rev" | "sourceFiles" | "sourceManifestSha256" | "compiledTocSha256"> & { words: number };
export type ApprovedPair = Record<Lang, Record<string, Approval>>;
// Шрила Прабхупада-лиламрита: официальные оглавления Vedabase /library/spl/{1,2}/ одинаковы по адресам.
export const SPL_CHAPTERS = Array.from({length: 65}, (_, i) => `${i < 36 ? 1 : 2}.${i + 1}`);
export const SPL_ADDITIONAL = [
  "1.preface", "1.acknowledgments", "1.introduction", "1.invocation", "1.foreword-1st-ed-vol-1", "1.foreword-1st-ed-vol-2", "1.foreword-1st-ed-vol-3", "1.foreword-1st-ed-vol-4", "1.prayer-lotus-feet-krsna", "1.markine-bhagavata-dharma",
  "2.preface", "2.acknowledgments", "2.introduction", "2.foreword-1st-ed-vol-5", "2.foreword-1st-ed-vol-6", "2.preface-1st-print-prabhupada-lila", "2.introduction-1st-print-prabhupada-lila", "2.gaura-arati", "2.letter-to-pope-paul-vi",
];
export const SPL_SOURCE = ["", "1", "2", ...SPL_CHAPTERS.map((x) => x.replace(".", "/")), ...SPL_ADDITIONAL.map((x) => x.replace(".", "/"))];
const exact = (got: unknown, want: string[]): got is string[] => Array.isArray(got) && got.length === want.length && new Set(got).size === got.length && want.every((x) => got.includes(x));
const ordered = (got: unknown, want: string[]) => exact(got, want) && got.every((x, i) => x === want[i]);
const sha = (s: unknown): s is string => typeof s === "string" && /^[a-f0-9]{64}$/.test(s) && !/^([a-f0-9])\1{63}$/.test(s);
function fileMap(files: unknown): Map<string, string> | null {
  if (!Array.isArray(files) || files.length !== SPL_SOURCE.length ||
      files.some(x => !x || typeof x.path !== "string" || !sha(x.sha256))) return null;
  const paths = files.map(x => x.path), hashes = files.map(x => x.sha256);
  // Не принимать повтор имени или одних и тех же байтов под разными именами.
  // При подлинном исключении нужна отдельная редакционная сверка, а не ослабление гейта.
  if (!exact(paths, SPL_SOURCE) || new Set(hashes).size !== hashes.length) return null;
  return new Map(files.map(x => [x.path, x.sha256]));
}
function complete(id: string, l: Lang, x?: Entry, p?: Proof, a?: Approval): boolean {
  if (id !== "spl" || !x || !p || !a || typeof x.rev !== "string" || !/^[a-f0-9]{10}$/.test(x.rev) ||
      p.rev !== x.rev || a.rev !== x.rev || p.language !== l || a.language !== l ||
      x.in !== undefined || !Number.isSafeInteger(x.words) || x.words <= 0 || x.words !== a.words ||
      x.chapters !== 65 || x.parts !== 2 || x.verses !== 0 || x.prose !== 1 ||
      (x.soon !== undefined && x.soon !== 0)) return false;
  if (!sha(p.sourceManifestSha256) || !sha(p.compiledTocSha256) ||
      p.sourceManifestSha256 !== a.sourceManifestSha256 || p.compiledTocSha256 !== a.compiledTocSha256 ||
      !ordered(p.chapters, SPL_CHAPTERS) || !ordered(p.additional, SPL_ADDITIONAL) || !exact(p.sourcePaths, SPL_SOURCE)) return false;
  const files = fileMap(p.sourceFiles), pins = fileMap(a.sourceFiles);
  return !!files && !!pins && SPL_SOURCE.every(path => files.get(path) === pins.get(path));
}
export function completePairs(r: ReadyPair, p: ProofPair, a: ApprovedPair = approved as ApprovedPair): ReadyPair {
  const ids = Object.keys(r?.en ?? {}).filter((id) => complete(id, "en", r.en[id], p?.en?.[id], a?.en?.[id]) && complete(id, "ru", r.ru?.[id], p?.ru?.[id], a?.ru?.[id]));
  return { en: Object.fromEntries(ids.map((id) => [id, r.en[id]])), ru: Object.fromEntries(ids.map((id) => [id, r.ru[id]])) };
}
export const ABOUT_READY = completePairs(ready as ReadyPair, verified as ProofPair);
export const ABOUT_OPEN = Object.keys(ABOUT_READY.en).length > 0;

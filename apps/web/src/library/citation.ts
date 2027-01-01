/** Сборка страниц. Текст живёт только в файлах соответствующей версии книги. */
import { versePath } from "../bookPath";
import { libBase, libSides } from "./server";

type Language = "ru" | "en";
export interface CitationKey {
  work: string;
  ref: string;
  part: "verse" | "translit" | "translation" | "synonyms" | "purport";
  from?: string;
  to?: string;
  mark?: string;
}
export interface Citation { text: string; rev: string; href: string; ref: string }
interface Verse {
  ref: string;
  division: string;
  division_number: string | number;
  devanagari?: string | null;
  translit?: string | null;
  translation?: string | null;
  words?: string | null;
  purport?: string | null;
  blocks?: [string, string][];
}
export type ReadVerse = (lang: Language, work: string, rev: string, ref: string) => Promise<Verse | null>;

// Формат tools/library/compile.py: только words и blocks содержат разметку.
function plain(html: string): string {
  return html.replace(/<br\s*\/?>/gi, "\n").replace(/<[^>]*>/g, "")
    .replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&");
}

function covers(group: string, ref: string): boolean {
  if (group === ref) return true;
  const m = /^(.*?)(\d+)-(\d+)$/.exec(group);
  if (!m || !ref.startsWith(m[1])) return false;
  const n = ref.slice(m[1].length);
  return /^\d+$/.test(n) && +m[2] <= +n && +n <= +m[3];
}

/** Чтение из уже собранного дерева library/app. Отсутствующий файл — null;
 * ошибки доступа и разбора нельзя превращать в отсутствие цитаты. */
export function libraryReader(load: (path: string) => Promise<unknown>): ReadVerse {
  return async (lang, work, rev, ref) => {
    const root = "library/app/" + work + "/" + lang + "/" + rev + "/";
    const direct = await load(root + "v/" + ref + ".json");
    if (direct) return direct as Verse;
    // Отдельного файла для номера внутри слитого стиха нет.
    if (!/^(?:[\w-]+\.)*\d+$/.test(ref)) return null;
    const id = ref.includes(".") ? ref.slice(0, ref.lastIndexOf(".")) : "1";
    const chapter = await load(root + "l/" + id + ".json") as { verses?: { ref: string }[] } | null;
    const group = chapter?.verses?.find(row => covers(row.ref, ref));
    if (!group || group.ref === ref) return null;
    return await load(root + "v/" + group.ref + ".json") as Verse | null;
  };
}

export async function resolveCitation(key: CitationKey, lang: Language, read: ReadVerse): Promise<Citation | null> {
  const id = key.work === "brs" ? "nod" : key.work;
  const side = libSides.find(s => s.books.some(b => b.id === id));
  const book = side?.books.find(b => b.id === id);
  const edition = side?.ready[lang]?.[id];
  if (!book || !side || !edition || (edition.in && edition.in !== lang)) return null;
  const ref = key.ref.replace(/[–—]/g, "-");
  const error = (why: string) => new Error([lang, id, ref, key.part, why].join(": "));
  if (!/^[\w-]+(?:\.[\w-]+)*$/.test(ref)) throw error("недопустимый ключ");
  const v = await read(lang, id, edition.rev, ref);
  if (!v) return null;
  const work = id === "nod" ? "brs" : id;
  if (!covers(v.ref, ref) || !v.division.startsWith(work + ".")) throw error("другая запись");
  const path = versePath(work, { divisionId: v.division, number: v.division_number },
    v.ref, libBase(side, lang) + "/" + book.slug);
  if (!path) throw error("нет адреса");
  const part = key.part;
  const source = part === "verse" ? v.devanagari
    : part === "synonyms" ? plain(v.words ?? "")
    : part === "purport" ? (v.blocks?.length ? v.blocks.map(b => plain(b[1])).join("\n") : v.purport)
    : v[part];
  if (!source?.trim()) throw error("нет текста");
  const start = key.from === undefined ? 0 : source.indexOf(key.from);
  const end = key.to === undefined ? source.length : source.indexOf(key.to, start);
  if (start < 0 || end < 0 || key.from === "" || key.to === "") throw error("границы отрывка");
  const text = source.slice(start, end + (key.to?.length ?? 0));
  if (key.mark !== undefined && (!key.mark || !text.includes(key.mark))) throw error("выделение не найдено");
  const href = path + (part === "purport" || part === "synonyms" ? "#" + part : "");
  return { text, rev: edition.rev, href, ref: v.ref };
}

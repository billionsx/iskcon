/** Сборка страниц. Текст живёт только в файлах соответствующей версии книги. */
import { scriptureRefLine } from "../bookRef";
import en from "./en.json";
import { chapterTail, versePath } from "../bookPath";
import { libBase, libSides } from "./server";

type Language = "ru" | "en";
export interface CitationKey {
  work: string;
  ref: string;
  part: "verse" | "translit" | "translation" | "synonyms" | "purport" | "prose" | "intro";
  from?: string;
  to?: string;
  mark?: string;
  /** Точный адрес слитого стиха, а не смысловой диапазон. */
  exactGroup?: boolean;
}
export interface Citation { line: string; cut: boolean; text: string; rev: string; href: string; ref: string }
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
interface Section {
  id: string;
  number: number | string;
  title: string;
  kick?: string;
  blocks?: [string, string][];
  intro?: [string, string][];
}
export interface ReadVerse {
  (lang: Language, work: string, rev: string, ref: string): Promise<Verse | null>;
  section?: (lang: Language, work: string, rev: string, id: string) => Promise<Section | null>;
}

const spaces = (s: string) => s.replace(/\u00a0/g, " ");

function excerpt(raw: string, key: CitationKey, error: (why: string) => Error) {
  const source = spaces(raw);
  const from = key.from === undefined ? undefined : spaces(key.from);
  const to = key.to === undefined ? undefined : spaces(key.to);
  const mark = key.mark === undefined ? undefined : spaces(key.mark);
  const start = from === undefined ? 0 : source.indexOf(from);
  const end = to === undefined ? source.length : source.indexOf(to, start);
  if (start < 0 || end < 0 || end + (to?.length ?? 0) < start + (from?.length ?? 0) || from === "" || to === "") throw error("границы отрывка");
  const text = source.slice(start, end + (to?.length ?? 0));
  if (mark !== undefined && (!mark || !text.includes(mark))) throw error("выделение не найдено");
  return text;
}

// Формат tools/library/compile.py: только words и blocks содержат разметку.
function plain(html: string): string {
  return html.replace(/<br\s*\/?>/gi, "\n").replace(/<[^>]*>/g, "")
    .replace(/&nbsp;|&#160;|&#xa0;/gi, " ").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&");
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
  const read: ReadVerse = async (lang, work, rev, ref) => {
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
  read.section = async (lang, work, rev, id) =>
    await load(`library/app/${work}/${lang}/${rev}/l/${id}.json`) as Section | null;
  return read;
}

function hasBody(blocks: [string, string][] | undefined): boolean {
  return !!blocks?.some(([kind, body]) => ["p", "i", "v", "c", "e"].includes(kind) && !!plain(body).trim());
}

export async function resolveCitation(key: CitationKey, lang: Language, read: ReadVerse): Promise<Citation | null> {
  const id = key.work === "brs" ? "nod" : key.work;
  const side = libSides.find(s => s.books.some(b => b.id === id));
  const book = side?.books.find(b => b.id === id);
  const edition = side?.ready[lang]?.[id];
  if (!book || !side) throw new Error("Неизвестная книга: " + id);
  if (!edition || (edition.in && edition.in !== lang)) return null;
  const ref = key.ref.replace(/[–—]/g, "-");
  const error = (why: string) => new Error([lang, id, ref, key.part, why].join(": "));
  const prose = key.part === "prose" || key.part === "intro";
  const local = prose ? ref.slice(1) : ref;
  if (prose !== ref.startsWith("@") || !/^[\w-]+(?:\.[\w-]+)*$/.test(local)) throw error("недопустимый ключ");
  const { parts, soon } = edition as { parts?: number; soon?: number };
  const section = local.split(".")[0];
  if (soon && parts) {
    const index = id === "cc" ? ["adi", "madhya", "antya"].indexOf(section) + 1 : Number(section);
    if (index > parts && index <= parts + soon) return null;
  }
  if (typeof edition.rev !== "string" || !edition.rev.trim()) throw error("нет версии книги");
  if (key.exactGroup && (prose || !/^(?:[\w-]+\.)*\d+-\d+$/.test(ref))) throw error("ожидается точная группа стихов");
  const work = id === "nod" ? "brs" : id;
  const root = libBase(side, lang) + "/" + book.slug;
  if (prose) {
    const row = await read.section?.(lang, id, edition.rev, local);
    if (!row || row.id !== work + "." + local) throw error("нет раздела в открытой книге");
    const blocks = key.part === "intro" ? row.intro : row.blocks;
    const body = blocks?.map(b => plain(b[1])).join("\n");
    if (!hasBody(blocks) || !body?.trim() || !row.title?.trim()) throw error("нет текста или названия раздела");
    const tail = chapterTail(work, { divisionId: row.id, number: row.number });
    if (!tail) throw error("нет адреса раздела");
    const line = [book.title[lang], row.kick, row.title].filter(Boolean).join(" · ");
    return { text: excerpt(body, key, error), line, ref, rev: edition.rev, href: root + "/" + tail,
      cut: key.from !== undefined || key.to !== undefined };
  }
  // Адрес слитой группы имеет приоритет. Иначе §4: ссылка на первый стих,
  // строка источника показывает запрошенный диапазон, текст — первую запись.
  const range = /^((?:[\w-]+\.)*)(\d+)-(\d+)$/.exec(ref);
  if (range && +range[2] >= +range[3]) throw error("границы диапазона");
  let target = ref;
  let v = await read(lang, id, edition.rev, target);
  if (!v && range && !key.exactGroup) {
    target = range[1] + range[2];
    v = await read(lang, id, edition.rev, target);
  }
  if (!v) throw error("нет стиха в открытой книге");
  if (key.exactGroup && v.ref !== ref) throw error("нет точной группы стихов");
  if (!covers(v.ref, target) || !v.division.startsWith(work + ".")) throw error("другая запись");
  const path = versePath(work, { divisionId: v.division, number: v.division_number },
    v.ref, root);
  if (!path) throw error("нет адреса");
  const part = key.part;
  if (part === "purport" && v.blocks?.length && !hasBody(v.blocks)) throw error("нет тела комментария");
  const source = part === "verse" ? v.devanagari
    : part === "synonyms" ? plain(v.words ?? "")
    : part === "purport" ? (v.blocks?.length ? v.blocks.map(b => plain(b[1])).join("\n") : v.purport)
    : part === "translation" ? v.translation : part === "translit" ? v.translit : null;
  if (!source?.trim()) throw error("нет текста");
  const text = excerpt(source, key, error);
  const href = path + (part === "purport" || part === "synonyms" ? "#" + part : "");
  const line = scriptureRefLine("verse", work, target === ref ? v.ref : ref, {
    title: book.title[lang],
    hierarchical: !!parts,
    words: (name, value) => {
      const word = lang === "ru" ? name : en[name as keyof typeof en];
      if (!word) throw error("нет подписи");
      return word.replace("{0}", value ?? "");
    },
  });
  if (!line) throw error("нет строки источника");
  return { text, line, cut: target !== ref || key.from !== undefined || key.to !== undefined, rev: edition.rev, href, ref: v.ref };
}

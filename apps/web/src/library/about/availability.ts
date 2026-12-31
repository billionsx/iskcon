/** Не открываем полку и отдельную книгу, пока нет полной сборки на обоих языках. */
import ready from "./ready.json";
export const ABOUT_ROOT = "/books-about-prabhupada";
type Entry = { rev: string; words: number; chapters: number; verses: number; parts?: number; prose?: number; soon?: number };
type ReadyPair = Record<"en" | "ru", Record<string, Entry>>;
const complete = (id: string, x?: Entry) => !!x && /^[a-f0-9]{10}$/.test(x.rev) && x.words > 0 && x.chapters > 0 && !x.soon && (id !== "spl" || x.chapters === 65 && x.parts === 2);
export function completePairs(r: ReadyPair): ReadyPair {
  const ids = Object.keys(r.en).filter((id) => complete(id, r.en[id]) && complete(id, r.ru[id]));
  return { en: Object.fromEntries(ids.map((id) => [id, r.en[id]])), ru: Object.fromEntries(ids.map((id) => [id, r.ru[id]])) };
}
export const ABOUT_READY = completePairs(ready as ReadyPair);
export const ABOUT_OPEN = Object.keys(ABOUT_READY.en).length > 0;

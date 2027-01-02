import { api } from "../api";
import { bookPath, parseBookPath, versePath } from "../bookPath";
import { discardReadingUrl, readingFetch } from "./readerCache";

type NavigationChapter = { id: string; number: string; prose?: number };
type NavigationTarget<C extends NavigationChapter> = { ref: string; chapter: C; path: string };

/** A neighboring verse's ref is not a chapter key. Resolve both immutable
 * target records and TOC before changing either reader layer or the URL. */
export async function resolveVerseNavigation<C extends NavigationChapter>(
  work: string, ref: string, chapters: readonly C[], signal: AbortSignal,
  read = readingFetch, discard = discardReadingUrl,
): Promise<NavigationTarget<C>> {
  if (!ref || signal.aborted) throw signal.reason ?? new Error("Missing verse");
  const verseUrl = api(`/books/${work}/verses/${encodeURIComponent(ref)}`);
  async function json(url: string): Promise<unknown> {
    const r = await read(url, { signal });
    if (!r.ok) throw new Error(String(r.status));
    return r.json();
  }
  const verse = await json(verseUrl) as { ref?: unknown; division?: unknown; division_number?: unknown } | null;
  const matches = verse?.ref === ref && typeof verse.division === "string"
    ? chapters.filter(c => c.id === verse.division && !c.prose && String(c.number) === String(verse.division_number ?? ""))
    : [];
  if (matches.length !== 1) { discard(verseUrl); throw new Error("Unverified verse target"); }
  const chapter = matches[0];
  const path = versePath(work, { divisionId: chapter.id, number: chapter.number }, ref);
  const parsed = path && parseBookPath(path);
  const key = parsed && `${work}.${parsed.target.div ? parsed.target.div + "." : ""}${parsed.target.chapter}`;
  if (!path || !parsed || parsed.work !== work || !parsed.target.verse || key !== chapter.id || !path.startsWith(bookPath(work) + "/")) {
    discard(verseUrl); throw new Error("Unreopenable verse target");
  }
  const chapterUrl = api(`/books/${work}/division/${encodeURIComponent(chapter.id)}/read`);
  const list = await json(chapterUrl) as { id?: unknown; number?: unknown; verses?: unknown } | null;
  if (list?.id !== chapter.id || String(list.number) !== String(chapter.number) ||
      !Array.isArray(list.verses) || list.verses.filter(v => v?.ref === ref).length !== 1) {
    discard(chapterUrl); discard(verseUrl); throw new Error("Verse is not in target chapter");
  }
  if (signal.aborted) throw signal.reason;
  return { ref, chapter, path };
}

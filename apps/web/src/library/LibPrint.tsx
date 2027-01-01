/**
 * Печать: страница, которую открывает и снимает в PDF сервер (worker.ts → libPdf). Адрес: <библиотека>/print?pdf=verse|chapter|book|lila&work=…
 * Стихи и главы рисуют те же части, что и чтение; обложка — титул издания.
 */
import { useEffect, useState } from "react";
import { BOOKS, bookFullTitle, type BookData } from "../books";
import { ChapterPrint, ProseChapterPrint, VerseBody, type ChapterRow, type ChapterVerse } from "../BookDetailPage";
import type { Block } from "../ui/Blocks";
import { tx } from "../i18n";
import { jacketOf, libId, store } from "./shell";

type Ch = { id: string; number: string; title: string; kick?: string; intro?: Block[]; verses?: ChapterVerse[]; blocks?: Block[] };
type Row = ChapterRow & { prose?: number };
interface Doc { cover?: boolean; part?: string; head: string; chapters?: { row: Row; ch: Ch }[]; verse?: ChapterVerse }

const get = async <T,>(url: string): Promise<T> => { const r = await fetch(url); if (!r.ok) throw new Error(`${r.status} ${url}`); return r.json() as Promise<T>; };
const win = window as unknown as { __pdfReady?: boolean; __pdfHeader?: string; __pdfError?: string };

async function load(q: URLSearchParams, book: BookData): Promise<Doc> {
  const at = store(book.work)!, kind = q.get("pdf"), name = bookFullTitle(book), file = (d: string, id: string) => `${at}${d}/${encodeURIComponent(id)}.json`;
  const own = (id: string) => id.replace(new RegExp(`^${book.work}\\.`), "");
  if (kind === "verse") {
    const v = await get<ChapterVerse>(file("v", q.get("ref") ?? ""));
    return { head: `${name} · ${v.label}`, verse: v };
  }
  const toc = await get<{ chapters?: Row[]; divisions?: { id: string; slug: string; title_ru: string; kick?: string; chapters: Row[] }[] }>(at + "toc.json");
  const all = toc.chapters ?? toc.divisions!.flatMap((d) => d.chapters);
  let rows = all, part = "";
  if (kind === "chapter") { const id = q.get("div"), n = q.get("n"); rows = all.filter((c) => (id ? c.id === id : c.number === n)); }
  if (kind === "lila") {
    const d = toc.divisions!.find((x) => x.slug === q.get("lila"))!; part = [d.kick, d.title_ru].filter(Boolean).join(". ");
    const nth = (n: string | null) => d.chapters.findIndex((c) => c.number === n), a = nth(q.get("from")), b = nth(q.get("to"));
    rows = d.chapters.slice(a < 0 ? 0 : a, b < 0 ? undefined : b + 1);
  }
  if (!rows.length) throw new Error("нет такой главы");
  const chapters: { row: Row; ch: Ch }[] = [];
  for (let i = 0; i < rows.length; i += 8) chapters.push(...await Promise.all(rows.slice(i, i + 8).map(async (row) => ({ row, ch: await get<Ch>(file(row.prose ? "l" : "c", own(row.id))) }))));
  return { head: kind === "chapter" ? `${name} · ${rows[0].title_ru}` : part ? `${name} · ${part}` : name, part, chapters, cover: q.get("cover") === "1" };
}

function Cover({ book, part }: { book: BookData; part?: string }) {
  return (
    <div className="lib-print-cover">
      <img src={jacketOf(libId(book.work))} alt="" />
      <h1>{bookFullTitle(book)}</h1>
      {part && <h2>{part}</h2>}
      <p>{book.author}</p>
      <footer>The Bhaktivedanta Book Trust</footer>
    </div>
  );
}

export default function LibPrint() {
  const q = new URLSearchParams(window.location.search), book = BOOKS[q.get("work") ?? ""];
  const [doc, setDoc] = useState<Doc | null>(null), [err, setErr] = useState("");
  useEffect(() => { document.documentElement.setAttribute("data-theme", "light"); document.documentElement.classList.add("lib-print"); if (!book) { setErr("нет такой книги"); return; } load(q, book).then(setDoc).catch((e) => setErr(String(e))); }, []);   // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (err) { win.__pdfError = err; return; }
    if (!doc) return;
    win.__pdfHeader = doc.head; document.title = doc.head + ". Mahābhāva Dhāma";
    const pics = Promise.all(Array.from(document.images).map((im) => (im.complete ? 0 : new Promise((r) => { im.onload = im.onerror = () => r(0); }))));
    void Promise.race([Promise.all([document.fonts.ready, pics]), new Promise((r) => setTimeout(r, 14000))]).then(() => requestAnimationFrame(() => requestAnimationFrame(() => { win.__pdfReady = true; })));
  }, [doc, err]);
  if (err) return <p>{tx("Не удалось загрузить. Проверьте соединение.")}</p>;
  if (!doc) return null;
  return (
    <main className="lib-paper">
      {doc.cover && <Cover book={book} part={doc.part} />}
      {doc.verse && <VerseBody v={doc.verse} work={book.work} />}
      {doc.chapters?.map(({ row, ch }, i) => (
        <div key={row.id} style={i || doc.cover ? { breakBefore: "page" } : undefined}>
          {ch.verses ? <ChapterPrint chapter={row} verses={ch.verses} intro={ch.intro} work={book.work} /> : <ProseChapterPrint chapter={row} paras={[]} blocks={ch.blocks} />}
        </div>
      ))}
    </main>
  );
}

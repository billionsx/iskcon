import { useEffect, useState } from "react";
import { BOOKS, bookFullTitle } from "../books";
import { bookPath, chapterPath } from "../bookPath";
import { LANG, SHELF } from "../i18n";
import { api } from "../api";
import { readingFetch } from "./readerCache";
import { subscribeLibraryToc, validLibraryToc } from "./tocState";
import { shelf } from "./shell";
import { OPEN, workHref } from "./acharya/WorkCards";

interface Row { id: string; number: string; title_ru: string }
interface Div { id: string; number: string; kick?: string; title_ru: string; chapters: Row[] }


import type { Link } from "../dhama/menu/menu";

type Toc = { chapters?: Row[]; divisions?: Div[] };

export function useLibraryLinks(work: string | undefined, path: string) {
  const [loaded, setLoaded] = useState<{ key: string; toc: Toc }>();
  useEffect(() => {
    if (!work) return;
    const abort = new AbortController();
    let updated = false;
    const accept = (toc: unknown) => { if (!abort.signal.aborted && validLibraryToc(toc, work, !!BOOKS[work]?.hierarchical)) setLoaded({ key: work, toc: toc as Toc }); };
    const unsubscribe = subscribeLibraryToc(work, toc => { updated = true; accept(toc); });
    readingFetch(api(`/books/${work}/toc`), { signal: abort.signal })
      .then(r => r.ok ? r.json() : null)
      .then(toc => { if (!updated) accept(toc); })
      .catch(() => undefined);
    return () => { abort.abort(); unsubscribe(); };
  }, [work]);
  const links: Link[] = [];
  let current = path;
  if (work) {
    links.push({ href: bookPath(work), label: bookFullTitle(BOOKS[work]) });
    const toc = loaded?.key === work ? loaded.toc : undefined;
    const chapter = (c: Row, part = "") => {
      const href = chapterPath(work, { divisionId: c.id, number: c.number });
      if (path === href || path.startsWith(href + "/")) current = href;
      const number = /^\d+$/.test(c.number) ? c.number + ". " : "";
      links.push({ href, label: part + number + c.title_ru });
    };
    if (toc?.divisions?.length) {
      for (const d of toc.divisions) for (const c of d.chapters) chapter(c, d.title_ru + " · ");
    } else toc?.chapters?.forEach(c => chapter(c));
  } else {
    for (const g of shelf()) {
      for (const w of g.works) links.push({ href: bookPath(w), label: bookFullTitle(BOOKS[w]) });
      if (SHELF === "acharya") for (const w of OPEN.filter(w => w.by === g.group.id))
        links.push({ href: workHref(w.id), label: w.title[LANG] });
    }
  }
  return { links, current };
}

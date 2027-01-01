/** Боковая колонка iPad и MacBook, как в приложении «Книги» на Маке: знак, разделы, книги, а в открытой книге её оглавление. */
import { useEffect, useRef, useState } from "react";
import { BOOKS, bookFullTitle } from "../books";
import { bookPath, chapterPath } from "../bookPath";
import { BASE, LANG, SHELF, tx, tie } from "../i18n";
import { api } from "../api";
import { shelf } from "./shell";
import { OPEN, workHref } from "./acharya/WorkCards";

interface Row { id: string; number: string; title_ru: string }
interface Div { id: string; number: string; kick?: string; title_ru: string; chapters: Row[] }

const Ic = ({ src }: { src: string }) => <span aria-hidden className="lib-mask lib-ic" style={{ WebkitMaskImage: `url(${src})`, maskImage: `url(${src})` }} />;

function Contents({ work, path, go }: { work: string; path: string; go: (p: string) => void }) {
  const [toc, setToc] = useState<{ chapters?: Row[]; divisions?: Div[] } | null>(null);
  const [open, setOpen] = useState<string | null>(null);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => { let on = true; setToc(null); fetch(api(`/books/${work}/toc`)).then((r) => r.json()).then((t) => { if (on) setToc(t); }).catch(() => undefined); return () => { on = false; }; }, [work]);
  const href = (c: Row) => chapterPath(work, { divisionId: c.id, number: c.number });
  const here = (c: Row) => path === href(c) || path.startsWith(href(c) + "/");
  const part = toc?.divisions?.find((d) => d.chapters.some(here));
  useEffect(() => { if (part) setOpen(part.id); }, [part?.id]);   // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { box.current?.querySelector<HTMLElement>('[aria-current="page"]')?.scrollIntoView({ block: "nearest" }); }, [path, toc, open]);
  const row = (c: Row) => <button key={c.id} type="button" className="lib-ch" aria-current={here(c) ? "page" : undefined} onClick={() => go(href(c))}>{/^\d+$/.test(c.number) && <i>{c.number}</i>}<span>{c.title_ru}</span></button>;
  return (
    <div ref={box} className="lib-toc">
      <button type="button" className="lib-row lib-up" onClick={() => go(BASE)}><svg width="18" height="18" viewBox="0 0 24 24" aria-hidden><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" /></svg><span>{tx("Все книги")}</span></button>
      <button type="button" className="lib-name" onClick={() => go(bookPath(work))}>{bookFullTitle(BOOKS[work])}</button>
      {toc?.chapters?.map(row)}
      {toc?.divisions?.map((d) => (
        <div key={d.id}>
          <button type="button" className="lib-ch lib-part" aria-expanded={open === d.id} onClick={() => setOpen(open === d.id ? null : d.id)}><span>{/^\d+$/.test(d.number) ? <><i>{d.number}</i>{d.title_ru}</> : d.title_ru}</span></button>
          {open === d.id && d.chapters.map(row)}
        </div>
      ))}
    </div>
  );
}

export default function LibSide({ tabs, tab, work, path, go, foot }: { tabs: readonly { id: string; label: string; src: string; href: string }[]; tab: string; work: string | null; path: string; go: (p: string) => void; foot: React.ReactNode }) {
  return (
    <aside className="lib-side" aria-label={tx("Библиотека")}>
      <nav aria-label={tx("Разделы")}>{tabs.map((t) => <button key={t.id} type="button" className="lib-row" aria-current={!work && tab === t.id ? "page" : undefined} onClick={() => go(t.href)}><Ic src={t.src} /><span>{t.label}</span></button>)}</nav>
      {work ? <Contents work={work} path={path} go={go} /> : (
        <div className="lib-toc">
          {shelf().map((g) => <div key={g.group.id}><h3>{tie(g.group.name[LANG])}</h3>{g.works.map((w) => <button key={w} type="button" className="lib-ch" onClick={() => go(bookPath(w))}><span>{bookFullTitle(BOOKS[w])}</span></button>)}{SHELF === "acharya" && OPEN.filter((w) => w.by === g.group.id).map((w) => <button key={w.id} type="button" className="lib-ch" onClick={() => { location.href = workHref(w.id); }}><span>{w.title[LANG]}</span></button>)}</div>)}
        </div>
      )}
      {foot && <div className="lib-foot">{foot}</div>}
    </aside>
  );
}

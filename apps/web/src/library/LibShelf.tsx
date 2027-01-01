/** Полка: карточки книг ISKCON ONE LOVE, поиск по названию, группы, «Продолжить чтение» и дневная цель. */
import { useMemo, useState, type ReactNode } from "react";
import { BOOKS, AUDIO_WORKS, bookFullTitle } from "../books";
import { BookHeroCard } from "../BookHeroCard";
import { ContinueShelf, ReadingGoalCard } from "../BooksHub";
import { readingMinutesToday, recentReadings } from "../reading";
import { bookPath } from "../bookPath";
import { LANG, SHELF, baseOf, tx, tie } from "../i18n";
import { HubEmpty, HubHeader, HubSearch } from "../ui/HubHeader";
import { FilterChips } from "../ui/nav4";
import { SHELF_NAME, own, elsewhere, facts, shelf, waiting } from "./shell";
import { plain } from "./search";
import { OPEN, WorkCard } from "./acharya/WorkCards";

const flat = (s: string) => plain(s).replace(/[^\p{L}\p{N}]+/gu, " ");

function Mark() { return <span aria-label="The Bhaktivedanta Book Trust" role="img" className="lib-mask" style={{ width: 26, height: 26, WebkitMaskImage: "url(/bbt.svg)", maskImage: "url(/bbt.svg)" }} />; }

function List({ title, items, defaultOpen = false, linkLanguage }: { title: string; items: { title: string; note?: string; href?: string }[]; defaultOpen?: boolean; linkLanguage?: "en" }) {
  const [open, setOpen] = useState(defaultOpen);
  const languageLabel = "lib-search-other-language";
  if (!items.length) return null;
  return (
    <section className="lib-more">
      <button type="button" aria-expanded={open} onClick={() => setOpen((v) => !v)}>
        <span>{linkLanguage ? <span id={languageLabel}>{title}</span> : title}<small>{items.length}</small></span>
        <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden><path d="M6 9l6 6 6-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
      </button>
      {open && <ul>{items.map((b) => <li key={b.title}>{b.href ? <a href={b.href} hrefLang={linkLanguage} aria-describedby={linkLanguage ? languageLabel : undefined}>{linkLanguage ? <span lang={linkLanguage}>{b.title}</span> : b.title}</a> : <span>{b.title}</span>}{b.note && <small>{b.note}</small>}</li>)}</ul>}
    </section>
  );
}

export default function LibShelf({ group, onGroup, onNavigate, onBookMenu, flash, tools, foot }: { tools?: ReactNode; foot?: ReactNode; group: string; onGroup: (g: string) => void; onNavigate: (p: string) => void; onBookMenu: (work: string, id: string) => void; flash: (m: string) => void }) {
  const [q, setQ] = useState("");
  const groups = useMemo(shelf, []);
  const all = groups.flatMap((g) => g.works), w = flat(q).trim();
  const list = (group === "all" ? all : groups.find((g) => g.group.id === group)?.works ?? all)
    .filter((x) => !w || flat(`${bookFullTitle(BOOKS[x])} ${facts(x)?.title.en} ${facts(x)?.title.ru}`).includes(w));
  const mine = own ? OPEN : [], works = mine.filter((x) => (group === "all" || x.by === group) && (!w || flat(`${x.title.en} ${x.title.ru} ${x.own}`).includes(w)));
  const recent = recentReadings(4).filter((r) => BOOKS[r.work]);
  const started = recent.length > 0 || readingMinutesToday() > 0;   // цель на день — после первого чтения
  const other = LANG === "ru" ? elsewhere() : [];
  const otherMatches = LANG === "ru" && SHELF === "prabhupada" && w ? other.filter((f) => (group === "all" || f.group === group) && flat(`${f.title.en} ${f.title.ru}`).includes(w)) : [];
  const otherItems = (items: typeof other) => items.map((f) => ({ title: f.title.en, note: f.year?.en.split(",")[0], href: `${baseOf("en")}/${f.slug}` }));
  return (<>
    <div className={own ? "lib-shelf lib-long" : "lib-shelf"}>
      {tools && <div className="lib-tools">{tools}</div>}
      <HubHeader eyebrow={tx("Библиотека")} title={tie(SHELF_NAME)} />
      <HubSearch value={q} onChange={setQ} placeholder={tx("Название книги")} ariaLabel={tx("Поиск по библиотеке")} onSubmit={() => { if (list[0]) onNavigate(bookPath(list[0])); else if (works[0]) location.href = `${baseOf(LANG)}/works/${works[0].id}`; }} />
      {groups.length > 1 && <FilterChips ariaLabel={tx("Разделы")} active={group} onChange={onGroup} items={[{ id: "all", label: tx("Все"), count: all.length + mine.length }, ...groups.map((g) => ({ id: g.group.id, label: g.group.name[LANG], count: g.works.length + mine.filter((x) => x.by === g.group.id).length }))]} />}
      {!w && group === "all" && <div className="lib-today">{recent.length > 0 && <ContinueShelf items={recent} onOpenPath={onNavigate} />}</div>}
      {w && !list.length && !works.length && !otherMatches.length ? <HubEmpty query={q.trim()} /> : (
        <div className="lib-grid">
          {list.map((x) => <BookHeroCard key={x} book={BOOKS[x]} topLeft={BOOKS[x].publisher === "bbt" ? <Mark /> : undefined} flash={flash} onOpen={() => onNavigate(bookPath(x))} onMenuSelect={(id) => onBookMenu(x, id)} onListen={AUDIO_WORKS[x] ? undefined : () => {}} />)}
          {works.map((x) => <WorkCard key={x.id} w={x} />)}
        </div>
      )}
      {!!w && otherMatches.length > 0 && <List key={w} title={tx("На английском языке")} items={otherItems(otherMatches)} defaultOpen linkLanguage="en" />}
      {!w && group === "all" && <>
        <List title={tx("На английском языке")} items={otherItems(other)} />
        {started && <ReadingGoalCard />}
        <List title={tx("Готовятся")} items={waiting().map((b) => ({ title: b.title, note: b.year }))} />
      </>}
    </div>
    {foot}
  </>);
}

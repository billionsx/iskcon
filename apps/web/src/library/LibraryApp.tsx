/**
 * Оболочка библиотеки. На iPhone — экраны и нижняя панель ISKCON ONE LOVE, на iPad и MacBook — боковая колонка и поле чтения.
 * Здесь же единственный в библиотеке роутер: он знает только книги, поиск, избранное и заметки. Других служб приложения нет.
 */
import { StrictMode, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { createRoot } from "react-dom/client";
import { BASE, LANG, LIB, onBase, tx } from "../i18n";
import { applyRoute, canGoBack, navInit, navSetIdxFromState, pushUrl, replaceUrl, setRouter } from "../nav";
import { BOOKS, BOOK_ABOUT, bookFullTitle, bookShareTitle } from "../books";
import { bookPath, parseBookPath, type BookTarget } from "../bookPath";
import { BookDetailPage } from "../BookDetailPage";
import { downloadBookPdf } from "../bookPdf";
import { CardActionsProvider } from "../cardActions";
import FavoritesScreen from "../FavoritesScreen";
import NotesScreen from "../NotesScreen";
import NoteDetail from "../NoteDetail";
import { OPEN_NOTES_EVENT, createNote, requestNote, takePendingNotes } from "../notes";
import { MiniPlayer } from "../player/MiniPlayer";
import { NowPlaying } from "../player/NowPlaying";
import { PlayerProvider } from "../player/store";
import { QrSheet } from "../QrSheet";
import { ReportSheet } from "../ReportSheet";
import { setThemePref } from "../theme";
import { TabBar } from "../ui/TabBar";
import { About, Author } from "./About";
import LibPrint from "./LibPrint";
import LibSearch from "./LibSearch";
import LibShelf from "./LibShelf";
import LibSide from "./LibSide";
import { SHELF_NAME, facts, twin } from "./shell";

const TABS = [
  { id: "books", label: tx("Книги"), src: "/library-icons/books.svg", wide: false, href: BASE },
  { id: "search", label: tx("Поиск"), src: "/library-icons/search.svg", wide: false, href: BASE + "/search" },
  { id: "favorites", label: tx("Избранное"), src: "/library-icons/favorites.svg", wide: false, href: BASE + "/favorites" },
  { id: "notes", label: tx("Заметки"), src: "/library-icons/notes.svg", wide: false, href: BASE + "/notes" },
] as const;
type View = { tab: string; book?: string; target?: BookTarget; note?: string };

function read(path: string): View {
  const b = parseBookPath(path);
  if (b && BOOKS[b.work]) return { tab: "books", book: b.work, target: b.target };
  const [a, id] = path.slice(BASE.length).split("/").filter(Boolean);
  if (a === "note" && id) return { tab: "notes", note: decodeURIComponent(id) };
  return { tab: TABS.some((t) => t.id === a) ? a : "books" };
}

/** Широкий экран: iPad и MacBook. Порог — как у стандарта страниц Махабхава Дхамы. */
function useWide(): boolean {
  const m = useMemo(() => window.matchMedia("(min-width: 735px)"), []);
  const [w, setW] = useState(m.matches);
  useEffect(() => { const f = () => setW(m.matches); m.addEventListener("change", f); return () => m.removeEventListener("change", f); }, [m]);
  return w;
}

function Lang({ path, slug }: { path: string; slug: string | null }) {
  const to = LANG === "en" ? "ru" : "en";
  return <a className="lib-lang" hrefLang={to} lang={to} href={twin(path, slug)} aria-label={LANG === "en" ? "Читать по-русски" : "Read in English"}>{LANG === "en" ? "РУ" : "EN"}</a>;
}
function Theme() {
  const [dark, setDark] = useState(() => document.documentElement.getAttribute("data-theme") === "dark");
  return (
    <button type="button" className="lib-theme" aria-label={dark ? tx("Светлая тема") : tx("Тёмная тема")} onClick={() => { setThemePref(dark ? "light" : "dark"); setDark(!dark); }}>
      <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">{dark ? <><circle cx="12" cy="12" r="4" /><path d="M12 2.8v2M12 19.2v2M2.8 12h2M19.2 12h2M5.5 5.5l1.4 1.4M17.1 17.1l1.4 1.4M5.5 18.5l1.4-1.4M17.1 6.9l1.4-1.4" /></> : <path d="M20.2 14.4A8.6 8.6 0 0 1 9.6 3.8a8.6 8.6 0 1 0 10.6 10.6Z" />}</svg>
    </button>
  );
}

function Library() {
  const [path, setPath] = useState(() => window.location.pathname.replace(/\/+$/, "") || "/");
  const [view, setView] = useState<View>(() => read(path));
  const [group, setGroup] = useState("all");
  const [toast, setToast] = useState<string | null>(null);
  const [qr, setQr] = useState<string | null>(null);
  const [report, setReport] = useState<string | null>(null);
  const [pdf, setPdf] = useState({ pct: 0, title: "" });
  const wide = useWide();
  const main = useRef<HTMLElement>(null);
  const cur = useRef(view); cur.current = view;
  const kept = useRef(0);
  const cancel = useRef(false), abort = useRef<AbortController | null>(null), timer = useRef(0);

  const flash = (m: string) => { setToast(m); window.clearTimeout(timer.current); timer.current = window.setTimeout(() => setToast(null), 2400); };
  const go = (href: string) => { const to = onBase(href); if (window.location.pathname !== to) pushUrl(to); else applyRoute(to); };
  const back = () => { if (canGoBack()) window.history.back(); else { replaceUrl(BASE); applyRoute(BASE); } };
  const goRef = useRef(go); goRef.current = go;

  useEffect(() => {
    navInit();
    const route = (p: string) => {
      const next = read(p), was = cur.current;
      setPath(p);
      if (was.tab === "books" && !was.book && main.current) kept.current = main.current.scrollTop;
      /* внутри открытой книги главу и стих ведёт сама книга: она подписана на адрес (nav.ts) */
      if (next.book && next.book === was.book) return;
      setView(next);
    };
    setRouter(route);
    const pop = (e: PopStateEvent) => { navSetIdxFromState(e.state); applyRoute(window.location.pathname); };
    window.addEventListener("popstate", pop);
    const notes = () => { const p = takePendingNotes(); goRef.current(p?.create ? "/note/" + createNote(p.attach).id : p?.openId ? "/note/" + p.openId : "/notes"); };
    window.addEventListener(OPEN_NOTES_EVENT, notes);
    return () => { window.removeEventListener("popstate", pop); window.removeEventListener(OPEN_NOTES_EVENT, notes); };
  }, []);

  /* Адрес внутри книги меняется и заменой записи: боковая колонка и смена языка смотрят на строку адреса. */
  useEffect(() => { const t = window.setInterval(() => { const p = window.location.pathname.replace(/\/+$/, ""); setPath((x) => (x === p ? x : p)); }, 400); return () => window.clearInterval(t); }, []);
  useEffect(() => { document.title = view.book ? `${bookFullTitle(BOOKS[view.book])}. Mahābhāva Dhāma` : `${SHELF_NAME}. Mahābhāva Dhāma`; }, [view.book]);
  useEffect(() => { if (main.current) main.current.scrollTop = view.tab === "books" && !view.book ? kept.current : 0; }, [view.tab, view.book, view.note]);

  /** Место внутри главы без стихов: открыть и подвести к нужному абзацу. */
  const openHit = (p: string, block: number | null) => {
    go(p);
    if (block == null) return;
    let n = 0; const t = window.setInterval(() => {
      const el = document.querySelector<HTMLElement>(`.rd-chapter [data-b="${block}"]`);
      if (el) { window.clearInterval(t); el.scrollIntoView({ block: "center" }); el.classList.add("rd-found"); window.setTimeout(() => el.classList.remove("rd-found"), 2600); } else if (++n > 60) window.clearInterval(t);
    }, 100);
  };

  const menu = (work: string, id: string) => {
    const b = BOOKS[work], href = window.location.origin + bookPath(work), title = bookFullTitle(b);
    if (id === "note") { requestNote({ kind: "book", ref: `book:${work}`, title, subtitle: b.tagline, href: bookPath(work) }); return; }
    if (id === "share") { if (navigator.share) navigator.share({ title: bookShareTitle(b), url: href }).catch(() => {}); else { void navigator.clipboard?.writeText(href); flash(tx("Ссылка скопирована")); } return; }
    if (id === "pdf") { void downloadBookPdf({ work, book: b, onStatus: flash, onProgress: (pct) => setPdf((x) => ({ ...x, pct })), onTitle: (t) => setPdf((x) => ({ ...x, title: t })), cancelRef: cancel, abortRef: abort }); return; }
    if (id === "qr") { setQr(work); return; }
    if (id === "report") setReport(title);
  };

  const slug = view.book ? facts(view.book)?.slug ?? null : null;
  const about = view.book && (LANG === "en" || !["bg", "sb", "cc", "brs"].includes(view.book) && !BOOK_ABOUT[view.book]) ? <About work={view.book} /> : undefined;
  const screen: ReactNode = view.book
    ? <BookDetailPage key={view.book} book={BOOKS[view.book]} onBack={() => go(BASE)} onDonate={() => {}} onOpenCart={() => {}} initialTarget={view.target} about={about} author={<Author work={view.book} />} />
    : view.note ? <NoteDetail key={view.note} id={view.note} onBack={back} onNavigate={go} />
    : view.tab === "favorites" ? <FavoritesScreen onBack={() => go(BASE)} onNavigate={go} />
    : view.tab === "notes" ? <NotesScreen onBack={() => go(BASE)} onNavigate={go} />
    : view.tab === "search" ? <LibSearch onOpen={openHit} />
    : <LibShelf group={group} onGroup={setGroup} onNavigate={go} onBookMenu={menu} flash={flash} />;
  const bare = view.book || view.note || view.tab === "favorites" || view.tab === "notes";
  const bar = !wide && !view.note;

  return (
    <PlayerProvider>
      <div className="app-viewport lib" data-wide={wide || undefined}>
        {wide && <LibSide tabs={TABS} tab={view.tab} work={view.book ?? null} path={path} go={go} foot={<><Theme /><Lang path={path} slug={slug} /></>} />}
        <div className={"app-shell lib-pane" + (bar ? " has-overlay-tabbar" : "")}>
          <CardActionsProvider onDonate={() => {}}>
            {!wide && !bare && <header className="lib-head"><a className="lib-brand" href={LANG === "ru" ? "/ru" : "/"} aria-label="Mahābhāva Dhāma"><span className="lib-mask lib-logo" /></a><span><Theme /><Lang path={path} slug={slug} /></span></header>}
            <main ref={main} className="lib-main" key={view.book ?? view.note ?? view.tab}>{screen}</main>
          </CardActionsProvider>
          {bar && <TabBar tabs={TABS} label={tx("Разделы библиотеки")} active={view.tab} onChange={(id) => go(TABS.find((t) => t.id === id)!.href)} scrollRef={main} />}
          <MiniPlayer tabBarVisible={bar} />
          {pdf.pct > 0 && <div className="lib-pdf" role="status"><span>{pdf.title || tx("Готовлю PDF книги")}</span><b>{pdf.pct}%</b><button type="button" onClick={() => { cancel.current = true; abort.current?.abort(); setPdf({ pct: 0, title: "" }); }}>{tx("Отменить")}</button></div>}
          {toast && <div className="lib-toast" role="status">{toast}</div>}
        </div>
        <NowPlaying onOpenPath={go} />
        {qr && <QrSheet url={window.location.origin + bookPath(qr)} data={{ kind: "book", bookTitle: bookFullTitle(BOOKS[qr]), tagline: BOOKS[qr].tagline, cover: BOOKS[qr].covers[0] ?? BOOKS[qr].jacket }} onClose={() => setQr(null)} />}
        <ReportSheet open={!!report} onClose={() => setReport(null)} context={report ?? ""} />
      </div>
    </PlayerProvider>
  );
}

export function start(el: HTMLElement): void {
  if (!LIB) return;
  const print = window.location.pathname === BASE + "/print";
  /* адрес книги, которой на этом языке нет, ведёт на полку, а не на пустую страницу */
  const b = parseBookPath(window.location.pathname);
  if (b && !BOOKS[b.work]) replaceUrl(BASE);
  document.documentElement.lang = LANG;
  createRoot(el).render(<StrictMode>{print ? <LibPrint /> : <Library />}</StrictMode>);
}

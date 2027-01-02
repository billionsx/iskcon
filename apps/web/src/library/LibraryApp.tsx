/** Навигация библиотеки общая с сайтом. */
import { StrictMode, useEffect, useRef, useState, type ReactNode } from "react";
import { createRoot } from "react-dom/client";
import { BASE, LANG, LIB, onBase, tx } from "../i18n";
import { applyRoute, canGoBack, navInit, navSetIdxFromState, pushUrl, replaceUrl, setRouter, subscribeNav } from "../nav";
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
import { LibraryQr, LibraryQrScope } from "./LibraryQr";
import { ReportSheet } from "../ReportSheet";
import { About, Author } from "./About";
import LibPrint from "./LibPrint";
import LibSearch from "./LibSearch";
import LibShelf from "./LibShelf";
import { SiteBar, SiteFoot, placeOf } from "./SiteBar";
import { SHELF_NAME, facts, own, twin } from "./shell";
import { clearReadingCache } from "./readerCache";

const TABS = [
  { id: "books", label: tx("Книги"), href: BASE },
  { id: "search", label: tx("Поиск"), href: BASE + "/search" },
  { id: "favorites", label: tx("Избранное"), href: BASE + "/favorites" },
  { id: "notes", label: tx("Заметки"), href: BASE + "/notes" },
] as const;
type View = { tab: string; book?: string; target?: BookTarget; note?: string };

const SITE = LANG === "ru" ? "Махабхава Дхама" : "Mahābhāva Dhāma";
function read(path: string): View {
  const b = parseBookPath(path);
  if (b && BOOKS[b.work]) return { tab: "books", book: b.work, target: b.target };
  const [a, id] = path.slice(BASE.length).split("/").filter(Boolean);
  if (a === "note" && id) return { tab: "notes", note: decodeURIComponent(id) };
  return { tab: TABS.some((t) => t.id === a) ? a : "books" };
}

function Library() {
  const [compact, setCompact] = useState(() => window.matchMedia("(max-width: 734px)").matches);
  useEffect(() => {
    if (!own) return;
    const screen = window.matchMedia("(max-width: 734px)");
    const resize = () => setCompact(screen.matches);
    screen.addEventListener("change", resize);
    return () => screen.removeEventListener("change", resize);
  }, []);
  const [path, setPath] = useState(() => window.location.pathname.replace(/\/+$/, "") || "/");
  const [view, setView] = useState<View>(() => read(path));
  const [toast, setToast] = useState<string | null>(null);
  const [qr, setQr] = useState<string | null>(null);
  const [report, setReport] = useState<string | null>(null);
  const [pdf, setPdf] = useState({ pct: 0, title: "" });
  const main = useRef<HTMLElement>(null);
  const captureShelf = useRef<(() => void) | null>(null);
  const captureList = useRef<(() => void) | null>(null);
  const captureVerse = useRef<() => void>(() => {});
  const [verseBar] = useState(() => {
    const slot = document.createElement("div");
    slot.className = "lib-verse-bar";
    return slot;
  });
  const cur = useRef(view); cur.current = view;
  const cancel = useRef(false), abort = useRef<AbortController | null>(null), timer = useRef(0);

  const flash = (m: string) => { setToast(m); window.clearTimeout(timer.current); timer.current = window.setTimeout(() => setToast(null), 2400); };
  const go = (href: string) => { const to = onBase(href); if (window.location.pathname !== to) { if (window.location.pathname === BASE) captureShelf.current?.(); else captureList.current?.(); captureVerse.current(); pushUrl(to); } else applyRoute(to); };
  const back = () => { if (canGoBack()) window.history.back(); else { replaceUrl(BASE); applyRoute(BASE); } };
  const goRef = useRef(go); goRef.current = go;

  useEffect(() => {
    navInit();
    const route = (p: string) => {
      const next = read(p), was = cur.current;
      if (next.book !== was.book) clearReadingCache();
      setPath(p);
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
  // Не меняем SEO-заголовок при прямом открытии. При переходе внутри
  // читалки адрес может измениться без смены view.book (replaceUrl).
  const opened = useRef({ path: path, title: document.title });
  useEffect(() => subscribeNav(p => {
    if (p === opened.current.path && opened.current.title) { document.title = opened.current.title; return; }
    const current = read(p);
    if (current.book && current.target) {
      const { div, chapter, verse } = current.target;
      const where = [div, chapter, verse].filter(Boolean).join(".");
      document.title = [bookFullTitle(BOOKS[current.book]) + (where ? " " + where : ""), SITE].join(". ");
    } else {
      const name = TABS.find(t => t.id === current.tab)?.label;
      document.title = [current.note ? tx("Заметка") : current.tab === "books" ? SHELF_NAME : name ?? SHELF_NAME, SITE].join(". ");
    }
  }), []);
  useEffect(() => { if (main.current && (view.tab !== "books" || view.book)) main.current.scrollTop = 0; }, [view.tab, view.book, view.note]);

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
  const shelfLabel = own && compact && view.tab === "books" ? tx("Книги ачарьев") : undefined;
  const place = placeOf(view.tab, twin(path, slug), view.book ? bookFullTitle(BOOKS[view.book]) : shelfLabel);
  const about = view.book && (LANG === "en" || !["bg", "sb", "cc", "brs"].includes(view.book) && !BOOK_ABOUT[view.book]) ? <About work={view.book} /> : undefined;
  const screen: ReactNode = view.book
    ? <><BookDetailPage captureVerse={captureVerse} verseBar={verseBar} key={view.book} book={BOOKS[view.book]} onBack={() => go(BASE)} onDonate={() => {}} onOpenCart={() => {}} initialTarget={view.target} about={about} author={<Author work={view.book} />} /><SiteFoot place={place} next captureVerse={captureVerse} /></>
    : view.note ? <NoteDetail key={view.note} id={view.note} onBack={back} onNavigate={go} />
    : view.tab === "favorites" ? <FavoritesScreen onBack={() => go(BASE)} onNavigate={go} capture={captureList} />
    : view.tab === "notes" ? <NotesScreen onBack={() => go(BASE)} onNavigate={go} capture={captureList} />
    : view.tab === "search" ? <><LibSearch onOpen={openHit} /><SiteFoot place={place} /></>
    : <LibShelf capture={captureShelf} onNavigate={go} onBookMenu={menu} flash={flash} tools={null} foot={<SiteFoot place={place} next />} />;

  return (
    <PlayerProvider>
      <SiteBar verseBar={verseBar} place={place} work={view.book} path={path} tabs={TABS} go={go} captureVerse={captureVerse} />
      <div className="app-viewport lib">
        <div className="app-shell lib-pane">
          <CardActionsProvider onDonate={() => {}}>
            <main ref={main} className={`lib-main${own ? " lib-own" : ""}${view.tab === "notes" ? " lib-notes" : ""}`} key={view.book ?? view.note ?? view.tab}>{screen}</main>
          </CardActionsProvider>
          <MiniPlayer tabBarVisible={false} page={view.book} />
          {pdf.pct > 0 && <div className="lib-pdf" role="status"><span>{pdf.title || tx("Готовлю PDF книги")}</span><b>{pdf.pct}%</b><button type="button" onClick={() => { cancel.current = true; abort.current?.abort(); setPdf({ pct: 0, title: "" }); }}>{tx("Отменить")}</button></div>}
          {toast && <div className="lib-toast" role="status">{toast}</div>}
        </div>
        <NowPlaying onOpenPath={go} />
        {qr && <LibraryQr url={window.location.origin + bookPath(qr)} data={{ kind: "book", bookTitle: bookFullTitle(BOOKS[qr]), tagline: BOOKS[qr].tagline, cover: BOOKS[qr].covers[0] ?? BOOKS[qr].jacket }} onClose={() => setQr(null)} />}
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
  createRoot(el).render(<StrictMode>{print ? <LibPrint /> : <LibraryQrScope><Library /></LibraryQrScope>}</StrictMode>);
}

/**
 * SearchScreen — глобальный сквозной поиск по всему приложению. Два источника,
 * слитых в единый список с чипами-фильтрами (Apple-стиль):
 *   · Серверный /api/search?q= — D1: личности и святые места (граф имён), стихи
 *     (FTS5 + recall-fallback, с полным названием книги), главы/части, молитвы,
 *     страницы/разделы, центры.
 *   · Клиентский searchStatic — бандл-данные, которых нет в D1: города календаря
 *     (выбор открывает «Календарь» на этом городе), рецепты прасадама,
 *     киртан-исполнители, разделы и инструменты приложения. Книги ищутся клиентом
 *     отдельно (searchBooks: фаззи/опечатки/IAST/алиасы) — мгновенно.
 * Совпадения подсвечиваются; стрелками ↑↓/Enter — навигация по результатам.
 */
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { rememberNavState, replaceUrl } from "./nav";
import { SEARCH_WORDS, searchPath, sourceLang, type SearchLang, type SearchWords } from "./searchLocale";
import { SCRIPTURE_VOICE } from "./ui/voice";
import { api } from "./api";
import { BOOKS, type CatalogBook } from "./books";
import { useCatalog, catalogNow, canonicalCatalogScriptures } from "./bookCatalog";
import { searchBooks } from "./bookSearch";
import { loadCityDocs, searchStatic, type StaticHit, type CityDoc, type LocCity } from "./searchStatic";
import type { PlaceItem } from "./placesShared";
import { uniqueCentreHits } from "./searchCentreIdentity";
import { SearchField } from "./ui/ios";
import { bookPath } from "./bookPath";
import { canonicalCatalogWork } from "./books";
import { canonicalSearchKey, searchSiteIndex, registeredPersonHit, type CatalogHit } from "./dhama/search/query";
import { exactRegisteredPerson } from "./dhama/search/identity";

type Person = { id: string; type: string | null; name_ru: string | null; name_iast: string | null };
type Verse = { book: string; ref: string; work?: string; snippet: string; href: string };
type Chapter = { title: string | null; work: string; level: string | null; href: string };
type Page = { name: string | null; subtitle: string | null; snippet?: string | null; type?: string | null; href: string };
type Center = { name: string; city: string | null; href: string };
type ExactHit = { kind: "verse" | "chapter"; book: string; ref?: string; snippet?: string; title?: string; level?: string | null; href: string };
type Results = {
  exact?: ExactHit | null;
  personalities: Person[]; places: Person[]; scriptures?: Person[]; tirthas?: { id: string; dhama: string; name_ru: string; name_iast: string | null }[]; verses: Verse[]; chapters: Chapter[];
  prayers: Page[]; pages: Page[]; centers: Center[];
};
const EMPTY: Results = { exact: null, personalities: [], places: [], verses: [], chapters: [], prayers: [], pages: [], centers: [] };

function workLabel(work: string): string {
  const b = catalogNow().find((x) => x.id === work);
  return b ? b.title : work.toUpperCase();
}

// Недавние запросы — локально в браузере, чтобы пустой экран поиска был полезным.
const RECENT_KEY = "iskcon:recent-search";
function loadRecent(): string[] {
  try {
    const raw = localStorage.getItem(RECENT_KEY);
    const arr = raw ? JSON.parse(raw) : [];
    return Array.isArray(arr) ? arr.filter((x) => typeof x === "string").slice(0, 8) : [];
  } catch { return []; }
}
function saveRecent(list: string[]): void {
  try { localStorage.setItem(RECENT_KEY, JSON.stringify(list.slice(0, 8))); } catch { /* приватный режим — игнорируем */ }
}

const RE_ESC = /[.*+?^${}()|[\]\\]/g;
function tokensOf(q: string): string[] {
  return (q.toLowerCase().match(/[\p{L}\p{N}]+/gu) || []).filter((t) => t.length >= 2);
}
// Подсветка совпавших токенов в тексте (регистронезависимо), без падений.
function hl(text: string | null | undefined, toks: string[]): React.ReactNode {
  if (!text) return text ?? "";
  if (!toks.length) return text;
  let re: RegExp;
  try { re = new RegExp("(" + toks.map((t) => t.replace(RE_ESC, "\\$&")).join("|") + ")", "gi"); }
  catch { return text; }
  const out: React.ReactNode[] = [];
  let last = 0, i = 0;
  let mm: RegExpExecArray | null;
  while ((mm = re.exec(text)) !== null) {
    if (mm.index > last) out.push(text.slice(last, mm.index));
    out.push(<mark key={i++} style={{ background: "var(--color-bg-3)", color: "inherit", borderRadius: 3, padding: "0 1.5px" }}>{mm[0]}</mark>);
    last = mm.index + mm[0].length;
    if (mm.index === re.lastIndex) re.lastIndex++;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}

function BackIcon({ size = 22 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden>
      <path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/* 27.12.2026: в строках поиска стояла первая буква названия — «Ш» у стиха, «Б» у книги. Буква ничего не сообщает
 * (ЗКН-Д007: буква вместо образа — суррогат). Теперь знак говорит, ЧТО найдено: личность, книга, стих, место… */
type RowKind = "person" | "book" | "verse" | "chapter" | "prayer" | "music" | "place" | "food" | "tool";
const KIND_PATH: Record<RowKind, string> = {
  person: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4.5 20a7.5 7.5 0 0 1 15 0",
  book: "M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3V4zM5 17a3 3 0 0 1 3-3h11",
  verse: "M5 7h14M5 12h14M5 17h9",
  chapter: "M7 4h10v16l-5-3.5L7 20V4z",
  prayer: "M12 3c1 3 5 5.5 5 10a5 5 0 0 1-10 0c0-2 1-3.2 2-4.2 0 2 .8 3 2 3 0-3-1-5 1-8.8z",
  music: "M9 18V6l10-2v12M9 18a3 3 0 1 1-6 0 3 3 0 0 1 6 0zM19 16a3 3 0 1 1-6 0 3 3 0 0 1 6 0z",
  place: "M12 21s-6-5.6-6-11a6 6 0 1 1 12 0c0 5.4-6 11-6 11zM12 12.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z",
  food: "M4 11h16a8 8 0 0 1-16 0zM9 8c0-1.2 1-1.6 1-3M14 8c0-1.2 1-1.6 1-3",
  tool: "M5 5h6v6H5zM13 5h6v6h-6zM5 13h6v6H5zM13 13h6v6h-6z",
};
function Monogram({ ch, size = 40 }: { ch: RowKind; size?: number }) {
  return (
    <span style={{ flexShrink: 0, width: size, height: size, borderRadius: "50%", display: "grid", placeItems: "center",
      background: "var(--color-bg-3)", color: "var(--color-label-2)" }}>
      <svg width={size * 0.5} height={size * 0.5} viewBox="0 0 24 24" aria-hidden>
        <path d={KIND_PATH[ch]} fill="none" stroke="currentColor" strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </span>
  );
}

function Row({ ch, title, meta, sub, iast, toks, active, voice, onTap, resumeKey }: { ch: RowKind; title: string; meta?: string | null; sub?: string | null; iast?: string | null; toks: string[]; active?: boolean; voice?: boolean; onTap: () => void; resumeKey?: string }) {
  const ref = useRef<HTMLDivElement | null>(null);
  useEffect(() => { if (active) ref.current?.scrollIntoView({ block: "nearest" }); }, [active]);
  return (
    <div ref={ref} role="button" data-search-resume-key={resumeKey} tabIndex={0} onClick={onTap}
      onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onTap(); } }}
      style={{ display: "flex", alignItems: "center", gap: 13, padding: "11px 8px", margin: "0 -4px", borderRadius: 10, borderBottom: "0.5px solid var(--color-hairline)", background: active ? "var(--color-bg-2)" : "transparent", cursor: "pointer", textAlign: "left" }}>
      <Monogram ch={ch} />
      <span style={{ minWidth: 0, flex: 1 }}>
        <span style={{ display: "flex", alignItems: "baseline", gap: 7, minWidth: 0 }}>
          <span lang={sourceLang(title)} style={{ fontFamily: "var(--font-text)", fontSize: "var(--text-callout)", fontWeight: 600, color: "var(--color-label)", lineHeight: 1.3, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{hl(title, toks)}</span>
          {meta && <span style={{ flexShrink: 0, fontFamily: "var(--font-text)", fontSize: "var(--text-footnote)", fontWeight: 500, color: "var(--color-label-3)", fontVariantNumeric: "tabular-nums" }}>{meta}</span>}
        </span>
        {iast && <span style={{ display: "block", fontFamily: "var(--font-scripture)", fontStyle: "italic", fontSize: "var(--text-footnote)", color: "var(--color-label-3)", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{iast}</span>}
        {sub && <span lang={sourceLang(sub)} style={{ ...(voice ? SCRIPTURE_VOICE : { fontFamily: "var(--font-text)" }), fontSize: "var(--text-footnote)", color: "var(--color-label-3)", lineHeight: 1.35, overflow: "hidden", textOverflow: "ellipsis", display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical" } as React.CSSProperties}>{hl(sub, toks)}</span>}
      </span>
      <span style={{ flexShrink: 0, color: "var(--color-label-3)", fontSize: "var(--text-title3)" }}>›</span>
    </div>
  );
}

function ExactCard({ ex, active, onTap, resumeKey, words }: { ex: ExactHit; active: boolean; onTap: () => void; resumeKey: string; words: SearchWords }) {
  const ref = useRef<HTMLButtonElement | null>(null);
  useEffect(() => { if (active) ref.current?.scrollIntoView({ block: "nearest" }); }, [active]);
  const eyebrow = ex.kind === "verse" ? words.verse : ex.level === "chapter" ? words.chapter : words.section;
  const second = ex.kind === "verse" ? ex.snippet : ex.title;
  return (
    <button ref={ref} type="button" data-search-resume-key={resumeKey} onClick={onTap}
      style={{ display: "flex", alignItems: "center", gap: 13, width: "100%", textAlign: "left", marginTop: 14,
        padding: "13px 14px", borderRadius: 14, border: "0.5px solid var(--color-hairline)", background: active ? "var(--color-bg-3)" : "var(--color-bg-2)", cursor: "pointer" }}>
      <span style={{ flexShrink: 0, width: 42, height: 42, borderRadius: 11, display: "grid", placeItems: "center", background: "var(--color-bg-3)", color: "var(--color-label-2)" }}>
        <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden>
          <path d="M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3V4zM5 17a3 3 0 0 1 3-3h11" fill="none" stroke="currentColor" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </span>
      <span style={{ minWidth: 0, flex: 1 }}>
        <span style={{ display: "block", fontFamily: "var(--font-text)", fontSize: "var(--text-caption)", fontWeight: 600, textTransform: "uppercase", letterSpacing: "var(--ls-caption)", color: "var(--color-label-3)" }}>{eyebrow}</span>
        <span style={{ display: "flex", alignItems: "baseline", gap: 7 }}>
          <span lang={sourceLang(ex.book)} style={{ fontFamily: "var(--font-text)", fontSize: "var(--text-body)", fontWeight: 600, color: "var(--color-label)", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{ex.book}</span>
          {ex.kind === "verse" && ex.ref && <span style={{ flexShrink: 0, fontFamily: "var(--font-text)", fontSize: "var(--text-subhead)", fontWeight: 500, color: "var(--color-label-3)", fontVariantNumeric: "tabular-nums" }}>{ex.ref}</span>}
        </span>
        {second && <span lang={sourceLang(second)} style={{ fontFamily: "var(--font-text)", display: "-webkit-box", WebkitLineClamp: 1, WebkitBoxOrient: "vertical", overflow: "hidden", marginTop: 1, fontSize: "var(--text-footnote)", color: "var(--color-label-3)" } as React.CSSProperties}>{second}</span>}
      </span>
      <span style={{ flexShrink: 0, color: "var(--color-label-3)", fontSize: "var(--text-title3)" }}>›</span>
    </button>
  );
}

function MoreLink({ n, active, onTap, words }: { n: number; active: boolean; onTap: () => void; words: SearchWords }) {
  const ref = useRef<HTMLButtonElement | null>(null);
  useEffect(() => { if (active) ref.current?.scrollIntoView({ block: "nearest" }); }, [active]);
  return (
    <button ref={ref} type="button" onClick={onTap}
      style={{ display: "flex", alignItems: "center", justifyContent: "space-between", width: "100%", textAlign: "left",
        padding: "11px 8px", paddingLeft: 61, margin: "0 -4px", borderRadius: 10, border: "none",
        background: active ? "var(--color-bg-2)" : "transparent", cursor: "pointer",
        fontFamily: "var(--font-text)", fontSize: "var(--text-subhead)", fontWeight: 500, color: "var(--color-label-2)" }}>
      <span>{words.more} · {n}</span>
      <span style={{ color: "var(--color-label-3)", fontSize: "var(--text-title3)" }}>›</span>
    </button>
  );
}

function Section({ title, count, children }: { title: string; count?: number; children: React.ReactNode }) {
  return (
    <section style={{ marginTop: 18 }}>
      <h3 style={{ margin: "0 0 6px", fontFamily: "var(--font-text)", fontSize: "var(--text-footnote)", fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.4px", color: "var(--color-label-3)" }}>
        {title}{count != null && <span style={{ fontWeight: 500, opacity: 0.7 }}> · {count}</span>}
      </h3>
      {children}
    </section>
  );
}

const GROUP_LABEL = SEARCH_WORDS.ru.groups;
type GroupKey = keyof typeof GROUP_LABEL;
const GROUP_ORDER: GroupKey[] = ["people", "places", "books", "verses", "chapters", "prayers", "kirtans", "centers", "restaurants", "cities", "recipes", "tools", "pages"];
type PlaceHit = { id: string; title: string; sub: string | null; href: string };
const RESULT_GROUP: Record<string, GroupKey | "all"> = {
  exact: "all", p: "people", pl: "places", b: "books", bs: "books", v: "verses", c: "chapters", pr: "prayers",
  ki: "kirtans", ce: "centers", re: "restaurants", ci: "cities", rc: "recipes", to: "tools", pg: "pages",
};
function resultGroup(key: string): GroupKey | "all" | null {
  const colon = key.indexOf(":");
  if (colon < 1 || colon === key.length - 1) return null;
  const prefix = key.slice(0, colon);
  return Object.prototype.hasOwnProperty.call(RESULT_GROUP, prefix) ? RESULT_GROUP[prefix] : null;
}
// Порядок выдачи может меняться; адрес результата устойчивее номера строки.
function hrefKeys(prefix: string, rows: readonly { href: string }[]): string[] {
  const seen = new Map<string, number>();
  return rows.map(({ href }) => {
    const n = seen.get(href) ?? 0;
    seen.set(href, n + 1);
    return prefix + ":" + JSON.stringify([href, n]);
  });
}

function Chip({ label, count, active, onClick }: { label: string; count: number; active: boolean; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} aria-pressed={active}
      style={{
        flexShrink: 0, display: "inline-flex", alignItems: "baseline", gap: 5, padding: "6px 13px", borderRadius: 999,
        border: active ? "0.5px solid var(--color-label)" : "0.5px solid var(--color-hairline)",
        background: active ? "var(--color-label)" : "var(--color-bg-2)",
        color: active ? "var(--color-bg)" : "var(--color-label-2)",
        fontFamily: "var(--font-text)", fontSize: "var(--text-subhead)", fontWeight: active ? 600 : 500, lineHeight: 1, cursor: "pointer", whiteSpace: "nowrap",
      }}>
      {label}<span style={{ fontVariantNumeric: "tabular-nums", opacity: 0.6, fontWeight: 500 }}>{count}</span>
    </button>
  );
}

export default function SearchScreen({ lang, onBack, onOpenEntity, onOpenBook, onNavigate, site }: {
  lang: SearchLang;
  onBack: () => void;
  onOpenEntity: (id: string, type: string | null) => void;
  onOpenBook: (work: string) => void;
  onNavigate: (href: string) => void;
  site?: { index: readonly CatalogHit[]; initialQuery?: string };
}) {
  const words = SEARCH_WORDS[lang];
  const other = lang === "ru" ? "en" : "ru";
  useEffect(() => {
    const previousLang = document.documentElement.lang, previousTitle = document.title;
    const title = `${words.title} · Mahābhāva Dhāma`;
    document.documentElement.lang = lang; document.title = title;
    return () => {
      if (document.documentElement.lang === lang) document.documentElement.lang = previousLang;
      if (document.title === title) document.title = previousTitle;
    };
  }, [lang, words.title]);
  // 27.12.2026: ссылка вида /search?q=… открывала пустой поиск — запросом нельзя было поделиться.
  type ResultReturn = { q: string; entry: string; filter: GroupKey | "all"; key: string; top: number; scroll: number };
  const [initialReturn] = useState<ResultReturn | null>(() => {
    const st = window.history.state?.searchCenterReturn;
    const entry = window.location.pathname + window.location.search;
    const group = typeof st?.key === "string" && st.key.length <= 4096 ? resultGroup(st.key) : null;
    return st && typeof st.q === "string" && st.q.length <= 120 && st.entry === entry && group &&
      (st.filter === "all" || st.filter === group) &&
      Number.isFinite(st.top) && Number.isFinite(st.scroll) ? st : null;
  });
  const pendingReturn = useRef(initialReturn);
  const [languageReturn] = useState(() => {
    const st = history.state?.searchLanguageReturn;
    return st?.entry === location.pathname + location.search && typeof st.q === "string" && st.q.length <= 120 ? st.q as string : null;
  });
  const [q, setQRaw] = useState(() => {
    try { return (initialReturn?.q ?? languageReturn ?? site?.initialQuery ?? new URLSearchParams(window.location.search).get("q") ?? "").slice(0, 120); } catch { return ""; }
  });
  const [res, setRes] = useState<Results | null>(null);
  const [resScope, setResScope] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [filter, setFilterRaw] = useState<GroupKey | "all">(initialReturn?.filter ?? "all");
  const clearResultReturn = () => {
    pendingReturn.current = null;
    if (history.state?.searchCenterReturn?.entry === location.pathname + location.search) rememberNavState({ searchCenterReturn: null });
  };
  const setQ = (next: string) => {
    if (next !== q) { clearResultReturn(); if (history.state?.searchLanguageReturn) rememberNavState({ searchLanguageReturn: null }); }
    setQRaw(next.slice(0, 120));
    if (site) { const url = new URL(location.href); if (next.trim()) url.searchParams.set("q",next.slice(0,120)); else url.searchParams.delete("q"); replaceUrl(url.pathname+url.search+url.hash,true); }
  };
  const setFilter = (next: GroupKey | "all") => { if (next !== filter) clearResultReturn(); setFilterRaw(next); };
  const [dirReady, setDirReady] = useState(false);
  const [recent, setRecent] = useState<string[]>(() => loadRecent());
  const [activeKey, setActiveKey] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const seq = useRef(0);
  const [dirCentresRaw, setDirCentresRaw] = useState<PlaceItem[]>([]);
  const [dirRestRaw, setDirRestRaw] = useState<PlaceItem[]>([]);
  const [dirScope, setDirScope] = useState<string | null>(null);
  const dirTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const dirSeq = useRef(0);

  useEffect(() => { if (!site || initialReturn) inputRef.current?.focus(); }, []);
  useEffect(() => {
    if (!initialReturn) return;
    const cancel = () => { pendingReturn.current = null; };
    const focus = (e: FocusEvent) => { if (e.target !== inputRef.current && e.target !== document.body) cancel(); };
    for (const type of ["keydown","pointerdown","wheel","touchstart"]) window.addEventListener(type, cancel, true);
    window.addEventListener("focusin", focus, true);
    return () => { for (const type of ["keydown","pointerdown","wheel","touchstart"]) window.removeEventListener(type, cancel, true); window.removeEventListener("focusin", focus, true); };
  }, [initialReturn]);

  const query = q.trim();
  const searching = query.length >= 2;
  const toks = useMemo(() => tokensOf(query), [query]);

  // Книги — клиентский поиск (фаззи, опечатки, IAST, алиасы) по каталогу из D1.
  const catalog = useCatalog();
  const bookHits = useMemo(() => (searching ? searchBooks(query, catalog).slice(0, 8).map((h) => h.book) : []), [query, searching, catalog]);

  // Города календаря — клиентский индекс из /data/vaisnava-locations.json (≈272 города).
  const [cities, setCities] = useState<CityDoc[]>([]);
  const [citiesReady, setCitiesReady] = useState(false);
  const [citiesError, setCitiesError] = useState(false);
  const [citiesRetry, setCitiesRetry] = useState(0);
  useEffect(() => {
    let on = true;
    setCitiesError(false);
    setCitiesReady(false);
    loadCityDocs().then((c) => { if (on) { setCities(c); setCitiesReady(true); } }).catch(() => { if (on) { setCities([]); setCitiesError(true); } });
    return () => { on = false; };
  }, [citiesRetry]);

  // Статический сквозной поиск: города, рецепты, киртан-исполнители, разделы приложения.
  const staticHits = useMemo<StaticHit[]>(() => (searching ? searchStatic(query, cities, lang) : []), [query, searching, cities, lang]);
  const cityHits = useMemo(() => staticHits.filter((h) => h.group === "cities"), [staticHits]);
  const recipeHits = useMemo(() => staticHits.filter((h) => h.group === "recipes"), [staticHits]);
  const kirtanHits = useMemo(() => staticHits.filter((h) => h.group === "kirtans"), [staticHits]);
  const toolHits = useMemo(() => staticHits.filter((h) => h.group === "tools"), [staticHits]);

  // Серверный сквозной поиск (личности, стихи, главы, молитвы, страницы, центры).
  useEffect(() => {
    if (timer.current) clearTimeout(timer.current);
    const id = ++seq.current;
    setRes(null); setResScope(null);
    if (query.length < 2) { setLoading(false); return; }
    setLoading(true);
    timer.current = setTimeout(() => {
      fetch(api(`/search?q=${encodeURIComponent(query)}&_cb=${Date.now()}`), { cache: "no-store" })
        .then((r) => r.json())
        .then((d) => { if (id === seq.current) { setRes({ ...EMPTY, ...d }); setResScope(query); setLoading(false); } })
        .catch(() => { if (id === seq.current) { setRes(EMPTY); setResScope(query); setLoading(false); } });
    }, 200);
    return () => { ++seq.current; if (timer.current) clearTimeout(timer.current); };
  }, [query]);

  // Каталог центров/ресторанов из общей базы (/api/places) — RU-совпадения по
  // названию, городу, региону и стране. Так глобальный поиск находит реальный
  // центр (напр. Евпатория), а не только «город» календаря.
  useEffect(() => {
    if (dirTimer.current) clearTimeout(dirTimer.current);
    const id = ++dirSeq.current;
    setDirScope(null); setDirReady(false); setDirCentresRaw([]); setDirRestRaw([]);
    if (query.length < 2) return;
    dirTimer.current = setTimeout(() => {
      const enc = encodeURIComponent(query);
      Promise.all([
        fetch(api(`/places?kind=centre&q=${enc}&limit=12`)).then((x) => x.json()).catch(() => ({ items: [] })),
        fetch(api(`/places?kind=restaurant&q=${enc}&limit=12`)).then((x) => x.json()).catch(() => ({ items: [] })),
      ]).then(([c, rr]) => {
        if (id !== dirSeq.current) return;
        setDirCentresRaw(Array.isArray(c?.items) ? c.items : []);
        setDirRestRaw(Array.isArray(rr?.items) ? rr.items : []);
        setDirScope(query); setDirReady(true);
      }).catch(() => { if (id === dirSeq.current) { setDirCentresRaw([]); setDirRestRaw([]); setDirScope(query); setDirReady(true); } });
    }, 220);
    return () => { ++dirSeq.current; if (dirTimer.current) clearTimeout(dirTimer.current); };
  }, [query]);

  // Сброс выделения навигации при смене запроса/фильтра.
  useEffect(() => { setActiveKey(null); }, [query, filter]);

  const r = searching && resScope === query ? res ?? EMPTY : EMPTY;
  const registeredName = useMemo(() => searching ? exactRegisteredPerson(query,lang) : undefined,[searching,query,lang]);
  // The currently mounted application search has no site index. Exact registered aliases still deserve their actual landing.
  const exactPerson = !site ? registeredName : undefined;
  const peopleRows:Person[] = exactPerson ? [{id:exactPerson.id,type:"person",name_ru:exactPerson.name_ru,name_iast:exactPerson.name_iast},...r.personalities.filter(p=>!exactPerson.identityIds.includes(p.id))] : r.personalities;
  // Центры: заявленные (D1, богатые карточки /center) сверху, затем каталог
  // (/place/:id). Город/название — не идентичность, только ID или canonical href.
  const centresUnified = useMemo<PlaceHit[]>(() => {
    const d1 = r.centers;
    const occurrences = new Map<string, number>();
    const d1Hits: PlaceHit[] = d1.map(c => {
      const occurrence = occurrences.get(c.href) ?? 0;
      occurrences.set(c.href, occurrence + 1);
      return { id: "d1c:" + JSON.stringify([c.href, occurrence]), title: c.name, sub: c.city, href: c.href };
    });
    const dir: PlaceHit[] = (searching && dirScope === query ? dirCentresRaw : [])
      .map((pl) => ({ id: "dc:" + pl.id, title: lang === "en" ? pl.name || pl.nameRu : pl.nameRu || pl.name, sub: [lang === "en" ? pl.city || pl.cityRu : pl.cityRu || pl.city, lang === "en" ? pl.country || pl.countryRu : pl.countryRu || pl.country].filter(Boolean).join(" · ") || null, href: "/place/" + pl.id }));
    return uniqueCentreHits([...d1Hits, ...dir]);
  }, [r.centers, dirCentresRaw, dirScope, query, searching, lang]);
  const restaurantsHits = useMemo<PlaceHit[]>(() =>
    (searching && dirScope === query ? dirRestRaw : []).map((pl) => ({ id: "dr:" + pl.id, title: lang === "en" ? pl.name || pl.nameRu : pl.nameRu || pl.name, sub: [lang === "en" ? pl.city || pl.cityRu : pl.cityRu || pl.city, lang === "en" ? pl.country || pl.countryRu : pl.countryRu || pl.country].filter(Boolean).join(" · ") || null, href: "/restaurant/" + pl.id })),
    [dirRestRaw, dirScope, query, searching, lang]);
  const recordRecent = (term: string) => {
    const t = term.trim();
    if (t.length < 2) return;
    setRecent((prev) => {
      const next = [t, ...prev.filter((x) => x.toLowerCase() !== t.toLowerCase())].slice(0, 8);
      saveRecent(next);
      return next;
    });
  };
  const clearRecent = () => { setRecent([]); saveRecent([]); };
  const personName = (p: Person) => (lang === "en" ? p.name_iast || p.name_ru : p.name_ru) || p.id;
  const personIast = (p: Person) => lang === "en" && p.name_iast ? null : p.name_iast;
  const bookName = (b: CatalogBook) => lang === "en" ? b.iast || b.title : b.title;
  const goEntity = (id: string, type: string | null) => { recordRecent(query); onOpenEntity(id, type); };
  const goNav = (href: string) => { recordRecent(query); onNavigate(href); };
  const goPerson = (p:Person) => {
    if(exactPerson?.id===p.id){recordRecent(query);window.location.assign(exactPerson.href);}
    else goEntity(p.id,p.type);
  };
  // Город календаря: запоминаем выбор и открываем «Календарь» уже на этом городе.
  const goCity = (loc: LocCity) => {
    recordRecent(query);
    try { localStorage.setItem("cal-loc", JSON.stringify(loc)); } catch { /* приватный режим */ }
    try { window.dispatchEvent(new CustomEvent("cal:set-loc", { detail: loc })); } catch { /* noop */ }
    onNavigate("/calendar");
  };
  // Статический результат → действие по типу навигации (путь или город).
  const goStatic = (h: StaticHit) => { if (h.nav.kind === "city") goCity(h.nav.loc); else goNav(h.nav.href); };
  const openBook = (b: CatalogBook) => {
    recordRecent(query);
    if (b.readable && (BOOKS as Record<string, unknown>)[b.id]) onOpenBook(b.id);
    else onOpenEntity(b.id, "scripture");
  };

  // труды ачарьев, у которых есть карточка, но нет в каталоге книг: показываем в «Книгах» следом за каталогом
  const scriptRows: Person[] = canonicalCatalogScriptures(r.scriptures ?? [], catalog).filter((x) => !bookHits.some((b) => b.id === x.id || (!site && (b.title || "").toLowerCase() === (x.name_ru || "").toLowerCase())));
  // «Святые места»: карточки мест из библиотеки и места раздела «Дхама» (у тех свой адрес /dhama/<дхама>/<место>)
  const placeRows: Person[] = [...r.places, ...(r.tirthas ?? []).map((t) => ({ id: t.dhama + "/" + t.id, type: "tirtha", name_ru: t.name_ru, name_iast: t.name_iast }))];
  const goPlace = (p: Person) => (p.type === "tirtha" ? goNav("/dhama/" + p.id) : goEntity(p.id, p.type));
  // The static site uses the same API/query, static results and book engine as the app.
  // Only registered route identities determine section/kind; city choices are stateful, not URL duplicates.
  type SiteRow = { key:string; group:GroupKey; href:string; title:string; section:string|null; kind:string; language:string|null; sub?:string|null; go:()=>void; stateful?:boolean };
  const matched = useMemo(()=> site && searching ? searchSiteIndex(site.index,query):[],[site,searching,query]);
  const siteRows:SiteRow[] = [];
  if(site && searching) {
    const registered = new Map(site.index.map(h=>[canonicalSearchKey(h.href),h]));
    const byID=new Map(site.index.map(h=>[h.id,h]));
    const seen=new Map<string,number>();
    const groupOf=(h:CatalogHit):GroupKey=>h.kindId==="person"||h.kindId==="acharya"?"people":h.sectionId==="books"?"books":"pages";
    const fromCatalog=(h:CatalogHit,sub?:string|null):SiteRow=>({key:({people:"p",books:"b",pages:"pg"} as const)[groupOf(h) as "people"|"books"|"pages"]+":"+h.id,group:groupOf(h),href:h.href,title:h.title,section:h.section,kind:h.kind,language:h.language,sub:[h.context,h.availability==="card"?words.soon:null,sub].filter(Boolean).join(" · "),go:()=>goNav(h.href)});
    const add=(h:SiteRow)=>{const k=h.stateful?h.key:canonicalSearchKey(h.href);if(!k)return;const n=seen.get(k);if(n!==undefined){if(h.sub&&!siteRows[n].sub)siteRows[n]={...siteRows[n],sub:h.sub};return;}seen.set(k,siteRows.length);siteRows.push(h);};
    const remote=(group:GroupKey,key:string,href:string,title:string,sub:string|null|undefined,go:()=>void,stateful=false,identity?:CatalogHit)=>{
      const known=stateful?null:identity??registered.get(canonicalSearchKey(href));
      if(known){add(fromCatalog(known,sub));return;}
      const path=canonicalSearchKey(href);
      const parent=!stateful&&(group==="verses"||group==="chapters")&&path?site.index.find(h=>h.source==="book"&&path.startsWith(h.href+"/")):null;
      const catalogue=group==="books"?site.index.find(h=>h.sectionId==="books"):null;
      add({key,group,href,title,section:parent?.section??catalogue?.section??null,kind:words.groups[group],language:null,sub,go,stateful});
    };
    const entityHref=(p:Person)=>{const work=canonicalCatalogWork(p.id);return (p.type==="scripture"||work!==p.id)&&BOOKS[work]?bookPath(work):"/"+p.id;};
    const samePerson=(p:Person)=>{const h=registeredPersonHit(site.index,p.id)??byID.get("page:"+p.id);return h&&(h.kindId==="person"||h.kindId==="acharya")?h:undefined;};
    // Exact registered person names outrank a coincidental exact reference; neither result is removed.
    if(registeredName){const h=matched.find(x=>x.identityIds?.includes(registeredName.id));if(h)add(fromCatalog(h));}
    if(r.exact)remote(r.exact.kind==="verse"?"verses":"chapters",(r.exact.kind==="verse"?"v:":"c:")+r.exact.href,r.exact.href,[r.exact.book,r.exact.ref||r.exact.title].filter(Boolean).join(" · "),r.exact.snippet,()=>goNav(r.exact!.href));
    for(const h of matched)add(fromCatalog(h));
    for(const p of r.personalities)remote("people","p:"+p.id,entityHref(p),personName(p),personIast(p),()=>goEntity(p.id,p.type),false,samePerson(p));
    for(const p of placeRows)remote("places","pl:"+p.id,p.type==="tirtha"?"/dhama/"+p.id:entityHref(p),personName(p),personIast(p),()=>goPlace(p));
    for(const b of bookHits)remote("books","b:"+b.id,b.readable&&BOOKS[b.id]?bookPath(b.id):entityHref({id:b.id,type:"scripture",name_ru:b.title,name_iast:b.iast??null}),bookName(b),b.readable?null:words.soon,()=>openBook(b));
    for(const p of scriptRows)remote("books","bs:"+p.id,entityHref(p),personName(p),personIast(p),()=>goEntity(p.id,"scripture"));
    for(const v of r.verses)remote("verses","v:"+v.href,v.href,[v.book,v.ref].filter(Boolean).join(" · "),v.snippet,()=>goNav(v.href));
    for(const c of r.chapters)remote("chapters","c:"+c.href,c.href,c.title||workLabel(c.work),workLabel(c.work),()=>goNav(c.href));
    for(const p of r.prayers)remote("prayers","pr:"+p.href,p.href,p.name||words.prayer,p.snippet||p.subtitle,()=>goNav(p.href));
    for(const p of r.pages)remote("pages","pg:"+p.href,p.href,p.name||words.page,p.snippet||p.subtitle,()=>goNav(p.href));
    for(const h of centresUnified)remote("centers","ce:"+h.id,h.href,h.title,h.sub,()=>goNav(h.href));
    for(const h of restaurantsHits)remote("restaurants","re:"+h.id,h.href,h.title,h.sub,()=>goNav(h.href));
    for(const [g,rs] of [["kirtans",kirtanHits],["cities",cityHits],["recipes",recipeHits],["tools",toolHits]] as const)
      for(const h of rs)remote(g,({kirtans:"ki",cities:"ci",recipes:"rc",tools:"to"} as const)[g]+":"+h.id,h.nav.kind==="city"?"/calendar":h.nav.href,h.title,h.subtitle,()=>goStatic(h),h.nav.kind==="city");
  }
  const counts: Record<GroupKey, number> = {
    people: peopleRows.length, books: bookHits.length + scriptRows.length, verses: r.verses.length,
    chapters: r.chapters.length, prayers: r.prayers.length, kirtans: kirtanHits.length,
    places: placeRows.length, centers: centresUnified.length, restaurants: restaurantsHits.length,
    cities: cityHits.length, recipes: recipeHits.length, tools: toolHits.length, pages: r.pages.length,
  };
  if(site) for(const k of GROUP_ORDER)counts[k]=siteRows.filter(h=>h.group===k).length;
  const present = GROUP_ORDER.filter((k) => counts[k] > 0);
  const total = present.reduce((s, k) => s + counts[k], 0);
  // Если активный фильтр опустел после нового запроса — мягко возвращаемся к «Все».
  const activeFilter: GroupKey | "all" = filter !== "all" && counts[filter] === 0 ? "all" : filter;
  const show = (k: GroupKey) => searching && counts[k] > 0 && (activeFilter === "all" || activeFilter === k);
  const nothing = searching && !loading && resScope === query && dirScope === query && res !== null && citiesReady && total === 0 && !r.exact;

  // В обзоре («Все») каждая категория показывает превью; полный список — в фильтре.
  const PREVIEW = 6;
  const vis = (k: GroupKey) => (activeFilter === "all" ? Math.min(PREVIEW, counts[k]) : counts[k]);

  const exactKey = r.exact ? "exact:" + r.exact.href : "";
  const verseKeys = hrefKeys("v", r.verses), chapterKeys = hrefKeys("c", r.chapters);
  const prayerKeys = hrefKeys("pr", r.prayers), pageKeys = hrefKeys("pg", r.pages);
  const openResult = (key: string, go: () => void) => {
    // Native landing navigation may discard history.state on cold Back; the existing q URL contract retains the query.
    if(exactPerson && key==="p:"+exactPerson.id){const url=new URL(location.href);url.searchParams.set("q",query);replaceUrl(url.pathname+url.search+url.hash,true);}
    const main = inputRef.current?.closest("main");
    const node = main && Array.from(main.querySelectorAll<HTMLElement>("[data-search-resume-key]")).find(x => x.dataset.searchResumeKey === key);
    // Историческое имя поля сохранено: прежние записи центров и городов по-прежнему читаются.
    if (main && node) rememberNavState({ searchCenterReturn: { q, entry: window.location.pathname + window.location.search, filter: activeFilter, key, scroll: site ? window.scrollY : main.scrollTop, top: node.getBoundingClientRect().top - (site?0:main.getBoundingClientRect().top) } });
    go();
  };

  // Плоский список видимых результатов в порядке отображения — для навигации стрелками.
  const navItems: { id: string; label: string; go: () => void }[] = [];
  if (!exactPerson && searching && r.exact && activeFilter === "all") navItems.push({ id: exactKey, label: [r.exact.book, r.exact.ref || r.exact.title].filter(Boolean).join(" · "), go: () => openResult(exactKey, () => goNav(r.exact!.href)) });
  const pushGroup = <T,>(k: GroupKey, rows: T[], idOf: (row: T, i: number) => string, goOf: (row: T) => void, labelOf: (row: T) => string) => {
    if (!show(k)) return;
    rows.slice(0, vis(k)).forEach((row, i) => { const key = idOf(row, i); navItems.push({ id: key, label: labelOf(row), go: () => openResult(key, () => goOf(row)) }); });
    if (activeFilter === "all" && counts[k] > PREVIEW) navItems.push({ id: "more:" + k, label: words.more + " · " + words.groups[k] + " · " + counts[k], go: () => setFilter(k) });
  };
  pushGroup("people", peopleRows, (p) => "p:" + p.id, goPerson, personName);
  if (exactPerson && searching && r.exact && activeFilter === "all") navItems.push({ id: exactKey, label: [r.exact.book, r.exact.ref || r.exact.title].filter(Boolean).join(" · "), go: () => openResult(exactKey, () => goNav(r.exact!.href)) });
  pushGroup("places", placeRows, (p) => "pl:" + p.id, (p) => goPlace(p), personName);
  const bookNav = [...bookHits.map(b => ({ id: "b:" + b.id, label: bookName(b), go: () => openBook(b) })), ...scriptRows.map(x => ({ id: "bs:" + x.id, label: personName(x), go: () => goEntity(x.id, "scripture") }))];
  pushGroup("books", bookNav, b => b.id, b => b.go(), b => b.label);
  pushGroup("verses", r.verses, (_v, i) => verseKeys[i], (v) => goNav(v.href), v => [v.book,v.ref].filter(Boolean).join(" · "));
  pushGroup("chapters", r.chapters, (_c, i) => chapterKeys[i], (c) => goNav(c.href), c => c.title || workLabel(c.work));
  pushGroup("prayers", r.prayers, (_p, i) => prayerKeys[i], (p) => goNav(p.href), p => p.name || words.prayer);
  pushGroup("kirtans", kirtanHits, (h) => "ki:" + h.id, (h) => goStatic(h), h => h.title);
  const goCenter = (h: PlaceHit) => goNav(h.href);
  pushGroup("centers", centresUnified, (h) => "ce:" + h.id, (h) => goCenter(h), h => h.title);
  pushGroup("restaurants", restaurantsHits, (h) => "re:" + h.id, (h) => goNav(h.href), h => h.title);
  pushGroup("cities", cityHits, (h) => "ci:" + h.id, (h) => goStatic(h), h => h.title);
  pushGroup("recipes", recipeHits, (h) => "rc:" + h.id, (h) => goStatic(h), h => h.title);
  pushGroup("tools", toolHits, (h) => "to:" + h.id, (h) => goStatic(h), h => h.title);
  pushGroup("pages", r.pages, (_p, i) => pageKeys[i], (p) => goNav(p.href), p => p.name || words.page);
  const visibleSite=siteRows.filter(h=>activeFilter==="all"||h.group===activeFilter);
  if(site){navItems.length=0;for(const h of visibleSite)navItems.push({id:h.key,label:h.title,go:()=>openResult(h.key,h.go)});}
  useLayoutEffect(() => {
    const saved = pendingReturn.current;
    if (!saved || !res || resScope !== query || dirScope !== query || loading || !dirReady || saved.q !== q || saved.filter !== filter) return;
    if (saved.key.startsWith("ci:") && !citiesReady && !citiesError) return;
    const main = inputRef.current?.closest("main");
    const node = main && Array.from(main.querySelectorAll<HTMLElement>("[data-search-resume-key]")).find(x => x.dataset.searchResumeKey === saved.key);
    if (!node || !main) return; // поздний каталог книг ещё может добавить точный результат
    pendingReturn.current = null;
    if(site){window.scrollTo({top:saved.scroll,behavior:"instant"});window.scrollBy({top:node.getBoundingClientRect().top-saved.top,behavior:"instant"});}
    else {main.scrollTop = saved.scroll;main.scrollTop += node.getBoundingClientRect().top - main.getBoundingClientRect().top - saved.top;}
    node.focus({ preventScroll: true });
    node.scrollIntoView({ block: "nearest", inline: "nearest", behavior: "instant" });
    setActiveKey(saved.key);
  }, [q, filter, res, resScope, dirScope, query, loading, dirReady, centresUnified, restaurantsHits, citiesReady, citiesError, staticHits, bookHits, site, matched]);
  const active = navItems.findIndex(item => item.id === activeKey);
  const activeId = active >= 0 ? activeKey : null;
  const activeLabel = active >= 0 ? navItems[active].label : "";
  const [announcement, setAnnouncement] = useState("");
  useEffect(() => { setAnnouncement(document.activeElement === inputRef.current && activeId ? activeLabel : ""); }, [activeId, activeLabel]);
  useEffect(() => { const clear = (e: FocusEvent) => { if (e.target !== inputRef.current) setAnnouncement(""); }; document.addEventListener("focusin", clear); return () => document.removeEventListener("focusin", clear); }, []);
  useEffect(() => { if (activeKey !== null && active < 0) setActiveKey(null); }, [activeKey, active]);
  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown") { e.preventDefault(); setActiveKey(key => navItems[Math.min(navItems.findIndex(item => item.id === key) + 1, navItems.length - 1)]?.id ?? null); }
    else if (e.key === "ArrowUp") { e.preventDefault(); setActiveKey(key => navItems[navItems.findIndex(item => item.id === key) - 1]?.id ?? null); }
    else if (e.key === "Enter") { const target = navItems.find(item => item.id === activeKey); if (target) { e.preventDefault(); target.go(); } }
    else if (e.key === "Escape") { if (q) { e.preventDefault(); setQ(""); setActiveKey(null); } else if(!site) onBack(); }
  };

  return (
    <div lang={lang} style={{ minHeight: "100%", background: "var(--color-bg)", color: "var(--color-label)" }}>
      {/* ЗКН-Д019 — СТРОКА ПОИСКА = ЭТАЛОН APP STORE.
          Замер по скриншоту iOS 26.5: капсула, высота 38, врезка 20 от края,
          заливка цвета карточки, БЕЗ обводки — читается мягкой тенью; лупа
          слева, крестик очистки справа. Прежняя обведённая «коробочка» radius 12
          — язык веб-формы, а не iOS. */}
      <div style={{ position: site?"static":"sticky", top: 0, zIndex: 11, display: "flex", alignItems: "center", gap: 8,
        padding: "9px var(--search-inset) 11px 10px",
        background: "color-mix(in srgb, var(--color-bg) 90%, transparent)", backdropFilter: "blur(12px)", WebkitBackdropFilter: "blur(12px)",
        borderBottom: present.length >= 2 ? "none" : "0.5px solid var(--color-hairline)" }}>
        {!site && <button type="button" aria-label={words.back} onClick={onBack}
          style={{ flexShrink: 0, display: "grid", height: 44, width: 44, placeItems: "center", borderRadius: "50%", border: "none", background: "none", color: "var(--color-label)", cursor: "pointer" }}>
          <BackIcon size={22} />
        </button>}
        <div style={{ flex: 1, minWidth: 0, "--search-h": "max(38px, calc(var(--lh-body) + var(--space-4)))" } as React.CSSProperties}>
          <SearchField value={q} onChange={setQ} onKeyDown={onKey} autoFocus={!site}
            inputRef={(el) => { inputRef.current = el; }}
            onClear={() => { setQ(""); setActiveKey(null); inputRef.current?.focus(); }}
            placeholder={words.input} inputLabel={words.title} clearLabel={words.clear} />
        </div>
        {!site && <a href={searchPath(other, q)} lang={other} onClick={e => {
          if (e.button !== 0 || e.metaKey || e.ctrlKey || e.altKey || e.shiftKey) return;
          e.preventDefault();
          rememberNavState({ searchLanguageReturn: { q, entry: location.pathname + location.search } });
          onNavigate(searchPath(other, q));
        }} style={{ minWidth: 44, minHeight: 44, display: "inline-flex", alignItems: "center", justifyContent: "center", color: "var(--color-label-2)", flexShrink: 0 }}>{words.otherLang}</a>}
      </div>

      <div data-search-announcement role="status" aria-live="polite" aria-atomic="true" style={{ position: "absolute", width: 1, height: 1, padding: 0, margin: -1, overflow: "hidden", clipPath: "inset(50%)", whiteSpace: "nowrap" }}>{announcement}</div>

      {searching && present.length >= 2 && (
        <div style={{ position: site?"static":"sticky", top: 64, zIndex: 10, display: "flex", gap: 8, padding: "9px 16px", overflowX: "auto",
          background: "color-mix(in srgb, var(--color-bg) 90%, transparent)", backdropFilter: "blur(12px)", WebkitBackdropFilter: "blur(12px)",
          borderBottom: "0.5px solid var(--color-hairline)", scrollbarWidth: "none" } as React.CSSProperties}>
          <Chip label={words.all} count={total} active={activeFilter === "all"} onClick={() => setFilter("all")} />
          {present.map((k) => (
            <Chip key={k} label={words.groups[k]} count={counts[k]} active={activeFilter === k} onClick={() => setFilter(k)} />
          ))}
        </div>
      )}

      <div style={{ padding: "10px 16px calc(40px + env(safe-area-inset-bottom,0px) + var(--player-extra, 0px))" }}>
        {searching && words.sourceNote && <p style={{ color: "var(--color-label-3)", fontSize: "var(--text-footnote)", margin: "0 0 8px" }}>{words.sourceNote}</p>}
        {!searching && recent.length > 0 && (
          <section style={{ marginTop: 16 }}>
            <div style={{ display: "flex", alignItems: "baseline", justifyContent: "space-between", margin: "0 0 10px" }}>
              <h3 style={{ margin: 0, fontFamily: "var(--font-text)", fontSize: "var(--text-footnote)", fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.4px", color: "var(--color-label-3)" }}>{words.recent}</h3>
              <button type="button" onClick={clearRecent}
                style={{ border: "none", background: "none", padding: 0, fontFamily: "var(--font-text)", fontSize: "var(--text-footnote)", color: "var(--color-label-3)", cursor: "pointer" }}>{words.clear}</button>
            </div>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
              {recent.map((t) => (
                <button key={t} type="button" onClick={() => setQ(t)}
                  style={{ display: "inline-flex", alignItems: "center", gap: 6, padding: "7px 13px", borderRadius: 999, border: "0.5px solid var(--color-hairline)",
                    background: "var(--color-bg-2)", color: "var(--color-label-2)", fontFamily: "var(--font-text)", fontSize: "var(--text-subhead)", lineHeight: 1, cursor: "pointer" }}>
                  <svg width="13" height="13" viewBox="0 0 24 24" aria-hidden style={{ opacity: 0.55 }}>
                    <path d="M12 7v5l3 2M21 12a9 9 0 1 1-3.5-7.1M21 4v4h-4" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                  {t}
                </button>
              ))}
            </div>
          </section>
        )}

        {!searching && recent.length === 0 && (
          <p style={{ marginTop: 28, textAlign: "center", color: "var(--color-label-3)", fontFamily: "var(--font-text)", fontSize: "var(--text-subhead)", lineHeight: 1.5 }}>
            {words.hint}
          </p>
        )}

        {searching && citiesError && (
          <div style={{ padding: "12px 8px", textAlign: "center", color: "var(--color-label-3)", fontFamily: "var(--font-text)", fontSize: "var(--text-subhead)" }}>
            <p role="status">{words.cityError}</p>
            <button type="button" onClick={e => { if (e.detail === 0) inputRef.current?.focus({ preventScroll: true }); setCitiesRetry(n => n + 1); }} style={{ minHeight: 44, minWidth: 44, padding: "8px 16px", border: "none", borderRadius: 999, background: "var(--color-glass-regular)", color: "var(--color-label)", font: "inherit", cursor: "pointer" }}>{words.retry}</button>
          </div>
        )}

        {nothing && (
          <p style={{ marginTop: 28, textAlign: "center", color: "var(--color-label-3)", fontFamily: "var(--font-text)", fontSize: "var(--text-subhead)" }}>{words.empty}</p>
        )}

        {site && searching && <ul className="site-search-results">{visibleSite.map(h=><li key={h.key}><a href={h.href} lang={h.language||undefined} data-search-resume-key={h.key} data-active={activeId===h.key?"true":undefined} onClick={e=>{if(e.button!==0||e.metaKey||e.ctrlKey||e.altKey||e.shiftKey)return;e.preventDefault();openResult(h.key,h.go);}}><span className="site-result-label" lang={lang}>{h.section??(lang==="ru"?"Раздел не установлен":"Section not assigned")} · {h.kind}</span><span className="site-result-title">{h.title}</span>{h.sub&&<span className="site-result-sub">{h.sub}</span>}</a></li>)}</ul>}
        {!site && <>
        {!exactPerson && searching && r.exact && activeFilter === "all" && (
          <ExactCard words={words} ex={r.exact} resumeKey={exactKey} active={activeId === exactKey} onTap={() => openResult(exactKey, () => goNav(r.exact!.href))} />
        )}

        {show("people") && (
          <Section title={words.groups.people} count={counts.people}>
            {peopleRows.slice(0, vis("people")).map((p) => (
              <Row key={"p" + p.id} resumeKey={"p:" + p.id} active={activeId === "p:" + p.id} ch="person" title={personName(p)} iast={personIast(p)} toks={toks} onTap={() => openResult("p:" + p.id, () => goPerson(p))} />
            ))}
            {activeFilter === "all" && counts.people > PREVIEW && <MoreLink words={words} n={counts.people} active={activeId === "more:people"} onTap={() => setFilter("people")} />}
          </Section>
        )}

        {exactPerson && searching && r.exact && activeFilter === "all" && (
          <ExactCard words={words} ex={r.exact} resumeKey={exactKey} active={activeId === exactKey} onTap={() => openResult(exactKey, () => goNav(r.exact!.href))} />
        )}
        {/* 27.12.2026: святые места — сразу после личностей: «говардхан» — это прежде всего холм, а не 30 стихов */}
        {show("places") && (
          <Section title={words.groups.places} count={counts.places}>
            {placeRows.slice(0, vis("places")).map((p) => (
              <Row key={"pl" + p.id} resumeKey={"pl:" + p.id} active={activeId === "pl:" + p.id} ch="place" title={personName(p)} iast={personIast(p)} toks={toks} onTap={() => openResult("pl:" + p.id, () => goPlace(p))} />
            ))}
            {activeFilter === "all" && counts.places > PREVIEW && <MoreLink words={words} n={counts.places} active={activeId === "more:places"} onTap={() => setFilter("places")} />}
          </Section>
        )}

        {show("books") && (
          <Section title={words.groups.books} count={counts.books}>
            {bookHits.slice(0, vis("books")).map((b) => (
              <Row key={"b" + b.id} resumeKey={"b:" + b.id} active={activeId === "b:" + b.id} ch="book" title={bookName(b)} iast={lang === "ru" ? b.iast || null : null} sub={b.readable ? null : words.soon} toks={toks} onTap={() => openResult("b:" + b.id, () => openBook(b))} />
            ))}
            {scriptRows.slice(0, Math.max(0, vis("books") - bookHits.length)).map((x) => (
              <Row key={"bs" + x.id} resumeKey={"bs:" + x.id} active={activeId === "bs:" + x.id} ch="book" title={personName(x)} iast={personIast(x)} toks={toks} onTap={() => openResult("bs:" + x.id, () => goEntity(x.id, "scripture"))} />
            ))}
            {activeFilter === "all" && counts.books > PREVIEW && <MoreLink words={words} n={counts.books} active={activeId === "more:books"} onTap={() => setFilter("books")} />}
          </Section>
        )}

        {show("verses") && (
          <Section title={words.groups.verses} count={counts.verses}>
            {r.verses.slice(0, vis("verses")).map((v, i) => (
              <Row key={verseKeys[i]} resumeKey={verseKeys[i]} active={activeId === verseKeys[i]} ch="verse" title={v.book} meta={v.ref || undefined} sub={v.snippet} toks={toks} onTap={() => openResult(verseKeys[i], () => goNav(v.href))} />
            ))}
            {activeFilter === "all" && counts.verses > PREVIEW && <MoreLink words={words} n={counts.verses} active={activeId === "more:verses"} onTap={() => setFilter("verses")} />}
          </Section>
        )}

        {show("chapters") && (
          <Section title={words.chaptersParts} count={counts.chapters}>
            {r.chapters.slice(0, vis("chapters")).map((c, i) => (
              <Row key={chapterKeys[i]} resumeKey={chapterKeys[i]} active={activeId === chapterKeys[i]} ch="chapter" title={c.title || "—"} sub={`${workLabel(c.work)}${c.level ? " · " + ((words.levels as Record<string,string>)[c.level] || c.level) : ""}`} toks={toks} onTap={() => openResult(chapterKeys[i], () => goNav(c.href))} />
            ))}
            {activeFilter === "all" && counts.chapters > PREVIEW && <MoreLink words={words} n={counts.chapters} active={activeId === "more:chapters"} onTap={() => setFilter("chapters")} />}
          </Section>
        )}

        {show("prayers") && (
          <Section title={words.groups.prayers} count={counts.prayers}>
            {r.prayers.slice(0, vis("prayers")).map((p, i) => (
              <Row key={prayerKeys[i]} resumeKey={prayerKeys[i]} active={activeId === prayerKeys[i]} ch="prayer" title={p.name || "—"} sub={p.snippet || p.subtitle} toks={toks} onTap={() => openResult(prayerKeys[i], () => goNav(p.href))} />
            ))}
            {activeFilter === "all" && counts.prayers > PREVIEW && <MoreLink words={words} n={counts.prayers} active={activeId === "more:prayers"} onTap={() => setFilter("prayers")} />}
          </Section>
        )}

        {show("kirtans") && (
          <Section title={words.groups.kirtans} count={counts.kirtans}>
            {kirtanHits.slice(0, vis("kirtans")).map((h) => (
              <Row key={"ki" + h.id} resumeKey={"ki:" + h.id} active={activeId === "ki:" + h.id} ch="music" title={h.title} sub={h.subtitle} toks={toks} onTap={() => openResult("ki:" + h.id, () => goStatic(h))} />
            ))}
            {activeFilter === "all" && counts.kirtans > PREVIEW && <MoreLink words={words} n={counts.kirtans} active={activeId === "more:kirtans"} onTap={() => setFilter("kirtans")} />}
          </Section>
        )}

        {show("centers") && (
          <Section title={words.groups.centers} count={counts.centers}>
            {centresUnified.slice(0, vis("centers")).map((h) => (
              <Row key={"ce" + h.id} resumeKey={"ce:" + h.id} active={activeId === "ce:" + h.id} ch="place" title={h.title} sub={h.sub} toks={toks} onTap={() => openResult("ce:" + h.id, () => goCenter(h))} />
            ))}
            {activeFilter === "all" && counts.centers > PREVIEW && <MoreLink words={words} n={counts.centers} active={activeId === "more:centers"} onTap={() => setFilter("centers")} />}
          </Section>
        )}

        {show("restaurants") && (
          <Section title={words.groups.restaurants} count={counts.restaurants}>
            {restaurantsHits.slice(0, vis("restaurants")).map((h) => (
              <Row key={"re" + h.id} resumeKey={"re:" + h.id} active={activeId === "re:" + h.id} ch="food" title={h.title} sub={h.sub} toks={toks} onTap={() => openResult("re:" + h.id, () => goNav(h.href))} />
            ))}
            {activeFilter === "all" && counts.restaurants > PREVIEW && <MoreLink words={words} n={counts.restaurants} active={activeId === "more:restaurants"} onTap={() => setFilter("restaurants")} />}
          </Section>
        )}

        {show("cities") && (
          <Section title={words.groups.cities} count={counts.cities}>
            {cityHits.slice(0, vis("cities")).map((h) => (
              <Row key={"ci" + h.id} resumeKey={"ci:" + h.id} active={activeId === "ci:" + h.id} ch="place" title={h.title} sub={h.subtitle} toks={toks} onTap={() => openResult("ci:" + h.id, () => goStatic(h))} />
            ))}
            {activeFilter === "all" && counts.cities > PREVIEW && <MoreLink words={words} n={counts.cities} active={activeId === "more:cities"} onTap={() => setFilter("cities")} />}
          </Section>
        )}

        {show("recipes") && (
          <Section title={words.groups.recipes} count={counts.recipes}>
            {recipeHits.slice(0, vis("recipes")).map((h) => (
              <Row key={"rc" + h.id} resumeKey={"rc:" + h.id} active={activeId === "rc:" + h.id} ch="food" title={h.title} iast={h.iast} sub={h.subtitle} toks={toks} onTap={() => openResult("rc:" + h.id, () => goStatic(h))} />
            ))}
            {activeFilter === "all" && counts.recipes > PREVIEW && <MoreLink words={words} n={counts.recipes} active={activeId === "more:recipes"} onTap={() => setFilter("recipes")} />}
          </Section>
        )}

        {show("tools") && (
          <Section title={words.groups.tools} count={counts.tools}>
            {toolHits.slice(0, vis("tools")).map((h) => (
              <Row key={"to" + h.id} resumeKey={"to:" + h.id} active={activeId === "to:" + h.id} ch="tool" title={h.title} sub={h.subtitle} toks={toks} onTap={() => openResult("to:" + h.id, () => goStatic(h))} />
            ))}
            {activeFilter === "all" && counts.tools > PREVIEW && <MoreLink words={words} n={counts.tools} active={activeId === "more:tools"} onTap={() => setFilter("tools")} />}
          </Section>
        )}

        {show("pages") && (
          <Section title={words.pagesSections} count={counts.pages}>
            {r.pages.slice(0, vis("pages")).map((p, i) => (
              <Row key={pageKeys[i]} resumeKey={pageKeys[i]} active={activeId === pageKeys[i]} ch="prayer" title={p.name || "—"} sub={p.snippet || p.subtitle} toks={toks} onTap={() => openResult(pageKeys[i], () => goNav(p.href))} />
            ))}
            {activeFilter === "all" && counts.pages > PREVIEW && <MoreLink words={words} n={counts.pages} active={activeId === "more:pages"} onTap={() => setFilter("pages")} />}
          </Section>
        )}

        </>}
        {searching && loading && total === 0 && (
          <p style={{ marginTop: 24, textAlign: "center", color: "var(--color-label-3)", fontFamily: "var(--font-text)", fontSize: "var(--text-subhead)" }}>{words.loading}</p>
        )}
      </div>
    </div>
  );
}

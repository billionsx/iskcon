/**
 * BooksHub — вкладка «Книги» как хаб библиотеки.
 *
 *  • Витрина: читаемые издания Шрилы Прабхупады крупными карточками (BookHeroCard).
 *  • Разбивка по линии парампары: Шрила Прабхупада · Ачарьи-вайшнавы · Гуру ИСККОН.
 *  • Живой поиск по названию / IAST / автору (клиентский, мгновенный).
 *  • Фильтр-сегмент по линии.
 *  • Связь «книга↔герой»: у каждой книги — переход к автору (страница героя реестра),
 *    у читаемых — открытие ридера. Раздел «Гуру ИСККОН» ведёт к полке преемников.
 *
 * Меню книги (PDF/QR/поделиться/поддержать/ошибка) живёт в App (там состояние PDF/QR/
 * отчёта) и приходит как onBookMenu(work, id). Визуальный язык — общий с приложением.
 */
import { tx, LOCALE, foreign } from "./i18n";
import { scriptureRefLine } from "./bookRef";
import { useEffect, useMemo, useState } from "react";
import type { CSSProperties, ReactNode } from "react";
import {
  BOOKS,
  LINEAGE_LABEL,
  LINEAGE_NOTE,
  AUDIO_WORKS,
  bookFullTitle,
  type CatalogBook,
  type Lineage,
} from "./books";
import { useCatalog } from "./bookCatalog";
import { BookHeroCard } from "./BookHeroCard";
import { searchBooks, highlight } from "./bookSearch";
import { recentReadings, pctOf, etaMinutesForBook, readingMinutesToday, readingGoalMin, setReadingGoalMin, readingStreakDays, READING_CHANGED_EVENT, type ReadingRec } from "./reading";
import { COVER_FALLBACK } from "./ui/CoverFallback";
import { FilterChips as NavFilterChips, type NavItem } from "./ui/nav4";
import { HubHeader, HubSearch, HubCount, HubEmpty, SECTION_GAP } from "./ui/HubHeader";
import { plural } from "./ui/primitives";   // ЗКН-Д002: одна функция, не копия

const GOLD = "var(--color-gold)";

/* подсветка совпадения в строке результата (как нативный поиск) */
function Hi({ text, q }: { text: string; q: string }) {
  if (!q || !text) return <>{text}</>;
  return (
    <>
      {highlight(text, q).map((s, i) =>
        s.hit
          ? <mark key={i} style={{ background: `color-mix(in srgb, ${GOLD} 32%, transparent)`, color: "inherit", borderRadius: 3, padding: "0 1px" }}>{s.text}</mark>
          : <span key={i}>{s.text}</span>,
      )}
    </>
  );
}

/* русское склонение счётного слова */

/* монохромный логотип через CSS-маску (цвет = currentColor родителя) */
function MaskMark({ src, size = 56, pos = "center", color = "currentColor" }: { src: string; size?: number; pos?: string; color?: string }) {
  return (
    <span aria-hidden style={{
      display: "block", width: size, height: size, backgroundColor: color,
      WebkitMaskImage: `url(${src})`, maskImage: `url(${src})`,
      WebkitMaskRepeat: "no-repeat", maskRepeat: "no-repeat",
      WebkitMaskSize: "contain", maskSize: "contain", WebkitMaskPosition: pos, maskPosition: pos,
    }} />
  );
}

/* золотая монограмма-инициал (как у героев) — для строк книг без обложки */
/** ЗКН-Д005: нет обложки → фирменная заглушка (логотип ИСККОН), а не буква. */
function BookMonogram({ size = 50 }: { ch?: string; size?: number }) {
  return (
    <img src={COVER_FALLBACK} alt="" loading="lazy"
      style={{ flexShrink: 0, width: size, height: size, borderRadius: 13, objectFit: "cover",
        border: `1.5px solid color-mix(in srgb, ${GOLD} 50%, transparent)`, background: "var(--color-bg-2)" }} />
  );
}

function Chevron({ muted = true }: { muted?: boolean }) {
  return (
    <svg width="17" height="17" viewBox="0 0 24 24" aria-hidden style={{ flexShrink: 0, color: muted ? "var(--color-label-3)" : "var(--color-label-2)" }}>
      <path d="M9 5l7 7-7 7" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/* сегмент-фильтр по линии */

/* строка книги: открыть книгу (оверлей) + отдельная кнопка автора (связь книга↔герой) */
function BookRow({ book, last, query = "", onOpenBook, onOpenAuthor }: {
  book: CatalogBook; last: boolean; query?: string;
  onOpenBook: (b: CatalogBook) => void;
  onOpenAuthor: (id: string) => void;
}) {
  const cover = BOOKS[book.id]?.covers[0];
  return (
    <li style={{ position: "relative", borderBottom: last ? "none" : "0.5px solid var(--color-hairline)" }}>
      <button type="button" aria-label={tx("Открыть: {0}", book.title)} onClick={() => onOpenBook(book)}
        style={{ position: "absolute", inset: 0, zIndex: 1, background: "none", border: "none", cursor: "pointer", WebkitTapHighlightColor: "transparent" }} />
      {/* Строка с книжной обложкой — 📐 5.39: шаг 106, обложка 52 держит ШИРИНУ,
          высота отпускается (у книг разные пропорции блока), зазор 12.5, поле 16.
          Прежде обложка кадрировалась в квадрат 50×50 — портретный блок обрезался. */}
      <div style={{ position: "relative", zIndex: 2, display: "flex", alignItems: "center", gap: "var(--media-gap)", minHeight: "var(--row-h-cover)", padding: "0 var(--inset-row)", pointerEvents: "none" }}>
        {cover
          ? <img src={cover} alt="" loading="lazy" style={{ width: "var(--cover-w)", aspectRatio: "1 / 1.41", borderRadius: "var(--radius-thumb)", objectFit: "cover", flexShrink: 0, border: "0.5px solid var(--color-hairline)" }} />
          : <BookMonogram />}
        <span style={{ minWidth: 0, flex: 1 }}>
          <span style={{ display: "block", fontFamily: "var(--font-text)", fontSize: "var(--text-subhead)", fontWeight: 600, lineHeight: 1.25, color: "var(--color-label)",
            whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}><Hi text={book.title} q={query} /></span>
          {book.iast && (
            <span style={{ display: "block", marginTop: 1, fontFamily: "var(--font-scripture)", fontStyle: "italic", fontSize: "var(--text-footnote)", color: "var(--color-label-3)",
              whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}><Hi text={book.iast} q={query} /></span>
          )}
          {book.authorId ? (
            <button type="button" onClick={() => onOpenAuthor(book.authorId!)} aria-label={tx("Автор: {0}", book.authorName)}
              style={{ pointerEvents: "auto", marginTop: 6, display: "inline-flex", alignItems: "center", gap: 4, maxWidth: "100%",
                padding: "3px 9px", borderRadius: 999, border: "0.5px solid var(--color-hairline)", background: "var(--color-fill-1)",
                fontFamily: "var(--font-text)", fontSize: "var(--text-caption)", fontWeight: 600, color: "var(--color-label-2)", cursor: "pointer", WebkitTapHighlightColor: "transparent" }}
              onPointerDown={(e) => (e.currentTarget.style.opacity = "0.6")}
              onPointerUp={(e) => (e.currentTarget.style.opacity = "1")}
              onPointerLeave={(e) => (e.currentTarget.style.opacity = "1")}>
              <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}><Hi text={book.authorName ?? ""} q={query} /></span>
              <span aria-hidden style={{ opacity: 0.7 }}>›</span>
            </button>
          ) : book.note ? (
            <span style={{ display: "block", marginTop: 3, fontFamily: "var(--font-text)", fontSize: "var(--text-footnote)", color: "var(--color-label-2)" }}>{book.note}</span>
          ) : null}
        </span>
        {!book.readable && (
          <span style={{ flexShrink: 0, fontSize: "var(--text-caption2)", fontWeight: 600, color: "var(--color-label-3)", border: "0.5px solid var(--color-hairline)", borderRadius: 999, padding: "2px 8px" }}>{tx("скоро")}</span>
        )}
        <Chevron muted={!book.readable} />
      </div>
    </li>
  );
}

function BookList({ books, query = "", onOpenBook, onOpenAuthor }: {
  books: CatalogBook[]; query?: string;
  onOpenBook: (b: CatalogBook) => void;
  onOpenAuthor: (id: string) => void;
}) {
  if (books.length === 0) return null;
  return (
    <ul style={{ margin: 0, padding: 0, listStyle: "none", borderRadius: 16, overflow: "hidden", background: "var(--color-bg-2)", border: "0.5px solid var(--color-hairline)" }}>
      {books.map((b, i) => <BookRow key={b.id} book={b} last={i === books.length - 1} query={query} onOpenBook={onOpenBook} onOpenAuthor={onOpenAuthor} />)}
    </ul>
  );
}

/* крупная карточка-раздел (стиль карточки Прабхупады из «Ачарья») */
function SectionCard({ title, subtitle, mark, accent, onClick }: { title: string; subtitle: string; mark: ReactNode; accent?: boolean; onClick: () => void }) {
  const ring = accent
    ? { border: `1.5px solid color-mix(in srgb, ${GOLD} 55%, transparent)`, background: `color-mix(in srgb, ${GOLD} 10%, transparent)` }
    : { border: "0.5px solid var(--color-hairline)", background: "var(--color-fill-1)" };
  return (
    <button type="button" onClick={onClick}
      style={{ display: "flex", alignItems: "center", gap: 14, width: "100%", padding: 15, borderRadius: 18,
        border: "0.5px solid var(--color-hairline)", background: "var(--color-bg-2)", cursor: "pointer", textAlign: "left", WebkitTapHighlightColor: "transparent" }}
      onPointerDown={(e) => (e.currentTarget.style.opacity = "0.7")}
      onPointerUp={(e) => (e.currentTarget.style.opacity = "1")}
      onPointerLeave={(e) => (e.currentTarget.style.opacity = "1")}>
      <span style={{ flexShrink: 0, width: 56, height: 56, borderRadius: "50%", display: "grid", placeItems: "center", color: "var(--color-label)", overflow: "hidden", ...ring }}>
        {mark}
      </span>
      <span style={{ minWidth: 0, flex: 1 }}>
        <span style={{ display: "block", fontFamily: "var(--font-display)", fontSize: "var(--text-title3)", fontWeight: 700, letterSpacing: "-0.3px", color: "var(--color-label)" }}>{title}</span>
        <span style={{ display: "block", marginTop: 3, fontFamily: "var(--font-text)", fontSize: "var(--text-footnote)", color: "var(--color-label-2)", lineHeight: 1.4 }}>{subtitle}</span>
      </span>
      <span style={{ flexShrink: 0, alignSelf: "flex-start", color: "var(--color-label-3)", fontSize: "var(--text-title2)", lineHeight: 1, marginTop: 2 }}>›</span>
    </button>
  );
}

function SectionHeader({ title, note }: { title: string; note: string }) {
  return (
    <div style={{ margin: "30px 0 12px" }}>
      <span aria-hidden style={{ display: "block", width: 28, height: 3, borderRadius: 999, background: GOLD, marginBottom: 11 }} />
      <h2 style={{ margin: 0, fontFamily: "var(--font-display)", fontSize: "var(--text-title2)", fontWeight: 800, letterSpacing: "-0.3px", color: "var(--color-label)" }}>{title}</h2>
      <p style={{ margin: "4px 0 0", fontFamily: "var(--font-text)", fontSize: "var(--text-footnote)", color: "var(--color-label-2)", lineHeight: 1.45 }}>{note}</p>
    </div>
  );
}

/* Полка «Продолжить чтение» — личная, офлайн, работает и для гостя. Тап ведёт в
 * точную точку, где читатель остановился (router App по сохранённому href). */
export function ContinueShelf({ items, onOpenPath }: { items: ReadingRec[]; onOpenPath: (p: string) => void }) {
  const fmtEta = (m: number) => {
    if (m <= 0) return tx("дочитано");
    if (m < 60) return tx("~{0} мин", Math.max(5, Math.round(m / 5) * 5));
    const h = m / 60;
    return h < 10 ? tx("~{0} ч", (Math.round(h * 2) / 2).toLocaleString(LOCALE)) : tx("~{0} ч", Math.round(h));
  };
  return (
    <section style={{ marginTop: SECTION_GAP }}>
      <div style={{ display: "flex", alignItems: "center", gap: 9, margin: "0 2px 11px" }}>
        <span aria-hidden style={{ width: 18, height: 3, borderRadius: 999, background: GOLD }} />
        <h2 style={{ margin: 0, fontFamily: "var(--font-display)", fontSize: "var(--text-subhead)", fontWeight: 700, letterSpacing: "-0.2px", color: "var(--color-label)" }}>{tx("Продолжить чтение")}</h2>
      </div>
      <ul style={{ margin: 0, padding: 0, listStyle: "none", borderRadius: 16, overflow: "hidden", background: "var(--color-bg-2)", border: "0.5px solid var(--color-hairline)" }}>
        {items.map((r, i) => {
          const b = BOOKS[r.work];
          const cover = b?.covers[0];
          const title = b ? bookFullTitle(b) : r.label;
          const pct = pctOf(r);
          const eta = etaMinutesForBook(r);
          return (
            <li key={r.work} style={{ position: "relative", borderBottom: i === items.length - 1 ? "none" : "0.5px solid var(--color-hairline)" }}>
              <button type="button" aria-label={tx("Продолжить: {0}", title)} onClick={() => onOpenPath(r.href)}
                style={{ display: "flex", alignItems: "center", gap: 12, width: "100%", padding: "11px 13px", background: "none", border: "none", cursor: "pointer", textAlign: "left", WebkitTapHighlightColor: "transparent" }}
                onPointerDown={(e) => (e.currentTarget.style.opacity = "0.6")}
                onPointerUp={(e) => (e.currentTarget.style.opacity = "1")}
                onPointerLeave={(e) => (e.currentTarget.style.opacity = "1")}>
                {cover
                  ? <img src={cover} alt="" loading="lazy" style={{ width: 50, height: 50, borderRadius: 11, objectFit: "cover", flexShrink: 0, border: "0.5px solid var(--color-hairline)" }} />
                  : <BookMonogram />}
                <span style={{ minWidth: 0, flex: 1 }}>
                  <span style={{ display: "block", fontFamily: "var(--font-text)", fontSize: "var(--text-subhead)", fontWeight: 600, lineHeight: 1.25, color: "var(--color-label)", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{title}</span>
                  <span style={{ display: "block", marginTop: 2, fontFamily: "var(--font-text)", fontSize: "var(--text-footnote)", color: "var(--color-label-2)", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{foreign(r.label) ? scriptureRefLine(r.kind === "verse" ? "verse" : "chapter", r.work, r.href) ?? "" : r.label}</span>
                  {pct != null && (
                    <span style={{ display: "flex", alignItems: "center", gap: 8, marginTop: 7 }}>
                      <span aria-hidden style={{ flex: 1, height: 4, borderRadius: 999, background: "var(--color-fill-1)", overflow: "hidden" }}>
                        <span style={{ display: "block", height: "100%", width: `${pct}%`, background: GOLD, borderRadius: 999 }} />
                      </span>
                      <span style={{ flexShrink: 0, fontFamily: "var(--font-text)", fontSize: 11.5, fontWeight: 600, color: "var(--color-label-3)", fontVariantNumeric: "tabular-nums" }}>{pct}%{eta != null ? ` · ${fmtEta(eta)}` : ""}</span>
                    </span>
                  )}
                </span>
                <Chevron />
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

/* Дневная цель чтения (минуты) + серия дней — как Reading Goals в Apple Books.
 * Минуты копятся автоматически из ридера (активное время), офлайн и для гостя. */
export function ReadingGoalCard() {
  const [min, setMin] = useState(() => readingMinutesToday());
  const [goal, setGoal] = useState(() => readingGoalMin());
  const [streak, setStreak] = useState(() => readingStreakDays());
  useEffect(() => {
    const refresh = () => { setMin(readingMinutesToday()); setGoal(readingGoalMin()); setStreak(readingStreakDays()); };
    const onVis = () => { if (document.visibilityState === "visible") refresh(); };
    window.addEventListener(READING_CHANGED_EVENT, refresh);
    window.addEventListener("focus", refresh);
    document.addEventListener("visibilitychange", onVis);
    return () => {
      window.removeEventListener(READING_CHANGED_EVENT, refresh);
      window.removeEventListener("focus", refresh);
      document.removeEventListener("visibilitychange", onVis);
    };
  }, []);
  const pct = Math.min(1, min / Math.max(1, goal));
  const done = min >= goal;
  const adjust = (d: number) => { const g = Math.min(120, Math.max(5, goal + d)); setReadingGoalMin(g); setGoal(g); setStreak(readingStreakDays(g)); };
  const stepBtn: CSSProperties = { width: 34, height: 28, borderRadius: 9, border: "none", background: "var(--color-fill-1)", color: "var(--color-label-2)", fontFamily: "var(--font-text)", fontSize: "var(--text-footnote)", fontWeight: 700, cursor: "pointer", WebkitTapHighlightColor: "transparent" };
  return (
    <section style={{ marginTop: SECTION_GAP }}>
      <div style={{ display: "flex", alignItems: "center", gap: 9, margin: "0 2px 11px" }}>
        <span aria-hidden style={{ width: 18, height: 3, borderRadius: 999, background: GOLD }} />
        <h2 style={{ margin: 0, fontFamily: "var(--font-display)", fontSize: "var(--text-subhead)", fontWeight: 700, letterSpacing: "-0.2px", color: "var(--color-label)" }}>{tx("Чтение сегодня")}</h2>
        {streak >= 1 && (
          <span style={{ marginLeft: "auto", display: "inline-flex", alignItems: "center", gap: 5, fontFamily: "var(--font-text)", fontSize: "var(--text-caption)", fontWeight: 600, color: "var(--color-label-2)" }}>
            <span aria-hidden style={{ width: 6, height: 6, borderRadius: "50%", background: GOLD }} />
            {tx("серия ")}{streak} {plural(streak, "день", "дня", "дней")}
          </span>
        )}
      </div>
      <div style={{ borderRadius: 16, background: "var(--color-bg-2)", border: "0.5px solid var(--color-hairline)", padding: "14px 15px" }}>
        <div style={{ display: "flex", alignItems: "baseline", gap: 8 }}>
          <span style={{ fontFamily: "var(--font-display)", fontSize: "var(--text-title1)", fontWeight: 800, letterSpacing: "-0.03em", lineHeight: 1, color: "var(--color-label)", fontVariantNumeric: "tabular-nums" }}>{min}</span>
          <span style={{ fontFamily: "var(--font-text)", fontSize: "var(--text-footnote)", color: done ? GOLD : "var(--color-label-2)" }}>{done ? tx("норма {0} мин выполнена", goal) : tx("из {0} мин", goal)}</span>
        </div>
        <div aria-hidden style={{ marginTop: 9, height: 6, borderRadius: 999, background: "var(--color-fill-1)", overflow: "hidden" }}>
          <span style={{ display: "block", height: "100%", width: `${Math.round(pct * 100)}%`, background: GOLD, borderRadius: 999, transition: "width .3s var(--ease-ios)" }} />
        </div>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginTop: 11 }}>
          <span style={{ fontFamily: "var(--font-text)", fontSize: "var(--text-footnote)", color: "var(--color-label-3)" }}>{tx("Дневная цель")}</span>
          <span style={{ display: "flex", alignItems: "center", gap: 9 }}>
            <button type="button" aria-label={tx("Уменьшить цель на 5 минут")} onClick={() => adjust(-5)} disabled={goal <= 5} style={{ ...stepBtn, opacity: goal <= 5 ? 0.5 : 1 }}>−5</button>
            <span style={{ minWidth: 52, textAlign: "center", fontFamily: "var(--font-text)", fontSize: "var(--text-footnote)", fontWeight: 700, color: "var(--color-label)", fontVariantNumeric: "tabular-nums" }}>{goal}{tx(" мин")}</span>
            <button type="button" aria-label={tx("Увеличить цель на 5 минут")} onClick={() => adjust(5)} disabled={goal >= 120} style={{ ...stepBtn, opacity: goal >= 120 ? 0.5 : 1 }}>+5</button>
          </span>
        </div>
      </div>
    </section>
  );
}

export default function BooksHub({ onOpenBook, onBookMenu, onOpenEntity, onOpenCollection, onOpenPath, flash }: {
  onOpenBook: (work: string) => void;
  onBookMenu: (work: string, id: string) => void;
  onOpenEntity: (id: string, type: string | null) => void;
  onOpenCollection: (key: string) => void;
  onOpenPath: (path: string) => void;
  flash: (m: string) => void;
}) {
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState<"all" | Lineage>("all");
  const [soonOpen, setSoonOpen] = useState(false);

  const LIBRARY = useCatalog();   // источник истины — D1 (book_catalog); фолбэк — бандл
  const byLineage = (l: Lineage) => LIBRARY.filter((b) => b.lineage === l);

  const LINEAGE_NAV: NavItem[] = [
    { id: "all", label: tx("Все"), count: LIBRARY.length },
    { id: "prabhupada", label: tx("Шрила Прабхупада"), count: LIBRARY.filter((b) => b.lineage === "prabhupada").length },
    { id: "acharya", label: tx("Ачарьи"), count: LIBRARY.filter((b) => b.lineage === "acharya").length },
    /* ⚠️ ЗКН-Р011 — ЗДЕСЬ ЖИЛ НОЛЬ.
     * Фильтр искал `lineage === "iskcon"`, а в базе значение — **"guru-iskcon"**.
     * Счётчик показывал 0, хотя книги есть («Уроки любви» Бхакти Вигьяны Госвами
     * Махараджа и др.). Значение в коде и значение в базе РАЗОШЛИСЬ, и никто
     * этого не заметил: ноль выглядит как «книг нет», а не как «фильтр сломан». */
    { id: "guru-iskcon", label: tx("Гуру ИСККОН"), count: LIBRARY.filter((b) => b.lineage === "guru-iskcon").length },
  ];
  // «Есть контент» = доступен текст (есть в BOOKS и не noText) ИЛИ аудио (AUDIO_WORKS).
  const hasContent = (id: string) => !!AUDIO_WORKS[id] || (!!BOOKS[id] && !BOOKS[id].noText);

  const trimmed = q.trim();
  const searching = trimmed.length >= 2;
  // ранжированный фаззи-поиск + скоуп активного фильтра
  const results = useMemo(() => {
    if (!searching) return [] as CatalogBook[];
    const hits = searchBooks(trimmed, LIBRARY);
    const scoped = filter === "all" ? hits : hits.filter((h) => h.book.lineage === filter);
    return scoped.map((h) => h.book).filter((b) => hasContent(b.id));
  }, [trimmed, searching, filter, LIBRARY]);

  // книга-строка → читаемые в ридер, остальные — на страницу сущности книги
  const openBook = (b: CatalogBook) => onOpenEntity(b.id, "scripture");
  const openAuthor = (id: string) => onOpenEntity(id, "personality");

  // Витрина ВКП (как у Прабхупады): крупные карточки только для книг с контентом.
  const heroStack = (books: CatalogBook[]) => (
    <div style={{ display: "flex", flexDirection: "column", gap: 14, }}>
      {books.filter((b) => hasContent(b.id) && BOOKS[b.id]).map((b) => {
        const work = b.id;
        const bk = BOOKS[work];
        return (
          <BookHeroCard
            key={work}
            book={bk}
            topLeft={bk.publisher === "bbt" ? <MaskMark src="/bbt.svg" size={26} /> : undefined}
            onOpen={() => onOpenBook(work)}
            flash={flash}
            onListen={AUDIO_WORKS[work] ? undefined : () => flash(tx("Аудиокнига — скоро"))}
            onMenuSelect={(id) => onBookMenu(work, id)}
          />
        );
      })}
    </div>
  );
  // «Скоро появятся» — нет ни текста, ни аудио; учитывает активный фильтр.
  const soonBooks = LIBRARY.filter((b) => !hasContent(b.id) && (filter === "all" || b.lineage === filter));

  return (
    <div>
      <HubHeader
        eyebrow={tx("Библиотека")}
        title={tx("Книги")}
        subtitle={tx("Священные тексты — от первоисточников парампары до изданий Шрилы Прабхупады")}
      />

      {/* ЗКН-Н044: поиск витрины — общий HubSearch, а не своя копия */}
      <HubSearch value={q} onChange={setQ}
        placeholder={tx("Поиск книги, автора или санскрита")} ariaLabel={tx("Поиск по библиотеке")}
        onSubmit={() => { if (results.length > 0) openBook(results[0]); }} />

      {/* ЗКН-Н006: Tier-3 — общий FilterChips (контур), а не своя копия */}
      <NavFilterChips items={LINEAGE_NAV} active={filter} onChange={(v) => setFilter(v as "all" | Lineage)} ariaLabel={tx("Линия")} />

      {searching ? (
        <div style={{ marginTop: 16 }} aria-live="polite">
          {results.length === 0 ? (
            <HubEmpty query={trimmed} hint={tx("Попробуйте название, автора или санскрит (IAST).")} />
          ) : (
            <>
              <HubCount>{results.length} {plural(results.length, "книга", "книги", "книг")}</HubCount>
              {heroStack(results)}
            </>
          )}
        </div>
      ) : (
        <>
          {/* ЗКН-Н036 — ЗАГОЛОВКИ ЛИНИЙ УБРАНЫ.
              Были: «Шрила Прабхупада · Ачарья-основатель ИСККОН — канон…»,
              «Ачарьи-вайшнавы», «Гуру ИСККОН» — они дублировали ФИЛЬТР сверху.
              Человек уже выбрал линию чипом; повторять её заголовком — шум. */}
          {(filter === "all" || filter === "prabhupada") && (
            <section>
              {/* ЗКН-Н036: карточка «Шрила Прабхупада» убрана — она вела на личность,
                  а раздел Книг про КНИГИ. Личность живёт в Личностях. */}
              {heroStack(byLineage("prabhupada"))}
            </section>
          )}

          {/* ── Ачарьи-вайшнавы ── */}
          {(filter === "all" || filter === "acharya") && (
            <section>
              {heroStack(byLineage("acharya"))}
            </section>
          )}

          {/* ── Гуру ИСККОН ── */}
          {(filter === "all" || filter === "guru-iskcon") && (
            <section>
              {heroStack(byLineage("guru-iskcon"))}
              {/* ЗКН-Н036: карточка «Преемники Прабхупады» убрана — вела на список
                  ЛИЧНОСТЕЙ, а раздел «Книги» про КНИГИ. Гуру живут в Личностях. */}
            </section>
          )}

          {/* ЗКН-Н007: прасад — витрина «Рецепты» Богатств, не книга. Убрано из «Книг». */}

          {/* ── Скоро появятся (нет ни текста, ни аудио) — сворачиваемый ── */}
          {soonBooks.length > 0 && (
            <section style={{ marginTop: SECTION_GAP }}>
              <button
                type="button"
                onClick={() => setSoonOpen((v) => !v)}
                aria-expanded={soonOpen}
                style={{ display: "flex", alignItems: "center", justifyContent: "space-between", width: "100%", padding: "14px 4px", border: "none", borderTop: "0.5px solid var(--color-hairline, rgba(0,0,0,.1))", background: "none", cursor: "pointer", WebkitTapHighlightColor: "transparent" }}
              >
                <span style={{ display: "flex", alignItems: "baseline", gap: 8 }}>
                  <span style={{ fontFamily: "var(--font-display)", fontSize: "var(--text-title3)", fontWeight: 700, color: "var(--color-label)" }}>{tx("Скоро появятся")}</span>
                  <span style={{ fontFamily: "var(--font-text)", fontSize: "var(--text-footnote)", color: "var(--color-label-3)" }}>{soonBooks.length}</span>
                </span>
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="var(--color-label-3)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden style={{ transform: soonOpen ? "rotate(180deg)" : "none", transition: "transform .2s" }}><path d="M6 9l6 6 6-6" /></svg>
              </button>
              {soonOpen && (
                <div style={{ marginTop: 4 }}>
                  <p style={{ margin: "0 4px 8px", fontFamily: "var(--font-text)", fontSize: "var(--text-footnote)", color: "var(--color-label-3)", lineHeight: 1.45 }}>
                    {tx("Эти книги ещё готовятся — текст или аудио появятся позже.")}
                  </p>
                  <BookList books={soonBooks} onOpenBook={openBook} onOpenAuthor={openAuthor} />
                </div>
              )}
            </section>
          )}
        </>
      )}
    </div>
  );
}

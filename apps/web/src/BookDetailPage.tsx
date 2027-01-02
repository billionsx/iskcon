/**
 * BookDetailPage (ПКП) — единая дизайн-система книги.
 * Язык: один белый холст (без grouped-карточек и серого фона), графитовый
 * текст, структура держится на хейрлайнах и воздухе; золото #D2AA1B —
 * только тонкие вставки (подчёркивание активной вкладки, орнамент, метки
 * «Текст N»/«Глава N», 2px-линейка у перевода и цитаты, таймлайн автора).
 * Палитра фиксированная (white/graphite/gold), не зависит от темы ОС.
 * Данные книги — books.ts; стихи — API (/chapters/:n/read, /verses/:ref).
 */
import { Blocks, Rich, type Block } from "./ui/Blocks";
import { tx, LIB, LANG, BRAND } from "./i18n";
import { createPortal, flushSync } from "react-dom";
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type MutableRefObject } from "react";
import { SCRIPTURE_VOICE } from "./ui/voice";
import { plural } from "./ui/primitives";
import { validLibraryToc, publishLibraryToc } from "./library/tocState";
import { loadProseEntry, restoreProseEntry, useProseEntryPosition, loadVerseChapterEntry, restoreVerseChapterEntry, useVerseChapterEntryPosition, loadVerseEntry, restoreVerseEntry, useVerseEntryPosition, discardNativeVerseForNoteReturn, nativeVerseToWarm } from "./library/proseEntry";
import { goBookSource, useBookSourceFocus, restoreBookSourceFocus, discardBookSourceFocus } from "./library/sourceLinkReturn";
import { journalCollection } from "./library/journal-links";
import { loadChapterAnchor, restoreChapterAnchor, useChapterReadingAnchor, chapterLayoutReady, chapterProgressAllowed, type ChapterAnchor, type ChapterLayout } from "./library/chapterAnchor";
import { libraryReadingNamespace, readingEdition } from "./library/readingScope";
import { takeChapterLanguage } from "./library/chapterLanguage";
import { splitInsets } from "./ui/verseInset";

/** Комментарий: проза абзацами, санскритский стих-вставка — отдельным блоком, строка под строкой (27.12.2026:
 *  раньше стих слипался с прозой — «…сказано:нӯнам̇ праматтах̣ куруте…асанн апи клеш́ада а̄са дехах̣«Человек…»). */
function PurportBody({ text }: { text: string }) {
  const pieces = text.split(/\n\n+/).flatMap((para) => splitInsets(para));
  return (
    <>
      {pieces.map((p, i) => p.kind === "verse" ? (
        <p key={i} style={{ ...SCRIPTURE_VOICE, margin: i === 0 ? 0 : "14px 0 0", whiteSpace: "pre-line", textAlign: "center", lineHeight: 1.55, color: "var(--color-label-2)" }}>{p.text}</p>
      ) : (
        <p key={i} style={{ margin: i === 0 ? 0 : "14px 0 0" }}>{renderTerms(p.text)}</p>
      ))}
    </>
  );
}
import type { SVGProps, ReactNode, CSSProperties } from "react";
import type { BookData } from "./books";
import { inlineBookReadHref } from "./library/inlineBookRead";
import { resolveVerseRef } from "./bookVerseRef";
import { readingFetch } from "./library/readerCache";
import { resolveVerseNavigation } from "./library/verseNavigation";
// ЗКН-Н092: адрес книги/главы/стиха строит ОДИН модуль (см. bookPath.ts).
// Ручная сборка пути здесь запрещена гейтом — она и была корнем «стих открывает книгу».
import { bookPath, chapterPath, versePath, verseSeg as verseSegOf, isHierBook, pathReachesVerse, parseBookPath } from "./bookPath";
import { BOOK_MENU_ITEMS, BOOK_ABOUT, bookShareTitle, bookFullTitle, AUDIO_WORKS, BOOKS } from "./books";
import { PDF_CACHE_REV } from "./pdfRev";
import { api, apiFull } from "./api";
import { sbChapterHasAudio } from "./sbAudio";
import { DEMO_VERSES, DEMO_REFS } from "./demo";
import { BackIcon, HeartIcon, MoreIcon, ShareIcon, HeadphonesIcon } from "./ui/icons";
import { BookHeroCard } from "./BookHeroCard";
import { useFavorite } from "./cardActions";
import { scriptureRef } from "./bookRef";
import { recordRead } from "./account/track";
import { getReading, getReadingPosition, noteOpen, noteProgress, notePosition, noteReadingTime, addReadingMs } from "./reading";
import { pushUrl, replaceUrl, canGoBack, rememberNavState } from "./nav";
import { usePlayer } from "./player/store";
import { BookMenuSheet } from "./BookMenuSheet";
import { LibraryPdfProgress } from "./library/LibraryPdfProgress";
import { NotesAtSource } from "./NotesAtSource";
import { requestNote } from "./notes";
import { addToCart } from "./shop/cart";
import { bookProduct } from "./shop/catalog";
import { exportToPdf, downloadServerPdf } from "./pdf";
import { Skt, renderTerms, renderTitle } from "./ui/Skt";
import { downloadCcBookPdf, downloadBookPdf } from "./bookPdf";
import { LibraryQr } from "./library/LibraryQr";
import { QrSheet, type QrData } from "./QrSheet";
import { ReportSheet } from "./ReportSheet";
import { SectionSubTabs } from "./SectionSubTabs";
import { url } from "./routes";
import { subscribeNav } from "./nav";
import { shareLibraryLink } from "./library/shareLink";

/* ───────── palette (fixed: white · graphite · gold) ───────── */
const PAPER = "var(--rd-paper, #ffffff)";
const INK = "var(--rd-ink, #1f2024)";   // графит — заголовки / основной текст
const INK2 = "var(--rd-ink2, #70727b)";  // вторичный
const INK3 = "var(--rd-ink3, #a7a8b0)";  // метаданные / шевроны
const LINE = "var(--rd-line, rgba(0,0,0,0.08))";       // хейрлайн
const FILL = "var(--rd-fill, rgba(0,0,0,0.045))";      // лёгкая заливка (нажатие/чипы)
const GOLD = "var(--color-gold)";  // тонкие линии / заливки / точки
const GOLDT = "var(--rd-gold, #9c7c15)"; // золото для мелкого текста (контраст на белом)
const GOLD_SOFT = "rgba(210,170,27,0.10)";

/* ───────── icons ───────── */
interface IconProps extends Omit<SVGProps<SVGSVGElement>, "width" | "height"> { size?: number; filled?: boolean; }
const sp = ({ size = 24 }: IconProps) => ({ width: size, height: size, viewBox: "0 0 24 24", "aria-hidden": true as const });
const STROKE = { fill: "none", stroke: "currentColor", strokeWidth: 1.7, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };

function BagIcon(p: IconProps & { cornerGlyph?: "plus" | "minus" | null }) {
  const { cornerGlyph, ...rest } = p;
  const corner = cornerGlyph === "plus"
    ? <g><line x1="20" y1="3.25" x2="23.5" y2="3.25" {...STROKE} /><line x1="21.75" y1="1.5" x2="21.75" y2="5" {...STROKE} /></g>
    : cornerGlyph === "minus" ? <line x1="20" y1="3.25" x2="23.5" y2="3.25" {...STROKE} /> : null;
  return <svg {...sp(rest)} overflow="visible"><path {...STROKE} d="M5.4 7.5h13.2a1 1 0 0 1 1 1.1l-1.2 11.4a1.5 1.5 0 0 1-1.5 1.4H7.1a1.5 1.5 0 0 1-1.5-1.4L4.4 8.6a1 1 0 0 1 1-1.1Z" /><path {...STROKE} d="M8 9V6.5a4 4 0 0 1 8 0V9" />{corner}</svg>;
}
function ChevronIcon({ size = 18 }: { size?: number }) {
  return <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden style={{ flexShrink: 0 }}><path d="M9 5l7 7-7 7" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" /></svg>;
}
function SlidersIcon(p: IconProps) {
  return <svg {...sp(p)}><path {...STROKE} d="M4 6h10M18 6h2M4 12h2M10 12h10M4 18h12M20 18h0" /><circle cx="16" cy="6" r="2" {...STROKE} /><circle cx="8" cy="12" r="2" {...STROKE} /><circle cx="18" cy="18" r="2" {...STROKE} /></svg>;
}

function LogoMark({ src, label, height, color }: { src: string; label: string; height: number; color: string }) {
  return <span role="img" aria-label={label} style={{ display: "block", height, width: height, backgroundColor: color, WebkitMaskImage: `url(${src})`, maskImage: `url(${src})`, WebkitMaskRepeat: "no-repeat", maskRepeat: "no-repeat", WebkitMaskSize: "contain", maskSize: "contain", WebkitMaskPosition: "center", maskPosition: "center" }} />;
}

/* Тонкий золотой разделитель блока стиха. */
function Ornament() {
  return (
    <div aria-hidden style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 12, margin: "10px 0 30px" }}>
      <span style={{ width: 40, height: 1, background: `linear-gradient(to right, transparent, ${GOLD})`, opacity: .5 }} />
      <span style={{ color: GOLD, fontSize: 8 }}>◆</span>
      <span style={{ width: 40, height: 1, background: `linear-gradient(to left, transparent, ${GOLD})`, opacity: .5 }} />
    </div>
  );
}

/* ───────── pressable row ───────── */
function Pressable({ onClick, children, style, ariaLabel }: { onClick?: () => void; children: ReactNode; style?: CSSProperties; ariaLabel?: string }) {
  const [pressed, setPressed] = useState(false);
  const off = () => setPressed(false);
  return (
    <button type="button" aria-label={ariaLabel} onClick={onClick}
      onPointerDown={() => setPressed(true)} onPointerUp={off} onPointerLeave={off} onPointerCancel={off}
      style={{ display: "block", width: "100%", textAlign: "left", appearance: "none", WebkitTapHighlightColor: "transparent", border: "none", cursor: "pointer", color: INK, fontFamily: "var(--font-text)", transition: "background .12s ease", background: pressed ? FILL : "transparent", ...style }}>
      {children}
    </button>
  );
}

/* ───────── nav circular control (graphite on white) ───────── */
function NavBtn({ ariaLabel, onClick, active, togglePressed, children, size = 40 }: { ariaLabel: string; onClick: () => void; active?: boolean; togglePressed?: boolean; children: ReactNode; size?: number }) {
  const [pressed, setPressed] = useState(false);
  const off = () => setPressed(false);
  return (
    <button type="button" aria-label={ariaLabel} aria-pressed={togglePressed} onClick={onClick}
      onPointerDown={() => setPressed(true)} onPointerUp={off} onPointerLeave={off} onPointerCancel={off}
      style={{ display: "grid", height: size, width: size, placeItems: "center", borderRadius: "50%", border: "none", cursor: "pointer", color: INK, background: pressed || active ? FILL : "transparent", transition: "background .12s ease", WebkitTapHighlightColor: "transparent" }}>
      {children}
    </button>
  );
}

/* ───────── section header (muted caps) ───────── */
function SectionTitle({ children }: { children: ReactNode }) {
  return <div className="t-kicker" style={{ color: INK2, margin: "0 0 14px" }}>{children}</div>;
}

/* ───────── key/value row (hairline, no box) ───────── */
function KeyVal({ k, v, last }: { k: string; v: string; last?: boolean }) {
  return (
    <div style={{ display: "flex", alignItems: "baseline", justifyContent: "space-between", gap: 14, padding: "12px 0", borderBottom: last ? "none" : `0.5px solid ${LINE}` }}>
      {k && <span style={{ fontSize: "var(--text-subhead)", color: INK2, flexShrink: 0 }}>{k}</span>}
      <span style={{ fontSize: "var(--text-subhead)", fontWeight: 600, color: INK, textAlign: k ? "right" : "left" }}>{v}</span>
    </div>
  );
}

/* ───────── tabs (white, gold underline) ───────── */
type BookTabId = "contents" | "overview" | "author" | "reviews";
/** Книги с собственными курируемыми рецензиями. У прочих вкладка «Рецензии» скрыта
 * (не показываем чужие отзывы; добавится, когда появятся свои). */
const REVIEWED_WORKS = new Set(["bg", "cc", "sb", "brs", "seventh-goswami"]);
const BOOK_TABS: { id: BookTabId; label: string }[] = [
  { id: "contents", label: tx("Содержание") },
  { id: "overview", label: tx("О книге") },
  { id: "author", label: tx("Автор") },
  { id: "reviews", label: tx("Рецензии") },
];
function BookTabs({ active, onChange, tabs }: { active: BookTabId; onChange: (id: BookTabId) => void; tabs: { id: BookTabId; label: string }[] }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const tabRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  useEffect(() => {
    const el = tabRefs.current[active]; const c = containerRef.current;
    if (!el || !c) return;
    const target = el.offsetLeft - (c.clientWidth - el.clientWidth) / 2;
    c.scrollTo({ left: Math.max(0, target), behavior: "smooth" });
  }, [active]);
  return (
    <nav data-pdf-no-print data-book-tabs aria-label={tx("Разделы книги")} style={{ position: "sticky", top: 52, zIndex: 20, background: "var(--rd-bar, rgba(255,255,255,0.82))", backdropFilter: "blur(40px) saturate(180%)", WebkitBackdropFilter: "blur(40px) saturate(180%)", borderBottom: `0.5px solid ${LINE}` }}>
      <div ref={containerRef} style={{ display: "flex", alignItems: "center", overflowX: "auto", scrollbarWidth: "none", WebkitOverflowScrolling: "touch" }}>
        {tabs.map((t) => {
          const on = t.id === active;
          return (
            <button key={t.id} ref={(el) => { tabRefs.current[t.id] = el; }} type="button" onClick={() => onChange(t.id)}
              style={{ position: "relative", flexShrink: 0, padding: "13px 18px", fontSize: "var(--text-subhead)", background: "none", border: "none", cursor: "pointer", color: on ? INK : INK2, fontWeight: on ? 700 : 500, letterSpacing: on ? "-0.01em" : 0, transition: "color .15s", WebkitTapHighlightColor: "transparent" }}>
              {t.label}
              {on && <span aria-hidden style={{ position: "absolute", insetInline: 14, bottom: 0, height: 2, borderRadius: 999, background: GOLD }} />}
            </button>
          );
        })}
      </div>
    </nav>
  );
}

/* ───────── actions sheet (⋯) ───────── */
function ActionsSheet({ open, onClose, onSelect }: { open: boolean; onClose: () => void; onSelect: (label: string) => void }) {
  if (!open) return null;
  return (
    <div onClick={onClose} style={{ position: "fixed", inset: 0, zIndex: 60, display: "flex", alignItems: "flex-end", justifyContent: "center", background: "rgba(0,0,0,.32)", backdropFilter: "blur(2px)", WebkitBackdropFilter: "blur(2px)" }}>
      <div onClick={(e) => e.stopPropagation()} style={{ width: "100%", maxWidth: 480, background: PAPER, borderTopLeftRadius: 22, borderTopRightRadius: 22, padding: "8px 0 max(8px, env(safe-area-inset-bottom))", boxShadow: "0 -1px 0 rgba(0,0,0,.04), 0 -20px 50px rgba(0,0,0,.14)" }}>
        <div style={{ height: 5, width: 36, borderRadius: 999, background: LINE, margin: "8px auto 12px" }} />
        {BOOK_MENU_ITEMS.map((label, i) => (
          <div key={label} style={{ position: "relative" }}>
            <Pressable onClick={() => onSelect(label)} style={{ padding: "15px 22px", fontSize: "var(--text-body)", color: INK }}>{label}</Pressable>
            {i < BOOK_MENU_ITEMS.length - 1 && <span aria-hidden style={{ position: "absolute", left: 22, right: 0, bottom: 0, height: 0.5, background: LINE }} />}
          </div>
        ))}
      </div>
    </div>
  );
}

/* ───────── transient toast ───────── */
function Toast({ msg }: { msg: string | null }) {
  if (!msg) return null;
  return (
    <div role={LIB ? "status" : undefined} style={{ position: "fixed", left: "50%", bottom: "calc(40px + env(safe-area-inset-bottom,0px))", transform: "translateX(-50%)", zIndex: 90, maxWidth: 360, padding: "11px 18px", borderRadius: 999, background: LIB ? "var(--color-bg-2)" : INK, color: LIB ? "var(--color-label)" : PAPER, fontFamily: "var(--font-text)", fontSize: "var(--text-subhead)", fontWeight: 500, boxShadow: "0 8px 24px rgba(0,0,0,.22)", textAlign: "center" }}>{msg}</div>
  );
}

/* ───────── О книге (overview + источник + издание) ───────── */
/* строка-определение: золотая метка + описание (структура, анатомия стиха) */
function DefRow({ term, desc, last }: { term: string; desc: string; last?: boolean }) {
  return (
    <div style={{ padding: "13px 0", borderBottom: last ? "none" : `0.5px solid ${LINE}` }}>
      <div style={{ fontSize: "var(--text-footnote)", fontWeight: 700, letterSpacing: "0.2px", color: GOLDT, marginBottom: 4 }}>{term}</div>
      <div style={{ fontSize: "var(--text-subhead)", lineHeight: 1.5, color: INK }}>{desc}</div>
    </div>
  );
}

/* ───────── О книге · универсальная (data-driven из BOOK_ABOUT) ───────── */
function AudiobookOverview({ book }: { book: BookData }) {
  const paras = BOOK_ABOUT[book.work] ?? [book.description];
  const readHref = inlineBookReadHref(book.work, LANG);
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 36, padding: "26px 20px 12px" }}>
      <section>
        <div className="t-kicker" style={{ color: GOLDT, marginBottom: 12 }}>{tx("Аудиокнига")}</div>
        {paras.map((t, i) => (
          <p key={i} style={{ margin: i === 0 ? 0 : "14px 0 0", fontSize: i === 0 ? 17.5 : 16, lineHeight: 1.58, color: i === 0 ? INK : INK2 }}>{renderTerms(t)}</p>
        ))}
        {readHref && <a href={readHref} style={{ display: "inline-flex", alignItems: "center", justifyContent: "center", minHeight: 44, minWidth: 44, padding: "0 22px", borderRadius: 22, background: INK, color: PAPER, fontSize: "var(--text-body)", fontWeight: 400, textDecoration: "none", marginTop: "var(--sp-4, 16px)" }}>{tx("Читать")}</a>}
      </section>
      <section>
        <SectionTitle>{tx("Кратко")}</SectionTitle>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
          {book.chips.map((c, i) => (
            <span key={i} style={{ fontSize: "var(--text-footnote)", lineHeight: 1.3, color: INK2, border: `0.5px solid ${LINE}`, borderRadius: 999, padding: "5px 11px" }}>{c}</span>
          ))}
        </div>
      </section>
      <section>
        <SectionTitle>{tx("Автор")}</SectionTitle>
        <p style={{ margin: 0, fontSize: "var(--text-callout)", lineHeight: 1.6, color: INK2 }}>{book.author}</p>
      </section>
    </div>
  );
}

function GenericOverview({ book }: { book: BookData }) {
  const paras = BOOK_ABOUT[book.work] ?? [book.description];
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 36, padding: "26px 20px 12px" }}>
      <section>
        <div className="t-kicker" style={{ color: GOLDT, marginBottom: 12 }}>{book.prose ? tx("Книга Шрилы Прабхупады") : tx("Ведическое писание")}</div>
        {paras.map((t, i) => (
          <p key={i} style={{ margin: i === 0 ? 0 : "14px 0 0", fontSize: i === 0 ? 17.5 : 16, lineHeight: 1.58, color: i === 0 ? INK : INK2 }}>{renderTerms(t)}</p>
        ))}
      </section>
      <section>
        <SectionTitle>{tx("Кратко")}</SectionTitle>
        <div>
          {book.chips.map((c, i) => (
            <KeyVal key={i} k={[tx("Объём"), LANG === "ru" ? "" : tx("Источник"), tx("Эпоха")][i] ?? "—"} v={c} last={i === book.chips.length - 1 && false} />
          ))}
          <KeyVal k={tx("Издатель")} v="Bhaktivedanta Book Trust" last />
        </div>
      </section>
      <section>
        <SectionTitle>{tx("Автор")}</SectionTitle>
        <p style={{ margin: 0, fontSize: "var(--text-callout)", lineHeight: 1.6, color: INK2 }}>{book.author}</p>
      </section>
    </div>
  );
}

function Overview({ book }: { book: BookData }) {
  void book;
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 36, padding: "26px 20px 12px" }}>
      <section>
        <div className="t-kicker" style={{ color: GOLDT, marginBottom: 12 }}>Ведическое писание</div>
        <p style={{ margin: 0, fontSize: "var(--text-body)", lineHeight: 1.55, color: INK }}>
          «Бхагавад-гита» («Песнь Бога») — вершина ведической мысли и одно из самых читаемых священных писаний мира. Это беседа Верховной Личности Бога, Шри Кришны, и воина Арджуны на поле Курукшетра, перед началом великой битвы.
        </p>
        <p style={{ margin: "14px 0 0", fontSize: "var(--text-callout)", lineHeight: 1.58, color: INK2 }}>
          В 700 стихах «Гита» излагает науку о вечной душе (атме), Сверхдуше (Параматме) и Верховной Личности Бога (Бхагаване), сводя воедино три пути совершенствования — карму, гьяну и бхакти — и приводя к их вершине: любовному преданному служению Богу.
        </p>
      </section>

      <section>
        <SectionTitle>Кратко</SectionTitle>
        <div>
          <KeyVal k="Жанр" v="Священное писание" />
          <KeyVal k="Язык оригинала" v="Санскрит" />
          <KeyVal k="Объём" v="18 глав · 700 стихов" />
          <KeyVal k="Место в эпосе" v="«Махабхарата», гл. 23-40" />
          <KeyVal k="Форма" v="Беседа Кришны и Арджуны" />
          <KeyVal k="Место действия" v="Поле Курукшетра" />
          <KeyVal k="Время (традиция)" v="≈ 5 000 лет назад" last />
        </div>
      </section>

      <section>
        <SectionTitle>О чём книга</SectionTitle>
        <p style={{ margin: 0, fontSize: "var(--text-body)", lineHeight: 1.6, color: INK }}>
          Накануне братоубийственной войны Арджуна, видя перед собой родных и наставников, теряет волю сражаться и обращается к Кришне как к духовному учителю. Ответ Кришны и составляет «Гиту».
        </p>
        <p style={{ margin: "12px 0 0", fontSize: "var(--text-callout)", lineHeight: 1.6, color: INK2 }}>
          Господь объясняет: душа вечна и неуничтожима, а тело временно; свой долг нужно исполнять без привязанности к плодам; высшая цель жизни — восстановить вечные отношения с Богом. Преданное служение (бхакти) раскрывается как суть и завершение всех духовных путей.
        </p>
      </section>

      <section>
        <SectionTitle>Структура</SectionTitle>
        <p style={{ margin: "0 0 6px", fontSize: "var(--text-subhead)", lineHeight: 1.55, color: INK2 }}>
          «Гита» традиционно делится на три части по шесть глав — путь от деятельности к знанию и преданности:
        </p>
        <div>
          <DefRow term="Главы 1-6 · Карма-йога" desc="Природа вечной души и деятельность без привязанности к плодам." />
          <DefRow term="Главы 7-12 · Бхакти-йога" desc="Верховная Личность Бога и путь любовного преданного служения." />
          <DefRow term="Главы 13-18 · Гьяна-йога" desc="Знание о поле деятельности, трёх гунах природы и итог — полное предание Богу." last />
        </div>
        <p style={{ margin: "12px 0 0", fontSize: "var(--text-footnote)", lineHeight: 1.5, color: INK3 }}>
          Число 18 не случайно: столько глав в «Гите», дней длилась битва на Курукшетре, насчитывается главных Пуран и книг (парв) в самой «Махабхарате».
        </p>
      </section>

      <section>
        <SectionTitle>Происхождение и передача</SectionTitle>
        <div>
          <KeyVal k="Поведал" v="Господь Кришна — Арджуне" />
          <KeyVal k="Записал" v="Вьясадева (в «Махабхарату»)" />
          <KeyVal k="Передаётся" v="Через парампару" last />
        </div>
        <p style={{ margin: "14px 0 0", fontSize: "var(--text-subhead)", lineHeight: 1.55, color: INK2 }}>
          «Гита» входит в «Бхишма-парву» «Махабхараты» и с древности комментировалась всеми крупнейшими школами ведической философии — Шанкарой, Рамануджей, Мадхвой. Подход «как она есть» означает передачу текста без отклонений от замысла Кришны, в неразрывной линии духовных учителей (<Skt>парампаре</Skt>).
        </p>
        <p style={{ margin: "12px 0 0", fontSize: "var(--text-footnote)", lineHeight: 1.5, color: INK3 }}>
          По традиции беседа произошла в начале Кали-юги, около 5 000 лет назад; академическая наука относит складывание текста к рубежу старой и новой эры.
        </p>
      </section>

      <section>
        <SectionTitle>Это издание · «Как она есть»</SectionTitle>
        <p style={{ margin: "0 0 14px", fontSize: "var(--text-callout)", lineHeight: 1.58, color: INK }}>
          Перед вами «Бхагавад-гита как она есть» Его Божественной Милости Абхай Чаранаравинда Бхактиведанты Свами Шрилы Прабхупады — с оригинальным санскритом, транслитерацией, пословным и литературным переводом и развёрнутыми комментариями.
        </p>
        <div>
          <KeyVal k="Автор" v="А. Ч. Бхактиведанта Свами Шрила Прабхупада" />
          <KeyVal k="Издатель" v="The Bhaktivedanta Book Trust" />
          <KeyVal k="Первое издание" v="1968, Macmillan (сокращённое)" />
          <KeyVal k="Полное издание" v="1972 (1008 стр., 48 илл.)" />
          <KeyVal k="Переводов" v="более 60 языков" />
          <KeyVal k="Язык этого издания" v="Русский" last />
        </div>
        <p style={{ margin: "16px 0 0", fontSize: "var(--text-footnote)", lineHeight: 1.5, color: INK3 }}>
          По оценке издателя (BBT), «Гита как она есть» — самое распространённое издание «Бхагавад-гиты» в мире; оно познакомило с текстом миллионы читателей и используется как пособие во многих университетах.
        </p>
      </section>

      <section>
        <SectionTitle>Каждый стих — пять слоёв</SectionTitle>
        <div>
          <DefRow term="1 · Деванагари" desc="Священный санскрит в оригинальном письме." />
          <DefRow term="2 · Транслитерация" desc="Запись звуков санскрита для точного произношения." />
          <DefRow term="3 · Пословный перевод" desc="Значение каждого санскритского слова." />
          <DefRow term="4 · Литературный перевод" desc="Связный смысл стиха на русском языке." />
          <DefRow term="5 · Комментарий" desc="Развёрнутое пояснение в духе традиции (purport)." last />
        </div>
      </section>
    </div>
  );
}

/* ───────── О книге · ЧЧ ───────── */
function CcOverview({ book }: { book: BookData }) {
  void book;
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 36, padding: "26px 20px 12px" }}>
      <section>
        <div className="t-kicker" style={{ color: GOLDT, marginBottom: 12 }}>Ведическое писание</div>
        <p style={{ margin: 0, fontSize: "var(--text-body)", lineHeight: 1.55, color: INK }}>
          «Шри Чайтанья-чаритамрита» («Нектар деяний Шри Чайтаньи») — главное и наиболее авторитетное произведение о жизни и учении Гауранги Махапрабху, золотого воплощения Господа, явившегося в Бенгалии около пятисот лет назад.
        </p>
        <p style={{ margin: "14px 0 0", fontSize: "var(--text-callout)", lineHeight: 1.58, color: INK2 }}>
          Это вершина гаудия-вайшнавской литературы и подлинная энциклопедия науки бхакти — её метафизики, теологии и эстетики преданного служения (расы). В традиции «Чайтанья-чаритамриту» относят к высшему, завершающему изучению — после «Бхагавад-гиты» и «Шримад-Бхагаватам».
        </p>
      </section>

      <section>
        <SectionTitle>Кратко</SectionTitle>
        <div>
          <KeyVal k="Жанр" v="Священное писание · духовная биография" />
          <KeyVal k="Автор оригинала" v="Кришнадаса Кавираджа Госвами" />
          <KeyVal k="Язык оригинала" v="Бенгали (со стихами на санскрите)" />
          <KeyVal k="Объём" v="3 лилы · 62 главы · более 11 000 стихов" />
          <KeyVal k="Форма" v="Жизнь и учение Шри Чайтаньи" />
          <KeyVal k="Написана" v="конец XVI века, Вриндаван" />
          <KeyVal k="Явление Господа" v="1486 год, Навадвипа" last />
        </div>
      </section>

      <section>
        <SectionTitle>О чём книга</SectionTitle>
        <p style={{ margin: 0, fontSize: "var(--text-body)", lineHeight: 1.6, color: INK }}>
          В книге описаны явление, деяния и наставления Гауранги Махапрабху — Самого Кришны, принявшего настроение и облик Своего преданного, Шримати Радхарани. Господь Чайтанья положил начало движению санкиртаны — совместному пению святых имён Бога как пути самопознания для нынешней эпохи.
        </p>
        <p style={{ margin: "12px 0 0", fontSize: "var(--text-callout)", lineHeight: 1.6, color: INK2 }}>
          На её страницах раскрывается философия ачинтья-бхеда-абхеда-таттвы — непостижимого одновременного единства и различия Бога и Его энергий; приводятся прославленные беседы Господа с Раманандой Раем и Рупой Госвами, а также «Шикшаштака» — восемь наставлений, единственные стихи, написанные Самим Шри Чайтаньей.
        </p>
      </section>

      <section>
        <SectionTitle>Структура</SectionTitle>
        <p style={{ margin: "0 0 6px", fontSize: "var(--text-subhead)", lineHeight: 1.55, color: INK2 }}>
          Книга делится на три части (лилы) — по периодам жизни Господа Чайтаньи:
        </p>
        <div>
          <DefRow term="Ади-лила · 17 глав" desc="Ранние годы: богословское вступление, происхождение, явление, детство и юность Господа в Навадвипе." />
          <DefRow term="Мадхья-лила · 25 глав" desc="Зрелые годы: принятие санньясы, паломничество по Южной Индии, проповедь и великие философские беседы." />
          <DefRow term="Антья-лила · 20 глав" desc="Заключительные годы в Джаганнатха-Пури и сокровенные экстатические игры Господа." last />
        </div>
        <p style={{ margin: "12px 0 0", fontSize: "var(--text-footnote)", lineHeight: 1.5, color: INK3 }}>
          «Чайтанья-чаритамрита» продолжает более раннее жизнеописание — «Чайтанья-бхагавату» Вриндавана даса Тхакура, — подробно раскрывая поздний период, который тот почти не затронул.
        </p>
      </section>

      <section>
        <SectionTitle>Происхождение и передача</SectionTitle>
        <div>
          <KeyVal k="Автор" v="Кришнадаса Кавираджа Госвами" />
          <KeyVal k="Где написана" v="Вриндаван, по просьбе вайшнавов" />
          <KeyVal k="Опора" v="записи Сварупы Дамодары и Рагхунатхи даса" last />
        </div>
        <p style={{ margin: "14px 0 0", fontSize: "var(--text-subhead)", lineHeight: 1.55, color: INK2 }}>
          Кришнадаса Кавираджа Госвами составил «Чайтанья-чаритамриту» в глубокой старости, опираясь на дневники ближайших спутников Господа — Сварупы Дамодары Госвами и Рагхунатхи даса Госвами. Текст стал главным авторитетным жизнеописанием Шри Чайтаньи и компендиумом учения Шести Госвами Вриндавана.
        </p>
      </section>

      <section>
        <SectionTitle>Это издание</SectionTitle>
        <p style={{ margin: "0 0 14px", fontSize: "var(--text-callout)", lineHeight: 1.58, color: INK }}>
          Перед вами «Шри Чайтанья-чаритамрита» с переводом и развёрнутыми комментариями Его Божественной Милости Абхай Чаранаравинда Бхактиведанты Свами Шрилы Прабхупады — с оригиналом, транслитерацией, пословным и литературным переводом и подробными пояснениями.
        </p>
        <div>
          <KeyVal k="Перевод и комментарии" v="А. Ч. Бхактиведанта Свами Шрила Прабхупада" />
          <KeyVal k="Издатель" v="The Bhaktivedanta Book Trust" />
          <KeyVal k="Первое издание" v="1973-1975 (17 томов)" />
          <KeyVal k="Язык этого издания" v="Русский" last />
        </div>
        <p style={{ margin: "16px 0 0", fontSize: "var(--text-footnote)", lineHeight: 1.5, color: INK3 }}>
          Весь многотомный перевод с комментариями Шрила Прабхупада завершил всего за несколько месяцев в 1974-1975 годах. В традиции гаудия-вайшнавов святость «Чайтанья-чаритамриты» сравнивают со святостью «Бхагавад-гиты».
        </p>
      </section>

      <section>
        <SectionTitle>Каждый стих — слои</SectionTitle>
        <div>
          <DefRow term="1 · Оригинал" desc="Текст на бенгали с цитатами из санскритских писаний в подлинном письме." />
          <DefRow term="2 · Транслитерация" desc="Запись звуков санскрита для точного произношения." />
          <DefRow term="3 · Пословный перевод" desc="Значение каждого слова оригинала." />
          <DefRow term="4 · Литературный перевод" desc="Связный смысл стиха на русском языке." />
          <DefRow term="5 · Комментарий" desc="Развёрнутое пояснение в духе традиции (purport)." last />
        </div>
      </section>
    </div>
  );
}

/* ───────── Автор ───────── */
function Milestone({ year, text, last }: { year: string; text: string; last?: boolean }) {
  return (
    <li style={{ position: "relative", paddingLeft: 30, paddingBottom: last ? 0 : 22 }}>
      {!last && <span aria-hidden style={{ position: "absolute", left: 5.5, top: 13, bottom: 0, width: 1, background: LINE }} />}
      <span aria-hidden style={{ position: "absolute", left: 1.5, top: 3.5, width: 9, height: 9, borderRadius: "50%", background: GOLD, boxShadow: `0 0 0 3px ${PAPER}` }} />
      <div style={{ fontSize: "var(--text-footnote)", fontWeight: 700, letterSpacing: "0.3px", color: GOLDT, marginBottom: 3 }}>{year}</div>
      <div style={{ fontSize: "var(--text-subhead)", lineHeight: 1.5, color: INK }}>{text}</div>
    </li>
  );
}
/* ───────── Автор · Шрила Прабхупада-лиламрита (биограф, не Прабхупада) ───────── */
function SplAuthor() {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 34, padding: "28px 20px 12px" }}>
      <header>
        <div style={{ marginBottom: 18 }}>
          <LogoMark src="/iskcon-sign.svg" label="ИСККОН" height={36} color={INK} />
        </div>
        <div className="t-kicker" style={{ color: INK2, marginBottom: 10 }}>Автор жизнеописания</div>
        <h1 style={{ margin: 0, fontSize: "var(--text-title1)", lineHeight: 1.14, fontWeight: 800, letterSpacing: "-0.02em", color: INK }}>
          Сатсварупа Дас<br />Госвами
        </h1>
        <div style={{ marginTop: 8, fontSize: "var(--text-subhead)", lineHeight: 1.45, color: INK2 }}>
          Ученик Шрилы Прабхупады · один из первых его учеников на Западе и духовный наставник в ИСККОН
        </div>
      </header>

      <section>
        <div style={{ paddingLeft: 18, borderLeft: `2px solid ${GOLD}` }}>
          <p style={{ margin: 0, fontSize: "var(--text-body)", lineHeight: 1.5, fontWeight: 500, letterSpacing: "-0.01em", color: INK }}>
            «Шрила Прабхупада-лиламрита» — каноническое многотомное жизнеописание Ачарьи-основателя ИСККОН. Его герой — Шрила Прабхупада; его автор — Сатсварупа Дас Госвами.
          </p>
        </div>
        <p style={{ margin: "12px 0 0", fontSize: "var(--text-subhead)", lineHeight: 1.55, color: INK3 }}>
          Сатсварупа Дас Госвами лично знал Шрилу Прабхупаду и работал под его руководством; книга основана на письмах, дневниках, беседах и свидетельствах учеников.
        </p>
      </section>

      <section>
        <SectionTitle>О книге</SectionTitle>
        <div>
          <KeyVal k="Жанр" v="Духовное жизнеописание" />
          <KeyVal k="Герой книги" v="А. Ч. Бхактиведанта Свами Шрила Прабхупада" />
          <KeyVal k="Автор" v="Сатсварупа Дас Госвами" />
          <KeyVal k="Объём" v="62 главы · 2 тома" />
          <KeyVal k="Издатель" v="Bhaktivedanta Book Trust" last />
        </div>
      </section>
    </div>
  );
}

export function Author() {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 34, padding: "28px 20px 12px" }}>
      <header>
        <div style={{ marginBottom: 18 }}>
          <LogoMark src="/iskcon-sign.svg" label="ИСККОН" height={36} color={INK} />
        </div>
        <div className="t-kicker" style={{ color: INK2, marginBottom: 10 }}>Автор перевода и комментариев</div>
        <h1 style={{ margin: 0, fontSize: "var(--text-title1)", lineHeight: 1.14, fontWeight: 800, letterSpacing: "-0.02em", color: INK }}>
          А.&nbsp;Ч. Бхактиведанта<br />Свами Прабхупада
        </h1>
        <div style={{ marginTop: 8, fontSize: "var(--text-subhead)", lineHeight: 1.45, color: INK2 }}>
          Его Божественная Милость · Ачарья-основатель Международного общества сознания Кришны (ИСККОН)
        </div>
        <div style={{ marginTop: 12, display: "inline-flex", alignItems: "center", padding: "5px 12px", borderRadius: 999, border: `0.5px solid ${LINE}`, fontSize: "var(--text-footnote)", fontWeight: 600, color: INK }}>
          1896–1977
        </div>
      </header>

      <section>
        <div style={{ paddingLeft: 18, borderLeft: `2px solid ${GOLD}` }}>
          <p style={{ margin: 0, fontSize: "var(--text-title3)", lineHeight: 1.44, fontWeight: 500, letterSpacing: "-0.01em", color: INK }}>
            В 69 лет он в одиночку привёз учение «Бхагавад-гиты» из Индии на Запад — и всего за одиннадцать лет перевёл десятки томов ведических писаний и основал движение, охватившее весь мир.
          </p>
        </div>
        <p style={{ margin: "12px 0 0", fontSize: "var(--text-footnote)", lineHeight: 1.5, color: INK3 }}>
          При его рождении астролог предсказал: в 70 лет ребёнок пересечёт океан, станет великим проповедником и основает 108 храмов.
        </p>
      </section>

      <section>
        <SectionTitle>Кратко</SectionTitle>
        <div>
          <KeyVal k="Имя при рождении" v="Абхай Чаран Де" />
          <KeyVal k="Родился" v="1 сентября 1896, Калькутта" />
          <KeyVal k="Ушёл" v="14 ноября 1977, Вриндаван" />
          <KeyVal k="Образование" v="Шотландский церковный колледж" />
          <KeyVal k="Духовный учитель" v="Бхактисиддханта Сарасвати" />
          <KeyVal k="Традиция" v="Гаудия-вайшнавизм" />
          <KeyVal k="Титул" v="Ачарья-основатель ИСККОН" last />
        </div>
      </section>

      <section>
        <SectionTitle>Путь</SectionTitle>
        <ol style={{ listStyle: "none", margin: 0, padding: "2px 0 0" }}>
          <Milestone year="1896" text="Родился в Калькутте под именем Абхай Чаран Де, в день Нандотсавы, в вайшнавской купеческой семье." />
          <Milestone year="1920" text="Окончил Шотландский церковный колледж в Калькутте — английский язык, философия и экономика." />
          <Milestone year="1922" text="Встретил духовного учителя Бхактисиддханту Сарасвати Тхакура; уже при первой встрече тот попросил его нести ведическое знание на английском языке Западу." />
          <Milestone year="1933" text="Получил формальное посвящение (дикшу) от Бхактисиддханты Сарасвати в Аллахабаде." />
          <Milestone year="1944" text="Начал издавать журнал «Обратно к Богу» — в одиночку: автор, художник, редактор, издатель и распространитель." />
          <Milestone year="1947" text="Гаудия-вайшнавское общество удостоило его титула «Бхактиведанта» — «тот, для кого преданное служение есть суть всего знания»." />
          <Milestone year="1959" text="Принял санньясу (отречение) и приступил к главному труду жизни — многотомному переводу «Шримад-Бхагаватам»." />
          <Milestone year="1965" text="В 69 лет на грузовом судне «Джаладута» (37 дней пути, два инфаркта) прибыл в Нью-Йорк — без средств, с сундуками своих книг." />
          <Milestone year="1966" text="Основал в Нью-Йорке Международное общество сознания Кришны (ИСККОН)." />
          <Milestone year="1972" text="Учредил издательство Bhaktivedanta Book Trust (BBT) — крупнейшего в мире издателя ведической литературы." />
          <Milestone year="1977" text="Ушёл из этого мира во Вриндаване в возрасте 81 года, оставив более сотни храмов и центров на всех континентах." last />
        </ol>
      </section>

      <section>
        <SectionTitle>Главные труды</SectionTitle>
        <div>
          <DefRow term="«Бхагавад-гита как она есть»" desc="Перевод и развёрнутые комментарии (1968 · 1972)." />
          <DefRow term="«Шримад-Бхагаватам»" desc="Многотомный перевод и комментарий «Бхагавата-пураны» (18 000 стихов)." />
          <DefRow term="«Шри Чайтанья-чаритамрита»" desc="Перевод и комментарии жития и учения Шри Чайтаньи." />
          <DefRow term="«Кришна, Верховная Личность Бога»" desc="Изложение Десятой песни «Шримад-Бхагаватам»." />
          <DefRow term="И другие" desc="«Нектар преданности», «Шри Ишопанишад», «Учение Господа Чайтаньи»; журнал «Обратно к Богу» (с 1944) издаётся и сегодня." last />
        </div>
      </section>

      <section>
        <SectionTitle>Наследие</SectionTitle>
        <div>
          <KeyVal k="Книг написано и переведено" v="около 70 томов" />
          <KeyVal k="Языков перевода" v="более 70" />
          <KeyVal k="Храмов и центров" v="более 100" />
          <KeyVal k="Кругосветных поездок" v="14" />
          <KeyVal k="Учеников" v="тысячи по миру" last />
        </div>
        <p style={{ margin: "14px 0 0", fontSize: "var(--text-subhead)", lineHeight: 1.55, color: INK2 }}>
          Его переводы ценятся учёными за точность, глубину и верность традиции и используются как учебные пособия в университетах. За одиннадцать лет, дав начало мировому движению, он обошёл земной шар четырнадцать раз.
        </p>
        <p style={{ margin: "10px 0 0", fontSize: "var(--text-footnote)", lineHeight: 1.5, color: INK3 }}>
          Жизнь Шрилы Прабхупады описана его учеником в семитомной биографии «Шрила Прабхупада-лиламрита».
        </p>
      </section>
    </div>
  );
}

/* ───────── Рецензии (отзывы влиятельных личностей) ───────── */
function Review({ text, name, role, last }: { text: string; name: string; role: string; last?: boolean }) {
  return (
    <div style={{ padding: "20px 0", borderBottom: last ? "none" : `0.5px solid ${LINE}` }}>
      <span aria-hidden style={{ display: "block", color: GOLD, fontFamily: "Georgia, 'Times New Roman', serif", fontSize: "var(--text-display)", lineHeight: 1, height: 18 }}>{LANG === "ru" ? "«" : "“"}</span>
      <p style={{ margin: "2px 0 0", fontSize: "var(--text-body)", lineHeight: 1.55, color: INK }}>{text}</p>
      <div style={{ marginTop: 12 }}>
        <div style={{ fontSize: "var(--text-subhead)", fontWeight: 700, color: INK }}>{name}</div>
        <div style={{ fontSize: "var(--text-footnote)", lineHeight: 1.4, color: INK2, marginTop: 1 }}>{role}</div>
      </div>
    </div>
  );
}

function Reviews() {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 34, padding: "26px 20px 12px" }}>
      <section>
        <div className="t-kicker" style={{ color: GOLDT, marginBottom: 12 }}>Признание</div>
        <p style={{ margin: 0, fontSize: "var(--text-body)", lineHeight: 1.55, color: INK }}>
          За полвека «Бхагавад-гита как она есть» получила отзывы учёных-индологов, религиоведов и деятелей культуры по всему миру.
        </p>
      </section>

      <section>
        <SectionTitle>Учёные и индологи</SectionTitle>
        <div>
          <Review
            text="Научное и авторитетное издание «Гиты» — ценное и для специалиста, и для обычного читателя. Прекрасно сделанная книга, которую я рекомендую своим студентам."
            name="Д-р Сэмюэл Д. Аткинс"
            role="Профессор санскрита, Принстонский университет" />
          <Review
            text="Живое, новое прочтение текста, давно знакомого многим: оно многократно углубляет понимание. Этой работой Свами Бхактиведанта оказал услугу растущему числу западных читателей."
            name="Д-р Эдвард Ч. Даймок-мл."
            role="Кафедра южноазиатских языков и цивилизаций, Чикагский университет" />
          <Review
            text="Именно такого вдумчивого, близкого к тексту комментария к «Гите» нам недоставало — написанного и с позиции учёного, и с позиции практикующего, посвятившего этому жизнь."
            name="Томас Дж. Хопкинс"
            role="Профессор религиоведения, Колледж Франклина и Маршалла" />
          <Review
            text="Особая ценность этого прочтения «Гиты» в том, что оно даёт авторитетное толкование в русле традиции Чайтаньи."
            name="Оливье Лакомб"
            role="Профессор санскрита и индологии, Сорбонна, Париж" />
          <Review
            text="Книги BBT — отличного качества и большой ценности для университетских курсов по религиям Индии; особенно это их «Бхагавад-гита»."
            name="Д-р Фредерик Б. Андервуд"
            role="Профессор религиоведения, Колумбийский университет" />
          <Review
            text="Глубоко прочувствованная, мощно задуманная и прекрасно изложенная работа. Трудно сказать, чем восхищаться больше — самим переводом, смелым методом разъяснения или неисчерпаемым богатством идей."
            name="Д-р Кайлаш Ваджпеи"
            role="Директор отделения индийских исследований, Университет Мехико"
            last />
        </div>
      </section>

      <section>
        <SectionTitle>Культурное влияние</SectionTitle>
        <p style={{ margin: "0 0 6px", fontSize: "var(--text-subhead)", lineHeight: 1.55, color: INK2 }}>
          Учение, которое Шрила Прабхупада нёс миру, нашло отклик не только в академии:
        </p>
        <div>
          <DefRow
            term="Джордж Харрисон · The Beatles"
            desc="В 1969 году спродюсировал сингл «Hare Krishna Mantra» (Apple Records), ставший хитом в Британии и Европе; профинансировал первое издание книги «Кришна» и написал к ней предисловие." />
          <DefRow
            term="Аллен Гинзберг · поэт"
            desc="Публично воспевал маха-мантру на поэтических вечерах и в телеэфире, помогая познакомить с ней западную публику после встречи со Шрилой Прабхупадой в Нью-Йорке."
            last />
        </div>
      </section>

      <p style={{ margin: 0, fontSize: "var(--text-caption)", lineHeight: 1.5, color: INK3 }}>
        Отзывы учёных приведены в сокращении; их полные тексты опубликованы в изданиях книги.
      </p>
    </div>
  );
}

/* ───────── Рецензии · ЧЧ ───────── */
function CcReviews() {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 34, padding: "26px 20px 12px" }}>
      <section>
        <div className="t-kicker" style={{ color: GOLDT, marginBottom: 12 }}>Признание</div>
        <p style={{ margin: 0, fontSize: "var(--text-body)", lineHeight: 1.55, color: INK }}>
          С выходом английского издания (BBT, 1973-1975) «Шри Чайтанья-чаритамриту» в переводе Шрилы Прабхупады приветствовали ведущие индологи и религиоведы Гарварда, Корнелла, Беркли и других университетов.
        </p>
      </section>

      <section>
        <SectionTitle>В традиции</SectionTitle>
        <div>
          <Review
            text="Шрила Кришнадаса Кавираджа Госвами в высшей степени сжато изложил суть всех писаний в «Шри Чайтанья-чаритамрите»."
            name="Бхактисиддханта Сарасвати Тхакур"
            role="Ачарья гаудия-вайшнавов, духовный учитель Шрилы Прабхупады"
            last />
        </div>
      </section>

      <section>
        <SectionTitle>Учёные и индологи</SectionTitle>
        <div>
          <Review
            text="Я счастлив, что у меня есть эти прекрасно изданные тома, воплотившие труд столь учёного и искреннего человека, преданного посланию «Чайтанья-чаритамриты»."
            name="Д-р Дэниел Х. Х. Ингаллс"
            role="Заведующий кафедрой санскрита и индийских исследований, Гарвардский университет" />
          <Review
            text="Появление английского перевода «Шри Чайтанья-чаритамриты» — повод для радости и учёных-индологов, и читателей, ищущих знакомства с духовностью Индии. Он заполняет серьёзнейший пробел в наших библиотеках и университетских курсах по религиозным традициям Индии."
            name="Д-р Дж. Брюс Лонг"
            role="Кафедра азиатских исследований, Корнеллский университет" />
          <Review
            text="Как литературное произведение она не имеет равных во всей бенгальской литературе; как священный текст её святость сравнима со святостью «Бхагавад-гиты». Это английское издание превосходно."
            name="Д-р О. Б. Л. Капур"
            role="Заслуженный профессор философии, Государственный аспирантский колледж, Гьянпур (Индия)" />
          <Review
            text="Истинная радость — получить этот значительный труд о жизни великого святого Бенгалии Чайтаньи, подготовленный самым известным его современным толкователем."
            name="Д-р Марк Юргенсмайер"
            role="Профессор этики и феноменологии религий, Высшая теологическая семинария, Беркли" />
          <Review
            text="Год за годом интерес к восточной религиозной мысли в Америке растёт. Перевод и издание «Шри Чайтанья-чаритамриты» внесут существенный вклад для всех, кто стремится понять идеи Индии."
            name="Д-р Джеральд А. Ларю"
            role="Профессор религиоведения, Университет Южной Калифорнии" />
          <Review
            text="«Шри Чайтанья-чаритамриту» можно рекомендовать как источник богатых прозрений для каждого серьёзного исследователя сознания."
            name="Д-р Рори О'Дэй"
            role="Кафедра человеческих отношений, Университет Уотерлу (Канада)"
            last />
        </div>
      </section>

      <section>
        <SectionTitle>Место в литературе и истории</SectionTitle>
        <div>
          <DefRow
            term="Главное жизнеописание"
            desc="Авторитетный источник о жизни и учении Гауранга Махапрабху; продолжает «Чайтанья-бхагавату», подробно раскрывая поздний период Его игр." />
          <DefRow
            term="Энциклопедия богословия"
            desc="Компендиум гаудия-вайшнавского учения — метафизики, теологии и эстетики расы, разработанных Шестью Госвами Вриндавана."
            last />
        </div>
      </section>

      <p style={{ margin: 0, fontSize: "var(--text-caption)", lineHeight: 1.5, color: INK3 }}>
        Отзывы учёных приведены в сокращении; их полные тексты опубликованы в изданиях книги.
      </p>
    </div>
  );
}

/* ───────── О книге · ШБ ───────── */
function SbOverview({ book }: { book: BookData }) {
  void book;
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 36, padding: "26px 20px 12px" }}>
      <section>
        <div className="t-kicker" style={{ color: GOLDT, marginBottom: 12 }}>Ведическое писание</div>
        <p style={{ margin: 0, fontSize: "var(--text-body)", lineHeight: 1.55, color: INK }}>
          «Шримад-Бхагаватам» («Бхагавата-пурана») — величайшая из восемнадцати главных Пуран и, по слову самого писания, зрелый плод древа ведической литературы. Её составил мудрец Вьясадева как свой собственный естественный комментарий к «Веданта-сутре».
        </p>
        <p style={{ margin: "14px 0 0", fontSize: "var(--text-callout)", lineHeight: 1.58, color: INK2 }}>
          В восемнадцати тысячах стихов «Бхагаватам» целиком посвящён Верховной Личности Бога — Его именам, образам, качествам, воплощениям и деяниям — и раскрывает высшую цель жизни: чистую, бескорыстную любовь к Богу (према-бхакти). Традиция называет его «чистой, безупречной Пураной» (амала-пурана).
        </p>
      </section>

      <section>
        <SectionTitle>Кратко</SectionTitle>
        <div>
          <KeyVal k="Жанр" v="Маха-пурана · «чистая Пурана»" />
          <KeyVal k="Автор" v="Вьясадева (Шрила Вьяса)" />
          <KeyVal k="Язык оригинала" v="Санскрит" />
          <KeyVal k="Объём" v="12 песней · 335 глав · ~18 000 стихов" />
          <KeyVal k="Рассказана" v="Шукадевой Госвами — Махарадже Парикшиту" />
          <KeyVal k="Обрамление" v="Беседа Суты Госвами с мудрецами в Наймишаранье" />
          <KeyVal k="Тема" v="Верховный Господь и чистое преданное служение" last />
        </div>
      </section>

      <section>
        <SectionTitle>О чём книга</SectionTitle>
        <p style={{ margin: 0, fontSize: "var(--text-body)", lineHeight: 1.6, color: INK }}>
          Узнав, что ему осталось семь дней жизни, царь Парикшит оставляет царство и садится на берегу Ганги, чтобы услышать о Высшей Истине. Ответом мудреца Шукадевы Госвами на его вопрос «в чём долг человека перед смертью?» и становится «Шримад-Бхагаватам».
        </p>
        <p style={{ margin: "12px 0 0", fontSize: "var(--text-callout)", lineHeight: 1.6, color: INK2 }}>
          От сотворения мира и устройства вселенной книга ведёт к историям великих преданных и воплощений Господа — Варахи, Нрисимхи, Ваманы, Рамы — и достигает вершины в Десятой песни, целиком посвящённой играм Шри Кришны во Вриндаване и Двараке. Сквозная нить — према-бхакти как совершенство всех путей.
        </p>
      </section>

      <section>
        <SectionTitle>Структура</SectionTitle>
        <p style={{ margin: "0 0 6px", fontSize: "var(--text-subhead)", lineHeight: 1.55, color: INK2 }}>
          Двенадцать песней (санскр. сканда) ведут читателя от первых вопросов о смысле жизни к сокровенным играм Господа:
        </p>
        <div>
          <DefRow term="Песни 1–2 · Введение" desc="Слава святого имени и преданного служения; ответ на главные вопросы жизни и смерти." />
          <DefRow term="Песни 3–6 · Творение и закон" desc="Сотворение мира, наставления Капилы и Нарады, истории Дхрувы и Аджамилы; устройство вселенной." />
          <DefRow term="Песни 7–9 · Преданные и династии" desc="Прахлада Махараджа, образцовые цари и преданные, царские родословные вплоть до явления Господа." />
          <DefRow term="Песнь 10 · Сердце книги" desc="Явление и игры Шри Кришны — самая обширная и сокровенная часть «Бхагаватам»." />
          <DefRow term="Песни 11–12 · Завершение" desc="Последние наставления Господа, уход Кришны, признаки Кали-юги и слава пения святых имён." last />
        </div>
        <p style={{ margin: "12px 0 0", fontSize: "var(--text-footnote)", lineHeight: 1.5, color: INK3 }}>
          «Бхагаватам» считается сутью всех Вед: он начинается там, где «Бхагавад-гита» завершается, — призывом всецело предаться Богу.
        </p>
      </section>

      <section>
        <SectionTitle>Происхождение и передача</SectionTitle>
        <div>
          <KeyVal k="Составил" v="Вьясадева" />
          <KeyVal k="По указанию" v="своего учителя Нарады Муни" />
          <KeyVal k="Передаётся" v="через парампару от Шукадевы Госвами" last />
        </div>
        <p style={{ margin: "14px 0 0", fontSize: "var(--text-subhead)", lineHeight: 1.55, color: INK2 }}>
          Записав Веды и «Махабхарату», Вьясадева всё же не чувствовал удовлетворения. Его учитель Нарада указал причину: он ещё не прославил во всей полноте Верховную Личность Бога. Тогда в духовном озарении Вьяса составил «Шримад-Бхагаватам» и передал его сыну — освобождённому мудрецу Шукадеве, от которого книга и дошла до нас.
        </p>
      </section>

      <section>
        <SectionTitle>Это издание</SectionTitle>
        <p style={{ margin: "0 0 14px", fontSize: "var(--text-callout)", lineHeight: 1.58, color: INK }}>
          Перед вами «Шримад-Бхагаватам» с переводом и развёрнутыми комментариями Его Божественной Милости Абхай Чаранаравинда Бхактиведанты Свами Шрилы Прабхупады — с оригинальным санскритом, транслитерацией, пословным и литературным переводом и подробными пояснениями.
        </p>
        <div>
          <KeyVal k="Перевод и комментарии" v="А. Ч. Бхактиведанта Свами Шрила Прабхупада" />
          <KeyVal k="Издатель" v="The Bhaktivedanta Book Trust" />
          <KeyVal k="Первые тома" v="1962, Дели (Песни 1–3)" />
          <KeyVal k="Главный труд жизни" v="ради него принял санньясу (1959)" />
          <KeyVal k="Язык этого издания" v="Русский" last />
        </div>
        <p style={{ margin: "16px 0 0", fontSize: "var(--text-footnote)", lineHeight: 1.5, color: INK3 }}>
          «Шримад-Бхагаватам» был главным трудом жизни Шрилы Прабхупады: он перевёл и прокомментировал песни с Первой по начало Десятой; начатую им работу завершили его ученики в BBT, следуя его методу и указаниям. Многотомное издание выходит более чем на полусотне языков.
        </p>
      </section>

      <section>
        <SectionTitle>Каждый стих — пять слоёв</SectionTitle>
        <div>
          <DefRow term="1 · Деванагари" desc="Священный санскрит в оригинальном письме." />
          <DefRow term="2 · Транслитерация" desc="Запись звуков санскрита для точного произношения." />
          <DefRow term="3 · Пословный перевод" desc="Значение каждого санскритского слова." />
          <DefRow term="4 · Литературный перевод" desc="Связный смысл стиха на русском языке." />
          <DefRow term="5 · Комментарий" desc="Развёрнутое пояснение в духе традиции (purport)." last />
        </div>
      </section>
    </div>
  );
}

/* ───────── Рецензии · ШБ ───────── */
function SbReviews() {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 34, padding: "26px 20px 12px" }}>
      <section>
        <div className="t-kicker" style={{ color: GOLDT, marginBottom: 12 }}>Признание</div>
        <p style={{ margin: 0, fontSize: "var(--text-body)", lineHeight: 1.55, color: INK }}>
          О величии «Шримад-Бхагаватам» прежде всего говорит само писание и многовековая традиция вайшнавов; перевод Шрилы Прабхупады (BBT) изучают на курсах по религиям Индии в университетах по всему миру.
        </p>
      </section>

      <section>
        <SectionTitle>Слово самого писания</SectionTitle>
        <div>
          <Review
            text="Это писание, «Шримад-Бхагаватам», — зрелый плод древа ведической литературы. Изойдя из уст Шукадевы Госвами, он стал ещё слаще; вкусите же этот нектар вновь и вновь."
            name="«Шримад-Бхагаватам» 1.1.3"
            role="Слово самого писания" />
          <Review
            text="Эта «Бхагавата-пурана» сияет, как солнце: она взошла сразу после того, как Кришна вместе с религией и знанием удалился в Свою обитель. Люди, ослеплённые тьмой Кали-юги, обретут в ней свет."
            name="«Шримад-Бхагаватам» 1.3.43"
            role="Слово самого писания"
            last />
        </div>
      </section>

      <section>
        <SectionTitle>Место в священной литературе</SectionTitle>
        <div>
          <DefRow
            term="«Чистая Пурана» (амала-пурана)"
            desc="Естественный комментарий самого Вьясадевы к «Веданта-сутре»; традиция почитает его безупречным среди всех Пуран." />
          <DefRow
            term="Литературное воплощение Бога"
            desc="Гаудия-вайшнавы чтут «Бхагаватам» как звуковое воплощение Кришны — общение с ним равносильно общению с Самим Господом." />
          <DefRow
            term="Венец преданного знания"
            desc="Его изучают после «Бхагавад-гиты», и он ведёт к чистой любви к Богу — высшей цели всех ведических писаний."
            last />
        </div>
      </section>

      <section>
        <SectionTitle>Признание учёных</SectionTitle>
        <p style={{ margin: 0, fontSize: "var(--text-callout)", lineHeight: 1.58, color: INK2 }}>
          Многотомный перевод Шрилы Прабхупады с оригиналом, транслитерацией, пословным разбором и комментариями ценится индологами и религиоведами за точность и верность традиции; он стал одним из самых распространённых в мире изданий ведической литературы и используется как учебное пособие в университетах.
        </p>
      </section>

      <p style={{ margin: 0, fontSize: "var(--text-caption)", lineHeight: 1.5, color: INK3 }}>
        Стихи писания приведены в сокращении; полные тексты с комментариями публикуются Bhaktivedanta Book Trust.
      </p>
    </div>
  );
}

/* ───────── О книге · НП ───────── */
function NodOverview({ book }: { book: BookData }) {
  void book;
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 36, padding: "26px 20px 12px" }}>
      <section>
        <div className="t-kicker" style={{ color: GOLDT, marginBottom: 12 }}>Наука преданности</div>
        <p style={{ margin: 0, fontSize: "var(--text-body)", lineHeight: 1.55, color: INK }}>
          «Нектар преданности» — это изложение «Бхакти-расамрита-синдху», классического труда, написанного на санскрите Шрилой Рупой Госвами, главным из шести Госвами Вриндавана и ближайшим спутником Господа Чайтаньи Махапрабху.
        </p>
        <p style={{ margin: "14px 0 0", fontSize: "var(--text-callout)", lineHeight: 1.58, color: INK2 }}>
          Это полное руководство по науке бхакти — преданного служения Богу. Книга шаг за шагом ведёт от первых проблесков веры к высшему совершенству жизни: чистой, ничем не обусловленной любви к Кришне (према) и вкусу вечных взаимоотношений с Ним (раса).
        </p>
      </section>

      <section>
        <SectionTitle>Кратко</SectionTitle>
        <div>
          <KeyVal k="Жанр" v="Наука преданного служения (бхакти-шастра)" />
          <KeyVal k={LANG === "ru" ? "" : "Первоисточник"} v="«Бхакти-расамрита-синдху» Рупы Госвами" />
          <KeyVal k="Автор изложения" v="А. Ч. Бхактиведанта Свами Шрила Прабхупада" />
          <KeyVal k="Объём" v="Предисловие, вступление и 51 глава" />
          <KeyVal k="Сквозная тема" v="Как развить чистую любовь к Богу" />
          <KeyVal k="Венец" v="Према и расы преданного служения" last />
        </div>
      </section>

      <section>
        <SectionTitle>О чём книга</SectionTitle>
        <p style={{ margin: 0, fontSize: "var(--text-body)", lineHeight: 1.6, color: INK }}>
          Рупа Госвами сравнивает преданное служение с океаном нектара (бхакти-раса-амрита-синдху). «Нектар преданности» проводит читателя по этому океану: что такое чистая бхакти, кто способен ею заниматься, как её практиковать и каких оскорблений избегать.
        </p>
        <p style={{ margin: "12px 0 0", fontSize: "var(--text-callout)", lineHeight: 1.6, color: INK2 }}>
          Вторая половина книги раскрывает самое сокровенное — как дремлющая в сердце любовь к Богу пробуждается и расцветает в пяти основных взаимоотношениях с Кришной: нейтральном, служении, дружбе, родительской любви и супружеской любви. Это наука о вечной жизни души в любви.
        </p>
      </section>

      <section>
        <SectionTitle>Структура</SectionTitle>
        <p style={{ margin: "0 0 6px", fontSize: "var(--text-subhead)", lineHeight: 1.55, color: INK2 }}>
          Изложение следует двум «океанам» труда Рупы Госвами — восходящему пути практики и затем расцвету любви:
        </p>
        <div>
          <DefRow term="Практика бхакти" desc="Признаки чистого преданного служения, его превосходство над освобождением, как практиковать и каких оскорблений избегать." />
          <DefRow term="Бхава и према" desc="Как регулируемое служение перерастает в спонтанную привязанность, а затем в чистую любовь к Богу." />
          <DefRow term="Пять основных рас" desc="Нейтралитет, служение, дружба, родительская и супружеская любовь к Кришне." />
          <DefRow term="Косвенные расы" desc="Семь второстепенных взаимоотношений — от смеха до изумления и гнева — в связи с Господом." last />
        </div>
      </section>

      <section>
        <SectionTitle>Это издание</SectionTitle>
        <p style={{ margin: "0 0 14px", fontSize: "var(--text-callout)", lineHeight: 1.58, color: INK }}>
          «Нектар преданности» Шрила Прабхупада составил как доступное изложение «Бхакти-расамрита-синдху», чтобы наука преданного служения стала понятна читателю наших дней. Текст приводится главами для последовательного чтения.
        </p>
        <div>
          <KeyVal k="Изложение и комментарии" v="А. Ч. Бхактиведанта Свами Шрила Прабхупада" />
          <KeyVal k="Издатель" v="The Bhaktivedanta Book Trust" />
          <KeyVal k="Первое издание" v="1970" />
          <KeyVal k="Язык этого издания" v="Русский" last />
        </div>
      </section>
    </div>
  );
}

/* ───────── Рецензии · данные (генерик для аудио-книг) ───────── */
type Endorsement = { text: string; name: string; role: string };
type ReviewsData = { intro: string; endorsements?: Endorsement[]; significance: string };

const BOOK_REVIEWS: Record<string, ReviewsData> = {
  "manah-siksa": {
    intro: "«Манах-шикша» — одиннадцать сокровенных стихов Шрилы Рагхунатхи даса Госвами, одного из шести Госвами Вриндавана, обращённых к собственному уму.",
    significance: "Сжатое руководство по внутренней дисциплине бхаджана: как обуздать ум, оставить мирские привязанности и сосредоточиться на служении Радхе и Кришне. Рагхунатха дас Госвами — образец отречения и сокровенной преданности.",
  },
  "siksastaka": {
    intro: "«Шикшаштака» — восемь стихов, единственное произведение, написанное Самим Гаурангой Махапрабху.",
    significance: "В этих восьми стихах сжата вся наука бхакти: слава святого имени, смирение ниже травинки, терпение и чистое желание любовного служения Кришне. С них начинается изучение учения Господа Чайтаньи.",
  },
  "bhakti-tattva-viveka": {
    intro: "«Бхакти-таттва-вивека» — трактат Шрилы Бхактивиноды Тхакура о различении истины в преданности.",
    significance: "Тхакур разбирает ступени веры и учит отличать чистое преданное служение от его внешних подобий — материально мотивированной религиозности. Инструмент честной самопроверки на духовном пути.",
  },
  "mukunda-mala-stotra": {
    intro: "«Мукунда-мала-стотра» — молитвы царя Кулашекхары, одного из альваров, преданных Южной Индии.",
    significance: "Царь, оставивший всё ради памятования о Господе, выражает суть предания себя: молитву о том, чтобы ум был всегда занят Мукундой. Образец того, что преданность выше любого мирского положения.",
  },
  "sanmodana-bhashya": {
    intro: "«Санмодана-бхашья» — комментарий Шрилы Бхактивиноды Тхакура к «Шикшаштаке» Гауранги Махапрабху.",
    significance: "Тхакур раскрывает глубинные смыслы восьми стихов Господа Чайтаньи, делая сжатое учение доступным практикующему. Незаменимое сопровождение к «Шикшаштаке».",
  },
  "bhaktyaloka": {
    intro: "«Бхактьялока» — серия эссе Шрилы Бхактивиноды Тхакура о препятствиях на пути преданности (анартхах).",
    significance: "Тхакур разбирает виды анартх — жадность, гнев, лицемерие и другие загрязнения сердца — и указывает путь очищения от них. Практическое руководство по внутренней гигиене бхакти.",
  },
  "prema-pradipa": {
    intro: "«Према-прадипа» («Светильник любви») — философская повесть Шрилы Бхактивиноды Тхакура.",
    significance: "Через беседы героев Тхакур излагает сиддханту гаудия-вайшнавов — от опровержения имперсонализма до науки чистой любви к Богу. Глубокая философия в живой повествовательной форме.",
  },
  "harinama-cintamani": {
    intro: "«Харинама-чинтамани» — наставления о святом имени в форме бесед Гауранги Махапрабху и Шрилы Харидаса Тхакура.",
    significance: "Классический разбор величия имени Кришны и десяти оскорблений (нама-апарадх), которых следует избегать при повторении. Настольный текст для каждого, кто серьёзно относится к джапе и санкиртане.",
  },
  "caitanya-siksamrta": {
    intro: "«Чайтанья-шикшамрита» — систематическое изложение учения Гауранги Махапрабху Шрилой Бхактивинодой Тхакуром.",
    significance: "Тхакур выстраивает учение Господа Чайтаньи в стройную систему — от основ дхармы до вершин чистой премы, в диалоге с мыслью своего времени. Один из ключевых трудов вайшнавского возрождения XIX века.",
  },
  "jagannatha-vallabha-nataka": {
    intro: "«Джаганнатха-валлабха-натака» — драма Шри Рамананды Рая, близкого спутника Гауранги Махапрабху.",
    significance: "Рамананда Рай, которого Сам Господь Чайтанья признал знатоком высших истин расы, изображает сокровенные игры Радхи и Кришны. К этому произведению обращался и Бхактивинода Тхакур в Пури.",
  },
  "sri-namamrita": {
    intro: "«Шри Намамрита» («Нектар святого имени») — тематическое собрание наставлений Шрилы Прабхупады о святом имени.",
    significance: "Составленная из книг, писем и бесед, она собирает в одном месте всё, что ачарья-основатель ИСККОН говорил о повторении имён Кришны — славу имени, способ и плоды повторения. Вдохновение для ежедневной джапы.",
  },
  "ray-of-vishnu": {
    intro: "«Луч Вишну» — биография Шрилы Бхактисиддханты Сарасвати Тхакура, духовного учителя Шрилы Прабхупады, написанная Рупа-виласой дасом.",
    significance: "Рассказ о шактьявеша-аватаре, основавшем Гаудия-матх и проповедовавшем в масштабах, невиданных со времён Господа Чайтаньи. Именно он вдохновил Прабхупаду нести сознание Кришны на Запад.",
  },
  "uroki-lyubvi": {
    intro: "«Уроки любви» — истории из жизни Шрилы Прабхупады, рассказанные его учеником Бхакти Вигьяной Госвами.",
    significance: "Слушая о качествах и поступках святого, мы приобщаемся к живущей в его сердце любви к Богу — этот принцип Шрилы Рупы Госвами лежит в основе книги. Тёплый, личный взгляд на личность ачарьи-основателя ИСККОН.",
  },
  "navadvipa-dhama-mahatmya": {
    intro: "«Навадвипа-дхама-махатмья» — описание славы Навадвипы, земли явления Гауранги Махапрабху, Шрилой Бхактивинодой Тхакуром.",
    significance: "Тхакур, вновь открывший место рождения Господа Чайтаньи, ведёт читателя по девяти островам Навадвипа-дхамы и раскрывает их сокровенное значение. Путеводитель по святой земле и приглашение к паломничеству.",
  },
  "the-beggar": {
    intro: "«Нищий» — серия медитаций и молитв Е.С. Бхакти Тиртхи Свами (Джона Фэйворса), старшего учителя ИСККОН.",
    significance: "В образе нищего, просящего лишь милости Господа, автор делится размышлениями о смирении, преодолении ложного эго и духовной устойчивости в болезни и трудностях. Книга рождена из глубокого личного молитвенного опыта.",
  },
  "vrindavane-bhajana": {
    intro: "«Вриндаване бхаджана» — поэтическое произведение Шрилы Прабхупады с переводом и комментариями Е.С. Джаяпатаки Свами.",
    significance: "Поэма передаёт настроение преданного, всецело укрывшегося у Господа. Комментарии Джаяпатаки Свами помогают глубже войти в молитвенное настроение ачарьи-основателя ИСККОН.",
  },
};

function GenericReviews({ data }: { data: ReviewsData }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 34, padding: "26px 20px 12px" }}>
      <section>
        <div className="t-kicker" style={{ color: GOLDT, marginBottom: 12 }}>{tx("Признание")}</div>
        <p style={{ margin: 0, fontSize: "var(--text-body)", lineHeight: 1.55, color: INK }}>{data.intro}</p>
      </section>
      {data.endorsements && data.endorsements.length > 0 && (
        <section>
          <SectionTitle>{tx("Отзывы")}</SectionTitle>
          <div>
            {data.endorsements.map((e, i) => (
              <Review key={i} text={e.text} name={e.name} role={e.role} last={i === data.endorsements!.length - 1} />
            ))}
          </div>
        </section>
      )}
      <section>
        <SectionTitle>{tx("Почему это важно")}</SectionTitle>
        <p style={{ margin: 0, fontSize: "var(--text-callout)", lineHeight: 1.58, color: INK2 }}>{data.significance}</p>
      </section>
    </div>
  );
}

/* ───────── Рецензии · Седьмой Госвами ───────── */
function SeventhGoswamiReviews() {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 34, padding: "26px 20px 12px" }}>
      <section>
        <div className="t-kicker" style={{ color: GOLDT, marginBottom: 12 }}>Признание</div>
        <p style={{ margin: 0, fontSize: "var(--text-body)", lineHeight: 1.55, color: INK }}>
          «Седьмой Госвами» — первая полная биография Шрилы Саччидананды Бхактивиноды Тхакура на английском языке; новое, дополненное издание выпущено Бхактиведанта Бук Траст.
        </p>
      </section>

      <section>
        <SectionTitle>Отзывы</SectionTitle>
        <div>
          <Review
            text="Рупа-виласа показывает Бхактивиноду Тхакура как вайшнавского учёного и преданного высочайшего уровня — и при этом книга читается на одном дыхании. Это издание стало выдающимся и непреходящим вкладом в вайшнавизм."
            name="Сатсварупа дас Госвами"
            role="Ученик и биограф Шрилы Прабхупады" />
          <Review
            text="Я не видел шестерых Госвами Вриндавана, но вас я считаю Седьмым Госвами."
            name="Шишир Кумар Гхош"
            role="Основатель и редактор газеты «Амрита Базар Патрика», XIX век"
            last />
        </div>
      </section>

      <section>
        <SectionTitle>Почему это важно</SectionTitle>
        <p style={{ margin: 0, fontSize: "var(--text-callout)", lineHeight: 1.58, color: INK2 }}>
          К XIX веку чистое учение Шри Чайтаньи в Индии было почти забыто и считалось религией нищих. Бхактивинода Тхакур практически в одиночку вернул поклонение Кришне в центр духовной жизни образованных людей и посеял семена его распространения по всему миру. Эта биография — о масштабе его служения и о корнях современного движения сознания Кришны.
        </p>
      </section>
    </div>
  );
}

/* ───────── Рецензии · НП ───────── */
function NodReviews() {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 34, padding: "26px 20px 12px" }}>
      <section>
        <div className="t-kicker" style={{ color: GOLDT, marginBottom: 12 }}>Признание</div>
        <p style={{ margin: 0, fontSize: "var(--text-body)", lineHeight: 1.55, color: INK }}>
          «Нектар преданности» опирается на высший авторитет гаудия-вайшнавской традиции в науке о бхакти — труд Шрилы Рупы Госвами, которому Сам Господь Чайтанья поручил раскрыть науку преданного служения.
        </p>
      </section>

      <section>
        <SectionTitle>Слово традиции</SectionTitle>
        <div>
          <Review
            text="Преданное служение Господу подобно безбрежному океану нектара. Тот, кто погрузится в него, обретёт высшее счастье и более не пожелает ничего иного."
            name="По «Бхакти-расамрита-синдху»"
            role="Замысел Рупы Госвами" />
          <Review
            text="Когда любовь к Богу, дремлющая в сердце, пробуждается, обусловленная душа возвращается к своей вечной природе — служению Кришне в чистой любви."
            name="По «Нектару преданности»"
            role="Суть книги"
            last />
        </div>
      </section>

      <section>
        <SectionTitle>Место в священной литературе</SectionTitle>
        <div>
          <DefRow
            term="Свод законов бхакти"
            desc="«Бхакти-расамрита-синдху» — главный трактат о науке преданного служения, систематизирующий бесчисленные наставления писаний о бхакти." />
          <DefRow
            term="Поручение Господа Чайтаньи"
            desc="Рупа Госвами по указанию Шри Кришна Чайтаньи Махапрабху изложил науку расы — вечных взаимоотношений души с Богом." />
          <DefRow
            term="Продолжение «Бхагавад-гиты»"
            desc="Если «Гита» призывает предаться Богу, «Нектар преданности» подробно учит, как это делать и к чему это ведёт."
            last />
        </div>
      </section>

      <section>
        <SectionTitle>Зачем читать</SectionTitle>
        <p style={{ margin: 0, fontSize: "var(--text-callout)", lineHeight: 1.58, color: INK2 }}>
          Для практикующего «Нектар преданности» — настольное руководство: как утвердиться в преданном служении, избежать оскорблений и постепенно развить вкус к святому имени и чистую любовь к Богу. Это карта пути от первого шага до высшей цели.
        </p>
      </section>

      <p style={{ margin: 0, fontSize: "var(--text-caption)", lineHeight: 1.5, color: INK3 }}>
        Цитаты приведены в изложении; полный текст с комментариями публикуется Bhaktivedanta Book Trust.
      </p>
    </div>
  );
}

/* ───────── Содержание (flat rows on white) ───────── */
/* ЗКН-Н092 · ЗДЕСЬ ЖИЛ ВТОРОЙ ПОСТРОИТЕЛЬ АДРЕСА СТИХА — И ОН ЛГАЛ.
 *
 * `versePathFor` решал, многочастная ли книга, проверкой `work !== "bg"`. Шифр
 * книги признаком иерархии не является: иерархических книг ПЯТЬ (ШБ · ЧЧ · ЧБ ·
 * ЧМ · Вишну-пурана), а плоских — восемнадцать. У плоской книги `division_id`
 * двухчастный («brs.7»), условие `dv.length >= 3` было ложно, и функция МОЛЧА
 * возвращала адрес КНИГИ вместо адреса стиха. Закладка честно сохраняла этот
 * адрес — и открывала обложку. В БГ работало, в семнадцати книгах нет.
 *
 * Построитель один: bookPath.ts (иерархия из BOOKS[work].hierarchical, ключ
 * главы плоской книги — divisions.number, невозможность построить = null, а не
 * подмена уровнем книги). Гейт check_n092 не даёт второму родиться снова. */

export interface ChapterRow { id: string; number: string; title_ru: string; title_en: string; source_url: string; verses: number; words?: number; prose?: number }

/* Возврат «К содержанию» из главы → подсветить и проскроллить к той главе, на
 * которой только что был (зеркало «К главе» из стиха). Находит ряд по data-chid,
 * прокручивает ближайший скролл-контейнер так, чтобы глава встала под шапку, и
 * коротко подсвечивает фон. flashId сбрасывается через onConsume после анимации. */
function focusContentsReturn(row: HTMLElement): void {
  if (!LIB || row.closest("[inert]") || document.querySelector(".lib-site .ln.open, .lib-site .gn.open")) return;
  // Явное «К содержанию»: восстановить фокус только когда уходящий лист его потерял.
  // Не перехватывать новый фокус, который посетитель уже поставил сам.
  const active = document.activeElement;
  if (!active || active === document.body || active === document.documentElement || !active.isConnected)
    row.querySelector<HTMLElement>("button")?.focus({ preventScroll: true });
}
function useChapterFlash(flashId: string | null | undefined, onConsume: (() => void) | undefined, listRef: React.RefObject<HTMLDivElement | null>): string | null {
  const [flashCh, setFlashCh] = useState<string | null>(null);
  useEffect(() => {
    if (!flashId) return;
    const node = listRef.current;
    if (!node) { onConsume?.(); return; }
    let sc: HTMLElement | null = node.parentElement;
    while (sc) { const oy = getComputedStyle(sc).overflowY; if (oy === "auto" || oy === "scroll") break; sc = sc.parentElement; }
    let r1 = 0, r2 = 0;
    r1 = requestAnimationFrame(() => {
      r2 = requestAnimationFrame(() => {
        const el = node.querySelector(`[data-chid="${(typeof window !== "undefined" && window.CSS && CSS.escape) ? CSS.escape(flashId) : flashId}"]`) as HTMLElement | null;
        if (el) {
          if (sc) {
            const top = sc.scrollTop + (el.getBoundingClientRect().top - sc.getBoundingClientRect().top) - 80;
            sc.scrollTo({ top: Math.max(0, top), behavior: "auto" });
          } else {
            el.scrollIntoView({ block: "center", behavior: "auto" });
          }
          focusContentsReturn(el);
          setFlashCh(flashId);
          setTimeout(() => setFlashCh((c) => (c === flashId ? null : c)), 1300);
        }
        onConsume?.();
      });
    });
    return () => { cancelAnimationFrame(r1); cancelAnimationFrame(r2); };
  }, [flashId]);
  return flashCh;
}

function Contents({ chapters, onOpenChapter, prose = false, tocError = false, onRetryToc, journalLink, flashId, onConsumeFlash }: { chapters: ChapterRow[] | null; onOpenChapter: (ch: ChapterRow) => void; prose?: boolean; tocError?: boolean; onRetryToc?: () => void; journalLink?: { href: string; label: string } | null; flashId?: string | null; onConsumeFlash?: () => void }) {
  const chCount = chapters ? chapters.filter((c) => { const n = Number(c.number); return n >= 1 && n <= 999; }).length : 0;
  const texts = LIB && !!chapters?.some((c) => isText(c.title_ru));
  const listRef = useRef<HTMLDivElement | null>(null);
  const flashCh = useChapterFlash(chapters ? flashId : null, onConsumeFlash, listRef);
  const single = !prose && !!chapters && chapters.length === 1;
  return (
    <div ref={listRef} style={{ padding: "24px 20px 12px" }}>
      {/* 27.12.2026: у книги из одних стихов («Нектар наставлений», «Шикшаштака») стояло «1 глава · 1 · Стихи» —
          глав в ней нет. Заголовок называет то, что внутри: число стихов. */}
      <SectionTitle>{chapters ? (prose ? `${chCount} ${texts ? plural(chCount, "текст", "текста", "текстов") : plural(chCount, "глава", "главы", "глав")}` : single ? `${chapters[0].verses} ${plural(chapters[0].verses, "стих", "стиха", "стихов")}` : `${LIB ? chCount : chapters.length} ${plural(LIB ? chCount : chapters.length, "глава", "главы", "глав")}`) : tx("Содержание")}</SectionTitle>
      {LIB && tocError && <LibraryLoadError message={tx("Не удалось загрузить оглавление.")} onRetry={onRetryToc} />}
      {!chapters && !tocError && <div style={{ fontSize: "var(--text-subhead)", color: INK2 }}>{tx("Загрузка оглавления…")}</div>}
      {chapters && (
        <ol style={{ margin: 0, padding: 0, listStyle: "none" }}>
          {chapters.map((c, i) => {
            const n = Number(c.number);
            const isProse = prose || !!c.prose;
            const showNum = !single && (!isProse || (n >= 1 && n <= 999));
            return (
              <li key={c.id} data-chid={c.id} style={{ position: "relative", background: flashCh === c.id ? "rgba(210,170,27,0.13)" : "transparent", borderRadius: 12, transition: "background 0.5s var(--ease-ios)", scrollMarginTop: 80 }}>
                <Pressable onClick={() => onOpenChapter(c)} style={{ display: "flex", alignItems: "center", gap: 16, padding: "14px 0" }}>
                  <span style={{ flexShrink: 0, width: 22, textAlign: "center", fontSize: "var(--text-subhead)", fontWeight: 700, fontVariantNumeric: "tabular-nums", color: GOLDT }}>{showNum ? c.number : ""}</span>
                  <span style={{ flex: 1, minWidth: 0 }}>
                    <span style={{ display: "block", fontSize: "var(--text-callout)", lineHeight: 1.3, fontWeight: 500, color: INK }}>{single ? tx("Читать с первого стиха") : c.title_ru}</span>
                    {!isProse && !single && <span style={{ display: "block", marginTop: 2, fontSize: "var(--text-footnote)", color: INK3 }}>{c.verses} {plural(c.verses, "стих", "стиха", "стихов")}</span>}
                  </span>
                  <span style={{ color: INK3 }}><ChevronIcon size={17} /></span>
                </Pressable>
                {i < chapters.length - 1 && <span aria-hidden style={{ position: "absolute", left: 38, right: 0, bottom: 0, height: 0.5, background: LINE }} />}
              </li>
            );
          })}
        </ol>
      )}
      {LIB && !!chapters?.length && journalLink && <div style={{ display: "flex", justifyContent: "center", marginTop: 16 }}><a className="rd-source-book" href={journalLink.href}>{journalLink.label}</a></div>}
    </div>
  );
}

/* ───────── Содержание (иерархия: лила/песнь → глава) ───────── */
interface CcToc { name: string; divisions: { id: string; slug: string; number: string; title_ru: string; chapters: { id: string; number: string; title_ru: string; verses: number; words?: number; prose?: number }[] }[] }
function CcContents({ work, libraryToc = null, libraryError = false, onRetryToc, onOpenChapter, flashId, onConsumeFlash }: { work: string; libraryToc?: CcToc | null; libraryError?: boolean; onRetryToc?: () => void; onOpenChapter: (ch: ChapterRow) => void; flashId?: string | null; onConsumeFlash?: () => void }) {
  const [localToc, setToc] = useState<CcToc | null>(null);
  const [localErr, setErr] = useState(false);
  const toc = LIB ? libraryToc : localToc, err = LIB ? libraryError : localErr;
  const [activeDiv, setActiveDiv] = useState<string>("");   // активная песнь/лила (id раздела)
  const [subTop, setSubTop] = useState(96);                  // sticky-офсет суб-табов = TopBar + Tier-1 табы
  const [flashCh, setFlashCh] = useState<string | null>(null);
  const flashConsumed = useRef<string | null>(null);
  const listRef = useRef<HTMLDivElement | null>(null);
  const subNavEl = useRef<HTMLElement | null>(null);
  const ready = useRef(false);                               // не сбрасывать прокрутку на первичной установке
  useEffect(() => {
    if (LIB) return;
    let live = true;
    setToc(null); setErr(false); ready.current = false;
    readingFetch(api(`/books/${work}/toc`))
      .then((r) => r.json())
      .then((d) => { if (live) { if (d?.divisions) { setToc(d as CcToc); setActiveDiv(d.divisions[0]?.id ?? ""); } else setErr(true); } })
      .catch(() => { if (live) setErr(true); });
    return () => { live = false; };
  }, [work]);
  useEffect(() => { if (LIB && toc) setActiveDiv(prev => toc.divisions.some(d => d.id === prev) ? prev : toc.divisions[0]?.id ?? ""); }, [toc]);
  // Замер: суб-табы липнут вплотную под Tier-1 табами (без шва, обе панели — одно стекло).
  useLayoutEffect(() => {
    const nav = document.querySelector('[data-book-tabs]') as HTMLElement | null;
    setSubTop(52 + (nav?.offsetHeight ?? 44));
  }, [toc]);
  // Смена песни/лилы → вернуть прокрутку к началу списка глав (под липкими табами), если ушли вниз.
  useEffect(() => {
    if (!ready.current) { if (activeDiv) ready.current = true; return; }
    const node = listRef.current; if (!node) return;
    let sc: HTMLElement | null = node.parentElement;
    while (sc) { const oy = getComputedStyle(sc).overflowY; if (oy === "auto" || oy === "scroll") break; sc = sc.parentElement; }
    requestAnimationFrame(() => {
      if (!listRef.current) return;
      const stickyBottom = subTop + (subNavEl.current?.offsetHeight ?? 42);
      const delta = listRef.current.getBoundingClientRect().top - stickyBottom;
      if (delta < -1) (sc ?? window).scrollBy({ top: delta, behavior: "auto" });
    });
  }, [activeDiv]);   // subTop стабилен после загрузки — намеренно не в зависимостях
  // «К содержанию» из главы → перейти в нужную песнь/лилу, проскроллить к этой главе и подсветить.
  useEffect(() => {
    if (!flashId) { flashConsumed.current = null; return; }
    if (!toc) return;
    if (flashConsumed.current === flashId) return;
    const dv = toc.divisions.find((d) => d.chapters.some((c) => c.id === flashId));
    if (!dv) { flashConsumed.current = flashId; onConsumeFlash?.(); return; }
    if (dv.id !== activeDiv) { setActiveDiv(dv.id); return; } // ждём ререндера с нужной песнью/лилой
    flashConsumed.current = flashId;
    const node = listRef.current;
    if (!node) { onConsumeFlash?.(); return; }
    let sc: HTMLElement | null = node.parentElement;
    while (sc) { const oy = getComputedStyle(sc).overflowY; if (oy === "auto" || oy === "scroll") break; sc = sc.parentElement; }
    let r1 = 0, r2 = 0;
    r1 = requestAnimationFrame(() => {
      r2 = requestAnimationFrame(() => {
        const el = node.querySelector(`[data-chid="${(typeof window !== "undefined" && window.CSS && CSS.escape) ? CSS.escape(flashId) : flashId}"]`) as HTMLElement | null;
        if (el) {
          if (sc) {
            const top = sc.scrollTop + (el.getBoundingClientRect().top - sc.getBoundingClientRect().top) - (subTop + (subNavEl.current?.offsetHeight ?? 42) + 12);
            sc.scrollTo({ top: Math.max(0, top), behavior: "auto" });
          } else { el.scrollIntoView({ block: "center", behavior: "auto" }); }
          focusContentsReturn(el);
          setFlashCh(flashId);
          setTimeout(() => setFlashCh((c) => (c === flashId ? null : c)), 1300);
        }
        onConsumeFlash?.();
      });
    });
    return () => { cancelAnimationFrame(r1); cancelAnimationFrame(r2); };
  }, [flashId, toc, activeDiv]);
  // На сайте считаем главы как в tools/library/compile.py. Вступительные разделы остаются в оглавлении.
  const rows = toc?.divisions.flatMap((d) => d.chapters) ?? [];
  const totalCh = LIB ? rows.filter((c) => /^\d+$/.test(c.number)).length || rows.length : rows.length;
  const partWord = work === "sb" ? tx("песней") : tx("части");
  const cur = toc?.divisions.find((d) => d.id === activeDiv) ?? null;
  return (
    <div style={{ paddingBottom: 12 }}>
      <div style={{ padding: "24px 20px 6px" }}>
        <SectionTitle>{toc ? `${toc.divisions.length} ${LIB ? (work === "sb" ? plural(toc.divisions.length, "песнь", "песни", "песней") : plural(toc.divisions.length, "часть", "части", "частей")) : partWord} · ${totalCh} ${plural(totalCh, "глава", "главы", "глав")}` : tx("Содержание")}</SectionTitle>
      </div>
      {!toc && !err && <div style={{ padding: "0 20px", fontSize: "var(--text-subhead)", color: INK2 }}>{tx("Загрузка оглавления…")}</div>}
      {LIB && err && <LibraryLoadError message={tx("Не удалось загрузить оглавление.")} onRetry={onRetryToc} />}
      {err && !LIB && <div style={{ padding: "0 20px", fontSize: "var(--text-subhead)", color: INK2 }}>{tx("Не удалось загрузить оглавление.")}</div>}
      {toc && toc.divisions.length > 1 && (
        <SectionSubTabs
          items={toc.divisions.map((d) => ({ id: d.id, label: d.title_ru || tx("Часть {0}", d.number) }))}
          active={activeDiv}
          onChange={setActiveDiv}
          top={subTop}
          navRef={(el) => { subNavEl.current = el; }}
        />
      )}
      {cur && (
        <div ref={listRef} style={{ padding: "10px 20px 0" }}>
          <ol style={{ margin: 0, padding: 0, listStyle: "none" }}>
            {cur.chapters.map((c, i) => (
              <li key={c.id} data-chid={c.id} style={{ position: "relative", background: flashCh === c.id ? "rgba(210,170,27,0.13)" : "transparent", borderRadius: 12, transition: "background 0.5s var(--ease-ios)", scrollMarginTop: 80 }}>
                <Pressable onClick={() => onOpenChapter({ id: c.id, number: c.number, title_ru: c.title_ru, title_en: "", source_url: "", verses: c.verses, words: c.words, prose: c.prose })} style={{ display: "flex", alignItems: "center", gap: 16, padding: "14px 0" }}>
                  <span style={{ flexShrink: 0, width: 22, textAlign: "center", fontSize: "var(--text-subhead)", fontWeight: 700, fontVariantNumeric: "tabular-nums", color: GOLDT }}>{/^\d+$/.test(c.number) || !LIB ? c.number : ""}</span>
                  <span style={{ flex: 1, minWidth: 0 }}>
                    <span style={{ display: "block", fontSize: "var(--text-callout)", lineHeight: 1.3, fontWeight: 500, color: INK }}>{c.title_ru && (LIB || !/глава/i.test(c.title_ru)) ? c.title_ru : chNo(c.number)}</span>
                    {!c.prose && <span style={{ display: "block", marginTop: 2, fontSize: "var(--text-footnote)", color: INK3 }}>{c.verses} {plural(c.verses, "стих", "стиха", "стихов")}</span>}
                  </span>
                  <span style={{ color: INK3 }}><ChevronIcon size={17} /></span>
                </Pressable>
                {i < cur.chapters.length - 1 && <span aria-hidden style={{ position: "absolute", left: 38, right: 0, bottom: 0, height: 0.5, background: LINE }} />}
              </li>
            ))}
          </ol>
          {BOOKS[work]?.soon && <p style={{ margin: "18px 0 0", fontSize: "var(--text-subhead)", color: INK2 }}>{BOOKS[work].soon}</p>}
        </div>
      )}
    </div>
  );
}

/* ───────── verse model ───────── */
export interface ChapterVerse {
  ref: string; label: string;
  devanagari: string | null; translit: string | null;
  tokens: { term: string; gloss: string | null }[];
  translation: string | null; purport: string | null;
  /** библиотека: пословный перевод и комментарий с разметкой издания */
  words?: string | null; blocks?: Block[]; extra?: Block[];
}

/* ───────── трекер чтения: глубина скролла + время (dwell) → noteProgress ─────────
 * Сверено с эталонными читалками: прогресс главы растёт по глубине прокрутки и
 * засчитывается лишь после порога активного чтения; простой/скрытая вкладка не идут
 * в зачёт. countScroll=false (ридер одного стиха) — глубину не учитываем, кладём floor. */
function useReadProgress(o: {
  work: string;
  enabled: boolean;
  idx: number;
  total: number;
  weight: number;
  totalWeight: number;
  getScrollEl: () => HTMLElement | null;
  floor?: number;
  minDwellMs?: number;
  countScroll?: boolean;
  savePos?: string;
  positionReady?: () => boolean;
  progressAllowed?: (node: HTMLElement) => boolean;
}): void {
  const { work, enabled, idx, total, weight, totalWeight } = o;
  const floor = o.floor ?? 0;
  const minDwell = o.minDwellMs ?? 5000;
  const countScroll = o.countScroll !== false;
  const savePos = o.savePos;
  const maxDepth = useRef(0);
  const curFrac = useRef(0);
  const lastSave = useRef(0);
  const activeMs = useRef(0);
  const lastStart = useRef(0);
  // держим живую ссылку на getScrollEl, чтобы не перезапускать эффект каждый рендер
  const getEl = useRef(o.getScrollEl);
  getEl.current = o.getScrollEl;
  const positionReady = useRef(o.positionReady);
  positionReady.current = o.positionReady;
  const progressAllowed = useRef(o.progressAllowed);
  progressAllowed.current = o.progressAllowed;

  useEffect(() => {
    if (typeof window === "undefined" || typeof document === "undefined") return;
    if (!enabled || idx <= 0 || total <= 0 || !work) return;
    maxDepth.current = 0;
    activeMs.current = 0;
    lastStart.current = Date.now();
    // дочитанность главы на старте сессии — чтобы посчитать пройденный за сессию объём (для скорости)
    const startFrac = (() => {
      const rr = getReading(work);
      const c = rr && rr.chapters ? rr.chapters[idx] : undefined;
      return c && typeof c.frac === "number" ? c.frac : 0;
    })();

    const measure = () => {
      const node = getEl.current();
      if (!node || (LIB && positionReady.current && !positionReady.current())) return false;
      const denom = node.scrollHeight - node.clientHeight;
      let d: number;
      if (denom > 4) d = node.scrollTop / denom;
      else if (node.scrollHeight > 240) d = 1; // помещается на экран и контент реально загружен → видно целиком
      else return false; // контент ещё не загрузился — не измеряем (иначе ложное «прочитано»)
      const cl = Math.min(1, Math.max(0, d));
      curFrac.current = cl;
      if (!LIB || !progressAllowed.current || progressAllowed.current(node)) maxDepth.current = Math.max(maxDepth.current, cl);
      return true;
    };

    const dwellNow = () => activeMs.current + (lastStart.current ? Date.now() - lastStart.current : 0);

    const report = () => {
      if (dwellNow() < minDwell) return;
      let depth = 0;
      if (countScroll) {
        measure();
        depth = maxDepth.current >= 0.9 ? 1 : maxDepth.current;
      }
      const frac = Math.max(floor, depth);
      if (frac <= 0) return;
      noteProgress({ work, idx, frac, weight, total, totalWeight });
    };

    let pendingPos: number | null = null, posTimer = 0, posWrittenAt = 0;
    const persistPos = (force = false) => {
      if (!savePos || !countScroll) return;
      const now = Date.now();
      if (LIB) {
        if (pendingPos === null) return;
        if (!force && now - posWrittenAt < 800) {
          if (!posTimer) posTimer = window.setTimeout(() => { posTimer = 0; persistPos(true); }, Math.max(0, 800 - (now - posWrittenAt)));
          return;
        }
        window.clearTimeout(posTimer); posTimer = 0;
        notePosition({ work, ref: savePos, frac: pendingPos });
        pendingPos = null; posWrittenAt = now; return;
      }
      if (!force && now - lastSave.current < 800) return;
      lastSave.current = now;
      notePosition({ work, ref: savePos, frac: curFrac.current });
    };

    const onScroll = () => {
      const valid = measure();
      if (LIB && valid && (positionReady.current?.() ?? true)) pendingPos = curFrac.current;
      report();
      persistPos();
    };
    const onPageHide = () => persistPos(true);
    const onVis = () => {
      if (document.visibilityState === "hidden") {
        if (lastStart.current) {
          activeMs.current += Date.now() - lastStart.current;
          lastStart.current = 0;
        }
        report();
        persistPos(true);
      } else if (!lastStart.current) {
        lastStart.current = Date.now();
      }
    };
    const onBlur = () => {
      if (lastStart.current) {
        activeMs.current += Date.now() - lastStart.current;
        lastStart.current = 0;
      }
      report();
      persistPos(true);
    };
    const onFocus = () => {
      if (!lastStart.current) lastStart.current = Date.now();
    };

    const node = getEl.current();
    if (node && countScroll) node.addEventListener("scroll", onScroll, { passive: true });
    document.addEventListener("visibilitychange", onVis);
    window.addEventListener("blur", onBlur);
    window.addEventListener("focus", onFocus);
    if (LIB) window.addEventListener("pagehide", onPageHide);
    // зафиксировать «прочитано» по истечении порога, даже если не скроллил (глава влезла на экран / floor)
    const t = window.setTimeout(report, minDwell + 60);

    return () => {
      window.clearTimeout(t);
      if (node && countScroll) node.removeEventListener("scroll", onScroll);
      document.removeEventListener("visibilitychange", onVis);
      window.removeEventListener("blur", onBlur);
      window.removeEventListener("focus", onFocus);
      if (LIB) window.removeEventListener("pagehide", onPageHide);
      persistPos(true);
      window.clearTimeout(posTimer); // сохранить точную позицию ухода
      report(); // финальная фиксация прогресса
      const sessMs = dwellNow();
      if (sessMs >= 3000) addReadingMs(sessMs); // дневные минуты — любое активное чтение (главы и стихи)
      // личная скорость чтения: время сессии × пройденный за неё объём (только по скроллу)
      if (countScroll && weight > 0) {
        const covered = Math.max(0, maxDepth.current - startFrac) * weight;
        if (covered >= 0.5 && sessMs >= 3000) noteReadingTime({ ms: sessMs, verses: covered });
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [work, enabled, idx, total, weight, totalWeight, floor, minDwell, countScroll, savePos]);
}

/* ───────── Глава ───────── */
// Временный сбой не выдаётся за отсутствие текста. Только веб-библиотека.
function LibraryLoadError({ message, onRetry, onChapter, chapterLabel = tx("К главе") }: { message: string; onRetry?: () => void; onChapter?: () => void; chapterLabel?: string }) {
  return <div style={{ textAlign: "center", padding: "40px 0" }}>
    <p role="alert" style={{ fontSize: "var(--text-subhead)", color: INK2 }}>{message}</p>
    {onRetry && <button type="button" onClick={onRetry} style={{ minHeight: 44, minWidth: 44, marginTop: 8, padding: "0 18px", borderRadius: 22, border: "1px solid var(--rd-line)", background: FILL, color: INK, cursor: "pointer", fontSize: "var(--text-subhead)" }}>{tx("Повторить загрузку")}</button>}
    {onChapter && <button type="button" onClick={onChapter} style={{ minHeight: 44, minWidth: 44, margin: "8px 4px 0", padding: "0 18px", borderRadius: 22, border: "1px solid var(--rd-line)", background: "transparent", color: INK, cursor: "pointer", fontSize: "var(--text-subhead)" }}>{chapterLabel}</button>}
  </div>;
}
function retryReaderFocus(el: HTMLElement | null) {
  const h = el?.querySelector<HTMLElement>("h1,h2") ?? el;
  if (h) { h.tabIndex = -1; h.focus({ preventScroll: true }); }
}
const validBlocks = (b: unknown): boolean => Array.isArray(b) && b.every(x => Array.isArray(x) && typeof x[0] === "string" && typeof x[1] === "string");
const validRows = (r: unknown): boolean => Array.isArray(r) && r.every(x => x && typeof x.ref === "string" && (x.translation == null || typeof x.translation === "string"));


type DirectVerseState = { phase: "loading" | "error" | "missing" | "unresolved"; div: string | null; chapter: string; verse: string; generation: number; pathname: string };
/* ───────── Глава ───────── */
function ChapterPage({ directTarget, directReload = 0, onRetryTarget, onChapterTarget, activeLayer = true, chapterBar, darkLibrary = false, Heading = "h1", splitReader = false, chapter, chapters, hierOrder, hierWeights, divisionInfo, bookTitle, work = "bg", hierarchical = false, onOpenVerse, onBack, onMenuAction, onQr, flash, scrollToVerse, onConsumeScroll, prevChapter, nextChapter, onOpenChapter, onToContents }: { directTarget?: DirectVerseState | null; directReload?: number; onRetryTarget?: () => void; onChapterTarget?: () => void; activeLayer?: boolean; chapterBar?: HTMLDivElement; darkLibrary?: boolean; Heading?: "h1" | "h2"; splitReader?: boolean; chapter: ChapterRow; chapters?: ChapterRow[] | null; hierOrder?: string[] | null; hierWeights?: number[] | null; divisionInfo?: { num: string; title: string; slug: string } | null; bookTitle: string; work?: string; hierarchical?: boolean; onOpenVerse: (ref: string) => void; onBack: () => void; onMenuAction: (id: string) => void; onQr: (url: string, data: QrData) => void; flash: (m: string) => void; scrollToVerse?: string | null; onConsumeScroll?: () => void; prevChapter?: ChapterRow | null; nextChapter?: ChapterRow | null; onOpenChapter?: (ch: ChapterRow) => void; onToContents?: (chId: string) => void }) {
  const [loadError, setLoadError] = useState(false);
  const [retry, setRetry] = useState(0);
  const usedRetry = useRef(0);
  const [verses, setVerses] = useState<ChapterVerse[] | null>(null);
  const [intro, setIntro] = useState<Block[] | null>(null);
  const [flashVref, setFlashVref] = useState<string | null>(null);
  const [collapsed, setCollapsed] = useState(false);
  const [menu, setMenu] = useState(false);
  // ЗКН-Н092: адрес главы строит тот же модуль, что и адрес стиха (bookPath.ts).
  const favHref = chapterPath(work, { divisionId: chapter.id, number: chapter.number });
  const { on: fav, toggle: toggleFav } = useFavorite(`chapter:${work}/${chapter.id || chapter.number}`, { t: chapter.title_ru, s: dots(chNo(chapter.number), bookTitle), h: favHref });
  const [printing, setPrinting] = useState(false);
  const moreRef = useRef<HTMLSpanElement>(null);
  const [whole, setWhole] = useState<ChapterVerse[] | null>(null);
  const printRef = useRef<HTMLDivElement>(null);
  const scrollElRef = useRef<HTMLDivElement>(null);
  const player = usePlayer();

  const chLabel = chapter.title_ru ? dots(chNo(chapter.number), chapter.title_ru) : chNo(chapter.number);
  const chRef = hierarchical ? chapter.id : String(chapter.number);
  // Метка раздела (Песнь N / Ади-лила и т.п.) — для шапки и героя.
  // Для ШБ: «Песнь 1: Творение». Для ЧЧ: «Ади-лила». Для плоских книг (БГ) — null.
  const divEyebrow = (() => {
    if (!hierarchical || !divisionInfo) return null;
    const t = (divisionInfo.title || "").trim();
    if (work === "sb") {
      // title из БД для ШБ — это уже «Песнь N» (или «Песнь N: Творение»). Не дублируем.
      if (/^(Песнь|Canto)/i.test(t)) return t;
      return t ? tx("Песнь {0}: {1}", divisionInfo.num, t) : tx("Песнь {0}", divisionInfo.num);
    }
    if (work === "cc") return t || ccLilaLabel(divisionInfo.slug);
    return t || null;
  })();
  const divShort = (() => {
    if (!hierarchical || !divisionInfo) return null;
    if (work === "sb") return tx("Песнь {0}", divisionInfo.num);
    if (work === "cc") return ccLilaLabel(divisionInfo.slug);
    return (divisionInfo.title || "").trim() || null;
  })();
  // позиция + вес главы (число стихов) для взвешенного процента
  const prog = useMemo(() => {
    if (hierarchical) {
      const i = hierOrder ? hierOrder.indexOf(chapter.id) : -1;
      const tw = hierWeights ? hierWeights.reduce((a, n) => a + (Number(n) || 0), 0) : 0;
      return { idx: i >= 0 ? i + 1 : 0, total: hierOrder ? hierOrder.length : 0, weight: hierWeights && i >= 0 ? Number(hierWeights[i]) || 0 : 0, totalWeight: tw };
    }
    const i = chapters ? chapters.findIndex((c) => String(c.number) === String(chapter.number)) : -1;
    const tw = chapters ? chapters.reduce((a, c) => a + (Number(c.verses) || 0), 0) : 0;
    return { idx: i >= 0 ? i + 1 : 0, total: chapters ? chapters.length : 0, weight: chapters && i >= 0 ? Number(chapters[i]?.verses) || 0 : 0, totalWeight: tw };
  }, [hierarchical, hierOrder, hierWeights, chapters, chapter.id, chapter.number]);

  // возобновление точно по месту: фиксируем сохранённое смещение при монтировании (до noteOpen)
  const resumeAnchor = useRef<{ ref: string; frac: number } | null>(null);
  const resumeSemantic = useRef<ChapterAnchor | null>(null);
  const resumeLanguage = useRef<{ ref: string | null; checked: boolean }>({ref:null,checked:false});
  const resumeEntry = useRef<ReturnType<typeof loadVerseChapterEntry>>(null);
  const captureEntry = useRef<() => void>(() => {});
  const chapterLayout = useRef<ChapterLayout | null>(null);
  const restoredRef = useRef(false);
  const resumeIdentity = useRef<string | null>(null), loadedIdentity = useRef<string | null>(null);
  if (resumeAnchor.current === null || (LIB && resumeIdentity.current !== chRef)) {
    const previous = LIB ? getReading(work) : null;
    const pos = getReadingPosition(work,chRef) ?? (previous?.ref === chRef && previous.kind === "chapter" && previous.posFrac === 0 ? 0 : null);
    resumeIdentity.current = chRef;
    restoredRef.current = false;
    resumeSemantic.current = loadChapterAnchor(work, chRef);
    resumeLanguage.current = {ref:null,checked:false};
    resumeEntry.current = LIB ? loadVerseChapterEntry(work, chRef, favHref) : null;
    resumeAnchor.current = pos != null ? { ref: chRef, frac: pos } : { ref: "", frac: 0 };
  }

  useEffect(() => {
    if (!printing) return;
    let cancelled = false;
    (async () => {
      const common = { onStatus: flash, fallback: () => { if (printRef.current) exportToPdf(printRef.current, { title: `${chapter.title_ru} · ${bookTitle}` }); } };
      if (hierarchical) {
        const lila = divShort ?? ccLilaLabel(chapter.id.split(".")[1] ?? "");
        await downloadServerPdf(
          `/pdf?kind=chapter&work=${encodeURIComponent(work)}&div=${encodeURIComponent(chapter.id)}`,
          `${bookTitle}. ${[lila, chNo(chapter.number)].filter(Boolean).join(". ")}.pdf`,
          common,
        );
      } else {
        await downloadServerPdf(
          `/pdf?kind=chapter&work=${encodeURIComponent(work)}&n=${encodeURIComponent(chapter.number)}`,
          `${bookTitle}. ${chNo(chapter.number) || chapter.title_ru}.pdf`,
          common,
        );
      }
      if (!cancelled) setPrinting(false);
    })();
    return () => { cancelled = true; };
  }, [printing, chapter.id, chapter.number, chapter.title_ru, work, hierarchical, bookTitle]);

  useEffect(() => {
    let live = true;
    loadedIdentity.current = null;
    setVerses(null); if (LIB) { setLoadError(false); setIntro(null); }
    if (scrollElRef.current) scrollElRef.current.scrollTop = 0;
    if (!LIB) recordRead({ work, ref: chRef, label: chLabel, href: favHref, kind: "chapter" });
    const readUrl = hierarchical
      ? api(`/books/${work}/division/${chapter.id}/read`)
      : api(`/books/${work}/chapters/${chapter.number}/read`);
    const reload = LIB && retry !== usedRetry.current; usedRetry.current = retry;
    readingFetch(readUrl, reload ? { cache: "reload" } : undefined)
      .then((r) => { if (LIB && !r.ok) throw new Error(String(r.status)); return r.json(); })
      .then((d) => { if (live) { if (LIB && d?.intro != null && !validBlocks(d.intro)) throw new Error("Invalid intro"); const rows = LIB ? confirmedChapterContents(d, work, chapter, hierarchical || (chapters?.length ?? 0) > 1).rows : (d.verses ?? []); loadedIdentity.current = rows.length ? chRef : null; setVerses(rows); setIntro(d.intro ?? null); } })
      .catch(() => { if (live) { if (LIB) setLoadError(true); else setVerses([]); } });
    return () => { live = false; };
  }, [chapter.id, chapter.number, work, hierarchical, retry, directReload]);

  const confirmedOpen = !LIB || (loadedIdentity.current === chRef && !!verses?.length);
  // Открытие (точка возобновления + регистрация главы) — отдельно, чтобы переустановиться,
  // когда подгрузится оглавление (prog обновится), не перезапуская загрузку стихов.
  useEffect(() => {
    if (LIB && (!activeLayer || !confirmedOpen)) return;
    noteOpen({ work, ref: chRef, label: chLabel, href: favHref, kind: "chapter", idx: prog.idx, total: prog.total, weight: prog.weight, totalWeight: prog.totalWeight });
  }, [work, chRef, chLabel, favHref, prog, activeLayer, confirmedOpen]);
  // A chapter mounted behind a verse is not a current reading event.
  useEffect(() => {
    if (LIB && activeLayer && confirmedOpen) recordRead({ work, ref: chRef, label: chLabel, href: favHref, kind: "chapter" });
  }, [activeLayer, work, chRef, confirmedOpen]);

  // Прогресс главы по скроллу + времени.
  useReadProgress({ work, enabled: (!LIB || (activeLayer && confirmedOpen)) && prog.idx > 0 && prog.total > 0, idx: prog.idx, total: prog.total, weight: prog.weight, totalWeight: prog.totalWeight, savePos: chRef, positionReady: () => activeLayer && restoredRef.current && loadedIdentity.current === chRef && !!verses?.length && chapterLayoutReady(scrollElRef.current, chapterLayout.current), progressAllowed: (node) => chapterProgressAllowed(node, chapterLayout.current), getScrollEl: () => scrollElRef.current });

  // Восстановить позицию после загрузки стихов (один раз, только для главы возобновления).
  useEffect(() => {
    if (verses === null || restoredRef.current || (LIB && (!activeLayer || loadedIdentity.current !== chRef || !Array.isArray(verses) || !verses.length))) return;
    if (LIB && !resumeLanguage.current.checked) {
      resumeLanguage.current.checked = true;
      const from = takeChapterLanguage(work, favHref);
      if (from && resumeAnchor.current?.ref !== chRef && !resumeSemantic.current && !resumeEntry.current) {
        const ref = verseIn(verses, verseSegOf(from));
        // Group → split is ambiguous; a single number may match its confirmed target group.
        resumeLanguage.current.ref = ref;
      }
    }
    if (scrollToVerse) { restoredRef.current = true; return; } // явный таргет «К главе» — не восстанавливаем сохранённую позицию
    const a = resumeAnchor.current;
    const semantic = LIB && resumeSemantic.current?.chapter === chRef ? resumeSemantic.current : null;
    const entry = resumeEntry.current;
    const handoff = LIB ? resumeLanguage.current.ref : null;
    if (!entry && !semantic && !handoff && (!a || a.ref !== chRef || a.frac <= (LIB ? 0 : 0.02))) { restoredRef.current = true; return; }
    let r1 = 0;
    let r2 = 0;
    r1 = requestAnimationFrame(() => {
      r2 = requestAnimationFrame(() => {
        const el = scrollElRef.current;
        if (el) {
          const denom = el.scrollHeight - el.clientHeight;
          const rev = handoff ? readingEdition(work) : null;
          if (!(entry && restoreVerseChapterEntry(el, entry)) && !(semantic && restoreChapterAnchor(el, semantic)) &&
              !(handoff && rev && restoreChapterAnchor(el, {chapter:chRef,rev,ref:handoff,within:0})) && denom > 4 && a?.ref === chRef) el.scrollTop = Math.min(denom, a.frac * denom);
        }
        restoredRef.current = true;
      });
    });
    return () => { cancelAnimationFrame(r1); cancelAnimationFrame(r2); };
  }, [verses, chRef, activeLayer]);
  useChapterReadingAnchor({ work, chapter: chRef, node: scrollElRef, loaded: activeLayer && loadedIdentity.current === chRef && !!verses?.length, restored: restoredRef, layout: chapterLayout });
  useVerseChapterEntryPosition({ work, chapter: chRef, href: favHref, node: scrollElRef, ready: activeLayer && loadedIdentity.current === chRef && !!verses?.length, restored: restoredRef, capture: captureEntry, layoutReady: () => chapterLayoutReady(scrollElRef.current, chapterLayout.current) });
  useBookSourceFocus("chapter", work, chRef, favHref, scrollElRef, activeLayer && confirmedOpen && !directTarget);

  // «К главе» из стиха → проскроллить к этому стиху в списке главы и коротко подсветить.
  // Работает во всех книгах со стихами (компонент один). Контейнер главы уже
  // смонтирован под читалкой, поэтому реагируем на смену scrollToVerse/verses.
  useEffect(() => {
    if (!scrollToVerse || !verses || (LIB && (!activeLayer || loadedIdentity.current !== chRef))) return;
    const cont = scrollElRef.current;
    if (!cont) { onConsumeScroll?.(); return; }
    let r1 = 0, r2 = 0;
    r1 = requestAnimationFrame(() => {
      r2 = requestAnimationFrame(() => {
        const el = cont.querySelector(`[data-vref="${(window.CSS && CSS.escape) ? CSS.escape(scrollToVerse) : scrollToVerse}"]`) as HTMLElement | null;
        if (el) {
          const top = cont.scrollTop + (el.getBoundingClientRect().top - cont.getBoundingClientRect().top) - 14;
          cont.scrollTo({ top: Math.max(0, top), behavior: "auto" });
          setFlashVref(scrollToVerse);
          setTimeout(() => setFlashVref((c) => (c === scrollToVerse ? null : c)), 1300);
        }
        restoredRef.current = true;
        onConsumeScroll?.();
      });
    });
    return () => { cancelAnimationFrame(r1); cancelAnimationFrame(r2); };
  }, [scrollToVerse, verses, activeLayer]);

  // ЗКН-Б011: ТЕКСТ ИДЁТ ЗА ЗВУКОМ ДО СТИХА.
  //
  // Два случая, оба ведут к одному стиху:
  //  • Дорожка несёт `ref` (ШБ: озвучка по-стиховая) — берём стих ПО КЛЮЧУ. Это точно:
  //    работает и в многоглавной книге, и на слитых стихах («ШБ 1.10.9-10»).
  //  • Книга из ОДНОГО раздела (Ишопанишад, Брахма-самхита) — `ref` у дорожки нет,
  //    но трек N = стих N по порядку, берём по индексу.
  // Раньше был только второй случай — и текст стоял мёртво, пока звук шёл по главе.
  const lastAudioIdxRef = useRef<string | null>(null);
  useEffect(() => {
    if (!player.active || player.book !== work || !verses || verses.length === 0) return;
    const tref = player.track?.ref ?? null;
    const single = !!chapters && chapters.length === 1;
    const cov = player.track?.covers ?? (tref ? [tref] : []);
    const v = cov.length ? verses.find((x) => cov.some((c) => sameRef(c, x.ref))) : (single ? verses[player.index] : undefined);
    if (!v) return;
    const key = v.ref;
    if (lastAudioIdxRef.current === key) return;
    lastAudioIdxRef.current = key;
    const cont = scrollElRef.current;
    if (!cont) return;
    const raf = requestAnimationFrame(() => {
      const el = cont.querySelector(`[data-vref="${(window.CSS && CSS.escape) ? CSS.escape(v.ref) : v.ref}"]`) as HTMLElement | null;
      if (el) {
        const top = cont.scrollTop + (el.getBoundingClientRect().top - cont.getBoundingClientRect().top) - 14;
        cont.scrollTo({ top: Math.max(0, top), behavior: "smooth" });
        setFlashVref(v.ref);
        setTimeout(() => setFlashVref((c) => (c === v.ref ? null : c)), 1300);
      }
    });
    return () => cancelAnimationFrame(raf);
  }, [player.active, player.book, player.index, player.track, verses, chapters, work]);

  const anyDemo = !!verses && verses.some((v) => !v.translation && DEMO_VERSES[v.ref]?.translation);

  const shareChapter = async () => {
    const label = dots(chNo(chapter.number), chapter.title_ru);
    const shareUrl = url(favHref);
    if (LIB) { await shareLibraryLink({ title: `${label} · ${bookTitle}`, text: `${label} — ${bookTitle}`, url: shareUrl }, moreRef.current?.querySelector("button") ?? null, flash); return; }
    try {
      if (typeof navigator !== "undefined" && (navigator as Navigator).share) {
        await (navigator as Navigator).share({ title: `${label} · ${bookTitle}`, text: `${label} — ${bookTitle}`, url: shareUrl });
        return;
      }
    } catch { /* cancelled */ }
    try { await navigator.clipboard.writeText(shareUrl); flash(tx("Ссылка скопирована")); }
    catch { flash(shareUrl); }
  };

  const nextBar = (
    (onToContents || prevChapter || nextChapter) && (
        <nav className={LIB ? "rd-next" : undefined} style={LIB ? undefined : { flexShrink: 0, display: "flex", alignItems: "center", justifyContent: "space-between", padding: "8px 10px calc(8px + env(safe-area-inset-bottom))", background: PAPER, borderTop: `0.5px solid ${LINE}` }}>
          <NavAction arrow="prev" disabled={!prevChapter} onClick={() => { if (prevChapter) { if (LIB) captureEntry.current(); onOpenChapter?.(prevChapter); } }}>{tx("Назад#глава")}</NavAction>
          <NavAction onClick={() => { if (LIB) captureEntry.current(); onToContents?.(chapter.id); }}>{tx("К содержанию")}</NavAction>
          <NavAction arrow="next" disabled={!nextChapter} onClick={() => { if (nextChapter) { if (LIB) captureEntry.current(); onOpenChapter?.(nextChapter); } }}>{tx("Вперёд#глава")}</NavAction>
        </nav>
      )
  );

  const header = (
    <header style={chapterBar ? undefined : { flexShrink: 0, height: 56, display: "flex", alignItems: "center", gap: 4, padding: "0 6px", background: PAPER, borderBottom: `0.5px solid ${collapsed ? LINE : "transparent"}`, transition: "border-color .2s", zIndex: 2 }}>
        <NavBtn ariaLabel={tx("Назад")} onClick={() => { if (LIB) captureEntry.current(); onBack(); }}><BackIcon size={22} /></NavBtn>
        {chapterBar ? (
          <div className="lib-chapter-title"><button type="button" aria-label={chapter.title_ru} onClick={() => { if (scrollElRef.current) scrollElRef.current.scrollTop = 0; }}>{chNo(chapter.number) || renderTitle(chapter.title_ru)}</button></div>
        ) : darkLibrary ? (
          <div className="rd-chapter-source" style={{ color: INK }}>
            {collapsed && <div style={{ fontSize: "var(--text-subhead)" }}>{renderTitle(chapter.title_ru)}</div>}
            <div style={{ color: INK2 }}>
              <span style={{ fontSize: "var(--text-caption2)" }}>{chNo(chapter.number)}{divShort ? ` · ${divShort}` : ""}</span>
              <a style={{ fontSize: "var(--text-caption2)" }} href={bookPath(work)} data-lib-book-source="" onClick={e => goBookSource(e, "chapter", work, chRef, favHref, captureEntry.current)}>{bookTitle}</a>
            </div>
          </div>
        ) : (
          <div style={{ flex: 1, minWidth: 0, textAlign: "left", paddingLeft: 4, opacity: collapsed ? 1 : 0, transform: collapsed ? "none" : "translateY(3px)", transition: "opacity .2s, transform .2s" }}>
            <div style={{ fontSize: "var(--text-subhead)", fontWeight: 700, letterSpacing: "-0.01em", color: INK, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{renderTitle(chapter.title_ru)}</div>
            <div style={{ fontSize: "var(--text-caption2)", color: INK2, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{chNo(chapter.number)}{divShort ? ` · ${divShort}` : ""} · {bookTitle}</div>
          </div>
        )}
        {!directTarget && <><NavBtn ariaLabel={tx("В избранное")} onClick={() => toggleFav(flash)} togglePressed={LIB ? fav : undefined} size={36}><span style={{ display: "inline-flex", color: fav ? (LIB ? GOLDT : "#FF3B30") : INK }}><HeartIcon size={18} filled={fav} /></span></NavBtn>
        {(!LIB || AUDIO_WORKS[work]) && <NavBtn ariaLabel={tx("Слушать")} onClick={async () => {
          if (!AUDIO_WORKS[work]) { flash(tx("Аудиокнига — скоро")); return; }
          const div = hierarchical ? chapter.id.split(".")[1] : undefined;
          const n = Number(chapter.number) || 1;
          // ШБ: озвучка приезжает песнь за песнью — на неозвученной главе честно «скоро»,
          // а не молча чужая дорожка (ЗКН-Б007).
          if (work === "sb" && div && !(await sbChapterHasAudio(div, n))) { flash(tx("Озвучка этой главы — скоро")); return; }
          player.playChapter(work, n, "plain", div);
        }} size={36}><HeadphonesIcon size={18} /></NavBtn>}
        <span ref={moreRef} style={{ display: "inline-flex" }}><NavBtn ariaLabel={tx("Ещё")} onClick={() => setMenu(true)} size={36}><MoreIcon size={16} /></NavBtn></span></>}
      </header>
  );

  return (
    <div className="rd-page rd-chapter" style={{ background: PAPER, ...(splitReader ? { left: 0, right: "auto", width: 380, maxWidth: 380, margin: 0 } : {}) }}>
      {chapterBar ? createPortal(header, chapterBar) : header}

      <div data-read-scroll="" data-verse-chapter={LIB ? chRef : undefined} ref={scrollElRef} onScroll={(e) => setCollapsed((e.target as HTMLDivElement).scrollTop > 56)}
        style={{ flex: 1, overflowY: "auto", overscrollBehavior: "contain", WebkitOverflowScrolling: "touch" }}>
        {directTarget ? <div style={{ margin: "0 auto", padding: "16px 22px", textAlign: "center" }}>
          <Heading tabIndex={-1} style={{ margin: "18px 0 12px", color: INK, fontSize: "var(--text-title2)" }}>{tx("Стих {0}", directTarget.verse)}</Heading>
          {directTarget.phase === "loading" ? <p role="status" style={{ color: INK2, margin: "40px 0" }}>{tx("Загрузка стиха…")}</p> :
            <LibraryLoadError message={tx(directTarget.phase === "missing" ? "Этот стих не найден в доступном оглавлении главы." : directTarget.phase === "unresolved" ? "Не удалось распознать адрес стиха." : "Не удалось загрузить стих.")} onRetry={directTarget.phase === "error" ? () => { retryReaderFocus(scrollElRef.current); onRetryTarget?.(); } : undefined} onChapter={onChapterTarget} />}
        </div> : <><div style={{ margin: "0 auto", padding: "16px 22px calc(40px + env(safe-area-inset-bottom) + var(--player-extra))" }}>
          <div style={{ textAlign: "center", marginBottom: 2 }}>
            <div className="t-kicker" style={{ color: GOLDT, marginBottom: 12 }}>{chNo(chapter.number)}{divEyebrow ? ` · ${divEyebrow}` : ""}</div>
            <Heading style={{ margin: 0, fontSize: "var(--text-display)", lineHeight: 1.1, fontWeight: 800, letterSpacing: "-0.025em", color: INK }}>{renderTitle(chapter.title_ru)}</Heading>
            {chapterBar && <div className="rd-chapter-book"><a className="rd-source-book" href={bookPath(work)} data-lib-book-source="" onClick={e => goBookSource(e, "chapter", work, chRef, favHref, captureEntry.current)}>{bookTitle}</a></div>}
            <div style={{ marginTop: 10, fontSize: "var(--text-footnote)", color: INK2 }}>{(LIB && chapter.verses) || (verses?.length ?? chapter.verses)} {plural((LIB && chapter.verses) || (verses?.length ?? chapter.verses), "стих", "стиха", "стихов")}</div>
          </div>
          <Ornament />

          {LIB && loadError && <LibraryLoadError message={tx("Не удалось загрузить главу.")} onRetry={() => { retryReaderFocus(scrollElRef.current); setLoadError(false); setRetry(x => x + 1); }} />}
          {!verses && !loadError && <div style={{ textAlign: "center", color: INK2, padding: "40px 0", fontSize: "var(--text-subhead)" }}>{tx("Загрузка главы…")}</div>}
          {verses && verses.length === 0 && <div style={{ textAlign: "center", color: INK2, padding: "40px 0", fontSize: "var(--text-subhead)" }}>{tx("В этой главе пока нет стихов.")}</div>}

          {intro && <div className="rd-intro"><Blocks list={intro} /></div>}
          {verses && verses.length > 0 && (
            <ol style={{ margin: 0, padding: 0, listStyle: "none" }}>
              {verses.map((v, i) => {
                const tr = v.translation || DEMO_VERSES[v.ref]?.translation || null;
                const isDemo = !v.translation && !!DEMO_VERSES[v.ref]?.translation;
                return (
                  <li key={v.ref} data-vref={v.ref} style={{ position: "relative", background: flashVref === v.ref ? "rgba(210,170,27,0.13)" : "transparent", borderRadius: 12, transition: "background 0.5s var(--ease-ios)", scrollMarginTop: 14 }}>
                    <Pressable onClick={() => { if (LIB) captureEntry.current(); onOpenVerse(v.ref); }} style={{ display: "flex", alignItems: "center", gap: 12, padding: "16px 0" }}>
                      <span style={{ flex: 1, minWidth: 0 }}>
                        <span className="t-kicker" style={{ display: "block", color: GOLDT, marginBottom: 5 }}>{v.label}{isDemo && <DemoBadge />}</span>
                        <span style={{ display: "block", fontSize: "var(--text-body)", lineHeight: 1.5, color: tr ? INK : INK2, fontStyle: tr ? "normal" : "italic", fontFamily: tr ? undefined : "var(--font-scripture)" }}>
                          {tr ?? tx("перевод готовится")}
                        </span>
                      </span>
                      <span style={{ color: INK3, alignSelf: "center" }}><ChevronIcon size={17} /></span>
                    </Pressable>
                    {i < verses.length - 1 && <span aria-hidden style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: 0.5, background: LINE }} />}
                  </li>
                );
              })}
            </ol>
          )}

          {anyDemo && (
            <p style={{ marginTop: 20, fontSize: "var(--text-caption)", lineHeight: 1.5, color: INK3 }}>
              {tx("Перевод, помеченный «демо», — демонстрационный текст прототипа; он будет заменён лицензированным текстом издания. Откройте стих, чтобы увидеть санскрит, транслитерацию, пословный перевод и комментарий.")}
            </p>
          )}
          <div style={{ marginTop: 14 }}><NotesAtSource kind="chapter" refId={`chapter:${work}/${chapter.id || chapter.number}`} accent={GOLD} /></div>
        </div>
        {LIB && nextBar}</>}
      </div>
      {!LIB && nextBar}

      <BookMenuSheet open={menu && !directTarget} onClose={() => setMenu(false)} withNote onSelect={(id) => {
        setMenu(false);
        if (id === "note") {
          requestNote({
            kind: "chapter",
            ref: `chapter:${work}/${chapter.id || chapter.number}`,
            title: chapter.title_ru,
            subtitle: dots(chNo(chapter.number), bookTitle),
            href: favHref,
          });
          return;
        }
        if (id === "share") { void shareChapter(); return; }
        if (id === "pdf") {
          if (verses && verses.length) {
            if (LIB) fetch(apiFull(`/books/${work}/division/${chapter.id}/read`)).then((r) => r.json()).then((d) => { setWhole(d.verses ?? null); setPrinting(true); }).catch(() => flash(tx("Не удалось сформировать PDF")));
            else setPrinting(true);
          } else flash(tx("Глава ещё загружается…"));
          return;
        }
        if (id === "qr") {
          onQr(url(favHref), {
            kind: "chapter",
            bookTitle,
            chapterNumber: chapter.number,
            chapterTitle: chapter.title_ru,
          });
          return;
        }
        onMenuAction(id);
      }} anchorRef={moreRef} />
      {printing && verses && (
        <div ref={printRef} aria-hidden style={{ position: "fixed", left: -10000, top: 0, width: 760 }}>
          <ChapterPrint chapter={chapter} verses={whole ?? verses} intro={intro} />
        </div>
      )}
    </div>
  );
}
type LayerKey = "deva" | "translit" | "ww" | "commentary";
function LayerRow({ label, on, onToggle }: { label: string; on: boolean; onToggle: () => void }) {
  return (
    <button onClick={onToggle} style={{ display: "flex", width: "100%", alignItems: "center", justifyContent: "space-between", padding: "11px 0", background: "none", border: "none", cursor: "pointer", fontFamily: "var(--font-text)", fontSize: "var(--text-callout)", color: INK, WebkitTapHighlightColor: "transparent" }}>
      <span>{label}</span>
      <span aria-hidden style={{ position: "relative", width: 42, height: 26, borderRadius: 999, background: on ? GOLD : "var(--rd-line, rgba(0,0,0,0.12))", transition: "background .2s", flexShrink: 0 }}>
        <span style={{ position: "absolute", top: 3, left: on ? 19 : 3, width: 20, height: 20, borderRadius: "50%", background: "#fff", transition: "left .2s", boxShadow: "0 1px 3px rgba(0,0,0,.25)" }} />
      </span>
    </button>
  );
}
function LayerLabel({ children }: { children: ReactNode }) {
  return <div className="t-kicker2" style={{ display: "flex", alignItems: "center", gap: 10, margin: "0 0 12px", color: INK2, breakAfter: "avoid" }}><span style={{ width: 18, height: 1.5, background: GOLD, borderRadius: 999, flexShrink: 0 }} />{children}</div>;
}

/* Метка «Комментарий» — в том же стиле, что и «Перевод» (LayerLabel). */
function CommentaryLabel({ demo }: { demo?: boolean }) {
  return <LayerLabel>{tx("Комментарий")}{demo && <DemoBadge />}</LayerLabel>;
}
function DemoBadge() {
  return <span style={{ marginLeft: 8, padding: "1px 7px", borderRadius: 999, background: FILL, color: INK2, fontSize: "var(--text-caption2)", fontWeight: 700, letterSpacing: "var(--ls-caption2)", verticalAlign: "middle" }}>{tx("демо")}</span>;
}

interface VerseToken { term: string; gloss: string | null; }
interface VerseDetail {
  ref: string; label: string; uvaca: string | null; division?: string | null;
  // ЗКН-Н092: divisions.number раздела стиха — ключ главы ПЛОСКОЙ книги для адреса.
  // Приходит с самим стихом, поэтому адрес не зависит от догрузки оглавления.
  division_number?: string | null;
  devanagari: string | null; translit: string | null;
  tokens: VerseToken[]; translation: string | null; purport: string | null;
  source_url: string | null; prev: string | null; next: string | null;
  words?: string | null; blocks?: Block[]; extra?: Block[];
}

/* ───────── PDF-вёрстка (стих / глава / книга) — наш дизайн на бумаге ───────── */

// Метки лил ЧЧ для имён файлов и заголовков PDF.
const CC_LILA_LABEL: Record<string, string> = { adi: tx("Ади-лила"), madhya: tx("Мадхья-лила"), antya: tx("Антья-лила") };
function ccLilaLabel(slug: string): string { return CC_LILA_LABEL[slug] ?? slug; }

// Разбиваем оригинальный стих (деванагари/бенгали) на поэтические строки по дандам,
// если в данных переносов нет: одинарная данда «।» — конец полустишия; группа
// «॥ N ॥» — конец стиха (перенос только если дальше ещё есть текст, т.е. диапазон).
// Идемпотентно: если \n уже есть (как у БГ), строку не трогаем.
/* номер стиха «॥ २ ॥» и знак конца строки не отрываются друг от друга при переносе */
const verseEnd = (s: string) => s.replace(/॥\s*([०-९-]+)\s*॥/g, "॥\u00a0$1\u00a0॥").replace(/ ([।॥])/g, "\u00a0$1");
function scriptLines(s: string | null | undefined): string {
  if (!s) return "";
  if (s.includes("\n")) return s;
  let out = s.replace(/\s*।\s*/g, " ।\n");
  out = out.replace(/॥[^॥]*॥(?=\s*\S)/g, (m) => m + "\n");
  return out.replace(/\s+$/g, "");
}

function resolveVerse(v: ChapterVerse) {
  const demo = LIB ? undefined : DEMO_VERSES[v.ref];
  return {
    label: v.label,
    deva: v.devanagari || demo?.devanagari || null,
    translit: v.translit || demo?.translit || null,
    tokens: (v.tokens && v.tokens.length ? v.tokens : demo?.tokens) ?? [],
    translation: v.translation || demo?.translation || null,
    purport: v.purport || demo?.purport || null,
  };
}

export function VerseBody({ v }: { v: ChapterVerse }) {
  const r = resolveVerse(v);
  const hasWW = r.tokens.length > 0 || !!v.words;
  const hasCommentary = !!r.purport || !!v.blocks?.length;
  return (
    <div style={{ marginBottom: 34 }}>
      <div data-pdf-block>
      <div className="t-kicker" style={{ color: GOLDT, textAlign: "center", marginBottom: 12 }}>{r.label}</div>
      {r.deva && (
        <div style={{ fontFamily: "var(--font-deva)", fontSize: "var(--text-title3)", lineHeight: 1.6, textAlign: "center", color: INK, whiteSpace: "pre-line", marginBottom: r.translit ? 16 : 22 }}>{verseEnd(scriptLines(r.deva))}</div>
      )}
      {r.translit && (
        <div style={{ marginBottom: 16 }}>
          {r.translit.split("\n").map((ln, i) => (
            <div key={i} style={{ ...SCRIPTURE_VOICE, fontSize: "var(--text-subhead)", lineHeight: 1.45, letterSpacing: "-0.01em", textAlign: "center", textWrap: "balance", color: INK2, marginTop: i === 0 ? 0 : 7 }}>{ln}</div>
          ))}
        </div>
      )}
      {(r.deva || r.translit) && <Ornament />}
      </div>
      {hasWW && (
        <section style={{ marginBottom: 30 }}>
          <LayerLabel>{tx("Пословный перевод")}</LayerLabel>
          <p style={{ margin: 0, fontSize: "var(--text-subhead)", lineHeight: 1.95, color: INK2 }}>
            {v.words ? <Rich html={v.words} /> : r.tokens.map((t, i) => (
              <span key={i}>
                <span style={{ ...SCRIPTURE_VOICE, color: INK }}>{t.term}</span>
                {t.gloss ? ` — ${t.gloss}` : ""}{i < r.tokens.length - 1 ? "; " : "."}
              </span>
            ))}
          </p>
        </section>
      )}
      {v.extra && <section style={{ marginBottom: 30 }}><Blocks list={v.extra} /></section>}
      <section data-pdf-block data-empty={r.translation ? undefined : ""} style={{ marginBottom: hasCommentary ? 30 : 0 }}>
        <LayerLabel>{tx("Перевод")}</LayerLabel>
        {r.translation ? (
          <div style={{ paddingLeft: 18, borderLeft: `2px solid ${GOLD}` }}>
            <p style={{ margin: 0, fontSize: "var(--text-title3)", lineHeight: 1.5, fontWeight: 500, letterSpacing: "-0.01em", color: INK }}>{renderTerms(r.translation)}</p>
          </div>
        ) : (
          <div style={{ paddingLeft: 18, borderLeft: `2px solid ${LINE}` }}>
            <p style={{ margin: 0, fontSize: "var(--text-subhead)", lineHeight: 1.5, color: INK2 }}>{tx("Перевод этого стиха готовится.")}</p>
          </div>
        )}
      </section>
      {hasCommentary && (
        <section>
          <CommentaryLabel />
          <div style={{ fontSize: "var(--text-body)", lineHeight: 1.8, color: INK }}>
            {v.blocks?.length ? <Blocks list={v.blocks} /> : <PurportBody text={r.purport!} />}
          </div>
        </section>
      )}
    </div>
  );
}

export function ChapterPrint({ chapter, verses, newPage, intro }: { chapter: ChapterRow; verses: ChapterVerse[]; newPage?: boolean; intro?: Block[] | null }) {
  return (
    <div style={newPage ? { breakBefore: "page" } : undefined}>
      <div data-pdf-block style={{ textAlign: "center", margin: "0 0 8px" }}>
        <div style={{ fontSize: "var(--text-caption)", fontWeight: 700, letterSpacing: "2px", textTransform: "uppercase", color: GOLDT, marginBottom: 12 }}>{chNo(chapter.number)}</div>
        <h2 style={{ margin: 0, fontSize: "var(--text-title1)", lineHeight: 1.1, fontWeight: 800, letterSpacing: "-0.025em", color: INK }}>{renderTitle(chapter.title_ru)}</h2>
        <div style={{ marginTop: 8, fontSize: "var(--text-footnote)", color: INK2 }}>{verses.length} {plural(verses.length, "стих", "стиха", "стихов")}</div>
        <Ornament />
      </div>
      {!!intro?.length && <div style={{ marginBottom: 34, color: INK }}><Blocks list={intro} /></div>}
      {verses.length === 0
        ? <p style={{ textAlign: "center", color: INK2, fontSize: "var(--text-subhead)" }}>{tx("Стихи этой главы готовятся.")}</p>
        : verses.map((v) => <VerseBody key={v.ref} v={v} />)}
    </div>
  );
}

export function BookPrint({ book, chapters, versesByCh }: { book: BookData; chapters: ChapterRow[]; versesByCh: Record<string, ChapterVerse[]> }) {
  return (
    <div>
      {/* cover / title page */}
      <div data-pdf-block style={{ textAlign: "center", breakAfter: "page", paddingTop: "30mm" }}>
        <img src="/iskcon-one-love-mark.svg" alt="ISKCON ONE LOVE" style={{ width: "30mm", height: "auto", display: "block", margin: "0 auto" }} />
        <div style={{ width: "54mm", margin: "9mm auto 0", borderTop: `1px solid ${GOLD}`, position: "relative" }}>
          <span style={{ position: "absolute", top: "-8pt", left: "50%", transform: "translateX(-50%)", background: "#fff", padding: "0 6px", color: GOLD, fontSize: "9pt" }}>◆</span>
        </div>
        <h1 style={{ margin: "16mm 0 0", fontSize: 40, lineHeight: 1.06, fontWeight: 800, letterSpacing: "-0.02em", color: INK }}>{renderTitle(book.titleLine1)}</h1>
        {book.titleLine2 && <div style={{ marginTop: 4, fontSize: "var(--text-title1)", fontWeight: 600, letterSpacing: "-0.01em", color: INK }}>{renderTitle(book.titleLine2)}</div>}
        <div style={{ marginTop: "7mm", fontSize: 12.5, letterSpacing: "3px", textTransform: "uppercase", color: INK2 }}>{tx("Полное издание с комментариями")}</div>
        <p style={{ margin: "20mm auto 0", maxWidth: 430, fontSize: 14.5, lineHeight: 1.55, color: INK2 }}>{book.author}</p>
      </div>
      {/* table of contents */}
      <div data-pdf-block style={{ margin: "8px 0 4px" }}>
        <LayerLabel>{tx("Содержание")}</LayerLabel>
        <ol style={{ margin: 0, padding: 0, listStyle: "none" }}>
          {chapters.map((c) => (
            <li key={c.id} style={{ display: "flex", alignItems: "baseline", gap: 12, padding: "7px 0", borderBottom: `0.5px solid ${LINE}` }}>
              <span style={{ width: 22, flexShrink: 0, textAlign: "center", fontSize: "var(--text-subhead)", fontWeight: 700, color: GOLDT }}>{c.number}</span>
              <span style={{ flex: 1, fontSize: "var(--text-callout)", color: INK }}>{c.title_ru}</span>
              <span style={{ fontSize: "var(--text-footnote)", color: INK3 }}>{c.verses} {plural(c.verses, "стих", "стиха", "стихов")}</span>
            </li>
          ))}
        </ol>
      </div>
      {/* chapters with all verses, each from a new page */}
      {chapters.map((c) => (
        <ChapterPrint key={c.id} chapter={c} verses={versesByCh[c.number] ?? []} newPage />
      ))}
    </div>
  );
}

// Печать одной лилы ЧЧ (Ади / Мадхья / Антья) — отдельный PDF на лилу.
// Главы внутри лилы нумеруются уникально, но ключуем по c.id (надёжно).
export function LilaPrint({ book, lilaLabel, range, chapters, versesByCh, bare }: { book: BookData; lilaLabel: string; range?: string; chapters: ChapterRow[]; versesByCh: Record<string, ChapterVerse[]>; bare?: boolean }) {
  const fullTitle = bookFullTitle(book);
  return (
    <div>
      {!bare && (
        <>
          {/* cover / title page */}
          <div data-pdf-block style={{ textAlign: "center", breakAfter: "page", paddingTop: "30mm" }}>
            <img src="/iskcon-one-love-mark.svg" alt="ISKCON ONE LOVE" style={{ width: "30mm", height: "auto", display: "block", margin: "0 auto" }} />
            <div style={{ width: "54mm", margin: "9mm auto 0", borderTop: `1px solid ${GOLD}`, position: "relative" }}>
              <span style={{ position: "absolute", top: "-8pt", left: "50%", transform: "translateX(-50%)", background: "#fff", padding: "0 6px", color: GOLD, fontSize: "9pt" }}>◆</span>
            </div>
            <h1 style={{ margin: "16mm 0 0", fontSize: 38, lineHeight: 1.08, fontWeight: 800, letterSpacing: "-0.02em", color: INK }}>{fullTitle}</h1>
            <div style={{ marginTop: "8mm", fontSize: 14, fontWeight: 700, letterSpacing: "3px", textTransform: "uppercase", color: GOLDT }}>{lilaLabel}</div>
            {range && <div style={{ marginTop: "3mm", fontSize: 12.5, color: INK2 }}>{range}</div>}
            <p style={{ margin: "20mm auto 0", maxWidth: 430, fontSize: 14.5, lineHeight: 1.55, color: INK2 }}>{book.author}</p>
          </div>
          {/* table of contents (this lila) */}
          <div data-pdf-block style={{ margin: "8px 0 4px" }}>
            <LayerLabel>{lilaLabel}{tx(" · содержание")}</LayerLabel>
            <ol style={{ margin: 0, padding: 0, listStyle: "none" }}>
              {chapters.map((c) => (
                <li key={c.id} style={{ display: "flex", alignItems: "baseline", gap: 12, padding: "7px 0", borderBottom: `0.5px solid ${LINE}` }}>
                  <span style={{ width: 22, flexShrink: 0, textAlign: "center", fontSize: "var(--text-subhead)", fontWeight: 700, color: GOLDT }}>{c.number}</span>
                  <span style={{ flex: 1, fontSize: "var(--text-callout)", color: INK }}>{c.title_ru}</span>
                  <span style={{ fontSize: "var(--text-footnote)", color: INK3 }}>{c.verses} {plural(c.verses, "стих", "стиха", "стихов")}</span>
                </li>
              ))}
            </ol>
          </div>
        </>
      )}
      {/* chapters with all verses, each from a new page */}
      {chapters.map((c, i) => (
        <ChapterPrint key={c.id} chapter={c} verses={versesByCh[c.id] ?? []} newPage={!(bare && i === 0)} />
      ))}
    </div>
  );
}

// Печать прозовой книги целиком (напр. «Нектар преданности»): титульная
// страница + содержание + главы прозы (каждая с новой страницы). Книго-
// независима — данные из BookData + переданные главы/абзацы.
export function ProsePrint({ book, chapters, parasByCh }: { book: BookData; chapters: ChapterRow[]; parasByCh: Record<string, ProsePara[]> }) {
  return (
    <div>
      {/* title page */}
      <div data-pdf-block style={{ textAlign: "center", breakAfter: "page", paddingTop: "30mm" }}>
        <img src="/iskcon-one-love-mark.svg" alt="ISKCON ONE LOVE" style={{ width: "30mm", height: "auto", display: "block", margin: "0 auto" }} />
        <div style={{ width: "54mm", margin: "9mm auto 0", borderTop: `1px solid ${GOLD}`, position: "relative" }}>
          <span style={{ position: "absolute", top: "-8pt", left: "50%", transform: "translateX(-50%)", background: "#fff", padding: "0 6px", color: GOLD, fontSize: "9pt" }}>◆</span>
        </div>
        <h1 style={{ margin: "16mm 0 0", fontSize: 40, lineHeight: 1.06, fontWeight: 800, letterSpacing: "-0.02em", color: INK }}>{renderTitle(book.titleLine1)}</h1>
        {book.titleLine2 && <div style={{ marginTop: 4, fontSize: "var(--text-title1)", fontWeight: 600, letterSpacing: "-0.01em", color: INK }}>{renderTitle(book.titleLine2)}</div>}
        <div style={{ marginTop: "7mm", fontSize: 12.5, letterSpacing: "3px", textTransform: "uppercase", color: INK2 }}>{book.tagline}</div>
        <p style={{ margin: "20mm auto 0", maxWidth: 430, fontSize: 14.5, lineHeight: 1.55, color: INK2 }}>{book.author}</p>
      </div>
      {/* table of contents */}
      <div data-pdf-block style={{ margin: "8px 0 4px" }}>
        <LayerLabel>{tx("Содержание")}</LayerLabel>
        <ol style={{ margin: 0, padding: 0, listStyle: "none" }}>
          {chapters.map((c) => {
            const num = Number(c.number);
            const showNum = Number.isFinite(num) && num >= 1;
            return (
              <li key={c.id} style={{ display: "flex", alignItems: "baseline", gap: 12, padding: "7px 0", borderBottom: `0.5px solid ${LINE}` }}>
                <span style={{ width: 22, flexShrink: 0, textAlign: "center", fontSize: "var(--text-subhead)", fontWeight: 700, color: GOLDT }}>{showNum ? c.number : "◆"}</span>
                <span style={{ flex: 1, fontSize: "var(--text-subhead)", color: INK }}>{c.title_ru}</span>
              </li>
            );
          })}
        </ol>
      </div>
      {/* chapters of flowing prose, each from a new page */}
      {chapters.map((c) => {
        const num = Number(c.number);
        const showNum = Number.isFinite(num) && num >= 1;
        const paras = parasByCh[c.number] ?? [];
        return (
          <div key={c.id} style={{ breakBefore: "page" }}>
            <div data-pdf-block style={{ textAlign: "center", margin: "0 0 8px" }}>
              {showNum && !isText(c.title_ru) && <div className="t-kicker" style={{ color: GOLDT, marginBottom: 12 }}>{chNo(c.number)}</div>}
              <h2 style={{ margin: 0, fontSize: "var(--text-title1)", lineHeight: 1.1, fontWeight: 800, letterSpacing: "-0.025em", color: INK }}>{c.title_ru}</h2>
              <Ornament />
            </div>
            {paras.length === 0
              ? <p style={{ textAlign: "center", color: INK2, fontSize: "var(--text-subhead)" }}>{tx("Текст этой главы готовится.")}</p>
              : <div style={{ color: INK }}>{paras.map((p, i) => <ProseBlock key={p.ref || i} text={p.translation ?? ""} fontSize={17} lineHeight={1.8} color={INK} top={i === 0 ? 0 : 14} />)}</div>}
          </div>
        );
      })}
    </div>
  );
}

/* Печать ОДНОЙ прозовой главы (поглавный PDF «Нектара»): заголовок + абзацы. */
export function ProseChapterPrint({ chapter, paras, blocks }: { chapter: ChapterRow; paras: ProsePara[]; blocks?: Block[] | null }) {
  const num = Number(chapter.number);
  const showNum = Number.isFinite(num) && num >= 1;
  return (
    <div style={{ color: INK }}>
      <div data-pdf-block style={{ textAlign: "center", margin: "0 0 8px" }}>
        {showNum && !isText(chapter.title_ru) && <div className="t-kicker" style={{ color: GOLDT, marginBottom: 12 }}>{chNo(chapter.number)}</div>}
        <h2 style={{ margin: 0, fontSize: "var(--text-title1)", lineHeight: 1.1, fontWeight: 800, letterSpacing: "-0.025em", color: INK }}>{renderTitle(chapter.title_ru)}</h2>
        <Ornament />
      </div>
      {blocks?.length ? <Blocks list={blocks} /> : paras.length === 0
        ? <p style={{ textAlign: "center", color: INK2, fontSize: "var(--text-subhead)" }}>{tx("Текст этой главы готовится.")}</p>
        : <div>{paras.map((p, i) => <ProseBlock key={p.ref || i} text={p.translation ?? ""} fontSize={17} lineHeight={1.8} color={INK} top={i === 0 ? 0 : 14} />)}</div>}
    </div>
  );
}

function NavAction({ arrow, disabled, onClick, children }: { arrow?: "prev" | "next"; disabled?: boolean; onClick: () => void; children: ReactNode }) {
  const [pressed, setPressed] = useState(false);
  const off = () => setPressed(false);
  return (
    <button type="button" data-reader-next={LIB && arrow === "next" ? "" : undefined} disabled={disabled} onClick={onClick}
      onPointerDown={() => { if (!disabled) setPressed(true); }} onPointerUp={off} onPointerLeave={off} onPointerCancel={off}
      style={{ display: "inline-flex", alignItems: "center", justifyContent: "center", gap: 5, height: 40, padding: LIB ? "0 8px" : "0 14px", whiteSpace: "nowrap", borderRadius: 12, border: "none", cursor: disabled ? "default" : "pointer", background: !disabled && pressed ? FILL : "transparent", color: disabled ? INK3 : INK, opacity: disabled ? .45 : 1, fontSize: "var(--text-subhead)", fontWeight: 600, fontFamily: "var(--font-text)", transition: "background .12s", WebkitTapHighlightColor: "transparent" }}>
      {arrow === "prev" && <BackIcon size={18} />}
      {children}
      {arrow === "next" && <span style={{ display: "inline-flex", transform: "scaleX(-1)" }}><BackIcon size={18} /></span>}
    </button>
  );
}

/* ───────── Прозовый ридер главы (Нектар преданности и др. prose-книги) ───────── */
export interface ProsePara { ref: string; translation: string | null }

/**
 * Вычленяет нумерованный список «1) 2) 3) …» внутри прозового абзаца (стиль BBT:
 * перечни идут одной строкой). Возвращает вступление, пункты и хвостовую прозу
 * (текст после списка) — или null, если настоящего списка нет.
 *
 * — Берётся только МОНОТОННАЯ цепочка 1,2,3,… → случайные «30)» внутри скобочных
 *   пояснений («…шудры — 30).») не дробят текст и остаются в пункте.
 * — Запятые-перечень (короткие фрагменты «…плодов, 2)…»): концевые запятые
 *   снимаются, а проза после перечня выносится в отдельный абзац (outro).
 * — Точка-перечень (полные предложения «…обуви. 2)…»): пункты сохраняются целиком.
 */
function splitEnumerated(text: string): { intro: string; items: string[]; outro: string } | null {
  const re = /(\d{1,3})\)\.?/g;
  const marks: { num: number; start: number; end: number }[] = [];
  let m: RegExpExecArray | null;
  while ((m = re.exec(text)) !== null) {
    // маркер пункта стоит в начале строки или сразу после пробела (граница фразы);
    // «(1)» в скобках не считается — перед цифрой не пробел.
    if (m.index !== 0 && text[m.index - 1] !== " ") continue;
    marks.push({ num: parseInt(m[1], 10), start: m.index, end: re.lastIndex });
  }
  const chain: { num: number; start: number; end: number }[] = [];
  let expect = 1;
  for (const mk of marks) if (mk.num === expect) { chain.push(mk); expect++; }
  if (chain.length < 2) return null; // не список — обычный абзац
  const intro = text.slice(0, chain[0].start).trim();
  const commaCnt = chain.slice(1).filter((mk) => text[mk.start - 2] === ",").length;
  const commaSeries = commaCnt >= Math.ceil((chain.length - 1) / 2);
  const raw: string[] = [];
  for (let i = 0; i < chain.length - 1; i++) raw.push(text.slice(chain[i].end, chain[i + 1].start));
  let lastRaw = text.slice(chain[chain.length - 1].end);
  let outro = "";
  if (commaSeries) {
    const md = lastRaw.match(/\.\s/); // конец перечня — первая «. » → дальше обычная проза
    if (md && md.index !== undefined) { outro = lastRaw.slice(md.index + 1).trim(); lastRaw = lastRaw.slice(0, md.index + 1); }
  }
  raw.push(lastRaw);
  const items = raw.map((s) => (commaSeries ? s.replace(/\s*[.,;]\s*$/, "") : s).trim()).filter(Boolean);
  if (items.length < 2) return null;
  return { intro, items, outro };
}

/** Прозовый абзац: обычный текст или, если внутри нумерованный перечень, — список с висячим отступом. */
function ProseBlock({ text, fontSize, lineHeight, color, top }: { text: string; fontSize: number; lineHeight: number; color: string; top: number }) {
  const en = text ? splitEnumerated(text) : null;
  if (!en) {
    return <p style={{ margin: 0, marginTop: top, fontSize, lineHeight, color, letterSpacing: "-0.003em" }}>{renderTerms(text)}</p>;
  }
  return (
    <div style={{ marginTop: top }}>
      {en.intro && <p style={{ margin: 0, fontSize, lineHeight, color, letterSpacing: "-0.003em" }}>{renderTerms(en.intro)}</p>}
      <ol style={{ listStyle: "none", margin: en.intro ? "14px 0 0" : 0, padding: 0 }}>
        {en.items.map((it, k) => (
          <li key={k} style={{ display: "flex", gap: 14, marginTop: k === 0 ? 0 : 11, alignItems: "baseline" }}>
            <span style={{ flexShrink: 0, minWidth: "1.7em", textAlign: "right", fontSize: fontSize - 1.5, fontWeight: 700, color: GOLDT, fontVariantNumeric: "tabular-nums", lineHeight }}>{k + 1}.</span>
            <span style={{ flex: 1, fontSize, lineHeight, color, letterSpacing: "-0.003em" }}>{renderTerms(it)}</span>
          </li>
        ))}
      </ol>
      {en.outro && <p style={{ margin: "14px 0 0", fontSize, lineHeight, color, letterSpacing: "-0.003em" }}>{renderTerms(en.outro)}</p>}
    </div>
  );
}
function ProseChapterPage({ activeLayer = true, chapterBar, Heading = "h1", splitReader = false, chapter, chapters, bookTitle, work = "brs", onBack, onMenuAction, onQr, flash, onOpenChapter, onToContents }: { activeLayer?: boolean; chapterBar?: HTMLDivElement; Heading?: "h1" | "h2"; splitReader?: boolean; chapter: ChapterRow; chapters: ChapterRow[] | null; bookTitle: string; work?: string; onBack: () => void; onMenuAction: (id: string) => void; onQr: (url: string, data: QrData) => void; flash: (m: string) => void; onOpenChapter: (ch: ChapterRow) => void; onToContents: (chId: string) => void }) {
  const [loadError, setLoadError] = useState(false);
  const [retry, setRetry] = useState(0);
  const usedRetry = useRef(0);
  const [paras, setParas] = useState<ProsePara[] | null>(null);
  const [blocks, setBlocks] = useState<Block[] | null>(null);
  const [collapsed, setCollapsed] = useState(false);
  const [menu, setMenu] = useState(false);
  const { on: fav, toggle: toggleFav } = useFavorite(`chapter:${work}/${chapter.id || chapter.number}`, { t: chapter.title_ru, s: dots(chNo(chapter.number), bookTitle), h: chapterPath(work, { divisionId: chapter.id, number: chapter.number }) });
  const moreRef = useRef<HTMLSpanElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const proseLoadedIdentity = useRef<string | null>(null);
  const printRef = useRef<HTMLDivElement>(null);
  const player = usePlayer();
  const [printing, setPrinting] = useState(false);

  const n = Number(chapter.number);
  const numbered = n >= 1 && n <= 999;
  const prHref = numbered || LIB ? chapterPath(work, { divisionId: chapter.id, number: chapter.number }) : bookPath(work);
  const prLabel = chapter.title_ru || (numbered ? chNo(chapter.number) : bookTitle);
  const prog = useMemo(() => {
    const i = chapters ? chapters.findIndex((c) => c.id === chapter.id) : -1;
    const tw = chapters ? chapters.reduce((a, c) => a + (Number(c.verses) || 0), 0) : 0;
    return { idx: i >= 0 ? i + 1 : 0, total: chapters ? chapters.length : 0, weight: chapters && i >= 0 ? Number(chapters[i]?.verses) || 0 : 0, totalWeight: tw };
  }, [chapters, chapter.id]);

  useEffect(() => {
    let live = true;
    proseLoadedIdentity.current = null;
    setParas(null); if (LIB) setLoadError(false);
    if (scrollRef.current) scrollRef.current.scrollTop = 0;
    if (!LIB) recordRead({ work, ref: chapter.id, label: prLabel, href: prHref, kind: "prose" });
    setBlocks(null);
    const reload = LIB && retry !== usedRetry.current; usedRetry.current = retry;
    readingFetch(api(LIB ? `/books/${work}/division/${chapter.id}/read` : `/books/${work}/chapters/${encodeURIComponent(chapter.number)}/read`), reload ? { cache: "reload" } : undefined)
      .then((r) => { if (LIB && !r.ok) throw new Error(String(r.status)); return r.json(); })
      .then((d) => {
        if (!live) return;
        if (LIB && (d?.id !== chapter.id || String(d?.number) !== String(chapter.number) || !(d.blocks != null ? validBlocks(d.blocks) : validRows(d.verses)))) throw new Error("Invalid prose");
        proseLoadedIdentity.current = (Array.isArray(d.blocks) && d.blocks.length > 0) || (Array.isArray(d.verses) && d.verses.length > 0) ? chapter.id : null;
        if (d.blocks) { setBlocks(d.blocks); setParas(LIB && !d.blocks.length ? [] : [{ ref: chapter.id, translation: null }]); return; }
        setParas((d.verses ?? []).map((v: ProsePara) => ({ ref: v.ref, translation: v.translation })));
      })
      .catch(() => { if (live) { if (LIB) setLoadError(true); else setParas([]); } });
    return () => { live = false; };
  }, [chapter.id, chapter.number, work, retry]);

  const confirmedProse = !LIB || (proseLoadedIdentity.current === chapter.id && !!paras?.length && (!blocks || !!blocks.length));
  useEffect(() => {
    if (LIB && (!activeLayer || !confirmedProse)) return;
    noteOpen({ work, ref: chapter.id, label: prLabel, href: prHref, kind: "prose", idx: prog.idx, total: prog.total, weight: prog.weight, totalWeight: prog.totalWeight });
  }, [work, chapter.id, prLabel, prHref, prog, activeLayer, confirmedProse]);
  useEffect(() => {
    if (LIB && activeLayer && confirmedProse) recordRead({ work, ref: chapter.id, label: prLabel, href: prHref, kind: "prose" });
  }, [activeLayer, work, chapter.id, confirmedProse]);

  // Поглавный PDF прозы: нумерованные главы — серверный рендер (как БГ),
  // ненумерованные разделы и сбой сервера — клиентская печать скрытого блока.
  useEffect(() => {
    if (!printing) return;
    let cancelled = false;
    (async () => {
      const fallback = () => { if (printRef.current) exportToPdf(printRef.current, { title: `${chapter.title_ru} · ${bookTitle}` }); };
      if (numbered) await downloadServerPdf(`/pdf?kind=chapter&work=${encodeURIComponent(work)}&n=${encodeURIComponent(chapter.number)}`, `${bookTitle}. ${chNo(chapter.number) || chapter.title_ru}.pdf`, { onStatus: flash, fallback });
      else fallback();
      if (!cancelled) setPrinting(false);
    })();
    return () => { cancelled = true; };
  }, [printing, chapter.id, chapter.number, chapter.title_ru, work, numbered, bookTitle]);

  const resumeAnchor = useRef<{ ref: string; frac: number } | null>(null);
  const resumeEntry = useRef<ReturnType<typeof loadProseEntry>>(null);
  const captureEntry = useRef<() => void>(() => {});
  const restoredRef = useRef(false), proseResumeIdentity = useRef<string | null>(null);
  if (resumeAnchor.current === null || (LIB && proseResumeIdentity.current !== chapter.id)) {
    const pos = getReadingPosition(work,chapter.id);
    proseResumeIdentity.current = chapter.id;
    resumeEntry.current = LIB ? loadProseEntry(work, chapter.id, prHref) : null;
    restoredRef.current = false;
    resumeAnchor.current = pos != null ? { ref: chapter.id, frac: pos } : { ref: "", frac: 0 };
  }

  useReadProgress({ work, enabled: (!LIB || (activeLayer && confirmedProse)) && prog.idx > 0 && prog.total > 0, idx: prog.idx, total: prog.total, weight: prog.weight, totalWeight: prog.totalWeight, savePos: chapter.id, positionReady: () => activeLayer && restoredRef.current && proseLoadedIdentity.current === chapter.id && !!paras?.length && (!blocks || !!blocks.length), getScrollEl: () => scrollRef.current });

  useEffect(() => {
    if (paras === null || restoredRef.current || (LIB && (!activeLayer || proseLoadedIdentity.current !== chapter.id || !paras.length || (blocks && !blocks.length)))) return;
    const a = resumeAnchor.current;
    const entry = resumeEntry.current;
    if (!entry && (!a || a.ref !== chapter.id || a.frac <= (LIB ? 0 : 0.02))) { restoredRef.current = true; return; }
    let r1 = 0;
    let r2 = 0;
    r1 = requestAnimationFrame(() => {
      r2 = requestAnimationFrame(() => {
        const el = scrollRef.current;
        if (el) {
          if (!(LIB && entry && restoreProseEntry(el, entry)) && a?.ref === chapter.id) {
            const denom = el.scrollHeight - el.clientHeight;
            if (denom > 4) el.scrollTop = Math.min(denom, a.frac * denom);
          }
        }
        restoredRef.current = true;
      });
    });
    return () => { cancelAnimationFrame(r1); cancelAnimationFrame(r2); };
  }, [paras, chapter.id, activeLayer]);
  useProseEntryPosition({ work, chapter: chapter.id, href: prHref, node: scrollRef, ready: activeLayer && proseLoadedIdentity.current === chapter.id && !!paras?.length && (!blocks || !!blocks.length), restored: restoredRef, capture: captureEntry });
  useBookSourceFocus("prose", work, chapter.id, prHref, scrollRef, activeLayer && confirmedProse);

  const idx = chapters ? chapters.findIndex((c) => c.id === chapter.id) : -1;
  const prev = chapters && idx > 0 ? chapters[idx - 1] : null;
  const next = chapters && idx >= 0 && idx < chapters.length - 1 ? chapters[idx + 1] : null;

  const shareChapter = async () => {
    const shareUrl = url(chapterPath(work, { divisionId: chapter.id, number: chapter.number }));
    if (LIB) { await shareLibraryLink({ title: `${chapter.title_ru} · ${bookTitle}`, text: `${chapter.title_ru} — ${bookTitle}`, url: shareUrl }, moreRef.current?.querySelector("button") ?? null, flash); return; }
    try {
      if (typeof navigator !== "undefined" && (navigator as Navigator).share) {
        await (navigator as Navigator).share({ title: `${chapter.title_ru} · ${bookTitle}`, text: `${chapter.title_ru} — ${bookTitle}`, url: shareUrl });
        return;
      }
    } catch { /* cancelled */ }
    try { await navigator.clipboard.writeText(shareUrl); flash(tx("Ссылка скопирована")); }
    catch { flash(shareUrl); }
  };

  const nextBar = (
    <nav className={LIB ? "rd-next" : undefined} style={LIB ? undefined : { flexShrink: 0, display: "flex", alignItems: "center", justifyContent: "space-between", padding: "8px 10px calc(8px + env(safe-area-inset-bottom))", background: PAPER, borderTop: `0.5px solid ${LINE}` }}>
        <NavAction arrow="prev" disabled={!prev} onClick={() => { if (prev) { if (LIB) captureEntry.current(); onOpenChapter(prev); } }}>{tx("Назад#глава")}</NavAction>
        <NavAction onClick={() => { if (LIB) captureEntry.current(); onToContents(chapter.id); }}>{tx("К содержанию")}</NavAction>
        <NavAction arrow="next" disabled={!next} onClick={() => { if (next) { if (LIB) captureEntry.current(); onOpenChapter(next); } }}>{tx("Вперёд#глава")}</NavAction>
      </nav>
  );

  const header = (
    <header style={chapterBar ? undefined : { flexShrink: 0, height: 56, display: "flex", alignItems: "center", gap: 4, padding: "0 6px", background: PAPER, borderBottom: `0.5px solid ${collapsed ? LINE : "transparent"}`, transition: "border-color .2s", zIndex: 2 }}>
        <NavBtn ariaLabel={tx("Назад")} onClick={() => { if (LIB) captureEntry.current(); onBack(); }}><BackIcon size={22} /></NavBtn>
        {chapterBar ? (
          <div className="lib-chapter-title"><button type="button" aria-label={chapter.title_ru} onClick={() => { if (scrollRef.current) scrollRef.current.scrollTop = 0; }}>{chNo(chapter.number) || renderTitle(chapter.title_ru)}</button></div>
        ) : <div style={{ flex: 1, minWidth: 0, textAlign: "center", opacity: collapsed ? 1 : 0, transform: collapsed ? "none" : "translateY(3px)", transition: "opacity .2s, transform .2s" }}>
          <div style={{ fontSize: "var(--text-subhead)", fontWeight: 700, letterSpacing: "-0.01em", color: INK, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", padding: "0 4px" }}>{renderTitle(chapter.title_ru)}</div>
          <div style={{ fontSize: "var(--text-caption2)", color: INK2 }}>{numbered && !isText(chapter.title_ru) ? chNo(chapter.number) + " · " : ""}{bookTitle}</div>
        </div>}
        <NavBtn ariaLabel={tx("В избранное")} onClick={() => toggleFav(flash)} togglePressed={LIB ? fav : undefined} size={36}><span style={{ display: "inline-flex", color: fav ? (LIB ? GOLDT : "#FF3B30") : INK }}><HeartIcon size={18} filled={fav} /></span></NavBtn>
        {(!LIB || (AUDIO_WORKS[work] && numbered)) && <NavBtn ariaLabel={tx("Слушать")} onClick={() => { if (!AUDIO_WORKS[work]) { flash(tx("Аудиокнига — скоро")); return; } const n = Number(chapter.number); player.playChapter(work, Number.isFinite(n) && n >= 1 ? n : 1, "plain"); }} size={36}><HeadphonesIcon size={18} /></NavBtn>}
        <span ref={moreRef} style={{ display: "inline-flex" }}><NavBtn ariaLabel={tx("Ещё")} onClick={() => setMenu(true)} size={36}><MoreIcon size={16} /></NavBtn></span>
      </header>
  );

  return (
    <div className="rd-page rd-chapter" style={{ background: PAPER, ...(splitReader ? { left: 0, right: "auto", width: 380, maxWidth: 380, margin: 0 } : {}) }}>
      {chapterBar ? createPortal(header, chapterBar) : header}

      <div data-read-scroll="" data-prose-chapter={LIB ? chapter.id : undefined} ref={scrollRef} onScroll={(e) => setCollapsed((e.target as HTMLDivElement).scrollTop > 56)}
        style={{ flex: 1, overflowY: "auto", overscrollBehavior: "contain", WebkitOverflowScrolling: "touch" }}>
        <div style={{ margin: "0 auto", padding: "16px 24px calc(48px + env(safe-area-inset-bottom) + var(--player-extra))" }}>
          <div style={{ textAlign: "center", marginBottom: 2 }}>
            {numbered && !isText(chapter.title_ru) && <div className="t-kicker" style={{ color: GOLDT, marginBottom: 12 }}>{chNo(chapter.number)}</div>}
            <Heading style={{ margin: 0, fontSize: "var(--text-title1)", lineHeight: 1.14, fontWeight: 800, letterSpacing: "-0.022em", color: INK }}>{renderTitle(chapter.title_ru)}</Heading>
            {chapterBar && <div className="rd-chapter-book"><a className="rd-source-book" href={bookPath(work)} data-lib-book-source="" onClick={e => goBookSource(e, "prose", work, chapter.id, prHref, captureEntry.current)}>{bookTitle}</a></div>}
          </div>
          <Ornament />

          {LIB && loadError && <LibraryLoadError message={tx("Не удалось загрузить главу.")} onRetry={() => { retryReaderFocus(scrollRef.current); setLoadError(false); setRetry(x => x + 1); }} />}
          {!paras && !loadError && <div style={{ textAlign: "center", color: INK2, padding: "40px 0", fontSize: "var(--text-subhead)" }}>{tx("Загрузка главы…")}</div>}
          {paras && paras.length === 0 && <div style={{ textAlign: "center", color: INK2, padding: "40px 0", fontSize: "var(--text-subhead)" }}>{tx("Текст этого раздела готовится.")}</div>}

          {paras && paras.length > 0 && (
            <div className={LIB ? "rd-prose" : undefined} style={{ marginTop: 4 }}>
              {blocks ? <div style={{ color: INK }}><Blocks list={blocks} /></div> : paras.map((p, i) => (
                <ProseBlock key={p.ref || i} text={p.translation ?? ""} fontSize={17.5} lineHeight={1.72} color={INK} top={i === 0 ? 0 : 18} />
              ))}
            </div>
          )}
        </div>
        {LIB && nextBar}
      </div>
      {!LIB && nextBar}

      <BookMenuSheet open={menu} onClose={() => setMenu(false)} withNote onSelect={(id) => {
        setMenu(false);
        if (id === "note") {
          requestNote({
            kind: "chapter",
            ref: `chapter:${work}/${chapter.id || chapter.number}`,
            title: chapter.title_ru,
            subtitle: dots(chNo(chapter.number), bookTitle),
            href: chapterPath(work, { divisionId: chapter.id, number: chapter.number }),
          });
          return;
        }
        if (id === "share") { void shareChapter(); return; }
        if (id === "pdf") { if (paras && paras.length) setPrinting(true); else flash(tx("Глава ещё загружается…")); return; }
        if (id === "qr") {
          if (numbered || LIB) onQr(url(chapterPath(work, { divisionId: chapter.id, number: chapter.number })), { kind: "chapter", bookTitle, chapterNumber: chapter.number, chapterTitle: chapter.title_ru });
          else { const bk = BOOKS[work]; onQr(url(bookPath(work)), { kind: "book", bookTitle, tagline: bk?.tagline, cover: bk?.covers?.[0] }); }
          return;
        }
        onMenuAction(id);
      }} anchorRef={moreRef} />
      {printing && paras && (
        <div ref={printRef} aria-hidden style={{ position: "fixed", left: -10000, top: 0, width: 760 }}>
          <ProseChapterPrint chapter={chapter} paras={paras} blocks={blocks} />
        </div>
      )}
    </div>
  );
}


function VerseReader({ captureVerse, navigationPending = false, verseBar, semanticHeading = false, splitReader = false, navigationFocus, onConsumeNavigationFocus, refStr, bookTitle, work = "bg", chapters, hierOrder, hierWeights, hierDivByCh, onNavigate, onClose, onToChapter, flash, onMenuAction, onQr }: { captureVerse?: MutableRefObject<() => void>; navigationPending?: boolean; verseBar?: HTMLDivElement; semanticHeading?: boolean; splitReader?: boolean; navigationFocus?: number | null; onConsumeNavigationFocus?: () => void; refStr: string; bookTitle: string; work?: string; chapters: ChapterRow[] | null; hierOrder?: string[] | null; hierWeights?: number[] | null; hierDivByCh?: Record<string, { num: string; title: string; slug: string }> | null; onNavigate: (ref: string) => void; onClose: () => void; onToChapter: () => void; flash: (m: string) => void; onMenuAction: (label: string) => void; onQr: (url: string, data: QrData) => void }) {
  const [data, setData] = useState<VerseDetail | null>(null);
  const [retry, setRetry] = useState(0);
  const usedRetry = useRef(0);
  const [error, setError] = useState(false);
  const [vMenu, setVMenu] = useState(false);
  const vMoreRef = useRef<HTMLSpanElement>(null);
  const verseContentRef = useRef<HTMLDivElement>(null);
  const vScrollRef = useRef<HTMLDivElement>(null);
  const readerPageRef = useRef<HTMLDivElement>(null);
  const ownCapture = useRef<() => void>(() => {});
  const restoredVerse = useRef(false);
  const confirmedVerseHref = data?.ref === refStr ? versePath(work, { divisionId: data.division, number: data.division_number }, refStr) ?? "" : "";
  const verseEntryReady = !!(LIB && semanticHeading && confirmedVerseHref && !navigationPending && window.location.pathname === confirmedVerseHref && !window.location.hash);
  // Existing note-origin focus takes priority; other departures restore only the current history entry.
  useLayoutEffect(() => {
    if (!semanticHeading || data?.ref !== refStr || !vScrollRef.current) return;
    const saved = window.history.state?.libNoteOriginV2;
    if (saved?.work === work && saved?.ref === refStr && saved.scope === libraryReadingNamespace() && saved.edition === readingEdition(work) && Number.isFinite(saved.top)) {
      vScrollRef.current.scrollTop = saved.top;
      vMoreRef.current?.querySelector("button")?.focus({ preventScroll: true });
      rememberNavState({ libNoteOriginV2: null });
      discardBookSourceFocus();
      discardNativeVerseForNoteReturn();
    } else if (verseEntryReady && !restoredVerse.current) {
      const entry = loadVerseEntry(work, refStr, confirmedVerseHref);
      if (entry) restoreVerseEntry(vScrollRef.current, entry);
    }
    if (verseEntryReady) restoredVerse.current = true;
  }, [semanticHeading, data, work, refStr, verseEntryReady, confirmedVerseHref]);
  useVerseEntryPosition({ work, chapter: refStr, href: confirmedVerseHref, node: vScrollRef, ready: verseEntryReady, restored: restoredVerse, capture: captureVerse ?? ownCapture });
  useLayoutEffect(() => {
    if (!semanticHeading || navigationPending || navigationFocus != null || data?.ref !== refStr || !vScrollRef.current) return;
    const href = versePath(work, { divisionId: data.division, number: data.division_number }, refStr);
    if (href) restoreBookSourceFocus("verse", work, refStr, href, vScrollRef.current);
  }, [semanticHeading, data, work, refStr, navigationPending, navigationFocus]);
  useLayoutEffect(() => {
    if (!semanticHeading || navigationFocus == null || !data) return;
    // Поздний ответ не должен забирать фокус у уже открытого окна навигации библиотеки.
    if (LIB && document.querySelector(".lib-site .ln.open, .lib-site .gn.open")) { onConsumeNavigationFocus?.(); return; }
    const page = readerPageRef.current;
    const target = page?.querySelectorAll<HTMLButtonElement>(":scope > nav button, :scope > [data-read-scroll] > nav button")[navigationFocus];
    if (target && !target.disabled) target.focus({ preventScroll: true });
    else (verseBar ?? page)?.querySelector<HTMLElement>(":scope > header button")?.focus({ preventScroll: true });
    onConsumeNavigationFocus?.();
  }, [data, navigationFocus, semanticHeading, onConsumeNavigationFocus, verseBar]);
  const [vProg, setVProg] = useState<{ idx: number; total: number; weight: number; totalWeight: number } | null>(null);
  const player = usePlayer();
  // ЗКН-Н092: оглавление читаем через ref — адрес стиха обязан строиться из живого
  // списка глав, но догрузка оглавления не должна перезапускать загрузку стиха.
  const chaptersRef = useRef(chapters);
  chaptersRef.current = chapters;

  useEffect(() => {
    let live = true;
    setData(null); setError(false);
    const reload = LIB && retry !== usedRetry.current; usedRetry.current = retry;
    readingFetch(api(`/books/${work}/verses/${encodeURIComponent(refStr)}`), reload ? { cache: "reload" } : undefined)
      .then((r) => { if (!r.ok) throw new Error(String(r.status)); return r.json(); })
      .then((d) => {
        if (!live) return;
        if (LIB) {
          // Форматы compile.py/plain.py: ref содержит id главы для многочастной
          // книги; единственный раздел берётся из проверенного оглавления.
          // Не используем openChapter: он может быть ещё старым на границе глав.
          const dot = refStr.lastIndexOf("."), flat = chaptersRef.current;
          const expected = dot > 0 ? `${work}.${refStr.slice(0, dot)}` : flat?.length === 1 ? flat[0].id : null;
          if (!expected || d?.ref !== refStr || typeof d.label !== "string" || d.division !== expected || String(d.division_number) !== expected.split(".").pop() || !Array.isArray(d.tokens)) throw new Error("Invalid verse");
        }
        setData(d as VerseDetail);
        const ck = { divisionId: d.division ?? null, number: d.division_number ?? chaptersRef.current?.find((c) => c.id === (d.division ?? ""))?.number ?? null };
        const href = versePath(work, ck, d.ref || refStr) ?? chapterPath(work, ck, d.ref || refStr);
        recordRead({ work, ref: (d.ref || refStr), label: (d.label ?? refStr), href, kind: "verse" });
        // Глава стиха → позиция в оглавлении. У иерархических — по division (он же id
        // главы), у плоских — по номеру главы. Вес = число стихов в этой главе.
        const dp = (d.division ?? "").split(".").filter(Boolean);                 // ["bg","2"] | ["sb","1","9"]
        const chNo = dp.length >= 2 ? dp[dp.length - 1] : (d.ref || refStr).replace(/^[^\d]*/, "").split(".")[0];
        const vIdx = hierOrder
          ? hierOrder.indexOf(d.division || "")
          : (chapters ? chapters.findIndex((c) => String(c.number) === String(chNo)) : -1);
        const total = hierOrder ? hierOrder.length : (chapters ? chapters.length : 0);
        const weight = hierOrder
          ? (hierWeights && vIdx >= 0 ? Number(hierWeights[vIdx]) || 0 : 0)
          : (chapters && vIdx >= 0 ? Number(chapters[vIdx]?.verses) || 0 : 0);
        const totalWeight = hierOrder
          ? (hierWeights ? hierWeights.reduce((a, n) => a + (Number(n) || 0), 0) : 0)
          : (chapters ? chapters.reduce((a, c) => a + (Number(c.verses) || 0), 0) : 0);
        const idx = vIdx >= 0 ? vIdx + 1 : 0;
        noteOpen({ work, ref: (d.ref || refStr), label: (d.label ?? refStr), href, kind: "verse", idx, total, weight, totalWeight });
        setVProg({ idx, total, weight, totalWeight });
      })
      .catch(() => { if (live) setError(true); });
    return () => { live = false; };
  }, [refStr, retry]);

  // Прогресс по стиху: глубину скролла НЕ учитываем (это один стих, а не вся глава) —
  // после порога времени засчитываем вклад «один стих из N» в дочитанность главы.
  useReadProgress({
    work,
    enabled: !!vProg && vProg.idx > 0 && vProg.total > 0,
    idx: vProg?.idx ?? 0,
    total: vProg?.total ?? 0,
    weight: vProg?.weight ?? 0,
    totalWeight: vProg?.totalWeight ?? 0,
    countScroll: false,
    floor: vProg && vProg.weight > 0 ? 1 / vProg.weight : 0.12,
    getScrollEl: () => vScrollRef.current,
  });

  const demo = DEMO_VERSES[data?.ref ?? refStr];
  const vRef = data?.ref ?? refStr;
  const hier = isHierBook(work);
  const divParts = (data?.division ?? "").split(".").filter(Boolean);      // ["sb","1","9"] | ["cc","adi","7"] | ["brs","7"]
  /* ЗКН-Н092 · КЛЮЧ ГЛАВЫ — `divisions.number`, А НЕ ЦИФРЫ ИЗ REF.
   * Номер знает либо сам стих (division_number из API), либо оглавление (по id
   * раздела). Строку ref ключом главы считать нельзя: у Прабхупада-лиламриты id
   * «spl.1.5» ↔ number «9» (расходятся ВСЕ 62 раздела), у предисловий number
   * отрицательный («brs.preface» → «-2»). */
  const vChKey = {
    divisionId: data?.division ?? null,
    number: data?.division_number ?? chapters?.find((c) => c.id === (data?.division ?? ""))?.number ?? null,
  };
  const chapterNo = hier
    ? (divParts[2] ?? "")
    : (vChKey.number != null && String(vChKey.number) !== ""
        ? String(vChKey.number)
        : (vRef.replace(/^[^\d]*/, "").split(".")[0] ?? ""));
  const verseSeg = verseSegOf(vRef);                                       // "40" | "13" | "16-17" | "invocation"
  /* ЗКН-Н076 + ЗКН-Н092: сохранённая/расшаренная ссылка на стих — каноническая
   * slug-форма ОДНОГО построителя (bookPath.ts), та же, что у ссылки на главу и
   * у всего URL-контура читалки. Раньше форму собирали здесь же, решая иерархию
   * по `work !== "bg"`: у семнадцати плоских книг адрес схлопывался до книги — и
   * закладка стиха открывала обложку. Если построить нельзя (стих ещё грузится) —
   * берём текущий адрес читалки: он уже канонический, а вот адрес КНИГИ выдавать
   * за адрес стиха нельзя, это и была ложь снимка. */
  const vFavHref = versePath(work, vChKey, vRef)
    ?? (typeof window !== "undefined" && pathReachesVerse(work, window.location.pathname) ? window.location.pathname : null)
    ?? chapterPath(work, vChKey, vRef);
  const verseUrl = url(vFavHref);
  const ccLila = hier ? (divParts[1] || undefined) : undefined;
  const ccChapterNum = hier && divParts[2] ? Number(divParts[2]) : (Number(chapterNo) || 1);
  const chapterTitle = chapters?.find((c) => c.id === (data?.division ?? "") || c.number === chapterNo)?.title_ru;
  // ЗКН-Н083: снимок избранного стиха — писание (t) + канонический путь «Песнь 1 ·
  // Глава 17 · Текст 17» (s) через единый строитель ссылки (bookRef). Голое «Текст
  // 17» вне книги в «Избранном» не опознаётся — это и была жалоба основателя.
  const vSref = scriptureRef("verse", work, vFavHref);
  const { on: fav, toggle: toggleFav } = useFavorite(`verse:${work}/${refStr}`,
    vSref
      ? { t: vSref.scripture, s: [...vSref.lead, vSref.anchor].join(" · "), h: vFavHref }
      : { t: data?.label ?? refStr, s: `${chapterTitle ? chapterTitle + " · " : ""}${bookTitle}`, h: vFavHref });
  const evDeva = data?.devanagari || demo?.devanagari || null;
  const evTranslit = data?.translit || demo?.translit || null;
  const evTokens = (data?.tokens && data.tokens.length ? data.tokens : demo?.tokens) ?? [];
  const evTranslation = data?.translation || demo?.translation || null;
  const evPurport = data?.purport || demo?.purport || null;
  const translationIsDemo = !data?.translation && !!demo?.translation;
  const purportIsDemo = !data?.purport && !!demo?.purport;

  const hasDeva = !!evDeva;
  const hasTranslit = !!evTranslit;
  const hasWW = !!evTokens.length || !!data?.words;
  const hasCommentary = !!evPurport || !!data?.blocks?.length;

  // У прямой ссылки раздел появляется после асинхронной загрузки стиха.
  useLayoutEffect(() => {
    if (!LIB || !data) return;
    const reveal = () => {
      const id = window.location.hash.slice(1);
      if (id !== "purport" && id !== "synonyms") return;
      const box = vScrollRef.current;
      const target = box?.querySelector<HTMLElement>("#" + id);
      if (box && target) box.scrollTop += target.getBoundingClientRect().top - box.getBoundingClientRect().top - 28;   // заголовок раздела виден целиком
    };
    reveal();
    const unsubscribe = subscribeNav(reveal);
    window.addEventListener("hashchange", reveal);
    return () => {
      unsubscribe();
      window.removeEventListener("hashchange", reveal);
    };
  }, [data]);

  const shareVerse = async () => {
    const label = data?.label ?? refStr;
    const url = verseUrl;
    if (LIB) { await shareLibraryLink({ title: `${label} · ${bookTitle}`, text: `${label} — ${bookTitle}`, url }, vMoreRef.current?.querySelector("button") ?? null, flash); return; }
    try {
      if (typeof navigator !== "undefined" && (navigator as Navigator).share) {
        await (navigator as Navigator).share({ title: `${label} · ${bookTitle}`, text: `${label} — ${bookTitle}`, url });
        return;
      }
    } catch { /* cancelled */ }
    try { await navigator.clipboard.writeText(url); flash(tx("Ссылка скопирована")); }
    catch { flash(url); }
  };

  const VerseTitle = semanticHeading ? "h1" : "div";
  const nextBar = (
    <nav className={LIB ? "rd-next" : undefined} aria-busy={LIB && navigationPending ? true : undefined} style={LIB ? undefined : { flexShrink: 0, display: "flex", alignItems: "center", justifyContent: "space-between", padding: "8px 10px calc(8px + env(safe-area-inset-bottom))", background: PAPER, borderTop: `0.5px solid ${LINE}` }}>
        <NavAction arrow="prev" disabled={!data?.prev} onClick={() => data?.prev && onNavigate(data.prev)}>{tx("Назад#глава")}</NavAction>
        <NavAction onClick={onToChapter}>{tx("К главе")}</NavAction>
        <NavAction arrow="next" disabled={!data?.next} onClick={() => data?.next && onNavigate(data.next)}>{tx("Вперёд#глава")}</NavAction>
      </nav>
  );

  const source = (
    <div className={LIB ? "rd-source-line" : undefined} style={{ fontSize: "var(--text-caption2)", color: INK2, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{(() => {
      const parts: string[] = [];
      if (chapterNo) parts.push(chNo(chapterNo));
      // Песнь/лила — берём из hierDivByCh по data.division (или из ccLila для ЧЧ).
      const div = data?.division || "";
      const info = hierDivByCh && div ? hierDivByCh[div] : null;
      if (work === "sb" && info) parts.push(tx("Песнь {0}", info.num));
      else if (work === "cc") { const sl = info?.slug || ccLila; if (sl) parts.push(ccLilaLabel(sl)); }
      if (LIB) return <>{parts.length > 0 && <span>{parts.join(" · ")}</span>}<a className="rd-source-book" href={bookPath(work)} data-lib-book-source="" onClick={e => goBookSource(e, "verse", work, refStr, confirmedVerseHref, (captureVerse ?? ownCapture).current)}>{bookTitle}</a></>;
      parts.push(bookTitle);
      return parts.join(" · ");
    })()}</div>
  );
  const header = (
    <header style={verseBar ? undefined : { flexShrink: 0, height: 54, display: "flex", alignItems: "center", gap: 1, padding: "0 6px", background: PAPER, borderBottom: `0.5px solid ${LINE}`, zIndex: 3 }}>
      <NavBtn ariaLabel={tx("Закрыть")} onClick={onClose}><BackIcon size={22} /></NavBtn>
      <div style={{ flex: 1, minWidth: 0, paddingLeft: 2 }}>
        <VerseTitle style={verseBar ? undefined : { margin: 0, fontSize: "var(--text-subhead)", fontWeight: 700, letterSpacing: "-0.01em", color: INK, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{verseBar ? <button type="button" onClick={() => { if (vScrollRef.current) vScrollRef.current.scrollTop = 0; }}>{data?.label ?? refStr}</button> : data?.label ?? refStr}</VerseTitle>
        {!verseBar && source}
      </div>
      <NavBtn ariaLabel={tx("В избранное")} onClick={() => toggleFav(flash)} togglePressed={LIB ? fav : undefined} size={36}><span style={{ display: "inline-flex", color: fav ? (LIB ? GOLDT : "#FF3B30") : INK }}><HeartIcon size={18} filled={fav} /></span></NavBtn>
      {(!LIB || AUDIO_WORKS[work]) && <NavBtn ariaLabel={tx("Слушать")} onClick={async () => {
        if (!AUDIO_WORKS[work]) { flash(tx("Аудиокнига — скоро")); return; }
        if (work === "bg") { player.playChapter(work, Number(chapterNo) || 1, "commentary"); return; }
        if (work === "sb" && ccLila && !(await sbChapterHasAudio(ccLila, ccChapterNum))) { flash(tx("Озвучка этой главы — скоро")); return; }
        player.playChapter(work, ccChapterNum, "plain", ccLila, data?.ref ?? null);
      }} size={36}><HeadphonesIcon size={18} /></NavBtn>}
      <span ref={vMoreRef} style={{ display: "inline-flex" }}><NavBtn ariaLabel={tx("Ещё")} onClick={() => setVMenu(true)} size={36}><MoreIcon size={16} /></NavBtn></span>
    </header>
  );

  return (
    <div ref={readerPageRef} className="rd-page rd-verse" style={{ background: PAPER, ...(splitReader ? { left: 380, right: 0, width: "auto", minWidth: 0, margin: 0 } : {}) }}>
      {verseBar ? createPortal(header, verseBar) : header}

      <div data-read-scroll="" data-verse-ref={LIB && data?.ref === refStr ? refStr : undefined} ref={vScrollRef} style={{ flex: 1, overflowY: "auto", overscrollBehavior: "contain", WebkitOverflowScrolling: "touch" }}>
        <div ref={verseContentRef} style={{ margin: "0 auto", padding: "22px 20px calc(40px + env(safe-area-inset-bottom) + var(--player-extra))" }}>
          {verseBar && source}
          {!data && !error && <div style={{ textAlign: "center", color: INK2, padding: "40px 0", fontSize: "var(--text-subhead)" }}>{tx("Загрузка стиха…")}</div>}
          {error && LIB && <LibraryLoadError message={tx("Не удалось загрузить стих.")} onRetry={() => { retryReaderFocus(verseBar ?? verseContentRef.current); setError(false); setRetry(x => x + 1); }} />}
          {error && !LIB && (
            <div style={{ textAlign: "center", padding: "40px 0" }}>
              <p style={{ fontSize: "var(--text-subhead)", color: INK2 }}>{tx("Не удалось загрузить стих.")}</p>
              <button onClick={onClose} style={{ marginTop: 8, height: 40, padding: "0 18px", borderRadius: 12, border: "none", background: FILL, color: INK, cursor: "pointer", fontSize: "var(--text-subhead)" }}>{tx("К содержанию")}</button>
            </div>
          )}
          {data && (
            <>
              {hasDeva && (
                <div style={{ fontFamily: "var(--font-deva)", fontSize: "var(--text-title3)", lineHeight: 1.6, textAlign: "center", color: INK, whiteSpace: "pre-line", marginBottom: hasTranslit ? 16 : 22 }}>{verseEnd(scriptLines(evDeva))}</div>
              )}
              {hasTranslit && (
                <div style={{ marginBottom: 16 }}>
                  {evTranslit!.split("\n").map((ln, i) => (
                    <div key={i} style={{ ...SCRIPTURE_VOICE, fontSize: "var(--text-subhead)", lineHeight: 1.45, letterSpacing: "-0.01em", textAlign: "center", textWrap: "balance", color: INK2, marginTop: i === 0 ? 0 : 7 }}>{ln}</div>
                  ))}
                </div>
              )}
              {(hasDeva || hasTranslit) && <Ornament />}

              {hasWW && (
                <section id={LIB ? "synonyms" : undefined} style={{ marginBottom: 30 }}>
                  <LayerLabel>{tx("Пословный перевод")}</LayerLabel>
                  <p className="rd-ww" style={{ margin: 0, fontSize: "var(--text-subhead)", lineHeight: 1.95, color: INK2 }}>
                    {data.words ? <Rich html={data.words} /> : evTokens.map((t, i) => (
                      <span key={i}>
                        <span style={{ ...SCRIPTURE_VOICE, color: INK }}>{t.term}</span>
                        {t.gloss ? ` — ${t.gloss}` : ""}{i < evTokens.length - 1 ? "; " : "."}
                      </span>
                    ))}
                  </p>
                </section>
              )}

              {data.extra && <section style={{ marginBottom: 30 }}><Blocks list={data.extra} /></section>}
              <section data-empty={evTranslation ? undefined : ""} style={{ marginBottom: hasCommentary ? 30 : 8 }}>
                <LayerLabel>{tx("Перевод")}{translationIsDemo && <DemoBadge />}</LayerLabel>
                {evTranslation ? (
                  <div style={{ paddingLeft: 18, borderLeft: `2px solid ${GOLD}` }}>
                    <p style={{ margin: 0, fontSize: "var(--text-title3)", lineHeight: 1.5, fontWeight: 500, letterSpacing: "-0.01em", color: INK }}>{evTranslation}</p>
                  </div>
                ) : (
                  <div style={{ paddingLeft: 18, borderLeft: `2px solid ${LINE}` }}>
                    <p style={{ margin: 0, fontSize: "var(--text-subhead)", lineHeight: 1.5, color: INK2 }}>{tx("Перевод этого стиха готовится.")}</p>
                  </div>
                )}
              </section>

              {hasCommentary && (
                <section id={LIB ? "purport" : undefined} style={{ marginBottom: 8 }}>
                  <CommentaryLabel demo={purportIsDemo} />
                  <div style={{ fontSize: "var(--text-body)", lineHeight: 1.8, color: INK }}>
                    {data.blocks?.length ? <Blocks list={data.blocks} /> : <PurportBody text={evPurport!} />}
                  </div>
                </section>
              )}

              {(translationIsDemo || purportIsDemo) && (
                <div style={{ marginTop: 26, paddingTop: 16, borderTop: `0.5px solid ${LINE}`, fontSize: "var(--text-caption)", lineHeight: 1.5, color: INK3 }}>
                  {tx("Санскрит и транслитерация — общественное достояние. Перевод и комментарий помечены «демо»: это демонстрационный текст прототипа; он будет заменён лицензированным текстом издания.")}
                </div>
              )}

              <div style={{ marginTop: 28 }}>
                <NotesAtSource kind="verse" refId={`verse:${work}/${refStr}`} accent={GOLD} />
              </div>
            </>
          )}
        </div>
        {LIB && nextBar}
      </div>
      {!LIB && nextBar}

      <BookMenuSheet open={vMenu} onClose={() => setVMenu(false)} withNote onSelect={(id) => {
        setVMenu(false);
        if (id === "note") {
          if (semanticHeading && vScrollRef.current) {
            const scope = libraryReadingNamespace(), edition = readingEdition(work);
            if (scope && edition && data?.ref === refStr) rememberNavState({ libNoteOriginV2: { scope, edition, work, ref: refStr, top: vScrollRef.current.scrollTop } });
          }
          requestNote({
            kind: "verse",
            ref: `verse:${work}/${refStr}`,
            title: data?.label ?? refStr,
            subtitle: `${chapterTitle ? chapterTitle + " · " : ""}${bookTitle}`,
            href: verseUrl.replace(/^https?:\/\/[^/]+/, ""),
          });
          return;
        }
        if (id === "share") { void shareVerse(); return; }
        if (id === "pdf") {
          const label = data?.label ?? refStr;
          const vref = data?.ref ?? refStr;
          /* ЗКН-Н092: имя файла и подзаголовок брались по правилу «не БГ = значит ЧЧ».
           * У Нектара преданности, НДМ, Ишопанишад PDF стиха уходил с именем
           * «Шри Чайтанья-чаритамрита…» — чужая книга в имени файла. Название берём
           * у САМОЙ книги, а метку лилы добавляем только там, где лилы есть. */
          const lilaLab = hier && ccLila ? ccLilaLabel(ccLila) : "";
          const chLab = hier ? String(ccChapterNum) : chapterNo;
          const vfile = `${bookTitle}.${lilaLab ? ` ${lilaLab}.` : ""}${chLab && chNo(chLab) ? ` ${chNo(chLab)}` : ""}${verseSeg ? tx(". Стих {0}", verseSeg) : ""}.pdf`;
          const sub = [lilaLab, chLab ? chNo(chLab) : "", bookTitle].filter(Boolean).join(" · ");
          void downloadServerPdf(
            `/pdf?kind=verse&work=${encodeURIComponent(work)}&ref=${encodeURIComponent(vref)}`,
            vfile,
            { onStatus: flash, fallback: () => exportToPdf(verseContentRef.current, { title: `${label} · ${bookTitle}`, heading: label, subheading: sub }) },
          );
          return;
        }
        if (id === "qr") {
          onQr(verseUrl, {
            kind: "verse",
            bookTitle,
            chapterNumber: chapterNo,
            chapterTitle,
            verseLabel: data?.label ?? refStr,
            verseText: evTranslation,
          });
          return;
        }
        onMenuAction(id);
      }} anchorRef={vMoreRef} />
    </div>
  );
}

/* ───────── round action over hero (adapts to scroll) ───────── */
function TopBtn({ solid, active, activeColor, ariaLabel, onClick, children }: { solid: boolean; active?: boolean; activeColor?: string; ariaLabel: string; onClick: () => void; children: ReactNode }) {
  const [pressed, setPressed] = useState(false);
  const off = () => setPressed(false);
  const onPhoto = !solid;
  return (
    <button type="button" aria-label={ariaLabel} aria-pressed={active} onClick={onClick}
      onPointerDown={() => setPressed(true)} onPointerUp={off} onPointerLeave={off} onPointerCancel={off}
      style={{ display: "grid", height: 36, width: 36, placeItems: "center", borderRadius: "50%", border: "none", cursor: "pointer",
        background: onPhoto ? "rgba(0,0,0,.42)" : (pressed ? FILL : "transparent"),
        color: active && activeColor ? activeColor : (onPhoto ? "#fff" : INK),
        backdropFilter: onPhoto ? "blur(12px)" : "none", WebkitBackdropFilter: onPhoto ? "blur(12px)" : "none",
        transition: "background .15s", WebkitTapHighlightColor: "transparent" }}>
      {children}
    </button>
  );
}

/** «Глава 2». У предисловия и вступления номера нет: в библиотеке ключ главы — слово, и показывать его нечего. */
const chNo = (n: string | number | null | undefined): string => (LIB && !/^\d+$/.test(String(n ?? "")) ? "" : tx("Глава {0}", n ?? ""));
/** «Свет Бхагаваты» делится на тексты, а не на главы: «Text One» главой не подписываем. */
const isText = (t: string | null | undefined): boolean => LIB && /^(Text|Текст) /.test(t ?? "");
const dots = (...a: (string | null | undefined)[]): string => a.filter(Boolean).join(" · ");
/** Один и тот же стих: «ШБ 1.10.9-10» у озвучки и «1.10.9-10» в тексте. */
const sameRef = (a: string, b: string): boolean => a === b || (LIB && a.replace(/^[^\d]+(?=\d)/, "") === b.replace(/^[^\d]+(?=\d)/, ""));

/** Ключ стиха в главе по номеру из адреса, в том числе внутри «16-18». */
function verseIn(list: ChapterVerse[], want: string): string | null {
  const w = want.replace(/[\u2010-\u2015]/g, "-").toLowerCase(), seg = (v: ChapterVerse) => v.ref.split(".").pop()!.toLowerCase();
  const hit = list.find((v) => seg(v) === w) ?? list.find((v) => { const [a, b] = seg(v).split("-").map(Number); return b > 0 && Number(w) >= a && Number(w) <= b; });
  return hit?.ref ?? null;
}

function confirmedChapterContents(data: unknown, work: string, chapter: ChapterRow, multiple: boolean): { rows: ChapterVerse[]; complete: boolean } {
  const d = data as { id?: unknown; number?: unknown; verses?: unknown } | null;
  if (!d || d.id !== chapter.id || String(d.number) !== String(chapter.number) || !validRows(d.verses)) throw new Error("Invalid target chapter");
  const rows = d.verses as ChapterVerse[], seen = new Set<string>(), intervals: Array<[number, number]> = [];
  const prefix = chapter.id.slice(work.length + 1) + ".";
  let count = 0;
  for (const row of rows) {
    if (typeof row.label !== "string" || seen.has(row.ref) || (multiple ? !row.ref.startsWith(prefix) : row.ref.includes(".") && !row.ref.startsWith(prefix))) throw new Error("Invalid target row");
    seen.add(row.ref);
    const suffix = row.ref.startsWith(prefix) ? row.ref.slice(prefix.length) : row.ref;
    if (!suffix || suffix.includes(".")) throw new Error("Invalid target reference");
    const m = /^(\d+)(?:-(\d+))?$/.exec(suffix);
    if (!m) { count++; continue; }
    const start = Number(m[1]), end = Number(m[2] ?? m[1]);
    if (!Number.isSafeInteger(start) || !Number.isSafeInteger(end) || start < 0 || end < start || !Number.isSafeInteger(count + end - start + 1)) throw new Error("Invalid target range");
    intervals.push([start, end]); count += end - start + 1;
  }
  intervals.sort((a,b)=>a[0]-b[0]);
  if (intervals.some((x,i)=>i > 0 && x[0] <= intervals[i-1][1])) throw new Error("Overlapping target references");
  return { rows, complete: Number.isSafeInteger(chapter.verses) && count === chapter.verses };
}

/* ═════════ MAIN ═════════ */
export function BookDetailPage({ captureVerse, verseBar, book, onBack, onDonate, onOpenCart, about, author, initialTarget }: { captureVerse?: MutableRefObject<() => void>; verseBar?: HTMLDivElement; book: BookData; onBack: () => void; onDonate: () => void; onOpenCart: () => void; about?: ReactNode; author?: ReactNode; initialTarget?: { div?: string | null; chapter: string | null; verse: string | null } | null }) {
  const [darkLibrary, setDarkLibrary] = useState(() => LIB && typeof document !== "undefined" && document.documentElement.getAttribute("data-theme") === "dark");
  useEffect(() => {
    if (!LIB) return;
    const root = document.documentElement;
    const update = () => setDarkLibrary(root.getAttribute("data-theme") === "dark");
    const observer = new MutationObserver(update);
    observer.observe(root, { attributes: true, attributeFilter: ["data-theme"] });
    update(); return () => observer.disconnect();
  }, []);
  const [idx, setIdx] = useState(0);
  const [inCart, setInCart] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [tab, setTab] = useState<BookTabId>(book.noText ? "overview" : "contents");
  // Смена Tier-1 таба → если прокручено вглубь, подтянуть так, чтобы липкие табы
  // сели под шапку (52px), а контент таба начался с верха. Если уже у верха —
  // ничего не двигаем (контент и так свежий). Первый монтаж пропускаем.
  const bookTabReady = useRef(false);
  useLayoutEffect(() => {
    if (!bookTabReady.current) { bookTabReady.current = true; return; }
    const main = document.querySelector("main") as HTMLElement | null;
    const nav = document.querySelector('[data-book-tabs]') as HTMLElement | null;
    if (!main || !nav) return;
    let y = 0; let node: HTMLElement | null = nav;
    while (node && node !== main) { y += node.offsetTop; node = node.offsetParent as HTMLElement | null; }
    const pinned = Math.max(0, y - 52);
    if (main.scrollTop > pinned) main.scrollTo({ top: pinned, behavior: "auto" });
  }, [tab]);
  const [chapters, setChapters] = useState<ChapterRow[] | null>(null);
  const routeTargetRef = useRef(initialTarget ?? null);
  const [tocTarget, setTocTarget] = useState(initialTarget ?? null);
  const [libraryToc, setLibraryToc] = useState<CcToc | null>(null);
  const [tocError, setTocError] = useState(false);
  const [tocRetry, setTocRetry] = useState(0);
  const usedTocRetry = useRef(0);
  const [hierOrder, setHierOrder] = useState<string[] | null>(null); // главы ЧЧ/ШБ в порядке чтения → процент прогресса
  const [hierWeights, setHierWeights] = useState<number[] | null>(null); // число стихов по главам ЧЧ/ШБ → вес для процента
  const [hierDivByCh, setHierDivByCh] = useState<Record<string, { num: string; title: string; slug: string }> | null>(null);
  const [flatHierChapters, setFlatHierChapters] = useState<ChapterRow[] | null>(null); // главы ЧЧ/ШБ в порядке чтения как ChapterRow → prev/next между главами
  const [openChapter, setOpenChapter] = useState<ChapterRow | null>(null);
  const [readerRef, setReaderRef] = useState<string | null>(null);
  const [chapterScrollTo, setChapterScrollTo] = useState<string | null>(null); // стих, к которому проскроллить главу при «К главе»
  const [contentsFlashId, setContentsFlashId] = useState<string | null>(null); // глава, которую подсветить в содержании при «К содержанию»
  const bookContentRef = useRef<HTMLDivElement>(null);
  const readerOpen = !!readerRef;
  const chapterOpen = !!openChapter;
  const narrowReader = LIB || (typeof window !== "undefined" && window.matchMedia("(max-width:1068px)").matches);
  // Перекрытый лист не должен оставаться в дереве доступности или Tab даже при запоздалом пересчёте CSS браузером.
  useLayoutEffect(() => {
    if (!darkLibrary || (!chapterOpen && !readerOpen)) return;
    const root = bookContentRef.current?.parentElement;
    if (!root) return;
    const hidden = [root.querySelector<HTMLElement>(":scope > header"), bookContentRef.current,
      root.parentElement?.querySelector<HTMLElement>(":scope > .bk ~ .lib-end")];
    if (readerOpen && narrowReader) hidden.push(root.querySelector<HTMLElement>(":scope > .rd-chapter"));
    const previous = hidden.filter((el): el is HTMLElement => !!el).map((el) => {
      const old = { el, inert: el.inert, aria: el.getAttribute("aria-hidden"), visibility: el.style.getPropertyValue("visibility"), priority: el.style.getPropertyPriority("visibility") };
      el.inert = true; el.setAttribute("aria-hidden", "true"); el.style.setProperty("visibility", "hidden", "important");
      return old;
    });
    return () => { for (const old of previous) {
      old.el.inert = old.inert;
      if (old.aria === null) old.el.removeAttribute("aria-hidden"); else old.el.setAttribute("aria-hidden", old.aria);
      if (old.visibility) old.el.style.setProperty("visibility", old.visibility, old.priority); else old.el.style.removeProperty("visibility");
    } };
  }, [darkLibrary, chapterOpen, readerOpen, narrowReader]);
  // WebKit иногда оставляет фиксированному листу прежнюю ширину после смены режима.
  // Пересчитываем только при реальном расхождении, до отрисовки кадра, без потери места чтения.
  useLayoutEffect(() => {
    if (!darkLibrary || !chapterOpen) return;
    const root = bookContentRef.current?.parentElement;
    const chapter = root?.querySelector<HTMLElement>(":scope > .rd-chapter");
    if (!root || !chapter) return;
    const expected = readerOpen && !narrowReader ? 380 : root.getBoundingClientRect().width;
    if (Math.abs(chapter.getBoundingClientRect().width - expected) <= 1) return;
    const scroll = chapter.querySelector<HTMLElement>(":scope > div");
    const top = scroll?.scrollTop ?? 0;
    const display = chapter.style.getPropertyValue("display"), priority = chapter.style.getPropertyPriority("display");
    chapter.style.setProperty("display", "none");
    void chapter.offsetWidth;
    if (display) chapter.style.setProperty("display", display, priority); else chapter.style.removeProperty("display");
    void chapter.offsetWidth;
    if (scroll) scroll.scrollTop = top;
  }, [darkLibrary, chapterOpen, readerOpen, narrowReader]);
  const readerWasOpen = useRef(false);
  const readerReturnFocus = useRef<HTMLElement | null>(null);
  const readerReturnRef = useRef<string | null>(null);
  const readerReturnTop = useRef<number | null>(null);
  // Привязка к строке, а не к абсолютному scrollTop: при раскрытии соседнего
  // листа строки главы переносятся и прежний scrollTop указывает на другой стих.
  const alignReaderRow = (row: HTMLElement, top: number) => {
    const scroll = row.closest(".rd-chapter")?.querySelector<HTMLElement>(":scope > div");
    if (scroll) scroll.scrollTop += row.getBoundingClientRect().top - scroll.getBoundingClientRect().top - top;
  };
  const readerNavigationFocus = useRef<number | null>(null);
  const verseNavigationRequest = useRef<AbortController | null>(null);
  const [verseNavigationPending, setVerseNavigationPending] = useState(false);
  const cancelVerseNavigation = () => {
    if (!verseNavigationRequest.current) return;
    verseNavigationRequest.current.abort(); verseNavigationRequest.current = null;
    setVerseNavigationPending(false);
  };
  useEffect(() => () => { verseNavigationRequest.current?.abort(); verseNavigationRequest.current = null; }, []);
  useLayoutEffect(() => {
    const wasOpen = readerWasOpen.current;
    readerWasOpen.current = readerOpen;
    if (!darkLibrary || wasOpen === readerOpen) return;
    const root = bookContentRef.current?.parentElement;
    if (readerOpen) {
      if (!narrowReader && readerReturnFocus.current && readerReturnTop.current !== null) {
        alignReaderRow(readerReturnFocus.current, readerReturnTop.current);
      }
      // По прямой ссылке фокус не переносится: иначе на стрелке «Назад» стоит обводка, хотя клавиатуры никто не касался.
      if (readerReturnFocus.current) (verseBar ?? root)?.querySelector<HTMLElement>(verseBar ? ":scope > header button" : ".rd-verse > header button")?.focus({ preventScroll: true });
    } else {
      const opener = readerReturnFocus.current, ref = readerReturnRef.current, top = readerReturnTop.current;
      readerReturnTop.current = null;
      readerReturnFocus.current = null; readerReturnRef.current = null; readerNavigationFocus.current = null;
      // История может пересобрать список главы после первого кадра. Возвращаемся по ключу стиха, не по старому DOM.
      let frame = 0, raf = 0, last: HTMLElement | null = null;
      const restore = () => {
        const now = bookContentRef.current?.parentElement;
        if (!now?.querySelector(":scope > .rd-chapter")) return;
        const active = document.activeElement;
        if (active && active !== document.body && active !== last && active !== opener && !active.closest(".rd-verse")) return;
        const rows = now.querySelectorAll<HTMLElement>(".rd-chapter [data-vref]");
        const row = ref ? Array.from(rows).find((el) => el.dataset.vref === ref)?.querySelector<HTMLElement>("button") : null;
        const target = row ?? (opener?.isConnected ? opener : (!ref || frame > 25 ? (verseBar?.querySelector<HTMLElement>(":scope > header button") ?? now.querySelector<HTMLElement>(".rd-chapter > header button, :scope > header button")) : null));
        if (target && getComputedStyle(target).visibility === "visible") {
          if (active !== target) target.focus({ preventScroll: true });
          if (row && row !== last && top !== null && !chapterScrollTo) alignReaderRow(row, top);
          last = target;
        }
        if (++frame < 60) raf = requestAnimationFrame(restore);
      };
      raf = requestAnimationFrame(restore);
      return () => cancelAnimationFrame(raf);
    }
  }, [darkLibrary, readerOpen, chapterOpen]);
  const bookPrintRef = useRef<HTMLDivElement>(null);
  const [bookPrint, setBookPrint] = useState<{ chapters: ChapterRow[]; versesByCh: Record<string, ChapterVerse[]> } | null>(null);
  const [bookPct, setBookPct] = useState(0);
  const [bookPctTitle, setBookPctTitle] = useState(tx("Готовлю PDF книги"));
  const [pdfHidden, setPdfHidden] = useState(false);
  const pdfOrigin = useRef<HTMLButtonElement | null>(null), pdfResume = useRef<HTMLButtonElement | null>(null);
  useEffect(() => {
    if (!LIB) return;
    const remember = (e: MouseEvent) => {
      const button = e.target instanceof Element ? e.target.closest("button") : null;
      if (button?.closest(".lib, .lib-verse-bar") && button.getAttribute("aria-label") === tx("Ещё")) pdfOrigin.current = button;
    };
    document.addEventListener("click", remember, true);
    return () => document.removeEventListener("click", remember, true);
  }, []);
  useLayoutEffect(() => {
    if (!LIB || !pdfHidden) return;
    const frame = requestAnimationFrame(() => pdfResume.current?.focus({ preventScroll: true }));
    return () => cancelAnimationFrame(frame);
  }, [pdfHidden]);
  const hideLibraryPdf = () => {
    flushSync(() => setPdfHidden(true));
    pdfResume.current?.focus({ preventScroll: true });
  };
  const updateBookPct = (pct: number) => {
    if (LIB && pct === 0) {
      if (pdfResume.current && document.activeElement === pdfResume.current) requestAnimationFrame(() => pdfOrigin.current?.focus({ preventScroll: true }));
      setPdfHidden(false);
    }
    setBookPct(pct);
  };
  const pdfCancel = useRef(false);
  const pdfAbort = useRef<AbortController | null>(null);
  const [qr, setQr] = useState<{ url: string; data: QrData } | null>(null);
  const ReaderQr = LIB ? LibraryQr : QrSheet;
  const openQr = (url: string, data: QrData) => setQr({ url, data });
  const [reportOpen, setReportOpen] = useState(false);

  // ── Синхронизация аудио → текст ──
  // Пока играет аудиокнига ЭТОЙ книги, читалка следует за проигрываемым местом.
  // • Многоглавные книги (Гита, ЧЧ, Нектар преданности, Лиламрита): следуем за ГЛАВОЙ,
  //   только когда уже открыта глава (не дёргаем из обзора).
  // • Книги из ОДНОГО раздела (стихи/мантры: Ишопанишад, Брахма-самхита): открываем этот
  //   единственный раздел при проигрывании (даже из обзора); прокрутку к нужному стиху
  //   делает сам ChapterPage по индексу трека.
  const player = usePlayer();
  const audioNavRef = useRef(false);             // переход вызван аудио → URL заменить, не пушить
  const lastAudioSyncRef = useRef<string | null>(null);
  useEffect(() => {
    if (!player.active || player.book !== book.work) return;
    if (readerRef) return;                        // открыт отдельный стих — не перебиваем
    const t = player.track;
    if (!t || t.kind !== "chapter") return;
    const list = book.hierarchical ? (flatHierChapters ?? []) : (chapters ?? []);
    if (!list.length) return;

    let target: ChapterRow | null = null;
    let key = "";
    if (list.length === 1) {
      target = list[0];                           // единственный раздел — он всегда цель
      key = `one#${target.id}`;                   // открыть один раз, дальше не переоткрывать
    } else {
      if (!openChapter || t.chapter == null) return; // многоглавные: только в режиме чтения главы
      target = list.find(
        (c) => c.number === String(t.chapter) && (!t.lila || c.id.split(".")[1] === t.lila),
      ) ?? null;
      key = `${t.lila ?? ""}#${t.chapter}`;
    }
    if (!target) return;
    if (lastAudioSyncRef.current === key) return; // реагируем только на смену цели
    lastAudioSyncRef.current = key;
    if (openChapter?.id === target.id) return;
    audioNavRef.current = true;                   // следующий state→URL — replace, без новой записи
    setReaderRef(null);
    setOpenChapter(target);
  }, [player.active, player.book, player.track, chapters, flatHierChapters, openChapter, readerRef, book.work, book.hierarchical]);

  useEffect(() => {
    if (!LIB) return;
    const target = nativeVerseToWarm(book.work, window.location.pathname);
    if (!target) return;
    void readingFetch(api(`/books/${book.work}/division/${target.divisionId}/read`)).catch(() => {});
    void readingFetch(api(`/books/${book.work}/verses/${encodeURIComponent(target.ref)}`)).catch(() => {});
  }, [book.work]);

  useEffect(() => {
    if (book.hierarchical) return;
    let live = true;
    const reload = LIB && tocRetry !== usedTocRetry.current; usedTocRetry.current = tocRetry;
    if (LIB) { setChapters(null); setTocError(false); }
    readingFetch(api(`/books/${book.work}/chapters`), reload ? { cache: "reload" } : undefined)
      .then(r => { if (LIB && !r.ok) throw new Error(String(r.status)); return r.json(); })
      .then(d => { if (!live) return; if (LIB && !validLibraryToc(d, book.work, false)) throw new Error("Invalid contents"); setChapters(d.chapters ?? []); if (LIB) publishLibraryToc(book.work, d); })
      .catch(() => { if (LIB && live) setTocError(true); });
    return () => { live = false; };
  }, [book.work, book.hierarchical, tocRetry]);

  // Иерархический список нужен и на прямом входе, и для содержания, и для прогресса.
  useEffect(() => {
    if (!book.hierarchical) { setHierOrder(null); setHierWeights(null); setHierDivByCh(null); setFlatHierChapters(null); return; }
    let live = true;
    const reload = LIB && tocRetry !== usedTocRetry.current; usedTocRetry.current = tocRetry;
    setHierOrder(null); setHierWeights(null); setHierDivByCh(null); setFlatHierChapters(null);
    if (LIB) { setLibraryToc(null); setTocError(false); }
    readingFetch(api(`/books/${book.work}/toc`), reload ? { cache: "reload" } : undefined)
      .then(r => { if (LIB && !r.ok) throw new Error(String(r.status)); return r.json(); })
      .then((d: CcToc) => {
        if (!live) return;
        if (LIB && !validLibraryToc(d, book.work, true)) throw new Error("Invalid contents");
        /* Русское издание оставило имя раздела по-английски: в содержании оно стоит по-русски, текст раздела не меняется. */
        if (LIB && LANG === "ru") for (const dv of d.divisions ?? []) for (const c of dv.chapters ?? []) if (c.number === "dedication" && c.title_ru === "Dedication") c.title_ru = "Посвящение";
        if (!d?.divisions) return;
        const chs = d.divisions.flatMap((dv) => dv.chapters ?? []);
        setHierOrder(chs.map(c => c.id)); setHierWeights(chs.map(c => Number(c.verses) || 0));
        setFlatHierChapters(chs.map(c => ({ ...c, id: c.id, number: c.number ?? "", title_ru: c.title_ru ?? "", title_en: "", source_url: "", verses: Number(c.verses) || 0 })));
        const map: Record<string, { num: string; title: string; slug: string }> = {};
        for (const dv of d.divisions) for (const c of dv.chapters ?? []) map[c.id] = { num: dv.number, title: dv.title_ru, slug: dv.slug };
        setHierDivByCh(map);
        if (LIB) { setLibraryToc(d); publishLibraryToc(book.work, d); }
      }).catch(() => { if (LIB && live) setTocError(true); });
    return () => { live = false; };
  }, [book.work, book.hierarchical, tocRetry]);

  // Соседние главы (для нижней навигации читалки): плоский порядок чтения —
  // у иерархических книг через flatHierChapters, у плоских через chapters.
  const chapterOrder = book.hierarchical ? flatHierChapters : chapters;
  const curChIdx = chapterOrder && openChapter ? chapterOrder.findIndex((c) => c.id === openChapter.id) : -1;
  const prevChapter = chapterOrder && curChIdx > 0 ? chapterOrder[curChIdx - 1] : null;
  const nextChapter = chapterOrder && curChIdx >= 0 && curChIdx < chapterOrder.length - 1 ? chapterOrder[curChIdx + 1] : null;

  // Открыть цель (глава + стих) — для холодного входа по ссылке, QR и кнопок назад/вперёд.
  // navLock не даёт эффекту состояние→URL пушить адрес во время синхронизации ИЗ URL.
  const navLock = useRef(false);
  /* Библиотека: пока состояние не дошло до адреса, который открывают, в строку адреса не пишется ничего; «*» — номер стиха ещё ищется. */
  const goal = useRef<string | null>(null);
  const targetGeneration = useRef(0);
  useEffect(() => () => { ++targetGeneration.current; }, []);
  const [goalTick, setGoalTick] = useState(0);
  const [directTarget, setDirectTarget] = useState<DirectVerseState | null>(null);
  const [directReload, setDirectReload] = useState(0);
  /** true — идём к адресу и ещё не дошли. Дошли — строка адреса приводится к точному виду без новой записи в истории. */
  const shown = useRef("");
  const heading = (path: string): boolean => {
    shown.current = path;
    if (!LIB || !goal.current) return false;
    if (goal.current !== path) return true;
    goal.current = null;
    if (window.location.pathname !== path) replaceUrl(path);
    return true;
  };
  const openTarget = useRef<(div: string | null, chapter: string | null, verse: string | null, retry?: boolean) => void>(() => {});
  openTarget.current = (div, chapter, verse, retry = false) => {
    if (LIB) {
      const before = routeTargetRef.current;
      if ((before?.div ?? null) !== div || (before?.chapter ?? null) !== chapter || (before?.verse ?? null) !== verse) {
        const next = chapter ? { div, chapter, verse } : null;
        routeTargetRef.current = next; setTocTarget(next);
      }
      if (chapter && !chapterOrder) { ++targetGeneration.current; goal.current = null; return; }
    }
    if (LIB && !goal.current && shown.current === [bookPath(book.work), div, chapter, verse].filter(Boolean).join("/")) return;   // это место уже открыто
    const generation = ++targetGeneration.current;
    if (LIB) setDirectTarget(null);
    navLock.current = true;
    if (!chapter) { setOpenChapter(null); setReaderRef(null); navLock.current = false; goal.current = null; return; }
    /* Библиотека: оглавление уже здесь (ниже цель ждёт его), номер стиха в адресе и есть его ключ;
       у стихов, изданных вместе («16-18»), находится тот, куда входит номер из адреса. */
    if (LIB) {
      navLock.current = false;                        // замок библиотеки — goal: адрес, к которому идём
      const c = (chapterOrder ?? []).find((x) => x.id === `${book.work}.${div ? div + "." : ""}${chapter}`);
      const at = c && { divisionId: c.id, number: c.number };
      const settle = (path: string, ref: string | null) => { if (generation !== targetGeneration.current) return; goal.current = path; setReaderRef(ref); setGoalTick((n) => n + 1); };
      setOpenChapter(c ?? null);
      if (!c || !verse || c.prose) { settle(c ? chapterPath(book.work, at) : bookPath(book.work), null); return; }
      goal.current = "*";
      setReaderRef(null);
      setGoalTick((n) => n + 1);
      const pathname = window.location.pathname;
      const target = { phase: "loading" as const, div, chapter, verse, generation, pathname };
      const current = () => generation === targetGeneration.current && pathname === window.location.pathname;
      setDirectTarget(target);
      if (retry) setDirectReload(x => x + 1);
      readingFetch(api(`/books/${book.work}/division/${c.id}/read`), retry ? { cache: "reload" } : undefined)
        .then((r) => { if (!r.ok) throw new Error(String(r.status)); return r.json(); })
        .then((d) => {
          if (!current()) return;
          const checked = confirmedChapterContents(d, book.work, c, !!book.hierarchical || (chapterOrder?.length ?? 0) > 1);
          const ref = verseIn(checked.rows, verse), path = ref && versePath(book.work, at, ref);
          if (ref && path) {
            if (retry && document.activeElement?.closest(".rd-chapter [data-read-scroll]")) readerNavigationFocus.current = -1;
            setDirectTarget(null); settle(path, ref); return;
          }
          if (!checked.complete || ref) throw new Error("Incomplete target chapter");
          // Пока отдельная нормализация URL не принята, encoded не является доказанным отсутствием.
          setDirectTarget({ ...target, phase: verse.includes("%") ? "unresolved" : "missing" });
        })
        .catch(() => { if (current()) setDirectTarget({ ...target, phase: "error" }); });
      return;
    }
    /* ЗКН-Н079 · АДРЕС СТИХА У КАЖДОЙ КНИГИ СВОЙ.
     * Ключ РАЗДЕЛА-главы в БД = work.<песнь/лила>.<глава> (напр. "sb.9.8",
     * "cc.madhya.6", "cb.adi.1") — С префиксом работы, его можно достроить из
     * адреса. А вот ref СТИХА у каждой книги СВОЙ и часто человекочитаемый
     * ("9.8.11" у ШБ — без префикса; "БГ 2.13", "Ади 1.94" — с кириллицей).
     * Достроить ref из адреса НЕЛЬЗЯ. Единственный источник истинного ref —
     * список стихов главы: тянем /read по достроенному id раздела и матчим
     * resolveVerseRef по номеру стиха. /toc — лишь для заголовка (не для стиха). */
    if (book.hierarchical) {
      const chapId = `${book.work}.${div}.${chapter}`;                 // "sb.9.8"
      setOpenChapter({ id: chapId, number: chapter ?? "", title_ru: "", title_en: "", source_url: "", verses: 0 });
      if (verse) {
        readingFetch(api(`/books/${book.work}/division/${chapId}/read`))
          .then((r) => r.json())
          .then((rd) => {
            const vs = (rd.verses ?? []) as ChapterVerse[];
            setReaderRef(resolveVerseRef(vs, verse) || `${div}.${chapter}.${verse}`);
          })
          .catch(() => { setReaderRef(`${div}.${chapter}.${verse}`); })
          .finally(() => { navLock.current = false; });
      } else { setReaderRef(null); navLock.current = false; }
      readingFetch(api(`/books/${book.work}/toc`))
        .then((r) => r.json())
        .then((d: CcToc) => {
          const dv = (d?.divisions ?? []).find((x) => x.id.split(".").pop() === div || x.slug === div) ?? null;
          const c = dv?.chapters?.find((x) => x.number === chapter) ?? null;
          if (c) setOpenChapter((prev) => (prev && prev.id === chapId ? { ...prev, title_ru: c.title_ru, verses: c.verses } : prev));
        })
        .catch(() => {});
      return;
    }
    const ch = (chapters ?? []).find((x) => x.number === chapter)
      ?? { id: `${book.work}.${chapter}`, number: chapter ?? "", title_ru: "", title_en: "", source_url: "", verses: 0 };
    setOpenChapter(ch);
    if (verse) {
      readingFetch(api(`/books/${book.work}/chapters/${chapter}/read`))
        .then((r) => r.json())
        .then((d) => {
          const vs = (d.verses ?? []) as ChapterVerse[];
          setReaderRef(resolveVerseRef(vs, verse) || `${chapter}.${verse}`);
        })
        .catch(() => { setReaderRef(`${chapter}.${verse}`); })
        .finally(() => { navLock.current = false; });
    } else { setReaderRef(null); navLock.current = false; }
  };

  /* ЗКН-Н059 · АДРЕС ЕСТЬ ИСТИНА ЭКРАНА.
   *
   * Здесь стоял флаг `didInitTarget` — «открыть цель ОДИН РАЗ за жизнь
   * компонента». Он и был багом, который founder ловил месяцами:
   *
   *   1. открыл книгу, читаешь главу        → флаг поднят
   *   2. пошёл в избранное, тапнул СТИХ     → адрес сменился на /кн/1/1
   *   3. книга уже смонтирована             → эффект ВИДИТ ФЛАГ И МОЛЧИТ
   *   4. остался на ГЛАВЕ                   ← «попадает на главу, а не на стих»
   *
   * Экран, который открывается тапом, но НЕ ОТКРЫВАЕТСЯ ПО СВОЕМУ ЖЕ АДРЕСУ, —
   * не экран, а состояние. Ссылка на него — ложь: из избранного, из шаринга,
   * из истории браузера человек попадёт не туда.
   *
   * Открываем цель на КАЖДОЕ ИЗМЕНЕНИЕ АДРЕСА. Подпись цели не даёт дёргать
   * загрузку на повторных рендерах с тем же адресом.
   */
  const lastTarget = useRef<string>("");
  useEffect(() => {
    const requested = LIB ? routeTargetRef.current : initialTarget;
    if (!requested?.chapter) { lastTarget.current = ""; if (LIB) { ++targetGeneration.current; goal.current = null; setDirectTarget(null); } return; }
    if (LIB && !chapterOrder) return;                 // вид главы (стихи или проза) знает оглавление
    // openTarget сам достраивает главу и тянет стихи — ждать загрузку оглавления
    // (chapters) не нужно: иначе БГ на холодном входе не открывался («через раз»).
    const sig = [requested.div ?? "", requested.chapter, requested.verse ?? ""].join("|");
    if (sig === lastTarget.current) return;           // тот же адрес — не перезапускаем
    lastTarget.current = sig;
    openTarget.current(requested.div ?? null, requested.chapter, requested.verse);
  }, [chapters, flatHierChapters, initialTarget, book.hierarchical]);

  // Состояние → URL: уникальный адрес для каждой главы/стиха.
  //   ПКП:           /book/<work>/{ch}, /book/<work>/{ch}/{v}
  //   иерархические: /book/<work>/{lila}/{ch}, /book/<work>/{lila}/{ch}/{v}
  // Прыжок стих↔стих → replace (чтобы «назад» от стиха вёл к ГЛАВЕ, не к соседнему стиху).
  useEffect(() => {
    if (navLock.current || typeof window === "undefined") return;
    // A late chapter/contents response cannot write the old book into a shelf entry after Back.
    if (LIB && parseBookPath(window.location.pathname)?.work !== book.work) return;
    if (book.hierarchical) {
      // На прямом входе дождаться оглавления: иначе push книги и replace главы
      // создают две одинаковые записи главы и «Назад» не выходит из неё.
      if (darkLibrary && tocTarget?.chapter && !chapterOrder) return;
      const base = bookPath(book.work);
      let path = base;
      /* ЗКН-Н079 + ЗКН-Н092: адрес строит ОДИН модуль по ключу раздела (id + number).
       * Раньше здесь стояла своя сборка из id и хвоста ref — третий построитель, и он
       * расходился с построителем закладки (см. ЗКН-Н092 в bookPath.ts). */
      if (openChapter) {
        const ck = { divisionId: openChapter.id, number: openChapter.number };
        path = (readerRef ? versePath(book.work, ck, readerRef) : null) ?? chapterPath(book.work, ck, readerRef);
      }
      if (heading(path)) return;
      const cur = window.location.pathname;
      if (cur === path) { audioNavRef.current = false; return; }
      /* ЗКН-Н023: адрес стиха иерархической книги — /<книга>/<лила>/<глава>/<стих>.
       * Проверка шла по мёртвой схеме `/book/<шифр>/…` и не срабатывала никогда:
       * каждый стих ПЛОДИЛ запись истории вместо замены. «Назад» из книги вело
       * не наружу, а по всем пролистанным стихам подряд. */
      // ЗКН-Н092: «это адрес стиха?» решает тот же разбор, что и роутер (parseBookPath),
      // а не самодельная регулярка — она уже один раз не срабатывала никогда (ЗКН-Н023).
      const isVerse = (p: string) => pathReachesVerse(book.work, p);
      if (audioNavRef.current || (isVerse(cur) && isVerse(path))) replaceUrl(path);
      else pushUrl(path);
      audioNavRef.current = false;
      return;
    }
    if (!chapters) return;
    const base = bookPath(book.work);
    let path = base;
    /* ЗКН-Н092 · ГЛАВА ПЛОСКОЙ КНИГИ — ЭТО `divisions.number`, А НЕ ЦИФРЫ ИЗ REF.
     *
     * Здесь глава выводилась цифрами из readerRef: срезали нецифровой префикс и
     * брали первый дотированный сегмент.
     * Для «НП preface.9» это давало /nectar-of-devotion/9 — адрес ДРУГОЙ, реально
     * существующей главы 9 (у предисловия number «-2»). Для Прабхупада-лиламриты
     * («ПЛ 1.5.10», id раздела spl.1.5, number 9) — адрес главы 1 и «стиха 5.10».
     * Номер главы знает открытый раздел — берём его, а не строку. */
    if (readerRef) {
      const ck = { divisionId: openChapter?.id ?? null, number: openChapter?.number ?? null };
      path = versePath(book.work, ck, readerRef) ?? chapterPath(book.work, ck, readerRef);
    } else if (openChapter) {
      path = chapterPath(book.work, { divisionId: openChapter.id, number: openChapter.number });
    }
    if (heading(path)) return;
    const cur = window.location.pathname;
    if (cur === path) { audioNavRef.current = false; return; }
    // ЗКН-Н092: «адрес стиха?» — общий разбор, а не регулярка на \d+ (главы бывают
    // «-2» у предисловий, и регулярка их не узнавала).
    const isVerse = (p: string) => pathReachesVerse(book.work, p);
    if (audioNavRef.current || (isVerse(cur) && isVerse(path))) replaceUrl(path);
    else pushUrl(path);
    audioNavRef.current = false;
  }, [openChapter, readerRef, chapters, book.hierarchical, book.work, book.prose, goalTick]);

  // Единая кнопка «назад» внутри книги: стих → глава → книга → откуда пришли.
  // Обычный случай — pop общего стека (canGoBack). На холодном входе (прямой
  // URL/QR, под нами нет записи приложения) спускаемся на уровень вручную через replace.
  const openDirectChapter = () => {
    if (!directTarget || directTarget.generation !== targetGeneration.current || directTarget.pathname !== window.location.pathname || !openChapter) return;
    ++targetGeneration.current;
    setDirectTarget(null); setReaderRef(null);
    goal.current = chapterPath(book.work, { divisionId: openChapter.id, number: openChapter.number });
    setGoalTick(x => x + 1);
  };
  const retryToc = () => {
    if (LIB && tocError) {
      retryReaderFocus(bookContentRef.current);
      if (tocTarget?.verse) readerNavigationFocus.current = -1;
      setTocError(false); setTocRetry(x => x + 1);
    }
  };
  const goBack = () => {
    if (typeof window === "undefined") return;
    if (LIB) cancelVerseNavigation();
    if (canGoBack()) { window.history.back(); return; }
    const base = bookPath(book.work);
    // ЗКН-Н092: спуск на уровень главы — общий построитель (иерархия внутри него).
    const chPath = () => (openChapter ? chapterPath(book.work, { divisionId: openChapter.id, number: openChapter.number }) : base);
    if (LIB && directTarget) { openDirectChapter(); return; }
    if (readerRef) { setReaderRef(null); replaceUrl(chPath()); return; }
    if (openChapter) { setOpenChapter(null); replaceUrl(base); return; }
    onBack();
  };

  // «К главе»: детерминированный переход стих → глава (НЕ history.back, который на
  // холодном входе/из карточки уводит к источнику, а не в главу). Закрываем стих,
  // оставляя открытую главу; URL заменяем на адрес главы. Если глава не задана
  // (редкий случай межглавной навигации) — выводим её из ссылки стиха.
  const goToChapter = () => {
    if (!readerRef) return;
    if (LIB) cancelVerseNavigation();
    setChapterScrollTo(readerRef); // проскроллить главу к этому стиху
    if (openChapter) {
      replaceUrl(chapterPath(book.work, { divisionId: openChapter.id, number: openChapter.number }));
      setReaderRef(null);
      return;
    }
    /* Глава не задана (редкий случай межглавной навигации) — выводим её из ref.
     * ЗКН-Н092: у плоской книги цифры ref НЕ ключ главы, поэтому без открытого
     * раздела честнее вернуться к книге, чем открыть чужую главу. */
    if (book.hierarchical) {
      const pr = readerRef.split(".");           // ["cc","adi","2","45"]
      if (pr.length >= 4) { openTarget.current(pr[1], pr[2], null); return; }
    }
    setReaderRef(null);
    replaceUrl(bookPath(book.work));
  };

  // «К содержанию»: детерминированный переход глава → оглавление. Подсвечиваем главу,
  // на которой только что были (зеркало «К главе» из стиха), и закрываем читалку.
  // URL заменяем на адрес книги ДО закрытия — тогда state→URL-эффект видит совпадение
  // и не пушит дубль (как в goToChapter).
  const toContents = (chId: string) => {
    setContentsFlashId(chId);
    setTab("contents");
    replaceUrl(bookPath(book.work));
    setOpenChapter(null);
    setReaderRef(null);
  };

  /* URL → состояние при «назад/вперёд» (в пределах книги).
   *
   * ЗКН-Н002: свой `popstate` здесь ЗАПРЕЩЁН — два слушателя одного события
   * race-ятся, порядок не гарантирован. Владелец `popstate` — App; он разбирает
   * маршрут и ТОЛЬКО ПОТОМ оповещает подписчиков. Порядок детерминирован. */
  useEffect(() => subscribeNav((path) => {
    if (LIB) cancelVerseNavigation();
    const base = bookPath(book.work);
    if (!path.startsWith(base)) return;
    if (book.prose && !LIB) return;       // прозовые книги не используют глубоких URL глав
    /* ⚠️ ЗКН-Н025 — ИНДЕКСЫ СЪЕХАЛИ НА ОДИН. ГЛАВЫ И СТИХИ НЕ ОТКРЫВАЛИСЬ.
     *
     * Разбор был написан под СТАРУЮ схему `/book/<шифр>/<глава>/<стих>`:
     *     ["", "book", "bg", "2", "13"]  →  глава в parts[3], стих в parts[4]
     *
     * После переезда книга живёт в КОРНЕ (ЗКН-Н023):
     *     /bhagavad-gita/2/13  →  ["", "bhagavad-gita", "2", "13"]
     *                             глава в parts[2], стих в parts[3]
     *
     * Папки `/book/` больше нет — а индексы остались от неё. Книга читала
     * ПУСТОТУ и никуда не переходила. Опять одно и то же: адрес переехал,
     * читатель остался. */
    // ЗКН-Н092: адрес разбирает ТОТ ЖЕ модуль, что его строит (parseBookPath) —
    // индексы сегментов больше не живут копией в каждом читателе (ЗКН-Н025 был именно про это).
    const t = parseBookPath(path)?.target;
    openTarget.current(t?.div ?? null, t?.chapter ?? null, t?.verse ?? null);
  }), [book.hierarchical, book.work, book.prose]);

  const openChapterByNumber = (num: string) => {
    const c = chapters?.find((x) => x.number === num);
    if (c) setOpenChapter(c);
  };
  const n = book.covers.length;

  useEffect(() => {
    const main = document.querySelector("main");
    if (!main) return;
    const onScroll = () => setScrolled(main.scrollTop > 60);
    main.addEventListener("scroll", onScroll, { passive: true });
    return () => main.removeEventListener("scroll", onScroll);
  }, []);

  const [toast, setToast] = useState<string | null>(null);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const flash = (msg: string) => {
    setToast(msg);
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(null), 2200);
  };

  const navigateVerse = (ref: string) => {
    const buttons = darkLibrary ? bookContentRef.current?.parentElement?.querySelectorAll<HTMLButtonElement>(".rd-verse > nav button, .rd-verse > [data-read-scroll] > nav button") : null;
    const i = buttons ? Array.from(buttons).findIndex(b => b === document.activeElement) : -1;
    if (!LIB) { if (darkLibrary) readerNavigationFocus.current = i >= 0 ? i : null; setReaderRef(ref); return; }
    cancelVerseNavigation();
    if (!chapterOrder || !readerRef) { flash(tx("Не удалось загрузить стих.")); return; }
    const request = new AbortController(), origin = window.location.href;
    verseNavigationRequest.current = request; setVerseNavigationPending(true);
    const current = () => verseNavigationRequest.current === request && !request.signal.aborted && window.location.href === origin;
    void resolveVerseNavigation(book.work, ref, chapterOrder, request.signal).then(target => {
      if (!current()) return;
      // Both state values are changed together; the existing single URL builder
      // performs the canonical replace (verse-to-verse) using the new chapter.
      verseNavigationRequest.current = null; setVerseNavigationPending(false);
      readerNavigationFocus.current = i >= 0 ? i : null;
      setChapterScrollTo(null); setOpenChapter(target.chapter); setReaderRef(target.ref);
    }).catch(() => {
      if (current()) flash(tx("Не удалось загрузить стих."));
    }).finally(() => {
      if (verseNavigationRequest.current === request) { verseNavigationRequest.current = null; setVerseNavigationPending(false); }
    });
  };

  useEffect(() => {
    if (bookPrint) {
      const name = bookFullTitle(book);
      pdfCancel.current = false;
      setPdfHidden(false);
      const ac = new AbortController();
      pdfAbort.current = ac;
      void downloadServerPdf(`/pdf?kind=book&work=${encodeURIComponent(book.work)}&v=${PDF_CACHE_REV}`, `${name}.pdf`, { onStatus: flash, onProgress: updateBookPct, signal: ac.signal, fallback: LIB ? undefined : () => { if (bookPrintRef.current) exportToPdf(bookPrintRef.current, { title: name }); } })
        .finally(() => { pdfAbort.current = null; });
      setBookPrint(null);
    }
  }, [bookPrint, book.titleLine1, book.titleLine2]);

  const buildBookPdf = async () => {
    if (!chapters || chapters.length === 0) { flash(tx("Книга ещё загружается…")); return; }
    flash(tx("Готовлю PDF всей книги…"));
    try {
      const entries = await Promise.all(
        chapters.map(async (c) => {
          const r = await readingFetch(api(`/books/${book.work}/chapters/${c.number}/read`));
          const d = await r.json();
          return [c.number, (d.verses ?? []) as ChapterVerse[]] as const;
        }),
      );
      const versesByCh: Record<string, ChapterVerse[]> = {};
      for (const [num, vs] of entries) versesByCh[num] = vs;
      setBookPrint({ chapters, versesByCh });
    } catch {
      flash(tx("Не удалось собрать книгу"));
    }
  };

  // ЧЧ: книга слишком велика для одного PDF — несколько файлов по лилам (большие
  // режутся по объёму), серверный рендер с клиентским запасным путём. Единый
  // источник с лентой (ВКП) — см. downloadCcBookPdf.
  const downloadCcBook = async () => {
    setPdfHidden(false);
    await downloadCcBookPdf({
      work: book.work, book, bookTitle: bookShareTitle(book),
      onStatus: flash, onProgress: updateBookPct, onTitle: setBookPctTitle,
      cancelRef: pdfCancel, abortRef: pdfAbort,
    });
    setPdfHidden(false);
  };
  const cancelPdf = () => { pdfCancel.current = true; pdfAbort.current?.abort(); setBookPct(0); setPdfHidden(false); };

  const shareBook = async () => {
    const shareUrl = typeof window !== "undefined" ? window.location.href : url("/");
    const payload = { title: bookShareTitle(book), text: book.description, url: shareUrl };
    if (LIB) {
      const opener = Array.from(bookContentRef.current?.querySelectorAll<HTMLButtonElement>(".bk-hero button") ?? []).find(b => b.getAttribute("aria-label") === tx("Ещё")) ?? null;
      await shareLibraryLink(payload, opener, flash); return;
    }
    try {
      if (typeof navigator !== "undefined" && (navigator as Navigator).share) {
        await (navigator as Navigator).share(payload);
        return;
      }
    } catch { /* user cancelled — fall through */ }
    try {
      await navigator.clipboard.writeText(shareUrl);
      flash(tx("Ссылка скопирована"));
    } catch {
      flash(shareUrl);
    }
  };

  const verseOfDay = () => {
    const now = new Date();
    const day = Math.floor((now.getTime() - new Date(now.getFullYear(), 0, 0).getTime()) / 86400000);
    return DEMO_REFS[day % DEMO_REFS.length] ?? tx("БГ 1.1");
  };

  const menuAction = (id: string) => {
    setMoreOpen(false);
    if (id === "note") {
      requestNote({ kind: "book", ref: `book:${book.work}`, title: bookFullTitle(book), subtitle: book.tagline, href: bookPath(book.work) });
      return;
    }
    if (id === "share") { void shareBook(); return; }
    if (id === "pdf") { void downloadBookPdf({ work: book.work, book, onStatus: flash, onProgress: updateBookPct, onTitle: setBookPctTitle, cancelRef: pdfCancel, abortRef: pdfAbort }); return; }
    if (id === "qr") {
      openQr(url(bookPath(book.work)), {
        kind: "book",
        bookTitle: bookFullTitle(book),
        tagline: book.tagline,
        cover: book.covers[0],
      });
      return;
    }
    if (id === "order") { const p = bookProduct(book.work); if (p) addToCart(p); onOpenCart(); return; }
    if (id === "donate") { onDonate(); return; }
    if (id === "report") { setReportOpen(true); return; }
  };

  return (
    <div className="bk" data-reader-layer={darkLibrary ? (readerRef ? "verse" : openChapter ? "chapter" : undefined) : undefined} style={{ position: "relative", minHeight: "100%", background: PAPER, paddingBottom: "calc(env(safe-area-inset-bottom,0px) + 32px)" }}>
      {/* scroll-aware top bar — persistent back; all actions live in the card below */}
      <header style={{ position: "sticky", top: 0, zIndex: 30, height: 52, display: "flex", alignItems: "center", gap: 4, padding: "0 14px", transition: "background .2s, border-color .2s", background: scrolled ? "var(--rd-bar, rgba(255,255,255,0.82))" : "transparent", backdropFilter: scrolled ? "blur(40px) saturate(180%)" : "none", WebkitBackdropFilter: scrolled ? "blur(40px) saturate(180%)" : "none", borderBottom: "0.5px solid transparent" }}>
        <button type="button" aria-label={tx("Назад")} onClick={LIB ? goBack : onBack} style={{ display: "grid", height: 38, width: 38, placeItems: "center", borderRadius: "50%", border: "none", background: "var(--rd-fill, rgba(0,0,0,0.05))", color: INK, cursor: "pointer", flexShrink: 0 }}><BackIcon size={22} /></button>
        {scrolled && <div style={{ flex: 1, minWidth: 0, fontSize: "var(--text-callout)", fontWeight: 700, letterSpacing: "-0.01em", color: INK, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{bookFullTitle(book)}</div>}
      </header>

      <div ref={bookContentRef} className="bk-body">
        {LIB && tocTarget?.chapter && !chapterOrder ? <div style={{ maxWidth: 680, margin: "0 auto", padding: "24px 22px", textAlign: "center" }}>
          <h1 tabIndex={-1} style={{ margin: "18px 0 12px", color: INK, fontSize: "var(--text-title2)" }}>{bookFullTitle(book)}</h1>
          {tocError ? <LibraryLoadError message={tx("Не удалось загрузить оглавление.")} onRetry={retryToc} onChapter={() => replaceUrl(bookPath(book.work))} chapterLabel={tx("К книге")} /> : <p role="status" style={{ color: INK2, margin: "40px 0" }}>{tx("Загрузка оглавления…")}</p>}
        </div> : <>
        {/* HERO — the SAME card module as the feed (ВКП); single source from books.ts */}
        <div className="bk-hero" style={{ padding: "2px 16px 6px" }}>
          <BookHeroCard book={book} topLeft={book.publisher === "bbt" ? <LogoMark src="/bbt.svg" label="The Bhaktivedanta Book Trust" height={26} color="#fff" /> : undefined} flash={flash} onMenuSelect={menuAction} canOrder={!!bookProduct(book.work)} onListen={AUDIO_WORKS[book.work] ? undefined : () => flash(tx("Аудиокнига — скоро"))} />
        </div>

        <BookTabs active={tab} onChange={(id) => setTab(id)} tabs={BOOK_TABS.filter((t) => (t.id !== "reviews" || LANG === "ru") && (t.id !== "reviews" || REVIEWED_WORKS.has(book.work) || !!BOOK_REVIEWS[book.work]) && (t.id !== "contents" || !book.noText) && (t.id !== "author" || !book.noText))} />

        <div className="bk-tab">
          {tab === "contents" && (book.hierarchical
            ? <CcContents work={book.work} libraryToc={libraryToc} libraryError={tocError} onRetryToc={retryToc} onOpenChapter={setOpenChapter} flashId={contentsFlashId} onConsumeFlash={() => setContentsFlashId(null)} />
            : <Contents chapters={chapters} tocError={tocError} onRetryToc={retryToc} journalLink={LIB ? journalCollection(book.work, LANG) : null} onOpenChapter={setOpenChapter} prose={book.prose} flashId={contentsFlashId} onConsumeFlash={() => setContentsFlashId(null)} />)}
          {tab === "overview" && (about ? about : book.work === "brs" ? <NodOverview book={book} /> : book.work === "sb" ? <SbOverview book={book} /> : book.work === "cc" ? <CcOverview book={book} /> : book.work === "bg" ? <Overview book={book} /> : book.noText ? <AudiobookOverview book={book} /> : <GenericOverview book={book} />)}
          {tab === "author" && (author ? author : book.work === "spl" ? <SplAuthor /> : <Author />)}
          {tab === "reviews" && REVIEWED_WORKS.has(book.work) && (book.work === "brs" ? <NodReviews /> : book.work === "sb" ? <SbReviews /> : book.work === "cc" ? <CcReviews /> : book.work === "seventh-goswami" ? <SeventhGoswamiReviews /> : BOOK_REVIEWS[book.work] ? <GenericReviews data={BOOK_REVIEWS[book.work]} /> : <Reviews />)}
        </div></>}
      </div>

      <Toast msg={LIB && verseNavigationPending ? tx("Загрузка стиха…") : toast} />
      {bookPct > 0 && !pdfHidden && (LIB ? <LibraryPdfProgress title={bookPctTitle} pct={bookPct} onCancel={cancelPdf} onHide={hideLibraryPdf} origin={pdfOrigin.current} /> :
        <div style={{ position: "fixed", inset: 0, zIndex: 3000, display: "flex", alignItems: "center", justifyContent: "center", background: "rgba(0,0,0,0.45)" }}>
          <div style={{ position: "relative", width: 300, maxWidth: "calc(100% - 48px)", background: "#fff", borderRadius: 20, padding: "26px 22px 20px", boxShadow: "0 20px 60px rgba(0,0,0,0.35)", fontFamily: "var(--font-text)", textAlign: "center" }}>
            <button type="button" aria-label={tx("Отменить загрузку")} onClick={cancelPdf} style={{ position: "absolute", top: 12, right: 12, width: 28, height: 28, borderRadius: "50%", border: "none", background: "rgba(0,0,0,0.06)", color: "#6e6e73", cursor: "pointer", display: "grid", placeItems: "center", fontSize: "var(--text-body)", lineHeight: 1, WebkitTapHighlightColor: "transparent" }}>×</button>
            <div style={{ fontSize: "var(--text-callout)", fontWeight: 700, lineHeight: 1.3, letterSpacing: "-0.01em", color: "#1d1d1f", padding: "0 8px", textWrap: "balance" }}>{bookPctTitle}</div>
            <div style={{ fontSize: "var(--text-caption)", color: "#8e8e93", marginTop: 5 }}>{tx("Это может занять 1–2 минуты")}</div>
            <div style={{ marginTop: 16, height: 8, borderRadius: 999, background: "#ececed", overflow: "hidden" }}>
              <div style={{ width: `${bookPct}%`, height: "100%", background: "var(--color-gold)", borderRadius: 999, transition: "width 0.4s var(--ease-ios)" }} />
            </div>
            <div style={{ marginTop: 8, fontSize: "var(--text-footnote)", fontWeight: 700, color: "#9c7c15" }}>{bookPct}%</div>
            <button type="button" onClick={() => setPdfHidden(true)} style={{ marginTop: 14, width: "100%", padding: "10px 0", borderRadius: 12, border: "none", background: "#f2f2f7", color: "#1d1d1f", fontFamily: "var(--font-text)", fontSize: "var(--text-subhead)", fontWeight: 600, cursor: "pointer", WebkitTapHighlightColor: "transparent" }}>{tx("Свернуть")}</button>
          </div>
        </div>
      )}
      {bookPct > 0 && pdfHidden && (
        <button ref={LIB ? pdfResume : undefined} className={LIB ? "lib-pdf-resume" : undefined} type="button" onClick={() => setPdfHidden(false)} style={{ position: "fixed", left: "50%", transform: "translateX(-50%)", bottom: "calc(84px + env(safe-area-inset-bottom))", zIndex: 3000, display: "flex", alignItems: "center", gap: 9, padding: "9px 14px", borderRadius: 999, border: "none", background: "#1d1d1f", color: "#fff", fontFamily: "var(--font-text)", fontSize: "var(--text-footnote)", fontWeight: 600, boxShadow: "0 8px 24px rgba(0,0,0,0.3)", cursor: "pointer", maxWidth: "86vw", WebkitTapHighlightColor: "transparent" }}>
          <span aria-hidden style={{ width: 8, height: 8, borderRadius: "50%", background: "var(--color-gold)", flexShrink: 0 }} />
          <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{bookPctTitle} · {bookPct}%</span>
        </button>
      )}
      {openChapter && (book.prose || openChapter.prose
        ? <ProseChapterPage activeLayer={!LIB || (!readerRef && goal.current !== "*")} chapterBar={darkLibrary && !readerRef ? verseBar : undefined} Heading={darkLibrary && readerRef ? "h2" : "h1"} splitReader={darkLibrary && readerOpen && !narrowReader} chapter={openChapter} chapters={chapterOrder} bookTitle={bookFullTitle(book)} work={book.work} onBack={goBack} onMenuAction={menuAction} onQr={openQr} flash={flash} onOpenChapter={setOpenChapter} onToContents={toContents} />
        : <ChapterPage directTarget={LIB ? directTarget : null} directReload={directReload} onRetryTarget={() => { if (directTarget && directTarget.generation === targetGeneration.current && directTarget.pathname === window.location.pathname) openTarget.current(directTarget.div, directTarget.chapter, directTarget.verse, true); }} onChapterTarget={openDirectChapter} activeLayer={!LIB || (!readerRef && goal.current !== "*")} chapterBar={darkLibrary && !readerRef ? verseBar : undefined} darkLibrary={darkLibrary} Heading={darkLibrary && readerRef ? "h2" : "h1"} splitReader={darkLibrary && readerOpen && !narrowReader} chapter={openChapter} chapters={chapters} hierOrder={hierOrder} hierWeights={hierWeights} divisionInfo={hierDivByCh && openChapter ? (hierDivByCh[openChapter.id] ?? null) : null} bookTitle={bookFullTitle(book)} work={book.work} hierarchical={!!book.hierarchical} onOpenVerse={(ref) => { if (darkLibrary) { readerReturnRef.current = ref; const rows = bookContentRef.current?.parentElement?.querySelectorAll<HTMLElement>(".rd-chapter [data-vref]"); readerReturnFocus.current = rows ? Array.from(rows).find((el) => el.dataset.vref === ref)?.querySelector<HTMLElement>("button") ?? null : null; const scroll = readerReturnFocus.current?.closest(".rd-chapter")?.querySelector<HTMLElement>(":scope > div"); readerReturnTop.current = !narrowReader && scroll && readerReturnFocus.current ? readerReturnFocus.current.getBoundingClientRect().top - scroll.getBoundingClientRect().top : null; } setReaderRef(ref); }} onBack={goBack} onMenuAction={menuAction} onQr={openQr} flash={flash} scrollToVerse={chapterScrollTo} onConsumeScroll={() => setChapterScrollTo(null)} prevChapter={prevChapter} nextChapter={nextChapter} onOpenChapter={setOpenChapter} onToContents={toContents} />)}
      {readerRef && <VerseReader captureVerse={captureVerse} navigationPending={verseNavigationPending} verseBar={verseBar} key={readerRef} semanticHeading={darkLibrary} splitReader={darkLibrary && !narrowReader} navigationFocus={darkLibrary ? readerNavigationFocus.current : null} onConsumeNavigationFocus={() => { readerNavigationFocus.current = null; }} refStr={readerRef} bookTitle={bookFullTitle(book)} work={book.work} chapters={chapters} hierOrder={hierOrder} hierWeights={hierWeights} hierDivByCh={hierDivByCh} onNavigate={navigateVerse} onClose={goBack} onToChapter={goToChapter} flash={flash} onMenuAction={menuAction} onQr={openQr} />}
      {bookPrint && (
        <div ref={bookPrintRef} aria-hidden style={{ position: "fixed", left: -10000, top: 0, width: 760 }}>
          <BookPrint book={book} chapters={bookPrint.chapters} versesByCh={bookPrint.versesByCh} />
        </div>
      )}
      {qr && <ReaderQr url={qr.url} data={qr.data} onClose={() => setQr(null)} />}
      <ReportSheet open={reportOpen} onClose={() => setReportOpen(false)} context={readerRef ? readerRef : openChapter ? tx("{0}, глава {1}", bookFullTitle(book), openChapter.number) : bookFullTitle(book)} />
    </div>
  );
}

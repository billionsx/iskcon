/**
 * Gallery — серия снимков одной лентой, как на продуктовой странице: крупный кадр,
 * следующий выглядывает справа, под лентой — тихий счётчик. Тап открывает просмотр на
 * весь экран с тем же горизонтальным листанием.
 *
 * Зачем: перенесённые страницы несли по 30–48 фотографий подряд, каждая во всю ширину.
 * Человек листал экран за экраном и терял текст. Серия — одно место на странице.
 */
import { tx } from "../i18n";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import "./gallery.css";

function CloseGlyph() {
  return <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden><path d="M6 6l12 12M18 6L6 18" fill="none" stroke="currentColor" strokeWidth={1.9} strokeLinecap="round" /></svg>;
}

export function Lightbox({ images, start, onClose, captions }: { images: string[]; start: number; onClose: () => void; captions?: (string | null)[] }) {
  const ref = useRef<HTMLDivElement>(null);
  const [idx, setIdx] = useState(start);
  useEffect(() => {
    const el = ref.current;
    if (el) el.scrollLeft = start * el.clientWidth;
    const onKey = (e: KeyboardEvent) => {
      // Escape закрывает просмотр, а не всю страницу под ним: у страницы свой слушатель той же клавиши.
      if (e.key === "Escape") { e.stopImmediatePropagation(); onClose(); }
      if (el && (e.key === "ArrowRight" || e.key === "ArrowLeft")) el.scrollBy({ left: (e.key === "ArrowRight" ? 1 : -1) * el.clientWidth, behavior: "smooth" });
    };
    window.addEventListener("keydown", onKey, true);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { window.removeEventListener("keydown", onKey, true); document.body.style.overflow = prev; };
  }, [start, onClose]);
  // В тело документа: предок с transform/will-change (появление сцен презентации) становится опорой
  // для position:fixed, и просмотр вставал «криво» — внутри ленты, а не на весь экран (25.12.2026).
  return createPortal(
    <div role="dialog" aria-modal="true" aria-label={tx("Просмотр фотографий")}
      style={{ position: "fixed", inset: 0, zIndex: 120, background: "rgba(0,0,0,0.96)", display: "flex", flexDirection: "column", animation: "fadein .18s ease" }}>
      <div style={{ flexShrink: 0, display: "flex", alignItems: "center", justifyContent: "space-between", padding: "calc(env(safe-area-inset-top,0px) + 6px) 8px 6px" }}>
        <button type="button" aria-label={tx("Закрыть")} onClick={onClose}
          style={{ display: "grid", placeItems: "center", width: 40, height: 40, borderRadius: "50%", border: "none", background: "rgba(255,255,255,0.16)", color: "rgba(255,255,255,0.96)", cursor: "pointer" }}>
          <CloseGlyph />
        </button>
        <div style={{ paddingRight: 12, color: "rgba(255,255,255,0.72)", fontFamily: "var(--font-text)", fontSize: "var(--text-subhead)", fontVariantNumeric: "tabular-nums" }}>{idx + 1}{tx(" из ")}{images.length}</div>
      </div>
      <div ref={ref} onScroll={(e) => { const el = e.currentTarget; setIdx(Math.max(0, Math.min(images.length - 1, Math.round(el.scrollLeft / Math.max(1, el.clientWidth))))); }}
        style={{ flex: 1, minHeight: 0, display: "flex", overflowX: "auto", overflowY: "hidden", scrollSnapType: "x mandatory", WebkitOverflowScrolling: "touch", scrollbarWidth: "none" }}>
        {images.map((src, i) => (
          <div key={i} onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
            style={{ flex: "0 0 100%", height: "100%", minHeight: 0, overflow: "hidden", scrollSnapAlign: "center", scrollSnapStop: "always", padding: "0 0 calc(env(safe-area-inset-bottom,0px) + 12px)" }}>
            {Math.abs(i - idx) <= 2 ? <img src={src} alt="" style={{ width: "100%", height: "100%", minHeight: 0, objectFit: "contain", display: "block" }} /> : null}
          </div>
        ))}
      </div>
      {captions?.[idx] && (
        <div style={{ flexShrink: 0, padding: "10px 20px calc(env(safe-area-inset-bottom,0px) + 16px)", textAlign: "center", color: "rgba(255,255,255,0.92)",
          fontFamily: "var(--font-text)", fontSize: "var(--text-callout)", fontWeight: "var(--weight-semibold)" }}>{captions[idx]}</div>
      )}
      {images.length > 1 && (["prev", "next"] as const).map((d) => (
        <button key={d} type="button" className="lb-arrow" aria-label={d === "prev" ? tx("Предыдущая") : tx("Следующая")}
          disabled={d === "prev" ? idx === 0 : idx >= images.length - 1}
          onClick={() => ref.current?.scrollBy({ left: (d === "prev" ? -1 : 1) * (ref.current?.clientWidth ?? 0), behavior: "smooth" })}
          style={{ position: "absolute", top: "50%", [d === "prev" ? "left" : "right"]: 16, width: 44, height: 44, marginTop: -22, borderRadius: "50%", border: "none", cursor: "pointer",
            placeItems: "center", background: "rgba(255,255,255,0.16)", color: "rgba(255,255,255,0.96)", backdropFilter: "blur(14px)", WebkitBackdropFilter: "blur(14px)" }}>
          <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden><path d={d === "prev" ? "M14.5 5.5L8 12l6.5 6.5" : "M9.5 5.5L16 12l-6.5 6.5"} fill="none" stroke="currentColor" strokeWidth={2.1} strokeLinecap="round" strokeLinejoin="round" /></svg>
        </button>
      ))}
    </div>,
    document.body,
  );
}

export function Gallery({ images, bleed = "var(--pad-card)" }: { images: string[]; bleed?: string }) {
  const [idx, setIdx] = useState(0);
  const [open, setOpen] = useState<number | null>(null);
  const n = images.length;
  if (!n) return null;
  return (
    <div style={{ margin: "var(--space-6) 0 0" }}>
      <div onScroll={(e) => {
          const el = e.currentTarget; const first = el.firstElementChild as HTMLElement | null;
          const step = first ? first.offsetWidth + 10 : el.clientWidth;
          setIdx(Math.max(0, Math.min(n - 1, Math.round(el.scrollLeft / Math.max(1, step)))));
        }}
        style={{ display: "flex", gap: 10, overflowX: "auto", scrollSnapType: "x mandatory", WebkitOverflowScrolling: "touch", scrollbarWidth: "none",
          margin: `0 calc(-1 * ${bleed})`, padding: `0 ${bleed}`, scrollPaddingLeft: bleed }}>
        {images.map((src, i) => (
          <button key={i} type="button" aria-label={tx("Фотография {0} из {1}", i + 1, n)} onClick={() => setOpen(i)}
            style={{ flex: "0 0 auto", width: n === 1 ? "100%" : "84%", aspectRatio: "4 / 5", padding: 0, border: "none", cursor: "pointer", scrollSnapAlign: "start",
              borderRadius: "var(--radius-lg)", overflow: "hidden", background: "var(--color-fill-1)", boxShadow: "var(--shadow-card)" }}>
            <img src={src} alt="" loading="lazy" style={{ display: "block", width: "100%", height: "100%", objectFit: "cover" }} />
          </button>
        ))}
      </div>
      {n > 1 && (
        <div aria-hidden style={{ marginTop: "var(--space-3)", textAlign: "center", fontFamily: "var(--font-text)", fontSize: "var(--text-caption)", color: "var(--color-label-2)", fontVariantNumeric: "tabular-nums" }}>
          {idx + 1}{tx(" из ")}{n}
        </div>
      )}
      {open !== null && <Lightbox images={images} start={open} onClose={() => setOpen(null)} />}
    </div>
  );
}

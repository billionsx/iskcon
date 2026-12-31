/**
 * Просмотр во весь экран — один для снимков и видео презентации.
 *
 * Листается пальцем, стрелками клавиатуры и кнопками; играет только тот ролик, что на экране.
 * Под кадром — полное имя и день, без обрезки: по ним узнают, кто на видео.
 */
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { BYE } from "./bye";
import { phrase, t } from "./lang";
import "./standard.css";
import "./show.css";
import { fast, liteFallback, sharp } from "./lite";

export interface Frame { kind: "video" | "image"; src: string; poster?: string | null; title?: string | null; sub?: string | null }

function Glyph({ d }: { d: string }) {
  return <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden><path d={d} fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" /></svg>;
}

export function FilmViewer({ frames, start, onClose }: { frames: Frame[]; start: number; onClose: () => void }) {
  const box = useRef<HTMLDivElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const goal = useRef<number | null>(null);
  const at = useRef(start);
  const gone = useRef(false);
  const leave = () => {   // просмотр гаснет, а не пропадает
    if (gone.current) return; gone.current = true;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) { onClose(); return; }
    box.current?.querySelector("video")?.pause(); box.current?.classList.add("bye"); window.setTimeout(onClose, BYE);
  };
  const close = useRef(leave); close.current = leave;
  const [idx, setIdx] = useState(start);
  const n = frames.length;

  const show = useCallback((i: number) => {
    const el = track.current; const k = Math.max(0, Math.min(n - 1, i));
    if (!el || k === at.current) return;
    goal.current = k; at.current = k; setIdx(k);
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollTo({ left: k * el.clientWidth, behavior: calm ? "auto" : "smooth" });
  }, [n]);

  // Лента встаёт на нужный кадр до первой отрисовки и держит его при повороте экрана.
  useLayoutEffect(() => {
    const el = track.current; if (!el) return;
    const place = () => { el.scrollLeft = at.current * el.clientWidth; };
    place();
    window.addEventListener("resize", place);
    return () => window.removeEventListener("resize", place);
  }, []);

  useEffect(() => {
    document.querySelectorAll("audio").forEach((a) => a.pause());   // открылся ролик — запись киртана замолкает
    const back = document.activeElement as HTMLElement | null;
    box.current?.focus({ preventScroll: true });
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") { e.preventDefault(); e.stopImmediatePropagation(); close.current(); return; }
      if (e.key === "ArrowRight" || e.key === "ArrowLeft") { e.preventDefault(); e.stopImmediatePropagation(); show(at.current + (e.key === "ArrowRight" ? 1 : -1)); return; }
      if (e.key === " " && !(e.target as HTMLElement).closest("button, video")) {
        const v = box.current?.querySelector("video"); if (!v) return;
        e.preventDefault(); if (v.paused) void v.play().catch(() => undefined); else v.pause(); return;
      }
      if (e.key === "Tab") {
        const all: HTMLElement[] = Array.from(box.current?.querySelectorAll<HTMLElement>("button:not(:disabled), video") ?? []);
        if (!all.length) return;
        const first = all[0], last = all[all.length - 1], cur = document.activeElement;
        if (e.shiftKey && (cur === first || cur === box.current)) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && cur === last) { e.preventDefault(); first.focus(); }
      }
    };
    window.addEventListener("keydown", onKey, true);
    const prev = document.body.style.overflow; document.body.style.overflow = "hidden";
    return () => { window.removeEventListener("keydown", onKey, true); document.body.style.overflow = prev; back?.focus?.({ preventScroll: true }); };
  }, [show]);

  const onScroll = () => {
    const el = track.current; if (!el) return;
    const k = Math.max(0, Math.min(n - 1, Math.round(el.scrollLeft / Math.max(1, el.clientWidth))));
    if (goal.current !== null) { if (Math.abs(el.scrollLeft - goal.current * el.clientWidth) < 2) goal.current = null; return; }
    if (k !== at.current) { at.current = k; setIdx(k); }
  };
  const free = () => { goal.current = null; };

  return createPortal(
    <div ref={box} className="mds-view" role="dialog" aria-modal="true" aria-label={t("Просмотр")} tabIndex={-1}>
      <div className="mds-view-bar">
        <button type="button" className="mds-view-btn" aria-label={t("Закрыть")} onClick={leave}><Glyph d="M6 6l12 12M18 6L6 18" /></button>
        {n > 1 && <div className="mds-view-count" aria-live="polite">{phrase("{0} of {1}", "{0} из {1}", idx + 1, n)}</div>}
      </div>
      <div ref={track} className="mds-view-track" onScroll={onScroll} onPointerDown={free} onWheel={free} onTouchStart={free}>
        {frames.map((f, i) => {
          const near = Math.abs(i - idx) <= 1;
          return (
            <figure key={i} className="mds-view-slide" aria-hidden={i !== idx}>
              <div className="mds-view-media" onClick={(e) => { if (e.target === e.currentTarget) leave(); }}>
                {f.kind === "video" && i === idx
                  ? <video src={fast(f.src)} poster={sharp(f.poster) || undefined} controls autoPlay playsInline preload="auto" aria-label={f.title ?? t("Видео")} onError={(e) => { const v = e.currentTarget; if (v.dataset.full !== "1") { v.dataset.full = "1"; v.src = f.src; } }} />
                  : near && (f.kind === "image" || f.poster) ? <img src={sharp(f.kind === "image" ? f.src : f.poster)} onError={liteFallback(f.kind === "image" ? f.src : f.poster)} alt={f.title ?? ""} decoding="async" /> : null}
              </div>
              {(f.title || f.sub) && <figcaption>{f.title && <b>{f.title}</b>}{f.sub && <span>{f.sub}</span>}</figcaption>}
            </figure>
          );
        })}
      </div>
      {n > 1 && <button type="button" className="mds-view-btn mds-view-prev" aria-label={t("Предыдущий кадр")} disabled={idx === 0} onClick={() => show(idx - 1)}><Glyph d="M14.5 5.5L8 12l6.5 6.5" /></button>}
      {n > 1 && <button type="button" className="mds-view-btn mds-view-next" aria-label={t("Следующий кадр")} disabled={idx >= n - 1} onClick={() => show(idx + 1)}><Glyph d="M9.5 5.5L16 12l-6.5 6.5" /></button>}
    </div>,
    document.body,   /* предок с transform стал бы опорой для position:fixed */
  );
}

import { useEffect, type RefObject, type MutableRefObject } from "react";
import { LANG, LIB, OWN } from "../i18n";
import { getReading } from "../reading";
import { api } from "../api";

export type ChapterAnchor = { chapter: string; rev: string; ref: string; within: number };
export type ChapterLayout = { size: string; busy: boolean; restoredTop: number | null };
const layoutSize = (node: HTMLElement) => node.clientWidth + "x" + node.clientHeight;
export const chapterLayoutReady = (node: HTMLElement | null, layout: ChapterLayout | null): boolean =>
  !!node && (!layout || (!layout.busy && layout.size === layoutSize(node)));
/** A reflow's own scroll must not increase the accumulated reading percent. */
export function chapterProgressAllowed(node: HTMLElement, layout: ChapterLayout | null): boolean {
  if (!chapterLayoutReady(node, layout)) return false;
  if (layout?.restoredTop != null) {
    if (Math.abs(node.scrollTop - layout.restoredTop) <= 1) return false;
    layout.restoredTop = null; // first genuine subsequent movement
  }
  return true;
}
const readingLine = 24;
const key = (work: string) => OWN + "iol:chapter-anchor:v1:" + LANG + ":" + work;
// Read only the immutable address supplied by the active library entry; never import shell (installs library into app).
const edition = (work: string): string | null => {
  const path = api(`/books/${work}/toc`);
  return path.startsWith("/media/library/app/") ? path : null;
};

/** One current chapter per book/edition/language, never a guessed verse range. */
export function loadChapterAnchor(work: string, chapter: string): ChapterAnchor | null {
  if (!LIB || getReading(work)?.ref !== chapter) return null;
  const rev = edition(work);
  if (!rev) return null;
  try {
    const a = JSON.parse(localStorage.getItem(key(work)) || "null") as ChapterAnchor | null;
    return a && a.chapter === chapter && !!a.ref && typeof a.ref === "string" &&
      a.rev === rev && Number.isFinite(a.within) && a.within >= 0 && a.within <= 1 ? a : null;
  } catch { return null; }
}
function sample(node: HTMLElement, work: string, chapter: string): ChapterAnchor | null {
  const rev = edition(work);
  if (!rev || !node.clientHeight || !node.clientWidth) return null;
  const line = node.getBoundingClientRect().top + readingLine, rows = node.querySelectorAll<HTMLElement>("[data-vref]");
  // Rows are ordered. Find the first bottom after the reading line.
  let lo = 0, hi = rows.length;
  while (lo < hi) {
    const m = (lo + hi) >> 1;
    if (rows[m].getBoundingClientRect().bottom <= line + .5) lo = m + 1; else hi = m;
  }
  const row = rows[lo], rect = row?.getBoundingClientRect();
  if (!row?.dataset.vref || !rect || rect.height <= 0 || rect.top > line + .5) return null;
  return { chapter, rev, ref: row.dataset.vref, within: Math.max(0, Math.min(1, (line - rect.top) / rect.height)) };
}
export function restoreChapterAnchor(node: HTMLElement, a: ChapterAnchor): boolean {
  const row = Array.from(node.querySelectorAll<HTMLElement>("[data-vref]")).find(r => r.dataset.vref === a.ref);
  if (!row || !node.clientWidth || !node.clientHeight) return false;
  const rect = row.getBoundingClientRect();
  if (rect.height <= 0) return false;
  node.scrollTop += rect.top + a.within * rect.height - node.getBoundingClientRect().top - readingLine;
  return true;
}
/** Reflow uses the pre-resize row and its relative position, not the current pixel offset. */
export function useChapterReadingAnchor(o: { work: string; chapter: string; node: RefObject<HTMLDivElement | null>; loaded: boolean; restored: RefObject<boolean>; layout: MutableRefObject<ChapterLayout | null> }): void {
  const { work, chapter, node, loaded, restored, layout } = o;
  useEffect(() => {
    if (!LIB || !loaded || !node.current) return;
    const box = node.current;
    let anchor: ChapterAnchor | null = null, sampled = false, resizeFrame = 0, initial1 = 0, initial2 = 0, initial3 = 0;
    let pending = false, saveTimer = 0, lastWrite = 0, disposed = false;
    let written: string | null = null;
    const size = () => layoutSize(box);
    let priorSize = size();
    const geometry: ChapterLayout = { size: priorSize, busy: false, restoredTop: null };
    layout.current = geometry;
    function flush() {
      window.clearTimeout(saveTimer); saveTimer = 0;
      if (!pending || !sampled || !restored.current || getReading(work)?.ref !== chapter) return;
      pending = false;
      const serialized = anchor ? JSON.stringify(anchor) : "";
      if (serialized === written) return;
      try {
        if (serialized) localStorage.setItem(key(work), serialized); else localStorage.removeItem(key(work));
        written = serialized; lastWrite = Date.now();
      } catch { /* storage unavailable */ }
    }
    function capture() {
      if (disposed || !restored.current || !box.clientWidth || !box.clientHeight) return;
      anchor = sample(box, work, chapter); sampled = true; priorSize = size(); geometry.size = priorSize;
      if (getReading(work)?.ref !== chapter) return;
      pending = true;
      if (Date.now() - lastWrite >= 800) flush();
      else if (!saveTimer) saveTimer = window.setTimeout(flush, Math.max(0, 800 - (Date.now() - lastWrite)));
    }
    function onResize() {
      if (!restored.current || !box.clientWidth || !box.clientHeight || size() === priorSize) return;
      geometry.busy = true;
      cancelAnimationFrame(resizeFrame);
      resizeFrame = requestAnimationFrame(() => {
        resizeFrame = 0;
        if (anchor) restoreChapterAnchor(box, anchor);
        priorSize = size();
        geometry.size = priorSize; geometry.busy = false; geometry.restoredTop = box.scrollTop;
        capture();
      });
    }
    function onScroll() {
      if (!restored.current || resizeFrame) return;
      if (size() !== priorSize) { onResize(); return; }
      capture();
    }
    const observer = new ResizeObserver(onResize);
    observer.observe(box);
    box.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onResize);
    window.addEventListener("pagehide", flush);
    document.addEventListener("visibilitychange", flush);
    // The chapter's existing restore runs in two animation frames. Capture only after it.
    initial1 = requestAnimationFrame(() => { initial2 = requestAnimationFrame(() => { initial3 = requestAnimationFrame(capture); }); });
    return () => {
      disposed = true;
      flush();
      if (layout.current === geometry) layout.current = null;
      cancelAnimationFrame(initial1); cancelAnimationFrame(initial2); cancelAnimationFrame(initial3); cancelAnimationFrame(resizeFrame);
      observer.disconnect(); box.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onResize); window.removeEventListener("pagehide", flush);
      document.removeEventListener("visibilitychange", flush); window.clearTimeout(saveTimer);
    };
  }, [work, chapter, node, loaded, restored, layout]);
}


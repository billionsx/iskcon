import { useEffect, type MutableRefObject, type RefObject } from "react";
import { LIB, LANG } from "../i18n";
import { api } from "../api";
import { rememberNavState } from "../nav";

type ProseEntry = { v: 1; token: string; work: string; chapter: string; href: string; lang: string; rev: string; width: number; height: number; scrollHeight: number; top: number; frac: number; block: string | null; within: number };
const entries = new Map<string, ProseEntry>();
let serial = 0;
const lineOffset = 24;
const edition = (work: string): string | null => { const path = api(`/books/${work}/toc`); return path.startsWith("/media/library/app/") ? path : null; };
const current = (href: string) => typeof window !== "undefined" && window.location.pathname === href;
const geometry = (n: HTMLElement) => ({ width: n.clientWidth, height: n.clientHeight, scrollHeight: n.scrollHeight });
const finite = (number: unknown) => typeof number === "number" && Number.isFinite(number);
function valid(value: unknown, work: string, chapter: string, href: string, rev: string): value is ProseEntry {
  const a = value as ProseEntry | null;
  return !!a && a.v === 1 && typeof a.token === "string" && !!a.token && a.work === work && a.chapter === chapter && a.href === href && a.lang === LANG && a.rev === rev &&
    finite(a.width) && a.width > 0 && finite(a.height) && a.height > 0 && finite(a.scrollHeight) && a.scrollHeight >= a.height && finite(a.top) && a.top >= 0 && finite(a.frac) && a.frac >= 0 && a.frac <= 1 &&
    (a.block === null || typeof a.block === "string" && /^\d+$/.test(a.block)) && finite(a.within) && a.within >= 0 && a.within <= 1;
}
/** Browser Back/Forward is a particular entry, distinct from the book's overall last-read location. No text is retained. */
export function loadProseEntry(work: string, chapter: string, href: string): ProseEntry | null {
  if (!LIB || !current(href)) return null;
  const rev = edition(work), stored = window.history.state?.libProsePosition;
  if (!rev || !valid(stored, work, chapter, href, rev)) return null;
  const newer = entries.get(stored.token);
  return valid(newer, work, chapter, href, rev) ? newer : stored;
}
function anchor(node: HTMLElement): { block: string | null; within: number } {
  const rows = node.querySelectorAll<HTMLElement>(".rd-prose .rd-blocks [data-b]");
  const line = node.getBoundingClientRect().top + lineOffset;
  let lo = 0, hi = rows.length;
  while (lo < hi) { const m = (lo + hi) >> 1; if (rows[m].getBoundingClientRect().bottom <= line) lo = m + 1; else hi = m; }
  const row = rows[lo], r = row?.getBoundingClientRect();
  return row?.dataset.b && r && r.height > 0 && r.top <= line ? { block: row.dataset.b, within: Math.max(0, Math.min(1, (line - r.top) / r.height)) } : { block: null, within: 0 };
}
export function restoreProseEntry(node: HTMLElement, saved: ProseEntry): boolean {
  if (!node.clientWidth || !node.clientHeight) return false;
  const g = geometry(node), same = g.width === saved.width && g.height === saved.height && g.scrollHeight === saved.scrollHeight;
  const max = Math.max(0, node.scrollHeight - node.clientHeight);
  if (same) { node.scrollTop = Math.min(max, saved.top); return true; }
  if (saved.block !== null) {
    const row = node.querySelector<HTMLElement>(`.rd-prose .rd-blocks [data-b="${saved.block}"]`), r = row?.getBoundingClientRect();
    if (r && r.height > 0) { node.scrollTop = Math.max(0, Math.min(max, node.scrollTop + r.top + saved.within * r.height - node.getBoundingClientRect().top - lineOffset)); return true; }
  }
  node.scrollTop = Math.max(0, Math.min(max, saved.frac * max)); return true;
}
/** Latest scroll in memory (including pending throttle), periodic history snapshot and synchronous explicit navigation flush. */
export function useProseEntryPosition(o: { work: string; chapter: string; href: string; node: RefObject<HTMLDivElement | null>; ready: boolean; restored: RefObject<boolean>; capture: MutableRefObject<() => void> }): void {
  const { work, chapter, href, node, ready, restored, capture } = o;
  useEffect(() => {
    const box = node.current, rev = edition(work);
    if (!LIB || !ready || !box || !rev) return;
    let latest: ProseEntry | null = null, lastWrite = 0, timer = 0, lastSerialized = "", token: string | null = null, appIndex: number | null = null;
    const sample = () => {
      if (!restored.current || !current(href) || box.dataset.proseChapter !== chapter || !box.clientHeight || !box.clientWidth) return;
      const stored = window.history.state?.libProsePosition;
      appIndex = Number.isSafeInteger(window.history.state?.appIdx) ? window.history.state.appIdx : null;
      if (valid(stored, work, chapter, href, rev)) token = stored.token;
      if (!token) token = `${Date.now().toString(36)}-${(++serial).toString(36)}-${Math.random().toString(36).slice(2,10)}`;
      const max = Math.max(0, box.scrollHeight - box.clientHeight), top = Math.max(0, Math.min(max, box.scrollTop));
      latest = { v: 1, token, work, chapter, href, lang: LANG, rev, ...geometry(box), top, frac: max ? top / max : 0, ...anchor(box) };
      entries.delete(token); entries.set(token, latest);
      if (entries.size > 64) entries.delete(entries.keys().next().value!);
    };
    const flush = () => {
      window.clearTimeout(timer); timer = 0;
      if (!latest || !current(href) || (appIndex !== null && window.history.state?.appIdx !== appIndex)) return;
      const stored = window.history.state?.libProsePosition;
      if (valid(stored, work, chapter, href, rev) && stored.token !== latest.token) return;
      const raw = JSON.stringify(latest);
      if (raw === lastSerialized) return;
      rememberNavState({ libProsePosition: latest });
      if (JSON.stringify(window.history.state?.libProsePosition) === raw) lastSerialized = raw;
      lastWrite = Date.now();
    };
    const scroll = () => { sample(); if (!latest) return; if (Date.now() - lastWrite >= 450) flush(); else if (!timer) timer = window.setTimeout(flush, 450 - (Date.now() - lastWrite)); };
    const captureNow = () => { sample(); flush(); };
    const visibility = () => { if (document.visibilityState === "hidden") captureNow(); };
    capture.current = captureNow;
    box.addEventListener("scroll", scroll, { passive: true }); window.addEventListener("pagehide", captureNow); document.addEventListener("visibilitychange", visibility);
    return () => { box.removeEventListener("scroll", scroll); window.removeEventListener("pagehide", captureNow); document.removeEventListener("visibilitychange", visibility); flush(); if (capture.current === captureNow) capture.current = () => {}; };
  }, [work, chapter, href, node, ready, restored, capture]);
}

import { useEffect, useRef, type MutableRefObject, type RefObject } from "react";
import { LIB, LANG } from "../i18n";
import { libraryReadingNamespace, readingEdition } from "./readingScope";
import { rememberNavState } from "../nav";

type ProseEntry = { v: 2; scope: string; token: string; work: string; chapter: string; href: string; lang: string; rev: string; width: number; height: number; scrollHeight: number; top: number; frac: number; block: string | null; within: number };
type EntryKind = "prose" | "chapter" | "verse";
const stateKey = (kind: EntryKind) => kind === "prose" ? "libProsePositionV2" : kind === "chapter" ? "libVerseChapterPositionV2" : "libVersePositionV2";
const selector = (kind: EntryKind) => kind === "prose" ? ".rd-prose .rd-blocks [data-b]" : kind === "chapter" ? "[data-vref]" : "#purport .rd-blocks [data-b]";
const rowKey = (kind: EntryKind, row?: HTMLElement) => kind === "chapter" ? row?.dataset.vref : row?.dataset.b;
const entries = new Map<string, ProseEntry>();
let serial = 0;
const lineOffset = 24;

const current = (href: string) => typeof window !== "undefined" && window.location.pathname === href;
const geometry = (n: HTMLElement) => ({ width: n.clientWidth, height: n.clientHeight, scrollHeight: n.scrollHeight });
const finite = (number: unknown) => typeof number === "number" && Number.isFinite(number);
function valid(value: unknown, work: string, chapter: string, href: string, rev: string, kind: EntryKind): value is ProseEntry {
  const a = value as ProseEntry | null;
  return !!a && a.v === 2 && a.scope === libraryReadingNamespace() && typeof a.token === "string" && !!a.token && a.work === work && a.chapter === chapter && a.href === href && a.lang === LANG && a.rev === rev &&
    finite(a.width) && a.width > 0 && finite(a.height) && a.height > 0 && finite(a.scrollHeight) && a.scrollHeight >= a.height && finite(a.top) && a.top >= 0 && finite(a.frac) && a.frac >= 0 && a.frac <= 1 &&
    (a.block === null || typeof a.block === "string" && (kind !== "chapter" ? /^\d+$/.test(a.block) : !!a.block && a.block.length <= 128)) && finite(a.within) && a.within >= 0 && a.within <= 1;
}
/** Browser Back/Forward is a particular entry, distinct from the book's overall last-read location. No text is retained. */
function loadEntry(kind: EntryKind, work: string, chapter: string, href: string): ProseEntry | null {
  if (!LIB || !current(href) || (kind === "verse" && window.location.hash)) return null;
  const rev = readingEdition(work), stored = window.history.state?.[stateKey(kind)];
  if (!rev || !valid(stored, work, chapter, href, rev, kind)) return null;
  const newer = entries.get(stored.token);
  return valid(newer, work, chapter, href, rev, kind) ? newer : stored;
}
function anchor(node: HTMLElement, kind: EntryKind): { block: string | null; within: number } {
  const rows = node.querySelectorAll<HTMLElement>(selector(kind));
  const line = node.getBoundingClientRect().top + lineOffset;
  let lo = 0, hi = rows.length;
  while (lo < hi) { const m = (lo + hi) >> 1; if (rows[m].getBoundingClientRect().bottom <= line) lo = m + 1; else hi = m; }
  const row = rows[lo], r = row?.getBoundingClientRect(), key = rowKey(kind, row);
  return key && r && r.height > 0 && r.top <= line ? { block: key, within: Math.max(0, Math.min(1, (line - r.top) / r.height)) } : { block: null, within: 0 };
}
function restoreEntry(kind: EntryKind, node: HTMLElement, saved: ProseEntry): boolean {
  if (!node.clientWidth || !node.clientHeight) return false;
  const g = geometry(node), same = g.width === saved.width && g.height === saved.height && g.scrollHeight === saved.scrollHeight;
  const max = Math.max(0, node.scrollHeight - node.clientHeight);
  if (same) { node.scrollTop = Math.min(max, saved.top); return true; }
  if (saved.block !== null) {
    const row = Array.from(node.querySelectorAll<HTMLElement>(selector(kind))).find(r => rowKey(kind, r) === saved.block), r = row?.getBoundingClientRect();
    if (r && r.height > 0) { node.scrollTop = Math.max(0, Math.min(max, node.scrollTop + r.top + saved.within * r.height - node.getBoundingClientRect().top - lineOffset)); return true; }
  }
  node.scrollTop = Math.max(0, Math.min(max, saved.frac * max)); return true;
}
/** Latest scroll in memory (including pending throttle), periodic history snapshot and synchronous explicit navigation flush. */
type EntryPositionOptions = { work: string; chapter: string; href: string; node: RefObject<HTMLDivElement | null>; ready: boolean; restored: RefObject<boolean>; capture: MutableRefObject<() => void>; layoutReady?: () => boolean };
function useEntryPosition(kind: EntryKind, o: EntryPositionOptions): void {
  const { work, chapter, href, node, ready, restored, capture } = o;
  const layoutReady = useRef(o.layoutReady); layoutReady.current = o.layoutReady;
  useEffect(() => {
    const box = node.current, rev = readingEdition(work), scope = libraryReadingNamespace();
    if (!LIB || !ready || !box || !rev || !scope) return;
    let latest: ProseEntry | null = null, lastWrite = 0, timer = 0, lastSerialized = "", token: string | null = null, appIndex: number | null = null;
    const sample = () => {
      if (scope !== libraryReadingNamespace() || !restored.current || !current(href) || (kind === "prose" ? box.dataset.proseChapter : kind === "chapter" ? box.dataset.verseChapter : box.dataset.verseRef) !== chapter || (kind === "verse" && window.location.hash) || (layoutReady.current && !layoutReady.current()) || !box.clientHeight || !box.clientWidth) return;
      const stored = window.history.state?.[stateKey(kind)];
      appIndex = Number.isSafeInteger(window.history.state?.appIdx) ? window.history.state.appIdx : null;
      if (valid(stored, work, chapter, href, rev, kind)) token = stored.token;
      if (!token) token = `${Date.now().toString(36)}-${(++serial).toString(36)}-${Math.random().toString(36).slice(2,10)}`;
      const max = Math.max(0, box.scrollHeight - box.clientHeight), top = Math.max(0, Math.min(max, box.scrollTop));
      latest = { v: 2, scope, token, work, chapter, href, lang: LANG, rev, ...geometry(box), top, frac: max ? top / max : 0, ...anchor(box, kind) };
      entries.delete(token); entries.set(token, latest);
      if (entries.size > 64) entries.delete(entries.keys().next().value!);
    };
    const flush = () => {
      window.clearTimeout(timer); timer = 0;
      if (scope !== libraryReadingNamespace() || !latest || !current(href) || (kind === "verse" && window.location.hash) || (appIndex !== null && window.history.state?.appIdx !== appIndex)) return;
      const stored = window.history.state?.[stateKey(kind)];
      if (valid(stored, work, chapter, href, rev, kind) && stored.token !== latest.token) return;
      const raw = JSON.stringify(latest);
      if (raw === lastSerialized) return;
      rememberNavState({ [stateKey(kind)]: latest });
      if (JSON.stringify(window.history.state?.[stateKey(kind)]) === raw) lastSerialized = raw;
      lastWrite = Date.now();
    };
    const scroll = () => { sample(); if (!latest) return; if (Date.now() - lastWrite >= 450) flush(); else if (!timer) timer = window.setTimeout(flush, 450 - (Date.now() - lastWrite)); };
    const captureNow = () => { sample(); flush(); };
    const visibility = () => { if (document.visibilityState === "hidden") captureNow(); };
    capture.current = captureNow;
    box.addEventListener("scroll", scroll, { passive: true }); window.addEventListener("pagehide", captureNow); document.addEventListener("visibilitychange", visibility);
    return () => { box.removeEventListener("scroll", scroll); window.removeEventListener("pagehide", captureNow); document.removeEventListener("visibilitychange", visibility); flush(); if (capture.current === captureNow) capture.current = () => {}; };
  }, [kind, work, chapter, href, node, ready, restored, capture]);
}

export const loadProseEntry = (work: string, chapter: string, href: string) => loadEntry("prose", work, chapter, href);
export const restoreProseEntry = (node: HTMLElement, saved: ProseEntry) => restoreEntry("prose", node, saved);
export const useProseEntryPosition = (o: EntryPositionOptions) => useEntryPosition("prose", o);
export const loadVerseChapterEntry = (work: string, chapter: string, href: string) => loadEntry("chapter", work, chapter, href);
export const restoreVerseChapterEntry = (node: HTMLElement, saved: ProseEntry) => restoreEntry("chapter", node, saved);
export const useVerseChapterEntryPosition = (o: EntryPositionOptions) => useEntryPosition("chapter", o);

/** Verse history uses the same exact edition and active-entry guards as chapters. Explicit hash targets retain their existing behavior. */
export const loadVerseEntry = (work: string, ref: string, href: string) => loadEntry("verse", work, ref, href);
export const restoreVerseEntry = (node: HTMLElement, saved: ProseEntry) => restoreEntry("verse", node, saved);
export const useVerseEntryPosition = (o: EntryPositionOptions) => useEntryPosition("verse", o);

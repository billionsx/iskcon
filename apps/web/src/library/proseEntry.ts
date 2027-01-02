import { useEffect, useRef, type MutableRefObject, type RefObject } from "react";
import { LIB, LANG, baseOf, offBase } from "../i18n";
import { parseBookPath, verseSeg } from "../bookPath";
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
/* Explicit native language departure: WebKit can reload on Back with no history.state.
 * Reserve only the already confirmed source entry's Navigation API key, never a path-only lookup.
 * Bounded tab-local geometry only; no text, account lookup, or cross-language position transfer. */
const NATIVE_KEY = "mdb:iol:verse-native-history:v1";
const NATIVE_TTL = 30 * 60_000;
const NATIVE_LIMIT = 8;
type NativeEntry = { key: string; at: number; snapshot: ProseEntry };
const armedNative = new Map<string, number>();
function nativeKey(): string | null {
  try {
    const nav = (window as Window & { navigation?: { currentEntry?: { key?: unknown } } }).navigation;
    const k = nav?.currentEntry?.key;
    return typeof k === "string" && k.length > 0 && k.length <= 256 ? k : null;
  } catch { return null; }
}
function coldBack(): boolean {
  try { return (performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming | undefined)?.type === "back_forward"; }
  catch { return false; }
}
function readNative(): NativeEntry[] {
  try {
    const raw = sessionStorage.getItem(NATIVE_KEY); if (!raw) return [];
    const records: unknown = JSON.parse(raw), now = Date.now();
    if (!Array.isArray(records)) return [];
    return records.filter((r): r is NativeEntry => !!r && typeof r.key === "string" && !!r.key && r.key.length <= 256 &&
      finite(r.at) && now >= r.at && now - r.at < NATIVE_TTL && !!r.snapshot && typeof r.snapshot === "object").slice(0, NATIVE_LIMIT);
  } catch { return []; }
}
function writeNative(records: NativeEntry[]): boolean {
  try { if (records.length) sessionStorage.setItem(NATIVE_KEY, JSON.stringify(records.slice(0, NATIVE_LIMIT))); else sessionStorage.removeItem(NATIVE_KEY); return true; }
  catch { return false; }
}
function discardNative(key: string) {
  armedNative.delete(key);
  const records = readNative(); if (records.some(r => r.key === key)) writeNative(records.filter(r => r.key !== key));
}
function loadNativeVerse(work: string, ref: string, href: string, rev: string): ProseEntry | null {
  const key = nativeKey(); if (!key) return null;
  const record = readNative().find(r => r.key === key);
  if (!record) return null;
  if (location.search || !valid(record.snapshot, work, ref, href, rev, "verse")) { discardNative(key); return null; }
  if (!coldBack()) { if (!armedNative.has(key)) discardNative(key); return null; }
  armedNative.set(key, record.at);
  return record.snapshot;
}
function refreshNativeVerse(snapshot: ProseEntry, key: string | null) {
  if (!key) return;
  const at = armedNative.get(key); if (at === undefined) return;
  const records = readNative(), i = records.findIndex(r => r.key === key);
  // Never delete another document's record during its predecessor's pagehide.
  if (i < 0 || records[i].at !== at || !valid(records[i].snapshot, snapshot.work, snapshot.chapter, snapshot.href, snapshot.rev, "verse")) { armedNative.delete(key); return; }
  records[i] = { ...records[i], snapshot }; // original expiry is not extended by scroll.
  writeNative(records);
}

/** The explicit departure already verified this verse and edition. Warm its immutable
 * JSON and its chapter on cold Back in parallel with the normal TOC/chapter validation; never
 * bypass that validation and never use a path-only hint. */
export function nativeVerseToWarm(work: string, href: string): { ref: string; divisionId: string } | null {
  if (!LIB || !current(href) || location.search || location.hash || !coldBack() || history.state?.libNoteOriginV2 != null) return null;
  const key = nativeKey(), rev = readingEdition(work);
  if (!key || !rev) return null;
  const saved = readNative().find(r => r.key === key)?.snapshot;
  if (!saved || typeof saved.chapter !== "string" || saved.chapter.length > 128 || !valid(saved, work, saved.chapter, href, rev, "verse")) return null;
  const state = history.state?.[stateKey("verse")];
  if (state != null && !valid(state, work, saved.chapter, href, rev, "verse")) return null;
  const parsed = parseBookPath(href);
  if (parsed?.work !== work || !parsed.target.chapter || parsed.target.verse !== verseSeg(saved.chapter)) return null;
  const divisionId = `${work}.${parsed.target.div ? parsed.target.div + "." : ""}${parsed.target.chapter}`;
  // Same identity check as VerseReader: no warming from a damaged prefix or an
  // unproven single-ref chapter. Position restoration still uses the normal resolver.
  const dot = saved.chapter.lastIndexOf(".");
  if (dot <= 0 || `${work}.${saved.chapter.slice(0, dot)}` !== divisionId) return null;
  return { ref: saved.chapter, divisionId };
}

/** Existing note-origin return is authoritative, including when a native reservation exists. */
export function discardNativeVerseForNoteReturn() { const key = nativeKey(); if (LIB && key) discardNative(key); }

/** The existing library language link remains native; only an explicit, confirmed same-verse departure may arm the source entry. */
export function rememberVerseLanguage(e: MouseEvent, capture?: () => void): false {
  if (!LIB || !capture || e.defaultPrevented || e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey || location.hash || location.search) return false;
  const a = e.target instanceof Element ? e.target.closest<HTMLAnchorElement>("a[hreflang]") : null;
  const to = LANG === "en" ? "ru" : "en", key = nativeKey();
  if (!key || !a || a.hreflang !== to || (a.target && a.target !== "_self") || a.hasAttribute("download")) return false;
  try {
    const path = location.pathname, parsed = parseBookPath(path), url = new URL(a.href);
    if (!parsed?.target.chapter || !parsed.target.verse || url.origin !== location.origin || url.pathname !== baseOf(to) + offBase(path) || url.hash || url.search) return false;
    const box = document.querySelector<HTMLElement>("main.lib-main [data-reader-layer=verse] .rd-verse > [data-read-scroll][data-verse-ref]");
    const ref = box?.dataset.verseRef, rev = readingEdition(parsed.work);
    if (!box || !ref || verseSeg(ref) !== parsed.target.verse || !rev || !box.clientHeight || !box.clientWidth) return false;
    capture();
    const snapshot = window.history.state?.[stateKey("verse")];
    if (!valid(snapshot, parsed.work, ref, path, rev, "verse") || snapshot.top !== Math.max(0, Math.min(box.scrollHeight - box.clientHeight, box.scrollTop)) ||
        snapshot.width !== box.clientWidth || snapshot.height !== box.clientHeight || snapshot.scrollHeight !== box.scrollHeight) return false;
    const at = Date.now(), records = [{ key, at, snapshot }, ...readNative().filter(r => r.key !== key)];
    if (writeNative(records)) armedNative.set(key, at);
  } catch { /* unavailable storage or navigation API: no alternate lookup */ }
  return false;
}

/** Browser Back/Forward is a particular entry, distinct from the book's overall last-read location. No text is retained. */
function loadEntry(kind: EntryKind, work: string, chapter: string, href: string): ProseEntry | null {
  if (!LIB || !current(href) || (kind === "verse" && window.location.hash)) return null;
  const rev = readingEdition(work), stored = window.history.state?.[stateKey(kind)];
  if (!rev) return null;
  const confirmed = valid(stored, work, chapter, href, rev, kind);
  if (kind === "verse") {
    // A present invalid state is a veto; a missing state may use only the exact cold Back entry key.
    if (stored != null && !confirmed) { const key = nativeKey(); if (key) discardNative(key); return null; }
    const native = loadNativeVerse(work, chapter, href, rev);
    if (!confirmed) return native;
  }
  if (!valid(stored, work, chapter, href, rev, kind)) return null;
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
    // WebKit may already expose the destination key during outgoing pagehide, with the old document/path still active.
    let observedKey = kind === "verse" ? nativeKey() : null, observedIndex = window.history.state?.appIdx;
    const sample = (observeKey = true) => {
      if (scope !== libraryReadingNamespace() || !restored.current || !current(href) || (kind === "prose" ? box.dataset.proseChapter : kind === "chapter" ? box.dataset.verseChapter : box.dataset.verseRef) !== chapter || (kind === "verse" && window.location.hash) || (layoutReady.current && !layoutReady.current()) || !box.clientHeight || !box.clientWidth) return;
      const stored = window.history.state?.[stateKey(kind)];
      appIndex = Number.isSafeInteger(window.history.state?.appIdx) ? window.history.state.appIdx : null;
      if (kind === "verse" && observeKey && document.visibilityState !== "hidden") {
        const activeKey = nativeKey();
        if (!observedKey || activeKey === observedKey || appIndex !== observedIndex) observedKey = activeKey;
        observedIndex = appIndex;
      }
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
      if (kind === "verse") refreshNativeVerse(latest, observedKey);
      const raw = JSON.stringify(latest);
      if (raw === lastSerialized) return;
      rememberNavState({ [stateKey(kind)]: latest });
      if (JSON.stringify(window.history.state?.[stateKey(kind)]) === raw) lastSerialized = raw;
      lastWrite = Date.now();
    };
    const scroll = () => { sample(); if (!latest) return; if (Date.now() - lastWrite >= 450) flush(); else if (!timer) timer = window.setTimeout(flush, 450 - (Date.now() - lastWrite)); };
    const captureNow = () => { sample(); flush(); };
    const captureHidden = () => { sample(false); flush(); };
    const visibility = () => { if (document.visibilityState === "hidden") captureHidden(); };
    capture.current = captureNow;
    box.addEventListener("scroll", scroll, { passive: true }); window.addEventListener("pagehide", captureHidden); document.addEventListener("visibilitychange", visibility);
    return () => { box.removeEventListener("scroll", scroll); window.removeEventListener("pagehide", captureHidden); document.removeEventListener("visibilitychange", visibility); flush(); if (capture.current === captureNow) capture.current = () => {}; };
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

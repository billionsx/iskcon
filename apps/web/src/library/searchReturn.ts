/** Local memory belongs to the actual history entry of this library search, not to another query or language. */
import { useLayoutEffect, useRef, useState } from "react";
import { LANG } from "../i18n";
import { rememberNavState } from "../nav";

const STEP = 5;
const KEY = "libSearchReturn";
type RowKey = { work: string; unit: string };
type Memory = { version: 1; path: string; lang: string; query: string; counts: Record<string, number>; anchor: (RowKey & { offset: number }) | null; focus: RowKey };
const path = () => window.location.pathname.replace(/\/+$/, "");
const validKey = (r: unknown): r is RowKey => !!r && typeof r === "object" && typeof (r as RowKey).work === "string" && typeof (r as RowKey).unit === "string";
function readMemory(): Memory | null {
  const m = window.history.state?.[KEY] as Partial<Memory> | null;
  if (!m || m.version !== 1 || m.path !== path() || m.lang !== LANG || typeof m.query !== "string" || !m.counts || typeof m.counts !== "object" || !validKey(m.focus)) return null;
  const counts: Record<string, number> = {};
  for (const [work, n] of Object.entries(m.counts)) if (/^[\w.-]+$/.test(work) && Number.isSafeInteger(n) && n >= STEP) counts[work] = n;
  const anchor = validKey(m.anchor) && Number.isFinite(m.anchor.offset) ? m.anchor : null;
  return { version: 1, path: m.path, lang: m.lang, query: m.query, counts, anchor, focus: m.focus };
}
const keyOf = (e: HTMLElement): RowKey => ({ work: e.dataset.searchWork ?? "", unit: e.dataset.searchUnit ?? "" });
const same = (e: HTMLElement, k: RowKey) => e.dataset.searchWork === k.work && e.dataset.searchUnit === k.unit;
const rowsOf = (root: HTMLElement) => Array.from(root.querySelectorAll<HTMLElement>("[data-search-work][data-search-unit]"));

export function useSearchReturn() {
  const [entry] = useState(readMemory);
  const [counts, setCounts] = useState<Record<string, number>>(() => entry?.counts ?? {});
  const pending = useRef(entry);
  const root = useRef<HTMLDivElement>(null);
  const clear = () => { pending.current = null; setCounts({}); const sc = root.current?.closest<HTMLElement>(".lib-main"); if (sc) sc.scrollTop = 0; rememberNavState({ [KEY]: null }); };
  const count = (work: string) => counts[work] ?? STEP;
  const more = (work: string) => setCounts(c => ({ ...c, [work]: (c[work] ?? STEP) + 20 }));
  const remember = (query: string, focus: RowKey) => {
    const el = root.current, sc = el?.closest<HTMLElement>(".lib-main");
    const top = sc?.getBoundingClientRect().top;
    const row = el && sc && top !== undefined ? rowsOf(el).find(r => r.getBoundingClientRect().bottom > top && r.getBoundingClientRect().top < sc.getBoundingClientRect().bottom) : null;
    const anchor = row && top !== undefined ? { ...keyOf(row), offset: row.getBoundingClientRect().top - top } : null;
    rememberNavState({ [KEY]: { version: 1, path: path(), lang: LANG, query, counts, anchor, focus } satisfies Memory });
  };
  useLayoutEffect(() => {
    const el = root.current, sc = el?.closest<HTMLElement>(".lib-main");
    if (!el || !sc || !pending.current) return;
    let frame = 0, disposed = false;
    const cancel = () => { pending.current = null; };
    const tryRestore = () => {
      frame = 0;
      const m = pending.current;
      if (disposed || !m || m.path !== path() || m.lang !== LANG) return;
      const rows = rowsOf(el), index = m.anchor ? rows.findIndex(r => same(r, m.anchor!)) : -1;
      const focus = rows.find(r => same(r, m.focus));
      if (m.anchor && index < 0 || !focus) return;
      const target = index >= 0 ? rows[index] : focus;
      const before = rows.slice(0, Math.max(index, rows.indexOf(focus)) + 1);
      if (before.some(r => r.dataset.searchSettled !== "true")) return;
      const top = sc.getBoundingClientRect().top;
      const desired = sc.scrollTop + target.getBoundingClientRect().top - top - (m.anchor?.offset ?? 0);
      const max = sc.scrollHeight - sc.clientHeight;
      if (desired > max + 1 && rows.some(r => r.dataset.searchSettled !== "true")) return;
      pending.current = null;
      sc.scrollTop = Math.max(0, Math.min(desired, max));
      // A shorter viewport cannot keep the old offset and click target if they
      // no longer fit together. Change only what is needed to keep the focused hit visible.
      const box = sc.getBoundingClientRect(), fr = focus.getBoundingClientRect();
      if (fr.top < box.top || fr.height >= box.height) sc.scrollTop += fr.top - box.top;
      else if (fr.bottom > box.bottom) sc.scrollTop += fr.bottom - box.bottom;
      focus.focus({ preventScroll: true });
    };
    const schedule = () => { if (pending.current && !frame) frame = requestAnimationFrame(tryRestore); };
    const observer = new MutationObserver(schedule);
    observer.observe(el, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ["data-search-settled"] });
    const resize = new ResizeObserver(schedule);
    resize.observe(el); resize.observe(sc);
    const gestures = ["pointerdown", "touchstart", "wheel", "keydown"] as const;
    for (const event of gestures) document.addEventListener(event, cancel, { capture: true, passive: true });
    schedule();
    return () => { disposed = true; cancelAnimationFrame(frame); observer.disconnect(); resize.disconnect(); for (const event of gestures) document.removeEventListener(event, cancel, true); };
  }, []);
  return { query: entry?.query, root, count, more, clear, remember };
}

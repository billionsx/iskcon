import { useEffect, type RefObject, type MouseEvent } from "react";
import { LIB, LANG } from "../i18n";
import { pushUrl, rememberNavState, subscribeNav } from "../nav";
import { libraryReadingNamespace, readingEdition } from "./readingScope";

type Kind = "chapter" | "prose" | "verse";
const key = "libBookSourceFocusV1";
function identity(kind: Kind, work: string, ref: string, href: string) {
  const scope = libraryReadingNamespace(), rev = readingEdition(work);
  return scope && rev && href ? { v: 1, kind, work, ref, href, scope, rev, lang: LANG } : null;
}

/** Native modified activation stays native. The keyboard return belongs to this history entry, never the book as a whole. */
export function goBookSource(e: MouseEvent<HTMLAnchorElement>, kind: Kind, work: string, ref: string, href: string, capture?: () => void) {
  if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  e.preventDefault();
  if (LIB && window.location.pathname === href && !window.location.hash) {
    capture?.();
    rememberNavState({ [key]: e.detail === 0 ? identity(kind, work, ref, href) : null });
  }
  pushUrl(e.currentTarget.pathname);
}

export const discardBookSourceFocus = () => {
  if (LIB && window.history.state?.[key] != null) rememberNavState({ [key]: null });
};

/** Consume only a confirmed active view. Focus does not move the reader's restored position or steal a focused control. */
export function restoreBookSourceFocus(kind: Kind, work: string, ref: string, href: string, box: HTMLElement) {
  if (!LIB || window.location.pathname !== href || window.location.hash) return;
  const saved = window.history.state?.[key], expected = identity(kind, work, ref, href);
  if (!saved) return;
  discardBookSourceFocus();
  if (!expected || Object.entries(expected).some(([k,v]) => saved[k] !== v) ||
      (document.activeElement !== document.body && document.activeElement !== document.documentElement) ||
      document.querySelector(".lib-site .ln.open, .lib-site .gn.open")) return;
  const link = box.querySelector<HTMLElement>("[data-lib-book-source]") ?? box.parentElement?.querySelector<HTMLElement>("[data-lib-book-source]");
  const r = link?.getBoundingClientRect(), viewport = box.getBoundingClientRect();
  if (!link || !r || !r.width || !r.height || r.bottom <= viewport.top || r.top >= viewport.bottom) return;
  link.focus({ preventScroll: true });
}

export function useBookSourceFocus(kind: "chapter" | "prose", work: string, ref: string, href: string, node: RefObject<HTMLDivElement | null>, ready: boolean) {
  useEffect(() => {
    if (!LIB || !ready) return;
    let first = 0, second = 0;
    const cancel = () => { cancelAnimationFrame(first); cancelAnimationFrame(second); };
    const schedule = () => {
      cancel();
      if (window.location.pathname !== href || !window.history.state?.[key]) return;
      // This component can stay mounted across a cover round trip. The nav notification matters even when ready/ref do not change.
      // Existing chapter position restore runs first; never use focus() to change scroll.
      first = requestAnimationFrame(() => { second = requestAnimationFrame(() => {
        if (node.current) restoreBookSourceFocus(kind, work, ref, href, node.current);
      }); });
    };
    schedule();
    const stop = subscribeNav(schedule);
    return () => { stop(); cancel(); };
  }, [kind, work, ref, href, node, ready]);
}

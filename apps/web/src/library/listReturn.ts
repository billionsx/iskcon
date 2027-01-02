import { useLayoutEffect, useRef, type RefObject, type MutableRefObject } from "react";
import { BASE, LANG, LIB } from "../i18n";
import { rememberNavState } from "../nav";

type Kind = "favorites" | "notes";
export type ListCapture = MutableRefObject<(() => void) | null>;
type Values = { query: string; category?: string; sort?: "recent" | "az" };
type Entry = Values & { version: 1; path: string; lang: string; kind: Kind; target: string | null; focus?: "note"; top: number; offset: number | null; width: number; height: number };
const KEY = "libSavedListReturn";
const at = () => location.pathname.replace(/\/+$/, "");
const route = (kind: Kind) => BASE + "/" + kind;
const attr = (kind: Kind) => kind === "notes" ? "data-note-row" : "data-fav-row";

export function listEntry(kind: Kind): Entry | null {
  if (!LIB || at() !== route(kind)) return null;
  const e = history.state?.[KEY] as Entry | null;
  if (!e || e.version !== 1 || e.path !== route(kind) || e.lang !== LANG || e.kind !== kind ||
      typeof e.query !== "string" || !Number.isFinite(e.top) || !Number.isFinite(e.width) || !Number.isFinite(e.height)) return null;
  return { ...e, target: typeof e.target === "string" ? e.target : null, focus: e.focus === "note" && kind === "favorites" ? "note" : undefined, offset: Number.isFinite(e.offset) ? e.offset : null };
}

/** A history entry owns only its UI position and filters; no note/card data or account identifiers. */
export function useLibraryListReturn(kind: Kind, entry: Entry | null, values: Values,
  screen: RefObject<HTMLDivElement | null>, scroll: RefObject<HTMLDivElement | null>, captureRef?: ListCapture) {
  const explicit = useRef(false);
  const current = useRef(values); current.current = values;
  const row = (key: string | null) => key === null ? undefined :
    Array.from(screen.current?.querySelectorAll<HTMLElement>("[" + attr(kind) + "]") ?? []).find(e => e.getAttribute(attr(kind)) === key);
  const save = (key: string | null, focus?: "note") => {
    if (!LIB || at() !== route(kind)) return;
    const sc = scroll.current, target = row(key), v = current.current;
    const offset = sc && target ? target.getBoundingClientRect().top - sc.getBoundingClientRect().top : null;
    rememberNavState({ [KEY]: { version: 1, path: route(kind), lang: LANG, kind,
      query: v.query, category: v.category, sort: v.sort, target: key, focus, top: sc?.scrollTop ?? 0,
      offset, width: sc?.clientWidth ?? 0, height: sc?.clientHeight ?? 0 } satisfies Entry });
  };
  const capture = () => {
    if (explicit.current) { explicit.current = false; return; }
    const target = document.activeElement?.closest("[" + attr(kind) + "]");
    save(target?.getAttribute(attr(kind)) ?? null, kind === "favorites" && document.activeElement?.hasAttribute("data-fav-note") ? "note" : undefined);
  };
  const remember = (key: string, focus?: "note") => { if (!LIB) return; save(key, focus); explicit.current = true; };
  useLayoutEffect(() => {
    if (!LIB) return;
    if (captureRef) captureRef.current = capture;
    // A real language link opens another document, bypassing the library router.
    const language = (e: MouseEvent) => {
      const a = e.target instanceof Element ? e.target.closest<HTMLAnchorElement>("a[hreflang]") : null;
      if (!a || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey ||
          a.origin !== location.origin || (a.target && a.target !== "_self")) return;
      explicit.current = false;
      capture();
    };
    document.addEventListener("click", language);
    return () => { if (captureRef && captureRef.current === capture) captureRef.current = null; document.removeEventListener("click", language); };
  }, [kind, captureRef]);
  useLayoutEffect(() => {
    if (!LIB || !entry || at() !== route(kind)) return;
    let disposed=false, cancelled=false, frame=0, next=0;
    const cancel = () => { cancelled = true; };
    const restore = () => {
      if (disposed || cancelled || at() !== route(kind)) return;
      const sc=scroll.current;
      const selected=row(entry.target);
      if (sc) {
        const box=sc.getBoundingClientRect(), r=selected?.getBoundingClientRect();
        let desired=r && entry.offset != null ? sc.scrollTop + r.top - box.top - entry.offset : entry.top;
        if (r && (entry.width !== sc.clientWidth || entry.height !== sc.clientHeight) && r.height < box.height) {
          const limit=Math.max(0,box.height-r.height);
          const offset=Math.max(0,Math.min(entry.offset ?? 0,limit));
          desired=sc.scrollTop+r.top-box.top-offset;
        }
        sc.scrollTop=Math.max(0,Math.min(desired,sc.scrollHeight-sc.clientHeight));
        if (selected) { const f=selected.getBoundingClientRect(), br=sc.getBoundingClientRect(); if (f.bottom<=br.top || f.top>=br.bottom) sc.scrollTop+=f.top-br.top; }
      }
      if (entry.target !== null) {
        // If the exact row disappeared, show the search field instead of focusing an off-screen input or another row.
        if (!selected && sc) sc.scrollTop = 0;
        const focus = entry.focus === "note" ? selected?.querySelector<HTMLButtonElement>("[data-fav-note]") ?? selected : selected;
        (focus ?? screen.current?.querySelector<HTMLInputElement>("input") ?? screen.current)?.focus({preventScroll:true});
      }
    };
    const events=["pointerdown","touchstart","wheel","keydown"] as const;
    for(const e of events) document.addEventListener(e,cancel,{capture:true,passive:true});
    restore();frame=requestAnimationFrame(()=>{next=requestAnimationFrame(restore);});void document.fonts.ready.then(restore);
    return()=>{disposed=true;cancelAnimationFrame(frame);cancelAnimationFrame(next);for(const e of events)document.removeEventListener(e,cancel,true);};
  }, [entry,kind]);
  return { remember };
}

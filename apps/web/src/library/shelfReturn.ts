import { useLayoutEffect, useRef, useState } from "react";
import { BASE, LANG, tx } from "../i18n";
import { rememberNavState } from "../nav";
import { BOOKS, bookFullTitle } from "../books";

const KEY = "libShelfReturn";
type Target = { kind: "card" | "recent"; work: string } | { kind: "input" };
type Memory = { version: 1; path: string; lang: string; query: string; group: string; top: number; height: number; width: number; target: Target | null; offset: number | null };
const at = () => location.pathname.replace(/\/+$/, "");
function initial(): Memory | null {
  const m = history.state?.[KEY] as Memory | null;
  if (!m || m.version !== 1 || m.path !== BASE || at() !== BASE || m.lang !== LANG ||
      typeof m.query !== "string" || typeof m.group !== "string" || !Number.isFinite(m.top)) return null;
  const target = m.target && (m.target.kind === "input" || ((m.target.kind === "card" || m.target.kind === "recent") && typeof m.target.work === "string")) ? m.target : null;
  return { ...m, target, offset: Number.isFinite(m.offset) ? m.offset : null };
}
function targetOf(root: HTMLElement, target: Target | null): HTMLElement | null {
  if (!target) return null;
  if (target.kind === "input") return root.querySelector("input");
  if (target.kind === "recent" && BOOKS[target.work]) {
    const label = tx("Продолжить: {0}", bookFullTitle(BOOKS[target.work]));
    const button = Array.from(root.querySelectorAll<HTMLButtonElement>(".lib-today button")).find(b => b.getAttribute("aria-label") === label);
    if (button) return button;
  }
  const marker = Array.from(root.querySelectorAll<HTMLElement>("[data-shelf-work]")).find(e => e.dataset.shelfWork === target.work);
  return Array.from(marker?.closest("article")?.querySelectorAll<HTMLButtonElement>("button") ?? []).find(b => b.getAttribute("aria-label") === tx("Открыть книгу")) ?? null;
}
export function useShelfReturn(groups: string[]) {
  const [entry] = useState(initial);
  const [query, setQuery] = useState(entry?.query ?? "");
  const [group, setGroup] = useState(entry && groups.includes(entry.group) ? entry.group : "all");
  const root = useRef<HTMLDivElement>(null);
  const explicit = useRef(false);
  const save = (q: string, g: string, target: Target | null) => {
    if (at() !== BASE) return;
    const el = root.current, sc = el?.closest<HTMLElement>("main.lib-main");
    const button = el && targetOf(el,target);
    const offset = sc && button ? button.getBoundingClientRect().top - sc.getBoundingClientRect().top : null;
    rememberNavState({ [KEY]: {version:1,path:BASE,lang:LANG,query:q,group:g,top:sc?.scrollTop ?? 0,height:sc?.clientHeight ?? 0,width:sc?.clientWidth ?? 0,target,offset} satisfies Memory });
  };
  const changeQuery = (q:string) => { setQuery(q); save(q,group,null); };
  const changeGroup = (g:string) => { setGroup(g); save(query,g,null); };
  const remember = (target:Target) => { save(query,group,target); explicit.current=true; };
  const capture = () => { if (explicit.current) explicit.current=false; else save(query,group,null); };
  useLayoutEffect(() => {
    const el = root.current, sc = el?.closest<HTMLElement>("main.lib-main");
    if (!el || !sc || !entry || at() !== BASE) return;
    let disposed = false, frame = 0, frame2 = 0, cancelled = false;
    const cancel = () => { cancelled = true; };
    const restore = () => {
      if (disposed || cancelled || at() !== BASE) return;
      const focus = targetOf(el,entry.target), box = sc.getBoundingClientRect();
      const r = focus?.getBoundingClientRect();
      const desired = r && entry.offset != null ? sc.scrollTop + r.top - box.top - entry.offset : entry.top;
      sc.scrollTop = Math.max(0,Math.min(desired,sc.scrollHeight-sc.clientHeight));
      if (!focus) return;
      const f = focus.getBoundingClientRect(), br = sc.getBoundingClientRect();
      if (f.bottom <= br.top || f.top >= br.bottom) sc.scrollTop += f.top - br.top;
      else if ((entry.width !== sc.clientWidth || entry.height !== sc.clientHeight) && f.height < br.height && f.top < br.top) sc.scrollTop += f.top-br.top;
      else if ((entry.width !== sc.clientWidth || entry.height !== sc.clientHeight) && f.height < br.height && f.bottom > br.bottom) sc.scrollTop += f.bottom-br.bottom;
      focus.focus({preventScroll:true});
    };
    const gestures = ["pointerdown","touchstart","wheel","keydown"] as const;
    for (const event of gestures) document.addEventListener(event,cancel,{capture:true,passive:true});
    restore();
    frame=requestAnimationFrame(()=>{frame2=requestAnimationFrame(restore)});
    void document.fonts.ready.then(restore);
    return () => { disposed=true; cancelAnimationFrame(frame); cancelAnimationFrame(frame2); for(const event of gestures) document.removeEventListener(event,cancel,true); };
  }, []);
  return {root,query,group,changeQuery,changeGroup,remember,capture};
}

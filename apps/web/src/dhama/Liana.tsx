/** Раджастанские лианы вдоль края презентации: <Liana root={root} page={lang} /> рядом с <main className="mds-main">. Рост — lianaGrow.ts, рисунок — lianaDraw.ts. */
import { useEffect, type RefObject } from "react";
import { growLiana } from "./lianaGrow";

export function Liana({ root, page }: { root: RefObject<HTMLElement | null>; page?: string }) {
  useEffect(() => {
    const el = root.current, main = el?.querySelector<HTMLElement>(".mds-main"); if (!el || !main || page === "wait") return;
    return growLiana(el, main, ".mds-pin, .mds-look");
  }, [root, page]);
  return null;
}

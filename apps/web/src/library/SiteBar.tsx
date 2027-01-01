/**
 * Общая верхняя строка и подвал сайта над библиотекой. Слово владельца 30.12.2026: «Все страницы должны быть связаны со всеми страницами
 * единого сайта mahabhava.com через удобную навигацию в точности apple.com». Разметка, вид и поведение — ../dhama/menu, здесь только место.
 */
import { useEffect, useMemo, useRef, useState } from "react";
import { footBar, globalBar, localBar, nextBar, type Menu } from "../dhama/menu/menu";
import { wireFoot, wireMenu } from "../dhama/menu/menu.client";
import "../dhama/menu/menu.css";
import { BASE, LANG } from "../i18n";
import { useLibraryLinks } from "./useLibraryLinks";
import { SHELF_NAME } from "./shell";

/** here — адрес из ../dhama/pages.ts: полка, её поиск, избранное, заметки; у книги адрес полки и своё имя. */
export interface Place { here: string; other: string; name?: string }
const SHELF = BASE.split("/").pop()!;
export const placeOf = (tab: string, other: string, name?: string): Place => ({ here: tab === "books" ? SHELF : `${SHELF}/${tab}`, other, name });
const ELSE = LANG === "ru" ? "en" : "ru";
const menu = ({ here, other, name }: Place, light: boolean): Menu => ({ l: LANG, here, ...(here === SHELF && !name ? {} : { tongues: { [LANG]: window.location.pathname, [ELSE]: other } }),   /* сама полка есть на всех языках (langs.ts), книга на двух */
  light, places: [], more: [], ...(name ? { name } : here === SHELF ? { name: SHELF_NAME } : {}) });

function useLight(): boolean {
  const now = () => document.documentElement.getAttribute("data-theme") !== "dark", [light, set] = useState(now);
  useEffect(() => { const see = new MutationObserver(() => set(now())); see.observe(document.documentElement, { attributeFilter: ["data-theme"] }); return () => see.disconnect(); }, []);
  return light;
}

/** Внутри книги прокручивается не окно, а активный лист. */
export function SiteBar({ place, work, path, tabs, go }: {
  place: Place; work?: string; path: string;
  tabs: readonly { href: string; label: string }[]; go: (url: string) => void;
}) {
  const box = useRef<HTMLDivElement>(null);
  const route = useRef(go);
  route.current = go;
  const { links, current } = useLibraryLinks(work, path);
  const places = [...tabs, ...links].map(x => ({
    ...x, ...(x.href === BASE || x.href.startsWith(BASE + "/") ? { to: x.href } : {}),
  }));
  const m = { ...menu(place, false), places };
  const html = globalBar(m) + localBar(m);
  const active = places.findIndex(x => x.href === current);
  useEffect(() => {
    const el = box.current!;
    const main = document.querySelector<HTMLElement>("main.lib-main");
    if (!main) return;
    el.innerHTML = html;
    let wired: ReturnType<typeof wireMenu> | undefined;
    let last: HTMLElement | undefined;
    const bind = () => {
      const scroller = main.querySelector<HTMLElement>(".rd-verse > [data-read-scroll]")
        ?? main.querySelector<HTMLElement>(".rd-chapter > [data-read-scroll]") ?? main;
      if (scroller === last) return;
      wired?.stop();
      last = scroller;
      wired = wireMenu(el, {
        scroller,
        onTop: () => { scroller.scrollTop = 0; },
        onGo: (url: string) => {
          if (url !== BASE && !url.startsWith(BASE + "/")) return false;
          route.current(url);
          return true;
        },
      });
      wired.place(active);
    };
    bind();
    const observer = new MutationObserver(bind);
    observer.observe(main, { childList: true, subtree: true });
    return () => { observer.disconnect(); wired?.stop(); };
  }, [html, active, path]);
  return <div ref={box} className="lib-site" data-pinned-menu="" />;
}

/** Низ страницы: переход к следующей (на полке и у книги) и указатель сайта. */
export function SiteFoot({ place, next }: { place: Place; next?: boolean }) {
  const box = useRef<HTMLDivElement>(null), light = useLight(), { here, other, name } = place, html = useMemo(() => { const m = menu(place, light); return (next ? nextBar(m) : "") + footBar(m); }, [here, other, name, light, next]);   // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => wireFoot(box.current!), [html]);
  return <div ref={box} className="lib-end" dangerouslySetInnerHTML={{ __html: html }} />;
}

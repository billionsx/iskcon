/**
 * Общая верхняя строка и подвал сайта над библиотекой. Слово владельца 30.12.2026: «Все страницы должны быть связаны со всеми страницами
 * единого сайта mahabhava.com через удобную навигацию в точности apple.com». Разметка, вид и поведение — ../dhama/menu, здесь только место.
 */
import { useEffect, useMemo, useRef, useState } from "react";
import { footBar, globalBar, localBar, nextBar, type Menu } from "../dhama/menu/menu";
import { wireFoot, wireMenu } from "../dhama/menu/menu.client";
import "../dhama/menu/menu.css";
import { BASE, LANG } from "../i18n";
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

/** other меняется с каждым переходом, поэтому ссылка языка правится на месте, а меню заново не строится. */
export function SiteBar({ place }: { place: Place }) {
  const box = useRef<HTMLDivElement>(null), light = useLight(), { here, other } = place, html = useMemo(() => { const m = menu(place, light); return globalBar(m) + localBar(m); }, [here, light]);   // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    const el = box.current!; el.innerHTML = html;
    const c = wireMenu(el, {}); c.quiet(true);      // строка страницы не всплывает: разделы полки и оглавление книги всегда на экране
    return () => c.stop();
  }, [html]);
  useEffect(() => { box.current?.querySelector(`.gn-tongue[hreflang="${ELSE}"]`)?.setAttribute("href", other); }, [other, html]);
  return <div ref={box} className="lib-site" />;
}

/** Низ страницы: переход к следующей (на полке и у книги) и указатель сайта. */
export function SiteFoot({ place, next }: { place: Place; next?: boolean }) {
  const box = useRef<HTMLDivElement>(null), light = useLight(), { here, other, name } = place, html = useMemo(() => { const m = menu(place, light); return (next ? nextBar(m) : "") + footBar(m); }, [here, other, name, light, next]);   // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => wireFoot(box.current!), [html]);
  return <div ref={box} className="lib-end" dangerouslySetInnerHTML={{ __html: html }} />;
}

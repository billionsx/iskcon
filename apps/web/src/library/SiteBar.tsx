/**
 * Общая верхняя строка и подвал сайта над библиотекой. Слово владельца 30.12.2026: «Все страницы должны быть связаны со всеми страницами
 * единого сайта mahabhava.com через удобную навигацию в точности apple.com». Разметка, вид и поведение — ../dhama/menu, здесь только место.
 */
import { useEffect, useMemo, useRef } from "react";
import { footBar, globalBar, localBar, type Menu } from "../dhama/menu/menu";
import { wireFoot, wireMenu } from "../dhama/menu/menu.client";
import "../dhama/menu/menu.css";
import { BASE, LANG, tx } from "../i18n";

const menu = (other: string): Menu => ({ l: LANG === "ru" ? 1 : 0, here: BASE.split("/").pop()!, other, name: tx("Книги Шрилы Прабхупады"), places: [], more: [] });

/** other — эта же страница на другом языке; меняется с каждым переходом, поэтому ссылка правится на месте, а меню не строится заново. */
export function SiteBar({ other }: { other: string }) {
  const box = useRef<HTMLDivElement>(null), html = useMemo(() => { const m = menu(other); return globalBar(m) + localBar(m); }, []);   // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    const el = box.current!; el.innerHTML = html;
    const c = wireMenu(el); c.quiet(true);      // строка страницы с «Содержанием» здесь не нужна: у книг свои разделы и своё оглавление
    const gn = el.querySelector(".gn")!, tone = () => gn.classList.toggle("lit", document.documentElement.getAttribute("data-theme") !== "dark"); tone();
    const see = new MutationObserver(tone); see.observe(document.documentElement, { attributeFilter: ["data-theme"] });
    return () => { see.disconnect(); c.stop(); };
  }, [html]);
  useEffect(() => { box.current?.querySelector(".gn-lang")?.setAttribute("href", other); }, [other, html]);
  return <div ref={box} className="lib-site" />;
}

export function SiteFoot({ other }: { other: string }) {
  const box = useRef<HTMLDivElement>(null), html = useMemo(() => footBar(menu(other)), [other]);
  useEffect(() => wireFoot(box.current!), []);
  return <div ref={box} className="lib-end" dangerouslySetInnerHTML={{ __html: html }} />;
}

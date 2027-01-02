/**
 * Общая верхняя строка и подвал сайта над библиотекой. Слово владельца 30.12.2026: «Все страницы должны быть связаны со всеми страницами
 * единого сайта mahabhava.com через удобную навигацию в точности apple.com». Разметка, вид и поведение — ../dhama/menu, здесь только место.
 */
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type RefObject } from "react";
import { footBar, globalBar, localBar, type Menu } from "../dhama/menu/menu";
import { parseBookPath } from "../bookPath";
import { wireFoot, wireMenu } from "../dhama/menu/menu.client";
import "../dhama/menu/menu.css";
import { BASE, LANG, tx } from "../i18n";
import { useLibraryLinks } from "./useLibraryLinks";
import { SHELF_NAME } from "./shell";
import { rememberChapterLanguage } from "./chapterLanguage";
import { rememberVerseLanguage } from "./proseEntry";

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

function bindReaderNext(root: HTMLElement, main: HTMLElement, currentPath: () => string, close: () => void) {
  const target = () => parseBookPath(currentPath())?.target;
  if (!target()) return;
  // Не вычисляем адрес по номеру: объединённые стихи и переходы между
  // разделами уже учитывает сама читалка. На время загрузки перехода нет.
  const layer = () => main.querySelector<HTMLElement>("[data-reader-layer]")?.dataset.readerLayer;
  const next = () => main.querySelector<HTMLButtonElement>(
    (layer() === "verse" ? ".rd-verse" : ".rd-chapter") + " .rd-next [data-reader-next]:enabled",
  );
  const buttons = Array.from(root.querySelectorAll<HTMLAnchorElement>(".ln a.ln-go"), (link) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "ln-go";
    button.textContent = link.textContent;
    button.onclick = () => {
      const action = next();
      if (!action) return;
      close();
      // bind снимает inert после закрытия листа; не меняем его за диалог.
      queueMicrotask(() => {
        if (main.inert || action !== next()) return;
        action.focus({ preventScroll: true });
        action.click();
      });
    };
    return { link, button };
  });
  const sync = () => {
    // Переход внутри книги меняет слой раньше, чем обновится адрес.
    const reading = !!layer() || !!target()?.chapter;
    const visible = reading && !!next();
    for (const { link, button } of buttons) {
      if (reading && link.isConnected) link.replaceWith(button);
      if (!reading && button.isConnected) button.replaceWith(link);
      button.style.display = visible ? "" : "none";
    }
  };
  return sync;
}

/** Внутри книги прокручивается не окно, а активный лист. */
export function SiteBar({ verseBar, place, work, path, tabs, go, captureVerse }: {
  verseBar: HTMLDivElement; place: Place; work?: string; path: string;
  tabs: readonly { href: string; label: string }[]; go: (url: string) => void; captureVerse?: RefObject<() => void>;
}) {
  const box = useRef<HTMLDivElement>(null);
  const route = useRef(go);
  route.current = go;
  const pathRef = useRef(path); pathRef.current = path;
  const { links, current } = useLibraryLinks(work, path);
  const places = [...tabs, ...links].map((x, i) => ({
    // Название книги уже стоит над содержанием.
    ...x, ...(work && i === tabs.length ? { label: tx("О книге") } : {}),
    ...(x.href === BASE || x.href.startsWith(BASE + "/") ? { to: x.href } : {}),
  }));
  // У внутренних вкладок своё имя, даже когда в общем указателе есть только полка.
  const tab = place.here !== SHELF && tabs.find(({ href }) => href.endsWith("/" + place.here));
  const m = { ...menu(place, false), places, ...(tab && !place.name ? { name: tab.label } : {}) };
  // Пока грузятся главы, оставляем на месте кнопки, диалог и ссылки самой полки.
  const fixed = work ? tabs.length + 1 : places.length;
  const topHtml = globalBar(m), localHtml = localBar({ ...m, places: places.slice(0, fixed) });
  const html = topHtml + localHtml;
  // Языковые href меняются при нормализации адреса внутри книги, но это не изменение структуры меню.
  // Нормализованный шаблон используется только как ключ; в DOM всегда настоящие ссылки.
  const topShape = work && m.tongues ? globalBar({ ...m, tongues: Object.fromEntries(Object.keys(m.tongues).map(k => [k, "#"])) }) : topHtml;
  const layoutKey = topShape + localHtml;
  const htmlRef = useRef(html); htmlRef.current = html;
  const contents = places.length > fixed ? localBar(m) : "";
  const control = useRef<ReturnType<typeof wireMenu> | null>(null);
  const syncReaderNext = useRef<(() => void) | undefined>(undefined);
  const active = places.findIndex(x => x.href === current);
  useLayoutEffect(() => {
    const el = box.current!;
    const main = document.querySelector<HTMLElement>("main.lib-main");
    if (!main) return;
    // Содержимое полосы стиха принадлежит React, даже если меню сменило адрес.
    const focused = document.activeElement;
    el.innerHTML = htmlRef.current;
    el.querySelector(".ln-strip")?.prepend(verseBar);
    let wired: ReturnType<typeof wireMenu> | undefined;
    let last: HTMLElement | undefined;
    const wasInert = main.inert;
    const syncNext = bindReaderNext(el, main, () => pathRef.current, () => wired?.close());
    syncReaderNext.current = syncNext;
    const bind = () => {
      syncNext?.();
      // При позднем открытии стиха сохраняем обработчики Escape и фокус диалога.
      main.inert = wasInert || !!el.querySelector(".ln.open, .gn.full");
      if (wired && el.querySelector(".ln.open, .gn.open")) return;
      const scroller = main.querySelector<HTMLElement>(".rd-verse > [data-read-scroll]")
        ?? main.querySelector<HTMLElement>(".rd-chapter > [data-read-scroll]") ?? main;
      if (scroller === last) return;
      wired?.stop();
      last = scroller;
      wired = wireMenu(el, {
        scroller,
        onLang: (e: MouseEvent) => { rememberVerseLanguage(e, captureVerse?.current); return rememberChapterLanguage(e); },
        onTop: () => { scroller.scrollTop = 0; },
        onGo: (url: string) => {
          if (url !== BASE && !url.startsWith(BASE + "/")) return false;
          route.current(url);
          return true;
        },
      });
      control.current = wired;
    };
    bind();
    if (focused instanceof HTMLElement && verseBar.contains(focused)) focused.focus({ preventScroll: true });
    const observer = new MutationObserver(bind);
    observer.observe(main, { childList: true, subtree: true, attributes: true, attributeFilter: ["disabled", "data-reader-layer"] });
    observer.observe(el, { attributes: true, attributeFilter: ["class"], subtree: true });
    return () => { observer.disconnect(); wired?.stop(); control.current = null; syncReaderNext.current = undefined; main.inert = wasInert; };
  }, [layoutKey, verseBar]);
  useLayoutEffect(() => {
    if (!work || !box.current) return;
    const template = document.createElement("template"); template.innerHTML = topHtml;
    const links = new Map(Array.from(template.content.querySelectorAll<HTMLAnchorElement>(".gn-tongue"), a => [a.hreflang, a.getAttribute("href")]));
    for (const a of box.current.querySelectorAll<HTMLAnchorElement>(".gn-tongue")) {
      const href = links.get(a.hreflang); if (href != null && a.getAttribute("href") !== href) a.setAttribute("href", href);
    }
  }, [topHtml, layoutKey, work]);
  useLayoutEffect(() => syncReaderNext.current?.(), [path, layoutKey]);
  useEffect(() => {
    const first = box.current?.querySelector<HTMLElement>(".ln-places");
    if (!first) return;
    // Отделяем полку один раз, не пересоздавая кнопки, когда оглавление ещё грузится.
    const list = work ? bookContents(first, tabs.length) : first;
    const keep = work ? 1 : fixed;
    // Разметка и экранирование остаются у localBar. wireMenu делегирует клики корню.
    if (contents) {
      const template = document.createElement("template");
      template.innerHTML = contents;
      const rows = template.content.querySelector(".ln-places");
      if (rows) {
        list.append(...Array.from(rows.children).slice(fixed));
        list.style.setProperty("--rows", String(Math.ceil(list.childElementCount / 2)));
      }
    }
    return () => {
      while (list.childElementCount > keep) list.lastElementChild!.remove();
    };
  }, [layoutKey, contents, fixed, work, tabs.length]);
  useEffect(() => { control.current?.place(work && active >= 0 ? active - tabs.length : active); }, [layoutKey, contents, active, work, tabs.length]);
  return <div ref={box} className="lib-site" data-pinned-menu="" />;
}

/** Единый подвал: указатель сайта. */
export function SiteFoot({ place, captureVerse }: { place: Place; next?: boolean; captureVerse?: RefObject<() => void> }) {
  const box = useRef<HTMLDivElement>(null), light = useLight(), { here, other, name } = place, html = useMemo(() => { const m = menu(place, light); return footBar(m); }, [here, other, name, light]);   // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => wireFoot(box.current!, {onLang: (e: MouseEvent) => { rememberVerseLanguage(e, captureVerse?.current); return rememberChapterLanguage(e); }}), [html, captureVerse]);
  return <div ref={box} className="lib-end" dangerouslySetInnerHTML={{ __html: html }} />;
}


function bookContents(shelf: HTMLElement, tabs: number): HTMLElement {
  if (shelf.hasAttribute("data-book-contents")) return shelf;
  const heading = shelf.previousElementSibling;
  if (!heading || heading.tagName !== "H3") return shelf;
  heading.textContent = SHELF_NAME;
  const title = document.createElement("h3");
  title.textContent = tx("Содержание");
  const contents = document.createElement("ul");
  contents.className = "ln-places";
  contents.setAttribute("data-book-contents", "");
  contents.append(...Array.from(shelf.children).slice(tabs));
  contents.style.setProperty("--rows", "1");
  shelf.style.setProperty("--rows", String(Math.ceil(tabs / 2)));
  heading.before(title, contents);
  return contents;
}

/**
 * Общая верхняя строка и подвал сайта над библиотекой. Слово владельца 30.12.2026: «Все страницы должны быть связаны со всеми страницами
 * единого сайта mahabhava.com через удобную навигацию в точности apple.com». Разметка, вид и поведение — ../dhama/menu, здесь только место.
 */
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { footBar, globalBar, localBar, nextBar, type Menu } from "../dhama/menu/menu";
import { parseBookPath } from "../bookPath";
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

function bindReaderNext(root: HTMLElement, main: HTMLElement, path: string, close: () => void) {
  const target = parseBookPath(path)?.target;
  if (!target) return;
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
    const reading = !!layer() || !!target?.chapter;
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
export function SiteBar({ verseBar, place, work, path, tabs, go }: {
  verseBar: HTMLDivElement; place: Place; work?: string; path: string;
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
  // Пока грузятся главы, оставляем на месте кнопки, диалог и ссылки самой полки.
  const fixed = work ? tabs.length + 1 : places.length;
  const html = globalBar(m) + localBar({ ...m, places: places.slice(0, fixed) });
  const contents = places.length > fixed ? localBar(m) : "";
  const control = useRef<ReturnType<typeof wireMenu> | null>(null);
  const active = places.findIndex(x => x.href === current);
  useLayoutEffect(() => {
    const el = box.current!;
    const main = document.querySelector<HTMLElement>("main.lib-main");
    if (!main) return;
    // Содержимое полосы стиха принадлежит React, даже если меню сменило адрес.
    const focused = document.activeElement;
    el.innerHTML = html;
    el.querySelector(".ln-strip")?.prepend(verseBar);
    let wired: ReturnType<typeof wireMenu> | undefined;
    let last: HTMLElement | undefined;
    const wasInert = main.inert;
    const syncNext = bindReaderNext(el, main, path, () => wired?.close());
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
    return () => { observer.disconnect(); wired?.stop(); control.current = null; main.inert = wasInert; };
  }, [html, path, verseBar]);
  useEffect(() => {
    const list = box.current?.querySelector<HTMLElement>(".ln-places");
    if (!list) return;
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
    control.current?.place(active);
    return () => {
      while (list.childElementCount > fixed) list.lastElementChild!.remove();
    };
  }, [html, path, contents, fixed, active]);
  return <div ref={box} className="lib-site" data-pinned-menu="" />;
}

/** Низ страницы: переход к следующей (на полке и у книги) и указатель сайта. */
export function SiteFoot({ place, next }: { place: Place; next?: boolean }) {
  const box = useRef<HTMLDivElement>(null), light = useLight(), { here, other, name } = place, html = useMemo(() => { const m = menu(place, light); return (next ? nextBar(m) : "") + footBar(m); }, [here, other, name, light, next]);   // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => wireFoot(box.current!), [html]);
  return <div ref={box} className="lib-end" dangerouslySetInnerHTML={{ __html: html }} />;
}

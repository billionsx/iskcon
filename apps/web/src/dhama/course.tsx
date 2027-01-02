/**
 * Навигация презентации. Слова владельца: «Сокращать не нужно. Нужна навигация Apple удобная» (28.12.2026), «Сделай исключительно по их
 * стандарту интерфейса» (29.12.2026).
 *
 * Само меню — menu/: разметка, вид и поведение одни на все страницы сайта. Здесь то, что знает только презентация: где стоит читатель, как
 * открыть часть без пустого экрана и адрес каждой части (#…).
 *
 * На прокрутке считаются два числа и ничего не меряется: где читатель, говорит наблюдатель пересечений.
 */
import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties, type MouseEvent, type RefObject } from "react";
import { homePath, openPage, pageNow, t, tongue, type Lang, type Page } from "./lang";
import { rememberNavState, replaceAnchor } from "../nav";
import { say } from "./langs";
import { DHAMA_PARTS, LEVELS, sitePage } from "./pages";
import { HOME_CHAPTERS, HOME_WAS, HOME_YET } from "./home";
import { footBar, globalBar, localBar, nextBar, type Link, type Menu } from "./menu/menu";
import { wireFoot, wireMenu, type MenuControl } from "./menu/menu.client";
import { calm } from "./stage";

/** Части по порядку: место на главной и короткое имя для строки на Маке. Полные имена — заголовки самих страниц. */
const PARTS = DHAMA_PARTS.map((x) => [x.id, x.label] as const);
/** Главы главной (home.ts): их адреса и порядок. Пока в базе прежняя главная из семи частей, она идёт по PARTS. */
const HOME = HOME_CHAPTERS.map((x) => [x.id, x.name[1]] as const);
/** Где стоит читатель: блок страницы и доля его высоты. «Назад» возвращает ровно туда. */
interface Place { v: number; i: number; f: number }
const placeOf = (el: HTMLElement | null): Place | null => { const kids = [...(el?.querySelector(".mds-main")?.children ?? [])], i = kids.findIndex((n) => n.getBoundingClientRect().bottom > 80); if (!el || i < 0 || el.scrollTop < el.clientHeight * 0.5) return null; const r = kids[i].getBoundingClientRect(); return { v: kids.length, i, f: (80 - r.top) / Math.max(1, r.height) }; };
/** Ссылка внутри презентации: страница меняется сразу, без пустого экрана. Открыть в новой вкладке можно как любую ссылку. */
export const way = (to: Page, hash = "") => ({ href: homePath(to) + (hash ? "#" + hash : ""), onClick: (e: MouseEvent<HTMLAnchorElement>) => { if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button) return; e.preventDefault(); if (to !== pageNow()) openPage(to, hash, placeOf((e.currentTarget as HTMLElement).closest<HTMLElement>(".mds"))); } });
/** Ссылка на страницу вне презентации: место запоминается, и «назад» вернёт к той же строке, даже если браузер собрал страницу заново. */
export const leave = (e: MouseEvent<HTMLAnchorElement>) => rememberNavState({ dhama: placeOf((e.currentTarget as HTMLElement).closest<HTMLElement>(".mds")) });
interface Stop { el: HTMLElement; title: string }
interface Part extends Stop { n: number; inner: Stop[] }
const vars = (o: Record<string, string | number>) => o as unknown as CSSProperties;

/** Карта страницы: части, их главы и то, что стоит после них. */
function chart(el: HTMLElement): { parts: Part[]; tail: Stop[] } {
  const parts: Part[] = [], tail: Stop[] = [];
  el.querySelectorAll<HTMLElement>("[data-ch]").forEach((x) => {
    const title = x.dataset.ch ?? "", n = Number(x.dataset.part ?? 0);
    const el1 = !n && x.matches(".mds-mark") ? ((x.nextElementSibling as HTMLElement | null) ?? x) : x;   // пустая метка стоит перед блоком, у которого своего имени в разметке нет
    if (n) parts.push({ el: x, title, n, inner: [] }); else if (x.matches(".mds-after")) tail.push({ el: x, title }); else parts[parts.length - 1]?.inner.push({ el: el1, title });
  });
  return { parts, tail };
}

type Names = readonly (readonly [id: string, label: string])[];
/** Что меню и подвал знают о странице. own — места страницы о Шриле Прабхупаде и ИСККОН. */
function menuOf(l: Lang, here: string, exit = false, own = ""): Menu {
  const m: Menu = { l, here, back: exit }; if (here === LEVELS) return { ...m, name: say(l, sitePage(LEVELS)!.name) }; if (here !== "movement") return m;
  const places: Link[] = own ? own.split("\u0002").map((x) => x.split("\u0001")).map(([id, label]) => ({ label: t(label), href: homePath("movement") + "#" + id, to: "movement", hash: id })) : [];
  return { ...m, name: say(l, ["Śrīla Prabhupāda", "Шрила Прабхупада"]), title: say(l, sitePage("movement")!.name), places };
}
/** Конец страницы: переход к следующей (кроме главной) и подвал (menu/menu.ts → nextBar, footBar). Ссылки и раскрытие связывает Course. */
export function Foot({ page, own }: { page: string; own: boolean }) { const en = tongue(), here = pageNow(), html = useMemo(() => (page === "wait" ? "" : (own ? nextBar(menuOf(en, here)) : "") + footBar(menuOf(en, here))), [en, here, own, page]); return <div dangerouslySetInnerHTML={{ __html: html }} />; }

/** Меню страницы: part — номер открытой части (0 — главная), parts — места страницы о Шриле Прабхупаде и ИСККОН, chapters — главная стоит по главам home.ts. */
export function Course({ root, page, onBack, onLang, part: open1 = 0, parts: own, chapters = false }: { root: RefObject<HTMLDivElement>; page: string; onBack?: () => void; onLang: (to: Lang) => void; part?: number; parts?: Names; chapters?: boolean }) {
  const NAMES: Names = own ?? (chapters ? HOME : PARTS), here1 = pageNow(), names = useRef<Names>(NAMES); names.current = NAMES;
  const menu = useRef<HTMLDivElement>(null), ctl = useRef<MenuControl | null>(null), acts = useRef<{ onBack?: () => void; onLang: (to: Lang) => void }>({ onBack, onLang }); acts.current = { onBack, onLang };
  const veil = useRef<HTMLDivElement>(null), flying = useRef<number>(0), seek = useRef<(hash: string) => HTMLElement | null>(() => null);
  const en = tongue(), exit = !!onBack, own1 = own ? own.map((x) => x.join("\u0001")).join("\u0002") : "";
  const html = useMemo(() => { const m = menuOf(en, here1, exit, own1); return globalBar(m) + localBar(m); }, [en, here1, exit, own1]);

  /** Встать точно в начало места. Сцена к этому мигу уже нарисована: экран на полсекунды темнеет и открывается сразу на ней. */
  const fly = useCallback((to: HTMLElement | null, f = 0, now = false) => {
    ctl.current?.close(); const el = root.current, v = veil.current; if (!el) return;
    const land = () => {
      if (!to) { el.scrollTop = 0; return; } const room = to.closest<HTMLElement>(".mds-main > *") ?? to; room.style.removeProperty("content-visibility"); room.style.removeProperty("height");
      const r = to.getBoundingClientRect(); if (f) { el.scrollTop += r.top + r.height * f - 80; return; }
      /* глава главной начинается пустой меткой: встаём к первым словам её блока, под строку страницы, а закреплённая сцена, как и прежде, встаёт в самый верх */
      const lead = to.matches(".mds-mark[id]") ? (to.nextElementSibling as HTMLElement | null) : null;
      if (lead && !lead.matches(".mds-pin")) { lead.style.removeProperty("content-visibility"); lead.style.removeProperty("height"); el.scrollTop += lead.getBoundingClientRect().top + (parseFloat(getComputedStyle(lead).paddingTop) || 0) - Math.min(150, el.clientHeight * 0.17); return; }
      const head = to.matches(".mds-pin") ? null : to.querySelector<HTMLElement>(".mds-headline, .mds-eyebrow, .mds-bare p"); el.scrollTop += (head ?? to).getBoundingClientRect().top - (head ? Math.min(150, el.clientHeight * 0.17) : -2);
    };
    const mine = ++flying.current, quiet = calm(); if (v) { v.style.transitionDuration = now || quiet ? "0s" : ""; v.classList.add("on"); }
    window.setTimeout(() => {
      land(); let free = false; const stop = () => { free = true; }; el.addEventListener("wheel", stop, { once: true, passive: true }); el.addEventListener("touchstart", stop, { once: true, passive: true }); window.addEventListener("keydown", stop, { once: true });
      [40, 120, 260, 480, 900, 1500].forEach((ms) => window.setTimeout(() => { if (!free && mine === flying.current) land(); }, ms));   // снимки выше доезжают уже после перехода — первую секунду держим место
      const shots = to ? [...to.querySelectorAll("img")].slice(0, 3).map((x) => { x.loading = "eager"; return x.decode().catch(() => { /* снимок придёт сам */ }); }) : [];
      void Promise.race([Promise.all(shots), new Promise((ok) => { window.setTimeout(ok, 500); })]).then(() => { window.setTimeout(() => { if (v && mine === flying.current) { v.style.transitionDuration = quiet ? "0s" : ""; v.classList.remove("on"); } }, quiet ? 0 : 160); });
      window.setTimeout(() => { if (mine === flying.current) flying.current = 0; }, 1600);
    }, now || quiet ? 0 : 230);
  }, [root]);

  // меню: разметка одна на все страницы, здесь её связывают с презентацией
  useEffect(() => {
    const box = menu.current; if (!box) return; box.innerHTML = html;
    const go = (to: string, hash: string) => { if (to !== pageNow()) { openPage(to, hash, placeOf(root.current)); return true; } const p = hash ? seek.current("#" + hash) : null; if (hash && !p) return true; fly(p); return true; };
    const c = (ctl.current = wireMenu(box, { scroller: root.current, onGo: go, onTop: () => fly(null), onLang: (_e, to) => { acts.current.onLang(to as Lang); return true; }, onBack: () => acts.current.onBack?.() }));
    const foot = root.current ? wireFoot(root.current, { onGo: go, onLang: (_e, to) => { acts.current.onLang(to as Lang); return true; } }) : undefined;
    /* ссылка меню или указателя на страницу вне презентации: «назад» вернёт к той же строке */
    const el = root.current, away = (e: Event) => { const x = (e.target as HTMLElement).closest<HTMLAnchorElement>(":is(.gn, .ln, .nx, .gf) a"); if (x && x.dataset.to === undefined && /^\/(?!\/)/.test(x.getAttribute("href") ?? "")) rememberNavState({ dhama: placeOf(el) }); }; el?.addEventListener("click", away);
    return () => { c.stop(); foot?.(); el?.removeEventListener("click", away); if (ctl.current === c) ctl.current = null; };
  }, [html, fly, root]);

  // клавиши листают страницу сразу, без щелчка по ней: пробел, стрелки, Page Down, End
  useEffect(() => {
    const el = root.current; if (!el) return; el.tabIndex = -1; const take = () => { const a = document.activeElement; if (!a || a === document.body) el.focus({ preventScroll: true }); };
    take(); const key = (e: KeyboardEvent) => { if (/^( |Arrow(Up|Down)|Page(Up|Down)|Home|End)$/.test(e.key)) take(); }; window.addEventListener("keydown", key, true);
    return () => window.removeEventListener("keydown", key, true);
  }, [root, page]);

  // карта, место читателя, адрес, память
  useEffect(() => {
    const el = root.current; const main = el?.querySelector(".mds-main"); if (!el || !main || page === "wait") return;
    const m = chart(el); if (!m.parts.length) return; const kids = [...main.children] as HTMLElement[]; const room = (x: HTMLElement) => kids.findIndex((k) => k === x || k.contains(x)); const starts = m.parts.map((x) => room(x.el));
    const partOf = (i: number) => starts.reduce((k, s, j) => (s <= i ? j : k), -1); let here = -1, part = -1, idle = 0;
    /* на главной старый адрес (/#now) и адрес главы, которой на прежней главной ещё нет (/#deities), приводят к ближайшему месту, а не в никуда */
    const find = (hash: string, again = true): Stop | null => { if (open1) return m.parts[0]?.inner[Number(hash.slice(1)) - 1] ?? null; const j = names.current.findIndex((x) => `#${x[0]}` === hash); const hit = j < 0 ? m.tail.find((x) => x.el.dataset.at && `#${x.el.dataset.at}` === hash) ?? null : m.parts.find((x) => x.n === j + 1) ?? null; const other = hit || !again || here1 !== "" ? undefined : (names.current === HOME ? HOME_WAS : HOME_YET)[hash.slice(1)]; return other ? find("#" + other, false) : hit; };
    /* какой пункт строки страницы светится: на главной меню называет главы home.ts, поэтому прежняя главная отмечает ту главу, чей адрес совпал с её частью */
    const lit = (p: Part | undefined) => (!p ? -1 : here1 === "" && names.current !== HOME ? HOME.findIndex((x) => x[0] === names.current[p.n - 1]?.[0]) : p.n - 1);
    seek.current = (hash) => find(hash)?.el ?? null; const mark = (k: number) => ctl.current?.place(k);
    const line = new IntersectionObserver((es) => {
      const e = es.filter((x) => x.isIntersecting).pop(); if (!e) { if (el.scrollTop < el.clientHeight * 0.5) { here = part = -1; mark(-1); } return; }
      here = kids.indexOf(e.target as HTMLElement); part = partOf(here);
      const p = m.parts[part]; mark(open1 ? (p ? p.inner.filter((x) => room(x.el) <= here).length - 1 : -1) : lit(p));
    }, { root: el, rootMargin: "-42% 0px -57.8% 0px" }); kids.forEach((k) => line.observe(k));
    /* строка страницы парит всегда, как у Apple. Адрес пишется, когда страница встала */
    const note = () => {
      const p = m.parts[part]; const hash = p && !open1 ? `#${names.current[p.n - 1]?.[0] ?? ""}` : ""; if (window.location.hash !== hash && (hash || find(window.location.hash))) replaceAnchor(window.location.pathname + window.location.search + hash);
    };
    const on = () => {
      clearTimeout(idle); idle = window.setTimeout(note, 450);
    };
    el.addEventListener("scroll", on, { passive: true }); const hop = () => { const p = find(window.location.hash); if (p) fly(p.el); }; window.addEventListener("hashchange", hop);
    /* пришли по адресу части — сразу она */
    const p = find(window.location.hash), was = (history.state as { dhama?: Place | null } | null)?.dhama;   // «назад» возвращает туда, откуда ушли
    if (was && was.v === kids.length && kids[was.i] && el.scrollTop < 10) fly(kids[was.i], was.f || 0.0001, true); else if (p && el.scrollTop < 10) fly(p.el, 0, true);
    return () => { line.disconnect(); clearTimeout(idle); el.removeEventListener("scroll", on); window.removeEventListener("hashchange", hop); };
  }, [root, page, fly, open1]);

  return (
    <>
      <div ref={menu} />
      <div ref={veil} className="mds-cut" aria-hidden />
    </>
  );
}

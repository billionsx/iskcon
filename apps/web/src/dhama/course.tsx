/**
 * Навигация презентации. Слова владельца: «Сокращать не нужно. Нужна навигация Apple удобная» (28.12.2026), «Сделай исключительно по их
 * стандарту интерфейса» (29.12.2026).
 *
 * Само меню — menu/: разметка, вид и поведение одни на все страницы сайта. Здесь то, что знает только презентация: где стоит читатель, как
 * открыть часть без пустого экрана, адрес каждой части (#…), место, с которого продолжить, и шаг мимо длинной сцены.
 *
 * На прокрутке считаются два числа и ничего не меряется: где читатель, говорит наблюдатель пересечений.
 */
import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties, type MouseEvent, type RefObject } from "react";
import { english, homePath, openPage, pageNow, t, type Page } from "./lang";
import { DHAMA_PARTS } from "./pages";
import { globalBar, localBar, type Link } from "./menu/menu";
import { wireMenu, type MenuControl } from "./menu/menu.client";
import { calm } from "./stage";

/** Части по порядку: место на главной и короткое имя для строки на Маке. Полные имена — заголовки самих страниц. */
const PARTS = DHAMA_PARTS.map((x) => [x.id, x.label] as const);
/** Где стоит читатель: блок страницы и доля его высоты. «Назад» возвращает ровно туда. */
interface Place { v: number; i: number; f: number }
const placeOf = (el: HTMLElement | null): Place | null => { const kids = [...(el?.querySelector(".mds-main")?.children ?? [])], i = kids.findIndex((n) => n.getBoundingClientRect().bottom > 80); if (!el || i < 0 || el.scrollTop < el.clientHeight * 0.5) return null; const r = kids[i].getBoundingClientRect(); return { v: kids.length, i, f: (80 - r.top) / Math.max(1, r.height) }; };
/** Ссылка внутри презентации: страница меняется сразу, без пустого экрана. Открыть в новой вкладке можно как любую ссылку. */
export const way = (to: Page, hash = "") => ({ href: homePath(to) + (hash ? "#" + hash : ""), onClick: (e: MouseEvent<HTMLAnchorElement>) => { if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button) return; e.preventDefault(); if (to !== pageNow()) openPage(to, hash, placeOf((e.currentTarget as HTMLElement).closest<HTMLElement>(".mds"))); } });
interface Stop { el: HTMLElement; title: string }
interface Part extends Stop { n: number; inner: Stop[] }
const KEEP = "mds-place-3";
const vars = (o: Record<string, string | number>) => o as unknown as CSSProperties;

/**
 * Ряд семи частей, как линейка устройств у Apple. Слова владельца 28.12.2026: «как там отображены модели», «есть иконки Гауранги, Шри Радхи
 * и другие. Может быть, их использовать в навигации». Знаки — его шесть рисунков с iskcone.com и дорисованная тилака, tools/dhama/objects/signs.py.
 */
export const Face = ({ n }: { n: number }) => <img className="mds-face" src={`/signs/${PARTS[n - 1]?.[0] ?? "dhama"}.svg`} width={120} height={88} alt="" decoding="async" draggable={false} />;
export function Lineup() {
  const row = useRef<HTMLUListElement>(null), [end, setEnd] = useState([true, true]);
  useEffect(() => {
    const el = row.current; if (!el) return;
    const look = () => { const a = el.scrollLeft < 8, z = el.scrollLeft > el.scrollWidth - el.clientWidth - 8; setEnd((x) => (x[0] === a && x[1] === z ? x : [a, z])); };
    look(); el.addEventListener("scroll", look, { passive: true }); window.addEventListener("resize", look); return () => { el.removeEventListener("scroll", look); window.removeEventListener("resize", look); };
  }, []);
  const go = (d: number) => row.current?.scrollBy({ left: d * row.current.clientWidth * 0.7, behavior: "smooth" });
  return (
    <nav className="mds-lineup" aria-label={t("Семь частей")}><ul ref={row}>{DHAMA_PARTS.map(({ id, slug, label }, j) => (
      <li key={id} style={vars({ "--i": j })}><a {...way(slug)}><Face n={j + 1} /><span>{t(label)}</span></a></li>))}</ul>
      {([[-1, "Предыдущие части", "M14.5 5.5L8 12l6.5 6.5"], [1, "Следующие части", "M9.5 5.5L16 12l-6.5 6.5"]] as const).map(([d, name, path], j) => (
        <button key={name} type="button" className="mds-lineup-way" aria-label={t(name)} data-side={d} data-off={end[j] ? "" : undefined} tabIndex={end[j] ? -1 : 0} onClick={() => go(d)}><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={path} /></svg></button>))}
    </nav>
  );
}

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
/** Меню страницы: part — номер открытой части (0 — главная), parts — места страницы о Шриле Прабхупаде и ИСККОН. */
export function Course({ root, page, onBack, onLang, part: open1 = 0, parts: own }: { root: RefObject<HTMLDivElement>; page: string; onBack?: () => void; onLang: () => void; part?: number; parts?: Names }) {
  const NAMES: Names = own ?? PARTS, here1 = pageNow(), keep = KEEP + (here1 ? "-" + here1 : ""), names = useRef<Names>(NAMES); names.current = NAMES;
  const [skip, setSkip] = useState<HTMLElement | null>(null), [back, setBack] = useState<{ title: string; go: () => void } | null>(null), [count, setCount] = useState(0);
  const menu = useRef<HTMLDivElement>(null), ctl = useRef<MenuControl | null>(null), acts = useRef<{ onBack?: () => void; onLang: () => void }>({ onBack, onLang }); acts.current = { onBack, onLang };
  const veil = useRef<HTMLDivElement>(null), knots = useRef<HTMLDivElement>(null), flying = useRef<number>(0), leaving = useRef<HTMLButtonElement>(null), seek = useRef<(hash: string) => HTMLElement | null>(() => null);
  const en = english(), exit = !!onBack, own1 = own ? own.map((x) => x.join("\u0001")).join("\u0002") : "";
  const html = useMemo(() => {
    const l = en ? 0 : 1, m = { l, here: here1, other: (en ? "/ru" : "") + (here1 ? "/" + here1 : "") || "/", back: exit } as const;
    const places: Link[] | undefined = own1 ? own1.split("\u0002").map((x) => x.split("\u0001")).map(([id, label]) => ({ label: t(label), href: homePath("movement") + "#" + id, to: "movement", hash: id })) : undefined;
    return globalBar(m) + localBar(here1 === "movement" ? { ...m, name: ["Śrīla Prabhupāda", "Шрила Прабхупада"][l], title: ["Śrīla Prabhupāda and ISKCON", "Шрила Прабхупада и ИСККОН"][l], places: places ?? [], more: [] } : m);
  }, [en, here1, exit, own1]);

  /** Встать точно в начало места. Сцена к этому мигу уже нарисована: экран на полсекунды темнеет и открывается сразу на ней. */
  const fly = useCallback((to: HTMLElement | null, f = 0, now = false) => {
    ctl.current?.close(); const el = root.current, v = veil.current; if (!el) return;
    const land = () => {
      if (!to) { el.scrollTop = 0; return; } const room = to.closest<HTMLElement>(".mds-main > *") ?? to; room.style.removeProperty("content-visibility"); room.style.removeProperty("height");
      const r = to.getBoundingClientRect(); if (f) { el.scrollTop += r.top + r.height * f - 80; return; }
      const head = to.matches(".mds-pin") ? null : to.querySelector<HTMLElement>(".mds-headline, .mds-eyebrow, .mds-bare p"); el.scrollTop += (head ?? to).getBoundingClientRect().top - (head ? Math.min(150, el.clientHeight * 0.17) : -2);
    };
    const mine = ++flying.current, quiet = calm(); ctl.current?.quiet(false); if (v) { v.style.transitionDuration = now || quiet ? "0s" : ""; v.classList.add("on"); }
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
    const c = (ctl.current = wireMenu(box, { scroller: root.current, onGo: go, onTop: () => fly(null), onLang: () => { acts.current.onLang(); return true; }, onBack: () => acts.current.onBack?.() }));
    return () => { c.stop(); if (ctl.current === c) ctl.current = null; };
  }, [html, fly, root]);

  // карта, место читателя, адрес, память
  useEffect(() => {
    const el = root.current; const main = el?.querySelector(".mds-main"); if (!el || !main || page === "wait") return;
    const m = chart(el); if (!m.parts.length) return; setCount(open1 ? m.parts[0].inner.length : m.parts.length); const kids = [...main.children] as HTMLElement[]; const room = (x: HTMLElement) => kids.findIndex((k) => k === x || k.contains(x)); const starts = m.parts.map((x) => room(x.el));
    const partOf = (i: number) => starts.reduce((k, s, j) => (s <= i ? j : k), -1); let here = -1, part = -1, idle = 0;
    const find = (hash: string): Stop | null => { if (open1) return m.parts[0]?.inner[Number(hash.slice(1)) - 1] ?? null; const j = names.current.findIndex((x) => `#${x[0]}` === hash); return j < 0 ? m.tail.find((x) => x.el.dataset.at && `#${x.el.dataset.at}` === hash) ?? null : m.parts.find((x) => x.n === j + 1) ?? null; };
    seek.current = (hash) => find(hash)?.el ?? null; const mark = (k: number) => ctl.current?.place(k); let pinned = false;
    const line = new IntersectionObserver((es) => {
      const e = es.filter((x) => x.isIntersecting).pop(); if (!e) { if (el.scrollTop < el.clientHeight * 0.5) { here = part = -1; mark(-1); setSkip(null); pinned = false; } return; }
      here = kids.indexOf(e.target as HTMLElement); part = partOf(here); pinned = kids[here].matches(".mds-pin") || !!kids[here].querySelector(".mds-pin"); const tall = e.boundingClientRect.height > el.clientHeight * 3.4; setSkip(tall ? kids[here + 1] ?? null : null);
      const p = m.parts[part]; mark(open1 ? (p ? p.inner.filter((x) => room(x.el) <= here).length - 1 : -1) : part);
    }, { root: el, rootMargin: "-42% 0px -57.8% 0px" }); kids.forEach((k) => line.observe(k));
    /* узлы на красной нити — начала частей */
    let later = 0; const tie = () => { const span = el.scrollHeight - el.clientHeight, dots = knots.current?.children; if (dots) (open1 ? m.parts[0].inner : m.parts).forEach((x, j) => { const d = dots[j] as HTMLElement | undefined; if (d) d.style.left = `${((100 * (x.el.getBoundingClientRect().top + el.scrollTop)) / Math.max(1, span)).toFixed(2)}%`; }); };
    const grow = new ResizeObserver(() => { clearTimeout(later); later = window.setTimeout(tie, 500); }); grow.observe(main);
    /* строка страницы парит всегда; над сценой во весь экран она уходит, пока читают вниз, чтобы ничего в ней не закрыть. Место и адрес пишутся, когда страница встала */
    let last = el.scrollTop, run = 0, away = false;
    const note = () => {
      const p = m.parts[part]; const hash = p && !open1 ? `#${names.current[p.n - 1]?.[0] ?? ""}` : ""; if (window.location.hash !== hash && (hash || find(window.location.hash))) history.replaceState(history.state, "", window.location.pathname + window.location.search + hash);
      const k = kids[here]; try { if (!k || here < 1) return; const r = k.getBoundingClientRect(); localStorage.setItem(keep, JSON.stringify({ v: kids.length, i: here, f: +Math.max(0, (80 - r.top) / Math.max(1, r.height)).toFixed(4), n: p?.n ?? 0 })); } catch { /* память браузера закрыта */ }
    };
    const on = () => {
      const y = el.scrollTop, d = y - last; last = y; run = (run > 0) === (d > 0) ? run + d : d; leaving.current?.classList.toggle("gone", y > 24); const want = pinned && !flying.current && (away ? run > -14 : run > 46);
      if (want !== away) { away = want; ctl.current?.quiet(away); } clearTimeout(idle); idle = window.setTimeout(note, 450);
    };
    el.addEventListener("scroll", on, { passive: true }); const hop = () => { const p = find(window.location.hash); if (p) fly(p.el); }; window.addEventListener("hashchange", hop);
    /* пришли по адресу части — сразу она; вернулись — на первом экране предлагаем продолжить */
    const p = find(window.location.hash), was = (history.state as { dhama?: Place | null } | null)?.dhama;   // «назад» возвращает туда, откуда ушли
    if (was && was.v === kids.length && kids[was.i] && el.scrollTop < 10) fly(kids[was.i], was.f || 0.0001, true); else if (p && el.scrollTop < 10) fly(p.el, 0, true); else if (el.scrollTop < 10) {
      try { const s = JSON.parse(localStorage.getItem(keep) ?? "null") as { v: number; i: number; f: number; n: number } | null; const q = s && m.parts.find((x) => x.n === s.n); if (s && q) setBack({ title: t(names.current[q.n - 1]?.[1] ?? q.title), go: () => { setBack(null); const k = kids[s.i]; if (s.v === kids.length && k && s.f < 1) fly(k, s.f || 0.0001); else fly(q.el); } }); } catch { /* нечего продолжать */ }
    }
    return () => { line.disconnect(); grow.disconnect(); clearTimeout(later); clearTimeout(idle); el.removeEventListener("scroll", on); window.removeEventListener("hashchange", hop); };
  }, [root, page, fly, keep, open1]);

  return (
    <>
      <div ref={knots} className="mds-knots" aria-hidden>{Array.from({ length: count }, (_, k) => <i key={k} />)}</div>
      <div ref={menu} />
      {back && <button type="button" ref={leaving} className="mds-resume" onClick={back.go}>{t("Продолжить")}: <b>{back.title}</b></button>}
      <button type="button" className={"mds-skip" + (skip ? " on" : "")} tabIndex={skip ? 0 : -1} aria-hidden={!skip} aria-label={t("К следующей сцене")} onClick={() => { if (skip) fly(skip); }}><svg width="13" height="13" viewBox="0 0 24 24" aria-hidden><path d="M5 9l7 7 7-7" fill="none" stroke="currentColor" strokeWidth={2.6} strokeLinecap="round" strokeLinejoin="round" /></svg></button>
      <div ref={veil} className="mds-cut" aria-hidden />
    </>
  );
}

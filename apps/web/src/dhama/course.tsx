/**
 * Навигация презентации. Слово владельца 28.12.2026: «Сокращать не нужно. Нужна навигация Apple удобная».
 *
 * Одна тонкая шапка. На Маке в ней стоят все семь частей, нынешняя отмечена красной нитью. На телефоне — имя нынешней части;
 * нажатие открывает лист со всеми частями. Шапка уходит, когда читают вниз, и возвращается, когда листают вверх. У каждой части
 * свой адрес (#…): его можно послать. Кто вернулся, продолжает с того же места. Длинную сцену можно пройти одним нажатием.
 *
 * На прокрутке считаются два числа и ничего не меряется: где читатель, говорит наблюдатель пересечений.
 */
import { useCallback, useEffect, useRef, useState, type CSSProperties, type MouseEvent, type RefObject } from "react";
import { english, homePath, openPage, pageNow, t, type Page } from "./lang";
import { DHAMA_PARTS } from "./pages";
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
    if (n) parts.push({ el: x, title, n, inner: [] }); else if (x.matches(".mds-after")) tail.push({ el: x, title }); else parts[parts.length - 1]?.inner.push({ el: x, title });
  });
  return { parts, tail };
}

type Names = readonly (readonly [id: string, label: string])[];
/** Часть презентации для меню: полное имя и главы её страницы. */
export interface Chapters { title: string; inner: string[] }
/** Одна шапка на все страницы. На главной и на страницах частей в ней стоят семь частей: каждая ссылка ведёт на страницу части, главы — в её место.
 *  part — номер части, чья страница открыта (0 — главная). parts — главы страницы о Шриле Прабхупаде и ИСККОН: у неё свои имена и нет знаков. */
export function Course({ name, root, page, onBack, onLang, part: open1 = 0, book = [], parts: own }: { name: string; root: RefObject<HTMLDivElement>; page: string; onBack?: () => void; onLang: () => void; part?: number; book?: Chapters[]; parts?: Names }) {
  const NAMES: Names = own ?? PARTS, here1 = pageNow(), keep = KEEP + (here1 ? "-" + here1 : ""), names = useRef<Names>(NAMES); names.current = NAMES;
  const [map, setMap] = useState<{ parts: Part[]; tail: Stop[] }>({ parts: [], tail: [] });
  const [at, setAt] = useState(-1), [inner, setInner] = useState(""), [open, setOpen] = useState(false), [skip, setSkip] = useState<HTMLElement | null>(null), [back, setBack] = useState<{ title: string; go: () => void } | null>(null);
  const box = useRef<HTMLElement>(null), veil = useRef<HTMLDivElement>(null), knots = useRef<HTMLDivElement>(null), flying = useRef<number>(0), leaving = useRef<HTMLButtonElement>(null);

  /** Встать точно в начало места. Сцена к этому мигу уже нарисована: экран на полсекунды темнеет и открывается сразу на ней. */
  const fly = useCallback((to: HTMLElement | null, f = 0, now = false) => {
    setOpen(false); const el = root.current, v = veil.current; if (!el) return; el.style.overflowY = "";
    const land = () => {
      if (!to) { el.scrollTop = 0; return; } const room = to.closest<HTMLElement>(".mds-main > *") ?? to; room.style.removeProperty("content-visibility"); room.style.removeProperty("height");
      const r = to.getBoundingClientRect(); if (f) { el.scrollTop += r.top + r.height * f - 80; return; }
      const head = to.matches(".mds-pin") ? null : to.querySelector<HTMLElement>(".mds-headline, .mds-eyebrow, .mds-bare p"); el.scrollTop += (head ?? to).getBoundingClientRect().top - (head ? Math.min(150, el.clientHeight * 0.17) : -2);
    };
    const mine = ++flying.current, quiet = calm(); box.current?.removeAttribute("data-away"); if (v) { v.style.transitionDuration = now || quiet ? "0s" : ""; v.classList.add("on"); }
    window.setTimeout(() => {
      land(); let free = false; const stop = () => { free = true; }; el.addEventListener("wheel", stop, { once: true, passive: true }); el.addEventListener("touchstart", stop, { once: true, passive: true }); window.addEventListener("keydown", stop, { once: true });
      [40, 120, 260, 480, 900, 1500].forEach((ms) => window.setTimeout(() => { if (!free && mine === flying.current) land(); }, ms));   // снимки выше доезжают уже после перехода — первую секунду держим место
      const shots = to ? [...to.querySelectorAll("img")].slice(0, 3).map((x) => { x.loading = "eager"; return x.decode().catch(() => { /* снимок придёт сам */ }); }) : [];
      void Promise.race([Promise.all(shots), new Promise((ok) => { window.setTimeout(ok, 500); })]).then(() => { window.setTimeout(() => { if (v && mine === flying.current) { v.style.transitionDuration = quiet ? "0s" : ""; v.classList.remove("on"); } }, quiet ? 0 : 160); });
      window.setTimeout(() => { if (mine === flying.current) flying.current = 0; }, 1600);
    }, now || quiet ? 0 : 230);
  }, [root]);

  // карта, место читателя, адрес, память
  useEffect(() => {
    const el = root.current; const main = el?.querySelector(".mds-main"); if (!el || !main || page === "wait") return;
    const m = chart(el); setMap(m); if (!m.parts.length) return; const kids = [...main.children] as HTMLElement[]; const room = (x: HTMLElement) => kids.findIndex((k) => k === x || k.contains(x)); const starts = m.parts.map((x) => room(x.el));
    const partOf = (i: number) => starts.reduce((k, s, j) => (s <= i ? j : k), -1); let here = -1, part = -1, idle = 0;
    const find = (hash: string): Stop | null => { if (open1) return m.parts[0]?.inner[Number(hash.slice(1)) - 1] ?? null; const j = names.current.findIndex((x) => `#${x[0]}` === hash); return j < 0 ? m.tail.find((x) => x.el.dataset.at && `#${x.el.dataset.at}` === hash) ?? null : m.parts.find((x) => x.n === j + 1) ?? null; };
    const line = new IntersectionObserver((es) => {
      const e = es.filter((x) => x.isIntersecting).pop(); if (!e) { if (el.scrollTop < el.clientHeight * 0.5) { here = part = -1; setAt(-1); setSkip(null); setInner(""); } return; }
      here = kids.indexOf(e.target as HTMLElement); part = partOf(here); setAt(part); const tall = e.boundingClientRect.height > el.clientHeight * 3.4; setSkip(tall ? kids[here + 1] ?? null : null);
      const p = m.parts[part]; setInner(p ? p.inner.filter((x) => room(x.el) <= here).pop()?.title ?? "" : "");
    }, { root: el, rootMargin: "-42% 0px -57.8% 0px" }); kids.forEach((k) => line.observe(k));
    /* узлы на красной нити — начала частей */
    let later = 0; const tie = () => { const span = el.scrollHeight - el.clientHeight, dots = knots.current?.children; if (dots) (open1 ? m.parts[0].inner : m.parts).forEach((x, j) => { const d = dots[j] as HTMLElement | undefined; if (d) d.style.left = `${((100 * (x.el.getBoundingClientRect().top + el.scrollTop)) / Math.max(1, span)).toFixed(2)}%`; }); };
    const grow = new ResizeObserver(() => { clearTimeout(later); later = window.setTimeout(tie, 500); }); grow.observe(main);
    /* шапка уходит вниз по чтению и возвращается вверх; место и адрес пишутся, когда страница встала */
    let last = el.scrollTop, run = 0, away = false; const bar = box.current;
    const note = () => {
      const p = m.parts[part]; const hash = p && !open1 ? `#${names.current[p.n - 1]?.[0] ?? ""}` : ""; if (window.location.hash !== hash && (hash || find(window.location.hash))) history.replaceState(history.state, "", window.location.pathname + window.location.search + hash);
      const k = kids[here]; try { if (!k || here < 1) return; const r = k.getBoundingClientRect(); localStorage.setItem(keep, JSON.stringify({ v: kids.length, i: here, f: +Math.max(0, (80 - r.top) / Math.max(1, r.height)).toFixed(4), n: p?.n ?? 0 })); } catch { /* память браузера закрыта */ }
    };
    const on = () => {
      const y = el.scrollTop, d = y - last; last = y; run = (run > 0) === (d > 0) ? run + d : d; leaving.current?.classList.toggle("gone", y > 24); const want = !flying.current && y > el.clientHeight * 0.9 && (away ? run > -14 : run > 46);
      if (want !== away) { away = want; bar?.toggleAttribute("data-away", away); } clearTimeout(idle); idle = window.setTimeout(note, 450);
    };
    el.addEventListener("scroll", on, { passive: true }); const hop = () => { const p = find(window.location.hash); if (p) fly(p.el); }; window.addEventListener("hashchange", hop);
    /* пришли по адресу части — сразу она; вернулись — на первом экране предлагаем продолжить */
    const p = find(window.location.hash), was = (history.state as { dhama?: Place | null } | null)?.dhama;   // «назад» возвращает туда, откуда ушли
    if (was && was.v === kids.length && kids[was.i] && el.scrollTop < 10) fly(kids[was.i], was.f || 0.0001, true); else if (p && el.scrollTop < 10) fly(p.el, 0, true); else if (el.scrollTop < 10) {
      try { const s = JSON.parse(localStorage.getItem(keep) ?? "null") as { v: number; i: number; f: number; n: number } | null; const q = s && m.parts.find((x) => x.n === s.n); if (s && q) setBack({ title: t(names.current[q.n - 1]?.[1] ?? q.title), go: () => { setBack(null); const k = kids[s.i]; if (s.v === kids.length && k && s.f < 1) fly(k, s.f || 0.0001); else fly(q.el); } }); } catch { /* нечего продолжать */ }
    }
    return () => { line.disconnect(); grow.disconnect(); clearTimeout(later); clearTimeout(idle); el.removeEventListener("scroll", on); window.removeEventListener("hashchange", hop); };
  }, [root, page, fly, keep, open1]);

  useEffect(() => {
    if (!open) return; const el = root.current, was = el?.style.overflowY ?? ""; if (el) el.style.overflowY = "hidden"; box.current?.querySelector(".mds-menu [aria-current]")?.scrollIntoView({ block: "nearest" });
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") { e.preventDefault(); setOpen(false); box.current?.querySelector<HTMLElement>(".mds-burger")?.focus(); } if (e.key !== "Tab") return;
      const all = [...(box.current?.querySelectorAll<HTMLElement>("button, a") ?? [])].filter((x) => x.offsetParent !== null && x.tabIndex >= 0); if (!all.length) return; const cur = document.activeElement, first = all[0], end = all[all.length - 1];
      if (e.shiftKey && cur === first) { e.preventDefault(); end.focus(); } else if (!e.shiftKey && cur === end) { e.preventDefault(); first.focus(); }
    };
    document.addEventListener("keydown", key); return () => { if (el) el.style.overflowY = was; document.removeEventListener("keydown", key); };
  }, [open, root]);

  const now = map.parts[at] ?? (open1 ? map.parts[0] : undefined), cur = now ? now.n - 1 : -1; const down = <svg width="13" height="13" viewBox="0 0 24 24" aria-hidden><path d="M5 9l7 7 7-7" fill="none" stroke="currentColor" strokeWidth={2.6} strokeLinecap="round" strokeLinejoin="round" /></svg>;
  const tab = open ? 0 : -1, slug = (j: number) => DHAMA_PARTS[j].slug;
  /** Главы части: на её странице — прыжок к месту, с других страниц — ссылка туда. */
  const chapter = (j: number, title: string, k: number, more?: Record<string, number>) => { const mine = open1 === j + 1 ? map.parts[0]?.inner[k] : undefined, w = way(slug(j), String(k + 1)); return <a key={k} href={w.href} style={more && vars(more)} tabIndex={tab} aria-current={mine && title === inner ? "true" : undefined} onClick={mine ? (e) => { e.preventDefault(); fly(mine.el); } : w.onClick}>{title}</a>; };
  return (
    <>
      <div ref={knots} className="mds-knots" aria-hidden>{(open1 ? map.parts[0]?.inner ?? [] : map.parts).map((_, k) => <i key={k} />)}</div>
      <header ref={box} className={"mds-nav" + (open ? " open" : "") + (now ? " in" : "") + (here1 ? " page" : "")}>
        <div className="mds-nav-bar">
          {onBack && <button type="button" className="mds-nav-back" aria-label={t("Назад")} onClick={onBack}><svg width="22" height="22" viewBox="0 0 24 24" aria-hidden><path d="M14.5 5.5L8 12l6.5 6.5" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" /></svg></button>}
          <button type="button" className="mds-nav-name" onClick={() => { if (here1) openPage("", "", placeOf(root.current)); else fly(null); }} aria-label={english() ? `ISKCON ${name}: back to the top` : `ISKCON ${name}: в начало`}><i className="mds-nav-lotus" aria-hidden /><span>{name}</span></button>
          {now && <button type="button" className="mds-nav-now" aria-expanded={open} aria-haspopup="true" onClick={() => setOpen(!open)}><span>{t(NAMES[now.n - 1]?.[1] ?? now.title)}</span>{down}</button>}
          <nav className="mds-parts" aria-label={t("Части")}>{own ? map.parts.map((x, j) => <button key={x.n} type="button" title={x.title} aria-current={j === at ? "true" : undefined} onClick={() => fly(x.el)}>{t(NAMES[x.n - 1]?.[1] ?? x.title)}</button>)
            : DHAMA_PARTS.map((x, j) => <a key={x.id} {...way(x.slug)} title={book[j]?.title} aria-current={j === cur ? "true" : undefined}>{t(x.label)}</a>)}</nav>
          <button type="button" className="mds-lang" lang={english() ? "ru" : "en"} aria-label={english() ? "Читать по-русски" : "Read in English"} onClick={() => { setOpen(false); onLang(); }}>{english() ? "RU" : "EN"}</button>
          <button type="button" className="mds-burger" aria-expanded={open} aria-label={open ? t("Закрыть меню") : t("Меню")} onClick={() => setOpen(!open)}><i /><i /></button>
        </div>
        <nav className="mds-menu" aria-label={t("Главы")} aria-hidden={!open}>
          <ul>{!own ? DHAMA_PARTS.map((x, j) => (
            <li key={x.id} className={j === cur ? "now" : undefined} style={vars({ "--i": j })}>
              <a className="big" {...way(x.slug)} {...(open1 === j + 1 ? { onClick: (e: MouseEvent) => { e.preventDefault(); fly(null); } } : {})} tabIndex={tab} aria-current={j === cur ? "true" : undefined}><Face n={j + 1} /><span>{book[j]?.title ?? t(x.label)}</span></a>
              {(book[j]?.inner.length ?? 0) > 0 && <div>{book[j].inner.map((y, k) => chapter(j, y, k))}</div>}
            </li>
          )) : map.parts.map((x, j) => (
            <li key={x.n} className={j === at ? "now" : undefined} style={vars({ "--i": j })}>
              <button type="button" className="big" tabIndex={open ? 0 : -1} aria-current={j === at ? "true" : undefined} onClick={() => fly(x.el)}><span>{x.title}</span></button>
              {x.inner.length > 0 && <div>{x.inner.map((y, k) => <button key={k} type="button" tabIndex={open ? 0 : -1} aria-current={j === at && y.title === inner ? "true" : undefined} onClick={() => fly(y.el)}>{y.title}</button>)}</div>}
            </li>
          ))}{map.tail.length > 0 && <li className="tail" style={vars({ "--i": 7 })}><div>{map.tail.map((y, k) => <button key={k} type="button" tabIndex={open ? 0 : -1} onClick={() => fly(y.el)}>{y.title}</button>)}</div></li>}</ul>
          {/* Мак: слева семь частей крупно, справа главы малыми строками под серыми заголовками, как в листе apple.com */}
          <div className="mds-menu-more">{!own ? DHAMA_PARTS.map((x, j) => (book[j]?.inner.length ?? 0) > 0 && (
            <section key={x.id} style={vars({ "--c": j })}><h4>{t(x.label)}</h4>{book[j].inner.map((y, k) => chapter(j, y, k, { "--i": k }))}</section>
          )) : map.parts.filter((x) => x.inner.length > 0).map((x, c) => (
            <section key={x.n} style={vars({ "--c": c })}><h4>{t(NAMES[x.n - 1]?.[1] ?? x.title)}</h4>{x.inner.map((y, k) => <button key={k} type="button" style={vars({ "--i": k })} tabIndex={open ? 0 : -1} aria-current={x.n - 1 === at && y.title === inner ? "true" : undefined} onClick={() => fly(y.el)}>{y.title}</button>)}</section>
          ))}{map.tail.length > 0 && <section style={vars({ "--c": 5 })}><h4>{name}</h4>{map.tail.map((y, k) => <button key={k} type="button" style={vars({ "--i": k })} tabIndex={open ? 0 : -1} onClick={() => fly(y.el)}>{y.title}</button>)}</section>}</div>
        </nav>
        <div className="mds-menu-veil" aria-hidden onClick={() => setOpen(false)} />
      </header>
      {back && at < 0 && <button type="button" ref={leaving} className="mds-resume" onClick={back.go}>{t("Продолжить")}: <b>{back.title}</b></button>}
      <button type="button" className={"mds-skip" + (skip && !open ? " on" : "")} tabIndex={skip && !open ? 0 : -1} aria-hidden={!skip || open} aria-label={t("К следующей сцене")} onClick={() => { if (skip) fly(skip); }}>{down}</button>
      <div ref={veil} className="mds-cut" aria-hidden />
    </>
  );
}

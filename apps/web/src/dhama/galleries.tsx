/**
 * Галереи презентации: у каждой свой жест, ни одна не повторяется.
 *
 * Правило одно на всех: кадр виден целиком. Пропорции берутся из самого снимка (lite.sizeOf), поэтому
 * лики и вайшнавы не обрезаются ни в одной раскладке. Нажатие открывает снимок во весь экран.
 *
 * Второе правило — слово владельца 28.12.2026: «Галерея, когда я не могу пролистать вниз, пока не пролистаю
 * все фото — глупость». Ни одна галерея не держит страницу: вбок листает палец, вниз — всегда страница.
 */
import { english, phrase, t, tongue } from "./lang";
import { at } from "./langs";
import { leave } from "./course";
import { HEADS } from "./persons/heads";
import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode, type RefObject, type TouchEvent } from "react";
import { FilmViewer, type Frame } from "./FilmViewer";
import { AudioShowcaseCard } from "../AudioShowcaseCard";
import type { Guest, GuestItem } from "./DhamaGuests";
import { PlayGlyph } from "./DhamaGuests";
import { clock, fast, huge, lite, liteFallback, ratioOf, sharp, sizeOf } from "./lite";
import { own, typo } from "./canon";

const vars = (o: Record<string, string | number>) => o as unknown as CSSProperties;

/** Снимок: телефон сам берёт копию под свою плотность экрана. whole — снимок стоит во всю колонку: Маку предложена и копия до 2560 точек, если исходник её даёт. */
export function Pic({ src, alt = "", sizes = "100vw", eager, whole }: { src: string; alt?: string; sizes?: string; eager?: boolean; whole?: boolean }) {
  const d = sizeOf(src); const a = lite(src), b = sharp(src); const w = d ? Math.min(d[0], d[1] >= d[0] ? 1280 : 1920) : 1280; const el = useRef<HTMLImageElement>(null), ar = d ? d[0] / d[1] : 0;
  /* Рамка меряется до загрузки: широкий кадр в высокой рамке обрезан по бокам, и копию он берёт по высоте рамки, а не по её ширине. Без этого 47 снимков истории стояли мягкими. На iPhone хватает двойной чёткости, как у Apple: тройная втрое тяжелее для памяти. */
  useLayoutEffect(() => { const i = el.current; if (!i || !ar) return; const need = Math.ceil(getComputedStyle(i).objectFit === "cover" ? Math.max(i.offsetWidth, i.offsetHeight * ar) : i.offsetWidth); if (need > 24) i.sizes = `${Math.ceil(need * Math.min(1, 2 / (window.devicePixelRatio || 1)))}px`; }, [src, ar]);
  return <img ref={el} src={b} srcSet={a !== b && w > 640 ? `${a} 640w, ${b} ${w}w${whole && d && !d[2] && d[0] > w * 1.2 && huge(src) ? `, ${huge(src)} ${Math.min(2560, d[0])}w` : ""}` : undefined} sizes={sizes} width={d?.[0]} height={d?.[1]} alt={alt} loading={eager ? "eager" : "lazy"} decoding="async" onError={liteFallback(src)} style={d ? { aspectRatio: `${d[0]} / ${d[1]}` } : undefined} />;
}

export interface Shots { images: string[]; caps: (string | null)[]; eyebrow?: string | null }
type Tap = (i: number, cls?: string, style?: CSSProperties, sizes?: string, whole?: boolean) => ReactNode;
interface Look { s: Shots; tap: Tap; n: number }

/** Лента, которую листают вбок: точки показывают место, на компьютере есть стрелки. Кадр знает, как далеко он от середины. */
function Swipe({ kind, n, children }: { kind: string; n: number; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null); const [at, setAt] = useState(0);
  const paint = () => {
    const el = ref.current; if (!el) return; const box = el.getBoundingClientRect(), mid = box.left + el.clientWidth / 2; let best = 0, near = Infinity;
    const boxes = [...el.children].map((c) => { const r = c.getBoundingClientRect(); return [c as HTMLElement, (r.left + r.width / 2 - mid) / Math.max(1, r.width), r.right < box.left - box.width * 0.5 || r.left > box.right + box.width * 0.5] as const; });
    boxes.forEach(([c, d, far], k) => { if (Math.abs(d) < near) { near = Math.abs(d); best = k; } if (kind === "deck") { if (c.classList.contains("far") !== far) c.classList.toggle("far", far);   /* каждая карта колоды — свой слой: дальние за краем экрана не рисуются, иначе все двенадцать ложатся в видеопамять одним кадром */ const t = Math.max(-1, Math.min(1, d)); c.style.setProperty("--t", t.toFixed(3)); c.style.zIndex = String(20 - Math.round(Math.abs(d) * 4)); } });
    setAt(best);
  };
  useEffect(() => { paint(); window.addEventListener("resize", paint); return () => window.removeEventListener("resize", paint); }, []);
  // колода на iPad и Маке открывается с третьего снимка: слева от первого стояла пустая половина экрана
  useEffect(() => {
    const el = ref.current; if (kind !== "deck" || !el || n < 5 || window.innerWidth < 735) return;
    const io = new IntersectionObserver((es) => { const c = el.children[2] as HTMLElement | undefined; if (!es.some((e) => e.isIntersecting) || !c || !c.offsetWidth) return; io.disconnect(); if (el.scrollLeft < 2) el.scrollTo({ left: c.offsetLeft - (el.clientWidth - c.offsetWidth) / 2, behavior: "instant" }); paint(); }, { root: el.closest(".mds"), rootMargin: "60% 0px" });
    io.observe(el); return () => io.disconnect();
  }, []);
  const raf = useRef(0); const on = () => { if (!raf.current) raf.current = requestAnimationFrame(() => { raf.current = 0; paint(); }); };
  const go = (k: number) => { const el = ref.current; const c = el?.children[k] as HTMLElement | undefined; if (el && c) el.scrollTo({ left: c.offsetLeft - (el.clientWidth - c.offsetWidth) / 2, behavior: "smooth" }); };
  return (
    <div className={`mds-swipe is-${kind} mds-reveal`}>
      <div ref={ref} className="mds-swipe-track" onScroll={on}>{children}</div>
      {n > 1 && <div className="mds-swipe-bar">
        <button type="button" className="mds-arrow" aria-label={t("Предыдущее фото")} disabled={at === 0} onClick={() => go(at - 1)}><svg width="20" height="20" viewBox="0 0 24 24" aria-hidden><path d="M14.5 5.5L8 12l6.5 6.5" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" /></svg></button>
        <span className="mds-dots" aria-hidden>{Array.from({ length: n }, (_, k) => <i key={k} className={k === at ? "on" : undefined} />)}</span>
        <button type="button" className="mds-arrow" aria-label={t("Следующее фото")} disabled={at >= n - 1} onClick={() => go(at + 1)}><svg width="20" height="20" viewBox="0 0 24 24" aria-hidden><path d="M9.5 5.5L16 12l-6.5 6.5" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" /></svg></button>
      </div>}
    </div>
  );
}

/** 1 · Кино: один герой на экран, имя под ним; следующий выглядывает сбоку. */
const Cinema = ({ s, tap, n }: Look) => (
  <Swipe kind="film" n={n}>{s.images.map((src, k) => (
    <figure key={k} style={vars({ "--ar": ratioOf(src) })}>{tap(k, undefined, undefined, "(min-width: 735px) 70vw, 100vw")}{s.caps[k] && <figcaption>{typo(s.caps[k] as string)}</figcaption>}</figure>
  ))}</Swipe>
);

/** Ровные ряды: в каждом ряду кадры одной высоты, ряд заполняет ширину точно от края до края. Ни полей, ни обрезки, ни
 *  ступенек (снимок владельца 28.12.2026: «Apple так криво не верстает»). aim — сколько ширин высоты помещается в ряд,
 *  по кругу; из ближайших кадров берётся тот, с которым ряд выходит точнее. */
function pack(r: number[], aim: number[]): number[][] {
  const left = r.map((_, k) => k), rows: number[][] = []; const sum = (a: number[]) => a.reduce((m, k) => m + r[k], 0), all = sum(left);
  // Сколько рядов нужно, чтобы последний был не тоньше и не толще остальных.
  let n = 1, need = aim[0]; while (all - need > aim[n % aim.length] / 2) need += aim[n++ % aim.length];
  for (let i = 0; i < n && left.length; i++) {
    if (i === n - 1) { rows.push(left.splice(0)); break; }
    const T = (aim[i % aim.length] * all) / need, row = [left.shift() as number];
    while (left.length > n - 1 - i) {
      const near = left.slice(0, 5); const best = near.reduce((m, k) => (Math.abs(sum(row) + r[k] - T) < Math.abs(sum(row) + r[m] - T) - 0.02 ? k : m));
      if (Math.abs(sum(row) + r[best] - T) >= Math.abs(sum(row) - T)) break;
      left.splice(left.indexOf(best), 1); row.push(best);
    }
    rows.push(row.sort((a, b) => a - b));
  }
  return rows;
}
function Rows({ s, tap, kind, aim, wide, caps }: Look & { kind: string; aim: number[]; wide: number[]; caps?: boolean }) {
  const big = useColumns() > 2; const rows = pack(s.images.map((x) => ratioOf(x)), big ? wide : aim);
  return <div className={`mds-mosaic is-${kind}`}>{rows.map((row, i) => <div key={i} className="mds-reveal">{row.map((k) => {
    const st = { flex: `${ratioOf(s.images[k]) * 10} 1 0` }, sz = big ? "40vw" : row.length > 2 ? "34vw" : row.length > 1 ? "50vw" : "100vw";
    return caps ? <figure key={k} style={st}>{tap(k, undefined, undefined, sz)}{s.caps[k] && <figcaption>{typo(s.caps[k] as string)}</figcaption>}</figure> : tap(k, undefined, st, sz);
  })}</div>)}</div>;
}
/** 2 · Стена: двадцать даршанов рядом, одним взглядом. */
const Wall = (x: Look) => <Rows {...x} s={{ ...x.s, images: x.s.images.slice(0, 20) }} kind="wall" aim={[2.6]} wide={[6]} />;

/** 3 · Лента гостей: кадры одной высоты, каждый своей ширины, имя под снимком. */
function Ribbon({ s, tap, n }: Look) {
  const [at, setAt] = useState(0);
  return (
    <div className="mds-ribbon mds-reveal">
      <div className="mds-ribbon-track" onScroll={(e) => { const el = e.currentTarget; const k = el.scrollLeft / Math.max(1, el.scrollWidth - el.clientWidth); setAt(Math.round(k * (n - 1))); }}>
        {s.images.map((src, k) => <figure key={k} style={vars({ "--ar": ratioOf(src) })}>{tap(k, undefined, undefined, "(min-width: 735px) 50vw, 86vw")}{s.caps[k] && <figcaption>{typo(s.caps[k] as string)}</figcaption>}</figure>)}
      </div>
      <div className="mds-ribbon-bar" aria-hidden style={vars({ "--f": (at + 1) / n })}><i /></div>
    </div>
  );
}

/** 4 · Личности: портреты целиком, в ряду одной высоты, имена стоят на одной линии. */
const Faces = (x: Look) => <Rows {...x} kind="faces" aim={[1.12]} wide={[2]} caps />;

/** 5 · Течение: крупный ряд, за ним мельче и ещё мельче. */
const Drift = (x: Look) => <Rows {...x} kind="drift" aim={[1.33, 2.1]} wide={[2.7, 4]} />;

/** 6 · Витрина: кадр целиком, под ним лента миниатюр одной высоты; листается пальцем и касанием, как «Фото» на iPhone. */
function Showcase({ s, tap, n }: Look) {
  const [at, setAt] = useState(0); const row = useRef<HTMLDivElement>(null); const x0 = useRef<number>(0);
  const go = (k: number) => { const j = Math.max(0, Math.min(n - 1, k)); setAt(j); const el = row.current, b = el?.children[j] as HTMLElement | undefined; if (el && b) el.scrollTo({ left: b.offsetLeft - (el.clientWidth - b.offsetWidth) / 2, behavior: "smooth" }); };
  return (
    <div className="mds-show mds-reveal">
      <div className="mds-show-main" style={vars({ "--ar": ratioOf(s.images[at]) })} onTouchStart={(e: TouchEvent) => { x0.current = e.touches[0].clientX; }} onTouchEnd={(e: TouchEvent) => { const d = e.changedTouches[0].clientX - x0.current; if (Math.abs(d) > 44) go(at + (d < 0 ? 1 : -1)); }}>
        {s.images.map((_, k) => <div key={k} className={k === at ? "on" : undefined} aria-hidden={k !== at}>{tap(k, undefined, undefined, "(min-width: 735px) 60vw, 100vw")}</div>)}
      </div>
      <div ref={row} className="mds-show-row">{s.images.map((src, k) => <button key={k} type="button" style={vars({ "--ar": ratioOf(src) })} aria-label={phrase("Show photo {0}", "Показать фото {0}", k + 1)} aria-pressed={k === at} onClick={() => go(k)}><Pic src={src} sizes="96px" /></button>)}</div>
    </div>
  );
}

/** 7 · Полотно: ряды от края до края почти без зазоров. */
const Cloth = (x: Look) => <Rows {...x} kind="cloth" aim={[1.33, 1.5]} wide={[3.2]} />;

/** 8 · Прогулка: картина одной высоты тянется вбок свободно, без остановок. */
const Walk = ({ s, tap }: Look) => <div className="mds-walk mds-reveal">{s.images.map((src, k) => tap(k, undefined, vars({ "--ar": ratioOf(src) }), "(min-width: 735px) 50vw, 80vw"))}</div>;

/** 9 · Разворот: крупные кадры в полях страницы, с воздухом между ними. */
const Spread = (x: Look) => <Rows {...x} kind="spread" aim={[1.33]} wide={[2.4]} />;

/** 10 · Две реки: ряды плывут навстречу друг другу вслед за прокруткой. */
const Rivers = ({ s, tap, n }: Look) => {
  const half = Math.ceil(n / 2);
  return <div className="mds-two" data-p data-free>{[0, 1].map((r) => <div key={r}>{s.images.slice(r * half, r * half + half).map((src, k) => tap(r * half + k, undefined, vars({ "--ar": ratioOf(src) }), "(min-width: 735px) 30vw, 60vw"))}</div>)}</div>;
};

/** 11 · Колода: средний кадр впереди, соседние стоят за ним, как карты в руке. */
const Deck = ({ s, tap, n }: Look) => <Swipe kind="deck" n={n}>{s.images.map((src, k) => <figure key={k} style={vars({ "--ar": ratioOf(src) })}>{tap(k, undefined, undefined, "(min-width: 735px) 40vw, 76vw")}</figure>)}</Swipe>;

/** 12 · Створки: высокие полотна рядом. */
const Panels = (x: Look) => <Rows {...x} kind="panels" aim={[1]} wide={[2.2]} />;

/** 13 · Мозаика: крупный ряд сменяется мелким. */
const Bento = (x: Look) => <Rows {...x} kind="bento" aim={[1.5, 1.33, 2.2]} wide={[3, 4.4]} />;

/** 14 · Альбом: развороты по три кадра, большой и два малых; листаются, как страницы. */
const Album = ({ s, tap }: Look) => {
  const pages: number[][] = []; s.images.forEach((_, k) => { if (k % 3 === 0) pages.push([]); pages[pages.length - 1].push(k); });
  return <Swipe kind="album" n={pages.length}>{pages.map((g, i) => {
    const r = g.map((k) => ratioOf(s.images[k])); const side = g.length > 1 ? 1 / r.slice(1).reduce((m, x) => m + 1 / x, 0) : 0;   // доли ширины таковы, что оба столбца одной высоты и ни один кадр не режется
    const big = <div key="a" style={{ flex: `${r[0]} 1 0` }}>{tap(g[0], undefined, undefined, "(min-width: 735px) 40vw, 60vw")}</div>; const few = side ? <div key="b" style={{ flex: `${side} 1 0` }}>{g.slice(1).map((k) => tap(k, undefined, undefined, "(min-width: 735px) 24vw, 34vw"))}</div> : null;
    return <div key={i} className="mds-page" style={vars({ "--ar": r[0] + side })}>{i % 2 ? [few, big] : [big, few]}</div>;
  })}</Swipe>;
};

/** 15 · Божества: каждый лик крупно и целиком, под ним — полное имя. */
const DEITY_PAGES: Record<string, readonly string[]> = {
  "/media/site/454ee250cf5a8afc39a4.jpg": ["srimati-radharani", "sri-krishna"],
  "/media/chronicle/anudasa-858.jpg": ["gauranga-mahaprabhu"],
  "/media/chronicle/anudasa-859.jpg": ["jagannatha-patita-pavana"],
};
const Deities = ({ s, tap }: Look) => {
  const l = tongue();
  return <div className="mds-deities">{s.images.map((src, k) => {
    const pages = (DEITY_PAGES[src] ?? []).flatMap(id => HEADS.filter(h => h.id === id && h.status === "live"));
    return <figure key={k}>{tap(k, "mds-reveal", undefined, "(min-width: 735px) 46vw, 100vw")}{s.caps[k] && <figcaption className="mds-reveal">{typo(s.caps[k] as string)}</figcaption>}{!!pages.length && <div className="mds-deity-links">{pages.map(h=><a key={h.id} href={at(l,h.slug)} onClick={leave}>{h.name[l]}</a>)}</div>}</figure>;
  })}</div>;
};

/** 16 · Такт: крупный лик, за ним два рядом, и снова крупный. */
/** Ритм по шесть снимков: крупный и два малых. Остаток на iPad и Маке встаёт ровным рядом: одна высота, ширина по самому снимку, поэтому ни чёрных дыр, ни срезанных краёв. */
const Rhythm = ({ s, tap }: Look) => {
  const n = s.images.length, left = n % 6, tail = left && left < 3 && n > 6 ? left + 6 : left, head = n - tail, rows: number[][] = []; const cut = tail > 4 ? Math.ceil(tail / 2) : tail; for (let k = head; k < n; k += cut) rows.push(Array.from({ length: Math.min(cut, n - k) }, (_, j) => k + j));
  const one = (k: number) => tap(k, "mds-reveal" + (k % 3 === 0 ? " big" : k % 3 === 1 && k === n - 1 ? " last" : ""), vars({ "--d": `${(k % 3) * 80}ms`, "--ar": ratioOf(s.images[k]) }), k % 3 === 0 || (k % 3 === 1 && k === n - 1) ? "(min-width: 735px) 50vw, 100vw" : "(min-width: 735px) 30vw, 50vw", k >= n - 2);
  return <div className="mds-rhythm" data-free>{s.images.slice(0, head).map((_, k) => one(k))}{rows.map((r) => <div key={r[0]} className="row">{r.map(one)}</div>)}</div>;
};

/** 17 · Полотна: на телефоне каждое следующее ложится поверх прежнего, на широком экране стоят рядом. */
const Triptych = ({ s, tap }: Look) => <div className="mds-triptych">{s.images.map((_, k) => <div key={k}>{tap(k, undefined, undefined, "(min-width: 735px) 33vw, 100vw")}</div>)}</div>;

/**
 * 18 · Личности, как модели у Apple: ровные карточки, фигура крупно и чётко, вокруг мягко уходит из резкости фон её же снимка
 * (tools/dhama/who.py; лики и формы не меняются). Сверху — группы из полного списка. Нажатие открывает сам снимок целиком.
 * Слово владельца 28.12.2026: «Например, как там отображены модели. Модели iPhone, MacBook». Имя → [снимок, группа, кто это].
 */
const WAVES = ["Герои Гауранга Лилы", "Вторая и третья волны", "Беспрецедентная волна"] as const;
const WHO: Record<string, [string, 0 | 1 | 2, string]> = {
  "Шрила Мадхавендра Пури": ["madhavendra", 0, "Духовный учитель Шрилы Ишвары Пури"],
  "Шримати Джахнава Тхакурани": ["jahnava", 0, "Дорогая супруга Нитьянанды Прабху"],
  "Шрила Сварупа Дамодара Госвами": ["svarupa", 0, "Секретарь и неразлучный спутник Гауранги Махапрабху"],
  "Шрила Рамананда Рай": ["ramananda", 0, "Собеседник Гауранги Махапрабху в разговоре о высшей любви"],
  "Шрила Рагхунатх дас Госвами": ["raghunatha-dasa", 0, "Один из шести Госвами Вриндавана"],
  "Шрила Прабодхананда Сарасвати Тхакур": ["prabodhananda", 0, "Автор «Шри Чайтанья-чандрамриты»"],
  "Шрила Бхугарбха Госвами": ["bhugarbha", 0, "Близкий друг Шрилы Локанатхи Госвами"],
  "Шрила Нарахари Саркар Тхакур": ["narahari", 0, "Из Шрикханды. Его очень любил Гауранга Махапрабху"],
  "Шрила Шивананда Сена": ["shivananda", 0, "Каждый год вёл преданных из Бенгалии в Джаганнатха Пури"],
  "Шрила Нрисимхананда Брахмачари": ["nrisimhananda", 0, "В уме украсил дорогу Гауранги Махапрабху во Вриндаван"],
  "Шрила Баладева Видьябхушана": ["baladeva", 1, "Автор «Говинда-бхашьи»"],
  "Е.М. Ямуна Деви Даси": ["yamuna", 2, "Ученица Шрилы Прабхупады. Её голос звучит в молитвах «Говиндам»"],
  "Е.С. Индрадьюмна Свами Махарадж": ["indradyumna", 2, "Ученик Шрилы Прабхупады. Проводит фестивали в Польше"],
  "Е.С. Шачинандана Свами Махарадж": ["sacinandana", 2, "Ученик Шрилы Прабхупады. Учит глубокому повторению святого имени"],
  "Е.С. Бхакти Тиртха Свами Махарадж": ["bhakti-tirtha", 2, "Ученик Шрилы Прабхупады. Проповедовал в Африке и Америке"],
  "Е.С. Дханурдхара Свами Махарадж": ["dhanurdhara", 2, "Ученик Шрилы Прабхупады. Автор книги «Волны преданности»"],
  "Е.С. Харикеша Свами Махарадж": ["harikesha", 2, "Ученик Шрилы Прабхупады. Издавал его книги на многих языках Европы"],
  "Е.С. Кадамба Канана Свами Махарадж": ["kadamba-kanana", 2, "Киртания и проповедник. Был президентом храма Кришны и Баларамы во Вриндаване"],
};
const Way = ({ d }: { d: string }) => <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden><path d={d} fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" /></svg>;
/** Переключатель капсулой: метка едет под нажатым словом. */
function useThumb<T extends HTMLElement>(key: unknown): RefObject<T> {
  const box = useRef<T>(null);
  useLayoutEffect(() => {
    const el = box.current; if (!el) return; const put = () => { const a = el.querySelector<HTMLElement>("[aria-pressed=true]"); if (!a) return; el.style.setProperty("--x", `${a.offsetLeft}px`); el.style.setProperty("--w", `${a.offsetWidth}px`); };
    put(); const ro = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(put); ro?.observe(el); return () => ro?.disconnect();
  }, [key]);
  return box;
}
function Cast({ s, show }: { s: Shots; show: (i: number) => void }) {
  const row = useRef<HTMLUListElement>(null); const [g, setG] = useState(-1), [end, setEnd] = useState([true, false]), thumb = useThumb<HTMLDivElement>(g);
  const all = Object.entries(WHO).map(([name, w]) => ({ name, img: w[0], g: w[1], line: w[2], i: s.caps.findIndex((c) => c === name || c === t(name)) })).filter((x) => x.i >= 0);
  const list = g < 0 ? all : all.filter((x) => x.g === g);
  const look = () => { const el = row.current; if (el) setEnd([el.scrollLeft < 8, el.scrollLeft > el.scrollWidth - el.clientWidth - 8]); };
  useEffect(() => { const el = row.current; if (el) el.scrollLeft = 0; look(); window.addEventListener("resize", look); return () => window.removeEventListener("resize", look); }, [g]);
  const go = (k: number) => { const el = row.current, c = el?.children[0] as HTMLElement | undefined; if (el && c) el.scrollBy({ left: k * Math.max(1, Math.floor((el.clientWidth - 40) / (c.offsetWidth + 20)) - 1) * (c.offsetWidth + 20), behavior: "smooth" }); };
  return (
    <div className="mds-cast">
      <div className="mds-cast-head"><h2 className="mds-headline mds-reveal">{typo(s.eyebrow ?? "")}</h2></div>
      <div className="mds-cast-pills" role="group" aria-label={t("Группы")}><div ref={thumb}>{["Все", ...WAVES].map((x, k) => <button key={x} type="button" aria-pressed={g === k - 1} onClick={() => setG(k - 1)}>{typo(x)}</button>)}</div></div>
      <ul ref={row} key={g} onScroll={look}>{list.map((x, k) => (
        <li key={x.name} style={vars({ "--i": Math.min(k, 5) })}><button type="button" aria-label={`${phrase("Open photo", "Открыть фото")}: ${t(x.name)}`} onClick={() => show(x.i)}><i><img src={`/who/${x.img}.webp`} width={744} height={784} alt="" loading="lazy" decoding="async" draggable={false} /></i><strong>{typo(x.name)}</strong><span>{typo(x.line)}</span></button></li>
      ))}</ul>
      <div className="mds-cast-ways"><button type="button" className="mds-arrow" aria-label={t("Предыдущее фото")} disabled={end[0]} onClick={() => go(-1)}><Way d="M14.5 5.5L8 12l6.5 6.5" /></button><button type="button" className="mds-arrow" aria-label={t("Следующее фото")} disabled={end[1]} onClick={() => go(1)}><Way d="M9.5 5.5L16 12l-6.5 6.5" /></button></div>
    </div>
  );
}

const LOOKS = { cinema: Cinema, wall: Wall, ribbon: Ribbon, stack: Faces, drift: Drift, showcase: Showcase, cloth: Cloth, walk: Walk, spread: Spread, rivers: Rivers, deck: Deck, panels: Panels, bento: Bento, depth: Album, deities: Deities, rhythm: Rhythm, triptych: Triptych, cast: Ribbon };
export type LookName = keyof typeof LOOKS;
/** Порядок раскладок по ходу страницы: соседние не похожи. */
export const LOOK_ORDER: LookName[] = ["cinema", "wall", "ribbon", "stack", "drift", "showcase", "cloth", "walk", "spread", "rivers", "deck", "panels", "bento", "depth"];
export function Gallery({ look, ...s }: Shots & { look: LookName }) {
  const [open, setOpen] = useState<number | null>(null);
  const n = s.images.length; const V = LOOKS[look] ?? Ribbon;
  const tap: Tap = (i, cls, style, sizes, whole) => (
    <button key={i} type="button" className={"mds-pic" + (cls ? ` ${cls}` : "")} style={style} aria-label={s.caps[i] ? `${phrase("Open photo", "Открыть фото")}: ${s.caps[i]}` : phrase("Open photo {0} of {1}", "Открыть фото {0} из {1}", i + 1, n)} onClick={() => setOpen(i)}>
      <Pic src={s.images[i]} sizes={sizes} alt={s.caps[i] ?? ""} whole={whole} />
    </button>
  );
  return (
    <>
      {look !== "cast" && s.eyebrow && <div className="mds-eyebrow mds-look-title mds-reveal">{typo(s.eyebrow)}</div>}
      {look === "cast" ? <Cast s={s} show={setOpen} /> : <V s={s} tap={tap} n={n} />}
      {open !== null && <FilmViewer frames={s.images.map((src, i) => ({ kind: "image", src, title: s.caps[i] ? typo(s.caps[i] as string) : null }))} start={open} onClose={() => setOpen(null)} />}
    </>
  );
}

const many = (n: number, a: string, b: string, c: string) => { const d = n % 10, h = n % 100; return `${n} ${d === 1 && h !== 11 ? a : d > 1 && d < 5 && (h < 12 || h > 14) ? b : c}`; };

export function useColumns() {
  const [n, setN] = useState(() => (typeof window !== "undefined" && window.matchMedia("(min-width: 735px)").matches ? 3 : 2));
  useEffect(() => { const q = window.matchMedia("(min-width: 735px)"); const on = () => setN(q.matches ? 3 : 2); on(); q.addEventListener?.("change", on); return () => q.removeEventListener?.("change", on); }, []);
  return n;
}

/** Ширина ряда гостей в формах снимков: на телефоне своя раскладка, на iPad снимков в ряду меньше, чем на Маке. */
function useSpan() {
  const at = () => (typeof window === "undefined" ? 2.75 : window.matchMedia("(min-width: 1069px)").matches ? 2.75 : window.matchMedia("(min-width: 735px)").matches ? 1.9 : 0); const [n, setN] = useState(at);
  useEffect(() => { const q = ["(min-width: 1069px)", "(min-width: 735px)"].map((x) => window.matchMedia(x)); const on = () => setN(at()); on(); q.forEach((x) => x.addEventListener?.("change", on)); return () => q.forEach((x) => x.removeEventListener?.("change", on)); }, []);
  return n;
}

/** Ряды одной высоты. На телефоне по два узких снимка, широкий стоит один; на Маке снимки меняются местами, пока ряды не сравняются. */
function rowsOf(r: number[], big: number): number[][] {
  if (!big) {
    const slim = r.map((_, k) => k).filter((k) => r[k] <= 1), solo = slim.length % 2 ? slim.reduce((m, k) => (r[k] > r[m] ? k : m)) : -1, out: number[][] = []; let wait = -1;
    r.forEach((x, k) => { if (x > 1 || k === solo) out.push([k]); else if (wait < 0) { wait = out.length; out.push([k]); } else { out[wait].push(k); wait = -1; } }); return out;
  }
  const n = Math.max(1, Math.round(r.reduce((a, b) => a + b, 0) / big)), rows: number[][] = Array.from({ length: n }, () => []), sum = (a: number[]) => a.reduce((m, k) => m + r[k], 0);
  r.map((_, k) => k).sort((a, b) => r[b] - r[a] || a - b).forEach((k) => { rows.reduce((m, x) => (sum(x) < sum(m) - 0.001 ? x : m)).push(k); });
  return rows.map((x) => x.sort((a, b) => a - b)).sort((a, b) => a[0] - b[0]);
}
/** Имя в узкой карточке: длинные слова могут уйти на новую строку, короткие остаются со своим именем. */
const loose = (x: string) => x.replace(/([^\s\u00a0]{3,})\u00a0(?=[^\s\u00a0]{3,})/g, (m, a: string) => (/^(?:Шрил[а-я]{1,2}|Шримати|Śrīla|Śrīmatī|Е\.[СМ]\.|H\.[HG]\.)$/.test(a) ? m : a + " "));   // обращение остаётся с именем
/** Обложка, где над кадром вшита чёрная полоса с титром: показывается сам кадр, 4:3 у нижнего края. */
const BARE = /-966-poster/;
/** Гости: у каждого своя карточка с обложкой целиком; записи киртанов — отдельным списком. */
export function GuestCards({ guests }: { guests: Guest[] }) {
  const [open, setOpen] = useState<number | null>(null);
  const seen = (g: Guest) => g.items.filter((x) => x.kind !== "audio"); const cards = guests.filter((g) => seen(g).length);
  const sound = guests.flatMap((g) => g.items.filter((x) => x.kind === "audio").map((x) => ({ g, x })));
  // ровные ряды: у всех снимков ряда одна высота, ширина каждого идёт за его формой, имена стоят на одной строке
  const face = (g: Guest) => { const it = seen(g); const f = it.find((x) => x.poster || x.kind === "image") ?? it[0]; return f.kind === "image" ? f.src : f.poster; };
  const ar = cards.map((g) => (BARE.test(face(g) ?? "") ? 4 / 3 : ratioOf(face(g), 0.5625))), rows = rowsOf(ar, useSpan());
  const frames: Frame[] = open === null ? [] : seen(cards[open]).map((x) => ({ kind: x.kind === "video" ? "video" : "image", src: x.src, poster: x.poster, title: typo(own(x.who || cards[open].who)), sub: typo([own(x.cap), x.when ?? cards[open].when].filter(Boolean).join(" · ")) }));
  return (
    <>
      <div className="mds-people">{rows.map((row, c) => <ul key={c}>{row.map((k) => { const g = cards[k];
        const it = seen(g); const first = it.find((x) => x.poster || x.kind === "image") ?? it[0]; const pic = first.kind === "image" ? first.src : first.poster; const v = it.filter((x) => x.kind === "video").length; const f = it.length - v;
        return (
          <li key={k} className={BARE.test(pic ?? "") ? "mds-reveal low" : "mds-reveal"} style={vars({ "--ar": ar[k] })}>
            <button type="button" aria-label={`${phrase("Open", "Открыть")}: ${own(g.who)}, ${g.when}`} onClick={() => setOpen(k)}>
              {pic && <Pic src={pic} sizes={ar[k] > 0.8 ? "(min-width: 735px) 48vw, 88vw" : "(min-width: 735px) 32vw, 48vw"} />}
              <span className="mds-tile-time"><PlayGlyph />{it.length === 1 ? clock(first.dur) ?? t("Видео") : english() ? phrase(v === 1 ? "{0} video" : "{0} videos", "", v) + (f ? ", " + phrase(f === 1 ? "{0} photo" : "{0} photos", "", f) : "") : many(v, "видео", "видео", "видео") + (f ? `, ${f} фото` : "")}</span>
            </button>
            <h3>{loose(typo(own(g.who)))}</h3>
            <p>{typo(g.when)}</p>
          </li>
        );
      })}</ul>)}</div>
      {sound.length > 0 && <div className="mds-kirtans"><h3 className="mds-eyebrow mds-reveal">{t("Записи киртанов")}</h3>{sound.map(({ g, x }) => (
        <div key={x.src} className="mds-reveal"><h4>{typo(own(g.who))}</h4><p>{typo(g.when)}</p><AudioShowcaseCard bare src={fast(x.src)} title={own(g.who)} durationHint={clock(x.dur) ?? undefined} favKey={`content-audio:${x.src}`} /></div>
      ))}</div>}
      {open !== null && <FilmViewer frames={frames} start={0} onClose={() => setOpen(null)} />}
    </>
  );
}

/** Лента @mahabhava — сеткой, как в самом Instagram. */
const FEED = 12;
export function FeedGrid({ items }: { items: GuestItem[] }) {
  const [open, setOpen] = useState<number | null>(null); const [n, setN] = useState(FEED);
  const frames: Frame[] = items.map((x) => ({ kind: x.kind === "video" ? "video" : "image", src: x.src, poster: x.poster, title: typo(own(x.cap)) || t("Махабхава Дхама"), sub: "@mahabhava" }));
  return (
    <>
      <ul className="mds-insta">{items.slice(0, n).map((x, k) => { const pic = x.kind === "image" ? x.src : x.poster; return (
        <li key={x.src}><button type="button" aria-label={`${x.kind === "video" ? phrase("Watch", "Смотреть") : phrase("Open photo", "Открыть фото")}: ${own(x.cap) || t("Махабхава Дхама")}`} onClick={() => setOpen(k)}>{pic && <Pic src={pic} sizes="(min-width: 735px) 17vw, 34vw" />}{x.kind === "video" && <PlayGlyph />}</button></li>
      ); })}</ul>
      {n < items.length && <button type="button" className="mds-more mds-more-quiet mds-insta-more" onClick={() => setN(n + 24)}>{t("Показать ещё")}</button>}
      {open !== null && <FilmViewer frames={frames} start={open} onClose={() => setOpen(null)} />}
    </>
  );
}

/** Лента Махабхава Дхамы: одна, без месяцев, от новых дней к прежним (слово владельца 28.12.2026). Порядок дней строгий; кадры
 *  ряда одной высоты и вместе занимают всю ширину. Ряды прибавляются по кнопке, поэтому до конца страницы легко дойти. */
export function Stream({ items }: { items: GuestItem[] }) {
  const big = useColumns() > 2; const step = big ? 4 : 8; const [open, setOpen] = useState<number | null>(null); const [n, setN] = useState(1);
  const list = items.filter((x) => x.kind !== "audio"); const ar = (x: GuestItem) => ratioOf(x.kind === "image" ? x.src : x.poster, 0.5625), aim = big ? 2.55 : 1.18;
  const rows: number[][] = []; let sum = 0;
  list.forEach((x, k) => { const r = ar(x), row = rows[rows.length - 1]; if (row && Math.abs(sum + r - aim) <= Math.abs(sum - aim)) { row.push(k); sum += r; } else { rows.push([k]); sum = r; } });
  const now = new Date().getFullYear(); const day = (x: GuestItem) => (x.when ?? "").replace(new RegExp(`,? ${now}$`), "");
  const frames: Frame[] = list.map((x) => ({ kind: x.kind === "video" ? "video" : "image", src: x.src, poster: x.poster, title: typo(own(x.cap)) || t("Махабхава Дхама"), sub: x.when ?? null }));
  return (
    <>
      <div className="mds-stream">{rows.slice(0, n * step).map((row, i) => { const s = row.reduce((m, k) => m + ar(list[k]), 0), rest = i === rows.length - 1 ? Math.max(0, aim - s) : 0; return (
        <div key={i}>{row.map((k) => { const x = list[k], pic = x.kind === "image" ? x.src : x.poster, last = list[k - 1], same = !!last && row.includes(k - 1) && last.cap === x.cap && last.when === x.when; return (
          <figure key={x.src} style={{ flex: `${ar(x) * 10} 1 0` }}>
            <button type="button" style={vars({ "--ar": ar(x) })} aria-label={`${x.kind === "video" ? phrase("Watch", "Смотреть") : phrase("Open photo", "Открыть фото")}: ${[own(x.cap) || t("Махабхава Дхама"), x.when].filter(Boolean).join(", ")}`} onClick={() => setOpen(k)}>
              {pic && <Pic src={pic} sizes="(min-width: 735px) 26vw, 50vw" />}{x.kind === "video" && <span className="mds-tile-time"><PlayGlyph />{clock(x.dur)}</span>}
            </button>
            {!same && <figcaption>{x.cap && <b>{loose(typo(own(x.cap)))}</b>}<span>{typo(day(x))}</span></figcaption>}
          </figure>
        ); })}{rest > 0.15 && <i style={{ flex: `${rest * 10} 1 0` }} />}</div>
      ); })}</div>
      {n * step < rows.length && <button type="button" className="mds-more mds-more-quiet mds-insta-more" onClick={() => setN(n + 1)}>{t("Показать ещё")}</button>}
      {open !== null && <FilmViewer frames={frames} start={open} onClose={() => setOpen(null)} />}
    </>
  );
}

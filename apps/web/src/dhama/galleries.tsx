/**
 * Галереи презентации: у каждой свой жест, ни одна не повторяется.
 *
 * Правило одно на всех: кадр виден целиком. Пропорции берутся из самого снимка (lite.sizeOf), поэтому
 * лики и вайшнавы не обрезаются ни в одной раскладке. Нажатие открывает снимок во весь экран.
 */
import { useEffect, useState, type CSSProperties, type ReactNode } from "react";
import { FilmViewer, type Frame } from "./FilmViewer";
import { AudioShowcaseCard } from "../AudioShowcaseCard";
import type { Guest, GuestItem } from "./DhamaGuests";
import { PlayGlyph } from "./DhamaGuests";
import { clock, fast, lite, liteFallback, ratioOf, sharp, sizeOf } from "./lite";
import { own, typo } from "./canon";
import { Pin, step } from "./stage";

const vars = (o: Record<string, string | number>) => o as unknown as CSSProperties;

/** Снимок: телефон сам берёт копию под свою плотность экрана. */
export function Pic({ src, alt = "", sizes = "100vw", eager }: { src: string; alt?: string; sizes?: string; eager?: boolean }) {
  const d = sizeOf(src); const a = lite(src), b = sharp(src); const w = d ? Math.min(d[0], d[1] >= d[0] ? 1280 : 1920) : 1280;
  return <img src={b} srcSet={a !== b && w > 640 ? `${a} 640w, ${b} ${w}w` : undefined} sizes={sizes} width={d?.[0]} height={d?.[1]} alt={alt} loading={eager ? "eager" : "lazy"} decoding="async" onError={liteFallback(src)} style={d ? { aspectRatio: `${d[0]} / ${d[1]}` } : undefined} />;
}

export interface Shots { images: string[]; caps: (string | null)[]; eyebrow?: string | null }
type Tap = (i: number, cls?: string, style?: CSSProperties, sizes?: string) => ReactNode;
interface Look { s: Shots; tap: Tap; n: number }

/** 1 · Кино: один герой на экран, кадры перетекают друг в друга, имя меняется вместе с ними. */
const Cinema = ({ s, tap, n }: Look) => (
  <Pin len={1 + n * 0.62} steps={n} className="mds-cinema">
    <div className="mds-steps">{s.images.map((src, k) => (
      <figure key={k} {...step(k)}>
        <img className="mds-cinema-air" src={lite(src)} alt="" aria-hidden loading="lazy" decoding="async" />
        {tap(k, undefined, vars({ "--ar": ratioOf(src) }), "(min-width: 760px) 80vw, 100vw")}
        {s.caps[k] && <figcaption>{typo(s.caps[k] as string)}</figcaption>}
      </figure>
    ))}</div>
    <div className="mds-ticks" aria-hidden>{s.images.map((_, k) => <i key={k} style={vars({ "--i": k })} />)}</div>
  </Pin>
);

/** 2 · Отъезд: один кадр во весь экран отдаляется, и вокруг открывается вся стена. */
const Wall = ({ s, tap }: Look) => (
  <Pin len={2.6} className="mds-wall">
    <div className="mds-wall-grid">{s.images.slice(0, 20).map((_, k) => tap(k, undefined, undefined, k === 9 ? "100vw" : "(min-width: 760px) 14vw, 25vw"))}</div>
  </Pin>
);

/** 3 · Лента гостей: кадры одной высоты, каждый своей ширины, имя под снимком. */
function Ribbon({ s, tap, n }: Look) {
  const [at, setAt] = useState(0);
  return (
    <div className="mds-ribbon mds-reveal">
      <div className="mds-ribbon-track" onScroll={(e) => { const el = e.currentTarget; const k = el.scrollLeft / Math.max(1, el.scrollWidth - el.clientWidth); setAt(Math.round(k * (n - 1))); }}>
        {s.images.map((src, k) => <figure key={k} style={vars({ "--ar": ratioOf(src) })}>{tap(k, undefined, undefined, "(min-width: 760px) 50vw, 86vw")}{s.caps[k] && <figcaption>{typo(s.caps[k] as string)}</figcaption>}</figure>)}
      </div>
      <div className="mds-ribbon-bar" aria-hidden style={vars({ "--f": (at + 1) / n })}><i /></div>
    </div>
  );
}

/** 4 · Стопка: каждая личность ложится поверх предыдущей, как карта. */
const Stack = ({ s, tap }: Look) => (
  <ul className="mds-stack">{s.images.map((src, k) => (
    <li key={k} style={vars({ "--i": k })}><figure>{tap(k, undefined, vars({ "--ar": ratioOf(src) }), "(min-width: 760px) 40vw, 80vw")}{s.caps[k] && <figcaption>{typo(s.caps[k] as string)}</figcaption>}</figure></li>
  ))}</ul>
);

/** 5 · Течение: столбцы плывут с разной скоростью. */
function Drift({ s, tap }: Look) {
  const cols: number[][] = [[], [], []]; const high = [0, 0, 0];
  s.images.forEach((src, k) => { const c = high.indexOf(Math.min(...high)); cols[c].push(k); high[c] += 1 / ratioOf(src); });
  return <div className="mds-drift" data-p>{cols.map((c, i) => <div key={i} style={vars({ "--k": [0, -1, 0.6][i] })}>{c.map((k) => tap(k, undefined, undefined, "(min-width: 760px) 33vw, 50vw"))}</div>)}</div>;
}

/** 6 · Витрина: большой кадр и ряд маленьких под ним. */
function Showcase({ s, tap }: Look) {
  const [at, setAt] = useState(0);
  return (
    <div className="mds-show mds-reveal">
      <div className="mds-show-main">{s.images.map((src, k) => <div key={k} className={k === at ? "on" : undefined} aria-hidden={k !== at}><img className="mds-show-air" src={lite(src)} alt="" aria-hidden loading="lazy" decoding="async" />{tap(k, undefined, undefined, "(min-width: 760px) 60vw, 100vw")}</div>)}</div>
      <div className="mds-show-row">{s.images.map((src, k) => <button key={k} type="button" aria-label={`Показать фото ${k + 1}`} aria-pressed={k === at} onClick={() => setAt(k)}><Pic src={src} sizes="96px" /></button>)}</div>
    </div>
  );
}

/** 7 · Полотно: ряды от края до края без зазоров, ширина каждого кадра — по его пропорции. */
const Canvas4 = ({ s, tap }: Look) => {
  const rows: number[][] = []; let row: number[] = [], sum = 0;
  s.images.forEach((src, k) => { row.push(k); sum += ratioOf(src); if (sum >= 1.3) { rows.push(row); row = []; sum = 0; } });
  if (row.length) rows.push(row);
  return <div className="mds-cloth">{rows.map((r, i) => <div key={i} className="mds-reveal">{r.map((k) => tap(k, undefined, { flex: `${ratioOf(s.images[k])} 1 0` }, "(min-width: 760px) 50vw, 60vw"))}</div>)}</div>;
};

/** 8 · Прогулка: страница стоит, а картина проходит мимо вбок. */
const Walk = ({ s, tap, n }: Look) => (
  <Pin len={1 + n * 0.42} className="mds-walk">
    <div className="mds-walk-track">{s.images.map((src, k) => tap(k, undefined, vars({ "--ar": ratioOf(src) }), "(min-width: 760px) 70vw, 90vw"))}</div>
  </Pin>
);

/** 9 · Разворот: крупные и малые кадры чередуются слева и справа и расходятся на ходу. */
const Spread = ({ s, tap }: Look) => <div className="mds-spread">{s.images.map((src, k) => <div key={k} data-p className={ratioOf(src) > 1 ? "w" : "t"}>{tap(k, "mds-reveal", undefined, "(min-width: 760px) 55vw, 84vw")}</div>)}</div>;

/** 10 · Две реки: ряды плывут навстречу друг другу вслед за прокруткой. */
const Rivers = ({ s, tap, n }: Look) => {
  const half = Math.ceil(n / 2);
  return <div className="mds-two" data-p>{[0, 1].map((r) => <div key={r}>{s.images.slice(r * half, r * half + half).map((src, k) => tap(r * half + k, undefined, vars({ "--ar": ratioOf(src) }), "(min-width: 760px) 30vw, 60vw"))}</div>)}</div>;
};

/** 11 · Колода: верхний кадр уходит в сторону и открывает следующий. */
const Deck = ({ s, tap, n }: Look) => (
  <Pin len={1 + n * 0.36} className="mds-deck">
    <div style={vars({ "--n": n })}>{s.images.map((src, k) => tap(k, undefined, vars({ "--i": k, "--k": k % 2 ? 1 : -1, "--ar": ratioOf(src), zIndex: n - k }), "(min-width: 760px) 50vw, 86vw"))}</div>
  </Pin>
);

/** 12 · Створки: высокие полотна поднимаются одно за другим. */
const Panels = ({ s, tap }: Look) => <div className="mds-panels" data-p>{s.images.map((_, k) => tap(k, undefined, vars({ "--i": k }), "(min-width: 760px) 25vw, 50vw"))}</div>;

/** 13 · Мозаика: крупные и мелкие плитки одной пропорции. */
function Bento({ s, tap }: Look) {
  const wide = s.images.map((src, k) => ({ k, r: ratioOf(src) })); const order = [...wide.filter((x) => x.r > 1.1), ...wide.filter((x) => x.r <= 1.1).sort((a, b) => a.r - b.r)];
  return <div className="mds-bento">{order.map((x, i) => tap(x.k, "mds-reveal" + (x.r > 1.1 && i % 7 === 0 ? " big" : x.r > 0.9 && x.r <= 1.1 ? " big" : ""), vars({ "--d": `${(i % 3) * 70}ms` }), "(min-width: 760px) 50vw, 100vw"))}</div>;
}

/** 14 · Глубина: кадры приближаются из темноты и проходят мимо. */
const Depth = ({ s, tap, n }: Look) => (
  <Pin len={1 + n * 0.5} className="mds-depth">
    <div style={vars({ "--n": n })}>{s.images.map((src, k) => tap(k, undefined, vars({ "--i": k, "--k": k % 2 ? 1 : -1, "--ar": ratioOf(src), zIndex: n - k }), "(min-width: 760px) 50vw, 80vw"))}</div>
  </Pin>
);

const LOOKS = { cinema: Cinema, wall: Wall, ribbon: Ribbon, stack: Stack, drift: Drift, showcase: Showcase, cloth: Canvas4, walk: Walk, spread: Spread, rivers: Rivers, deck: Deck, panels: Panels, bento: Bento, depth: Depth };
export type LookName = keyof typeof LOOKS;
/** Порядок раскладок по ходу страницы: соседние не похожи. */
export const LOOK_ORDER: LookName[] = ["cinema", "wall", "ribbon", "stack", "drift", "showcase", "cloth", "walk", "spread", "rivers", "deck", "panels", "bento", "depth"];
/** Раскладки, которые сами занимают экран: отступ и рамка им не нужны. */
export const PINNED = new Set<LookName>(["cinema", "wall", "walk", "deck", "depth"]);

export function Gallery({ look, ...s }: Shots & { look: LookName }) {
  const [open, setOpen] = useState<number | null>(null);
  const n = s.images.length; const V = LOOKS[look] ?? Ribbon;
  const tap: Tap = (i, cls, style, sizes) => (
    <button key={i} type="button" className={"mds-pic" + (cls ? ` ${cls}` : "")} style={style} aria-label={s.caps[i] ? `Открыть фото: ${s.caps[i]}` : `Открыть фото ${i + 1} из ${n}`} onClick={() => setOpen(i)}>
      <Pic src={s.images[i]} sizes={sizes} alt={s.caps[i] ?? ""} />
    </button>
  );
  return (
    <>
      {s.eyebrow && <div className="mds-eyebrow mds-look-title mds-reveal">{typo(s.eyebrow)}</div>}
      <V s={s} tap={tap} n={n} />
      {open !== null && <FilmViewer frames={s.images.map((src, i) => ({ kind: "image", src, title: s.caps[i] ? typo(s.caps[i] as string) : null }))} start={open} onClose={() => setOpen(null)} />}
    </>
  );
}

const many = (n: number, a: string, b: string, c: string) => { const d = n % 10, h = n % 100; return `${n} ${d === 1 && h !== 11 ? a : d > 1 && d < 5 && (h < 12 || h > 14) ? b : c}`; };

function useColumns() {
  const [n, setN] = useState(() => (typeof window !== "undefined" && window.matchMedia("(min-width: 760px)").matches ? 3 : 2));
  useEffect(() => { const q = window.matchMedia("(min-width: 760px)"); const on = () => setN(q.matches ? 3 : 2); on(); q.addEventListener?.("change", on); return () => q.removeEventListener?.("change", on); }, []);
  return n;
}

/** Гости: у каждого своя карточка с обложкой целиком; записи киртанов — отдельным списком. */
export function GuestCards({ guests }: { guests: Guest[] }) {
  const [open, setOpen] = useState<number | null>(null);
  const seen = (g: Guest) => g.items.filter((x) => x.kind !== "audio"); const cards = guests.filter((g) => seen(g).length);
  const sound = guests.flatMap((g) => g.items.filter((x) => x.kind === "audio").map((x) => ({ g, x })));
  // карточки разной высоты ложатся в столбцы без пустот, порядок — слева направо
  const face = (g: Guest) => { const it = seen(g); const f = it.find((x) => x.poster || x.kind === "image") ?? it[0]; return f.kind === "image" ? f.src : f.poster; };
  const cols: number[][] = Array.from({ length: useColumns() }, () => []); const high = cols.map(() => 0);
  cards.forEach((g, k) => { const c = high.indexOf(Math.min(...high)); cols[c].push(k); high[c] += 1 / ratioOf(face(g), 0.5625) + 0.42; });
  const frames: Frame[] = open === null ? [] : seen(cards[open]).map((x) => ({ kind: x.kind === "video" ? "video" : "image", src: x.src, poster: x.poster, title: typo(own(x.who || cards[open].who)), sub: typo([own(x.cap), x.when ?? cards[open].when].filter(Boolean).join(" · ")) }));
  return (
    <>
      <div className="mds-people">{cols.map((col, c) => <ul key={c}>{col.map((k) => { const g = cards[k];
        const it = seen(g); const first = it.find((x) => x.poster || x.kind === "image") ?? it[0]; const pic = first.kind === "image" ? first.src : first.poster; const v = it.filter((x) => x.kind === "video").length; const f = it.length - v;
        return (
          <li key={k} className="mds-reveal" style={vars({ "--d": `${(k % 2) * 90}ms` })}>
            <button type="button" aria-label={`Открыть: ${own(g.who)}, ${g.when}`} onClick={() => setOpen(k)}>
              {pic && <Pic src={pic} sizes="(min-width: 760px) 32vw, 48vw" />}
              <span className="mds-tile-time"><PlayGlyph />{it.length === 1 ? clock(first.dur) ?? "Видео" : many(v, "видео", "видео", "видео") + (f ? `, ${f} фото` : "")}</span>
            </button>
            <h3>{typo(own(g.who))}</h3>
            <p>{typo(g.when)}</p>
          </li>
        );
      })}</ul>)}</div>
      {sound.length > 0 && <div className="mds-kirtans"><h3 className="mds-eyebrow mds-reveal">Записи киртанов</h3>{sound.map(({ g, x }) => (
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
  const frames: Frame[] = items.map((x) => ({ kind: x.kind === "video" ? "video" : "image", src: x.src, poster: x.poster, title: typo(own(x.cap)) || "Махабхава Дхама", sub: "@mahabhava" }));
  return (
    <>
      <ul className="mds-insta">{items.slice(0, n).map((x, k) => { const pic = x.kind === "image" ? x.src : x.poster; return (
        <li key={x.src}><button type="button" aria-label={`${x.kind === "video" ? "Смотреть" : "Открыть фото"}: ${own(x.cap) || "Махабхава Дхама"}`} onClick={() => setOpen(k)}>{pic && <Pic src={pic} sizes="(min-width: 760px) 17vw, 34vw" />}{x.kind === "video" && <PlayGlyph />}</button></li>
      ); })}</ul>
      {n < items.length && <button type="button" className="mds-more mds-more-quiet mds-insta-more" onClick={() => setN(n + 24)}>Показать ещё</button>}
      {open !== null && <FilmViewer frames={frames} start={open} onClose={() => setOpen(null)} />}
    </>
  );
}

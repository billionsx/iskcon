/**
 * Блоки apple.com для Махабхава Дхамы. Слово владельца 29.12.2026: «Ты должен сделать точь в точь … Там столько креатива для каждого блока».
 *
 * Каждый вид блока снят с apple.com в конце декабря 2026 (мерки: docs/dhama/apple-com.md и blocks.css): сетка, высоты, шаг, кнопки, движение. Слова и
 * снимки — только свои. У каждой темы свой вид, на одной странице вид не повторяется. Раздел на графите помечен data-tone: краски внутри даёт .ab[data-tone].
 */
import { Fragment, useEffect, useRef, useState, type CSSProperties, type ReactNode, type RefObject } from "react";
import { own, thought, typo } from "../canon";
import { mind, say } from "../dasa";
import { FilmViewer, type Frame } from "../FilmViewer";
import { Pic, useColumns } from "../galleries";
import { PlayGlyph, type GuestItem } from "../DhamaGuests";
import { clock, ratioOf } from "../lite";
import { leave } from "../course";
import { homePath, pageNow, phrase, t, tongue } from "../lang";
import { at, isOpen, say as word } from "../langs";
import { DHAMA_PARTS, SITE_PAGES } from "../pages";
import cards from "../persons/cards.json";
import sayings from "./nityananda.json";
import { calm } from "../stage";
import { SCRIPTURE_VOICE } from "../../ui/voice";
import { zoom, type Turn } from "../turn";
import type { Life } from "../life";
import "./blocks.css";

/** Вид блока Apple, в котором стоит сцена на главной: записан рядом со сценой в original-extras.json (brief → as). */
export type As = "tile" | "bento" | "trio" | "statement" | "head" | "shelf" | "highlights" | "split" | "intro" | "tiles" | "lineup" | "banner" | "wipe" | "call" | "years";
export interface Kit { brief: (text: string, hot?: string) => string; source: (x: string) => ReactNode; lit: (x: string, key?: string) => ReactNode }
export interface Head { title: string; lead: string | null; ch?: string }
interface Said { text: string; sign?: string; key?: string }

const vars = (o: Record<string, string | number>) => o as unknown as CSSProperties;
const VERSE = { ...SCRIPTURE_VOICE, hyphens: "manual" as const, WebkitHyphens: "manual" as const };
const lazy = { loading: "lazy", decoding: "async" } as const;
const Glyph = ({ d, s = 20 }: { d: string; s?: number }) => <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d} /></svg>;
const NEXT = "M9.5 5.5L16 12l-6.5 6.5", PREV = "M14.5 5.5L8 12l6.5 6.5";

/** Ряд, который листается вбок: крайние положения и шаг на видимые карточки. Страницу вниз не держит. */
function useRow<T extends HTMLElement>(key?: unknown): { row: RefObject<T>; end: boolean[]; go: (d: number) => void } {
  const row = useRef<T>(null), [end, setEnd] = useState([true, true]);
  useEffect(() => {
    const el = row.current; if (!el) return; const look = () => { const a = el.scrollLeft < 8, z = el.scrollLeft > el.scrollWidth - el.clientWidth - 8; setEnd((x) => (x[0] === a && x[1] === z ? x : [a, z])); };
    look(); const ro = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(look); ro?.observe(el); el.addEventListener("scroll", look, { passive: true }); return () => { ro?.disconnect(); el.removeEventListener("scroll", look); };
  }, [key]);
  const go = (d: number) => { const el = row.current, a = el?.children[0] as HTMLElement | undefined; if (el && a) el.scrollBy({ left: d * Math.max(a.offsetWidth + 20, Math.floor(el.clientWidth * 0.62 / (a.offsetWidth + 20)) * (a.offsetWidth + 20)), behavior: calm() ? "auto" : "smooth" }); };
  return { row, end, go };
}
const Ways = ({ end, go }: { end: boolean[]; go: (d: number) => void }) => end[0] && end[1] ? null : (
  <div className="ab-ways"><button type="button" aria-label={t("Назад")} disabled={end[0]} onClick={() => go(-1)}><Glyph d={PREV} /></button><button type="button" aria-label={t("Дальше")} disabled={end[1]} onClick={() => go(1)}><Glyph d={NEXT} /></button></div>
);
/** Снимок во весь экран по нажатию. */
function useViewer(images: string[], caps: (string | null)[]) {
  const [at, setAt] = useState<number | null>(null), n = images.length;
  const name = (i: number) => (caps[i] ? `${phrase("Open photo", "Открыть фото")}: ${caps[i]}` : phrase("Open photo {0} of {1}", "Открыть фото {0} из {1}", i + 1, n));
  return { open: setAt, name, view: at === null ? null : <FilmViewer frames={images.map((src, i): Frame => ({ kind: "image", src, title: caps[i] ? typo(caps[i] as string) : null }))} start={at} onClose={() => setAt(null)} /> };
}
/** Слова на карточке: писание своим голосом, слово dāsa прямым. */
function Words({ x, k, mine, fold }: { x: Said; k: Kit; mine?: boolean; fold?: boolean }) {
  const small = useColumns() < 3, [open, setOpen] = useState(false), all = typo(mine ? own(x.text) : x.text), key = hot(all, x.key);
  const text = fold && small && !open ? k.brief(all, key) : all, n = text.length;   // на iPhone длинная цитата стоит главными словами, целиком по нажатию: под соседними карточками нет пустоты
  return <><blockquote className={mine ? "own" : n < 75 ? "short tiny" : n < 118 ? "short" : undefined} style={mine ? undefined : VERSE}>{mine ? mind(own(x.text), true) : k.lit(text, key)}</blockquote>{text !== all && <button type="button" className="ab-more-link" onClick={() => setOpen(true)}>{t("Читать полностью")}</button>}{x.sign && (mine ? <div className="mds-by">{say(x.sign)}</div> : k.source(x.sign))}</>;
}
const hot = (text: string, key?: string) => (key ? typo(key) && text.includes(typo(key)) ? typo(key) : text.includes(key) ? key : undefined : undefined);

/* ── Плитка главной страницы: одна во всю ширину или три равных в ряд ── */
export function HomeTiles({ images, caps }: { images: string[]; caps: (string | null)[] }) {
  const v = useViewer(images, caps), one = images.length === 1;
  return (
    <section className={"ab ab-tiles" + (one ? " one" : "")} data-tone="">
      {images.map((src, i) => <figure key={src}><figcaption>{typo(caps[i] ?? "")}</figcaption><button type="button" aria-label={v.name(i)} onClick={() => v.open(i)}><Pic src={src} sizes={one ? "(min-width: 735px) 420px, 88vw" : "(min-width: 1069px) 30vw, (min-width: 735px) 44vw, 88vw"} alt="" /></button></figure>)}
      {v.view}
    </section>
  );
}

/* ── Ряд моделей: карточки одного роста, как «Explore the lineup»; на Маке все портреты видны сразу ── */
export function Trio({ s }: { s: Turn }) {
  const { row, end, go } = useRow<HTMLOListElement>();
  return (
    <section className="ab ab-white ab-trio" data-tone="" aria-label={typo(s.turn)}>
      <div className="ab-in">{s.over && <p className="ab-over wide">{s.over}</p>}<h2 className="ab-title">{typo(s.turn)}</h2></div>
      <ol className="ab-row" ref={row} style={vars({ "--n": s.steps.length })}>{s.steps.map((x) => (
        <li key={x.name}><div className={x.dim ? "pic dim" : "pic"}><img src={x.img} alt={x.name} width={x.ar[0]} height={x.ar[1]} {...lazy} style={zoom(x)} /></div>
          <span className="ab-new">{x.verb}</span>{x.pre && <small>{typo(x.pre)}</small>}<h3>{typo(x.name)}</h3>{x.post && <small>{typo(x.post)}</small>}{x.note && <p>{typo(x.note)}</p>}{(x.from || x.credit) && <cite>{typo(x.from ?? x.credit ?? "")}</cite>}
          {x.page && <a className="ab-link" href={homePath(x.page.to)} onClick={leave} aria-label={`${typo(x.page.text)}: ${x.name}`}>{typo(x.page.text)}<Glyph d={NEXT} s={14} /></a>}</li>))}</ol>
      <div className="ab-in"><Ways end={end} go={go} /></div>
    </section>
  );
}

/* ── Личности со своей страницей: портрет, имя страницы и строка её первого экрана. Ряд собирается из pages.ts (вид acharya и person) и
      persons/cards.json, который пишет сборка страниц личностей: новая страница встаёт сюда сама. Ссылку называет страница, на которую она ведёт. ── */
interface PersonCard { slug: string; photo?: { src: string; set: string; ar: number[]; at?: string }; alt?: Record<string, string>; line?: Record<string, string> }
const CARDS: PersonCard[] = Array.isArray(cards) ? (cards as PersonCard[]) : [];
export function Persons() {
  const l = tongue(), { row, end, go } = useRow<HTMLOListElement>(l);
  const list = SITE_PAGES.flatMap((p) => { const c = p.kind === "acharya" || p.kind === "person" ? CARDS.find((x) => x.slug === p.slug) : undefined; return c && isOpen(l, p.slug) ? [{ p, c }] : []; });
  if (!list.length) return null;
  return (
    <section className="ab ab-white ab-trio ab-persons" data-tone="" aria-label={typo(word(l, DHAMA_PARTS.find((x) => x.id === "here")!.title))}>
      <ol className="ab-row" ref={row} style={vars({ "--n": Math.min(list.length, 4) })}>{list.map(({ p, c }) => (
        <li key={p.slug}>{c.photo && <div className="pic"><img src={c.photo.src} srcSet={c.photo.set} sizes="(min-width: 735px) 309px, 78vw" alt={c.alt?.[l] ?? ""} width={c.photo.ar[0]} height={c.photo.ar[1]} {...lazy} style={c.photo.at ? { objectPosition: c.photo.at } : undefined} /></div>}
          <h3><a href={homePath(p.slug)} onClick={leave}>{typo(word(l, p.name))}</a></h3>{c.line?.[l] && <p>{typo(c.line[l])}</p>}</li>))}</ol>
      <div className="ab-in"><Ways end={end} go={go} /></div>
    </section>
  );
}

/* ── Годы: вехи истории одной линией. Год крупно, под ним первая фраза вехи; целиком веха стоит на странице «История». На Маке все годы в ряд,
      на iPad ряд листается, на iPhone годы идут столбцом. ── */
/** Первая фраза вехи: точка после «Е.С.» фразу не заканчивает. */
export const firstOf = (s: string): string => /^([\s\S]{20,220}?[а-яёa-zāīūṛṣṇṅñṭḍśṁ0-9»”)\u0900-\u09ff][.!?।])\s+[\s\S]+$/.exec(s)?.[1] ?? s;
export function Years({ items }: { items: { year: string; text: string }[] }) {
  const { row, end, go } = useRow<HTMLOListElement>(items.length);
  return (
    <section className="ab ab-white ab-years" data-tone="">
      <ol className="ab-row" ref={row} style={vars({ "--n": Math.min(items.length, 6) })}>{items.map((x) => <li key={x.year}><b>{x.year}</b><p>{say(typo(firstOf(x.text)))}</p></li>)}</ol>
      <div className="ab-in"><Ways end={end} go={go} /></div>
    </section>
  );
}

/* ── Карточки причин: белые на сером, слова сверху, источник внизу ── */
export function QuoteCards({ items, k }: { items: Said[]; k: Kit }) {
  const { row, end, go } = useRow<HTMLUListElement>();
  return (
    <section className="ab ab-grey ab-quotes" data-tone="">
      <ul className="ab-row" ref={row}>{items.map((x, i) => <li key={i} style={vars({ "--n": typo(x.text).length })}><figure className="ab-card"><Words x={x} k={k} fold /></figure></li>)}</ul>
      <div className="ab-in"><Ways end={end} go={go} /></div>
    </section>
  );
}

/* ── Крупная фраза посередине и строка под ней ── */
const halves = (text: string): [string, string] => { const at = text.search(/[.!?] /) + 1; return at ? [text.slice(0, at), text.slice(at + 1)] : [text, ""]; };
/** Имя из двух слов держится вместе на iPad и MacBook, а на iPhone переносится: иначе крупная строка рвётся по одному слову. */
const names = (x: string) => x.split(/(\p{Lu}[\p{L}\p{M}]{3,}\u00a0\p{Lu}[\p{L}\p{M}]{3,})/gu).map((w, i) => (i % 2 ? <span key={i} className="ab-name">{w.replace("\u00a0", " ")}</span> : w));
export function Phrase({ text, as, ch, part }: { text: string; as: "statement" | "split" | "wipe" | "call"; ch: string; part: number }) {
  const [head, rest] = halves(own(text)), light = as === "split";
  return (
    <section className={`ab ab-${as}` + (light ? " ab-white" : " ab-black")} data-ch={typo(ch)} data-part={part} aria-label={typo(ch)} {...(light ? { "data-tone": "" } : {})}>
      <div className="ab-in"><h2>{as === "statement" ? names(typo(head)) : say(typo(head))}</h2>{rest && <p>{say(typo(rest))}</p>}</div>
    </section>
  );
}
/** Заголовок раздела и рассказ под ним. */
export function Intro({ title, lead, ch }: Head) {
  const [head, rest] = lead ? thought(lead) : ["", ""];
  return <section className="ab ab-white ab-intro" data-tone="" data-ch={ch}><div className="ab-in"><h2 className="ab-title">{say(typo(title))}</h2>{head && <h3>{say(typo(head))}</h3>}{rest && <p>{say(typo(rest))}</p>}</div></section>;
}

/* Прямая речь Нитьянанды Прабху в рассказе Шрилы Бхактивиноды Тхакура.
 * Три строки на язык из library/acharya/texts.json, не вся библиотека в первом экране. */
function NameCards({ k }: { k: Kit }) {
  const l = tongue();
  const [speaker, book, part, chapter, verse, place] = {
    ru: ["Нитьянанда Прабху", "Шри Навадвипа-дхама-махатмья", "Парикрама-кханда", "глава", "стих", "О Харихара-кшетре"],
    en: ["Nityānanda Prabhu", "Śrī Navadvīpa-dhāma-māhātmya", "Parikramā-khaṇḍa", "Chapter", "Verse", "On Harihara-kṣetra"],
    hi: ["नित्यानन्द प्रभु", "श्री नवद्वीप-धाम-माहात्म्य", "परिक्रमा-खण्ड", "अध्याय", "श्लोक", "हरिहर-क्षेत्र के विषय में"],
    bn: ["নিত্যানন্দ প্রভু", "শ্রীনবদ্বীপধাম মাহাত্ম্য", "পরিক্রমাখণ্ড", "অধ্যায়", "শ্লোক", "হরিহরক্ষেত্র সম্বন্ধে"],
  }[l];
  return <>{sayings.map((x) => {
    const text = x.words[l].replace(/\n/g, " "), quoted = l === "ru" ? "«" + text + "»" : "“" + text + "”";
    const num = (v: number) => v.toLocaleString(l);
    return <li key={x.work + x.verse} data-ndm={x.chapter + "." + x.verse}>
      <figure className="ab-card"><div className="ab-say">
        {x.verse === 20 && <p className="ab-note">{place}</p>}
        <Words x={{ text: quoted }} k={k} />
        <figcaption className="mds-src"><span><cite>{speaker}</cite>
          <a href={at(l, "acharya-books/works/" + x.work)}>
            <i>{book}</i><i>{part} · {chapter} {num(x.chapter)} · {verse} {num(x.verse)}</i>
          </a>
        </span></figcaption>
      </div></figure>
    </li>;
  })}</>;
}

/* ── Полка магазина: высокие карточки разной ширины, у каждой своё ── */
export function Shelf({ s, head, k }: { s: Extract<Life, { t: "aside" }>; head: Head | null; k: Kit }) {
  const { row, end, go } = useRow<HTMLUListElement>();
  return (
    <section className="ab ab-grey ab-shelf" data-tone="" data-ch={head?.ch}>
      {head && <div className="ab-in"><h2 className="ab-shelf-title">{say(typo(head.title))}</h2></div>}
      <ul className="ab-row" ref={row}>{s.steps.map((x, i) => {
        const pic = i === 0 ? s.photos[0] : undefined;
        return (
          <Fragment key={i}><li className={pic ? "wide" : x.book ? "book" : x.own && !/[.!?] \S/.test(x.text) ? "one" : undefined}><figure className="ab-card">
            <div className="ab-say"><Words x={x} k={k} mine={x.own} />{x.note && <p className="ab-note">{typo(own(x.note))}</p>}
            {x.book && <div className="ab-go"><a className="ab-btn" href={homePath("gauranga-book/read")}>{typo(t("Читать"))}</a><a className="ab-btn line" href={homePath("gauranga-book") + "#download"}>{typo(t("Скачать"))}</a></div>}</div>
            {x.book && <a className="ab-cover" href={homePath("gauranga-book")} aria-label={typo(t("О книге"))}><img src={x.book.src} alt={x.book.alt ? typo(x.book.alt) : ""} width={x.book.ar[0]} height={x.book.ar[1]} {...lazy} /></a>}
            {pic && <img className="ab-photo" src={pic.src} alt={pic.alt ? typo(pic.alt) : ""} width={pic.ar[0]} height={pic.ar[1]} {...lazy} />}
          </figure></li>
          {i === 0 && pageNow() === "history" && <NameCards k={k} />}</Fragment>
        );
      })}</ul>
      <div className="ab-in"><Ways end={end} go={go} /></div>
    </section>
  );
}

/* ── «Get the highlights»: крупные снимки, капсула с точками и пауза ── */
export function Highlights({ images, caps, head }: { images: string[]; caps: (string | null)[]; head: Head | null }) {
  const row = useRef<HTMLUListElement>(null), box = useRef<HTMLElement>(null), [at, setAt] = useState(0), [play, setPlay] = useState(() => !calm()), [seen, setSeen] = useState(false), v = useViewer(images, caps), n = images.length;
  const mid = (el: HTMLElement, c: HTMLElement) => c.offsetLeft - (el.clientWidth - c.offsetWidth) / 2;
  const to = (i: number) => { const el = row.current, c = el?.children[i] as HTMLElement | undefined; if (el && c) el.scrollTo({ left: mid(el, c), behavior: calm() ? "auto" : "smooth" }); };
  useEffect(() => {
    const el = row.current, b = box.current; if (!el || !b) return; let raf = 0;
    const look = () => { raf = 0; let best = 0, d = Infinity; [...el.children].forEach((c, i) => { const q = Math.abs(mid(el, c as HTMLElement) - el.scrollLeft); if (q < d) { d = q; best = i; } }); setAt(best); };
    const on = () => { if (!raf) raf = requestAnimationFrame(look); }, hand = () => setPlay(false); const io = new IntersectionObserver((es) => setSeen(es[es.length - 1].isIntersecting), { threshold: 0.4 }); io.observe(b);
    el.addEventListener("scroll", on, { passive: true }); el.addEventListener("pointerdown", hand); return () => { io.disconnect(); cancelAnimationFrame(raf); el.removeEventListener("scroll", on); el.removeEventListener("pointerdown", hand); };
  }, [n]);
  const [first, rest] = head?.lead ? thought(own(head.lead)) : ["", ""];
  return (
    <section ref={box} className="ab ab-black ab-high" data-ch={head?.ch}>
      {head && <div className="ab-in"><h2 className="ab-title">{say(typo(head.title))}</h2>{head.lead && <p>{say(typo([first, rest].filter(Boolean).join(" ")))}</p>}</div>}
      <ul className="ab-row" ref={row}>{images.map((src, i) => <li key={src} className={i === at ? "on" : undefined} style={vars({ "--ar": ratioOf(src) })}><button type="button" aria-label={v.name(i)} onClick={() => v.open(i)}><Pic src={src} sizes="(min-width: 735px) 50vw, 88vw" alt={caps[i] ?? ""} /></button>{caps[i] && <span>{typo(caps[i] as string)}</span>}</li>)}</ul>
      <div className="ab-dots" data-play={play && seen ? "" : undefined}><div role="group" aria-label={phrase("Photos", "Фотографии")}>{images.map((src, i) => <button key={src} type="button" aria-label={v.name(i).replace(/^(Open|Открыть) /, "")} aria-current={i === at || undefined} onClick={() => { setPlay(false); to(i); }}><i>{i === at && <b key={`${at}`} onAnimationEnd={() => to(at === n - 1 ? 0 : at + 1)} />}</i></button>)}</div>
        <button type="button" className="ab-play" aria-label={play ? phrase("Pause", "Остановить") : phrase("Play", "Продолжить")} onClick={() => setPlay(!play)}>{play ? <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true"><path d="M6 4h2.6v12H6zM11.4 4H14v12h-2.6z" fill="currentColor" /></svg> : <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true"><path d="M6.4 3.8v12.4L16 10z" fill="currentColor" /></svg>}</button></div>
      {v.view}
    </section>
  );
}

/* ── Баннер в две половины: слова и снимок ── */
export function Banner({ s }: { s: Extract<Life, { t: "saying" }> }) {
  return (
    <section className="ab ab-white ab-banner" data-tone=""><div className="ab-in"><figure>
      <div><blockquote>{typo(own(s.text))}</blockquote><figcaption><b>{typo(own(s.who))}</b><span>{say(typo(own(s.about)).replace(/ (?=dāsa)/, "\u00a0"))}</span><a href={s.link} target="_blank" rel="noopener">{typo(s.date)}<Glyph d={NEXT} s={14} /></a></figcaption></div>
      {s.photo && <img src={s.photo.src} alt="" width={s.photo.ar[0]} height={s.photo.ar[1]} {...lazy} />}
    </figure></div></section>
  );
}

/* ── Лента: снимки одного роста, подпись под каждым, новые подгружаются на ходу ── */
const kindOf = (x: GuestItem) => (x.kind === "video" ? "video" : "image") as "video" | "image", faceOf = (x: GuestItem) => (x.kind === "image" ? x.src : x.poster) ?? "";
const watch = (x: GuestItem, more = "") => `${x.kind === "video" ? phrase("Watch", "Смотреть") : phrase("Open photo", "Открыть фото")}: ${[own(x.cap) || t("Махабхава Дхама"), more].filter(Boolean).join(", ")}`;
export function Strip({ title, items }: { title: string; items: GuestItem[] }) {
  const list = items.filter((x) => x.kind !== "audio"), [n, setN] = useState(16), { row, end, go } = useRow<HTMLUListElement>(n), [open, setOpen] = useState<number | null>(null);
  useEffect(() => { const el = row.current; if (!el) return; const on = () => { if (el.scrollLeft > el.scrollWidth - el.clientWidth * 2.2) setN((x) => Math.min(list.length, Math.max(x, x + 12))); }; el.addEventListener("scroll", on, { passive: true }); return () => el.removeEventListener("scroll", on); }, [list.length, row]);
  const now = new Date().getFullYear(), day = (x: GuestItem) => (x.when ?? "").replace(new RegExp(`,? ${now}$`), "");
  return (
    <section className="ab ab-white ab-strip mds-after" data-tone="" data-ch={typo(title)} data-at="feed">
      <div className="ab-in"><h2 className="ab-title">{typo(title)}</h2></div>
      <ul className="ab-row" ref={row}>{list.slice(0, n).map((x, i) => <li key={x.src} style={vars({ "--ar": ratioOf(faceOf(x), 0.5625) })}><button type="button" aria-label={watch(x, x.when)} onClick={() => setOpen(i)}>{faceOf(x) && <Pic src={faceOf(x)} sizes="(min-width: 735px) 30vw, 66vw" />}{x.kind === "video" && <span><PlayGlyph />{clock(x.dur)}</span>}</button><p>{x.cap && <b>{typo(own(x.cap))}</b>}<small>{typo(day(x))}</small></p></li>)}</ul>
      <div className="ab-in"><Ways end={end} go={go} /></div>
      {open !== null && <FilmViewer frames={list.map((x): Frame => ({ kind: kindOf(x), src: x.src, poster: x.poster, title: typo(own(x.cap)) || t("Махабхава Дхама"), sub: x.when ?? null }))} start={open} onClose={() => setOpen(null)} />}
    </section>
  );
}

/* ── Два ряда плывут навстречу друг другу, как у Fitness+ ── */
const ROW = 12;
export function Drifts({ items, name, href }: { items: GuestItem[]; name: string; href: string }) {
  const box = useRef<HTMLElement>(null), [on, setOn] = useState(false), [open, setOpen] = useState<number | null>(null), [n, setN] = useState(0), cols = useColumns();
  useEffect(() => { const b = box.current; if (!b) return; const io = new IntersectionObserver((es) => setOn(es[es.length - 1].isIntersecting), { rootMargin: "10% 0px" }); io.observe(b); return () => io.disconnect(); }, []);
  const cell = (x: GuestItem, k: number, twin: boolean) => <li key={(twin ? "b" : "a") + x.src} aria-hidden={twin || undefined}><button type="button" tabIndex={twin ? -1 : 0} aria-label={watch(x)} onClick={() => setOpen(k)}><Pic src={faceOf(x)} sizes="240px" />{x.kind === "video" && <PlayGlyph />}</button></li>;
  const rows = [items.slice(0, ROW), items.slice(ROW, ROW * 2)].filter((r) => r.length > 5);
  return (
    <section ref={box} className="ab ab-black ab-drifts mds-after" data-ch="Instagram" data-at="instagram" data-on={on ? "" : undefined}>
      <div className="ab-in"><p className="ab-over">Instagram</p><h2 className="ab-title"><a href={href} target="_blank" rel="noopener noreferrer">{name}</a></h2></div>
      {rows.map((r, j) => <div key={j} className="ab-drift"><ul style={vars({ "--t": `${r.length * 6}s` })}>{r.map((x, k) => cell(x, j * ROW + k, false))}{r.map((x, k) => cell(x, j * ROW + k, true))}</ul></div>)}
      {n > 0 && <div className="ab-in"><ul className="ab-grid">{items.slice(ROW * rows.length, ROW * rows.length + n).map((x, k) => cell(x, ROW * rows.length + k, false))}</ul></div>}
      {items.length > ROW * rows.length + n && <div className="ab-more"><button type="button" className="ab-btn line" onClick={() => setN(n + cols * 6)}>{t("Показать ещё")}</button></div>}
      {open !== null && <FilmViewer frames={items.map((x): Frame => ({ kind: kindOf(x), src: x.src, poster: x.poster, title: typo(own(x.cap)) || t("Махабхава Дхама"), sub: "@mahabhava" }))} start={open} onClose={() => setOpen(null)} />}
    </section>
  );
}

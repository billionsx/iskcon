/**
 * Рассказ о Шриле Прабхупаде и о плодах семени, которое он дал.
 *
 * Слова владельца 28.12.2026: «Важно учесть все важные блоки с главной страницы iskcone.com в презентации. Фото тоже там отобранные
 * хорошие»; «про прему высшего порядка, которая есть у Прабхупады и он дал ее в форме семечка. Теперь это семечко дает плоды»;
 * «есть два типа преданных»; «Према давно танцует среди преданных Искон». У каждой мысли свой вид, одна мысль на экран.
 * Снимки — из раздела хранилища sp/ (перенесены с iskcone.com), цифры и слова — с годом и источником в original-extras.json.
 */
import type { CSSProperties, ReactNode } from "react";
import { hotIn, own, typo } from "./canon";
import { mind, say } from "./dasa";
import { Loop, Pin, step } from "./stage";
import { homePath, t, tongue } from "./lang";
import { at as addressOf } from "./langs";
import { SCRIPTURE_VOICE } from "../ui/voice";

export interface Shot { src: string; ar: [number, number]; alt?: string; at?: string; small?: string }   // small — та же картина шириной 1280, для телефона
interface Said { text: string; key?: string; sign?: string; own?: boolean; note?: string }
/** book — обложка над словами о книге, link и more — где она лежит. */
interface Told extends Said { photo: number; book?: Shot; link?: string; more?: string }
export type Life =
  | { t: "story"; photos: Shot[]; steps: (Said & { photo: number })[]; chapter?: string }   // снимки сменяют друг друга в одной раме, слова идут рядом
  | { t: "dates"; photo?: Shot; items: { date: string; text: string; quote?: string; sign: string }[] }
  | { t: "books"; covers: (Shot & { name: string })[]; say: Said; facts: { n: string; text: string; sign: string }[] }
  | { t: "twoways"; say: Said; ways: (Said & { more: Said })[]; note: Said }
  | { t: "dance"; say: Said; photos: Shot[]; film?: { src: string; poster: string; ar: [number, number] }; quotes: Said[] }
  | { t: "world"; rows: { n: string; text: string; sign: string; photos: Shot[] }[]; more: string }
  | { t: "voices"; title: string; note?: string; items: { text: string; who: string; when: string }[] }
  /** Слова гостей и духовного учителя. Слово владельца 28.12.2026: «Все эти цитаты … нужно сделать в одном стиле»: сами слова — картина, под ними
   *  снимок, имя, обстоятельство и день со ссылкой на запись. Одно слово стоит на самой крупной ступени, фраза — на ступень ниже. */
  | { t: "saying"; text: string; who: string; about: string; date: string; link: string; photo?: Shot }
  /** Тихая глава истории: слово и рядом стих или снимок, помногу воздуха. */
  | { t: "tale"; chapter?: string; rows: { text: string; note?: string; lead?: boolean; quote?: Said; quotes?: Said[]; photo?: Shot; wide?: Shot & { credit: string }; link?: string; more?: string }[] }
  /** Снимок и мысли со стихами рядом. */
  | { t: "aside"; photos: Shot[]; steps: Told[]; kin?: (Said & { from: string; name: string; photo?: Shot })[] }   // kin — кем был спутник и кем пришёл
  /** Одна мысль во весь экран: снимок хроники от края до края или рядом, мысль, главные слова крупно, продолжение и стихи. */
  /** Знаки золотого века (слово владельца 28.12.2026): каждый знак — свой тихий экран, под словом стих, рядом настоящий снимок. Последняя мысль стоит одна. */
  | { t: "signs"; title?: string; sub?: string; items: { name: string; text?: string; own?: boolean; photo?: Shot; cap?: string; credit?: { text: string; href: string }; near?: Shot; nearCap?: string; page?: { text: string; to: string }; quotes: (Said & { head?: string })[] }[]; end: string }
  | { t: "full"; photo?: Shot; side?: boolean; cap?: string; lead: string; big: string; rest?: string; more?: string; quotes: Said[] }
  | { t: "devoted"; photo: Shot; cap: string; big: string; rest: string; quotes: Said[] }   // ученики Шрилы Прабхупады: слова и рядом во весь рост снимок с ним
  /** Рассуждение по шагам: каждый следующий вывод опирается на стих под предыдущим. */
  | { t: "reason"; steps: { text: string; quotes: Said[] }[] }
  /** Кому и где Гауранга Махапрабху сказал о Своём приходе: место, кому, слова. */
  | { t: "heard"; say: Said; photo?: Shot; rows: (Said & { name: string; eyebrow: string; photo?: Shot; also?: (Said & { head?: string })[] })[] }   // also — кем он придёт: слова предсказания и подтверждение ачарьев
  /** Дела учеников Шрилы Прабхупады: сменяют друг друга на месте, снимок от края до края (слово владельца 28.12.2026: «Здесь нужно добавить, что они делали»). */
  | { t: "deeds"; items: { name: string; text: string; place: string; by: string; href: string; photo: Shot }[]; end: string; rest: string }
  | { t: "forms"; say: Said; items: (Said & { name: string; photo: Shot })[] }
  | { t: "aims"; title: string; items: string[]; hot: number; note: string; sign: string }
  | { t: "summit"; paras: string[]; quote: Said; thanks: string[]; sign: string };

type Kit = { source: (x: string) => ReactNode; lit: (x: string, key?: string) => ReactNode; words: (x: string) => ReactNode };
const VERSE = { ...SCRIPTURE_VOICE, hyphens: "manual" as const, WebkitHyphens: "manual" as const };
const vars = (o: Record<string, string | number>) => o as unknown as CSSProperties;
const lazy = { loading: "lazy", decoding: "async" } as const;

/** Слова со ссылкой: писание — своим голосом, слово даса — прямым. */
function Quote({ x, k, big }: { x: Said; k: Kit; big?: boolean }) {
  const text = typo(x.text);
  return <><blockquote className={(x.own ? "own" : "") + (big ? " big" : "")} style={x.own ? undefined : VERSE}>{x.own ? mind(own(x.text)) : k.lit(text, hotIn(text, x.key))}</blockquote>{x.sign && (x.own ? <div className="mds-by">{say(x.sign)}</div> : k.source(x.sign))}</>;
}
const Photo = ({ x, className }: { x: Shot; className?: string }) => <img className={className} src={x.src} srcSet={x.small ? `${x.small} 1280w, ${x.src} ${x.ar[0]}w` : undefined} sizes={x.small ? "100vw" : undefined} alt={x.alt ? typo(x.alt) : ""} width={x.ar[0]} height={x.ar[1]} style={vars({ "--ar": x.ar[0] / x.ar[1] })} {...lazy} />;

/** Снимок и слова идут вместе со страницей. Прежде снимок стоял, а слова уходили под него: «Фото застряла» (владелец, 28.12.2026). */
function Aside({ s, k }: { s: Extract<Life, { t: "aside" }>; k: Kit }) {
  return (
    <section className="mds-scene"><div className={"mds-aside" + (s.photos.every((x) => x.ar[0] > x.ar[1]) ? " wide" : "")}>
      <div className="mds-aside-pic mds-reveal" data-shot>{s.photos.map((x, i) => <Photo key={i} x={x} />)}</div>
      {s.steps.map((x, i) => <figure key={i} className="mds-reveal">{x.book && <a href={homePath("gauranga-book")} aria-label={typo("О книге")}><Photo x={x.book} className="mds-aside-book" /></a>}<Quote x={x} k={k} />{x.note && <p className="mds-aside-note">{typo(own(x.note))}</p>}{x.book ? <div className="mds-aside-go"><a href={homePath("gauranga-book/read")}>{typo("Читать")}</a><a className="quiet" href={homePath("gauranga-book") + "#download"}>{typo("Скачать")}</a></div>   /* книга открывается и скачивается здесь же, на сайте (слово владельца 29.12.2026) */
        : x.link && <a className="mds-tale-more" href={x.link} target="_blank" rel="noopener">{typo(x.more ?? "")}<i aria-hidden /></a>}</figure>)}
    </div>
    {s.kin && <ul className="mds-kin">{s.kin.map((x, i) => <li key={i} className={"mds-reveal" + (x.photo ? "" : " word")}>{x.photo ? <Photo x={x.photo} /> : null}<div><small>{typo(x.from)}</small><h3>{typo(x.name).replace(/\u00a0/g, " ")}</h3></div><figure><Quote x={x} k={k} /></figure></li>)}</ul>}
    </section>
  );
}

export function LifeScene({ s, k }: { s: Life; k: Kit }) {
  switch (s.t) {
    case "story": return (
      <Pin len={1 + (s.steps.length + 0.15) * 0.8} steps={s.steps.length} className="mds-story" chapter={s.chapter && typo(s.chapter)}>
        <div className="mds-story-in">
          <div className={"mds-story-pic" + (((r) => Math.min(...r) > Math.max(...r) * 0.94)(s.photos.map((x) => x.ar[0] / x.ar[1])) ? " same" : "")} style={vars({ "--ar": Math.max(...s.photos.map((x) => x.ar[0] / x.ar[1])) })} aria-hidden={!s.photos[0].alt}>{s.photos.map((x, i) => {
            const at = s.steps.flatMap((q, j) => (q.photo === i ? [j] : []));   // снимок виден на своих шагах: стили берут их из класса
            return <div key={i} className={at.includes(0) ? "on" : undefined} data-step={at[0]} data-until={at[at.length - 1]}><Photo x={x} /></div>;
          })}</div>
          <div className="mds-steps">{s.steps.map((x, i) => <div key={i} {...step(i)}><Quote x={x} k={k} /></div>)}</div>
        </div>
      </Pin>
    );
    case "dates": return (
      <section className="mds-scene"><div className="mds-dates">
        {s.photo && <Photo x={s.photo} className="mds-dates-pic mds-reveal" />}
        <ol>{s.items.map((x, i) => <li key={i} className="mds-reveal" style={vars({ "--d": `${i * 120}ms` })}><b className="mds-gold">{typo(x.date)}</b><div><p>{mind(x.text)}</p>{x.quote && <blockquote style={VERSE}>{typo(x.quote)}</blockquote>}{k.source(x.sign)}</div></li>)}</ol>
      </div></section>
    );
    case "books": return (
      <section className="mds-scene"><div className="mds-books">
        <div className="mds-shelf mds-reveal">{s.covers.map((x, i) => <figure key={i} style={vars({ "--i": i })}><Photo x={x} /><figcaption>{typo(x.name).replace(/\u2060/g, "").replace(/\S+/g, (y) => (y.length > 14 ? y.replace(/\u2011/g, "-") : y))}</figcaption></figure>)}</div>
        <div className="mds-books-say mds-reveal"><Quote x={s.say} k={k} /></div>
        <dl className="mds-facts">{s.facts.map((x, i) => <div key={i} className="mds-reveal" style={vars({ "--d": `${i * 110}ms` })}><dt className="mds-gold">{typo(x.n)}</dt><dd>{typo(x.text)}<small>{typo(x.sign)}</small></dd></div>)}</dl>
      </div></section>
    );
    case "twoways": return (
      <section className="mds-scene"><div className="mds-ways">
        {k.words(own(s.say.text))}
        <div className="mds-by mds-reveal">{say(s.say.sign ?? "dāsa")}</div>
        <div className="mds-ways-two">{s.ways.map((x, i) => <figure key={i} className="mds-reveal"><Quote x={x} k={k} /><div className="mds-ways-more"><Quote x={x.more} k={k} /></div></figure>)}</div>
        <figure className="mds-ways-note mds-reveal"><Quote x={s.note} k={k} /></figure>
      </div></section>
    );
    case "dance": return (
      <section className="mds-scene"><div className="mds-dance">
        <h2 className="mds-dance-say mds-reveal">{mind(own(s.say.text))}</h2>
        <div className="mds-by mds-reveal">{say(s.say.sign ?? "dāsa")}</div>
        <div className="mds-dance-pics mds-reveal"><Photo x={s.photos[0]} />{s.film && <div className="mds-dance-film" style={vars({ "--ar": s.film.ar[0] / s.film.ar[1] })}><img src={s.film.poster} alt="" {...lazy} /><Loop src={s.film.src} /></div>}{s.photos.slice(1).map((x, i) => <Photo key={i} className="mds-dance-more" x={x} />)}</div>
        <div className="mds-dance-quotes">{s.quotes.map((x, i) => <figure key={i} className="mds-reveal"><Quote x={x} k={k} /></figure>)}</div>
      </div></section>
    );
    case "world": return (
      <section className="mds-scene mds-world">
        {s.rows.map((x, i) => (
          <div key={i} className="mds-world-row">
            <div className="mds-world-say mds-reveal"><b className="mds-gold">{typo(x.n).replace(/(\d) (?=\d{3})/g, "$1\u00a0").replace(/(\d) (?=[а-яa-z])/g, "$1\u00a0")}</b><p>{mind(x.text)}</p><small>{typo(x.sign)}</small></div>
            <div className="mds-drift" data-p style={vars({ "--k": i % 2 ? -1 : 1 })} aria-hidden><div>{x.photos.map((q, j) => <Photo key={j} x={q} />)}</div></div>
          </div>
        ))}
        <p className="mds-world-more mds-reveal">{typo(s.more)}</p>
      </section>
    );
    case "voices": return (
      <section className="mds-scene"><div className="mds-voices">
        <h2 className="mds-headline mds-reveal">{typo(s.title)}</h2>
        <div>{s.items.map((x, i) => <figure key={i} className="mds-reveal"><blockquote style={VERSE}>{typo(x.text)}</blockquote><figcaption><b>{typo(x.who)}</b><span>{typo(x.when)}</span></figcaption></figure>)}</div>
        {s.note && <small className="mds-voices-note">{typo(s.note)}</small>}
      </div></section>
    );
    case "saying": return (
      <section className="mds-scene mds-saying-screen"><figure className={"mds-saying" + (s.text.length < 30 ? " word" : "")}>
        <blockquote className="mds-reveal">{(own(s.text).match(/[^.!?]+[.!?]*/g) ?? [s.text]).map((x, i) => <span key={i}>{typo(x.trim())} </span>)}</blockquote>
        <figcaption className="mds-reveal" style={vars({ "--d": "160ms" })}>
          {s.photo && <Photo x={s.photo} />}
          <div><b>{typo(own(s.who))}</b><span>{say(typo(own(s.about)).replace(/ (?=dāsa)/, "\u00a0"))}</span><a href={s.link} target="_blank" rel="noopener">{typo(s.date)}<i aria-hidden /></a></div>
        </figcaption>
      </figure></section>
    );
    case "tale": return (
      <section className="mds-scene is-tale" data-ch={s.chapter && typo(s.chapter)}><div className="mds-tale">
        {s.rows.map((x, i) => (
          <div key={i} className={"mds-tale-row mds-reveal" + (x.lead ? " lead" : "") + (x.photo ? " pic" : "") + (x.wide ? " shot" : "") + (x.text ? "" : " bare")}>
            {x.wide && <figure className="mds-tale-wide"><Photo x={x.wide} /><figcaption>{typo(x.wide.credit)}</figcaption></figure>}
            {x.photo && <Photo x={x.photo} />}
            {x.text && <div><p>{mind(own(x.text))}</p>{x.note && <small className="mds-aside-note">{typo(own(x.note))}</small>}{x.link && <a className="mds-tale-more" href={x.link} target="_blank" rel="noopener">{typo(x.more ?? "")}<i aria-hidden /></a>}</div>}
            {x.quote && <figure><Quote x={x.quote} k={k} /></figure>}
            {x.quotes && <div className="mds-tale-many">{x.quotes.map((y, j) => <figure key={j}><Quote x={y} k={k} />{y.note && <p className="mds-aside-note">{typo(own(y.note))}</p>}</figure>)}</div>}
          </div>
        ))}
      </div></section>
    );
    case "aside": return <Aside s={s} k={k} />;
    case "full": return (
      <section className={"mds-scene mds-full" + (s.side ? " side" : "")}>
        {s.photo && <div className="mds-full-pic mds-reveal" data-shot><Photo x={s.photo} />{s.cap && <small>{typo(s.cap)}</small>}</div>}
        <div className="mds-full-say">
          <p className="mds-reveal">{typo(own(s.lead))}</p>
          <h2 className="mds-reveal">{typo(own(s.big))}</h2>
          {s.rest && <p className="mds-reveal">{typo(own(s.rest))}</p>}{s.more && <p className="mds-reveal more">{typo(own(s.more))}</p>}
          <div className="mds-by mds-reveal">{say("dāsa")}</div>
        </div>
        <div className="mds-full-quotes" style={vars({ "--n": s.quotes.length })}>{s.quotes.map((x, i) => <figure key={i} className="mds-reveal"><Quote x={x} k={k} /></figure>)}</div>
      </section>
    );
    case "devoted": return (
      <section className="mds-scene mds-devoted">
        <figure className="mds-devoted-pic mds-reveal" data-shot><Photo x={s.photo} /><figcaption>{typo(s.cap)}</figcaption></figure>
        <div className="mds-devoted-say"><h2 className="mds-reveal">{typo(own(s.big))}</h2><p className="mds-reveal">{typo(own(s.rest))}</p><div className="mds-by mds-reveal">{say("dāsa")}</div></div>
        <div className="mds-devoted-quotes">{s.quotes.map((x, i) => <figure key={i} className="mds-reveal"><Quote x={x} k={k} /></figure>)}</div>
      </section>
    );
    case "signs": return (
      <section className="mds-scene mds-signs">
        {s.title && <header><h2 className="mds-headline mds-reveal">{typo(own(s.title))}</h2><p className="mds-reveal">{mind(own(s.sub ?? ""))}</p></header>}
        <ol>{s.items.map((x, i) => (
          <li key={i} className={x.photo ? (x.photo.ar[0] > x.photo.ar[1] ? "wide" : "tall") : x.text ? "word" : "said"}>
            {x.photo && <figure className="mds-signs-pic mds-reveal" style={vars({ "--ar": x.photo.ar[0] / x.photo.ar[1] })}><Photo x={x.photo} />{x.cap && <figcaption>{typo(x.cap)}{x.credit && <> <a href={x.credit.href} target="_blank" rel="noopener license">{typo(x.credit.text)}</a></>}</figcaption>}{x.near && <><Photo x={x.near} />{x.nearCap && <figcaption>{typo(x.nearCap)}</figcaption>}</>}</figure>}
            <div className="mds-signs-text">
            {x.name && <div className="mds-signs-say"><h3 className="mds-reveal">{typo(own(x.name))}</h3>{x.text && <p className="mds-reveal">{typo(own(x.text))}</p>}{x.own && <div className="mds-by mds-reveal">{say("dāsa")}</div>}{x.page && <a className="mds-tale-more mds-reveal" href={addressOf(tongue(), x.page.to.replace(/^\//, ""))}>{typo(x.page.text)}<i aria-hidden /></a>}</div>}
            <div className="mds-signs-proof" style={vars({ "--n": x.quotes.length })}>{x.quotes.map((y, j) => <figure key={j} className="mds-reveal">{y.head && <h3>{typo(y.head)}</h3>}<Quote x={y} k={k} /></figure>)}</div></div>
          </li>))}</ol>
        <figure className="mds-signs-end"><blockquote className="mds-reveal">{mind(own(s.end))}</blockquote><div className="mds-by mds-reveal">{say("dāsa")}</div></figure>
      </section>
    );
    case "reason": return (
      <section className="mds-scene"><ol className="mds-reason">
        {s.steps.map((x, i) => <li key={i} className="mds-reveal"><p>{mind(own(x.text))}</p><div>{x.quotes.map((y, j) => <figure key={j}><Quote x={y} k={k} /></figure>)}</div></li>)}
      </ol></section>
    );
    case "heard": return (
      <section className="mds-scene"><div className="mds-heard">
        <div className={"mds-heard-top" + (s.photo ? "" : " word")}><figure className="mds-reveal"><Quote x={s.say} k={k} big /></figure>{s.photo && <Photo x={s.photo} className="mds-reveal" />}</div>
        <ol data-free>{s.rows.map((x, i) => <li key={i} className="mds-reveal"><div><small>{typo(x.eyebrow)}</small><h3>{typo(x.name)}</h3>{x.photo && <Photo x={x.photo} />}</div><div className="mds-heard-said"><figure><Quote x={x} k={k} />{x.note && <p className="mds-aside-note">{typo(own(x.note))}</p>}</figure>{x.also?.map((y, j) => <figure key={j}>{y.head && <p>{typo(own(y.head))}</p>}<Quote x={y} k={k} /></figure>)}</div></li>)}</ol>
      </div></section>
    );
    case "deeds": return (
      <Pin len={1 + (s.items.length + 1.15) * 0.84} steps={s.items.length + 1} className="mds-deeds" chapter={t("Дела учеников Шрилы Прабхупады")}>
        <div className="mds-deeds-pic" aria-hidden>{s.items.map((x, i) => <div key={i} data-step={i} className={i ? undefined : "on"}><img src={x.photo.src} alt="" width={x.photo.ar[0]} height={x.photo.ar[1]} style={{ objectPosition: x.photo.at }} {...lazy} /></div>)}</div>
        <div className="mds-steps">
          {s.items.map((x, i) => <div key={i} {...step(i)}><h2>{typo(x.name)}</h2><p>{typo(x.text)}</p><small>{typo(x.place)}<br /><a href={x.href} target="_blank" rel="noopener license">{typo(x.by)}</a></small></div>)}
          <div {...step(s.items.length)} className={step(s.items.length).className + " end"}><h2>{typo(own(s.end))}</h2><p>{typo(own(s.rest))}</p></div>
        </div>
      </Pin>
    );
    case "forms": return (
      <section className="mds-scene"><div className="mds-forms">
        <figure className="mds-forms-say mds-reveal"><Quote x={s.say} k={k} big /></figure>
        <ul>{s.items.map((x, i) => <li key={i} className="mds-reveal"><Photo x={x.photo} /><h3>{typo(x.name)}</h3><Quote x={x} k={k} /></li>)}</ul>
      </div></section>
    );
    case "aims": return (
      <section className="mds-scene"><div className="mds-aims">
        <h2 className="mds-headline mds-reveal">{typo(s.title)}</h2>
        <ol>{s.items.map((x, i) => <li key={i} className={"mds-reveal" + (i === s.hot ? " hot" : "")}><i>{i + 1}</i><div><p>{typo(x)}</p>{i === s.hot && <strong>{typo(own(s.note))}</strong>}</div></li>)}</ol>
        <div className="mds-reveal">{k.source(s.sign)}</div>
      </div></section>
    );
    case "summit": return (
      <section className="mds-scene"><div className="mds-summit">
        {s.paras.map((x, i) => <div key={i}>{k.words(own(x))}</div>)}
        <figure className="mds-reveal"><Quote x={s.quote} k={k} /></figure>
        <div className="mds-thanks mds-reveal">{s.thanks.map((x, i) => <p key={i} className={i ? undefined : "mds-gold"}>{typo(own(x))}</p>)}<div className="mds-by">{say(s.sign)}</div></div>
      </div></section>
    );
  }
}
export const LIFE = new Set<string>(["story", "dates", "books", "twoways", "dance", "world", "voices", "saying", "tale", "aside", "heard", "deeds", "forms", "aims", "summit", "full", "devoted", "signs", "reason"]);


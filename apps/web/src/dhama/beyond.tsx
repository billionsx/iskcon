/**
 * Рассказ, который стоит рядом с главной страницей. Слово владельца 29.12.2026: «сейчас страница огромная и многое касается ИСККОН … То, что касается
 * только ИСККОН, и не влияет на статус МД — спускай ниже страницы (или как-то организуй, как делает Apple)».
 *
 * У Apple главная страница ведёт к самому устройству, а подробности стоят внизу рядом карточек, и каждая открывает свою страницу
 * (apple.com/iphone, «Why Apple is the best place to shop iPhone», 29.12.2026: карточка 372 на 500, угол 28, слова сверху, снимок внизу до краёв).
 */
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { typo } from "./canon";
import { say } from "./dasa";
import { Face, way as go } from "./course";
import { t } from "./lang";
import { DHAMA_PARTS } from "./pages";
import { SCRIPTURE_VOICE } from "../ui/voice";
import pillars from "./worlds/pillars-m.webp";
import type { Shot } from "./life";

export interface Card { id: string; name: string; text?: string; photo?: Shot; books?: Shot[]; world?: "pillars"; quote?: string; by?: string }
export interface Beyond { title: string; say: string; cards: Card[] }
const vars = (o: Record<string, string | number>) => o as unknown as CSSProperties;
const lazy = { loading: "lazy", decoding: "async" } as const;
const way = (d: string) => <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d} /></svg>;
/** Карточка узкая: вместе держатся только предлог со словом, число и титул с именем, длинные связки typo рвали слово посередине. */
const even = (x: string) => typo(x).replace(/\u2060/g, "").split(/[ \u00a0]/).reduce((a, w, i, all) => a + (i ? (/^[«„“(]*([а-яёa-z]{1,2}|Шрил[аыеу]|Śrīla|вокруг|around|the|~?\d+)$/i.test(all[i - 1]) ? "\u00a0" : " ") : "") + w, "");
/** Тихая ссылка в главном рассказе. */
export const Aside = ({ text }: { text: string }) => <section className="mds-scene mds-on"><a className="mds-tale-more mds-reveal" {...go("movement")}>{typo(text)}{way("M9.5 5.5L16 12l-6.5 6.5")}</a></section>;

export function BeyondCards({ s }: { s: Beyond }) {
  const row = useRef<HTMLUListElement>(null), [end, setEnd] = useState([true, true]);
  useEffect(() => {
    const el = row.current; if (!el) return; const look = () => { const a = el.scrollLeft < 8, z = el.scrollLeft > el.scrollWidth - el.clientWidth - 8; setEnd((x) => (x[0] === a && x[1] === z ? x : [a, z])); };
    look(); el.addEventListener("scroll", look, { passive: true }); window.addEventListener("resize", look); return () => { el.removeEventListener("scroll", look); window.removeEventListener("resize", look); };
  }, []);
  const move = (d: number) => { const el = row.current, one = el?.querySelector("li"); if (el && one) el.scrollBy({ left: d * (one.clientWidth + 20) * Math.max(1, Math.floor(el.clientWidth / (one.clientWidth + 20)) - 1), behavior: "smooth" }); };
  return (
    <section className="mds-beyond mds-after ab ab-white" data-light="" data-ch={typo(s.title)} data-at="movement">
      <div className="mds-beyond-head"><h2 className="mds-headline mds-reveal">{typo(s.title)}</h2><p className="mds-reveal">{typo(s.say)}</p></div>
      <ul ref={row}>{s.cards.map((x) => (
        <li key={x.id}><a {...go("movement", x.id)}>
          <div><h3>{even(x.name)}</h3>{x.text && <p>{say(typo(x.text))}</p>}</div>
          {x.photo && <img src={x.photo.src} alt="" width={x.photo.ar[0]} height={x.photo.ar[1]} {...lazy} />}
          {x.world && <img className="low" src={pillars} alt="" width={1206} height={2622} {...lazy} />}
          {x.books && <span className="mds-beyond-books">{x.books.map((b) => <img key={b.src} src={b.src} alt="" width={b.ar[0]} height={b.ar[1]} {...lazy} />)}</span>}
          {x.quote && <blockquote style={x.by ? SCRIPTURE_VOICE : undefined}>{even(x.quote)}{x.by && <cite>{typo(x.by)}</cite>}</blockquote>}
          <i aria-hidden>{way("M9.5 5.5L16 12l-6.5 6.5")}</i>
        </a></li>))}</ul>
      <div className="mds-beyond-ways">{([[-1, "Назад", "M14.5 5.5L8 12l6.5 6.5"], [1, "Дальше", "M9.5 5.5L16 12l-6.5 6.5"]] as const).map(([d, name, path], j) => <button key={d} type="button" aria-label={t(name)} disabled={end[j]} onClick={() => move(d)}>{way(path)}</button>)}</div>
    </section>
  );
}

/** Вход в страницу части: главная рассказывает самое сильное, а целиком часть стоит на своей странице. Кнопка 44, как «Learn more» у Apple; tone — на каком разделе стоит. */
export const Enter = ({ slug, text, tone }: { slug: string; text: string; tone?: string }) => <section className={"mds-scene mds-enter" + (tone ? " ab " + tone : "")} {...(tone ? { "data-light": "" } : {})}><a className="mds-reveal" {...go(slug)}>{typo(text)}</a></section>;

/** Начало страницы: знак части, её имя и, если есть, строка о ней. */
export const Opening = ({ title, say: text, n }: { title: string; say: string; n?: number }) => <section className={"mds-open" + (n ? " sign" : "") + (n === 3 ? " air" : "")} data-light=""><div style={vars({ maxWidth: "var(--column)" })}>{!!n && <Face n={n} />}<h1>{typo(title).replace(/\u00a0/g, " ")}</h1>{text && <p>{typo(text)}</p>}</div></section>;
/** Конец страницы: следующая часть и дорога на главную. */
export function Closing({ n }: { n: number }) {
  const next = DHAMA_PARTS[n], arrow = way("M9.5 5.5L16 12l-6.5 6.5");
  return next && <section className="mds-scene mds-closing" data-light=""><div className="mds-col" style={{ maxWidth: "var(--column)" }}><ul className="mds-links">
    <li className="mds-reveal"><a {...go(next.slug)}><Face n={n + 1} /><span><small>{t("Дальше")}</small>{t(next.title[1])}</span>{arrow}</a></li>
  </ul></div></section>;
}

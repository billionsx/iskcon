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
import { homePath, t } from "./lang";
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
const at = (id?: string) => homePath("movement") + (id ? `#${id}` : "");
/** Вернуться назад значит вернуться сюда же, к карточкам: место пишется в адрес до перехода. */
const leave = (hash: string) => () => history.replaceState(history.state, "", window.location.pathname + window.location.search + hash);

/** Тихая ссылка в главном рассказе. */
export const Aside = ({ text }: { text: string }) => <section className="mds-scene mds-on"><a className="mds-tale-more mds-reveal" href={at()} onClick={leave("#lineage")}>{typo(text)}{way("M9.5 5.5L16 12l-6.5 6.5")}</a></section>;

export function BeyondCards({ s }: { s: Beyond }) {
  const row = useRef<HTMLUListElement>(null), [end, setEnd] = useState([true, true]);
  useEffect(() => {
    const el = row.current; if (!el) return; const look = () => { const a = el.scrollLeft < 8, z = el.scrollLeft > el.scrollWidth - el.clientWidth - 8; setEnd((x) => (x[0] === a && x[1] === z ? x : [a, z])); };
    look(); el.addEventListener("scroll", look, { passive: true }); window.addEventListener("resize", look); return () => { el.removeEventListener("scroll", look); window.removeEventListener("resize", look); };
  }, []);
  const go = (d: number) => { const el = row.current, one = el?.querySelector("li"); if (el && one) el.scrollBy({ left: d * (one.clientWidth + 20) * Math.max(1, Math.floor(el.clientWidth / (one.clientWidth + 20)) - 1), behavior: "smooth" }); };
  return (
    <section className="mds-beyond mds-after" data-ch={typo(s.title)} data-at="movement">
      <div className="mds-beyond-head"><h2 className="mds-headline mds-reveal">{typo(s.title)}</h2><p className="mds-reveal">{typo(s.say)}</p></div>
      <ul ref={row}>{s.cards.map((x) => (
        <li key={x.id}><a href={at(x.id)} onClick={leave("#movement")}>
          <div><h3>{even(x.name)}</h3>{x.text && <p>{say(typo(x.text))}</p>}</div>
          {x.photo && <img src={x.photo.src} alt="" width={x.photo.ar[0]} height={x.photo.ar[1]} {...lazy} />}
          {x.world && <img className="low" src={pillars} alt="" width={1206} height={2622} {...lazy} />}
          {x.books && <span className="mds-beyond-books">{x.books.map((b) => <img key={b.src} src={b.src} alt="" width={b.ar[0]} height={b.ar[1]} {...lazy} />)}</span>}
          {x.quote && <blockquote style={x.by ? SCRIPTURE_VOICE : undefined}>{even(x.quote)}{x.by && <cite>{typo(x.by)}</cite>}</blockquote>}
          <i aria-hidden>{way("M9.5 5.5L16 12l-6.5 6.5")}</i>
        </a></li>))}</ul>
      <div className="mds-beyond-ways">{([[-1, "Назад", "M14.5 5.5L8 12l6.5 6.5"], [1, "Дальше", "M9.5 5.5L16 12l-6.5 6.5"]] as const).map(([d, name, path], j) => <button key={d} type="button" aria-label={t(name)} disabled={end[j]} onClick={() => go(d)}>{way(path)}</button>)}</div>
    </section>
  );
}

/** Начало и конец страницы /movement. */
export const Opening = ({ s }: { s: Beyond }) => <section className="mds-open"><div style={vars({ maxWidth: "var(--column)" })}><h1>{typo(s.title).replace(/\u00a0/g, " ")}</h1><p>{typo(s.say)}</p></div></section>;
export const Closing = ({ name }: { name: string }) => <section className="mds-scene"><div className="mds-col" style={{ maxWidth: "var(--column)" }}><ul className="mds-links"><li className="mds-reveal"><a href={homePath("")}><span>{name}</span>{way("M9.5 5.5L16 12l-6.5 6.5")}</a></li></ul></div></section>;

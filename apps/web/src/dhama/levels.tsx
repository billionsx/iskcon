/**
 * Что такое махабхава: все ступени от шраддхи до махабхавы целиком, со словами писаний и источником под каждой.
 *
 * Слово владельца 31.12.2026: «Здесь нужно раз десять сейчас прокрутить пока прокрутится. Я думаю, что определения махабхавы нужно перенести на
 * отдельную страницу». На главной и на странице о Махабхава Дхаме лиана растёт за четыре шага (path.tsx), а полный рассказ стоит здесь.
 * Страница листается свободно и нигде не держит экран: сначала самое сильное, махабхава, за ней путь к ней по порядку.
 * Слова и порядок ступеней: STAGES в path.tsx, их сверяет с библиотекой tools/dhama/path_check.py.
 */
import { useEffect, useRef, useState, type ReactNode } from "react";
import creeperSheet from "./worlds/creeper.webp";
import { HIGH, STAGES, where } from "./path";
import { phrase, tr } from "./lang";
import { hotIn, typo } from "./canon";
import { SCRIPTURE_VOICE } from "../ui/voice";

interface Kit { source: (sign: string) => ReactNode; lit: (text: string, key?: string) => ReactNode }
interface Proof { text: string; sign: string; key?: string }
const verse = { ...SCRIPTURE_VOICE, hyphens: "manual" as const, WebkitHyphens: "manual" as const };

/** Та же утверждённая лиана, что на /about: кадр листа соответствует ступени, текст не закрепляется. */
function CreeperJourney({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null), art = useRef<HTMLDivElement>(null);
  const [frame, setFrame] = useState({ current: 0, previous: 0 });
  useEffect(() => {
    const box = ref.current, picture = art.current, scroller = box?.closest(".mds");
    if (!box || !picture || !scroller) return;
    const rows = Array.from(box.querySelectorAll<HTMLElement>(".lv-row"));
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)"), wide = window.matchMedia("(min-width: 1069px)");
    let raf = 0;
    const paint = () => {
      raf = 0;
      if (motion.matches || !rows.length) return;
      const view = scroller.getBoundingClientRect();
      // На телефоне новая ступень начинается сразу под рисунком; на большом экране — перед читателем.
      const line = wide.matches ? view.top + view.height * 0.35 : Math.min(view.bottom, picture.getBoundingClientRect().bottom + 24);
      let current = 0;
      for (let j = 0; j < rows.length; j++) if (rows[j].getBoundingClientRect().top <= line) current = j;
      setFrame((old) => old.current === current ? old : { current, previous: old.current });
    };
    const schedule = () => { if (!raf) raf = requestAnimationFrame(paint); };
    scroller.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    motion.addEventListener("change", schedule);
    schedule();
    return () => { cancelAnimationFrame(raf); scroller.removeEventListener("scroll", schedule); window.removeEventListener("resize", schedule); motion.removeEventListener("change", schedule); };
  }, []);
  const cell = (n: number) => ({ backgroundImage: `url(${creeperSheet})`, backgroundPosition: `${(n % 4) * 100 / 3}% ${Math.floor(n / 4) * 100 / 3}%` });
  return <div className="lv-journey" ref={ref}>
    <div className="lv-creeper" aria-hidden="true" ref={art}>
      <div className="lv-creeper-motion" data-frame={frame.current}>
        <div className="lv-creeper-cell" style={cell(frame.previous)} />
        <div className="lv-creeper-cell lv-creeper-next" key={frame.current} style={cell(frame.current)} />
      </div>
      <div className="lv-creeper-still" data-frame="13"><div className="lv-creeper-cell" style={cell(13)} /></div>
    </div>
    {children}
  </div>;
}

export function Levels({ proofs, k: { source, lit } }: { proofs: Proof[]; k: Kit }) {
  const all = tr(STAGES), road = all.slice(0, HIGH), high = all.slice(HIGH);
  const quote = (x: Proof) => <figure className="lv-quote"><blockquote style={verse}>{lit(typo(x.text), hotIn(typo(x.text), x.key))}</blockquote>{source(x.sign)}</figure>;
  /** Стих о лиане к ступени. У шести ступеней после премы он один и тот же: стоит перед ними один раз. */
  const vine = (j: number) => <p className="lv-vine"><span style={verse}>{typo(road[j].vine)}</span><small><b>{phrase("Śrī Caitanya-caritāmṛta", "Шри Чайтанья Чаритамрита")}</b><i>{where(road[j].at)}</i></small></p>;
  const same = (j: number) => road[j].vine === road[j + 1]?.vine || road[j].vine === road[j - 1]?.vine, first = road.findIndex((_, j) => same(j));
  return (
    <>
      {high.map((x, j) => (
        <section key={x.sign} className={"lv-high" + (j % 2 ? " turn" : "")}>
          <img className="mds-reveal" src={x.img} alt={x.alt} width={x.ar?.[0]} height={x.ar?.[1]} decoding="async" />
          <div className="mds-reveal"><h2 style={verse}>{x.name}</h2><strong>{typo(x.ru)}</strong><figure><blockquote style={verse}>{typo(x.text)}</blockquote>{source(x.sign)}</figure></div>
        </section>
      ))}
      <section className="lv-road">
        <h2 className="mds-headline mds-reveal">{phrase("The creeper of bhakti", "Лиана бхакти")}</h2>
        {proofs.map((x) => <div key={x.sign} className="lv-start mds-reveal">{quote(x)}</div>)}
        <CreeperJourney><ol>{road.map((x, j) => (
          <li key={j}>
            {j === first && <div className="lv-turn mds-reveal">{vine(j)}</div>}
            <div className="lv-row mds-reveal">
              <div><h3 style={verse}>{x.name}</h3><strong>{typo(x.ru)}</strong></div>
              <div>
                <figure className="lv-quote">
                  <blockquote style={verse}>{x.signs ? typo(x.text) : lit(typo(x.text), hotIn(typo(x.text), x.key))}</blockquote>
                  {x.signs && <ul style={verse}>{x.signs.map((y) => <li key={y}>{typo(y)}</li>)}</ul>}
                  {source(x.sign)}
                </figure>
                {!same(j) && vine(j)}
              </div>
            </div>
          </li>
        ))}</ol></CreeperJourney>
      </section>
    </>
  );
}

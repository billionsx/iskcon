/**
 * Что такое махабхава: все ступени от шраддхи до махабхавы целиком, со словами писаний и источником под каждой.
 *
 * Слово владельца 31.12.2026: «Здесь нужно раз десять сейчас прокрутить пока прокрутится. Я думаю, что определения махабхавы нужно перенести на
 * отдельную страницу». На главной и на странице о Махабхава Дхаме лиана растёт за четыре шага (path.tsx), а полный рассказ стоит здесь.
 * Страница листается свободно и нигде не держит экран: сначала самое сильное, махабхава, за ней путь к ней по порядку.
 * Слова и порядок ступеней: STAGES в path.tsx, их сверяет с библиотекой tools/dhama/path_check.py.
 */
import type { ReactNode } from "react";
import { HIGH, STAGES, where } from "./path";
import { phrase, tr } from "./lang";
import { hotIn, typo } from "./canon";
import { SCRIPTURE_VOICE } from "../ui/voice";

interface Kit { source: (sign: string) => ReactNode; lit: (text: string, key?: string) => ReactNode }
interface Proof { text: string; sign: string; key?: string }
const verse = { ...SCRIPTURE_VOICE, hyphens: "manual" as const, WebkitHyphens: "manual" as const };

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
        <ol>{road.map((x, j) => (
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
        ))}</ol>
      </section>
    </>
  );
}

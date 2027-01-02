/**
 * Что такое махабхава: все ступени от шраддхи до махабхавы целиком, со словами писаний и источником под каждой.
 *
 * Слово владельца 31.12.2026: «Здесь нужно раз десять сейчас прокрутить пока прокрутится. Я думаю, что определения махабхавы нужно перенести на
 * отдельную страницу». На главной и на странице о Махабхава Дхаме лиана растёт за четыре шага (path.tsx), а полный рассказ стоит здесь.
 * Страница листается свободно и нигде не держит экран: сначала самое сильное, махабхава, за ней путь к ней по порядку.
 * Слова и порядок ступеней: STAGES в path.tsx, их сверяет с библиотекой tools/dhama/path_check.py.
 */
import { Fragment, type ReactNode } from "react";
import { HIGH, STAGES, stageName, where } from "./path";
import { Enter } from "./beyond";
import { phrase, t, tr } from "./lang";
import { hotIn, typo } from "./canon";
import { SCRIPTURE_VOICE } from "../ui/voice";

interface Kit { source: (sign: string) => ReactNode; lit: (text: string, key?: string) => ReactNode }
interface Proof { text: string; sign: string; key?: string }
/** Вершина лестницы: сама махабхава и Та, Кто её олицетворяет. */
const TOP: { say: string; quotes: Proof[] } = { say: "высшая любовь, которую олицетворяет Шримати Радхарани", quotes: [
  {"text": "«Суть энергии хладини — это любовь к Богу, а суть любви к Богу — духовная эмоция [бхава], наивысшим выражением которой является махабхава».", "sign": "Шри Чайтанья Чаритамрита, Ади-лила, глава 4, стих 68", "key": "махабхава"},
  {"text": "«Шри Радха Тхакурани — олицетворение махабхавы. Она — кладезь всех добродетелей, самый драгоценный камень в венце возлюбленных Господа Кришны».", "sign": "Шри Чайтанья Чаритамрита, Ади-лила, глава 4, стих 69", "key": "олицетворение махабхавы"},
] };
/** Где махабхаву видят сегодня (вид страницы «Понятие», закон 18). */
const HERE: { title: string; text: string[]; quote: Proof } = { title: "Махабхава в Махабхава Дхаме", text: [
  "Махабхава Сварупини Гауранги Шри Радха, Чьё имя и значит «олицетворение махабхавы», проявлена в Махабхава Дхаме вместе со Своим возлюбленным Расикой Шекхаром Расараджем Шьямасундарой.",
  "А према сегодня открыта каждому. Её раздаёт беспрецедентная волна Гауранга Лилы, которую проявляет Шрила Прабхупада.",
], quote: {"text": "«…благодаря пению и танцам это Движение снискало популярность во всем мире. […] …чем больше человек занимается ею, тем явственнее он ощущает нектар божественной любви к Богу».", "sign": "Шри Чайтанья Чаритамрита, Ади-лила, глава 7, стих 22 · комментарий Шрилы Прабхупады", "key": "ощущает нектар божественной любви к Богу"} };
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
          <div className="mds-reveal"><h2>{typo(x.alt ?? x.name)}</h2><strong>{typo(x.ru)}</strong><figure><blockquote style={verse}>{typo(x.text)}</blockquote>{source(x.sign)}</figure></div>
        </section>
      ))}
      <section className="lv-road">
        <h2 className="mds-headline mds-reveal">{phrase("The creeper of bhakti", "Лиана бхакти")}</h2>
        {proofs.map((x) => <div key={x.sign} className="lv-start mds-reveal">{quote(x)}</div>)}
        <ol>{road.map((x, j) => (
          <li key={j}>
            {j === first && <div className="lv-turn mds-reveal">{vine(j)}</div>}
            <div className="lv-row mds-reveal">
              <div><h3 style={verse}>{stageName(x.name)}</h3><strong>{typo(x.ru)}</strong></div>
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
        ))}
          <li>
            <div className="lv-row mds-reveal">
              <div><h3 style={verse}>{stageName("mahābhāva")}</h3><strong>{typo(t(TOP.say))}</strong></div>
              <div>{TOP.quotes.map((x) => <Fragment key={x.sign}>{quote(tr(x))}</Fragment>)}</div>
            </div>
          </li>
        </ol>
      </section>
      <section className="lv-road">
        <h2 className="mds-headline mds-reveal">{typo(t(HERE.title))}</h2>
        {HERE.text.map((x) => <p key={x} className="mds-text mds-reveal">{typo(t(x))}</p>)}
        <div className="lv-start mds-reveal">{quote(tr(HERE.quote))}</div>
      </section>
      <Enter slug="about" text={phrase("What Mahābhāva Dhāma is", "Что такое Махабхава Дхама")} />
    </>
  );
}

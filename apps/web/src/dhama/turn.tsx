/** Беспрецедентная волна: сперва она сама, во весь экран, потом те, кто изменил правила игры: пять равных портретов.
 *  Слово владельца 28.12.2026: никто не выше другого. Поэтому рамка, рост и свет у всех одни, а снимок только приближен к лицу,
 *  без перерисовки: scale и точка приближения записаны при каждом снимке (near), место кадра по высоте в at.
 *  page — у вайшнава есть своя страница: ссылка стоит под словами, а нажать можно на весь портрет.
 *  Слово владельца 29.12.2026: добавить Шрилу Джаганнатха даса Бабаджи Махараджа и Шрилу Гаура Кишору даса Бабаджи Махараджа, по порядку парампары. */
import type { CSSProperties, ReactNode } from "react";
import { Pin, step } from "./stage";
import { own, typo } from "./canon";
import { homePath, t } from "./lang";
import { leave } from "./course";

export interface TurnShot { src: string; ar: [number, number]; credit: string }
export interface Changer { verb: string; pre?: string; name: string; post?: string; note?: string; from?: string; img: string; ar: [number, number]; near?: [number, string, string]; at?: string; dim?: boolean; credit?: string; page?: { to: string; text: string } }
export interface Turn { t: "wave"; eyebrow: string; word: string; intro: string; over: string; turn: string; photo: TurnShot; steps: Changer[]; sign: string }

export const zoom = (x: Changer): CSSProperties | undefined => (x.near ? { transform: `scale(${x.near[0]})`, transformOrigin: `${x.near[1]} ${x.near[2]}` } : x.at ? { objectPosition: x.at } : undefined);

/** rest — чем продолжается волна: на главной портреты стоят рядом (blocks.tsx → Trio), на странице части сменяют друг друга на месте. */
export function Wave({ s, rest }: { s: Turn; rest?: ReactNode }) {
  return (
    <>
      <section className="mds-now" data-ch={t("Беспрецедентная волна")} aria-label={typo(own(s.eyebrow))}>
        <div className="mds-now-pic" data-p="pass"><picture>{/\/wave-amsterdam\.webp$/.test(s.photo.src) && <source media="(max-width: 734px)" srcSet={s.photo.src.replace(/^\/media\/(.+)\.webp$/, "/media/t1280/$1-tall.webp")} />}<img src={s.photo.src} alt="" width={s.photo.ar[0]} height={s.photo.ar[1]} loading="lazy" decoding="async" /></picture></div>
        <div className="mds-now-say"><h2>{typo(s.word)}</h2><p>{typo(own(s.intro))}</p><small>{typo(s.photo.credit)}</small></div>
      </section>
      {rest ?? <><div className="mds-turn-top mds-reveal">{s.over && <p>{s.over}</p>}<h2 className="mds-turn-head">{typo(s.turn)}</h2></div>
      <Pin len={1 + (s.steps.length + 0.15) * 0.76} steps={s.steps.length} className="mds-turn" label={typo(s.turn)}>
        <ol>
          {s.steps.map((x, k) => (
            <li key={k} {...step(k)} data-page={x.page ? "" : undefined}>
              <div className={x.dim ? "pic dim" : "pic"}><img src={x.img} alt={x.name} width={x.ar[0]} height={x.ar[1]} loading="lazy" decoding="async" style={zoom(x)} /></div>
              <div className="say">
                <span className="mds-gold">{x.verb}</span>
                <h3>{x.pre && <small>{typo(x.pre)}</small>}{typo(x.name)}{x.post && <small>{typo(x.post)}</small>}</h3>
                {x.note && <p>{typo(x.note)}</p>}
                {(x.from || x.credit) && <cite>{typo(x.from ?? x.credit ?? "")}</cite>}
                {x.page && <a className="mds-tale-more" href={homePath(x.page.to)} onClick={leave} aria-label={`${typo(x.page.text)}: ${x.name}`}>{typo(x.page.text)}<i aria-hidden /></a>}
              </div>
            </li>
          ))}
        </ol>
      </Pin></>}
    </>
  );
}

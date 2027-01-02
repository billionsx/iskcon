/**
 * 150+, 2009, ∞ — три плитки. Слово владельца 28.12.2026 о прежних голых числах: «Бедно смотрится и анимации никакой».
 *
 * Портреты Личностей Махабхава Дхамы собираются в ровную стену и мягко сменяют друг друга; у встреч с гостями — кадры настоящих
 * даршанов. Все портреты одного размера: никто не выше другого. Лица видны целиком, движется только прозрачность.
 */
import type { CSSProperties } from "react";
import { typo } from "./canon";
import type { Guest } from "./DhamaGuests";
import { Pic } from "./galleries";

const vars = (o: Record<string, string | number>) => o as unknown as CSSProperties;
const FACES = ["madhavendra", "jahnava", "yamuna", "svarupa", "baladeva", "ramananda", "bhakti-tirtha", "raghunatha-dasa", "sacinandana", "prabodhananda", "indradyumna", "bhugarbha", "narahari", "dhanurdhara", "harikesha"];
/** Кадры, где гости видны рядом с Махабхава Дхамой целиком: Дивали 2026, ученики Шрилы Прабхупады, поклон во Врадже, далее по кругу. */
const MET = [984, 560, 926, 437, 877, 957];
/** В плитке портрет стоит в 115–172 точки: ему хватает копии в 372. Полные, в 744, — у карточек «Кто здесь». Лист не раскрывает пятнадцать больших снимков разом под прокруткой. */
const ROOM = 9, SEATS = 3;
/** Какие места стены меняют портрет: вразброс, а не строкой. */
const CELL = [0, 4, 8, 2, 3, 7], at = (k: number) => k < ROOM ? k : CELL[(k - ROOM) % CELL.length];

export function Numbers({ guests, light }: { guests: Guest[]; light?: boolean }) {
  const all = guests.flatMap((g) => g.items.map((x) => x.poster ?? "")), seen = MET.map((n) => all.find((x) => x.includes(`-${n}-`))).filter((x): x is string => !!x);
  return (
    <section className={"mds-scene" + (light ? " ab ab-grey" : "")} {...(light ? { "data-tone": "" } : {})}><div className="mds-nums">
      <div className="mds-num all mds-reveal">
        <ul aria-hidden>{FACES.map((x, k) => <li key={x} style={vars({ "--c": at(k), "--r": Math.floor(at(k) / 3) + 1, "--i": k })} className={k >= ROOM ? "next" : undefined}><img src={`/who/s/${x}.webp`} width={372} height={392} alt="" loading="lazy" decoding="async" draggable={false} /></li>)}</ul>
        <p><b className="mds-gold">150+</b><span>{typo("Личностей в Махабхава Дхаме")}</span></p>
      </div>
      <div className="mds-num year mds-reveal"><p><b className="mds-gold">2009</b><span>{typo("В сердце dāsa проявилось имя Гауранга")}</span></p></div>
      {/* слово основателя 26.12.2026: встречи не считаются — их знак «бесконечность» */}
      <div className="mds-num met mds-reveal">
        {seen.length >= SEATS && <ul aria-hidden>{seen.map((x, k) => <li key={x} style={vars({ "--c": k % SEATS, "--i": k })} className={k >= SEATS ? "next" : undefined}><Pic src={x} sizes="(min-width: 1069px) 160px, 32vw" /></li>)}</ul>}
        <p><b className="mds-gold">∞</b><span>{typo("Встреч с гостями Махабхава Дхамы")}</span></p>
      </div>
    </div></section>
  );
}

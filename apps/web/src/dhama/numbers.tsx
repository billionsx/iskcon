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
const FACES = ["madhavendra", "jahnava", "yamuna", "svarupa", "baladeva", "ramananda", "bhakti-tirtha", "raghunatha-dasa", "sacinandana", "prabodhananda", "indradyumna", "bhugarbha", "narahari", "kadamba-kanana", "shivananda", "dhanurdhara", "nrisimhananda", "harikesha"];
const ROOM = 9, SEATS = 3;

export function Numbers({ guests }: { guests: Guest[] }) {
  const seen = [...new Set(guests.flatMap((g) => g.items.filter((x) => x.kind === "video" && x.poster).slice(0, 1).map((x) => x.poster as string)))].slice(0, SEATS * 3);
  return (
    <section className="mds-scene"><div className="mds-nums">
      <div className="mds-num all mds-reveal">
        <ul aria-hidden>{FACES.map((x, k) => <li key={x} style={vars({ "--c": k % ROOM, "--r": Math.floor((k % ROOM) / 3) + 1, "--i": k })} className={k >= ROOM ? "next" : undefined}><img src={`/who/${x}.webp`} width={744} height={784} alt="" loading="lazy" decoding="async" draggable={false} /></li>)}</ul>
        <p><b className="mds-gold">150+</b><span>{typo("Личностей в Махабхава Дхаме")}</span></p>
      </div>
      <div className="mds-num year mds-reveal"><p><b className="mds-gold">2009</b><span>{typo("Год, когда всё началось")}</span></p></div>
      {/* слово основателя 26.12.2026: встречи не считаются — их знак «бесконечность» */}
      <div className="mds-num met mds-reveal">
        {seen.length >= SEATS && <ul aria-hidden>{seen.map((x, k) => <li key={x} style={vars({ "--c": k % SEATS, "--i": k })} className={k >= SEATS ? "next" : undefined}><Pic src={x} sizes="(min-width: 1069px) 160px, 32vw" /></li>)}</ul>}
        <p><b className="mds-gold">∞</b><span>{typo("Встреч с гостями Махабхава Дхамы")}</span></p>
      </div>
    </div></section>
  );
}

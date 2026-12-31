/**
 * Сцена «Путешествия Шрилы Прабхупады»: Земля поворачивается к месту, линия идёт от города к городу в настоящем порядке, рядом год и город.
 * Слово владельца 29.12.2026: «Здесь нужно на этой планете указать всю последовательность перелетов и переездов Прабхупады».
 *
 * Земля — та же, что на всей странице (EARTH в shade.ts), путь лежит на втором холсте. Счёт — travels.ts, данные — travelsData.ts.
 * Годы внизу ведут к своему году, полный список открывается листком. В конце весь путь стоит вместе со словами «14 раз».
 */
import { bye } from "./bye";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { hotIn, typo } from "./canon";
import { english, inIndic, locale, phrase, t } from "./lang";
import { ROUNDS, type Shade, EARTH_FRAG } from "./shade";
import { Canvas, Pin, calm, glow, landPoints, progress, type Draw } from "./stage";
import { SCRIPTURE_VOICE } from "../ui/voice";
import { END, drawRoad, gaze, globeAt, legAt, trip, type Leg, type Room } from "./travels";
import { PLACES } from "./travelsData";
import "./trip.css";

export interface Travels { t: "travels"; chapter?: string; text: string; key?: string; sign: string }

const place = (k: number) => (inIndic() ? t(PLACES[k][0]) : PLACES[k][english() ? 1 : 0]);
const MONTH = (y: number, m: number) => { const s = new Intl.DateTimeFormat(locale(), { month: "long", timeZone: "UTC" }).format(Date.UTC(y, m - 1, 15)); return s[0].toUpperCase() + s.slice(1); };
const DAY = (l: Leg) => (l.loose ? MONTH(l.year, l.month) : new Intl.DateTimeFormat(locale(), { month: "long", day: "numeric", timeZone: "UTC" }).format(Date.UTC(l.year, l.month - 1, l.day)));
const HOW = () => ["", t("Корабль «Джаладута»"), t("Самолёт"), t("Поезд"), t("Машина"), t("Автобус")];
/** Знаки дороги: одна сетка 24, одна толщина. */
const SIGNS = ["", "M4 15.5h16l-2.2 4.2H6.2zM7 15.5V11h10v4.500M10 11V6.500h4V11", "M12 3.500c.9 0 1.300 1.100 1.300 2.300v4l6.700 4v1.900l-6.700-2v3.900l1.900 1.400v1.500L12 19.700l-3.200.8V19l1.900-1.400v-3.900l-6.700 2v-1.900l6.700-4v-4c0-1.200.4-2.300 1.300-2.300z", "M7.500 4h9A1.500 1.500 0 0 1 18 5.500v10a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2v-10A1.500 1.500 0 0 1 7.500 4zM6 11h12M9 17.500L7 20.500M15 17.500l2 3M9 14.300h.01M15 14.300h.01", "M4 16v-3.500l2-5A1.800 1.800 0 0 1 7.700 6.300h8.600A1.800 1.800 0 0 1 18 7.500l2 5V16zM5 12h14M6.500 16v2M17.500 16v2M7.500 14h.01M16.500 14h.01", "M6.500 5h11A1.500 1.500 0 0 1 19 6.500V17H5V6.500A1.500 1.500 0 0 1 6.500 5zM5 12h14M7.500 17v2M16.500 17v2M8 14.500h.01M16 14.500h.01"];
const Sign = ({ k }: { k: number }) => <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden data-how={k}><path d={SIGNS[k]} fill="none" stroke="currentColor" strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round" /></svg>;

const glass = (room: Room): Shade => ({ key: "earth", frag: EARTH_FRAG, tex: true, scale: 2, set: (w, h, p) => { const v = gaze(p), at = globeAt(w, h, v.fin, room); return { A: [...at, 1], B: [v.lon, v.lat, 0, 3], D: [v.near, 0, 0, 0] }; } });
/** Простой холст, когда видеопроцессор сцене не по силам: та же Земля точками суши. */
const plain = (room: Room): Draw => (g, w, h, p) => {
  g.clearRect(0, 0, w, h); const v = gaze(p), [cx, cy, R] = globeAt(w, h, v.fin, room), land = landPoints(), c = Math.cos(v.lon), s = Math.sin(v.lon), d = Math.cos(v.lat), e = Math.sin(v.lat), D = v.near > 0.001 ? 1 / v.near : 0, S = D ? Math.sqrt(D * D - 1) : 0;
  const sea = g.createRadialGradient(cx - R * 0.4, cy - R * 0.45, R * 0.1, cx, cy, R); sea.addColorStop(0, "rgb(40,88,190)"); sea.addColorStop(0.6, "rgb(12,34,100)"); sea.addColorStop(1, "rgb(4,10,38)"); g.fillStyle = sea; g.beginPath(); g.arc(cx, cy, R, 0, 7); g.fill();
  const q = Math.max(1.4, R / 110); g.fillStyle = "rgba(150,186,130,0.62)"; for (let i = 0; i < land.length; i += 4) { const x = land[i], y = land[i + 1], z = land[i + 2], m = x * c + z * s, u = y * e + m * d; if (u < v.near) continue; const k = D ? S / (D - u) : 1; g.fillRect(cx + (z * c - x * s) * k * R - q / 2, cy - (y * d - m * e) * k * R - q / 2, q, q); }
};
const road = (room: Room): Draw => (g, w, h, p) => { g.clearRect(0, 0, w, h); drawRoad(g, w, h, p, room, glow()); };

export function TravelsScene({ s, lit, source }: { s: Travels; lit: (x: string, key?: string) => ReactNode; source: (x: string) => ReactNode }) {
  const T = trip(), box = useRef<HTMLDivElement>(null), [whole, setWhole] = useState(false);
  const room = useMemo<Room>(() => ({ now: 380, end: 330, bar: 64 }), []), land = useMemo(() => glass(room), [room]), base = useMemo(() => plain(room), [room]), way = useMemo(() => road(room), [room]);
  useEffect(() => {
    const el = box.current, pin = el?.closest<HTMLElement>("[data-p]"), stage = el?.closest<HTMLElement>(".mds-stage"); if (!el || !pin || !stage) return;
    const get = (x: string) => el.querySelector<HTMLElement>(x)!, now = get(".mds-trip-now"), end = get(".mds-trip-end"), year = get("[data-year]"), city = get("[data-city]"), when = get("[data-when]"), how = get("[data-how-word]"), nav = get(".mds-trip-years"), signs = [...el.querySelectorAll<SVGElement>("svg[data-how]")], dots = [...nav.querySelectorAll<HTMLElement>("button")], words = HOW();
    const measure = () => { const top = stage.getBoundingClientRect().top; room.now = now.getBoundingClientRect().top - top - 14; room.end = end.getBoundingClientRect().top - top - 14; room.bar = 60; };   // планета стоит между строкой страницы и первой строкой слов
    const ro = new ResizeObserver(measure); ro.observe(stage); ro.observe(now); ro.observe(end); measure(); if (calm()) return () => ro.disconnect();
    let raf = 0, seen = false, was = -2, y0 = 0;
    const tick = () => {
      raf = 0; if (!seen) return; raf = requestAnimationFrame(tick); const p = progress.get(pin) ?? 0, past = p > END + 0.004, v = past ? gaze(p).fin : 0, fin = v > 0.9, k = fin ? -1 : past ? -3 : legAt(Math.min(1, p / END));   // слова о четырнадцати разах входят, когда планета уже освободила им место
      if (k === was) return; was = k; el.classList.toggle("gone", past); el.classList.toggle("fin", fin); if (past) return;
      const l = T.legs[k]; city.textContent = typo(place(l.to)); when.textContent = l.month ? MONTH(l.year, l.month) : t("Весь год"); how.textContent = words[l.mode]; signs.forEach((x) => x.classList.toggle("on", Number(x.dataset.how) === l.mode && l.mode > 0));
      if (l.year !== y0) { y0 = l.year; year.textContent = String(y0); dots.forEach((b) => { const on = Number(b.dataset.to) === y0; b.classList.toggle("on", on); b.classList.toggle("past", Number(b.dataset.to) < y0); if (on) { b.setAttribute("aria-current", "true"); const x = b.offsetLeft - (nav.clientWidth - b.offsetWidth) / 2; if (nav.scrollWidth > nav.clientWidth + 2) nav.scrollTo({ left: x, behavior: "smooth" }); } else b.removeAttribute("aria-current"); }); }
    };
    const eye = new IntersectionObserver((es) => { seen = es[es.length - 1].isIntersecting; if (seen && !raf) { was = -2; raf = requestAnimationFrame(tick); } }, { root: el.closest(".mds"), rootMargin: "12% 0px" }); eye.observe(pin);
    return () => { ro.disconnect(); eye.disconnect(); cancelAnimationFrame(raf); };
  }, [T, room]);
  const go = (y: number) => { const pin = box.current?.closest<HTMLElement>("[data-p]"), el = pin?.closest<HTMLElement>(".mds"); if (!pin || !el) return; const a = T.start.get(y) ?? 0; el.scrollTo({ top: el.scrollTop + pin.getBoundingClientRect().top - el.getBoundingClientRect().top + (a + 0.0012) * END * (pin.offsetHeight - el.clientHeight), behavior: "smooth" }); };
  const first = T.legs[0], name = t("Путешествия Шрилы Прабхупады");
  return (
    <Pin len={11.5} className="mds-trip" label={typo(name)} chapter={s.chapter && typo(s.chapter)}>
      <Canvas draw={base} shade={land} className="mds-canvas-full" />
      <Canvas draw={way} className="mds-canvas-full mds-trip-road" />
      <div className="mds-trip-say" ref={box}>
        <div className="mds-trip-words">
          <div className="mds-trip-now"><h2>{typo(name)}</h2><b data-year>{first.year}</b><p data-city>{typo(place(first.to))}</p><small><span data-when>{MONTH(first.year, first.month)}</span><i>{[1, 2, 3, 4, 5].map((k) => <Sign key={k} k={k} />)}<span data-how-word>{HOW()[first.mode]}</span></i></small></div>
          <div className="mds-trip-end"><h3>{typo(`${ROUNDS} ${t("раз")}`)}</h3><blockquote style={{ ...SCRIPTURE_VOICE, hyphens: "manual" }}>{lit(typo(s.text), hotIn(typo(s.text), s.key))}</blockquote>{source(s.sign)}</div>
        </div>
        <nav className="mds-trip-years" aria-label={t("Годы")}>{T.years.map((y) => <button key={y} type="button" data-to={y} onClick={() => go(y)}>{y}</button>)}</nav>
        <button type="button" className="mds-trip-all" onClick={() => setWhole(true)}>{t("Все переезды")}</button>
      </div>
      {whole && <All onClose={() => setWhole(false)} />}
    </Pin>
  );
}

/** Весь путь по годам: листок поверх сцены. */
function All({ onClose }: { onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null), T = trip(), words = HOW(); useEffect(() => { const d = ref.current; if (d && !d.open) { d.showModal(); d.style.setProperty("--head", `${(d.querySelector("header")?.offsetHeight ?? 64) - 1}px`); } return () => d?.close(); }, []);
  const real = T.legs.filter((l) => l.month), sum = phrase("{0} journeys, {1} cities and places", "{0} переездов, {1} городов и мест", real.length, T.places);
  return (
    <dialog ref={ref} className="mds-sheet mds-trip-sheet" aria-label={t("Путешествия Шрилы Прабхупады")} onClose={onClose} onClick={(e: { target: unknown }) => { if (e.target === ref.current) bye(ref.current); }} onCancel={(e: { preventDefault: () => void }) => { e.preventDefault(); bye(ref.current); }}>
      <div><header><h2>{typo(t("Путешествия Шрилы Прабхупады"))}</h2><button type="button" aria-label={t("Закрыть")} onClick={() => bye(ref.current)}><svg width="14" height="14" viewBox="0 0 14 14" aria-hidden><path d="M2 2l10 10M12 2L2 12" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /></svg></button></header>
        <p>{typo(sum)}</p>
        {T.years.map((y) => <section key={y}><h3>{y}</h3>{y === 1966 ? <ol><li><i>{t("Весь год")}</i><div><b>{typo(place(T.legs.find((l) => l.year === y)!.to))}</b></div></li></ol> : <ol>{real.filter((l) => l.year === y).map((l, k) => <li key={k}><i>{typo(DAY(l))}</i><div><b>{typo(place(l.to))}</b>{l.mode > 0 && <span>{typo(words[l.mode])}</span>}</div></li>)}</ol>}</section>)}
        <p>{typo(t("Источники: «Шрила Прабхупада-лиламрита», датированные лекции, беседы и письма Шрилы Прабхупады, Vanipedia. Где источники расходятся или день неизвестен, стоит только месяц."))}</p></div>
    </dialog>
  );
}

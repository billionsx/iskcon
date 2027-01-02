/**
 * HeaderTicker — «живая» шапка в духе Apple 2026.
 *
 * Центр шапки не статичен: он мягко перелистывает между ЛОГОТИПОМ и СОБЫТИЯМИ
 * календаря — как виджет на Lock Screen, который сам знает, что показать сейчас.
 *
 * Событие — ДВЕ строки, компактно, трекинг 20% (эхо вордмарка):
 *   • сверху одной строкой «когда · суть»: СЕГОДНЯ · УХОД — 7px, серым;
 *   • снизу — ИМЯ капсом, 8px, без гоноратива «Шри/Шрила»; шире шапки → бежит
 *     строкой (marquee). Имя из календаря идёт в родительном падеже — так и есть
 *     в источнике (СВАРУПЫ ДАМОДАРЫ ГОСВАМИ), склонять его нечем и незачем.
 *
 * Логика показа:
 *   • событий сегодня нет и до завтрашнего далеко → ТОЛЬКО логотип;
 *   • есть событие сегодня → логотип ⇄ событие(я);
 *   • завтрашнее «просыпается» с 18:00 (вечер — время готовить завтрашний день).
 *
 * Показываем 4 рода событий: пост (экадаши), праздник, явление и уход вайшнава.
 * Данные — /api/calendar по сохранённому городу (или Вриндаван); тип уже приходит
 * из API (ekadasi | festival | appearance | disappearance). Ошибка/пусто → логотип.
 */
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from "react";

import { loadCalendarLocations } from "./calendarLocations";
import { tickerClock, tickerEventPath, tickerPublicCity, tickerResponse, type TickerEvent as CalEvent, type TickerResponse } from "./tickerCalendar";

type Slot =
  | { kind: "logo" }
  | { kind: "event"; when: "today" | "tomorrow"; typeWord: string; name: string; path: string; seenKey: string };

const DWELL_LOGO = 6000;    // покой дышит дольше
const DWELL_EVENT = 5000;   // событие — акцент, короче; бегущей строке нужен запас
const FADE_MS = 550;

/* Ключи-кадры бегущей строки. Дистанция — переменная --mq на элементе, поэтому
 * один @keyframes обслуживает любую ширину. Ping-pong с задержками у краёв. */
const MARQUEE_CSS =
  "@keyframes iolhmarq{0%,9%{transform:translateX(0)}46%,54%{transform:translateX(var(--mq))}91%,100%{transform:translateX(0)}}";

/* Ведущий гоноратив в родительном падеже — снимаем для компактной шапки (по
 * просьбе основателя: «без Шри»). Полное почтительное имя остаётся на экране
 * Календаря и на странице личности. «Шри Шри» — раньше «Шри», иначе съест лишь одно. */
const HONORIFIC = /^(?:Шри\s+Шри|Шрилы|Шримати|Шриман|Шрила|Господа|Шри)\s+/;

/** Retain a one-day margin across civil time zones; initial reads do not erase seen records. */
function earliestCivilDay(): string {
  return new Date(Date.now() - 86_400_000).toISOString().slice(0, 10);
}

/* «Погашенные» напоминания. Тапнул событие в шапке и перешёл на него — больше
 * его не показываем, и так по каждому событию отдельно (ЗКН-Н… п.7). Ключ включает
 * дату, поэтому годовая повторяемость самолечится: у события следующего года
 * другая дата → другой ключ → снова покажется. Хранилище может быть эфемерным
 * (iOS Private / Block-All-Cookies) — тогда гашение живёт только в рамках сессии,
 * и это допустимо. При чтении отсекаем лишь заведомо прошедшие дни с запасом между часовыми поясами; само хранилище не переписываем. */
const SEEN_KEY = "cal-ticker-seen";
const seenKeyOf = (e: CalEvent) => `${e.date}|${e.type}|${e.title}`;
function loadSeen(): Set<string> {
  try {
    const raw = localStorage.getItem(SEEN_KEY);
    if (!raw) return new Set();
    const arr = JSON.parse(raw) as string[];
    const today = earliestCivilDay();
    const kept = Array.isArray(arr) ? arr.filter(k => typeof k === "string" && (k.split("|")[0] || "") >= today) : [];
    return new Set(kept);
  } catch { return new Set(); }
}
function markSeen(prev: Set<string>, key: string): Set<string> {
  const next = new Set(prev); next.add(key);
  try { localStorage.setItem(SEEN_KEY, JSON.stringify([...next])); } catch { /* эфемерное хранилище — ок */ }
  return next;
}

/** Заголовок для шапки: до тире-описания и без хвостовых скобок; дефис в
 *  «Йогини-экадаши» не трогаем (режем только « — …» с пробелами). */
function shortTitle(t: string): string {
  return (t.split(/\s+[—–-]\s+/)[0] || t).replace(/\s*\([^)]*\)\s*$/, "").trim() || t;
}

function readCityKey(): string | null {
  try {
    const raw = localStorage.getItem("cal-loc");
    if (!raw) return "Vrindavan [India]";
    const l = JSON.parse(raw) as { key?: unknown };
    return typeof l?.key === "string" && l.key && !l.key.startsWith("@") ? l.key : null;
  } catch { return null; }
}
function signalCityKey(e: Event): string | null {
  const detail = (e as CustomEvent<{key?: unknown} | null>).detail;
  return typeof detail?.key === "string" && detail.key && !detail.key.startsWith("@") ? detail.key : null;
}
async function fetchEvents(key: string | null): Promise<TickerResponse | null> {
  if (!key) return null;
  try {
    const cities = (await loadCalendarLocations()).flatMap(g => g.cities);
    const city = tickerPublicCity(key, cities);
    if (!city || !tickerClock(city, new Date())) return null;
    const r = await fetch("/api/calendar?" + new URLSearchParams({loc: city.key}).toString());
    return r.ok ? tickerResponse(await r.json(), city) : null;
  } catch { return null; }
}

/** Слоты на ТЕКУЩИЙ момент: логотип + сегодняшние события + (с 18:00) завтрашнее. */
const SHOWN = new Set(["ekadasi", "festival", "appearance", "disappearance"]);

function deriveSlots(row: TickerResponse | null, now: Date, seen: Set<string>): Slot[] {
  const slots: Slot[] = [{kind:"logo"}];
  const clock = row && tickerClock(row.city, now);
  if (!row || !clock) return slots;
  const { events } = row, { day: today, tomorrow, hour } = clock;
  const toSlot = (e: CalEvent, when: "today" | "tomorrow"): Slot | null => {
    let typeWord = "", name = "";
    if (e.type === "appearance") { typeWord = "Явление"; name = e.title.replace(/^Явление[:\s]+/, ""); }
    else if (e.type === "disappearance") { typeWord = "Уход"; name = e.title.replace(/^Уход[:\s]+/, ""); }
    else if (e.type === "ekadasi") { typeWord = "Пост"; name = shortTitle(e.title); }
    else { typeWord = "Праздник"; name = shortTitle(e.title); }
    name = name.replace(HONORIFIC, "").trim();
    const path = tickerEventPath(e, row);
    if (!path) return null;
    return { kind: "event", when, typeWord, name: name || shortTitle(e.title), path, seenKey: seenKeyOf(e) };
  };
  const show = (e: CalEvent, d: string) => e.date === d && SHOWN.has(e.type) && !seen.has(seenKeyOf(e));
  for (const e of events.filter((e) => show(e, today))) { const slot = toSlot(e,"today"); if (slot) slots.push(slot); }
  if (hour >= 18) for (const e of events.filter((e) => show(e, tomorrow))) { const slot = toSlot(e,"tomorrow"); if (slot) slots.push(slot); }
  return slots;
}

/** Текстовый вордмарк: SF Pro Display Semibold, трекинг 20%, кап-высота ≈ прежнего
 *  SVG-лого. marginRight гасит трейлинг-трекинг справа для оптического центра. */
const WORDMARK_STYLE: CSSProperties = {
  fontFamily: "var(--font-display)", fontSize: "var(--text-caption)", fontWeight: 600,
  letterSpacing: "0.2em", color: "var(--color-label)", whiteSpace: "nowrap", marginRight: "-0.2em",
};

/** Имя события: капсом, 8px, трекинг 20%. Влезает — по центру; шире шапки —
 *  едет бегущей строкой (ping-pong). Анимируем только активный слот. */
function NameMarquee({ text, active }: { text: string; active: boolean }) {
  const wrap = useRef<HTMLDivElement>(null);
  const inner = useRef<HTMLSpanElement>(null);
  const [dist, setDist] = useState(0); // >0 → не влезает, нужен marquee

  useLayoutEffect(() => {
    const measure = () => {
      const w = wrap.current, s = inner.current;
      if (!w || !s) return;
      const over = s.scrollWidth - w.clientWidth;
      setDist(over > 2 ? over : 0);
    };
    measure();
    if (typeof ResizeObserver !== "undefined") {
      const ro = new ResizeObserver(measure);
      if (wrap.current) ro.observe(wrap.current);
      return () => ro.disconnect();
    }
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, [text]);

  const over = dist > 0;
  const dur = Math.max(6, Math.round(dist / 16) + 4);
  const style: CSSProperties = {
    display: "inline-block", whiteSpace: "nowrap",
    fontFamily: "var(--font-display)", fontSize: "8px", fontWeight: 600,
    letterSpacing: "0.2em", textTransform: "uppercase", color: "var(--color-label)",
    lineHeight: 1.1, marginRight: "-0.2em",
  };
  if (over && active) {
    (style as Record<string, string>).animation = `iolhmarq ${dur}s ease-in-out infinite`;
    (style as Record<string, string>)["--mq"] = `${-dist}px`;
  }
  return (
    <div ref={wrap} style={{ width: "100%", overflow: "hidden", display: "flex", justifyContent: over ? "flex-start" : "center" }}>
      <span ref={inner} style={style}>{text}</span>
    </div>
  );
}

export function HeaderTicker({ onHome, onOpenPath }: { onHome?: () => void; onOpenPath: (path: string) => void }) {
  const [row, setRow] = useState<TickerResponse | null>(null);
  const [clock, setClock] = useState(() => Date.now()); // грубые «часы» — двигают показ через 18:00 и полночь
  const [active, setActive] = useState(0);
  const [seen, setSeen] = useState<Set<string>>(() => loadSeen()); // погашенные напоминания
  const reduced = useRef(typeof window !== "undefined" && !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches);

  // One existing location signal. Never render a past city's response under a new city.
  useEffect(() => {
    let alive = true, generation = 0, key = readCityKey();
    const load = () => {
      const g = ++generation, requested = key;
      void fetchEvents(requested).then(result => {
        if (alive && g === generation && requested === key) setRow(result);
      });
    };
    const onCity = (event: Event) => {
      const next = signalCityKey(event);
      if (next === key) return;
      key = next; setRow(null); setActive(0);
      load();
    };
    load();
    window.addEventListener("cal:set-loc", onCity);
    const id = setInterval(load, 30 * 60_000);
    return () => { alive = false; clearInterval(id); window.removeEventListener("cal:set-loc", onCity); };
  }, []);

  // «часы» раз в 5 минут — чтобы анонс на завтра появился близко к 18:00
  useEffect(() => {
    const id = setInterval(() => setClock(Date.now()), 5 * 60_000);
    return () => clearInterval(id);
  }, []);

  const slots = useMemo(() => deriveSlots(row, new Date(clock), seen), [row, clock, seen]);

  // список изменился — начинаем с логотипа
  useEffect(() => { setActive(0); }, [slots.length]);

  // неравномерное листание: логотип дольше, событие короче
  useEffect(() => {
    if (slots.length <= 1) return;
    const dwell = slots[active]?.kind === "logo" ? DWELL_LOGO : DWELL_EVENT;
    const id = setTimeout(() => setActive((a) => (a + 1) % slots.length), dwell);
    return () => clearTimeout(id);
  }, [active, slots]);

  const selected = active < slots.length ? active : 0;
  const renderSlot = (s: Slot, isActive: boolean) => {
    if (s.kind === "logo") {
      return (
        <button type="button" tabIndex={isActive ? 0 : -1} aria-label="Mahābhāva Dhāma" onClick={onHome}
          style={{ display: "flex", alignItems: "center", justifyContent: "center", height: "100%", width: "100%", padding: 0, background: "none", border: "none", cursor: "pointer", WebkitTapHighlightColor: "transparent" }}>
          <span style={WORDMARK_STYLE}>MAHĀBHĀVA DHĀMA</span>
        </button>
      );
    }
    const whenLabel = s.when === "tomorrow" ? "Завтра" : "Сегодня";
    return (
      <button type="button" tabIndex={isActive ? 0 : -1} aria-label={`${whenLabel} · ${s.typeWord}: ${s.name}`}
        onClick={() => { setSeen((prev) => markSeen(prev, s.seenKey)); onOpenPath(s.path); }}
        style={{ display: "flex", flexDirection: "column", alignItems: "stretch", justifyContent: "center", gap: 3, height: "100%", width: "100%", padding: "0 4px", background: "none", border: "none", cursor: "pointer", WebkitTapHighlightColor: "transparent", overflow: "hidden" }}>
        <span style={{ fontFamily: "var(--font-display)", fontSize: "7px", fontWeight: 600, letterSpacing: "0.2em", textTransform: "uppercase", color: "var(--color-label-2)", lineHeight: 1, textAlign: "center", marginRight: "-0.2em", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
          {whenLabel} · {s.typeWord}
        </span>
        <NameMarquee text={s.name} active={isActive} />
      </button>
    );
  };

  // один слот (только логотип) — без стопки и таймеров, просто логотип
  if (slots.length <= 1) {
    return <div style={{ position: "relative", width: "min(58vw, 244px)", height: 44 }}>{renderSlot({ kind: "logo" }, true)}</div>;
  }

  return (
    <div style={{ position: "relative", width: "min(58vw, 244px)", height: 44 }}>
      <style dangerouslySetInnerHTML={{ __html: MARQUEE_CSS }} />
      {slots.map((s, i) => (
        <div key={i} aria-hidden={i !== selected}
          style={{
            position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center",
            opacity: i === selected ? 1 : 0,
            transform: i === selected ? "translateY(0)" : "translateY(3px)",
            transition: reduced.current ? "none" : `opacity ${FADE_MS}ms cubic-bezier(.4,0,.2,1), transform ${FADE_MS}ms cubic-bezier(.4,0,.2,1)`,
            pointerEvents: i === selected ? "auto" : "none",
          }}>
          {renderSlot(s, i === selected)}
        </div>
      ))}
    </div>
  );
}


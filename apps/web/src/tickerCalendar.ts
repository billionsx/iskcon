import { civilDayInZone, exactEkadashiPath, validCivilDate, type PublicCalendarCity } from "./exactEkadashi";

/** Civil labels only; no recalculation of the source calendar. */
export function tickerClock(city: PublicCalendarCity, now: Date): { day: string; tomorrow: string; hour: number } | null {
  const day = civilDayInZone(city.tz, now);
  if (!day || !city.tz) return null;
  try {
    const hour = Number(new Intl.DateTimeFormat("en-CA", {
      timeZone: city.tz, hour: "2-digit", hourCycle: "h23",
    }).formatToParts(now).find(p => p.type === "hour")?.value);
    const d = new Date(day + "T00:00:00Z");
    if (!Number.isInteger(hour) || hour < 0 || hour > 23) return null;
    d.setUTCDate(d.getUTCDate() + 1);
    return { day, tomorrow: d.toISOString().slice(0, 10), hour };
  } catch { return null; }
}

export function tickerPublicCity(key: unknown, cities: readonly PublicCalendarCity[]): PublicCalendarCity | null {
  if (typeof key !== "string" || !key || key.startsWith("@") || key.length > 160) return null;
  const rows = cities.filter(city => city.key === key);
  return rows.length === 1 ? rows[0] : null;
}

export type TickerEvent = { date: string; title: string; type: string };
export type TickerResponse = { city: PublicCalendarCity; events: TickerEvent[] };

export function tickerResponse(value: unknown, city: PublicCalendarCity): TickerResponse | null {
  if (!value || typeof value !== "object") return null;
  const j = value as { loc?: unknown; events?: unknown };
  if (j.loc !== city.key || !Array.isArray(j.events)) return null;
  const events = j.events.filter((e): e is TickerEvent =>
    !!e && typeof e === "object" && validCivilDate(e.date) &&
    typeof e.title === "string" && typeof e.type === "string");
  return { city, events };
}

export function tickerEventPath(event: TickerEvent, row: TickerResponse): string | null {
  if (!validCivilDate(event.date)) return null;
  if (event.type !== "ekadasi") return "/calendar/" + event.date;
  if (row.events.filter(e => e.type === "ekadasi" && e.date === event.date).length !== 1) return null;
  return exactEkadashiPath(event.date, row.city.key, [row.city]);
}


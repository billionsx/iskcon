/** Exact calendar-event address: no geographic coordinates or next-event substitution. */
export type PublicCalendarCity = { key: string; ru: string; tz?: string | null };
export type ExactEkadashi = { date: string; city: string };
export type EkadashiRoute = { kind: "next" } | { kind: "invalid" } | ({ kind: "exact" } & ExactEkadashi);
export type ExactCalEvent = { date: string; title: string; type: string };

export function validCivilDate(value: unknown): value is string {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value) || value.startsWith("0000-")) return false;
  const d = new Date(value + "T00:00:00Z");
  return Number.isFinite(d.getTime()) && d.toISOString().slice(0, 10) === value;
}
function knownCity(key: string, cities: readonly PublicCalendarCity[]): PublicCalendarCity | null {
  // The URL can name a public catalogue entry, never a raw coordinate-only key.
  if (!key || key.startsWith("@") || key.length > 160) return null;
  const rows = cities.filter(c => c.key === key);
  return rows.length === 1 ? rows[0] : null;
}
export function exactEkadashiPath(date: string, key: string, cities: readonly PublicCalendarCity[]): string | null {
  if (!validCivilDate(date) || !knownCity(key, cities)) return null;
  return "/ekadashi?" + new URLSearchParams({ date, city: key }).toString();
}
export function parseEkadashiSearch(search: string, cities: readonly PublicCalendarCity[]): EkadashiRoute {
  const p = new URLSearchParams(search), dates = p.getAll("date"), keys = p.getAll("city");
  if (dates.length === 0 && keys.length === 0) return {kind:"next"};
  if (dates.length !== 1 || keys.length !== 1 || !validCivilDate(dates[0]) || !knownCity(keys[0], cities)) return {kind:"invalid"};
  return {kind:"exact",date:dates[0],city:keys[0]};
}
export function civilDayInZone(iana: string | null | undefined, now: Date): string | null {
  if (!iana || iana.startsWith("@")) return null;
  try {
    const p = new Intl.DateTimeFormat("en-CA", {timeZone:iana,year:"numeric",month:"2-digit",day:"2-digit"}).formatToParts(now);
    const get = (k:string) => p.find(x => x.type === k)?.value;
    const iso = [get("year"),get("month"),get("day")].join("-");
    return validCivilDate(iso) ? iso : null;
  } catch { return null; }
}
export function civilDayDifference(a: string, b: string): number | null {
  return validCivilDate(a) && validCivilDate(b) ? Math.round((Date.parse(a + "T00:00:00Z") - Date.parse(b + "T00:00:00Z")) / 86400000) : null;
}
export function selectExactEkadashi(events: readonly ExactCalEvent[], date: string): {event: ExactCalEvent; parana: ExactCalEvent | null} | null {
  if (!validCivilDate(date)) return null;
  const matches = events.filter(e => e.type === "ekadasi" && e.date === date);
  if (matches.length !== 1) return null;
  const paran = events.filter(e => { const n = civilDayDifference(e.date,date); return e.type === "parana" && n !== null && n >= 1 && n <= 2; });
  return {event:matches[0],parana:paran.length===1 ? paran[0] : null};
}


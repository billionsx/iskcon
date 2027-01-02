// The global search and the calendar city picker use the same static catalogue.
interface LocationCity { ru: string; key: string; lat?: number | null; lng?: number | null; tz?: string | null }
export interface LocationCountry { country: string; cities: LocationCity[] }
let pending: Promise<LocationCountry[]> | null = null;

/** Share the in-flight request and successful result for this page lifetime.
 *  A failed request is not a permanent empty catalogue: later openings can retry. */
export function loadCalendarLocations(): Promise<LocationCountry[]> {
  if (!pending) {
    pending = fetch("/data/vaisnava-locations.json")
      .then((r) => { if (!r.ok) throw new Error("locations unavailable"); return r.json(); })
      .then((j) => {
        if (!Array.isArray(j?.countries) || !j.countries.every((c: unknown) => {
          if (!c || typeof c !== "object") return false;
          const row = c as { country?: unknown; cities?: unknown };
          return typeof row.country === "string" && Array.isArray(row.cities) && row.cities.every((x: unknown) => {
            if (!x || typeof x !== "object") return false;
            const city = x as { ru?: unknown; key?: unknown };
            return typeof city.ru === "string" && typeof city.key === "string" && city.ru.length > 0 && city.key.length > 0;
          });
        })) throw new Error("invalid locations catalogue");
        return j.countries as LocationCountry[];
      })
      .catch((e) => { pending = null; throw e; });
  }
  return pending;
}

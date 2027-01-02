/** Coverage is independently declared by the calendar source, never inferred from span/events. */
export type CalendarCoverage = { from: string; to: string };

function monthLength(year: number, month: number): number {
  const feb = year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0) ? 29 : 28;
  return [31, feb, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][month - 1] ?? 0;
}

export function isCalendarDate(value: unknown): value is string {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [y, m, d] = value.split("-").map(Number);
  return y >= 1 && m >= 1 && m <= 12 && d >= 1 && d <= monthLength(y, m);
}

export function parseCalendarCoverage(value: unknown): CalendarCoverage | null {
  if (!value || typeof value !== "object") return null;
  const v = value as Record<string, unknown>;
  if (!isCalendarDate(v.from) || !isCalendarDate(v.to) || v.from > v.to) return null;
  return { from: v.from, to: v.to };
}

export function monthCoverageInterval(ym: string): CalendarCoverage | null {
  if (!/^\d{4}-\d{2}$/.test(ym)) return null;
  const [y, m] = ym.split("-").map(Number), from = ym + "-01";
  if (!isCalendarDate(from)) return null;
  return { from, to: ym + "-" + String(monthLength(y, m)).padStart(2, "0") };
}

export function coverageContains(coverage: CalendarCoverage | null, interval: CalendarCoverage | null): boolean {
  return !!coverage && !!interval && interval.from <= interval.to && coverage.from <= interval.from && interval.to <= coverage.to;
}

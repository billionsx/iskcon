/** Import-only contract regression: bun apps/web/src/calendarCoverage.test.ts */
import { coverageContains, isCalendarDate, monthCoverageInterval, parseCalendarCoverage } from "./calendarCoverage";

let passed = 0;
function check(got: unknown, expected: unknown) {
  if (got !== expected) throw new Error(`Expected ${String(expected)}, got ${String(got)}`);
  passed++;
}
const dates: [unknown, boolean][] = [
  [null, false], [{}, false], ["2027-01-01", true], ["2027-02-29", false],
  ["2028-02-29", true], ["2100-02-29", false], ["2000-02-29", true],
  ["2027-04-31", false], ["2027-02-00", false], ["2027-13-01", false],
  ["0000-01-01", false], ["2027-1-01", false], ["2027-01-01T00:00Z", false],
];
for (const [value, expected] of dates) check(isCalendarDate(value), expected);
for (const value of [
  null, undefined, {}, { span: { from: "2027-01-01", to: "2027-12-31" } },
  { from: "2027-02-30", to: "2027-12-31" }, { from: "2027-12-31", to: "2027-01-01" },
  { from: "2027-01-01", to: "2027-13-01" },
]) check(parseCalendarCoverage(value), null);
const c = parseCalendarCoverage({ from: "2027-02-01", to: "2027-03-15" });
const intervals: [ReturnType<typeof monthCoverageInterval>, boolean][] = [
  [monthCoverageInterval("2027-02"), true], [monthCoverageInterval("2027-03"), false],
  [monthCoverageInterval("2027-01"), false], [monthCoverageInterval("2027-13"), false],
  [{ from: "2027-03-15", to: "2027-03-15" }, true],
  [{ from: "2027-03-16", to: "2027-03-16" }, false],
  [{ from: "2027-03-16", to: "2027-03-15" }, false],
  [{ from: "2027-02-01", to: "2027-02-01" }, true], [null, false],
];
for (const [interval, expected] of intervals) check(coverageContains(c, interval), expected);
check(monthCoverageInterval("2028-02")?.to, "2028-02-29");
check(monthCoverageInterval("2100-02")?.to, "2100-02-28");
console.log(`Calendar coverage: ${passed} passed`);

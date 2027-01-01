"""Offline check of the vendored engine, not an installed pip package.

python3 scripts/gcal/check_mahadvadasi.py /path/to/ics [--history]
Use the original file names from https://www.vaisnavacalendar.info/calendar-file-downloads/ics-ical-calendar-files-2026
and the corresponding 2027 index. No downloads or writes to city files.
--history compares changed dates with available historical VCRS exports from
https://www.vaisnavacalendar.info/ICS/{year}/{city}-a{year}-ICS.ics
Keep original, URL-decoded file names. City is inferred from the file name;
date-only events do not certify a time zone or the original GCAL calculation.
"""

import argparse
from collections import Counter, defaultdict
import json
import re
import shutil
import sys
from datetime import date, timedelta
from pathlib import Path
from tempfile import TemporaryDirectory

ROOT = Path(__file__).resolve().parents[2]
SRC = ROOT / "apps/gcal/src"
DATA = ROOT / "apps/web/public/data"
CITIES = {
    "mayapur-india": "Mayapur [India]",
    "vrindavan-india": "Vrindavan [India]",
    "moscow-ru": "Moskva [Russia]",
    "london-united-kingdom": "London [United Kingdom]",
    "new-york-city-united-states-of-america": "New York City [United States of America]",
    "sao-paulo-brazil": "Sao Paulo [Brazil]",
    "sydney-australia": "Sydney [Australia]",
    "durban-south-africa": "Durban [South Africa]",
}
FAST = re.compile(r"^Fasting for .+ Ekadasi\b", re.I)


def calendar_events(path):
    raw = re.sub(r"\n[ \t]", "", path.read_text(encoding="utf-8-sig"))
    if (not raw.startswith("BEGIN:VCALENDAR\n") or not raw.rstrip().endswith("END:VCALENDAR")
            or raw.count("BEGIN:VEVENT") != raw.count("END:VEVENT")):
        raise ValueError(f"{path}: not a complete calendar")
    events = defaultdict(list)
    for block in raw.split("BEGIN:VEVENT\n")[1:]:
        fields = dict(line.partition(":")[::2] for line in block.split("END:VEVENT")[0].splitlines())
        d = fields["DTSTART;VALUE=DATE"]
        day = date(int(d[:4]), int(d[4:6]), int(d[6:])).isoformat()
        events[day].append(fields["SUMMARY"])
    if len(fasts(events)) < 20:
        raise ValueError(f"{path}: inadequate coverage")
    return events


def reference(folder, city, year):
    path = folder / f"{city}-a{year}-ICS.ics"
    events = calendar_events(path)
    days = [d for d in events for event in events[d] if FAST.match(event)]
    if (len(days) != {2026: 24, 2027: 25}[year] or len(set(days)) != len(days)
            or any(not d.startswith(str(year)) for d in days)):
        raise ValueError(f"{path}: incomplete or duplicate fast days")
    return set(days)


def read_json(path):
    return json.loads(path.read_text(encoding="utf-8"))


def fasts(days):
    return {d for d, events in days.items() if any(FAST.match(t) for t in events)}


def archive_fasts(slug):
    old = read_json(DATA / "gcal-past" / f"{slug}.json")
    start = date.fromisoformat(old["from"])
    return {(start + timedelta(days=int(offset, 36))).isoformat()
            for offset, index in (entry.split(".") for entry in old["e"].split())
            if FAST.match(old["t"][int(index, 36)])}


def calculate(engine, city, start, span):
    loc = city["location"]
    zone = loc.get("tz", "Europe/Moscow" if city["slug"] == "moscow-ru" else None)
    tz = "Asia/Calcutta" if zone == "Asia/Kolkata" else zone
    full = next(t for t in engine.GetTimeZones() if t.endswith(" " + tz))
    place = engine.GCLocation(data={"latitude": loc["lat"], "longitude": loc["lng"],
                                    "name": loc["name"], "tzname": full})
    cal = engine.TCalendar()
    cal.CalculateCalendar(place, engine.GCGregorianDate(text=f"1 jan {start}"), span)
    days = {}
    for raw in cal.days_iter():
        day = dict(raw)
        key = "{year:04d}-{month:02d}-{day:02d}".format(**day["date"])
        days[key] = [event["text"].strip() for event in day.get("events") or []]
    if len(days) != span:
        raise ValueError("incomplete calculation")
    return days


def audit(args, engine):
    errors = 0
    for slug, name in CITIES.items():
        expected = reference(args.folder, name, 2026) | reference(args.folder, name, 2027)
        city = read_json(DATA / "gcal" / f"{slug}.json")
        days = calculate(engine, city, 2026, 765)
        actual = {d for d in fasts(days) if d < "2028-01-01"}
        print(slug, len(actual & expected), "/", len(expected), "missing", sorted(expected - actual),
              "extra", sorted(actual - expected), flush=True)
        errors += actual != expected
        if slug == "mayapur-india":
            # https://srimayapurdhama.com/festivals/2026-2027/ (March to March)
            local = {e["date"] for e in read_json(DATA / "vaisnava-calendar.json")["events"]
                     if FAST.match(e["orig"]) and "2026-03-01" <= e["date"] <= "2027-03-22"}
            window = {d for d in actual if "2026-03-01" <= d <= "2027-03-22"}
            print("Mayapur March–March", len(window & local), "/ 26")
            errors += window != local or len(local) != 26
    if errors:
        raise SystemExit("Modern parity failed")
    if args.history:
        history(engine, args.folder)


def event_key(text):
    text = text.strip().casefold()
    if FAST.match(text):
        return "ekadasi fast"  # compare dates, report spelling differences separately
    return "break fast" if text.startswith("break fast") else text


def break_times(events):
    return [re.findall(r"\b[0-9]{1,2}:[0-9]{2}\b", e) for e in events if event_key(e) == "break fast"]


def historical_sources(folder, city):
    # Some exports span two Gaura years. Use event dates, never the year on the file.
    for year in range(2014, 2026):
        path = folder / f"{city}-a{year}-ICS.ics"
        if path.exists():
            events = calendar_events(path)
            yield year, min(events), max(events), events


def compare_day(day, before, after, sources):
    # Compare only *changed* events; unrelated legacy differences are not evidence.
    left, right = (set(map(event_key, events)) for events in (before, after))
    delta = left ^ right
    by_year = {}
    clocks = {}
    names = {}
    for year, first, last, events in sources:
        if first <= day <= last:
            rows = events.get(day, [])
            by_year[year] = sorted(set(map(event_key, rows)) & delta)
            if "ekadasi fast" in delta:
                names[year] = [s for s in rows if FAST.match(s)]
            if "break fast" in delta:
                clocks[year] = break_times(rows)
    answers = {tuple(values) for values in by_year.values()}
    if not answers:
        match = "unverified"
    elif len(answers) > 1:
        match = "conflict"
    elif delta and set(next(iter(answers))) == right - left:
        match = "after"
    elif delta and set(next(iter(answers))) == left - right:
        match = "before"
    else:
        match = "neither"
    expected = [s for s in after if FAST.match(s)]
    return {"match": match, "sources": by_year, "times": clocks, "names": names,
            "name_mismatch": any(values != expected for values in names.values()),
            "time_mismatch": any(times != break_times(after) for times in clocks.values())}


def history(engine, folder):
    # Restore only the old sentinel comparison for the control in a temporary copy.
    # Import in a separate package: do not share mutable engine state across versions.
    legacy = Path(engine.__file__).parent.with_name("legacy")
    shutil.copytree(Path(engine.__file__).parent, legacy, ignore=shutil.ignore_patterns("__pycache__"))
    file = legacy / "TCalendar.py"
    source = file.read_text()
    if source.count("nMahaType != EV_NULL") != 1:
        raise ValueError("control comparison not uniquely identifiable")
    file.write_text(source.replace("nMahaType != EV_NULL", "nMahaType!=0"))
    import legacy as old_engine
    results = Counter()
    for slug in CITIES:
        city = read_json(DATA / "gcal" / f"{slug}.json")
        before = calculate(old_engine, city, 2016, 3653)
        after = calculate(engine, city, 2016, 3653)
        if archive_fasts(slug) != fasts(before):
            raise ValueError(f"{slug}: old fast dates differ from local archive")
        sources = list(historical_sources(folder, CITIES[slug]))
        for day in sorted(before):
            if before[day] != after[day]:
                evidence = compare_day(day, before[day], after[day], sources)
                results[evidence["match"]] += 1
                results["overlap"] += len(evidence["sources"]) > 1
                results["time_mismatch"] += evidence["time_mismatch"]
                results["name_mismatch"] += evidence["name_mismatch"]
                print(json.dumps({"city": slug, "day": day, "before": before[day],
                                  "after": after[day], **evidence}, ensure_ascii=False))
    print("Changed city-days:", dict(results))
    if any(v for k, v in results.items() if k not in ("after", "overlap")):
        raise SystemExit("Historical discrepancies or gaps; do not extend the calendar")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("folder", type=Path)
    parser.add_argument("--history", action="store_true")
    options = parser.parse_args()
    sys.path.insert(0, str(SRC))
    from res_data import RES
    with TemporaryDirectory() as tmp:
        package = Path(tmp) / "gaurabda"
        shutil.copytree(SRC / "gaurabda", package, ignore=shutil.ignore_patterns("__pycache__"))
        resources = package / "res"
        resources.mkdir(exist_ok=True)
        for filename, content in RES.items():
            (resources / filename).write_text(content, encoding="utf-8")
        sys.path.insert(0, tmp)
        import gaurabda
        audit(options, gaurabda)

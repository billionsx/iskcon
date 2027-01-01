"""Offline check of the vendored engine, not an installed pip package.

python3 scripts/gcal/check_mahadvadasi.py /path/to/ics [--history]
Use the original file names from https://www.vaisnavacalendar.info/calendar-file-downloads/ics-ical-calendar-files-2026
and the corresponding 2027 index. No downloads or writes to city files.
--history additionally prints every changed day, NOT an independent validation.
"""

import argparse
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


def reference(folder, city, year):
    path = folder / f"{city}-a{year}-ICS.ics"
    raw = path.read_text(encoding="utf-8-sig").replace("\n ", "").replace("\n\t", "")
    if not raw.startswith("BEGIN:VCALENDAR\n") or not raw.rstrip().endswith("END:VCALENDAR"):
        raise ValueError(f"{path}: not a complete calendar")
    days = []
    for block in raw.split("BEGIN:VEVENT\n")[1:]:
        fields = dict(line.partition(":")[::2] for line in block.split("END:VEVENT")[0].splitlines())
        if FAST.match(fields["SUMMARY"]):
            day = fields["DTSTART;VALUE=DATE"]
            days.append(date(int(day[:4]), int(day[4:6]), int(day[6:])).isoformat())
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
        history(engine)


def history(engine):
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
    changed = 0
    for slug in CITIES:
        city = read_json(DATA / "gcal" / f"{slug}.json")
        before = calculate(old_engine, city, 2016, 3653)
        after = calculate(engine, city, 2016, 3653)
        if archive_fasts(slug) != fasts(before):
            raise ValueError(f"{slug}: old fast dates differ from local archive")
        for day in sorted(before):
            if before[day] != after[day]:
                changed += 1
                print(json.dumps({"city": slug, "day": day, "before": before[day],
                                  "after": after[day], "external": "unverified"}, ensure_ascii=False))
    print("Changed city-days:", changed)
    if changed:
        raise SystemExit("External historical references required; do not extend the calendar")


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

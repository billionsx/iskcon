"""Local evidence audit; no network or writes. Run from any directory.

Examines exact event keys, not the correctness of the astronomical calculation.
Missing dates are not inferred. Roster IDs are not guessed from names.
"""
import argparse
from collections import Counter
from datetime import date
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
PERSONS = ROOT / "apps/web/src/dhama/persons"
DATA = ROOT / "apps/web/public/data"
ROSTER = ROOT / "docs/data/dhama/original-extras.json"


def read(path):
    return json.loads(path.read_text(encoding="utf-8"))


def localized(value):
    return isinstance(value, dict) and all(
        isinstance(value.get(lang), str) and value[lang].strip() for lang in ("ru", "en")
    )


def keys_by_year(events, key_name, wanted, years):
    counts = Counter()
    dates = {}
    for event in events:
        key = event.get(key_name)
        if key not in wanted:
            continue
        day = date.fromisoformat(event["date"])
        if day.year in years:
            counts[(key, day.year)] += 1
            dates.setdefault((key, day.year), []).append(day.isoformat())
    return counts, dates


def audit(all_cities=False):
    registry = {k: v for k, v in read(PERSONS / "days.json").items() if k != "_"}
    roster_rows = [i for group in read(ROSTER)["roster"] for i in group["items"]]
    roster_ids = {i["id"] for i in roster_rows if i.get("id")}
    pages = {p.parent.name for p in (PERSONS / "content").glob("*/story.json")}
    print("Roster rows / distinct IDs / without ID:", len(roster_rows), len(roster_ids),
          sum(not r.get("id") for r in roster_rows))
    print("Registry persons / landing persons:", len(registry), len(pages))
    print("Registry IDs outside roster:", sorted(set(registry) - roster_ids))
    print("Landing IDs outside registry:", sorted(pages - set(registry)))
    print("Roster IDs outside registry (exact only):", len(roster_ids - set(registry)))
    status = Counter()
    keys = {}
    for person, days in sorted(registry.items()):
        if set(days) != {"appearance", "disappearance"}:
            raise ValueError(f"{person}: malformed slots")
        for slot, row in days.items():
            status["slots"] += 1
            if row is None:
                status["unknown"] += 1
                print(person, slot, "unknown")
                continue
            key = row["event"]
            if not key or key in keys:
                raise ValueError(f"empty or duplicate event: {key}")
            keys[key] = person
            status["keys"] += 1
            status["tithi"] += localized(row.get("tithi"))
            status["source"] += localized(row.get("source"))
            print(person, slot, key, "tithi:", localized(row.get("tithi")),
                  "source:", localized(row.get("source")))
    print("Registry coverage:", dict(status))
    used = {}
    for page in sorted(pages):
        wanted = []
        for scene in read(PERSONS / "content" / page / "story.json"):
            own = scene.get("own") or {}
            for fact in own.get("facts") or []:
                day = fact.get("day")
                if day:
                    wanted.append(own.get("event") if day is True else day)
        expected = {key for key, person in keys.items() if person == page}
        used[page] = set(wanted)
        print("Landing", page, "missing keys", sorted(expected - set(wanted)),
              "extra keys", sorted(set(wanted) - expected))
    print("Calendar keys used in landing scenes:", len(set().union(*used.values()) & keys.keys()))
    years = {2026, 2027}
    reference = read(DATA / "vaisnava-calendar.json")["events"]
    mayapur = read(DATA / "gcal/mayapur-india.json")["events"]
    _, a = keys_by_year(reference, "orig", keys, years)
    counts, b = keys_by_year(mayapur, "summary", keys, years)
    pairs = {(key, year) for key in keys for year in years}
    print("Mayapur calendar equality (local files only):",
          sum(a.get(pair) == b.get(pair) and counts[pair] == 1 for pair in pairs), "/", len(pairs))
    sample = ["mayapur-india", "vrindavan-india", "moscow-ru", "london-united-kingdom",
              "new-york-city-united-states-of-america", "sao-paulo-brazil",
              "sydney-australia", "durban-south-africa"]
    paths = sorted((DATA / "gcal").glob("*.json")) if all_cities else [
        DATA / "gcal" / f"{city}.json" for city in sample
    ]
    total = Counter()
    for path in paths:
        counts, dates = keys_by_year(read(path)["events"], "summary", keys, years)
        missing = sorted(pair for pair in pairs if not counts[pair])
        repeated = sorted(pair for pair in pairs if counts[pair] > 1)
        total["cities"] += 1
        total["missing"] += len(missing)
        total["repeated"] += len(repeated)
        total["different_from_mayapur"] += sum(
            dates.get(pair) != b.get(pair) for pair in pairs if counts[pair] == 1
        )
        total["complete_city"] += not missing and not repeated
        if missing or repeated or not all_cities:
            print(path.stem, "missing:", missing, "repeated:", repeated)
    print("City-year-key coverage:", dict(total))
    print("Different dates from Mayapur are not faults; local dates can differ by city.")
    print("No external verification of dates, tithi, source authority or entity aliases.")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--all-cities", action="store_true")
    audit(parser.parse_args().all_cities)

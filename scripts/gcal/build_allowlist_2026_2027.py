#!/usr/bin/env python3
"""Build the approved 2026–2027 city allowlist, never the calendar itself.

Source of truth: public/data/vaisnava-locations.json (the approved 272 rows,
in source order). Copy key/lat/lng/tz verbatim, including compound zone values.
Compare each row with its *exact* existing GCal file before any write.
Default is read-only; --write creates only scripts/gcal/allowlist-2026-2027.json.
This list is not proof of a recalculation, engine support, or event coverage.
"""
from __future__ import annotations

import argparse
import json
import math
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
SOURCE = Path("apps/web/public/data/vaisnava-locations.json")
FEEDS = Path("apps/web/public/data/gcal")
OUTPUT = Path("scripts/gcal/allowlist-2026-2027.json")
FIELDS = ("key", "lat", "lng", "tz")
APPROVED_COUNT = 272


def slug(key: str) -> str:
    """The same ASCII slug rules as workerCalendar.ts: citySlug()."""
    return re.sub(r"[^a-z0-9]+", "-", key.lower()).strip("-")


def numeric(value, low, high):
    return (
        isinstance(value, (int, float))
        and not isinstance(value, bool)
        and math.isfinite(value)
        and low <= value <= high
    )


def read_rows(path: Path, expected_count: int = APPROVED_COUNT) -> list[dict]:
    data = json.loads(path.read_text(encoding="utf-8"))
    countries = data["countries"]
    if not isinstance(countries, list):
        raise ValueError("countries must be a list")
    rows = []
    keys, slugs = set(), set()
    for group in countries:
        if not isinstance(group, dict) or not isinstance(group.get("cities"), list):
            raise ValueError("invalid city group")
        for city in group["cities"]:
            if not isinstance(city, dict) or not all(field in city for field in FIELDS):
                raise ValueError("missing approved city field")
            row = {field: city[field] for field in FIELDS}
            key, lat, lng, tz = (row[field] for field in FIELDS)
            if (
                not isinstance(key, str)
                or not key.strip()
                or key.startswith("@")
                or not slug(key)
                or not isinstance(tz, str)
                or not tz.strip()
                or not numeric(lat, -90, 90)
                or not numeric(lng, -180, 180)
            ):
                raise ValueError(f"invalid approved city: {key!r}")
            if key in keys or slug(key) in slugs:
                raise ValueError(f"duplicate key or slug: {key!r}")
            keys.add(key)
            slugs.add(slug(key))
            rows.append(row)
    if len(rows) != expected_count:
        raise ValueError(f"expected {expected_count} approved cities; got {len(rows)}")
    return rows


def compare_feeds(rows: list[dict], directory: Path) -> list[dict]:
    """Exact key/slug and source metadata; no reading other cities' events."""
    differences = []
    for row in rows:
        key, name = row["key"], slug(row["key"])
        file = directory / (name + ".json")
        try:
            feed = json.loads(file.read_text(encoding="utf-8"))
        except (OSError, ValueError) as exc:
            differences.append({"key": key, "slug": name, "bad_feed": type(exc).__name__})
            continue
        if not isinstance(feed, dict):
            differences.append({"key": key, "slug": name, "bad_feed": "not an object"})
            continue
        loc = feed.get("location")
        if not isinstance(loc, dict):
            loc = {}
        expected = {"key": key, "slug": name, **{k: row[k] for k in FIELDS[1:]}}
        actual = {"key": feed.get("key"), "slug": feed.get("slug"), **{k: loc.get(k) for k in FIELDS[1:]}}
        for field in expected:
            # bool is an integer in Python, but not a coordinate in this contract.
            value = actual[field]
            if value != expected[field] or (field in ("lat", "lng") and isinstance(value, bool)):
                differences.append({"key": key, "slug": name, "field": field,
                                    "source": expected[field], "feed": value})
    return differences


def render(rows: list[dict]) -> str:
    return json.dumps(rows, ensure_ascii=False, indent=2, allow_nan=False) + "\n"


def main(argv=None, *, root: Path = ROOT, expected_count: int = APPROVED_COUNT) -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--write", action="store_true", help="write only the approved allowlist after a clean comparison")
    parser.add_argument("--check", action="store_true", help="also verify the committed allowlist is byte-for-byte generated")
    args = parser.parse_args(argv)
    if args.write and args.check:
        parser.error("--write and --check are mutually exclusive")
    try:
        rows = read_rows(root / SOURCE, expected_count)
        differences = compare_feeds(rows, root / FEEDS)
        print(f"approved: {len(rows)}; differences: {len(differences)}")
        for diff in differences:
            print(json.dumps(diff, ensure_ascii=False))
        if differences:
            return 1
        content = render(rows)
        output = root / OUTPUT
        if args.write:
            output.write_text(content, encoding="utf-8")
        if args.check and output.read_text(encoding="utf-8") != content:
            print("allowlist does not match the source", file=sys.stderr)
            return 1
    except (OSError, KeyError, TypeError, ValueError) as exc:
        print(str(exc), file=sys.stderr)
        return 1
    return 0


if __name__ == "__main__":
    raise SystemExit(main())


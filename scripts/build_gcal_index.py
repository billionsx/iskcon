#!/usr/bin/env python3
"""
Build /data/gcal-index.json — a compact [{slug, lat, lng}] for nearest-feed lookup.

Coordinates come only from the actual gcal/<slug>.json. The legacy second
argument is accepted for callers but never read: external city-name collisions
must not put a feed at a different location.

Usage: python3 scripts/build_gcal_index.py <web_data_dir> [gaurabda_root] [--check-existing]
"""
import argparse
import json
import math
import os
from pathlib import Path
import re
import tempfile

MAX_DISTANCE_KM = 5.0


def slug(s: str) -> str:
    return re.sub(r"[^a-z0-9]+", "-", s.lower()).strip("-")


def read_json(path):
    with path.open(encoding="utf-8") as fh:
        return json.load(fh)


def coords(row, label):
    if not isinstance(row, dict):
        raise ValueError(f"{label}: missing coordinates")
    lat, lng = row.get("lat"), row.get("lng")
    if (type(lat) not in (int, float) or type(lng) not in (int, float)
            or not -90 <= lat <= 90 or not -180 <= lng <= 180
            or not math.isfinite(lat) or not math.isfinite(lng)):
        raise ValueError(f"{label}: invalid coordinates")
    return lat, lng


def hav_km(a, b):
    la, lo, lb, lob = map(math.radians, (*a, *b))
    s = math.sin((lb - la) / 2) ** 2 + math.cos(la) * math.cos(lb) * math.sin((lob - lo) / 2) ** 2
    return 2 * 6371 * math.asin(math.sqrt(min(1.0, max(0.0, s))))


def feed_points(web):
    points = {}
    for file in sorted((web / "gcal").glob("*.json")):
        data = read_json(file)
        if not isinstance(data, dict) or data.get("slug") != file.stem or slug(file.stem) != file.stem:
            raise ValueError(f"{file.name}: feed slug does not match filename")
        points[file.stem] = coords(data.get("location"), file.name)
    if not points:
        raise ValueError("No city feeds; refusing to write an empty index")
    return points


def index_order(web, points):
    path = web / "gcal-index.json"
    order = []
    if path.exists():
        existing = read_json(path)
        if not isinstance(existing, list):
            raise ValueError("Existing index is not a list")
        seen = set()
        for row in existing:
            key = row.get("slug") if isinstance(row, dict) else None
            if not isinstance(key, str) or not key or key in seen:
                raise ValueError("Existing index has an invalid or duplicate slug")
            seen.add(key)
            if key in points:
                order.append(key)
    # On a fresh index, curated cities keep their old priority for equal-distance
    # ties. Only their identifiers are used, never their coordinates.
    if not order:
        curated = web / "vaisnava-locations.json"
        if curated.exists():
            for group in read_json(curated).get("countries", []):
                for city in group.get("cities", []):
                    key = slug(city["key"]) if isinstance(city.get("key"), str) else ""
                    if key in points:
                        order.append(key)
    return list(dict.fromkeys([*order, *sorted(points)]))


def build_index(web, points):
    return [{"slug": key, "lat": points[key][0], "lng": points[key][1]}
            for key in index_order(web, points)]


def validate_index(index, points, *, exact=False):
    if not isinstance(index, list):
        raise ValueError("Index is not a list")
    seen = set()
    problems = []
    minor = []
    for row in index:
        key = row.get("slug") if isinstance(row, dict) else None
        if not isinstance(key, str) or key in seen or key not in points:
            problems.append(f"{key!r}: invalid, duplicate or missing feed slug")
            continue
        seen.add(key)
        try:
            point = coords(row, key)
        except ValueError as exc:
            problems.append(str(exc))
            continue
        actual = points[key]
        if point != actual:
            distance = hav_km(point, actual)
            msg = f"{key}: index {point} != feed {actual} ({distance:.3f} km)"
            if distance > MAX_DISTANCE_KM or exact:
                problems.append(msg)
            else:
                minor.append(msg)
    if seen != set(points):
        problems.append(f"Index does not cover {len(set(points) - seen)} feed slugs")
    return problems, minor


def write_index(web, index):
    output = web / "gcal-index.json"
    tmp = None
    try:
        with tempfile.NamedTemporaryFile(mode="wt", encoding="utf-8", dir=web, prefix=".gcal-index-", delete=False) as fh:
            tmp = Path(fh.name)
            json.dump(index, fh, separators=(",", ":"))
        os.chmod(tmp, output.stat().st_mode & 0o777 if output.exists() else 0o644)
        os.replace(tmp, output)
    finally:
        if tmp is not None and tmp.exists():
            tmp.unlink()


def main(argv=None):
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("web_data_dir", nargs="?", default="apps/web/public/data", type=Path)
    ap.add_argument("gaurabda_root", nargs="?", help="Legacy argument, ignored")
    ap.add_argument("--check-existing", action="store_true", help="Read-only audit; do not replace the index")
    args = ap.parse_args(argv)
    web = args.web_data_dir
    try:
        points = feed_points(web)
        index = read_json(web / "gcal-index.json") if args.check_existing else build_index(web, points)
        problems, minor = validate_index(index, points, exact=not args.check_existing)
        for issue in minor:
            print("WARN (≤5 km):", issue)
        for issue in problems:
            print("ERROR:", issue)
        if problems:
            return 1
        if not args.check_existing:
            write_index(web, index)
        print(f"index entries: {len(index)} (feeds on disk: {len(points)}); minor differences: {len(minor)}")
        return 0
    except (OSError, ValueError, TypeError, KeyError) as exc:
        print("ERROR:", exc)
        return 1


if __name__ == "__main__":
    raise SystemExit(main())

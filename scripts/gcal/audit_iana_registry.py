#!/usr/bin/env python3
"""Read-only IANA review registry from an exact local Git snapshot.

Outputs TSV to stdout; no timezone inference from city names or UTC offsets,
no network, no calendar calculation, and no source-file writes.
"""
import argparse
import collections
import csv
import json
import math
from pathlib import Path
import re
import subprocess
import sys
from zoneinfo import ZoneInfo, ZoneInfoNotFoundError


def run(repo, *args):
    return subprocess.check_output(["git", "-C", str(repo), *args])


def point(loc):
    lat, lng = loc.get("lat"), loc.get("lng")
    if type(lat) not in (int, float) or type(lng) not in (int, float):
        return None
    if not (math.isfinite(lat) and math.isfinite(lng) and -90 <= lat <= 90 and -180 <= lng <= 180):
        return None
    return lat, lng


def zone(value):
    if not isinstance(value, str):
        return None
    name = value.split(" ", 1)[-1] if " " in value else value
    if name.startswith("Etc/") or not re.fullmatch(r"[A-Za-z0-9_+-]+(?:/[A-Za-z0-9_+-]+)+", name):
        return None
    return name


def available(name):
    try:
        ZoneInfo(name)
        return True
    except ZoneInfoNotFoundError:
        return False


def summary(row):
    loc = row.get("location") or {}
    return {"point": point(loc), "loc_tz": loc.get("tz"), "top_tz": row.get("tz")}


def load_rows(repo, commit, path, proc):
    rows = {}
    for name in run(repo, "ls-tree", "-r", "--name-only", commit, path).decode().splitlines():
        if not name.endswith(".json"):
            continue
        proc.stdin.write((commit + ":" + name + "\n").encode())
        proc.stdin.flush()
        header = proc.stdout.readline().split()
        if len(header) != 3 or header[1] != b"blob":
            raise ValueError("Unexpected Git object for " + name)
        data = proc.stdout.read(int(header[2]))
        if proc.stdout.read(1) != b"\n":
            raise ValueError("Incomplete Git object for " + name)
        slug = Path(name).stem
        row = json.loads(data)
        if row.get("slug") != slug or slug in rows:
            raise ValueError("Duplicate or mismatched slug " + slug)
        rows[slug] = summary(row)
    return rows


def fmt_point(p):
    return ",".join(str(x) for x in p) if p else ""


def main():
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--repo", type=Path, default=Path(__file__).resolve().parents[2])
    ap.add_argument("--ref", required=True, help="Exact local Git commit/ref, never fetched")
    args = ap.parse_args()
    repo = args.repo
    commit = run(repo, "rev-parse", "--verify", args.ref + "^{commit}").decode().strip()
    prefix = "apps/web/public/data/"
    base = lambda path: json.loads(run(repo, "show", commit + ":" + prefix + path))
    proc = subprocess.Popen(["git", "-C", str(repo), "cat-file", "--batch"], stdin=subprocess.PIPE, stdout=subprocess.PIPE)
    try:
        live = load_rows(repo, commit, prefix + "gcal/", proc)
        past = load_rows(repo, commit, prefix + "gcal-past/", proc)
    finally:
        proc.stdin.close()
        if proc.wait():
            raise RuntimeError("git cat-file failed")
    index = {r["slug"]: point(r) for r in base("gcal-index.json")}
    curated = {}
    for group in base("vaisnava-locations.json")["countries"]:
        for r in group["cities"]:
            slug = re.sub(r"[^a-z0-9]+", "-", r["key"].lower()).strip("-")
            if slug in curated:
                raise ValueError("Duplicate curated slug " + slug)
            curated[slug] = {"point": point(r), "zone": zone(r.get("tz"))}
    if set(live) != set(past) or set(live) != set(index):
        raise ValueError("Live, archive and index slug sets differ")
    evidence = {}
    coordinate_ok = {}
    exact = collections.defaultdict(list)
    for slug, row in live.items():
        p = row["point"]
        a, c = past[slug], curated.get(slug)
        coordinate_ok[slug] = bool(p and p == a["point"] == index[slug] and (not c or c["point"] == p))
        named = {}
        for label, value in (("live.location", row["loc_tz"]), ("live.top", row["top_tz"]),
                             ("past.location", a["loc_tz"]), ("past.top", a["top_tz"])):
            # Only attach archive zone evidence to the identical point.
            z = zone(value) if not label.startswith("past") or a["point"] == p else None
            if z:
                named.setdefault(z, []).append(label)
        if c and c["point"] == p and c["zone"]:
            named.setdefault(c["zone"], []).append("curated")
        evidence[slug] = named
        if coordinate_ok[slug] and len(named) == 1 and available(next(iter(named))):
            exact[p].append((slug, next(iter(named))))
    output = csv.writer(sys.stdout, delimiter="\t", lineterminator="\n")
    output.writerow(["slug", "feed_lat_lng", "status", "observed_iana_not_approved", "evidence", "previous_tz", "different_index_lat_lng"])
    counts = collections.Counter()
    for slug, row in sorted(live.items()):
        p = row["point"]
        named = evidence[slug]
        raw = "|".join(dict.fromkeys(v for v in (row["loc_tz"], row["top_tz"]) if v))
        peers = sorted(exact.get(p, []))
        if not p:
            status = "unresolved_no_coordinates"
        elif not coordinate_ok[slug]:
            status = "unresolved_coordinate_conflict"
        elif named:
            status = ("observed_multiple_names_review" if len(named) > 1 else
                      "observed_named" if available(next(iter(named))) else "observed_named_unavailable_local_zoneinfo")
        elif len({z for _, z in peers}) == 1:
            status = "candidate_exact_point_review"
            for name, z in peers:
                named.setdefault(z, []).append("same-point:" + name)
        elif peers:
            status = "unresolved_multiple_exact_point_zones"
        else:
            status = "unresolved_no_zone_boundary_source"
        counts[status] += 1
        output.writerow([slug, fmt_point(p), status, "|".join(sorted(named)),
                         "|".join(z + ":" + ",".join(sorted(src)) for z, src in sorted(named.items())),
                         raw, fmt_point(index[slug]) if index[slug] != p else ""])
    print(commit, dict(sorted(counts.items())), file=sys.stderr)


if __name__ == "__main__":
    main()

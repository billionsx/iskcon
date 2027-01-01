"""Review metadata-only proposals; never modify the live or source catalogue.
Run with a complete checkout of foto-data:
    python3 apps/web/src/dhama/archive/photos/check_proposals.py ../foto-data
Each emitted proposal requires empty date/place and an exact registry code.
Skipped rows are reported to stderr, not emitted. Any skip makes exit nonzero.
"""
import argparse
import json
import re
import sys
from pathlib import Path


def read(path):
    return json.loads(path.read_text(encoding="utf-8"))


def collect(directory, manifest, proposals):
    catalogue = {}
    meta = read(directory / "photos.json")
    for file in sorted(directory.glob("photos-*.json")):
        for row in read(file):
            code, place, date, *_ = row.split()
            key = code.upper()
            if key in catalogue:
                raise ValueError(f"duplicate catalogue code: {key}")
            catalogue[key] = (meta["places"][int(place)], meta["dates"][int(date)])
    have = set()
    for item in manifest:
        key = item["key"].upper()
        if Path(item["file"]).stem.upper() != key or key in have:
            raise ValueError(f"invalid registry code: {key}")
        have.add(key)
    seen = set()
    accepted, skipped = [], []
    for row in proposals:
        code = row["code"]
        match = re.fullmatch(r"CT(\d{2})-(\d{3})", code)
        if not match or code in seen:
            raise ValueError(f"invalid or duplicate proposal: {code}")
        seen.add(code)
        start, end = row["range"]
        if (not start <= int(match[2]) <= end
                or row["place"] not in meta["places"] or not row["place"]
                or not re.fullmatch(r"19[67]\d", row["year"])
                or row["year"] not in meta["dates"]
                or row["source"] != "https://yoga.krishna.com/sp/_index.pdf#page=1"
                or not isinstance(row["printedRow"], int)
                or row["printedRow"] <= 3):
            raise ValueError(f"invalid proposal evidence: {code}")
        if code not in catalogue:
            skipped.append((code, "missing catalogue code"))
        elif catalogue[code] != ("", ""):
            skipped.append((code, "place or date already set; no replacement"))
        elif code not in have:
            skipped.append((code, "no matching registry entry"))
        else:
            accepted.append(row)
    return accepted, skipped


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("foto_data", type=Path)
    args = parser.parse_args()
    root = Path(__file__).resolve().parent
    accepted, skipped = collect(root.parent.parent / "persons/content/prabhupada",
                                read(args.foto_data / "have.json"),
                                read(root / "proposals.json"))
    print(json.dumps(accepted, ensure_ascii=False, indent=2))
    for code, reason in skipped:
        print(f"{code}: {reason}", file=sys.stderr)
    print(f"{len(accepted)} eligible; {len(skipped)} skipped; no writes", file=sys.stderr)
    sys.exit(bool(skipped))

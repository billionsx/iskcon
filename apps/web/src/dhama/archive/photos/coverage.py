"""Count photo codes, not publication rights or verified HTTP objects.

Run from a complete checkout:
  python3 apps/web/src/dhama/archive/photos/coverage.py ../foto-data
The argument is a local checkout of the foto-data branch (have.json, vani.json).
No network, no writes. With --missing, emit only unconfirmed codes, one per line.
"""
import argparse
import json
import re
from collections import Counter
from pathlib import Path


def read(path):
    return json.loads(path.read_text(encoding="utf-8"))


def unique(codes, name):
    seen = set()
    for raw in codes:
        code = raw.upper()
        if not re.fullmatch(r"[A-Z]+[0-9]+(?:-[0-9]+)?", code):
            raise ValueError(f"{name}: invalid photo code")
        if code in seen:
            raise ValueError(f"{name}: duplicate photo code {code}")
        seen.add(code)
    if not seen:
        raise ValueError(f"{name}: no records")
    return seen


def coverage(web, foto):
    source = web / "src/dhama/persons/content/prabhupada"
    previews = web / "public/images/sp-archive"
    if not previews.is_dir():
        raise ValueError("Missing preview directory: use a complete checkout")
    codes = unique((row.split()[0] for part in sorted(source.glob("photos-*.json"))
                    for row in read(part)), "photos")
    own = unique(read(source / "photos.json")["own"], "own")
    local = set()
    for code in own:
        path = previews / (code + ".webp")
        if path.is_file():
            with path.open("rb") as handle:
                header = handle.read(12)
            if header[:4] == b"RIFF" and header[8:] == b"WEBP":
                local.add(code)

    have = read(foto / "have.json")
    manifest = unique((row["key"] for row in have), "have")
    for row in have:
        if Path(row["file"]).stem.upper() != row["key"].upper():
            raise ValueError("have: file and key differ")
    indexed = unique((Path(name).stem for name in read(foto / "vani.json")), "vani")
    # One code may have both a local preview and a manifest entry.
    missing = codes - (local | manifest)
    report = {
        "catalog_codes": len(codes),
        "own_tags": len(own),
        "local_preview_headers_in_catalog": len(local & codes),
        "own_without_local_preview": len(own - local),
        "manifest_entries": len(manifest),
        "manifest_in_catalog": len(manifest & codes),
        "both_in_catalog": len(codes & local & manifest),
        "source_index": len(indexed),
        "source_without_manifest": sorted(indexed - manifest),
        "no_evidence_in_catalog": len(missing),
        "no_evidence_by_series": dict(Counter(re.match("[A-Z]+", c)[0] for c in missing)),
    }
    return report, sorted(missing)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("foto_data", type=Path)
    parser.add_argument("--missing", action="store_true")
    args = parser.parse_args()
    summary, absent = coverage(Path(__file__).resolve().parents[4], args.foto_data)
    if args.missing:
        for code in absent:
            print(code)
    else:
        print(json.dumps(summary, indent=2, sort_keys=True))

#!/usr/bin/env python3
"""Validate the approved reference registry against a metadata-only local BG export.

No network, no book text, no media, no deploy and no URL generation.
Input JSON must have exactly en/ru, each with {rev, toc: [{id, number}],
keys: {c: [chapter-id], v: [chapter.verse or chapter.verse-range]}}.
The compiler manifest counts verse spans, not verse pages (tools/library/compile.py).
"""
import argparse
import copy
import json
from pathlib import Path
import re
import sys

ROOT = Path(__file__).resolve().parents[2]
REGISTRY = ROOT / "docs/seo/work-bg-references.json"
READY = ROOT / "apps/web/src/library/ready.json"
WORKS = ROOT / "apps/web/src/library/acharya/works.json"

class CheckError(ValueError):
    pass

def require(condition, message):
    if not condition:
        raise CheckError(message)

def validate_registry(data, works):
    require(data["version"] == 1 and data["status"] == "awaiting-target-index", "registry not staged")
    rows = data["references"]
    require(len(rows) == 40, "registry must contain exactly 40 approved rows")
    require(sum(r["locale"] == "en" for r in rows) == 18, "EN count")
    require(sum(r["locale"] == "ru" for r in rows) == 22, "RU count")
    seen = set()
    for r in rows:
        require(set(r) == {"locale", "source", "block", "sha12", "occurrence", "chapter", "verse"}, "registry shape")
        work = works.get(r["source"])
        require(work and work.get("open") and work.get("text"), "source not an open text work: " + r["source"])
        require(re.fullmatch(r"[0-9a-f]{12}", r["sha12"]) is not None, "block fingerprint")
        require(r["block"] > 0 and r["occurrence"] > 0 and 1 <= r["chapter"] <= 18 and r["verse"] > 0, "numeric reference")
        key = (r["locale"], r["source"], r["block"], r["occurrence"])
        require(key not in seen, "duplicate source occurrence")
        seen.add(key)
    require(len(data["excluded"]) == 2, "editorial exclusions lost")
    require(all((r["locale"], r["source"], r["block"], 1) not in seen for r in data["excluded"]), "excluded reference activated")
    return rows

def index_edition(metadata, expected, language):
    require(set(metadata) == {"rev", "toc", "keys"}, language + ": include only metadata, no texts")
    require(metadata["rev"] == expected["rev"], language + ": edition revision mismatch")
    require(set(metadata["keys"]) == {"c", "v"}, language + ": manifest keys shape")
    toc = metadata["toc"]
    require(isinstance(toc, list) and all(isinstance(c, dict) and set(c) == {"id", "number"} for c in toc), language + ": toc shape")
    ids = [c["id"] for c in toc]
    require(all(isinstance(i, str) and re.fullmatch(r"bg\.[a-z0-9.-]+", i) for i in ids), language + ": invalid chapter id")
    require(len(ids) == len(set(ids)), language + ": duplicate toc id")
    expected_ids = {i[3:] for i in ids}
    ckeys = metadata["keys"]["c"]
    require(isinstance(ckeys, list) and all(isinstance(k, str) for k in ckeys), language + ": chapter keys invalid")
    require(len(ckeys) == len(set(ckeys)) and set(ckeys) == expected_ids, language + ": chapter manifest/TOC mismatch")
    numeric = {int(c["number"]) for c in toc if re.fullmatch(r"[1-9]\d*", str(c["number"]))}
    require(numeric == set(range(1, expected["chapters"] + 1)), language + ": missing numbered chapter")
    require(sum(bool(re.fullmatch(r"[1-9]\d*", str(c["number"]))) for c in toc) == expected["chapters"], language + ": duplicate chapter number")
    require(all(c["id"] == "bg." + str(c["number"]) for c in toc if re.fullmatch(r"[1-9]\d*", str(c["number"]))), language + ": chapter id/number mismatch")
    refs = metadata["keys"]["v"]
    require(isinstance(refs, list) and all(isinstance(r, str) for r in refs), language + ": verse keys invalid")
    require(len(refs) == len(set(refs)), language + ": duplicate verse key")
    coverage = {}
    for ref in refs:
        match = re.fullmatch(r"([1-9]\d*)\.([1-9]\d*)(?:[-–—]([1-9]\d*))?", ref)
        require(match is not None, language + ": malformed verse key")
        chapter, first, last = int(match[1]), int(match[2]), int(match[3] or match[2])
        require(chapter in numeric and first <= last <= expected["verses"], language + ": invalid verse span")
        for verse in range(first, last + 1):
            require((chapter, verse) not in coverage, language + ": overlapping verse groups")
            coverage[chapter, verse] = (first, last)
    require(len(coverage) == expected["verses"], language + ": incomplete verse span coverage")
    for chapter in numeric:
        verses = {v for c, v in coverage if c == chapter}
        require(verses and verses == set(range(1, max(verses) + 1)), language + ": non-contiguous chapter numbers")
    return coverage

def check(registry, index, ready, works):
    rows = validate_registry(registry, works)
    require(set(index) == {"en", "ru"}, "exactly EN/RU metadata editions required")
    tables = {l: index_edition(index[l], ready[l]["bg"], l) for l in ("en", "ru")}
    result = {"exact": 0, "grouped": [], "missing": []}
    for r in rows:
        hit = tables[r["locale"]].get((r["chapter"], r["verse"]))
        key = {k: r[k] for k in ("locale", "source", "block", "chapter", "verse")}
        if hit is None:
            result["missing"].append(key)
        elif hit[0] != hit[1]:
            # No automatic conversion to a group URL: editorial confirmation.
            result["grouped"].append({**key, "span": list(hit)})
        else:
            result["exact"] += 1
    return result

def self_test(registry, ready, works):
    # Neutral complete numbering fixture. Counts chosen only to sum to 700;
    # NOT a copy of either edition's actual TOC or verse grouping.
    counts = [47, 72, 43, 42, 29, 47, 30, 28, 34, 42, 55, 20, 34, 27, 20, 24, 28, 78]
    assert sum(counts) == 700
    index = {l: {"rev": ready[l]["bg"]["rev"],
                 "toc": [{"id": f"bg.{n}", "number": str(n)} for n in range(1, 19)],
                 "keys": {"c": [str(n) for n in range(1, 19)],
                          "v": [f"{n}.{v}" for n, m in enumerate(counts, 1) for v in range(1, m + 1)]}}
             for l in ("en", "ru")}
    assert check(registry, index, ready, works) == {"exact": 40, "grouped": [], "missing": []}
    grouped = copy.deepcopy(index)
    v = grouped["en"]["keys"]["v"]
    v[v.index("4.7")] = "4.7-8"
    v.remove("4.8")
    outcome = check(registry, grouped, ready, works)
    assert outcome["exact"] == 39 and len(outcome["grouped"]) == 1 and not outcome["missing"]
    missing = copy.deepcopy(index)
    v = missing["en"]["keys"]["v"]
    v.remove("10.42")
    v.append("11.56")
    outcome = check(registry, missing, ready, works)
    assert outcome["exact"] == 39 and len(outcome["missing"]) == 1 and not outcome["grouped"]
    cases = [
        lambda x: x["en"].update(rev="wrong"),
        lambda x: x["en"]["toc"].pop(),
        lambda x: x["ru"]["keys"]["c"].pop(),
        lambda x: x["ru"]["keys"]["v"].pop(),
        lambda x: x["en"]["keys"]["v"].append("1.1"),
        lambda x: x["en"]["keys"]["v"].append("1.1-2"),
        lambda x: x["en"].update(text="fixture forbidden field"),
    ]
    for mutate in cases:
        broken = copy.deepcopy(index)
        mutate(broken)
        try:
            check(registry, broken, ready, works)
        except ValueError:
            continue
        raise AssertionError("invalid index falsely accepted")
    print("synthetic self-test: 10/10 PASS; real target-index verification still pending")

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--index", type=Path, help="local metadata-only edition index JSON")
    parser.add_argument("--self-test", action="store_true")
    args = parser.parse_args()
    registry = json.loads(REGISTRY.read_text(encoding="utf-8"))
    ready = json.loads(READY.read_text(encoding="utf-8"))
    works = {w["id"]: w for w in json.loads(WORKS.read_text(encoding="utf-8"))["works"]}
    validate_registry(registry, works)
    if args.self_test:
        self_test(registry, ready, works)
    if not args.index:
        if not args.self_test:
            print("target-index absent: no actual references verified", file=sys.stderr)
            return 2
        return 0
    require(args.index.is_file(), "index missing")
    require(args.index.stat().st_size <= 200_000, "index too large for metadata-only export")
    index = json.loads(args.index.read_text(encoding="utf-8"))
    result = check(registry, index, ready, works)
    print(json.dumps(result, ensure_ascii=False, indent=2))
    print("Check is target metadata only; source fingerprint and actual files are not verified here.")
    return 0 if result["exact"] == 40 else 1

if __name__ == "__main__":
    try:
        sys.exit(main())
    except CheckError as error:
        print("verification incomplete:", str(error), file=sys.stderr)
        sys.exit(1)
    except (ValueError, KeyError, TypeError, OSError) as error:
        print("verification incomplete:", type(error).__name__, file=sys.stderr)
        # Avoid printing arbitrary input values/path/content in the report.
        sys.exit(1)

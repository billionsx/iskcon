#!/usr/bin/env python3
"""Offline comparison of old have.json and cut=2 manifest metadata, not an inventory.
No network/storage access. Same lengths and dimensions are not a content digest.
Outputs only code/status/field names, aggregated counts, and generation ambiguity.
"""
import argparse
from collections import Counter, defaultdict
import json
from pathlib import Path
import re

CODE = re.compile(r"ct\d{2}-\d{3}")
SHA1 = re.compile(r"[0-9a-fA-F]{40}")
SOURCE = ("g", "file", "url", "sha", "b", "w", "h")
NUMBERS = ("b", "w", "h", "fb", "fw", "fh", "tb", "tw", "th")
DERIVATIVES = (("fb", "fw", "fh"), ("tb", "tw", "th"))

def strict_load(path):
    def unique(pairs):
        out = {}
        for k, v in pairs:
            if k in out:
                raise ValueError("duplicate JSON property")
            out[k] = v
        return out
    return json.loads(path.read_text(encoding="utf-8"), object_pairs_hook=unique)

def geometry_errors(row):
    """Validate metadata of the documented crop and thumbnail operations."""
    if any(type(row.get(k)) is not int or row[k] <= 0 for k in NUMBERS):
        return ["nonpositive_or_noninteger_measurement"]
    w, h, box = row["w"], row["h"], row.get("box")
    if (not isinstance(box, list) or len(box) != 4
            or any(type(n) is not int for n in box)
            or not (0 <= box[0] < box[2] <= w and 0 <= box[1] < box[3] <= h)):
        return ["crop_out_of_bounds"]
    cw, ch = box[2] - box[0], box[3] - box[1]
    fw, fh, tw, th = (row[k] for k in ("fw", "fh", "tw", "th"))
    errors = []
    if max(cw, ch) <= 2560:
        if (fw, fh) != (cw, ch):
            errors.append("full_dimensions_differ_from_crop")
    elif (max(fw, fh) != 2560 or fw > cw or fh > ch
          or abs(fw * ch - fh * cw) > max(cw, ch)):
        errors.append("full_resize_geometry")
    short, long = min(cw, ch), max(cw, ch)
    target_short = min(short, 420)
    sshort, slong = min(tw, th), max(tw, th)
    if (sshort != target_short or abs(slong * short - long * target_short) > short
            or tw > cw or th > ch or (cw > ch and tw < th) or (cw < ch and tw > th)):
        errors.append("small_resize_geometry")
    return errors

def index(rows, expect_cut):
    if not isinstance(rows, list):
        raise ValueError("manifest must be a list")
    table, errors, geometry = {}, [], {}
    sha_codes = defaultdict(list)
    for i, row in enumerate(rows, 1):
        if not isinstance(row, dict):
            errors.append({"row": i, "issue": "not_object"})
            continue
        code = row.get("key")
        if not isinstance(code, str) or not CODE.fullmatch(code):
            errors.append({"row": i, "issue": "noncanonical_code"})
            continue
        if code in table:
            errors.append({"code": code, "issue": "duplicate_code"})
            continue
        table[code] = row
        if (row.get("g") != code[:4].upper() or row.get("file") != code.upper() + ".JPG"
                or not isinstance(row.get("url"), str) or not row["url"]):
            errors.append({"code": code, "issue": "source_identifier"})
        digest = row.get("sha")
        if not isinstance(digest, str) or not SHA1.fullmatch(digest):
            errors.append({"code": code, "issue": "source_sha1"})
        else:
            sha_codes[digest.lower()].append(code)
        if expect_cut and (type(row.get("cut")) is not int or row["cut"] != 2):
            errors.append({"code": code, "issue": "unexpected_cut_revision"})
        bad = geometry_errors(row)
        if bad:
            geometry[code] = bad
    return table, errors, geometry, sorted(sorted(k) for k in sha_codes.values() if len(k) > 1)

def audit(have, cut):
    old, old_errors, old_geo, old_sha = index(have, False)
    new, new_errors, new_geo, new_sha = index(cut, True)
    missing = sorted(old.keys() - new.keys())
    extras = sorted(new.keys() - old.keys())
    both = sorted(old.keys() & new.keys())
    source_mismatch, invalid_measurements = {}, []
    lengths, descriptors = Counter(), Counter()
    ambiguous_both, ambiguous_one, need_dimensions = [], [], []
    known_bad = {r.get("code") for r in old_errors + new_errors} | old_geo.keys() | new_geo.keys()
    for code in both:
        a, b = old[code], new[code]
        differing = [k for k in SOURCE if a.get(k) != b.get(k)]
        if differing:
            source_mismatch[code] = differing
        if code in known_bad or differing:
            invalid_measurements.append(code)
            continue
        len_eq = tuple(a[k[0]] == b[k[0]] for k in DERIVATIVES)
        desc_eq = tuple(all(a[k] == b[k] for k in ks) for ks in DERIVATIVES)
        def status(eq):
            return ("both" if all(eq) else "full_only" if eq[0] else
                    "small_only" if eq[1] else "neither")
        lengths[status(len_eq)] += 1
        descriptors[status(desc_eq)] += 1
        if all(desc_eq):
            ambiguous_both.append(code)
        elif any(desc_eq):
            ambiguous_one.append({"code": code, "variant": "full" if desc_eq[0] else "small"})
        if any(l and not d for l, d in zip(len_eq, desc_eq)):
            need_dimensions.append({"code": code, "variants": [v for v, l, d in zip(("full", "small"), len_eq, desc_eq) if l and not d]})
    assert len(both) == sum(lengths.values()) + len(invalid_measurements)
    assert sum(lengths.values()) == sum(descriptors.values())
    return {
        "rows": {"have": len(have), "cut": len(cut)},
        "unique_codes": {"have": len(old), "cut": len(new), "intersection": len(both)},
        "missing_in_cut": missing, "extra_in_cut": extras,
        "source_mismatch": source_mismatch,
        "manifest_errors": {"have": old_errors, "cut": new_errors},
        "geometry_errors": {"have": old_geo, "cut": new_geo},
        "duplicate_claimed_sha1": {"have": old_sha, "cut": new_sha},
        "excluded_from_generation_comparison": invalid_measurements,
        "equal_length_pairs": dict(sorted(lengths.items())),
        "equal_length_and_dimension_pairs": dict(sorted(descriptors.items())),
        "both_descriptors_indistinguishable": ambiguous_both,
        "one_descriptor_indistinguishable": ambiguous_one,
        "one_length_needs_dimensions": need_dimensions,
        "diagnostic_only": True,
        "physical_objects_verified": False,
        "acceptance_changed": False,
        "limitations": "A manifest row does not prove a current object. Even equal lengths/dimensions do not establish content identity, generation, cache freshness or rights."
    }

def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("--have", type=Path, required=True)
    p.add_argument("--cut", type=Path, required=True)
    args = p.parse_args()
    print(json.dumps(audit(strict_load(args.have), strict_load(args.cut)), indent=2, ensure_ascii=False))
if __name__ == "__main__":
    main()


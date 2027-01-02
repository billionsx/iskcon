#!/usr/bin/env python3
"""Read-only structure audit for legacy library word indexes.

Explicit private local export: <work>/<language>/<rev>/x.json, x/<n>.json;
l/ and v/ names provide a reference inventory (files are never opened).
Run --self-test for synthetic controls. No network, corpus or ready writes.
Report counts/edition identifiers only, never tokens or private paths.
A structural pass does not prove that every occurrence in the body was indexed.
"""
import argparse
import collections
import json
import re
import sys
from pathlib import Path


def load(path):
    def unique(pairs):
        out = {}
        for key, value in pairs:
            if key in out:
                raise ValueError("duplicate JSON key")
            out[key] = value
        return out
    with path.open(encoding="utf8") as f:
        return json.load(f, object_pairs_hook=unique)


def valid_ref(x):
    return isinstance(x, str) and bool(re.fullmatch(
        r"@?[A-Za-z0-9_-]+(?:\.[A-Za-z0-9_-]+)*", x))


def order(x):
    # Browser binary-search ordering, not Python code-point ordering.
    return x.encode("utf-16-be")


def valid_word(x):
    # Compiler's legacy tokenizer uses alphanumeric runs, length > 1.
    return isinstance(x, str) and len(x) > 1 and x.isalnum()


def audit_index(meta, read_shard, *, inventory=None, files=None):
    bad = collections.Counter()
    if (not isinstance(meta, dict) or not isinstance(meta.get("starts"), list)
            or not isinstance(meta.get("units"), list)):
        return {"status": "invalid", "issues": {"header_shape": 1}}
    starts, units = meta["starts"], meta["units"]
    valid = [u for u in units if valid_ref(u)]
    bad["unit_id_shape"] += len(units) - len(valid)
    bad["duplicate_units"] += len(valid) - len(set(valid))
    bad["start_shape"] += sum(not valid_word(s) for s in starts)
    try:
        bad["start_order"] += sum(order(a) >= order(b) for a, b in zip(starts, starts[1:]))
    except (TypeError, AttributeError, UnicodeError):
        bad["start_order"] += 1
    if files is not None:
        expected = set(range(len(starts)))
        bad["missing_shards"] += len(expected - files)
        bad["extra_shards"] += len(files - expected)
    if inventory is None:
        bad["inventory_missing"] += 1
    else:
        bad["unknown_unit"] += sum(u not in inventory for u in valid)
    seen, covered = set(), set()
    tokens = postings = 0
    for i, start in enumerate(starts):
        part = read_shard(i)
        if part is None:
            bad["shard_missing"] += 1
            continue
        if not isinstance(part, dict) or not part:
            bad["shard_shape"] += 1
            continue
        keys = list(part)
        tokens += len(keys)
        for key in keys:
            if not valid_word(key):
                bad["token_shape"] += 1
                continue
            if key in seen:
                bad["duplicate_token"] += 1
            seen.add(key)
        try:
            sorted_keys = sorted(keys, key=order)
            if sorted_keys[0] != start:
                bad["start_mismatch"] += 1
            if i + 1 < len(starts) and order(sorted_keys[-1]) >= order(starts[i + 1]):
                bad["shard_overlap_or_order"] += 1
        except (TypeError, AttributeError, UnicodeError):
            bad["shard_order"] += 1
        for deltas in part.values():
            if not isinstance(deltas, list) or not deltas:
                bad["posting_shape"] += 1
                continue
            u = 0
            for j, delta in enumerate(deltas):
                if type(delta) is not int or delta < 0 or (j and delta == 0):
                    bad["delta_invalid"] += 1
                    break
                u += delta
                if u >= len(units):
                    bad["posting_outside_units"] += 1
                    break
                postings += 1
                covered.add(u)
    issues = {k: v for k, v in sorted(bad.items()) if v}
    incomplete = {"inventory_missing", "missing_shards", "shard_missing"}
    status = ("invalid" if any(k not in incomplete for k in issues)
              else "incomplete" if issues else "structural-ok")
    return {
        "status": status,
        "units": len(units), "shards": len(starts), "tokens": tokens,
        "postings": postings, "units_with_postings": len(covered),
        "units_without_postings": len(units) - len(covered),
        "inventory_units": len(inventory) if inventory is not None else None,
        "inventory_not_indexed": len(inventory - set(valid)) if inventory is not None else None,
        "body_coverage_verified": False, "issues": issues,
    }


def inside(root, path):
    try:
        path.resolve().relative_to(root)
    except (ValueError, OSError):
        return False
    return not path.is_symlink()


def inspect(root, path):
    if not inside(root, path) or not path.is_dir():
        return {"status": "incomplete", "issues": {"revision_missing": 1}}
    header = path / "x.json"
    if not inside(root, header) or not header.is_file():
        return {"status": "incomplete", "issues": {"header_missing": 1}}
    try:
        meta = load(header)
    except (OSError, ValueError, UnicodeError):
        return {"status": "invalid", "issues": {"header_invalid": 1}}
    folder = path / "x"
    files = set()
    if inside(root, folder) and folder.is_dir():
        files = {int(f.stem) for f in folder.iterdir()
                 if f.is_file() and not f.is_symlink() and f.suffix == ".json"
                 and re.fullmatch(r"0|[1-9][0-9]*", f.stem)}

    def read(i):
        f = folder / f"{i}.json"
        if i not in files or not inside(root, f):
            return None
        try:
            return load(f)
        except (OSError, ValueError, UnicodeError):
            return False  # Present but invalid, not missing.

    # File names only: do not open l/v objects (they contain the book).
    inventory = set()
    for sub, prefix in (("l", "@"), ("v", "")):
        d = path / sub
        if inside(root, d) and d.is_dir():
            inventory.update(prefix + f.stem for f in d.iterdir()
                             if f.is_file() and f.suffix == ".json" and not f.is_symlink())
    return audit_index(meta, read, inventory=inventory or None, files=files)


def self_test():
    meta = {"starts": ["alpha", "gamma"], "units": ["@1", "1.2", "2.1"]}
    parts = [{"alpha": [0, 1], "beta": [1]}, {"gamma": [2]}]
    inv = set(meta["units"])

    def run(m=meta, s=parts, v=inv, f=frozenset({0, 1})):
        return audit_index(m, lambda i: s[i] if i < len(s) else None,
                           inventory=v, files=f)

    assert run()["status"] == "structural-ok"
    assert run(v=None)["status"] == "incomplete"
    assert run(v={"@1", "1.2"})["issues"]["unknown_unit"] == 1
    assert run(f={0})["issues"]["missing_shards"] == 1
    assert run(f={0, 1, 2})["issues"]["extra_shards"] == 1
    assert run(s=[parts[0]])["issues"]["shard_missing"] == 1
    assert run(s=[False, parts[1]])["issues"]["shard_shape"] == 1
    assert run(s=[{"alpha": [0, 0]}, parts[1]])["issues"]["delta_invalid"] == 1
    assert run(s=[{"alpha": [0, 3]}, parts[1]])["issues"]["posting_outside_units"] == 1
    assert run(s=[{"beta": [0]}, parts[1]])["issues"]["start_mismatch"] == 1
    assert run(s=[{"alpha": [0], "gamma": [1]}, parts[1]])["issues"]["duplicate_token"] == 1
    assert run(m={"starts": ["gamma", "alpha"], "units": meta["units"]})["issues"]["start_order"] == 1
    assert run(m={"starts": meta["starts"], "units": ["@1", "@1", "2.1"]})["issues"]["duplicate_units"] == 1
    assert run(m={"starts": meta["starts"], "units": ["@../1", "1.2", "2.1"]})["issues"]["unit_id_shape"] == 1
    assert run(s=[{"alpha": [True]}, parts[1]])["issues"]["delta_invalid"] == 1
    assert run(m={"units": meta["units"]})["issues"]["header_shape"] == 1
    assert run(s=[{"alpha": [0]}, {"gamma": [2]}])["units_without_postings"] == 1
    assert run(v=inv | {"3.1"})["inventory_not_indexed"] == 1
    assert run()["body_coverage_verified"] is False
    print("19/19 synthetic structural controls; no book or network access")


def main():
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("export", type=Path, nargs="?")
    ap.add_argument("--repo", type=Path, default=Path.cwd())
    ap.add_argument("--self-test", action="store_true")
    args = ap.parse_args()
    if args.self_test:
        self_test()
        return 0
    if args.export is None or not args.export.is_dir():
        ap.error("explicit export directory required")
    root = args.export.resolve()
    repo = args.repo.resolve()
    if root == repo or repo in root.parents or root in repo.parents:
        ap.error("export must be separate from the code repository")
    rows = []
    for shelf in ("", "acharya/"):
        data = load(repo / "apps/web/src/library" / shelf / "ready.json")
        for lang, books in sorted(data.items()):
            for work, value in sorted(books.items()):
                rev, source = value.get("rev"), value.get("in", lang)
                if (not isinstance(rev, str) or not isinstance(source, str)
                        or not re.fullmatch(r"[a-z0-9-]+", work)
                        or not re.fullmatch(r"[a-z]{2}", source)
                        or not re.fullmatch(r"[0-9a-f]{10}", rev)):
                    rows.append({"status": "invalid", "issues": {"ready_id_invalid": 1}})
                    continue
                row = inspect(root, root / work / source / rev)
                rows.append({"shelf": shelf or "prabhupada", "lang": lang,
                             "id": work, "source_lang": source, "rev": rev, **row})
    counts = collections.Counter(r["status"] for r in rows)
    print(json.dumps({"editions": len(rows), "counts": dict(counts), "rows": rows},
                     ensure_ascii=True))
    return int(counts["structural-ok"] != len(rows) or not rows)


if __name__ == "__main__":
    try:
        sys.exit(main())
    except (OSError, ValueError, UnicodeError, TypeError, KeyError, AttributeError):
        print(json.dumps({"status": "invalid", "issues": {"input_metadata_unreadable": 1}}))
        sys.exit(1)

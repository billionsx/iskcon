#!/usr/bin/env python3
"""Offline compact index for packed photo metadata; never reads images or calls the network."""
import argparse
import gzip
import hashlib
import json
import re
import sys
from pathlib import Path

CODE = re.compile(r"(CT[0-9]{2,3}|BN[0-9]{2,3})-([0-9]{3})")
FILE = re.compile(r"photos-([0-9]+)\.json")
SCHEMA = 1
SHARD_SIZE = 128


def encoded(value):
    return json.dumps(value, ensure_ascii=False, separators=(",", ":")).encode("utf-8")


def digest(value):
    return hashlib.sha256(encoded(value)).hexdigest()


def read_input(directory):
    meta = json.loads((directory / "photos.json").read_text(encoding="utf-8"))
    files = sorted(((int(m[1]), f) for f in directory.iterdir()
                    if (m := FILE.fullmatch(f.name))), key=lambda item: item[0])
    if not files or [n for n, _ in files] != list(range(len(files))):
        raise ValueError("missing or duplicate source partition")
    rows = []
    for _, f in files:
        part = json.loads(f.read_text(encoding="utf-8"))
        if not isinstance(part, list):
            raise ValueError("source partition is not a list")
        rows.extend(part)
    return meta, rows


def unpack(meta, row):
    if not isinstance(row, str):
        raise ValueError("non-string packed row")
    bits = row.split(" ")
    if len(bits) not in (3, 4, 5) or any(not x for x in bits):
        raise ValueError("invalid packed row shape")
    code, p, d = bits[:3]
    if not re.fullmatch(r"[A-Z0-9-]+", code):
        raise ValueError("invalid packed code")
    if not p.isdecimal() or not d.isdecimal():
        raise ValueError("invalid packed dictionary index")
    if int(p) >= len(meta["places"]) or int(d) >= len(meta["dates"]):
        raise ValueError("packed dictionary index out of range")
    own = meta["own"].get(code)
    if own is not None and (not isinstance(own, list) or len(own) != 4):
        raise ValueError("invalid own record")
    author = own[2] if own else ""
    if not isinstance(author, str):
        raise ValueError("invalid author field")
    return code, (meta["places"][int(p)], meta["dates"][int(d)], author)


def make_index(meta, rows):
    if set(meta) != {"places", "dates", "own"}:
        raise ValueError("unknown metadata schema")
    for name in ("places", "dates"):
        if not isinstance(meta[name], list) or not meta[name] or meta[name][0] != "" or not all(isinstance(x, str) for x in meta[name]):
            raise ValueError("invalid metadata dictionary")
    if not isinstance(meta["own"], dict) or not rows:
        raise ValueError("invalid or empty metadata")
    groups, gids, spans, opaque, seen = [], {}, [], [], set()
    version = digest({"schema": SCHEMA, "shardSize": SHARD_SIZE, "meta": meta, "rows": rows})
    for i, row in enumerate(rows):
        code, group = unpack(meta, row)
        if code in seen:
            raise ValueError("duplicate source code")
        seen.add(code)
        if group not in gids:
            gids[group] = len(groups)
            groups.append(list(group))
        gid = gids[group]
        m = CODE.fullmatch(code)
        if not m:
            opaque.append([code, gid, i])
            continue
        prefix, n = m[1], int(m[2])
        last = spans[-1] if spans else None
        if last and last[0] == prefix and last[2] + 1 == n and last[3] == gid and last[4] + last[2] - last[1] + 1 == i:
            last[2] = n
        else:
            spans.append([prefix, n, n, gid, i])
    if set(meta["own"]) - seen:
        raise ValueError("own record without matching packed code")
    shards = []
    for start in range(0, len(rows), SHARD_SIZE):
        batch = rows[start:start + SHARD_SIZE]
        codes = [row.split(" ", 1)[0] for row in batch]
        shards.append({"version": version, "shard": start // SHARD_SIZE, "rows": batch,
                       "own": {code: meta["own"][code] for code in codes if code in meta["own"]}})
    # Dictionary order is preserved for an exact reconstruction of original packed data.
    index = {"schema": SCHEMA, "version": version, "count": len(rows), "shardSize": SHARD_SIZE,
             "groups": groups, "spans": spans, "opaque": opaque, "places": meta["places"],
             "dates": meta["dates"], "shardDigests": [digest(s) for s in shards]}
    return index, shards


class Lookup:
    def __init__(self, index):
        self.index = index
        self.by_code = {}
        for prefix, lo, hi, gid, start in index["spans"]:
            if not (0 <= lo <= hi <= 999):
                raise ValueError("invalid span bounds")
            for n in range(lo, hi + 1):
                self.add(f"{prefix}-{n:03d}", gid, start + n - lo)
        for code, gid, ordinal in index["opaque"]:
            self.add(code, gid, ordinal)
        if len(self.by_code) != index["count"] or {p[1] for p in self.by_code.values()} != set(range(index["count"])):
            raise ValueError("invalid ordinal coverage")

    def add(self, code, gid, ordinal):
        if code in self.by_code or not 0 <= gid < len(self.index["groups"]):
            raise ValueError("duplicate code or invalid group")
        self.by_code[code] = (gid, ordinal)

    def exact(self, code):
        return self.by_code.get(code.strip().upper())

    def hydrate(self, code, shard):
        match = self.exact(code)
        if match is None:
            raise ValueError("absent code")
        gid, ordinal = match
        number, offset = divmod(ordinal, self.index["shardSize"])
        if (shard["version"] != self.index["version"] or shard["shard"] != number
                or digest(shard) != self.index["shardDigests"][number]):
            raise ValueError("incorrect shard/version/integrity")
        row = shard["rows"][offset]
        meta = {"places": self.index["places"], "dates": self.index["dates"], "own": shard["own"]}
        actual, group = unpack(meta, row)
        if actual != code.strip().upper() or list(group) != self.index["groups"][gid]:
            raise ValueError("incorrect row or attribution")
        return row, shard["own"].get(actual)


def verify(meta, rows, index, shards):
    lookup = Lookup(index)
    # Hash each shard once for the bulk check. hydrate() independently checks each lookup.
    for n, shard in enumerate(shards):
        if shard["shard"] != n or shard["version"] != index["version"] or digest(shard) != index["shardDigests"][n]:
            raise ValueError("invalid shard")
    reconstructed = []
    own = {}
    for n, shard in enumerate(shards):
        for offset, row in enumerate(shard["rows"]):
            i = n * index["shardSize"] + offset
            code, expected = unpack(meta, rows[i])
            match = lookup.exact(code.lower())
            if match is None or match[1] != i or index["groups"][match[0]] != list(expected):
                raise ValueError("lookup roundtrip failed")
            if row != rows[i]:
                raise ValueError("packed row roundtrip failed")
            reconstructed.append(row)
        for code, record in shard["own"].items():
            if code in own:
                raise ValueError("duplicate own record")
            own[code] = record
    if reconstructed != rows or own != meta["own"] or index["places"] != meta["places"] or index["dates"] != meta["dates"]:
        raise ValueError("metadata roundtrip failed")
    return lookup


def size(value):
    raw = encoded(value)
    return {"raw": len(raw), "gzip": len(gzip.compress(raw, mtime=0))}


def report(meta, rows, index, shards):
    sizes = [size(s) for s in shards]
    return {"count": len(rows), "groups": len(index["groups"]), "spans": len(index["spans"]),
            "opaque": len(index["opaque"]), "shards": len(shards), "roundtrip": len(rows),
            "index": size(index), "original": size({"meta": meta, "rows": rows}),
            "shard_max": {k: max(x[k] for x in sizes) for k in ("raw", "gzip")},
            "shard_total": {k: sum(x[k] for x in sizes) for k in ("raw", "gzip")}}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("source", type=Path, help="directory containing photos.json and numbered packed JSON")
    parser.add_argument("--out", type=Path, help="optional new directory outside any Git checkout; default verifies without writing")
    args = parser.parse_args()
    meta, rows = read_input(args.source)
    index, shards = make_index(meta, rows)
    verify(meta, rows, index, shards)
    if args.out:
        output = args.out.resolve()
        if any((parent / ".git").exists() for parent in [output, *output.parents]):
            raise ValueError("refusing generated output inside a Git checkout")
        output.mkdir(parents=False, exist_ok=False)
        (output / "index.json").write_bytes(encoded(index))
        for shard in shards:
            (output / f"shard-{shard['shard']:05d}.json").write_bytes(encoded(shard))
    print(json.dumps(report(meta, rows, index, shards), indent=2))


if __name__ == "__main__":
    try:
        main()
    except (OSError, ValueError, KeyError, TypeError, IndexError) as exc:
        # No arbitrary source records or private data are printed.
        print("Compact index validation failed:", type(exc).__name__, file=sys.stderr)
        sys.exit(2)


#!/usr/bin/env python3
"""Offline consistency check; does not establish file presence or permissions."""
import argparse, json, re
from collections import Counter
from pathlib import Path

def require(condition, label):
    if not condition:
        raise ValueError(label)

def canonical(token):
    m = re.fullmatch(r"SP[- ]?CT\s*(\d{1,3})[/-](\d{1,6})", token)
    require(m is not None, "invalid filename identifier")
    series, frame = m.groups()
    return f"CT{int(series):02d}-{frame.zfill(3)}"

def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--metadata", type=Path, default=Path(__file__).with_name("bbt-ct-portfolio-metadata.json"))
    parser.add_argument("--catalog-dir", type=Path, help="optional directory containing photos-0.json through photos-4.json")
    args = parser.parse_args()
    obj = json.loads(args.metadata.read_text(encoding="utf8"))
    cards, pairs = obj["cards"], obj["variant_pairs"]
    require(len(cards) == 88 and len(pairs) == 26, "wrong sample length")
    by_node = {}
    scopes = Counter()
    group = {}
    for x in cards:
        require(canonical(x["filename_id"]) == x["id"], "filename/code mismatch")
        require(x["node"] not in by_node, "node collision")
        require(x["source"] == f"https://images.bbtmedia.com/node/{x['node']}", "wrong public node URL")
        require(type(x["width"]) is int and x["width"] > 0 and type(x["height"]) is int and x["height"] > 0, "invalid dimensions")
        require(re.fullmatch(r"\d+\.\d{2} MB", x["reported_size"]) is not None and x["bytes_exact"] is None, "false byte precision")
        by_node[x["node"]] = x
        scopes[x["scope"]] += 1
        if x["scope"] == "variant":
            group.setdefault(x["id"], []).append(x)
        else:
            require(x["node"] == x["known_node"], "priority node mismatch")
    require(scopes == Counter({"CT08": 7, "CT14": 28, "variant": 52, "dash-format": 1}), "scope counts")
    seen = set()
    relation = Counter()
    for p in pairs:
        k = p["id"]
        require(k not in seen and len(group.get(k, [])) == 2, "pair missing or repeated")
        seen.add(k)
        a, b = by_node[p["known_node"]], by_node[p["additional_node"]]
        require(a["id"] == b["id"] == k and a["node"] == a["known_node"] == b["known_node"] and b["node"] != a["node"], "pair node mapping")
        diff = b["width"] * b["height"] - a["width"] * a["height"]
        expected = "additional-larger" if diff > 0 else "additional-smaller" if diff < 0 else "equal-area"
        require(expected == p["area_relation"], "area comparison")
        relation[expected] += 1
    require(seen == set(group), "pair coverage")
    require(relation == Counter({"additional-larger": 15, "additional-smaller": 6, "equal-area": 5}), "relation counts")
    if args.catalog_dir:
        known = {}
        for i in range(5):
            for row in json.loads((args.catalog_dir / f"photos-{i}.json").read_text(encoding="utf8")):
                fields = row.split()
                if len(fields) == 5:
                    require(fields[0] not in known, "duplicate catalog code")
                    known[fields[0]] = int(fields[4])
        require(len(known) == len(set(known.values())) == 2275, "catalog node count changed; review fresh index")
        for x in cards:
            require(known.get(x["id"]) == x["known_node"], "current catalog mapping changed: " + x["id"])
    existing = sum(x["node"] == x["known_node"] for x in cards)
    k4 = sum(max(x["width"], x["height"]) >= 3840 and min(x["width"], x["height"]) >= 2160 for x in cards)
    require(existing == 62 and k4 == 86, "sample count mismatch")
    print(f"{len(cards)} cards, {len(pairs)} variant pairs, {existing} known nodes, {len(cards)-existing} additional nodes, {k4} 4K-dimension claims; no byte or rights claims")

if __name__ == "__main__":
    main()

#!/usr/bin/env python3
"""Private RU compiled JSON punctuation audit; metadata only, read-only."""
import argparse
from collections import Counter
from html.parser import HTMLParser
import json
from pathlib import Path

# No direction inferred (e.g. “ can be closing German or opening English).
DOUBLE = set("„“”‟")
MARKS = DOUBLE | {'"', '«', '»', '‘', '’', '‚', '‛', '‹', '›'}

class Visible(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.parts = []
    def handle_data(self, text):
        self.parts.append(text)

def counts(value):
    p = Visible()
    p.feed(value)
    p.close()
    return Counter(c for c in "".join(p.parts) if c in MARKS)

def layers(o):
    if not isinstance(o, dict):
        raise ValueError("expected object")
    for k in ("title", "kick", "label", "translation", "purport", "words"):
        val = o.get(k)
        if isinstance(val, str):
            yield k, val
    for k in ("blocks", "intro", "extra", "tokens"):
        val = o.get(k)
        if val is None:
            continue
        if not isinstance(val, list):
            raise ValueError("expected list: " + k)
        for row in val:
            if not isinstance(row, list):
                raise ValueError("expected row: " + k)
            # tokens are term/meaning, audit meaning only; other rows type/body.
            if len(row) >= 2 and isinstance(row[1], str):
                yield k, row[1]
            elif len(row) >= 2 and isinstance(row[1], list):
                raise ValueError("unexpected nested body: " + k)

def audit(directory):
    total = {}
    files = 0
    for family in ("v", "c", "l"):
        group = {"fields": 0, "before": Counter(), "affected": [],
                 "manual_ascii_or_single_or_angle": 0}
        for p in sorted((directory / family).glob("*.json")):
            o = json.loads(p.read_text(encoding="utf8"))
            files += 1
            # v is canonical numbered data, c/l are copies and/or prose;
            # preserve separate totals: summing repeats numbered text.
            fields = list(layers(o))
            for verse in o.get("verses") or []:
                fields.extend(layers(verse))
            hits = Counter()
            for _, value in fields:
                group["fields"] += 1
                hits.update(counts(value))
            group["before"].update(hits)
            manual = sum(hits[c] for c in ('"', '‘', '’', '‚', '‛', '‹', '›'))
            group["manual_ascii_or_single_or_angle"] += manual
            if manual or any(hits[c] for c in DOUBLE):
                group["affected"].append(p.stem)
        group["before"] = dict(group["before"])
        total[family] = group
    if not files:
        raise ValueError("no local compiled v/c/l JSON")
    return {"files": files, "families": total,
            "scope": "RU local snapshot; canonical v and c/l copies separate; no writing; ambiguous marks review"}

# Comparison does not assign quote direction or modify the source.
# Only visible double-quote signs are equivalent; apostrophes are not.
class Signature(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.events = []
    def handle_data(self, value):
        self.events.append(("text", tuple(None if c in DOUBLE | {'"', '«', '»'} else c for c in value)))
    def handle_starttag(self, tag, attrs):
        self.events.append(("tag", self.get_starttag_text()))
    def handle_startendtag(self, tag, attrs):
        self.events.append(("tag", self.get_starttag_text()))
    def handle_endtag(self, tag):
        self.events.append(("end", tag))
    def handle_comment(self, data):
        self.events.append(("comment", data))
    def handle_decl(self, decl):
        self.events.append(("decl", decl))
    def unknown_decl(self, data):
        self.events.append(("unknown", data))
    def handle_pi(self, data):
        self.events.append(("pi", data))

def signature(value):
    p = Signature()
    p.feed(value)
    p.close()
    return [event for event in p.events if event != ("text", ())]

def normalized(o):
    n = dict(o)
    for k in ("title", "kick", "label", "translation", "purport", "words"):
        if isinstance(o.get(k), str):
            n[k] = signature(o[k])
    for k in ("blocks", "intro", "extra", "tokens"):
        if isinstance(o.get(k), list):
            n[k] = [row[:1]+[signature(row[1])]+row[2:] if isinstance(row,list)
                    and len(row)>=2 and isinstance(row[1],str) else row for row in o[k]]
    if isinstance(o.get("verses"), list):
        n["verses"] = [normalized(v) for v in o["verses"]]
    return n

def compare(before, after):
    def paths(d):
        return {str(p.relative_to(d)):p for k in ("v","c","l") for p in (d/k).glob("*.json")}
    b, a = paths(before), paths(after)
    changed = []
    for key in sorted(b.keys() & a.keys()):
        x, y = (json.loads(p.read_text(encoding="utf8")) for p in (b[key], a[key]))
        if normalized(x) != normalized(y):
            changed.append(key)
    return {"missing":sorted(b.keys()-a.keys()),"added":sorted(a.keys()-b.keys()),
            "non_quote_or_structure_changes":changed}

def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("--ru", required=True, type=Path, help="authorized local compiled RU revision")
    p.add_argument("--after", type=Path, help="optional authorized local RU revision after editorial proof")
    a = p.parse_args()
    result = {"before": audit(a.ru)}
    if a.after:
        result.update(after=audit(a.after), comparison=compare(a.ru,a.after))
    print(json.dumps(result, ensure_ascii=False, sort_keys=True))
    if a.after and any(result["comparison"].values()):
        raise SystemExit(1)

if __name__ == "__main__":
    main()

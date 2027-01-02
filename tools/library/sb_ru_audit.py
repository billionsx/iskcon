"""Сверка 12 песней по локальной выгрузке. Никаких текстов в журнале."""
import argparse
import gzip
import json
import re
from collections import defaultdict

# Страницы / номера / комментарии, ведомости №26 (8268041650, 8276182889).
BASE = {
    1: [(23,23,23),(33,34,33),(44,44,42),(31,33,30),(40,40,40),
        (38,38,34),(56,58,48),(52,52,51),(48,49,47),(33,36,29),
        (37,39,37),(36,36,32),(59,60,53),(41,44,24),(48,51,44),
        (29,36,28),(43,45,42),(49,50,47),(39,40,36)],
    2: [(39,39,36),(37,37,35),(20,25,20),(24,25,23),(38,42,38),
        (40,46,36),(50,53,49),(29,29,26),(46,46,43),(47,51,42)],
}
# Главы / страницы / номера по ведомости №26 (8269668623).
# Это контроль целой песни, не пословная сверка и не точные числа глав 3–12.
TOTALS = {
    1: (19,779,808), 2: (10,370,393), 3: (33,1388,1416),
    4: (31,1387,1445), 5: (26,650,668), 6: (19,760,851),
    7: (15,676,750), 8: (24,848,931), 9: (24,846,960),
    10: (90,3572,3936), 11: (31,1244,1367), 12: (13,480,565),
}
NO_SCRIPT = {1: {"sb.1.16.25"}, 2: {"sb.2.8.8"}}
REFERENCE = {1: {"sb.1.19.40"}, 2: {"sb.2.6.25", "sb.2.6.40-41", "sb.2.10.51"}}


# A script-range character can be a digit, mark, or danda; it is not
# evidence of an original letter. Preserve blank and contaminated layers
# as distinct diagnostics rather than inventing or importing missing text.
ORIGINAL_STATES = ("empty", "heading_only", "mixed_heading",
                   "deva_without_letters", "nonempty_without_deva",
                   "has_deva_letters")
_SCRIPT_HEADS = ("деванагари", "бенгальский")


def original_state(value):
    s = (value or "").strip()
    if not s:
        return "empty"
    compact = "".join(s.casefold().split())
    if compact.rstrip(":：.。—–-") in _SCRIPT_HEADS:
        return "heading_only"
    if any(h in compact for h in _SCRIPT_HEADS):
        return "mixed_heading"
    in_deva = lambda c: "\u0900" <= c <= "\u097f"
    if any(in_deva(c) and c.isalpha() for c in s):
        return "has_deva_letters"
    if any(in_deva(c) for c in s):
        return "deva_without_letters"
    return "nonempty_without_deva"


def check(data, canto, edition="sb-ru"):
    if data["work"] != "sb":
        raise ValueError("work")
    rows = defaultdict(list)
    for verse in data["verses"]:
        if verse["division_id"].startswith(f"sb.{canto}."):
            rows[verse["division_id"]].append(verse)
    bad, count, missing, marks = [], [], set(), {}
    original_counts = dict.fromkeys(ORIGINAL_STATES, 0)
    original_refs = defaultdict(list)
    chapters, pages, numbers = TOTALS[canto]
    exact = canto in BASE
    if set(rows) != {f"sb.{canto}.{n}" for n in range(1,chapters+1)}:
        bad.append("chapter set")
    for chapter in range(1,chapters+1):
        key = f"sb.{canto}.{chapter}"
        last, annotated = 0, 0
        for v in rows[key]:
            ref = v["id"]
            m = re.fullmatch(re.escape(key) + r"\.(\d+)(?:-(\d+))?", ref)
            if not m:
                bad.append(key + " bad reference")
                continue
            start, end = int(m[1]), int(m[2] or m[1])
            if start != last + 1 or end < start:
                bad.append(ref + " numbering")
            last = end
            t = [x for x in v["texts"] if x["edition_id"] == edition]
            if len(t) != 1:
                bad.append(ref + " edition")
                continue
            t = t[0]
            state = original_state(v.get("devanagari"))
            original_counts[state] += 1
            if state != "has_deva_letters": original_refs[state].append(ref)
            if state == "empty":
                missing.add(ref)
            elif state != "has_deva_letters":
                bad.append(ref + " original " + state)
            if not v.get("translit") or not v.get("tokens") or not (t.get("translation") or "").strip():
                bad.append(ref + " missing field")
            p = t.get("purport") or ""
            annotated += bool(p.strip())
            if ref in REFERENCE.get(canto, ()):
                marks[ref] = {"chars": len(p), "line_lengths": list(map(len,p.splitlines())),
                              "joins": len(re.findall(r"[.:;!?…,](?=[^\W\d_])",p)),
                              "end_marker": p.find("КОНЕЦ")}
        result = (len(rows[key]),last,annotated)
        count.append(result)
        if exact and result != BASE[canto][chapter-1]:
            bad.append(key + " count")
    if exact and missing != NO_SCRIPT[canto]:
        bad.append("missing script set differs")
    if exact and set(marks) != REFERENCE[canto]:
        bad.append("control reference missing")
    total = list(map(sum,zip(*count)))
    if total[:2] != [pages,numbers]:
        bad.append("canto total")
    if not exact:
        bad.append("no independent per-chapter/commentary counts: obtain where report")
        if missing:
            bad.append("missing script set not yet independently checked")
    return {"canto": canto, "counts": count, "total": total,
            "reference_granularity": "chapter" if exact else "canto",
            "missing_script": sorted(missing), "control": marks, "errors": bad,
            "original_diagnostics": {s: {"count": original_counts[s],
              **({"keys": sorted(original_refs[s])} if s != "has_deva_letters" else {})}
              for s in ORIGINAL_STATES}}


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("source")
    parser.add_argument("--canto", type=int, choices=TOTALS, required=True)
    parser.add_argument("--edition", default="sb-ru")
    args = parser.parse_args()
    with gzip.open(args.source,"rt",encoding="utf8") as stream:
        report = check(json.load(stream), args.canto,args.edition)
    print(json.dumps(report,ensure_ascii=False))
    raise SystemExit(bool(report["errors"]))

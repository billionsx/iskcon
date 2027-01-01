"""Сверка песней 1 и 2 по локальной выгрузке. Никаких текстов в журнале."""
import argparse
import gzip
import json
import re
from collections import Counter, defaultdict

# Страницы / номера / комментарии, ведомости №26 (8268041650, 8276182889).
BASE = {
    1: [(23,23,23),(33,34,33),(44,44,42),(31,33,30),(40,40,40),
        (38,38,34),(56,58,48),(52,52,51),(48,49,47),(33,36,29),
        (37,39,37),(36,36,32),(59,60,53),(41,44,24),(48,51,44),
        (29,36,28),(43,45,42),(49,50,47),(39,40,36)],
    2: [(39,39,36),(37,37,35),(20,25,20),(24,25,23),(38,42,38),
        (40,46,36),(50,53,49),(29,29,26),(46,46,43),(47,51,42)],
}
NO_SCRIPT = {1: {"sb.1.16.25"}, 2: {"sb.2.8.8"}}
REFERENCE = {1: {"sb.1.19.40"}, 2: {"sb.2.6.25", "sb.2.6.40-41", "sb.2.10.51"}}


def check(data, canto, edition="sb-ru"):
    if data["work"] != "sb":
        raise ValueError("work")
    rows = defaultdict(list)
    for verse in data["verses"]:
        if verse["division_id"].startswith(f"sb.{canto}."):
            rows[verse["division_id"]].append(verse)
    bad, count, missing, marks = [], [], set(), {}
    if set(rows) != {f"sb.{canto}.{n}" for n in range(1,len(BASE[canto])+1)}:
        bad.append("chapter set")
    for chapter, expected in enumerate(BASE[canto],1):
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
            if not v.get("devanagari") or not v["devanagari"].strip():
                missing.add(ref)
            if not v.get("translit") or not v.get("tokens") or not (t.get("translation") or "").strip():
                bad.append(ref + " missing field")
            p = t.get("purport") or ""
            annotated += bool(p.strip())
            if ref in REFERENCE[canto]:
                marks[ref] = {"chars": len(p), "line_lengths": list(map(len,p.splitlines())),
                              "joins": len(re.findall(r"[.:;!?…,](?=[^\W\d_])",p)),
                              "end_marker": p.find("КОНЕЦ")}
        result = (len(rows[key]),last,annotated)
        count.append(result)
        if result != expected:
            bad.append(key + " count")
    if missing != NO_SCRIPT[canto]:
        bad.append("missing script set differs")
    if set(marks) != REFERENCE[canto]:
        bad.append("control reference missing")
    return {"canto": canto, "counts": count, "total": list(map(sum,zip(*count))),
            "missing_script": sorted(missing), "control": marks, "errors": bad}


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("source")
    parser.add_argument("--canto", type=int, choices=BASE, required=True)
    parser.add_argument("--edition", default="sb-ru")
    args = parser.parse_args()
    with gzip.open(args.source,"rt",encoding="utf8") as stream:
        report = check(json.load(stream), args.canto,args.edition)
    print(json.dumps(report,ensure_ascii=False))
    raise SystemExit(bool(report["errors"]))

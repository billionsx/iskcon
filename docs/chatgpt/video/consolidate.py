"""Bibliographic catalog. Offline only; never fetches media or grants rights."""
import csv
import datetime as dt
import json
import re
from collections import defaultdict
from pathlib import Path
from urllib.parse import urlsplit, parse_qs

ROOT = Path(__file__).resolve().parent


def rows(name):
    with (ROOT / name).open(encoding="utf-8", newline="") as f:
        for i, row in enumerate(csv.DictReader(f, delimiter="|"), 2):
            assert None not in row and None not in row.values(), (name, i)
            yield f"{name}:{i}", row


def key(url):
    p = urlsplit(url)
    host = p.hostname.removeprefix("www.")
    if host == "vimeo.com" and re.fullmatch(r"/\d+", p.path):
        return "vimeo-" + p.path[1:]
    if host == "youtube.com" and p.path == "/watch":
        v = parse_qs(p.query)["v"][0]
        assert re.fullmatch(r"[\w-]{11}", v), url
        return "youtube-" + v
    assert p.scheme in ("https", "http") and host
    return host + p.path + ("?" + p.query if p.query else "")


def date(s):
    if not s:
        return
    assert re.fullmatch(r"\d{4}(?:-\d{2}(?:-\d{2})?)?", s), s
    dt.date.fromisoformat(s + {4: "-01-01", 7: "-01", 10: ""}[len(s)])


def agree(values):
    v = sorted(set(filter(None, values)), key=lambda s: (len(s), s))
    if v and all(s == v[0] for s in v):
        return v[0]
    return ""


def main():
    grouped = defaultdict(list)
    primary = {}
    for name in ("A-vani-itv.psv", "D-archives-yt.psv", "D-clips.psv"):
        for ref, r in rows(name):
            if name == "D-clips.psv":
                r = dict(title=r["title"], url=r["youtube url"],
                         date=r["date"], place=r["place"], precision="day" if r["date"] else "unknown",
                         kind="other", notes="Source recording: " + r["source lecture"])
            date(r.get("date"))
            date(r.get("date_to"))
            k = key(r["url"])
            primary[k] = True
            grouped[k].append((ref, r))
    # Exact Vimeo IDs are duplicates of the same listing, not another film.
    with (ROOT / "vanimedia.psv").open() as file:
        for i, line in enumerate(file, 1):
            v, title = line.rstrip("\n").split("|", 1)
            assert v.isdigit()
            url = "https://vimeo.com/" + v
            grouped[key(url)].append((f"vanimedia.psv:{i}", dict(title=title, url=url)))
    # Explicit cross-listing from the same Vanimedia series only. Multipart,
    # clips and other uploads remain separate records pending human inspection.
    candidate = []
    for k, entries in list(grouped.items()):
        for ref, r in entries:
            if not ref.startswith("D-archives"):
                continue
            urls = re.findall(r"https?://[^\s;]+", r.get("other_urls", ""))
            matches = [key(u) for u in urls if re.fullmatch(r"https://vimeo.com/\d+", u)]
            if (len(urls) == 1 and len(matches) == 1
                    and "in vanimedia.psv" in r.get("notes", "")
                    and "NOT in vanimedia.psv" not in r.get("notes", "")
                    and matches[0] in grouped):
                candidate.append((k, matches[0]))
    for k, target in candidate:
        assert k != target and k in grouped
        grouped[target].extend(grouped.pop(k))
    result = []
    for k, entries in sorted(grouped.items()):
        # Keep all original claims at row level. If two sources give different
        # values, no selection is made. A single claim is not verified independently.
        values = lambda field: [r.get(field, "") for ref, r in entries]
        conflicts = [f for f in ("date", "date_to", "place", "precision", "kind", "duration")
                     if len(set(filter(None, values(f)))) > 1]
        discrepancy = any(re.search(r"title says|list says|not verified|possibly| or duplicate|discrep|conflict", n, re.I)
                          for n in values("notes"))
        date_start = "" if discrepancy or "date" in conflicts else agree(values("date"))
        date_end = "" if discrepancy or "date_to" in conflicts or not date_start else agree(values("date_to"))
        place = "" if discrepancy or "place" in conflicts else agree(values("place"))
        result.append(dict(id=k, title=entries[0][1]["title"], date=date_start,
                           date_to=date_end, precision=agree(values("precision")) if date_start else "unknown",
                           place=place, kind=agree(values("kind")) or "other",
                           author_claims=sorted(set(filter(None, values("author")))),
                           owner="unknown", owner_claims=sorted(set(filter(None, values("owner")))),
                           public_playback=False, rights_status="unverified",
                           source_urls=sorted(set(values("url"))), source_rows=[ref for ref, r in entries],
                           conflicts=conflicts, discrepancy_in_notes=discrepancy,
                           metadata_status="unverified-source-claims"))
    assert len({v["id"] for v in result}) == len(result)
    assert len({x for v in result for x in v["source_rows"]}) == sum(len(v["source_rows"]) for v in result)
    assert sum(len(v["source_rows"]) for v in result) == sum(1 for f in ("A-vani-itv.psv", "D-archives-yt.psv", "D-clips.psv") for _ in rows(f)) + len((ROOT/"vanimedia.psv").read_text().splitlines())
    assert len({u for v in result for u in v["source_urls"]}) == sum(len(v["source_urls"]) for v in result)
    assert not any(v["public_playback"] or v["owner"] != "unknown" for v in result)
    output = "\n".join(json.dumps(v, ensure_ascii=False, separators=(",", ":")) for v in result) + "\n"
    return output


if __name__ == "__main__":
    import sys
    output = main()
    path = ROOT / "catalog.jsonl"
    if "--check" in sys.argv:
        assert path.read_text(encoding="utf-8") == output, "Regenerate catalog.jsonl"
    else:
        path.write_text(output, encoding="utf-8")
    print(f"{len(output.splitlines())} bibliographic groups; reproducible; no playback granted")

"""Offline bibliography, not a count of original films and not permission to play."""
import csv
import datetime as dt
import io
import json
import re
import sys
from collections import defaultdict
from pathlib import Path
from urllib.parse import urlsplit, parse_qs, unquote

ROOT = Path(__file__).resolve().parent
FIELDS = "title|speaker|about|date|date_to|precision|place|language|kind|topic|duration|moments|author|owner|owner_evidence|url|other_urls|quality|color|sound|license|open_for_public|notes".split("|")
FILES = ("A-vani-itv.psv", "D-archives-yt.psv", "D-clips.psv")
KINDS = set("lecture walk conversation festival arrival kirtan installation documentary news tv compilation raw other".split())
# A catalogue page describing a box of films is not a video identity.
BOX = "https://exoticindia.com/product/audiovideo/iskcon-cinema-classics-early-films-of-hare-krishna-movement-1974-1986-set-of-two-dvds-video-icp077"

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
    dt.date.fromisoformat(s + {4:"-01-01",7:"-01",10:""}[len(s)])

# Single named scopes, not two-ended intervals. Preserve the raw source claims.
DARSHAN_SINGLE_SCOPE = {
    ("Darshan 2 Summer 1970", "1970"): "year",
    ("Darshan 8 Aug 1973", "1973-08"): "month",
    ("Darshan 13 March 1975", "1975-03"): "month",
    ("Darshan 14 May 1975", "1975-05"): "month",
    ("Darshan 16 July 1975", "1975-07"): "month",
    ("Darshan 17 March 1976", "1976-03"): "month",
    ("Darshan 18 July 1976", "1976-07"): "month",
}

def date_precision(record):
    if record["precision"] == "period" and not record["date_to"]:
        return DARSHAN_SINGLE_SCOPE.get((record["title"], record["date"]), "period")
    return record["precision"]

def uniq(values):
    return sorted(set(filter(None, values)))

def agree(values):
    v = uniq(values)
    return v[0] if len(v) == 1 else ""

def urls(value):
    return re.findall(r"https?://[^\s;]+", value)

def topic(title):
    # Expand only an explicit book/chapter/verse reference from a catalogue title.
    m = re.search(r"\b(?:lecture on|talk on)\s+(?:BG|Bhagavad-g[iī]t[aā])\s+(\d+)\.(\d+(?:[-–]\d+)?)\b", title, re.I)
    if m:
        return f"Bhagavad-gītā, chapter {m[1]}, verse {m[2]}"
    m = re.search(r"\b(?:lecture on|talk on)\s+(?:SB|Srimad Bhagavatam|Śrīmad-Bhāgavatam)\s+(\d+)\.(\d+)\.(\d+(?:[-–]\d+)?)\b", title, re.I)
    if m:
        return f"Śrīmad-Bhāgavatam, canto {m[1]}, chapter {m[2]}, verse {m[3]}"
    m = re.search(r"\bLecture on CC (Adi|Madhya|Antya)-lila (\d+)\.(\d+(?:[-–]\d+)?)\b", title, re.I)
    if m:
        part = {"adi":"Ādi","madhya":"Madhya","antya":"Antya"}[m[1].lower()]
        return f"Śrī Caitanya-caritāmṛta, {part}-līlā, chapter {m[2]}, verse {m[3]}"
    return ""

# Maintainer-reviewed evidence for a specific grouped recording, not a source's
# generic availability/licence notice. No entries are inferred from source rows.
RIGHTS_FIELDS = {"key", "owner", "basis", "evidence_url", "date"}
RIGHTS_BASIS = "owner-confirmed-bbt-permission"
GENERIC_EVIDENCE = {
    ("vanimedia.org", "/wiki/video"),
    ("vanimedia.org", "/wiki/category:video"),
    ("vanimedia.org", "/wiki/vanimedia:copyright"),
    ("prabhupada.com", "/about/aabout.html"),
}

def read_rights(path):
    def strict_object(pairs):
        result = {}
        for k, v in pairs:
            if k in result:
                raise ValueError("Duplicate rights JSON field")
            result[k] = v
        return result
    raw = json.loads(path.read_text(encoding="utf-8"), object_pairs_hook=strict_object)
    if not isinstance(raw, list):
        raise ValueError("Rights must be a list of reviewed entries")
    rights = {}
    for entry in raw:
        if not isinstance(entry, dict) or set(entry) != RIGHTS_FIELDS:
            raise ValueError("Invalid rights fields")
        if any(not isinstance(v, str) or not v or v != v.strip()
               or any(c in v for c in "|\r\n") for v in entry.values()):
            raise ValueError("Invalid rights value")
        k = entry["key"]
        if k in rights:
            raise ValueError(f"Duplicate rights key: {k}")
        if entry["owner"] != "BBT" or entry["basis"] != RIGHTS_BASIS:
            raise ValueError(f"No accepted publication basis: {k}")
        u = urlsplit(entry["evidence_url"])
        host = (u.hostname or "").removeprefix("www.").lower()
        if (u.scheme != "https" or not host or u.username is not None
                or u.password is not None or not u.path.strip("/")
                or any(c.isspace() for c in entry["evidence_url"])
                or (host, unquote(u.path).lower().rstrip("/")) in GENERIC_EVIDENCE):
            raise ValueError(f"Evidence must identify the recording: {k}")
        if not re.fullmatch(r"\d{4}-\d{2}-\d{2}", entry["date"]):
            raise ValueError(f"Invalid review date: {k}")
        dt.date.fromisoformat(entry["date"])
        rights[k] = entry
    return rights

def direct_video_key(url):
    # Recognize direct variants independently of the bibliography grouping.
    u = urlsplit(url)
    host = (u.hostname or "").removeprefix("www.").lower()
    parts = u.path.strip("/").split("/")
    if host in {"vimeo.com", "player.vimeo.com"}:
        if parts[-1].isdigit():
            return "vimeo-" + parts[-1]
    if host in {"youtube.com", "m.youtube.com", "youtube-nocookie.com", "youtu.be"}:
        if host == "youtu.be" and len(parts) == 1:
            v = parts[0]
        elif parts[0] == "watch":
            v = parse_qs(u.query).get("v", [""])[0]
        elif len(parts) == 2 and parts[0] in {"embed", "shorts", "live"}:
            v = parts[1]
        else:
            v = ""
        if re.fullmatch(r"[\w-]{11}", v):
            return "youtube-" + v
    return None


def check_rights_binding(k, entries):
    # A bibliography group can contain multiple variants. It must not inherit
    # permission from one primary URL to any other recording/edition.
    if not re.fullmatch(r"(?:vimeo-\d+|youtube-[\w-]{11})", k):
        raise ValueError(f"Rights require an individual direct video key: {k}")
    direct = {direct_video_key(r["url"]) for _,r in entries}
    alternate = {direct_video_key(u) for _,r in entries for u in urls(r.get("other_urls",""))}
    if direct != {k} or any(x is not None and x != k for x in alternate):
        raise ValueError(f"Rights cannot cover cross-listed video variants: {k}")


def consolidate(rights_path=None):
    rights = read_rights(ROOT / "rights.json" if rights_path is None else rights_path)
    grouped = defaultdict(list)
    known = []
    by_url = defaultdict(set)
    for name in FILES:
        for ref, r in rows(name):
            if name == "D-clips.psv":
                r = dict(title=r["title"],url=r["youtube url"],date=r["date"],place=r["place"],
                         precision="day" if r["date"] else "unknown",kind="other",
                         notes="Source recording: "+r["source lecture"],source_lecture=r["source lecture"])
            date(r.get("date"))
            date(r.get("date_to"))
            k = key(r["url"])
            by_url[k].add(r["title"])
            # Keep 8 named films distinct; the shared URL is bibliographic evidence.
            if r["url"] == BOX:
                k += "#" + r["title"]
            grouped[k].append((ref,r))
            known.append(ref)
    # Catalogue entries with same direct ID can be joined; shared non-video page
    # with multiple titles must be explicitly handled, never silently merged.
    for k, titles in by_url.items():
        assert len(titles) == 1 or k.startswith(("vimeo-", "youtube-")) or k == key(BOX), (k,titles)
    with (ROOT / "vanimedia.psv").open(encoding="utf-8") as f:
        for i,line in enumerate(f,1):
            v,title = line.rstrip("\n").split("|",1)
            assert v.isdigit()
            url = "https://vimeo.com/" + v
            ref = f"vanimedia.psv:{i}"
            grouped[key(url)].append((ref,dict(title=title,url=url)))
            known.append(ref)
    # Explicit cross-listings from the same collection: only one exact Vimeo ID.
    # Different URLs alone do not identify different films, nor prove identity.
    links = []
    for k, entries in list(grouped.items()):
        for ref,r in entries:
            if not ref.startswith("D-archives"):
                continue
            listed = urls(r.get("other_urls",""))
            refs = [key(u) for u in listed if re.fullmatch(r"https://vimeo.com/\d+",u)]
            if (len(listed)==len(refs)==1 and refs[0] in grouped and
                "in vanimedia.psv" in r.get("notes","") and "NOT in vanimedia.psv" not in r.get("notes","")):
                links.append((k,refs[0]))
    for k,target in links:
        assert k != target and k in grouped
        grouped[target].extend(grouped.pop(k))
    if set(rights) - set(grouped):
        raise ValueError("Rights contain an unknown catalogue key")
    for k in rights:
        check_rights_binding(k, grouped[k])
    records, proven = [], []
    for k,entries in sorted(grouped.items()):
        values=lambda field:[r.get(field,"") for _,r in entries]
        conflicts=[f for f in FIELDS if len(uniq(values(f)))>1 and f not in ("title","notes","url","other_urls","owner_evidence")]
        discrepancy=any(re.search(r"title says|list says|not verified|possibly| or duplicate|discrep|conflict",n,re.I) for n in values("notes"))
        rec = dict.fromkeys(FIELDS,"")
        rec["title"]=entries[0][1]["title"]
        rec["date"]="" if discrepancy else agree(values("date"))
        rec["date_to"]="" if discrepancy or not rec["date"] else agree(values("date_to"))
        rec["place"]="" if discrepancy else agree(values("place"))
        rec["precision"]=agree(values("precision")) if rec["date"] else "unknown"
        if not rec["precision"]: rec["precision"]="unknown"
        rec["precision"]=date_precision(rec)
        rec["kind"]=agree(values("kind")) or "other"
        rec["author"]=agree(values("author"))
        evidence=rights.get(k)
        rec["owner"]=evidence["owner"] if evidence else "unknown"
        rec["owner_evidence"]=(evidence["evidence_url"]+"; "+evidence["basis"]+"; "+evidence["date"]
                               if evidence else agree(values("owner_evidence")))
        rec["url"]=entries[0][1]["url"]
        alternate=uniq([*values("url"),*(u for raw in values("other_urls") for u in urls(raw))])
        rec["other_urls"]="; ".join(u for u in alternate if u!=rec["url"])
        for f in ("duration","quality","color","sound","license"):
            rec[f]=agree(values(f))
        # Normalize the spelling only; the original source rows remain verbatim.
        if rec["color"] == "colour":
            rec["color"] = "color"
        # A cross-listed YouTube title/duration are not evidence for the unavailable Vimeo cut.
        unresolved_introduction = (
            k == "vimeo-14569538"
            and set(values("url")) == {
                "https://vimeo.com/14569538",
                "https://www.youtube.com/watch?v=L5scQGExkvs",
            }
            and rec["date"] == "1972-05-29"
            and rec["precision"] == "unknown"
            and rec["duration"] == "26:30"
            and [(r["url"], r["duration"]) for _, r in entries if r.get("duration")]
                == [("https://www.youtube.com/watch?v=L5scQGExkvs", "26:30")]
            and any(r["url"] == "https://vimeo.com/14569538"
                    and "duration never seen" in r.get("notes", "")
                    for _, r in entries)
        )
        if unresolved_introduction:
            rec["date"] = ""
            rec["date_to"] = ""
            rec["duration"] = ""
        # Claude's reviewed event date for row 75; retain original titles in provenance.
        reviewed_sb126 = (
            k == "vimeo-14571748"
            and set(values("url")) == {
                "https://vimeo.com/14571748",
                "https://www.youtube.com/watch?v=qqOswMpELO0",
            }
            and rec["title"] == "Lecture on SB 1.2.6 -- New Vrindaban, September 5, 1972 (B/W)"
            and rec["date"] == "1972-09-05"
            and rec["precision"] == "day"
            and rec["place"] == "New Vrindaban, USA"
        )
        if reviewed_sb126:
            rec["date"] = "1972-09-04"
            rec["title"] = "Lecture on SB 1.2.6 -- New Vrindaban, September 4, 1972 (B/W)"
        rec["open_for_public"]=agree(values("open_for_public")) or "unknown"  # source visibility, NOT permission
        explicit_speaker=any(re.search(r"\bSrila Prabhupada(?:'s|’s)? (?:Arrival |Ratha-yatra |Srimad Bhagavatam )?Lecture\b",t,re.I) for t in values("title"))
        if explicit_speaker: rec["speaker"]="Śrīla Prabhupāda"
        if any(re.search(r"\b(?:following|documentary about) Srila Prabhupada\b|\bSrila Prabhupada documentary\b",t,re.I) for t in values("title")):
            rec["about"]="prabhupada"  # roster id, explicit title subject only
        rec["topic"]=agree(topic(t) for t in values("title")+values("source_lecture"))
        # Languages and timecodes cannot be inferred from titles alone.
        rec["notes"]="; ".join(uniq(values("notes")))
        if conflicts or discrepancy:
            rec["notes"] += ("; " if rec["notes"] else "") + "Unresolved source discrepancy; see provenance."
        if unresolved_introduction:
            rec["notes"] += ("; YouTube variant L5scQGExkvs claims the date 1972-05-29, "
                             "place Los Angeles and duration 26:30 in D-archives-yt.psv:7. "
                             "Date unresolved (see sample-2027-01-01.md); Vimeo duration unverified. "
                             "Do not transfer date or duration between variants.")
        if reviewed_sb126:
            rec["notes"] += ("; Reviewed event date 1972-09-04 (Vedabase transcript "
                             "https://vedabase.io/en/library/transcripts/720904sbnv/; "
                             "Claude acceptance #26 comment 8294856557). Source titles say 1972-09-05; "
                             "retained in provenance. Film edition and media availability not verified.")
        if rec["url"]==BOX:
            rec["notes"] += ("; " if rec["notes"] else "") + "Shared DVD set listing, not a direct individual film."
        assert all("|" not in v and "\n" not in v for v in rec.values()), (k,rec)
        records.append(rec)
        proven.append(dict(row=len(records)+1,key=k,source_rows=[ref for ref,_ in entries],source_titles=uniq(values("title")),source_urls=uniq(values("url")),
                           author_claims=uniq(values("author")),owner_claims=uniq(values("owner")),owner_evidence_claims=uniq(values("owner_evidence")),
                           conflicts={f:uniq(values(f)) for f in conflicts},discrepancy_in_notes=discrepancy))
        if evidence:
            proven[-1]["reviewed_rights"] = evidence
    # Regression: all source rows represented exactly once; common box listing
    # remains 8 films, while matched Vimeo/YouTube IDs remain one record.
    actual=[x for g in proven for x in g["source_rows"]]
    assert len(actual)==len(set(actual)) and set(actual)==set(known)
    box=[r for r in records if r["url"]==BOX]
    assert len(box)==len({r["title"] for r in box})==8
    assert links and all(any(g["key"]==target and
        any(key(u)==k for u in g["source_urls"]) for g in proven) for k,target in links)
    assert len({g["key"] for g in proven})==len(records)
    if any(r["owner"] != (rights[g["key"]]["owner"] if g["key"] in rights else "unknown")
           for r,g in zip(records,proven)):
        raise ValueError("Unreviewed recording owner")
    assert all(r["kind"] in KINDS and r["open_for_public"] in {"yes","no","gone","unknown"} for r in records)
    out=io.StringIO()
    out.write("|".join(FIELDS)+"\n")
    for r in records: out.write("|".join(r[f] for f in FIELDS)+"\n")
    return out.getvalue(), "\n".join(json.dumps(p,ensure_ascii=False,separators=(",",":")) for p in proven)+"\n",len(records),len(links)

if __name__=="__main__":
    psv,prov,count,links=consolidate()
    for filename,value in (("catalog.psv",psv),("provenance.jsonl",prov)):
        path=ROOT/filename
        if "--check" in sys.argv:
            assert path.read_text(encoding="utf-8")==value, f"Regenerate {filename}"
        else: path.write_text(value,encoding="utf-8")
    cleared = sum("reviewed_rights" in json.loads(line) for line in prov.splitlines())
    print(f"{count} bibliographic groups, 23 columns; {links} explicit cross-listings merged; 8 box films separate; {cleared} rights cleared")

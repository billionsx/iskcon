#!/usr/bin/env python3
"""Validate BBT intake candidates against the already checked textual card metadata; never fetch files."""
import json,re
from pathlib import Path
P=Path(__file__).resolve().parent
read=lambda f:json.loads((P/f).read_text(encoding="utf-8"))
bn,ct,ex=map(read,("bn163-intake.json","ct88-intake.json","ct88-intake-exceptions.json"))
bn_cards=read("bbt-bn-portfolio-metadata.json")
ct_cards=read("bbt-ct-portfolio-metadata.json")
def check(c,raw):
    assert c["node"]==raw["node"] and c["source"]==raw["source"]==f"https://images.bbtmedia.com/node/{c['node']}"
    assert c["reportedMaster"]=={"width":raw["width"],"height":raw["height"],"size":raw["reported_size"],"bytes":None}
    assert raw["bytes_exact"] is None and c["inventory"]=="unverified"
actual=[x for g in bn["candidateGroups"] for x in g["records"]]
raw={r["node"]:r for r in bn_cards}
assert len(actual)==len(raw)==bn["total"]==163 and bn["series"]==len(bn["candidateGroups"])==25
assert len({r["code"] for r in actual})==163
for r in actual:
    rr=raw[r["node"]];check(r,rr)
    m=re.fullmatch(r"SP-BN (\d{3})/(\d{3})",rr["id"])
    assert m and r["code"]==f"BN{m[1]}-{m[2]}" and max(rr["width"],rr["height"])>=3840 and min(rr["width"],rr["height"])>=2160
    assert r["date"] is r["place"] is r["photographer"] is None
raw={r["node"]:r for r in ct_cards["cards"]}
all_ct=ct["selected"]+ex["held"]
assert len(raw)==len(all_ct)==ct["totalSourceCards"]==88
assert len({r["node"] for r in all_ct})==88
assert len(ct["selected"])==34 and len(ex["held"])==54
assert len({r["code"] for r in ex["held"]})==28
assert ex["reasonCounts"]=={"multiple-card-variants":52,"unresolved-filename-format":1,"imagefolio-identity-conflict":1}
assert ex["variantPairs"]==ct_cards["variant_pairs"]
for r in all_ct:
    rr=raw[r["node"]];check(r,rr)
    assert r["filenameId"]==rr["filename_id"] and r["code"]==rr["id"] and r["knownNode"]==rr["known_node"]
for r in ct["selected"]:
    m=re.fullmatch(r"SP-CT(\d{1,3})/(\d{1,3})",r["filenameId"])
    assert m and r["code"]==f"CT{int(m[1]):02d}-{int(m[2]):03d}" and r["node"]==r["knownNode"]
    assert r["catalogueSourcePlace"]==r["group"]["place"] and r["catalogueSourceDate"]==r["group"]["date"]=="1976"
    assert r["group"]["datePrecision"]=="year" and r["group"]["sourceScope"]=="series-range"
    assert r["individualDate"] is r["individualPhotographer"] is None and not r["replaceExisting"]
assert bn["eligibleForDisplay"]==ct["eligibleForDisplayOrReplacement"]==0
print("163 BN unique source card IDs; 88 CT source cards = 34 matched master candidates + 54 held cards; no verified media or rights")

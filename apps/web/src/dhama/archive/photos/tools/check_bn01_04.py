#!/usr/bin/env python3
"""Verify the closed BN01-04 catalogue against the packed code registry, without photographs."""
import json
from pathlib import Path
P=Path(__file__).resolve().parent
ROOT=P.parents[2]/"persons/content/prabhupada"
read=lambda p: json.loads(p.read_text(encoding="utf-8"))
catalog=read(P/"bn01-04-catalogue.json")
exceptions=read(P/"bn01-04-exceptions.json")
meta=read(ROOT/"photos.json")
raw=[r for f in sorted(ROOT.glob("photos-[0-9].json")) for r in read(f)]
rows={r.split()[0]:r.split()[1:] for r in raw}
assert len(rows)==19321 and len(rows)==len(raw)
assert catalog["total"]==exceptions["total"]==797
codes=[]
for g,e in zip(catalog["groups"],exceptions["groups"]):
    assert g["series"]==e["series"] and g["count"]==e["count"]==len(g["codes"])
    assert g["sourceGallery"]==e["sourceGallery"] and g["sourceScope"]=="gallery-level"
    assert g["originalAndDerivatives"]=="unverified"
    assert all(g[k] is None for k in ("year","place","photographer","journalRow","individualSource","dimensions"))
    wanted=[f"{g['series']}-{n:03d}" for n in range(1,g["count"]+1)]
    assert g["codes"]==wanted and wanted[0]==e["first"] and wanted[-1]==e["last"]
    for code in wanted:
        assert rows[code]==["0","0"] and code.lower() not in meta["own"] and code not in meta["own"]
    codes.extend(wanted)
assert len(codes)==len(set(codes))==797
assert set(codes)=={c for c in rows if c.startswith("BN")}
assert meta["places"][0]==meta["dates"][0]==""
assert exceptions["known"]=={"codeRegistry":797,"galleryNames":4,"frameDates":0,"framePlaces":0,"framePhotographers":0,"frameDimensions":0,"physicalInventory":0}
print("BN01-04: 797 unique registry codes, 4 group sources, 0 known frame facts, no own-marked files")

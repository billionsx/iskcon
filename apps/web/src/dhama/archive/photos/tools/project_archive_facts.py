#!/usr/bin/env python3
"""Offline, metadata-only projection of CT14/CT08 facts for the compact fixture.
Actual images, bytes, rights and current object availability are deliberately absent.
"""
import argparse
import json
import re
import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
from compact_index import make_index, verify, Lookup, encoded, digest

JOURNAL = "https://yoga.krishna.com/sp/_index.pdf#page=1"
SOURCE_INDEX = "https://github.com/billionsx/iskcon/blob/28d5fe056295a004bde9622a497073b1410d4f6f/vani.json"
MANIFESTS = {
    "have": "https://github.com/billionsx/iskcon/blob/28d5fe056295a004bde9622a497073b1410d4f6f/have.json",
    "cut2": "https://github.com/billionsx/iskcon/blob/e6dbd44a9e4e01faa8a39598764c73b946fa9ecf/cut.json",
}
RANGES = (("CT14", 1, 216, "New York", "Visakha", 48),
          ("CT08", 7, 208, "Paris", "Murali Vadana", 21))
CODES = {f"{s}-{i:03}" for s, lo, hi, *_ in RANGES for i in range(lo, hi + 1)}

def load(path):
    def unique(pairs):
        out = {}
        for k, v in pairs:
            if k in out:
                raise ValueError("duplicate JSON field")
            out[k] = v
        return out
    return json.loads(path.read_text(encoding="utf-8"), object_pairs_hook=unique)

def select(rows, generation):
    out = {}
    for r in rows:
        code = r.get("key", "").upper()
        if code not in CODES:
            continue
        if code in out or r["file"] != code+".JPG" or r["key"] != code.lower() or r.get("g")!=code[:4] or not isinstance(r.get("url"),str) or not r["url"]:
            raise ValueError("invalid code")
        if generation == "cut2" and r.get("cut") != 2:
            raise ValueError("unexpected cut generation")
        if not re.fullmatch(r"[0-9a-fA-F]{40}", r["sha"]):
            raise ValueError("source identity absent")
        if any(type(r.get(k)) is not int or r[k] <= 0 for k in ("b","w","h","fw","fh","tw","th","fb","tb")):
            raise ValueError("invalid geometry")
        if r["fw"] > r["w"] or r["fh"] > r["h"] or r["tw"] > r["fw"] or r["th"] > r["fh"]:
            raise ValueError("unexpected source/derivative geometry")
        out[code] = r
    if set(out) != CODES:
        raise ValueError("incomplete series")
    return out

def claim(value, scope, source, **extra):
    return {"value":value, "scope":scope, "source":source, **extra}

def project_disputed_fields(meta, rows, group_claims, source_dict, row_facts, holds):
    """Build a detached safe projection. Holds are field-specific, keyed by exact code.
    Raw claims stay in conflict evidence; only active values enter the compact index.
    """
    import copy
    meta, rows, group_claims, source_dict, row_facts = copy.deepcopy(
        (meta, rows, group_claims, source_dict, row_facts))
    if not isinstance(holds, dict):
        raise ValueError("invalid holds")
    by_code = {r["code"]: i for i, r in enumerate(row_facts)}
    if len(by_code) != len(row_facts) or set(holds) - set(by_code):
        raise ValueError("unknown or duplicate hold code")
    for code, fields in holds.items():
        if not isinstance(fields, dict) or not fields or set(fields) - {"place", "date"}:
            raise ValueError("unknown held field")
        i = by_code[code]
        fact = row_facts[i]
        bits = rows[i].split(" ")
        if bits[0] != code:
            raise ValueError("hold code mismatch")
        group = copy.deepcopy(group_claims[fact["group"]])
        for field, ref in sorted(fields.items()):
            slot, dictionary = (1, "places") if field == "place" else (2, "dates")
            active = group[field]
            evidence = source_dict.get(ref)
            if (not active or active["value"] != meta[dictionary][int(bits[slot])]
                    or not evidence or evidence.get("kind") != "field-conflict"
                    or evidence.get("code") != code or evidence.get("field") != field
                    or evidence.get("raw_claim") != active
                    or not isinstance(evidence.get("label"), str) or not evidence["label"]
                    or not isinstance(evidence.get("label_ru"), str) or not evidence["label_ru"]
                    or active["source"] not in fact["source_refs"] or ref in fact["source_refs"]):
                raise ValueError("missing or inconsistent hold evidence")
            fact["source_refs"].append(ref)
            group[field] = None
            bits[slot] = "0"
        fact["field_holds"] = dict(fields)
        fact["group"] = len(group_claims)
        group_claims.append(group)
        rows[i] = " ".join(bits)
    # Remove orphan dictionary values and unused claim groups; facets must be active-only.
    for slot, dictionary in ((1, 'places'), (2, 'dates')):
        used = {0} | {int(r.split(' ')[slot]) for r in rows}
        old = meta[dictionary]
        ids = {j: i for i, j in enumerate(sorted(used))}
        meta[dictionary] = [old[j] for j in sorted(used)]
        for i, row in enumerate(rows):
            bits = row.split(' '); bits[slot] = str(ids[int(bits[slot])]); rows[i] = ' '.join(bits)
    ids = {j: i for i, j in enumerate(sorted({f['group'] for f in row_facts}))}
    group_claims = [group_claims[j] for j in ids]
    for f in row_facts: f['group'] = ids[f['group']]
    return meta, rows, group_claims, source_dict, row_facts

def build_facts(meta, rows, group_claims, source_dict, row_facts, generation):
    index, shards = make_index(meta, rows)
    verify(meta, rows, index, shards)
    if len(row_facts) != len(rows):
        raise ValueError("fact coverage")
    profiles, profile_ids, ord_groups, ord_geometry, aligned = [], {}, [], [], []
    for ordinal, (raw, fact) in enumerate(zip(rows, row_facts)):
        code = raw.split()[0]
        if fact["code"] != code:
            raise ValueError("fact identity mismatch")
        group = fact["group"]
        if type(group) is not int or not 0 <= group < len(group_claims):
            raise ValueError("invalid fact group")
        geometry = tuple(fact["geometry"])
        if len(geometry) != 4 or any(type(x) is not int or x <= 0 for x in geometry):
            raise ValueError("invalid profile")
        if geometry not in profile_ids:
            profile_ids[geometry] = len(profiles)
            profiles.append(list(geometry))
        geo = profile_ids[geometry]
        refs = fact["source_refs"]
        if len(refs) != len(set(refs)) or any(ref not in source_dict for ref in refs):
            raise ValueError("unknown/duplicate source")
        for field in ("place","date","group_photographer","individual_photographer"):
            c = group_claims[group].get(field)
            if c is not None and (c["source"] not in refs or "status" in c):
                raise ValueError("field claim has no source")
        holds = fact.get("field_holds", {})
        if not isinstance(holds, dict) or set(holds) - {"place", "date"}:
            raise ValueError("invalid hold fields")
        for field, ref in holds.items():
            evidence = source_dict.get(ref)
            if (group_claims[group][field] is not None or ref not in refs or not evidence
                    or evidence.get("kind") != "field-conflict" or evidence.get("field") != field
                    or evidence.get("code") != code or not isinstance(evidence.get("raw_claim"), dict)
                    or evidence["raw_claim"].get("source") not in refs):
                raise ValueError("active or invalid held field")
        ord_groups.append(group); ord_geometry.append(geo)
        aligned.append({k:v for k,v in fact.items() if k!="geometry"} | {"geometry":geo})
    facts = {"schema":1,"generation":generation,"groups":group_claims,"sources":source_dict,
             "groupByOrdinal":ord_groups,"geometryProfiles":profiles,"geometryByOrdinal":ord_geometry,
             "holdsByOrdinal":[f.get("field_holds", {}) for f in row_facts],
             "availability":"unverified","permission":"unverified"}
    new_version = digest({"base":index["version"],"facts":facts,"aligned":aligned})
    index["version"]=new_version; index["archiveFacts"]=facts
    for i, shard in enumerate(shards):
        start=i*index["shardSize"];shard["version"]=new_version
        shard["archiveFacts"]=aligned[start:start+len(shard["rows"])]
    index["shardDigests"]=[digest(shard) for shard in shards]
    lookup=Lookup(index)
    for i, shard in enumerate(shards):
        for j, row in enumerate(shard["rows"]):
            code=row.split()[0];ordinal=i*index["shardSize"]+j
            assert lookup.hydrate(code,shard)[0]==row
            r=shard["archiveFacts"][j]
            assert r["code"]==code and r["group"]==ord_groups[ordinal] and r["geometry"]==ord_geometry[ordinal]
    return index, shards

def project(have_rows, cut_rows, bbt, generation):
    have=select(have_rows,"have");cut=select(cut_rows,"cut2")
    for code in CODES:
        if any(have[code][k]!=cut[code][k] for k in ("sha","b","w","h","file","g","url")):
            raise ValueError("source lineage conflict")
    chosen=have if generation=="have" else cut
    card_dict={}
    for c in bbt["cards"]:
        if c["id"] not in CODES:continue
        f=re.fullmatch(r"SP-CT(\d{1,3})/(\d{1,3})",c.get("filename_id",""))
        if (not f or f"CT{int(f[1]):02}-{int(f[2]):03}"!=c["id"] or c["id"] in card_dict or c["node"]!=c["known_node"] or c["bytes_exact"] is not None or c.get("source")!=f"https://images.bbtmedia.com/node/{c['node']}"):
            raise ValueError("unexpected master identity")
        card_dict[c["id"]]=c
    sources={
        "vani-index":{"kind":"source-catalogue","label":"Vanimedia source index","url":SOURCE_INDEX},
        "geometry":{"kind":"derivative-manifest","label":"Derivative metadata · "+generation,"url":MANIFESTS[generation]},
        "imagefolio-206":{"kind":"identity-conflict","label":"ImageFolio card 206 · identity hold","url":"https://yoga.krishna.com/cgi-bin/ImageFolio42/imageFolio.cgi?action=view&image=CT14-050.jpg&img=40&link=Prabhupada_Photos&tt="},
    }
    for c in card_dict.values():
        sources[f"bbt-{c['node']}"]={"kind":"master-card","label":f"BBT node {c['node']} (dimension claim only)","url":c["source"]}
    meta={"places":["","New York","Paris"],"dates":["","1976"],"own":{}}
    groups=[];rows=[];facts=[]
    for series,lo,hi,place,author,line in RANGES:
        ref=f"journal-{line}"
        sources[ref]={"kind":"scanning-journal","label":f"Scanning journal · printed line {line}","url":JOURNAL,
                      "range":[f"{series}-{lo:03}",f"{series}-{hi:03}"]}
        group=len(groups)
        groups.append({
            "place":claim(place,"series-range",ref),
            "date":claim("1976","series-range",ref,precision="year"),
            "group_photographer":claim(author,"series-range",ref,role="photographer"),
            "individual_photographer":None,
        })
        for n in range(lo,hi+1):
            code=f"{series}-{n:03}"; r=chosen[code]
            rows.append(f"{code} {meta['places'].index(place)} 1")
            refs=[ref,"vani-index","geometry"];card=card_dict.get(code)
            master=None
            if card:
                refs.append(f"bbt-{card['node']}")
                master={"source":f"bbt-{card['node']}","width":card["width"],"height":card["height"],
                        "reported_size":card["reported_size"],"bytes_exact":None,"availability":"unverified","permission":"unverified"}
            hold=code=="CT14-050"
            if hold:refs.append("imagefolio-206")
            facts.append({"code":code,"group":group,"geometry":[r["tw"],r["th"],r["fw"],r["fh"]],
                          "source_refs":refs,"identity_hold":hold,"master_card":master})
    assert len(rows)==418 and len(card_dict)==35
    return build_facts(meta,rows,groups,sources,facts,generation)

def synthetic():
    meta={"places":["","Fixture Place"],"dates":["","2000","2000-04-02","2000-05"],"own":{}}
    groups=[
      {"place":claim("Fixture Place","series-range","fixture-range"),"date":claim("2000","series-range","fixture-range",precision="year"),"group_photographer":claim("Fixture group","series-range","fixture-range",role="photographer"),"individual_photographer":None},
      {"place":claim("Fixture Place","individual","fixture-individual"),"date":claim("2000-04-02","individual","fixture-individual",precision="day"),"group_photographer":None,"individual_photographer":claim("Fixture individual","individual","fixture-individual",role="photographer")},
      {"place":None,"date":None,"group_photographer":None,"individual_photographer":None},
      {"place":claim("Fixture Place","individual","fixture-individual"),"date":claim("2000-05","individual","fixture-individual",precision="month"),"group_photographer":None,"individual_photographer":None},
    ]
    sources={"fixture-range":{"kind":"synthetic","label":"Fixture range source","url":"https://example.invalid/range"},
             "fixture-individual":{"kind":"synthetic","label":"Fixture individual source","url":"https://example.invalid/individual"}}
    rows=["CT99-001 1 1","CT99-002 1 2","CT99-003 0 0","CT99-004 1 3"]
    facts=[{"code":row.split()[0],"group":i,"geometry":[300+i,400,600+i,800],"source_refs":refs,
            "identity_hold":False,"master_card":None} for i,(row,refs) in enumerate(zip(rows,[["fixture-range"],["fixture-individual"],[],["fixture-individual"]]))]
    return build_facts(meta,rows,groups,sources,facts,"synthetic")

def main():
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument("--have",type=Path);p.add_argument("--cut",type=Path);p.add_argument("--bbt",type=Path)
    p.add_argument("--generation",choices=("have","cut2","synthetic"),required=True);p.add_argument("--out",type=Path,required=True)
    a=p.parse_args();out=a.out.resolve()
    if any((d/".git").exists() for d in [out,*out.parents]):raise ValueError("Projection must stay outside Git checkout")
    if a.generation=="synthetic":index,shards=synthetic()
    else:
        if not all((a.have,a.cut,a.bbt)):p.error("--have, --cut, --bbt required")
        index,shards=project(load(a.have),load(a.cut),load(a.bbt),a.generation)
    out.mkdir(exist_ok=False)
    (out/"index.json").write_bytes(encoded(index))
    for s in shards:(out/f"shard-{s['shard']:05d}.json").write_bytes(encoded(s))
    (out/"fixture-info.json").write_text(json.dumps({"count":index["count"],"metadata_projection":True,"generation":a.generation,"synthetic_images":True}))
    print(json.dumps({"count":index["count"],"fact_groups":len(index["archiveFacts"]["groups"]),"geometry_profiles":len(index["archiveFacts"]["geometryProfiles"]),"shards":len(shards),"generation":a.generation,"media_verified":False}))
if __name__=="__main__":main()


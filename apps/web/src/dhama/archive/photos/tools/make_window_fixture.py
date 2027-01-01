#!/usr/bin/env python3
"""Generate artificial compact metadata; never reads a real catalogue or media."""
import argparse,json,sys,pathlib
sys.path.insert(0,str(pathlib.Path(__file__).resolve().parent.parent))
from compact_index import make_index,verify,encoded,report
p=argparse.ArgumentParser();p.add_argument("--count",type=int,choices=(19321,40000),required=True);p.add_argument("--out",type=pathlib.Path,required=True);a=p.parse_args()
out=a.out.resolve()
if any((d/".git").exists() for d in [out,*out.parents]):raise ValueError("Generated fixtures must stay outside Git checkout")
out.mkdir(parents=False,exist_ok=False)
regular=[f"CT{s:02d}-{n:03d}" for s in range(1,97) for n in range(1,1000)][:a.count-4]
codes=regular+["CT99-101","CT99-101113","CT99-113","W001"]
meta={"places":["","Fixture single","Fixture multi","Fixture queued"],"dates":["","2000","2001"],"own":{}}
rows=[]
for i,code in enumerate(codes):
 place=2 if any(start<=i<start+6 for start in (1024,1280,1536,1792)) else 3 if any(start<=i<start+8 for start in (2048,2304,2560)) else 1
 date=1+(i//350)%2
 rows.append(f"{code} {place} {date}")
 if i%997==0:meta["own"][code]=["fixture-source","fixture-copy","Fixture photographer "+str(i%3),"fixture-license-placeholder"]
index,shards=make_index(meta,rows);verify(meta,rows,index,shards)
(out/"index.json").write_bytes(encoded(index))
for shard in shards:(out/f"shard-{shard['shard']:05d}.json").write_bytes(encoded(shard))
(out/"fixture-info.json").write_text(json.dumps({"count":a.count,"middle":codes[a.count//2],"last":codes[-1]}))
print(json.dumps(report(meta,rows,index,shards),sort_keys=True))

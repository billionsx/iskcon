from project_archive_facts import *
from copy import deepcopy
from pathlib import Path
import argparse
p=argparse.ArgumentParser();p.add_argument("--out",type=Path,required=True);a=p.parse_args();out=a.out.resolve()
if any((d/".git").exists() for d in [out,*out.parents]): raise ValueError("fixture must stay outside Git checkout")
out.mkdir(exist_ok=False)
meta={"places":["","Paris","New York","Amnabad","Ahmedabad","Sanand"],"dates":["","2000","2001-04-02","2002","2003"],"own":{}}
ref="fixture-range"
source={ref:{"kind":"scanning-journal","label":"Synthetic journal","url":"https://example.invalid/range","range":["CT99-001","CT99-006"]}}
pairs=[(1,1),(2,2),(3,3),(4,4),(5,4),(1,1)]
groups=[{"place":claim(meta["places"][p],"series-range",ref),"date":claim(meta["dates"][d],"series-range",ref,precision="day" if d==2 else "year"),"group_photographer":None,"individual_photographer":None} for p,d in pairs]
rows=[f"CT99-{i+1:03} {p} {d}" for i,(p,d) in enumerate(pairs)]
facts=[{"code":r.split()[0],"group":i,"geometry":[300,400,600,800],"source_refs":[ref],"identity_hold":False,"master_card":None} for i,r in enumerate(rows)]
holds={}
for i,fields in [(0,["date"]),(1,["place"]),(2,["place","date"]),(3,["place"])]:
 code=facts[i]["code"]; holds[code]={}
 for field in fields:
  tag=f"hold-{i}-{field}"; raw=groups[i][field]
  source[tag]={"kind":"field-conflict","field":field,"code":code,"raw_claim":raw,"label":f"Disputed {field}: {raw['value']}","label_ru":f"Спорное поле {field}: {raw['value']}","url":"https://example.invalid/hold"}
  holds[code][field]=tag
original=deepcopy((meta,rows,groups,source,facts))
arg=project_disputed_fields(meta,rows,groups,source,facts,holds)
assert (meta,rows,groups,source,facts)==original
idx,ss=build_facts(*arg,"synthetic")
assert len(idx["dates"])==4 and "2002" not in idx["dates"] and "Amnabad" not in idx["places"] and "New York" not in idx["places"] and "Ahmedabad" not in idx["places"]
(out/"index.json").write_bytes(encoded(idx))
for s in ss:(out/f"shard-{s['shard']:05d}.json").write_bytes(encoded(s))
for mode in ["unknown", "bad-field", "bad-ref", "wrong-code", "wrong-value", "raw-source", "missing-label"]:
 h=deepcopy(holds);sr=deepcopy(source)
 if mode=="unknown": h["CT99-999"]={"date":"hold-0-date"}
 elif mode=="bad-field":h["CT99-001"]={"author":"hold-0-date"}
 elif mode=="bad-ref":h["CT99-001"]={"date":"nonexistent"}
 elif mode=="wrong-code":sr["hold-0-date"]["code"]="CT99-002"
 elif mode=="wrong-value":sr["hold-0-date"]["raw_claim"]=dict(sr["hold-0-date"]["raw_claim"],value="9999")
 elif mode=="raw-source":sr["hold-0-date"]["raw_claim"]=dict(sr["hold-0-date"]["raw_claim"],source="nonexistent")
 else:del sr["hold-0-date"]["label_ru"]
 try: project_disputed_fields(meta,rows,groups,sr,facts,h)
 except ValueError:pass
 else:raise AssertionError(mode)
print("7 projection guards, input unchanged, orphan values excluded")

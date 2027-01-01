#!/usr/bin/env python3
"""Generate only synthetic wide-ID/compound-search fixtures outside Git."""
import argparse, json
from pathlib import Path
import sys
sys.path.insert(0,str(Path(__file__).resolve().parent.parent))
from compact_index import make_index,verify,encoded,report

p=argparse.ArgumentParser()
p.add_argument("--out",type=Path,required=True)
a=p.parse_args()
out=a.out.resolve()
if any((d/".git").exists() for d in [out,*out.parents]):
    raise ValueError("Generated fixtures must stay outside Git checkout")
out.mkdir(parents=False,exist_ok=False)
n=40000
extra=['BN175-006','BN175-007','BN175-106','BN175-601','BN89-001','BN089-001','BN172-001','BN172-002','CT99-101','CT99-101113','W001','BN175-999']
regular=[f'CT{s:02d}-{i:03d}' for s in range(1,97) for i in range(1,1000)][:n-len(extra)]
# Names here are lexical fixtures, not assertions about any photographs.
meta={'places':['','Fixture single','New York','Fixture other'],'dates':['','2000','2001','2000-04-01'],'own':{}}
rows=[f'{code} 1 {1+(i//350)%2}' for i,code in enumerate(regular)]
for code in extra:
    place=2 if code in ['BN175-006','BN175-007','BN175-106','BN89-001','BN089-001','BN172-001','BN172-002','CT99-101','CT99-101113','W001'] else 3
    date=3 if code=='BN175-007' else 1 if code!='BN175-106' else 2
    rows.append(f'{code} {place} {date}')
    author='Viśākhā' if code in ['BN175-006','BN175-106','BN89-001','BN172-001','W001'] else 'Fixture photographer'
    meta['own'][code]=['fixture-source','fixture-copy',author,'fixture-license-placeholder']
idx,shards=make_index(meta,rows)
look=verify(meta,rows,idx,shards)
assert len(rows)==40000 and len(look.by_code)==40000
assert all(any(s[0]==prefix for s in idx['spans']) for prefix in ('BN175','BN172','BN089'))
assert not any(x[0].startswith('BN175') for x in idx['opaque'])
assert all(look.exact(x) is not None for x in extra) and look.exact('BN175-008') is None
(out/'index.json').write_bytes(encoded(idx))
(out/'fixture-info.json').write_text(json.dumps({'count':n,'synthetic':True}))
for x in shards:
    (out/f'shard-{x["shard"]:05d}.json').write_bytes(encoded(x))
print(json.dumps(report(meta,rows,idx,shards)))


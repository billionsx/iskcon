#!/usr/bin/env python3
"""Build an identity-only local manifest from existing packed catalogue metadata."""
import argparse, collections, hashlib, json, pathlib, re, subprocess
from dry_run import canonical_code
ROOT="apps/web/src/dhama/persons/content/prabhupada/"
def read_codes(path):
 if path is None:return None
 x=json.loads(pathlib.Path(path).read_text())
 if isinstance(x,dict):
  x=[f"{g}-{n:03d}" for g,rs in x.items() for a,b in rs for n in range(a,b+1)]
 if not isinstance(x,list) or not all(isinstance(c,str) for c in x) or len(set(x))!=len(x):
  raise ValueError("Expected unique explicit code strings or series-to-inclusive-ranges mapping")
 return set(x)
def build(packed,own_codes,vani=None,have=None,revision=None):
 records=[];codes=set();nodes=collections.defaultdict(list);aliases=collections.defaultdict(list);buckets=collections.Counter()
 for row in packed:
  f=row.split(" ")
  if len(f) not in (3,4,5):raise ValueError("Invalid packed row")
  code=f[0]
  if code in codes:raise ValueError("Duplicate catalogue code: "+code)
  codes.add(code);vm=f[3] if len(f)>=4 and f[3]!="-" else None;node=f[4] if len(f)==5 else None
  if vm:
   if not re.fullmatch("[0-9a-f]{2}",vm):raise ValueError("Invalid Vani bucket")
   buckets[vm]+=1
  if node:
   if not re.fullmatch("[1-9]\\d*",node):raise ValueError("Invalid BBT node")
   nodes[node].append(code)
  m=re.fullmatch(r"(CT|BN)(\d{2})-(\d{3})",code)
  if m:
   family,series,serial=m.groups();series=int(series);serial=int(serial);kind="archive_code";aliases[canonical_code(code)].append(code)
  elif re.fullmatch(r"W\d{3}",code):family="W";series=serial=None;kind="own_code_no_archive_equivalence"
  else:family=code[:2];series=serial=None;kind="opaque_no_split"
  records.append({"code":code,"family":family,"series":series,"serial":serial,"kind":kind,"bbt_node":node,"vani_bucket":vm,"vani_index":None if vani is None else code in vani,"have":None if have is None else code in have,"own":code in own_codes})
 for name,s in (("own",own_codes),("vani",vani),("have",have)):
  if s is not None and not s<=codes:raise ValueError(name+" contains codes absent from catalogue; review separately")
 if have is not None and vani is not None and not have<=vani:raise ValueError("have contains codes absent from supplied Vani index; review separately")
 summary={"total":len(records),"families":dict(collections.Counter(r["family"] for r in records)),"kinds":dict(collections.Counter(r["kind"] for r in records)),"bbt_node_rows":sum(map(len,nodes.values())),"bbt_node_unique":len(nodes),"bbt_node_collisions":{n:x for n,x in nodes.items() if len(x)>1},"canonical_alias_collisions":{n:x for n,x in aliases.items() if len(x)>1},"vani_bucket_count":len(buckets),"vani_bucket_max":max(buckets.values(),default=0),"vani_export_count":None if vani is None else len(vani),"have_export_count":None if have is None else len(have),"own_code_count":len(own_codes),"vani_bucket_export_disagreement":None if vani is None else sorted(r["code"] for r in records if bool(r["vani_bucket"])!=r["vani_index"]),"no_have_no_own":None if have is None else len(codes-have-own_codes)}
 return {"revision":revision,"scope":"Identity metadata only; no evidence of physical files, rights, dimensions or visual identity. Null export flag means not supplied.","summary":summary,"records":records}
def main():
 p=argparse.ArgumentParser();p.add_argument("--repo",required=True);p.add_argument("--revision",required=True);p.add_argument("--vani-index");p.add_argument("--have");p.add_argument("--output",required=True);a=p.parse_args()
 def read_git(name):return json.loads(subprocess.check_output(["git","-C",a.repo,"show",a.revision+":"+ROOT+name]))
 rev=subprocess.check_output(["git","-C",a.repo,"rev-parse",a.revision],text=True).strip()
 meta=read_git("photos.json");packed=[row for i in range(5) for row in read_git(f"photos-{i}.json")]
 result=build(packed,set(meta["own"]),read_codes(a.vani_index),read_codes(a.have),rev)
 b=json.dumps(result,sort_keys=True,separators=(",",":"),ensure_ascii=False).encode()+b"\n"
 pathlib.Path(a.output).write_bytes(b)
 print(json.dumps(result["summary"],sort_keys=True,ensure_ascii=False));print("sha256",hashlib.sha256(b).hexdigest())
if __name__=="__main__":main()

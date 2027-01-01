#!/usr/bin/env python3
"""Dry-run join: proposed master metadata only. Does not read images, fetch URLs, or alter catalogue."""
import argparse, collections, json, pathlib, re, sys
def canonical_code(value):
 if not isinstance(value,str): return None
 v=value.strip().upper()
 m=re.fullmatch(r"(?:SP-)?(CT|BN)0*(\d{1,2})[-/ ]0*(\d{1,3})(?:\.JPG)?",v)
 if not m:m=re.fullmatch(r"(CT|BN)-SP +0*(\d{1,2})[-/ ]0*(\d{1,3})(?:\.JPG)?",v)
 if not m:return None
 f,s,n=m.groups(); return f"{f}{int(s):02d}-{int(n):03d}"
def valid_dim(x):return isinstance(x,int) and not isinstance(x,bool) and x>0
def dry_run(manifest,baseline,proposed):
 records=manifest["records"]; bycode={x["code"]:x for x in records}; assert len(bycode)==manifest["summary"]["total"]
 nodes=collections.defaultdict(list)
 for x in records:
  if x["bbt_node"] is not None:nodes[x["bbt_node"]].append(x["code"])
 report=[]
 for i,x in enumerate(proposed):
  # Reject implicit null/empty identities, unknown node namespaces, and conflicting known keys.
  notes=[]; identity=[]; code=None
  if not isinstance(x,dict):report.append({"row_id":None,"input_index":i,"code":None,"issues":["invalid_row"],"candidate":False,"can_replace":False,"rights":"unverified"});continue
  raw=x.get("archive_code"); b=x.get("bbt_node"); ns=x.get("node_namespace")
  if raw is not None:
   c=canonical_code(raw)
   if c is None or c not in bycode:notes.append("unknown_or_opaque_archive_code")
   elif bycode[c]["kind"]!="archive_code":notes.append("not_archive_code")
   else:identity.append(c)
  if b is not None:
   if ns!="bbtmedia" or not isinstance(b,str) or not re.fullmatch(r"[1-9]\d*",b):notes.append("invalid_node_namespace_or_format")
   elif len(nodes.get(b,[]))!=1:notes.append("unknown_or_ambiguous_bbt_node")
   else:identity.append(nodes[b][0])
  if raw is None and b is None:notes.append("missing_identity")
  if len(set(identity))>1:notes.append("code_node_conflict")
  if len(set(identity))==1:
   code=identity[0]
   if bycode[code]["kind"]!="archive_code":notes.append("opaque_or_nonarchive_node")
  valid_identity=bool(code) and not notes
  digest=x.get("sha256"); good_digest=isinstance(digest,str) and bool(re.fullmatch(r"[a-fA-F0-9]{64}",digest)) and digest!="0"*64
  if not good_digest:notes.append("missing_or_invalid_sha256")
  w,h=x.get("width"),x.get("height")
  if not (valid_dim(w) and valid_dim(h)):notes.append("missing_or_invalid_dimensions")
  if not valid_dim(x.get("bytes")):notes.append("missing_or_invalid_byte_size")
  row=x.get("record_id");variant=x.get("variant_id");source=x.get("source_id")
  for k,val in (("record_id",row),("variant_id",variant),("source_id",source),("provenance",x.get("provenance"))):
   if not isinstance(val,str) or not val.strip():notes.append("missing_"+k)
  role=x.get("variant_role")
  if role not in ("master","derivative","unknown"):notes.append("invalid_variant_role")
  if role!="master":notes.append("not_master_candidate")
  quality="unknown"
  if code and valid_dim(w) and valid_dim(h):
   old=baseline.get(code)
   if old:
    ow,oh=old
    if w==ow and h==oh:quality="same_dimensions"
    elif w>=ow and h>=oh:quality="larger_dimensions_only"
    elif w<=ow and h<=oh:quality="smaller_dimensions"
    else:quality="incomparable_dimensions"
   else:quality="baseline_unavailable"
  if quality in ("smaller_dimensions","same_dimensions","incomparable_dimensions","baseline_unavailable","unknown"):notes.append(quality)
  rights="claimed_review_required" if isinstance(x.get("rights_evidence"),str) and x["rights_evidence"].strip() else "unverified"
  r={"row_id":row,"input_index":i,"code":code,"identity_candidate":valid_identity,"variant_id":variant,"source_id":source,"variant_role":role,"width":w,"height":h,"sha256":digest.lower() if good_digest else None,"quality":quality,"issues":notes,"rights":rights,"candidate":False,"can_replace":False}
  report.append(r)
 # Same variant key or record ID cannot represent different bytes/records implicitly.
 row_ids=collections.defaultdict(list);variant_ids=collections.defaultdict(list);hashes=collections.defaultdict(list)
 for r in report:
  if isinstance(r.get("row_id"),str) and r["row_id"]:row_ids[r["row_id"]].append(r)
  if r.get("code") and all(isinstance(r.get(k),str) and r[k] for k in ("variant_id","source_id")):variant_ids[(r["code"],r["source_id"],r["variant_id"])].append(r)
  if r.get("sha256"):hashes[r["sha256"]].append(r)
 for rows in row_ids.values():
  if len(rows)>1:
   for r in rows:r["issues"].append("duplicate_record_id")
 for rows in variant_ids.values():
  if len(rows)>1:
   for r in rows:r["issues"].append("duplicate_variant_id")
 for rows in hashes.values():
  linked={r["code"] for r in rows if r.get("code")}
  if len(linked)>1:
   for r in rows:r["issues"].append("same_checksum_different_codes")
  elif len(rows)>1:
   for r in rows:r["issues"].append("same_checksum_repeated_variant")
 for r in report:
  # A candidate is metadata-complete and strictly dimensions-larger; it still requires human provenance/content/rights validation.
  r["issues"]=sorted(set(r["issues"]))
  r["candidate"]=bool(r.get("identity_candidate")) and not r["issues"]
  r["disposition"]="manual_review_metadata_candidate" if r["candidate"] else "hold"
  r["can_replace"]=False
 return {"scope":"DRY RUN: supplied digests not verified against bytes, legal rights never granted, no automatic replacements","total":len(report),"identity_candidates":sum(bool(r.get("identity_candidate")) for r in report),"metadata_candidates":sum(r["candidate"] for r in report),"replace_allowed":0,"rights_granted":0,"issue_counts":dict(sorted(collections.Counter(s for r in report for s in r["issues"]).items())),"records":report}
def main():
 p=argparse.ArgumentParser();p.add_argument("--catalogue",required=True);p.add_argument("--baseline",required=True);p.add_argument("--proposed",required=True);p.add_argument("--output",required=True);a=p.parse_args()
 load=lambda x:json.loads(pathlib.Path(x).read_text())
 manifest=load(a.catalogue);baseline=load(a.baseline);proposed=load(a.proposed)
 if not isinstance(proposed,list):p.error("proposed must be a JSON array")
 out=dry_run(manifest,baseline,proposed);pathlib.Path(a.output).write_text(json.dumps(out,ensure_ascii=False,sort_keys=True,indent=2)+"\n")
 print(json.dumps({k:v for k,v in out.items() if k!="records"},ensure_ascii=False,sort_keys=True))
 # Exit 0 means computation completed, never certification or release.
if __name__=="__main__":main()

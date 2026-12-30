#!/usr/bin/env python3
"""Pre-release evidence gate for Apple.com / iOS 27.3.1.
Checks completeness and linkage, never invents measurements or verifies truth of manual claims.
Usage: python3 tools/dhama/apple-evidence-check.py path/to/evidence.json
"""
import json,sys
from pathlib import Path
AREAS=("architecture","function","navigation","layers","motion","visual","typography","accessibility")
SIZES={390,820,1440}
LANGUAGES={"ru","en","hi","bn"}
def verify(d):
 bad=[]
 def need(ok,msg):
  if not ok:bad.append(msg)
 need(bool(d.get("release")),"missing release/commit identity")
 need(isinstance(d.get("blocks"),list) and bool(d["blocks"]),"no blocks")
 for block in d.get("blocks",[]):
  key=block.get("id","(missing block)")
  need(key!="(missing block)",f"{key}: missing block identity")
  rows=block.get("areas",{})
  need(set(rows)==set(AREAS),f"{key}: missing or unexpected areas; expected {', '.join(AREAS)}")
  for area in AREAS:
   row=rows.get(area,{})
   if row.get("status")=="not-applicable":
    need(bool(row.get("reason")) and bool(row.get("evidence")),f"{key}/{area}: not applicable needs rationale and reviewed evidence")
    continue
   need(row.get("status")=="verified",f"{key}/{area}: not verified ({row.get('status','missing')})")
   for field in ("reference","reference_date","reference_environment","scenario","reference_observed","target_observed","evidence"):
    need(bool(row.get(field)),f"{key}/{area}: missing {field}")
   need(bool(row.get("reference","").startswith(("https://www.apple.com/","https://developer.apple.com/","https://support.apple.com/","apple-ios27.3.1:"))),f"{key}/{area}: reference not identified as Apple")
   need(set(row.get("widths",[]))>=SIZES,f"{key}/{area}: missing viewport evidence")
   need(set(row.get("languages",[]))>=LANGUAGES,f"{key}/{area}: missing language evidence")
   need(row.get("ios_system") in ("applicable","not-applicable"),f"{key}/{area}: iOS applicability not recorded")
   if row.get("ios_system")=="applicable":
    need(row.get("ios_version")=="27.3.1" and row.get("ios_environment") in ("device","simulator") and bool(row.get("ios_evidence")),f"{key}/{area}: missing actual iOS 27.3.1 device/simulator evidence")
   elif row.get("ios_system")=="not-applicable":
    need(bool(row.get("ios_reason")),f"{key}/{area}: iOS non-applicability requires rationale")
 return bad
if __name__=="__main__":
 if len(sys.argv)!=2:raise SystemExit("Usage: apple-evidence-check.py <evidence.json>")
 d=json.loads(Path(sys.argv[1]).read_text())
 bad=verify(d)
 if bad:print("APPLE EVIDENCE NOT READY:\n- "+"\n- ".join(bad));raise SystemExit(1)
 print("Apple evidence record complete; real scenario/measurement review and existing release gates remain required.")

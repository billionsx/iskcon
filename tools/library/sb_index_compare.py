#!/usr/bin/env python3
"""Experimental local SB map comparison. No network, writes or release; only counts/IDs."""
import argparse, collections, gzip, hashlib, importlib.util, json, re, sys
from pathlib import Path

ROW=re.compile(r"^\| \[(\d+)\]\(https://vedabase\.io/ru/library/sb/(\d+)/(\d+)/\) \| (\d+) \| (\d+) \| (.*?) \|$")
REF=re.compile(r"sb\.(\d+)\.(\d+)\.(\d+)(?:-(\d+))?$")
MAP_SHA256="2d3d849c65d5c1cba48217b451969c212c14ee672df4302c62f88c2978ad6f0f"
AUDIT_SHA256="d55ba1ce4ba9096dc0f3568ffc87a1b785f1df0f5061338a0871123ab3f1fbb2"
# Pin the reviewed map. A new source map requires explicit review of the pin.
PENDING={"sb.5.16.20-21":"RU anchor label 20–2; EN label 20–21; inspect RU href in existing snapshot"}
def load_audit(path):
    if hashlib.sha256(path.read_bytes()).hexdigest()!=AUDIT_SHA256: raise ValueError("unreviewed base audit hash")
    sys.dont_write_bytecode=True
    spec=importlib.util.spec_from_file_location("p3_prior_sb_audit",path)
    mod=importlib.util.module_from_spec(spec);sys.modules[spec.name]=mod;spec.loader.exec_module(mod)
    return mod

def read_map(text,old):
    if hashlib.sha256(text.encode("utf-8")).hexdigest()!=MAP_SHA256: raise ValueError("unreviewed map hash")
    expected={}
    for line in text.splitlines():
        m=ROW.fullmatch(line)
        if not m:continue
        title,canto,ch,pages,numbers=map(int,m.groups()[:5])
        if title!=ch or not 3<=canto<=12 or (canto,ch) in expected:raise ValueError("map key")
        groups={}
        for segment in ([] if m[6]=="—" else m[6].split(", ")):
            q=re.fullmatch(r"(\d+)-(\d+)",segment)
            if not q:raise ValueError("map group")
            a,b=map(int,q.groups())
            if a<1 or b<=a or b>numbers or a in groups:raise ValueError("map span")
            groups[a]=b
        refs=[];used=set();i=1
        while i<=numbers:
            b=groups.get(i,i)
            if i in groups:used.add(i)
            refs.append(f"sb.{canto}.{ch}.{i}" + (f"-{b}" if b!=i else ""));i=b+1
        if len(refs)!=pages or used!=set(groups):raise ValueError("map overlap/count")
        expected[canto,ch]=(pages,numbers,refs)
    if set(expected)!={(c,h) for c in range(3,13) for h in range(1,old.TOTALS[c][0]+1)}:raise ValueError("map chapter set")
    for c in range(3,13):
        values=[v for (n,h),v in expected.items() if n==c]
        if (len(values),sum(x[0] for x in values),sum(x[1] for x in values))!=old.TOTALS[c]:raise ValueError("map canto count")
    if any(k not in expected[5,16][2] for k in PENDING):raise ValueError("pending map key")
    return expected

def check(data,canto,old,expected):
    original=old.check(data,canto)
    actual=collections.defaultdict(list);format_errors=[];bad_identity=[]
    for v in data["verses"]:
        div=v["division_id"]
        if not div.startswith(f"sb.{canto}."):continue
        key=v["id"];m=REF.fullmatch(key)
        if m is None or int(m[3])<1 or (m[4] is not None and int(m[4])<=int(m[3])):
            format_errors.append(key)
        elif f"sb.{m[1]}.{m[2]}"!=div or int(m[1])!=canto:bad_identity.append(key)
        actual[div].append(key)
    errors={}
    if format_errors:errors["invalid_ref_or_degenerate_range"]=format_errors
    if bad_identity:errors["wrong_division_identity"]=bad_identity
    missing=[];extra=[];order=[];changed=[]
    if canto>=3:
        legal={f"sb.{canto}.{h}" for c,h in expected if c==canto}
        extra.extend(ref for div,refs in actual.items() if div not in legal for ref in refs)
        for (_,ch),(p,n,refs) in ((k,v) for k,v in expected.items() if k[0]==canto):
            div=f"sb.{canto}.{ch}";got=actual.get(div,[])
            if len(got)!=p:changed.append({"chapter":div,"actual":len(got),"expected":p})
            diff1=collections.Counter(refs)-collections.Counter(got);diff2=collections.Counter(got)-collections.Counter(refs)
            missing.extend(diff1.elements());extra.extend(diff2.elements())
            if not diff1 and not diff2 and got!=refs:order.append(div)
        if missing:errors["missing_exact_ref"]=missing
        if extra:errors["unexpected_or_duplicate_ref"]=extra
        if order:errors["wrong_order_with_same_refs"]=order
        if changed:errors["independent_chapter_count"]=changed
    pending=[k for k in PENDING if k.startswith(f"sb.{canto}.")]
    return {"canto":canto,"legacy_errors":original["errors"],"legacy_counts":original["counts"],"exact_reference_errors":errors,
            "reference_granularity":"chapter_totals_only_1_2" if canto<=2 else "exact_group_ref_map_3_12",
            "pending_RU_href":pending,"independent_commentary_counts":"not_established_for_3_12" if canto>=3 else "existing_counts_only",
            "blocked":bool(original["errors"] or errors or pending)}

if __name__=="__main__":
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument("source",type=Path);p.add_argument("map",type=Path);p.add_argument("old",type=Path);p.add_argument("--canto",type=int,choices=range(1,13));a=p.parse_args()
    try:
        old=load_audit(a.old); expected=read_map(a.map.read_bytes().decode("utf8"),old)
        with gzip.open(a.source,"rt",encoding="utf8") as f:data=json.load(f)
        result=[check(data,c,old,expected) for c in ([a.canto] if a.canto else range(1,13))]
    except (OSError,ValueError,KeyError,TypeError,AttributeError) as e: print(json.dumps({"error":type(e).__name__}));raise SystemExit(2)
    print(json.dumps(result,ensure_ascii=False,sort_keys=True))
    raise SystemExit(int(any(x["blocked"] for x in result)))

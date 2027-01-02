#!/usr/bin/env python3
"""Experimental local SB map comparison. No network, writes or release; only counts/IDs."""
import argparse, collections, gzip, hashlib, importlib.util, json, re, sys
from pathlib import Path

ROW=re.compile(r"^\| \[(\d+)\]\(https://vedabase\.io/ru/library/sb/(\d+)/(\d+)/\) \| (\d+) \| (\d+) \| (.*?) \|$")
REF=re.compile(r"sb\.(\d+)\.(\d+)\.(\d+)(?:-(\d+))?$")
MAP_SHA256="ad5cdc3b96dcf0f26b3f38ae8fcb07ff9a3628037ad80bcf419d68c91bc2f0e9"
EARLY_MAP_SHA256="b511018317cb4fa01e98e3e609ee9ef463615fdc2d06ec04f4b5d176857a33e2"
AUDIT_SHA256="d55ba1ce4ba9096dc0f3568ffc87a1b785f1df0f5061338a0871123ab3f1fbb2"
AUDIT_SHA256_WITH_ORIGINAL_DIAGNOSTICS="a186d68badc052773df51d00e0b5b96e8565623d183a3b01352b33025db6adfa"
# Pin the reviewed map. A new source map requires explicit review of the pin.
# RU index 5.16: displayed 20–2, actual href /ru/library/sb/5/16/20-21/.
# The evidence closes only the numbered-group uncertainty.
PENDING={}
VERIFIED_HREF={"sb.5.16.20-21":"https://vedabase.io/ru/library/sb/5/16/20-21/"}
def load_audit(path):
    if hashlib.sha256(path.read_bytes()).hexdigest() not in {AUDIT_SHA256,AUDIT_SHA256_WITH_ORIGINAL_DIAGNOSTICS}: raise ValueError("unreviewed base audit hash")
    sys.dont_write_bytecode=True
    spec=importlib.util.spec_from_file_location("p3_prior_sb_audit",path)
    mod=importlib.util.module_from_spec(spec);sys.modules[spec.name]=mod;spec.loader.exec_module(mod)
    return mod

def read_map(text,old,early):
    if hashlib.sha256(text.encode("utf-8")).hexdigest()!=MAP_SHA256: raise ValueError("unreviewed map hash")
    if hashlib.sha256(early.encode("utf-8")).hexdigest()!=EARLY_MAP_SHA256: raise ValueError("unreviewed early map hash")
    expected={}
    for line in (early+"\n"+text).splitlines():
        m=ROW.fullmatch(line)
        if not m:continue
        title,canto,ch,pages,numbers=map(int,m.groups()[:5])
        if title!=ch or not 1<=canto<=12 or (canto,ch) in expected:raise ValueError("map key")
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
    if set(expected)!={(c,h) for c in range(1,13) for h in range(1,old.TOTALS[c][0]+1)}:raise ValueError("map chapter set")
    for c in range(1,13):
        values=[v for (n,h),v in expected.items() if n==c]
        if (len(values),sum(x[0] for x in values),sum(x[1] for x in values))!=old.TOTALS[c]:raise ValueError("map canto count")
    if any(k not in expected[5,16][2] for k in PENDING.keys() | VERIFIED_HREF.keys()):raise ValueError("reviewed map key")
    for c in (1,2):
        for h,(p,n,_) in enumerate(old.BASE[c],1):
            if expected[c,h][:2]!=(p,n):raise ValueError("early chapter totals")
        if not all(k in expected[int(k.split(".")[1]),int(k.split(".")[2])][2] for k in old.REFERENCE[c]|old.NO_SCRIPT[c]):
            raise ValueError("early known refs")
    if sum(sum("-" in ref for ref in v[2]) for v in expected.values())!=770:raise ValueError("group count")
    return expected

def known_refs(canto,old,expected):
    """Exact numbered metadata, including the RU 5.16 href."""
    return {ch:row[2] for (n,ch),row in expected.items() if n==canto}

INTRO_ORDER=("dedication","introduction","preface")

def check_sb1_intro(rows, has_file):
    """Only TOC/front matter metadata. Optional synthetic about is not a substitute."""
    errors={}
    def add(k,v):errors.setdefault(k,[]).append(v)
    ids=["sb.1."+n for n in INTRO_ORDER]
    actual=[row.get("id") for row in rows]
    known=[k for k in actual if k in ids]
    if known!=ids:add("sb1_intro_order_or_membership","expected dedication, introduction, preface")
    first=actual.index("sb.1.1") if "sb.1.1" in actual else len(actual)
    if any(k in ids for k in actual[first:]):add("sb1_intro_after_chapter_1","wrong position")
    for row in rows:
        k=row.get("id")
        if k not in ids:continue
        slug=k.rsplit(".",1)[1]
        if row.get("number")!=slug or type(row.get("prose")) is not int or row["prose"]!=1:
            add("sb1_intro_shape",k)
    for slug,k in zip(INTRO_ORDER,ids):
        if not has_file("1."+slug):add("sb1_intro_missing_read_file",k)
    return errors

def compare_compiled(root,selected,old,expected,base_refs):
    """Only metadata: filenames, numeric TOC and known source refs; no verse JSON."""
    toc=json.loads((root/"toc.json").read_text(encoding="utf8"))
    if not (root/"v").is_dir():raise ValueError("compiled v directory missing")
    errors={}
    def add(k,v):errors.setdefault(k,[]).append(v)
    groups=toc.get("divisions",[])
    if [g.get("slug") for g in groups]!=list(map(str,selected)):add("toc_cantos","wrong order/membership")
    actual=collections.Counter()
    for p in (root/"v").glob("*.json"):
        if not p.is_file():continue
        key="sb."+p.stem;m=REF.fullmatch(key)
        if not m or int(m[1]) not in selected or int(m[3])<1 or (m[4] is not None and int(m[4])<=int(m[3])):
            add("invalid_compiled_ref",p.stem);continue
        actual[key]+=1
    wanted=collections.Counter(base_refs)
    for ref in sorted((wanted-actual).elements()):add("missing_compiled_ref",ref)
    for ref in sorted((actual-wanted).elements()):add("unexpected_compiled_ref",ref)
    for n in selected:
        known=known_refs(n,old,expected)
        for ch,refs in known.items():
            got=collections.Counter({r:c for r,c in actual.items() if r.startswith(f"sb.{n}.{ch}.")})
            want=collections.Counter(refs)
            for ref in sorted((want-got).elements()):add("missing_independent_compiled_ref",ref)
            for ref in sorted((got-want).elements()):add("unexpected_independent_compiled_ref",ref)
        if n<=2:
            for ref in old.REFERENCE[n]|old.NO_SCRIPT[n]:
                if actual[ref]!=1:add("missing_known_compiled_ref",ref)
    ordered=[]
    for g in groups:
        c=g.get("slug")
        if g.get("id")!="sb."+str(c):add("toc_canto_id",str(c))
        if c=="1" and 1 in selected:
            for kind, ids in check_sb1_intro(g.get("chapters",[]),lambda ref:(root/"l"/(ref+".json")).is_file()).items():
                for key in ids:add(kind,key)
        for row in g.get("chapters",[]):
            k=row.get("id","")
            m=re.fullmatch(r"sb\.(\d+)\.(\d+)",k) if isinstance(k,str) else None
            if not m:
                # Named prose is outside the numbered index.
                if not isinstance(k,str) or not re.fullmatch(r"sb\.\d+\.[a-z0-9_-]+",k):add("toc_chapter_id","malformed")
                continue
            n,ch=map(int,m.groups());ordered.append(k)
            if str(n)!=c or n not in selected or not 1<=ch<=old.TOTALS[n][0]:
                add("toc_chapter_identity",k);continue
            count=old.BASE[n][ch-1][1] if n<=2 else expected[n,ch][1]
            if type(row.get("verses")) is not int or row["verses"]!=count:add("toc_number_count",k)
    if ordered!=[f"sb.{n}.{h}" for n in selected for h in range(1,old.TOTALS[n][0]+1)]:
        add("toc_chapter_order","wrong numeric chapter order/membership")
    return errors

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
    if canto in old.TOTALS:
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
    return {"canto":canto,"legacy_errors":original["errors"],"legacy_counts":original["counts"],"legacy_original_diagnostics":original.get("original_diagnostics"),"exact_reference_errors":errors,
            "reference_granularity":"exact_numbered_group_ref_map_1_12",
            "unverified_grouped_chapters":[],
            "pending_RU_href":pending,"independent_commentary_counts":"not_established_for_3_12" if canto>=3 else "existing_counts_only",
            "blocked":bool(original["errors"] or errors or pending)}

if __name__=="__main__":
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument("source",type=Path);p.add_argument("map",type=Path);p.add_argument("old",type=Path);scope=p.add_mutually_exclusive_group();scope.add_argument("--canto",type=int,choices=range(1,13));scope.add_argument("--through",type=int,choices=range(1,13));p.add_argument("--compiled",type=Path,help="optional existing revision directory, no verse JSON read");a=p.parse_args()
    try:
        old=load_audit(a.old); expected=read_map(a.map.read_bytes().decode("utf8"),old,(a.map.parent/"sb-ordinary-index-1-2.md").read_bytes().decode("utf8"))
        with gzip.open(a.source,"rt",encoding="utf8") as f:data=json.load(f)
        selected=[a.canto] if a.canto else list(range(1,(a.through or 12)+1))
        result=[check(data,c,old,expected) for c in selected]
        if a.compiled:
            base_refs=[v["id"] for v in data["verses"] if any(v["division_id"].startswith(f"sb.{c}.") for c in selected)]
            errors=compare_compiled(a.compiled,selected,old,expected,base_refs)
            result.append({"compiled_exact_index_errors":errors,
                           "unverified_grouped_chapters":[k for x in result for k in x["unverified_grouped_chapters"]],
                           "blocked":bool(errors or any(x["unverified_grouped_chapters"] or x["pending_RU_href"] for x in result)),
                           "scope":"numeric TOC/filenames only, not #159 layers, search or commentary completeness"})
    except (OSError,ValueError,KeyError,TypeError,AttributeError) as e: print(json.dumps({"error":type(e).__name__}));raise SystemExit(2)
    print(json.dumps(result,ensure_ascii=False,sort_keys=True))
    raise SystemExit(int(any(x["blocked"] for x in result)))

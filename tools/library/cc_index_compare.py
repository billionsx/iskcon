#!/usr/bin/env python3
"""Independent metadata-only CC ordinary-index check. Not the textual comparator."""
import argparse, collections, gzip, hashlib, json, re, sys
from pathlib import Path
PARTS=("adi","madhya","antya")
PINS={"adi":"c8e0cab13f30e22e6b2a04b4a010014c96c79a4dfb2997fde31aa9fb9029424e",
      "madhya":"218a58d3c8451881eb412a2adae382f99bbe0a3d54a25e506fcfba8fe30f7036",
      "antya":"18912d832674760d8ef7e6531ad3f69f9203a7f6a198e54e0c0d26efdd995b33"}
TOTALS={"adi":(17,2253,2311,54),"madhya":(25,5930,6016,74),"antya":(20,3176,3228,46)}
ROW=re.compile(r"^\| \[(\d+)\]\(https://vedabase\.io/ru/library/cc/(adi|madhya|antya)/(\d+)/\) \| (\d+) \| (\d+) \| (.*?) \|$")
REF=re.compile(r"(adi|madhya|antya)\.(\d+)\.(\d+)(?:-(\d+))?$")
def parse_map(part,raw,verify=True):
    if verify and hashlib.sha256(raw).hexdigest()!=PINS[part]:raise ValueError("unexpected map revision: "+part)
    refs={};counts={};groups=0
    for line in raw.decode("utf-8").splitlines():
        m=ROW.fullmatch(line)
        if not m:continue
        ch,book,link,n,last,merged=m.groups()
        c,n,last=int(ch),int(n),int(last)
        if book!=part or ch!=link or c!=len(refs)+1 or last<1:raise ValueError("invalid chapter row")
        intervals={}
        if merged!="—":
            for g in merged.split(", "):
                z=re.fullmatch(r"(\d+)-(\d+)",g)
                if not z:raise ValueError("invalid group label")
                a,b=map(int,z.groups())
                if a<1 or b<=a or b>last or a in intervals:raise ValueError("invalid group range")
                intervals[a]=b
        out=[];i=1
        while i<=last:
            if i in intervals:
                b=intervals.pop(i);out.append(f"{part}.{c}.{i}-{b}");groups+=1;i=b+1
            else:out.append(f"{part}.{c}.{i}");i+=1
        if intervals or len(out)!=n:raise ValueError("overlap or count mismatch")
        k=f"{part}.{c}";refs[k]=out;counts[k]=last
    if (len(refs),sum(map(len,refs.values())),sum(counts.values()),groups)!=TOTALS[part]:
        raise ValueError("unexpected map totals: "+part)
    return refs,counts
def load_maps(folder,through):
    refs={};counts={}
    for p in PARTS[:PARTS.index(through)+1]:
        a,b=parse_map(p,(folder/f"cc-{p}-ordinary-index.md").read_bytes())
        refs.update(a);counts.update(b)
    return refs,counts
def read_chapter_refs(compiled,refs):
    """Read only expected numbered l/c lists. Never emit a payload field."""
    chapter_refs={}
    for chapter in refs:
        for section in ("l","c"):
            key=f"{section}/{chapter}"
            path=compiled/(key+".json")
            if not path.is_file():continue
            data=json.loads(path.read_text(encoding="utf-8"))
            rows=data.get("verses") if isinstance(data,dict) else None
            chapter_refs[key]=[r.get("ref") if isinstance(r,dict) else None for r in rows] if isinstance(rows,list) else None
    return chapter_refs

def compare(refs,counts,base_ids,compiled_names,toc,through,chapter_refs):
    selected=PARTS[:PARTS.index(through)+1]
    expected={r for a in refs.values() for r in a}
    errors={}
    def add(k,v):errors.setdefault(k,[]).append(v)
    def check_ids(items,side,base=False):
        actual=collections.Counter()
        for rid in items:
            if not isinstance(rid,str):add(side+"_invalid_id","non-string");continue
            if base:
                if not rid.startswith("cc."):add(side+"_invalid_id","not cc id");continue
                rid=rid[3:]
                if rid.split(".",1)[0] not in selected:
                    if rid.split(".",1)[0] not in PARTS:add(side+"_invalid_id","unknown part")
                    continue
            if not REF.fullmatch(rid):
                add(side+"_invalid_id","malformed ref");continue
            actual[rid]+=1
        for r,n in sorted(actual.items()):
            if n!=1:add(side+"_duplicate",r)
        for r in sorted(expected-set(actual)):add(side+"_missing",r)
        for r in sorted(set(actual)-expected):add(side+"_unexpected",r)
    check_ids(base_ids,"base",True)
    check_ids(compiled_names,"compiled")
    groups=toc.get("divisions",[])
    if [x.get("slug") for x in groups]!=list(selected):add("toc_parts","wrong ordered parts")
    ordered=[]
    for g in groups:
        p=g.get("slug")
        if g.get("id")!="cc."+str(p):add("toc_part_id","wrong id")
        for row in g.get("chapters",[]):
            k=row.get("id","")
            if not isinstance(k,str):add("toc_chapter_id","non-string");continue
            m=re.fullmatch(r"cc\.(adi|madhya|antya)\.(\d+)",k)
            if not m:
                # Named front/back matter is outside this numbered map; legacy comparator checks it.
                if not re.fullmatch(r"cc\.(adi|madhya|antya)\.[a-z0-9_-]+",k):add("toc_chapter_id","malformed id")
                continue
            if m[1]!=p:add("toc_chapter_parent",k)
            local=k[3:];ordered.append(local)
            if local not in counts:add("toc_chapter_unexpected",local)
            elif type(row.get("verses")) is not int or row["verses"]!=counts[local]:add("toc_chapter_count",local)
    if ordered!=list(refs):add("toc_order","numeric chapter order or membership")
    for chapter,expected_refs in refs.items():
        for section in ("l","c"):
            key=f"{section}/{chapter}"
            if key not in chapter_refs:add("chapter_list_missing",key)
            elif chapter_refs[key]!=expected_refs:add("chapter_ref_order",key)
    return {"through":through,"chapters":len(refs),"records":len(expected),"numbered":sum(counts.values()),"groups":sum("-" in x for x in expected),"index_errors":errors,
            "scope":"index metadata only; require actual #107 text/layer/intro/commentary/search verification separately"}
def main():
    p=argparse.ArgumentParser()
    p.add_argument("base",type=Path,help="existing private CC export .json.gz or .json")
    p.add_argument("compiled",type=Path,help="existing compiled revision directory")
    p.add_argument("maps",type=Path,help="directory containing all 3 pinned ordinary-index maps")
    p.add_argument("--through",choices=PARTS,required=True)
    a=p.parse_args()
    try:
        refs,counts=load_maps(a.maps,a.through)
        opener=gzip.open if a.base.suffix==".gz" else open
        with opener(a.base,"rt",encoding="utf-8") as f: data=json.load(f)
        ids=[r["id"] for r in data["verses"]]
        toc=json.loads((a.compiled/"toc.json").read_text(encoding="utf-8"))
        if not (a.compiled/"v").is_dir():raise ValueError("compiled v directory missing")
        files=[v.stem for v in (a.compiled/"v").glob("*.json") if v.is_file()]
        result=compare(refs,counts,ids,files,toc,a.through,read_chapter_refs(a.compiled,refs))
        print(json.dumps(result,ensure_ascii=False,indent=2))
        return 1 if result["index_errors"] else 0
    except (OSError,ValueError,KeyError,TypeError,AttributeError) as e:
        # Avoid emitting source payloads from parser errors.
        print("unverified metadata input: "+type(e).__name__,file=sys.stderr)
        return 2
if __name__=="__main__":sys.exit(main())

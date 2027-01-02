#!/usr/bin/env python3
"""Independent CC ordinary-index check. Optional local prior-revision equality; no text output."""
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
ADI_ACCEPTED_REV="ea7bfab716"  # main 057a4c89, immutable RU Adi revision

def revision_hash(root):
    """Same sorted JSON hash as compile.py; stream per file, never output values."""
    paths=sorted((p.relative_to(root).as_posix()[:-5],p) for p in root.rglob("*.json") if p.is_file())
    if not paths:raise ValueError("empty revision")
    h=hashlib.sha256();h.update(b"{")
    for i,(k,p) in enumerate(paths):
        if i:h.update(b", ")
        h.update(json.dumps(k,ensure_ascii=False).encode("utf-8"));h.update(b": ")
        for chunk in json.JSONEncoder(ensure_ascii=False,sort_keys=True).iterencode(json.loads(p.read_text(encoding="utf-8"))):
            h.update(chunk.encode("utf-8"))
    h.update(b"}");return h.hexdigest()[:10]

def compare_previous_adi(previous,compiled,refs):
    """Compare accepted numbered Adi plus named supplements, no text in results."""
    errors={}
    def add(kind,key):errors.setdefault(kind,[]).append(key)
    def same_json(a,b):return json.dumps(a,ensure_ascii=False,sort_keys=True)==json.dumps(b,ensure_ascii=False,sort_keys=True)
    def obj(root,key):
        path=root/(key+".json")
        if not path.is_file():
            add("missing_"+("previous" if root==previous else "compiled"),key)
            return None
        item=json.loads(path.read_text(encoding="utf-8"))
        if not isinstance(item,dict):add("invalid_object",key);return None
        return item
    adi={k:v for k,v in refs.items() if k.startswith("adi.")}
    madhya=refs.get("madhya.1")
    if not adi or not madhya:raise ValueError("previous Adi verification requires cumulative Madhya")
    verse_ids=[r for rs in adi.values() for r in rs];last,first=verse_ids[-1],madhya[0]
    for ref in verse_ids:
        key="v/"+ref;old,new=obj(previous,key),obj(compiled,key)
        if old is None or new is None:continue
        if ref==last:
            if "next" not in old or old["next"] is not None or new.get("next")!=first:
                add("boundary_next",ref)
            old={k:v for k,v in old.items() if k!="next"}
            new={k:v for k,v in new.items() if k!="next"}
        if not same_json(old,new):add("verse_changed",ref)
    def sections(root,kind):
        result=set()
        for p in (root/kind).glob("adi.*.json"):
            if not p.is_file():continue
            if not re.fullmatch(r"adi\.[a-z0-9_-]+",p.stem):raise ValueError("invalid Adi section path")
            result.add(p.stem)
        return result
    for kind in ("l","c"):
        old_keys,new_keys=sections(previous,kind),sections(compiled,kind)
        for ch in sorted(old_keys-new_keys):add("section_removed",f"{kind}/{ch}")
        for ch in sorted(new_keys-old_keys):add("section_added",f"{kind}/{ch}")
        for ch in sorted(set(adi)-old_keys):add("numbered_previous_missing",f"{kind}/{ch}")
        for ch in sorted(set(adi)-new_keys):add("numbered_compiled_missing",f"{kind}/{ch}")
        for ch in sorted(old_keys&new_keys):
            key=f"{kind}/{ch}";old,new=obj(previous,key),obj(compiled,key)
            if old is not None and new is not None and not same_json(old,new):add("section_changed",key)
    old_toc,new_toc=obj(previous,"toc"),obj(compiled,"toc")
    if old_toc is not None and new_toc is not None:
        if not same_json({k:v for k,v in old_toc.items() if k!="divisions"},{k:v for k,v in new_toc.items() if k!="divisions"}):add("toc_book_changed","toc")
        def adi_group(toc,side):
            div=toc.get("divisions",[])
            slugs=[g.get("slug") for g in div]
            if (side=="previous" and slugs!=["adi"]) or (side=="compiled" and slugs[:2]!=["adi","madhya"]):
                add("toc_prefix",side)
            matches=[g for g in div if g.get("slug")=="adi"]
            if len(matches)!=1:add("toc_adi_missing_or_duplicate",side);return None
            return matches[0]
        ga,gb=adi_group(old_toc,"previous"),adi_group(new_toc,"compiled")
        if ga is not None and gb is not None:
            if not same_json({k:v for k,v in ga.items() if k!="chapters"},{k:v for k,v in gb.items() if k!="chapters"}):add("toc_adi_changed","adi")
            def chapter_rows(g,side):
                order=[];rows={}
                for row in g.get("chapters",[]):
                    k=row.get("id","")
                    if not isinstance(k,str) or not re.fullmatch(r"cc\.adi\.[a-z0-9_-]+",k):raise ValueError("invalid Adi chapter ID")
                    if k in rows:add("toc_duplicate",k)
                    order.append(k);rows[k]=row
                return order,rows
            oa,ra=chapter_rows(ga,"previous");ob,rb=chapter_rows(gb,"compiled")
            if oa!=ob:add("toc_order_changed","adi")
            numbered=lambda k:bool(re.fullmatch(r"cc\.adi\.\d+",k))
            for k in sorted(set(ra)-set(rb)):
                if numbered(k):add("toc_section_removed",k)
            for k in sorted(set(rb)-set(ra)):
                if numbered(k):add("toc_section_added",k)
            for k in sorted(set(ra)&set(rb)):
                if numbered(k) and not same_json(ra[k],rb[k]):add("toc_section_changed",k)
            # A named supplement remains a review item when relocated, even if
            # row and local payload survive byte-for-byte semantically unchanged.
            by_id=collections.defaultdict(list)
            for g in new_toc.get("divisions",[]):
                slug=g.get("slug")
                if slug not in PARTS:continue
                for row in g.get("chapters",[]):
                    k=row.get("id","")
                    m=re.fullmatch(r"cc\.(adi|madhya|antya)\.([a-z0-9_-]+)",k) if isinstance(k,str) else None
                    if m and not m[2].isdigit():by_id[k].append((slug,row))
            def equal_except_id(a,b,old_id,new_id):
                if old_id==new_id:return same_json(a,b)
                return isinstance(a,dict) and isinstance(b,dict) and a.get("id")==old_id and b.get("id")==new_id and same_json({k:v for k,v in a.items() if k!="id"},{k:v for k,v in b.items() if k!="id"})
            def supplement_equal(k,target,row):
                same=equal_except_id(ra[k],row,k,target)
                # l is required, c only if it was present in the accepted revision.
                for kind in ("l","c"):
                    before=previous/(kind+"/"+k[3:]+".json")
                    after=compiled/(kind+"/"+target[3:]+".json")
                    if kind=="c" and not before.is_file() and not after.is_file():continue
                    if not before.is_file() or not after.is_file():same=False;continue
                    if not equal_except_id(json.loads(before.read_text(encoding="utf-8")),json.loads(after.read_text(encoding="utf-8")),k,target):same=False
                return same
            def rekey_candidates(k):
                suffix=k.split(".")[-1]
                return [(target,g,row) for p in PARTS[1:] for target in (f"cc.{p}.{suffix}",) for g,row in by_id.get(target,[])]
            for k in sorted(v for v in ra if not numbered(v)):
                matches=by_id.get(k,[])
                if not matches:
                    # Compiler groups root-level front/back matter with the nearest
                    # included part. Same suffix is only a candidate until exact
                    # TOC and every expected payload match except their scoped ID.
                    candidates=rekey_candidates(k)
                    if len(candidates)>1:add("supplement_rekey_ambiguous",k)
                    elif candidates:
                        target,slug,row=candidates[0]
                        if slug==target.split(".")[1] and supplement_equal(k,target,row):add("supplement_rekeyed_unchanged",k+" -> "+target)
                        else:add("supplement_rekey_candidate_changed",k+" -> "+target)
                    else:add("supplement_lost",k)
                    continue
                if len(matches)>1:add("supplement_duplicate",k);continue
                slug,row=matches[0];same=supplement_equal(k,k,row)
                if not same:add("supplement_changed",k)
                if slug!="adi" and same:add("supplement_moved_unchanged",k)
                elif slug!="adi":add("supplement_moved_changed",k)
                # An unchanged exact ID can survive while a second scoped copy
                # of the identical supplement appears. Same suffix alone is
                # not evidence: unrelated part introductions are common.
                if same:
                    copies={target for target,g,row in rekey_candidates(k) if g==target.split(".")[1] and supplement_equal(k,target,row)}
                    for target in sorted(copies):add("supplement_duplicate_rekey_candidate",k+" -> "+target)
            for k in sorted(v for v in rb if not numbered(v) and v not in ra):
                add("supplement_added",k)
    return {"compared_numbered_chapters":len(adi),"compared_verse_refs":len(verse_ids),
            "allowed_next":{"ref":last,"from":None,"to":first},
            "errors":{k:{"count":len(v),"ids":v} for k,v in sorted(errors.items())},
            "scope":"prior revision preservation only; named supplements/moves require review, index shards rebuilt separately"}

def main():
    p=argparse.ArgumentParser()
    p.add_argument("base",type=Path,help="existing private CC export .json.gz or .json")
    p.add_argument("compiled",type=Path,help="existing compiled revision directory")
    p.add_argument("maps",type=Path,help="directory containing all 3 pinned ordinary-index maps")
    p.add_argument("--through",choices=PARTS,required=True)
    p.add_argument("--previous-adi",type=Path,help="optional local copy of accepted RU Adi revision ea7bfab716")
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
        if a.previous_adi is not None:
            if a.through=="adi":raise ValueError("previous Adi verification requires cumulative Madhya")
            if revision_hash(a.previous_adi)!=ADI_ACCEPTED_REV:raise ValueError("previous Adi revision not verified")
            result["previous_adi"]=compare_previous_adi(a.previous_adi,a.compiled,refs)
            result["previous_adi"]["verified_revision"]=ADI_ACCEPTED_REV
            result["scope"]="index metadata and local prior-Adi payload equality; require actual #107 text/layer/intro/commentary/search verification separately"
        print(json.dumps(result,ensure_ascii=False,indent=2))
        return int(bool(result["index_errors"] or result.get("previous_adi",{}).get("errors")))
    except (OSError,ValueError,KeyError,TypeError,AttributeError) as e:
        # Avoid emitting source payloads from parser errors.
        print("unverified metadata input: "+type(e).__name__,file=sys.stderr)
        return 2
if __name__=="__main__":sys.exit(main())

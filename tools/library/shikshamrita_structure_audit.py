#!/usr/bin/env python3
"""Metadata-only, read-only inventory. No quoted text or DB/network operations."""
import hashlib, re, json, sys, collections
from pathlib import Path
PIN="a92d9de9a3f57784b91eb1155f43d9234ccc1af2523ce125493389ef94733343"
PAGE=re.compile(r"\[p\.(\d+)\]")
DATE=re.compile(r"^(\d\d-\d\d)\s+\S")
ATTR=re.compile(r"\((ПШП|Письмо|Лекция|Беседа|Комментарий)[^)]{0,90}\)")
TOC=re.compile(r"(.*?)\.{3,}\s*(\d+)\s*")
SECTIONS=[
 ("jivopis",8,300,883,[(9,301,22),(10,566,9),(11,658,34)]),
 ("obshestvo-predannih",12,883,2870,[(13,884,19),(14,1012,109),(15,2088,14),(16,2360,50)]),
 ("gbc",146,26204,27416,[(147,26205,36),(148,26476,62),(149,26903,27),(150,27113,14),(151,27251,23)])]
def digest(x):return hashlib.sha256(x).hexdigest()
def clean(x):return PAGE.sub("",x).strip()
def resolve_toc(toc, lines, first=299, initial_page=7):
    """Match heading metadata, admitting only exact two-line joins or ordered adjacent duplicates."""
    lookup=collections.defaultdict(list); pairs=collections.defaultdict(list)
    pg=initial_page; previous=None
    for i,x in enumerate(lines[first-1:],first):
        if nums:=PAGE.findall(x):pg=int(nums[-1])
        st=clean(x).upper()
        if st:
            lookup[(st,pg)].append(i)
            if previous is not None:
                j,old,page=previous
                if page==pg and j+1==i:pairs[(old+" "+st,pg)].append((j,i))
            previous=(i,st,pg)
        else:previous=None
    keys=collections.defaultdict(list)
    for i,k in toc.items():keys[k].append(i)
    exact={}; resolved={}; unresolved=[]
    for k,ids in keys.items():
        matches=lookup[k]
        if len(ids)==1 and len(matches)==1:
            exact[ids[0]]=matches[0]
        elif len(ids)>1 and len(matches)==len(ids) and all(a+1==b for a,b in zip(ids,ids[1:])) and all(a+1==b for a,b in zip(matches,matches[1:])):
            for i,a in zip(ids,matches):
                exact[i]=a;resolved[i]={"first_line":a,"last_line":a,"mode":"ordered_identical_adjacent"}
        elif len(ids)==1 and not matches and len(pairs[k])==1:
            a,b=pairs[k][0];exact[ids[0]]=a;resolved[ids[0]]={"first_line":a,"last_line":b,"mode":"exact_two_line_join"}
        else:
            unresolved.extend((i,k[1],len(matches)) for i in ids)
    exact=dict(sorted(exact.items()))
    if list(exact.values())!=sorted(set(exact.values())):
        raise ValueError("ambiguous heading order")
    return exact,resolved,sorted(unresolved)

def analyze(raw):
    if digest(raw)!=PIN:raise ValueError("different source; establish boundaries independently")
    lines=raw.decode("utf-8").splitlines(keepends=True)
    if len(lines)!=48002:raise ValueError("unexpected line count")
    toc={}
    for i,x in enumerate(lines[:298],1):
        if m:=TOC.fullmatch(x.strip()):toc[i]=(m[1].strip().upper(),int(m[2]))
    exact,resolved,unresolved=resolve_toc(toc,lines)
    assert len(exact)==281 and not unresolved
    assert resolved=={37:{"first_line":6712,"last_line":6712,"mode":"ordered_identical_adjacent"},38:{"first_line":6713,"last_line":6713,"mode":"ordered_identical_adjacent"},102:{"first_line":17991,"last_line":17992,"mode":"exact_two_line_join"}}
    out=[]; all_ids=set(); all_starts=set(); uncertainty=[]
    for name,toc_i,start,end,subs in SECTIONS:
        assert exact[toc_i]==start and exact[toc_i+len(subs)+1]==end
        found=[]; metadata=[]
        for idx,((ti,s,want),next_s) in enumerate(zip(subs,[x[1] for x in subs[1:]]+[end]),1):
            assert exact[ti]==s and start<s<next_s<=end
            records=[]; starts=[i for i in range(s+1,next_s) if DATE.match(clean(lines[i-1]))]
            assert len(starts)==want
            assert all(not clean(x) for x in lines[s:starts[0]-1])
            for ordinal,(a,b) in enumerate(zip(starts,starts[1:]+[next_s]),1):
                assert a not in all_starts
                all_starts.add(a)
                ident=f"{name}.{idx}.{ordinal}";assert ident not in all_ids;all_ids.add(ident)
                date=DATE.match(clean(lines[a-1]))[1]
                blob="".join(lines[a-1:b-1]).encode()
                unit=" ".join(clean(x) for x in lines[a-1:b-1]).strip()
                n=len(ATTR.findall(unit))
                if n==1:status="legacy_pattern_once"
                elif n>1:status="ambiguous_multiple_pattern"
                else:
                    tail=re.search(r"\(([^()]*)\)\s*[.»\"]*$",unit)
                    if tail and re.search(r"\d{1,2}\s+[а-я]+\s+19\d\d",tail[1],re.I):
                        status="unclassified_parenthetical_dated"
                    elif tail:status="unclassified_parenthetical"
                    else:status="no_terminal_attribution_detected"
                r={"id":ident,"start":a,"end_exclusive":b,"date":date,"source_span_sha256":digest(blob),"attribution_status":status}
                if status!="legacy_pattern_once":uncertainty.append(r)
                records.append(r)
            assert records[0]["start"]==starts[0]
            assert records[-1]["end_exclusive"]==next_s
            assert all(a["end_exclusive"]==b["start"] for a,b in zip(records,records[1:]))
            # Exactly one heading, optional blank/marker lines, then every raw line assigned.
            rebuilt=lines[s-1:starts[0]-1]+[x for r in records for x in lines[r["start"]-1:r["end_exclusive"]-1]]
            assert rebuilt==lines[s-1:next_s-1]
            found.extend(starts)
            metadata.append({"toc_line":ti,"first_line":s,"end_exclusive":next_s,"page":toc[ti][1],"units":len(records),"records_digest":digest(json.dumps(records,sort_keys=True,separators=(",",":")).encode()),"statuses":dict(collections.Counter(r["attribution_status"] for r in records))})
        direct=[i for i in range(start,end) if DATE.match(clean(lines[i-1]))]
        assert direct==found
        assert lines[start-1:subs[0][1]-1]+[x for s in metadata for x in lines[s["first_line"]-1:s["end_exclusive"]-1]]==lines[start-1:end-1]
        out.append({"id":name,"toc_line":toc_i,"first_line":start,"end_exclusive":end,"first_page":toc[toc_i][1],"next_heading_page":toc[toc_i+len(subs)+1][1],"units":len(direct),"span_sha256":digest("".join(lines[start-1:end-1]).encode()),"subtopics":metadata})
    assert len(all_ids)==len(all_starts)==419
    assert len(uncertainty)==4
    adjacent=[]
    for i,a in exact.items():
        if (b:=exact.get(i+1)) and b>a:
            dated=sum(bool(DATE.match(clean(x))) for x in lines[a:b-1])
            adjacent.append((i,a,b,toc[i][1],toc[i+1][1],dated))
    candidates=[{"toc_line":i,"body_line":a,"next_heading_line":b,"page":p} for i,a,b,p,q,n in adjacent if p==q and n==0]
    return {"source_sha256":PIN,"lines":len(lines),"sections":out,"units":len(all_ids),"uncertainty":uncertainty,"toc_records":len(toc),"exact_positions":len(exact),"resolved_title_positions":resolved,"unresolved_toc":unresolved,"verified_adjacent_pairs":len(adjacent),"same_page_no_dated_candidates":candidates}
if __name__=="__main__":
    if len(sys.argv)!=2:sys.exit("usage: python3 shikshamrita_structure_audit.py LOCAL_SOURCE")
    try: print(json.dumps(analyze(Path(sys.argv[1]).read_bytes()),ensure_ascii=False,indent=2))
    except (AssertionError,ValueError,OSError) as e:print("unverified input/structure",type(e).__name__,file=sys.stderr);sys.exit(2)

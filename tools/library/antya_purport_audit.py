#!/usr/bin/env python3
"""Read-only metadata audit of five Antya chapter snapshots; no network or corpus output."""
import argparse
import gzip
import json
import re
from collections import Counter
from dataclasses import dataclass, field
from html.parser import HTMLParser
from pathlib import Path

CHAPTERS = {
    17: (73, ()),
    15: (99, ()),
    8: (103, ((57,58),(67,68),(90,91))),
    11: (108, ((91,93),)),
    19: (112, ()),
}
VOID = {"area","base","br","col","embed","hr","img","input","link","meta","param","source","track","wbr"}
BLOCK = {"div","p","h1","h2","h3","h4","h5","h6","blockquote","ul","ol","li","table","tbody","tr","td","th","section","article","hr","dl","dt","dd"}
SERVICE = {"комментарий","комментарии","перевод","оригинал","бенгальский","деванагари","текст","purport","translation","commentary"}
# Closing formula only: italic alone is not evidence of a colophon.
CLOSING = re.compile(r"^(?:так\s+заканчива(?:ется|ются)\s+(?:комментарий|комментарии|комментарием)|конец\s+(?:главы|части|песни|лилы|[а-яё-]+\s+главы)|thus\s+end(?:s)?\s+(?:the\s+)?(?:purport|purports|commentary)|end\s+of\s+(?:the\s+)?(?:chapter|part|canto))\b",re.I)

@dataclass
class Node:
    tag:str
    cls:set=field(default_factory=set)
    children:list=field(default_factory=list)

class Tree(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True);self.root=Node("root");self.stack=[self.root]
    def handle_starttag(self,tag,attrs):
        n=Node(tag,set((dict(attrs).get("class")or"").split()))
        self.stack[-1].children.append(n)
        if tag not in VOID:self.stack.append(n)
    def handle_startendtag(self,tag,attrs):
        self.handle_starttag(tag,attrs)
        if tag not in VOID:self.handle_endtag(tag)
    def handle_endtag(self,tag):
        for i in range(len(self.stack)-1,0,-1):
            if self.stack[i].tag==tag:
                del self.stack[i:];break
    def handle_data(self,data):
        if self.stack[-1].tag not in {"script","style","noscript"}:self.stack[-1].children.append(data)

def descendants(n):
    for c in n.children:
        if isinstance(c,Node):
            yield c
            yield from descendants(c)

def text(n):
    if isinstance(n,str):return n
    return " ".join(text(c) for c in n.children)

def norm(n):
    return " ".join(text(n).split()).strip()

def area(n,cls):
    found=[]
    def walk(x):
        for c in x.children:
            if isinstance(c,Node):
                if cls in c.cls:found.append(c)
                else:walk(c)
    walk(n)
    return found

def leaves(n,anc=frozenset()):
    classes=anc|n.cls
    if n.tag in {"script","style","noscript","nav"}:return
    has_blocks=any(isinstance(c,Node) and c.tag in BLOCK for c in n.children)
    if has_blocks:
        for c in n.children:
            if isinstance(c,Node):yield from leaves(c,classes)
            elif c.strip():yield Node("p",set(),[c]),classes
    else:yield n,classes

def classify(n,cls):
    value=norm(n)
    if not any(c.isalpha() for c in value):return "empty"
    if any("colophon" in x.casefold() or "colofon" in x.casefold() for x in cls) or CLOSING.match(value):return "colophon"
    if n.tag in {"h1","h2","h3","h4","h5","h6"} or value.casefold().rstrip(":") in SERVICE:return "heading"
    # Centered italic verse belongs to commentary content, not a closing marker.
    if "text-center" in cls:return "verse_or_centered"
    # A plain italic paragraph/inline-only paragraph is ambiguous if no explicit formula.
    italic = "italic" in cls or n.tag in {"i","em"} or (bool(n.children) and all(isinstance(c,Node) and c.tag in {"i","em","br","span"} or isinstance(c,str) and not c.strip() for c in n.children) and any(isinstance(c,Node) and c.tag in {"i","em"} for c in n.children))
    return "italic_unclassified" if italic else "body"

def audit_page(raw):
    parser=Tree();parser.feed(raw);parser.close()
    mains=[x for x in descendants(parser.root) if x.tag=="main"]
    if len(mains)!=1:return {"page":"invalid_main"}
    main=mains[0]
    translations=area(main,"av-translation")
    if not any(classify(x,c) not in {"heading","empty","colophon"} for e in translations for x,c in leaves(e)):
        return {"page":"invalid_translation_marker"}
    purport=area(main,"av-purport")
    counts=Counter(classify(x,c) for e in purport for x,c in leaves(e))
    # A dedicated colophon outside a purport is metadata separately, never a comment.
    external_colophon=0
    def outside(n):
        nonlocal external_colophon
        for x in n.children:
            if not isinstance(x,Node):continue
            if "av-purport" in x.cls:continue
            if any("colophon" in c.casefold() or "colofon" in c.casefold() for c in x.cls):
                if any(ch.isalpha() for ch in norm(x)):external_colophon+=1
                continue
            outside(x)
    outside(main)
    body=counts["body"]+counts["verse_or_centered"]
    status=("commentary_body" if body else "ambiguous_italic_only" if counts["italic_unclassified"] else
            "colophon_only" if counts["colophon"] or external_colophon else "heading_or_empty" if purport else "no_purport")
    return {"page":"valid","status":status,"purport_areas":len(purport),"blocks":dict(counts),"outside_colophon":external_colophon}

def expected(ch):
    last,groups=CHAPTERS[ch];ends=dict(groups);n=1;refs=[]
    while n<=last:
        e=ends.get(n,n);refs.append(str(n) if e==n else f"{n}-{e}");n=e+1
    return refs

def run(rawroot):
    report={}
    for chapter in CHAPTERS:
        wanted=expected(chapter);folder=rawroot/"ru"/"cc"/"antya"/str(chapter)
        names={p.name[:-8] for p in folder.glob("*.html.gz")} if folder.is_dir() else set()
        missing=sorted(set(wanted)-names);unknown=sorted(names-set(wanted))
        counts=Counter();ids={};blockcounts=Counter();bad=[]
        for r in wanted:
            if r not in names:continue
            try:
                with gzip.open(folder/(r+".html.gz"),"rt",encoding="utf-8") as stream:
                    result=audit_page(stream.read())
            except (OSError,UnicodeError,ValueError):
                result={"page":"invalid_snapshot"}
            key="antya."+str(chapter)+"."+r
            if result["page"]!="valid":
                bad.append((key,result["page"]));continue
            counts[result["status"]]+=1
            ids.setdefault(result["status"],[]).append(key)
            blockcounts.update(result["blocks"])
            counts["purport_marked_pages"]+=bool(result["purport_areas"])
            counts["has_colophon_pages"]+=bool(result["blocks"].get("colophon") or result["outside_colophon"])
            counts["has_unclassified_italic_pages"]+=bool(result["blocks"].get("italic_unclassified"))
            counts["valid_pages"]+=1
        report[str(chapter)]={"expected_pages":len(wanted),"found_expected":len(wanted)-len(missing),"missing":missing,"unexpected":unknown,"invalid":bad,"counts":dict(counts),"blocks":dict(blockcounts),"by_status":ids}
    return report

if __name__=="__main__":
    p=argparse.ArgumentParser(description=__doc__);p.add_argument("rawroot",type=Path);a=p.parse_args()
    r=run(a.rawroot);print(json.dumps(r,ensure_ascii=False,sort_keys=True))
    raise SystemExit(int(any(x["missing"] or x["unexpected"] or x["invalid"] for x in r.values())))

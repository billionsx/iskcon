"""Compare private ru/sb DB export and local ordinary-page assembly. No network or writes."""
import argparse, gzip, json, re, sys, unicodedata
from collections import Counter, defaultdict
from html.parser import HTMLParser
from pathlib import Path

EXPECTED = {1:(19,779,808,720), 2:(10,370,393,348)}
# Independent per-chapter reference totals from #122 / #26.
BASE = {
    1:[(23,23,23),(33,34,33),(44,44,42),(31,33,30),(40,40,40),(38,38,34),
       (56,58,48),(52,52,51),(48,49,47),(33,36,29),(37,39,37),(36,36,32),
       (59,60,53),(41,44,24),(48,51,44),(29,36,28),(43,45,42),(49,50,47),(39,40,36)],
    2:[(39,39,36),(37,37,35),(20,25,20),(24,25,23),(38,42,38),
       (40,46,36),(50,53,49),(29,29,26),(46,46,43),(47,51,42)]
}
NO_SCRIPT = {1:{"1.16.25"},2:{"2.8.8"}}
CONTROL = {"1.19.40","2.6.25","2.6.40-41","2.10.51"}
REF = re.compile(r"(\d+)\.(\d+)\.(\d+)(?:-(\d+))?")
CH = re.compile(r"(\d+)\.(\d+)")

class Plain(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True); self.parts=[]
    def handle_data(self, data): self.parts.append(data)
    def handle_starttag(self, tag, attrs):
        if tag == "br": self.parts.append("\n")

def plain(s):
    p=Plain(); p.feed(s or ""); p.close()
    return "".join(p.parts)

def eq(s):
    return "".join(c for c in unicodedata.normalize("NFC",s or "") if not c.isspace())

# This is a structural review flag, not a replacement for the source.
# A heading is not a translation, a script, a glossary or a commentary.
_SERVICE = {eq("Бенгальский").casefold(), eq("Деванагари").casefold(), eq("Перевод").casefold(), eq("Комментарий").casefold(), eq("Комментарии").casefold(), eq("Пословный перевод").casefold(), eq("Синонимы").casefold(), eq("Транслитерация").casefold(), eq("Текст").casefold(), eq("Санскрит").casefold(), eq("Оригинал").casefold()}
_SCRIPT_HEADS = tuple(eq(s).casefold() for s in ("Бенгальский", "Деванагари"))


def has_body(value):
    v = eq(value)
    return v.casefold().rstrip(":：.。—–-") not in _SERVICE and any(c.isalpha() for c in v)


def check_layers(fields, side, ref, errors, blocks=None):
    # Empty original/optional commentary: not filled in by the tool.
    # Nonempty original must contain a letter of the edition's script.
    for field in ("translit", "words", "translation"):
        if not has_body(fields[field]):
            errors[side + "_empty_or_label_" + field].append(ref)
    d = eq(fields["devanagari"])
    if d and not any(c.isalpha() and "\u0900" <= c <= "\u097f" for c in d):
        errors[side + "_original_without_script"].append(ref)
    if d.casefold().startswith(_SCRIPT_HEADS):
        errors[side + "_original_with_heading"].append(ref)
    if eq(fields["purport"]) and (not has_body(fields["purport"]) or
            (blocks is not None and not any(b[0] not in {"h","g"} and has_body(plain(b[1])) for b in blocks))):
        errors[side + "_commentary_without_body"].append(ref)


def read(p): return json.loads(p.read_text(encoding="utf8"))

def title(v):
    v=json.loads(v) if isinstance(v,str) else v
    return v["ru"]

def order(k): return tuple(map(int,REF.fullmatch(k).groups()[:3]))

def span(k):
    m=REF.fullmatch(k)
    if m[4] is not None and int(m[4]) <= int(m[3]): return -1
    return int(m[4] or m[3])-int(m[3])+1

def compiled(v):
    return {"devanagari":v.get("devanagari") or "",
            "translit":v.get("translit") or "",
            "words":plain(v.get("words")),
            "translation":v.get("translation") or "",
            "purport":"\n".join(plain(b[1]) for b in v.get("blocks",[]))}

def base(v,edition):
    t=[x for x in v["texts"] if x["edition_id"]==edition]
    if len(t)!=1: raise ValueError("edition")
    return {"devanagari":v.get("devanagari") or "",
            "translit":v.get("translit") or "",
            "words":"; ".join(f"{a} — {b}" for a,b in v["tokens"]),
            "translation":t[0].get("translation") or "",
            "purport":t[0].get("purport") or ""}

def index_words(text):
    s = text.lower().replace("ё", "е")
    s = "".join(c for c in unicodedata.normalize("NFD", s.replace("й","\u0001")) if not unicodedata.combining(c)).replace("\u0001","й")
    return {w for w in re.findall(r"[^\W_]+",s) if len(w)>1}


def check_search(root, toc_order, chapters, rows, structural):
    # Exactly the compiler's units: a group is one key, not its span of numbers.
    # Chapter introductions/prose occupy their own @ key after that chapter.
    units=[]; words_by_unit=[]
    for k in toc_order:
        for ref in chapters.get(k,[]):
            v=rows[ref]
            values=[v.get("translit") or "",v.get("translation") or "",plain(v.get("words"))]
            values += [plain(b[1]) for b in [*v.get("blocks",[]),*(v.get("extra") or [])] if b[0]!="d"]
            units.append(ref);words_by_unit.append(index_words("\n".join(values)))
        p=root/"l"/(k+".json")
        if not p.exists():
            structural["search_section"].append(k); continue
        ch=read(p)
        bl=ch.get("intro") or ch.get("blocks") or []
        if bl:
            units.append("@"+k)
            words_by_unit.append(index_words("\n".join(plain(b[1]) for b in bl if b[0]!="d")))
    x=read(root/"x.json")
    if x.get("units")!=units or len(units)!=len(set(units)):
        structural["search_units"].append("x.json")
    wanted=defaultdict(set)
    for i,ws in enumerate(words_by_unit):
        for w in ws: wanted[w].add(i)
    starts=x.get("starts")
    if not isinstance(starts,list) or any(not isinstance(w,str) for w in starts) or starts!=sorted(set(starts)):
        structural["search_shards"].append("x.json"); return
    if {p.stem for p in (root/"x").glob("*.json")} != {str(i) for i in range(len(starts))}:
        structural["search_shards"].append("x/")
    seen=set()
    for i,start in enumerate(starts):
        p=root/"x"/(str(i)+".json")
        if not p.exists(): continue
        shard=read(p)
        if not isinstance(shard,dict) or not shard or min(shard)!=start:
            structural["search_shards"].append("x/"+str(i)); continue
        bad=False
        for word,delta in shard.items():
            if word in seen or (i+1<len(starts) and word>=starts[i+1]):
                bad=True
            seen.add(word)
            if not isinstance(delta,list) or not delta or any(type(d) is not int or d<0 or (j>0 and d==0) for j,d in enumerate(delta)):
                bad=True;continue
            acc=0;actual=set()
            for d in delta:
                acc+=d
                if acc>=len(units): bad=True
                actual.add(acc)
            if actual!=wanted.get(word,set()): bad=True
        if bad: structural["search_postings"].append("x/"+str(i))
    if seen!=set(wanted):
        structural["search_vocabulary"].append("x.json")


def compare(data,root,through=2,edition="sb-ru",expected=EXPECTED,no_script=NO_SCRIPT,per_chapter=BASE):
    if data["work"]!="sb": raise ValueError("work")
    selected=list(range(1,through+1))
    errors,diffs=defaultdict(list),defaultdict(list)
    tables={"base":{},"compiled":{}}
    names={"base":{},"compiled":{}}
    rows={}; refs=defaultdict(list)
    toc_order=[]; toc_counts={}
    counts={str(n):{s:Counter() for s in tables} for n in selected}
    def in_scope(k): return k.split(".")[0] in map(str,selected)
    def add(side,k,v):
        if k in tables[side]: errors[side+"_duplicate"].append(k)
        tables[side][k]=v
        c=counts[k.split(".")[0]][side]
        c["pages"]+=1; c["numbers"]+=span(k)
        c["commentaries"]+=bool(eq(v["purport"]))
        c["without_script"]+=not eq(v["devanagari"])
        for field,s in v.items(): c[field+"_chars"]+=len(eq(s))
        if not all(eq(v[f]) for f in ("translation","translit","words")):
            errors[side+"_missing_layer"].append(k)
    for d in data["divisions"]:
        k=d["id"].removeprefix("sb.")
        if in_scope(k) and (CH.fullmatch(k) or k.isdigit()):
            if k in names["base"]: errors["base_duplicate"].append(k)
            names["base"][k]=title(d["title"])
    for v in data["verses"]:
        k=v["id"].removeprefix("sb.")
        if not in_scope(k): continue
        if not REF.fullmatch(k) or span(k)<1 or v["division_id"]!="sb."+k.rsplit(".",1)[0]:
            errors["base_key"].append(k); continue
        fields=base(v,edition)
        add("base",k,fields); check_layers(fields,"base",k,errors)
    toc=read(root/"toc.json")
    groups=toc.get("divisions",[])
    if [g.get("slug") for g in groups]!=list(map(str,selected)):
        errors["parts"].append("toc")
    for g in groups:
        for c in [g]+g.get("chapters",[]):
            k=c["id"].removeprefix("sb.")
            if c is not g:
                if not re.fullmatch(r"[12]\.[a-z0-9_-]+", k) or not in_scope(k):
                    errors["toc_key"].append("toc"); continue
                toc_order.append(k)
                if CH.fullmatch(k): toc_counts[k]=c.get("verses")
            if in_scope(k) and (CH.fullmatch(k) or k.isdigit()):
                if k in names["compiled"]: errors["compiled_duplicate"].append(k)
                names["compiled"][k]=c.get("title_ru") or ""
    for f in sorted((root/"v").glob("*.json")):
        k=f.stem
        if not REF.fullmatch(k) or not in_scope(k) or span(k)<1:
            errors["unexpected_file"].append(k); continue
        v=read(f)
        if v.get("ref")!=k or v.get("division")!="sb."+k.rsplit(".",1)[0]:
            errors["compiled_key"].append(k)
        rows[k]=v; fields=compiled(v)
        add("compiled",k,fields); check_layers(fields,"compiled",k,errors,v.get("blocks",[]))
    for side,t in tables.items():
        for n in selected:
            nc,np,nn,nk=expected[n]
            want={f"{n}.{i}" for i in range(1,nc+1)}|{str(n)}
            got={k for k in names[side] if k.split(".")[0]==str(n)}
            errors[side+"_missing_title"]+=sorted(want-got)
            errors[side+"_extra_title"]+=sorted(got-want)
            c=counts[str(n)][side]
            if tuple(c[k] for k in ("pages","numbers","commentaries"))!=(np,nn,nk):
                errors[side+"_count"].append(str(n))
            missing={k for k,v in t.items() if k.startswith(f"{n}.") and not eq(v["devanagari"])}
            if missing!=no_script[n]: errors[side+"_script_set"]+=sorted(missing^no_script[n])
        by=defaultdict(list)
        for k in sorted(t,key=order): by[k.rsplit(".",1)[0]].append(k)
        for ch,ks in by.items():
            n,i=map(int,ch.split("."))
            if n in per_chapter and (i>len(per_chapter[n]) or (len(ks),sum(span(k) for k in ks),sum(bool(eq(t[k]["purport"])) for k in ks))!=per_chapter[n][i-1]):
                errors[side+"_chapter_count"].append(ch)
            last=0
            for k in ks:
                m=REF.fullmatch(k)
                if int(m[3])!=last+1: errors[side+"_sequence"].append(k)
                last=int(m[4] or m[3])
    errors["missing_verse"]+=sorted(tables["base"].keys()-tables["compiled"].keys(),key=order)
    errors["extra_verse"]+=sorted(tables["compiled"].keys()-tables["base"].keys(),key=order)
    for k in names["base"].keys()&names["compiled"].keys():
        if eq(names["base"][k])!=eq(plain(names["compiled"][k])): diffs["title_ru"].append(k)
    for k in tables["base"].keys()&tables["compiled"].keys():
        for field,value in tables["base"][k].items():
            if eq(value)!=eq(tables["compiled"][k][field]): diffs[field].append(k)
    seq=sorted(rows,key=order)
    for i,k in enumerate(seq):
        v=rows[k]
        if (v.get("prev"),v.get("next"))!=(seq[i-1] if i else None,seq[i+1] if i+1<len(seq) else None):
            errors["prev_next"].append(k)
        refs[k.rsplit(".",1)[0]].append(k)
    for ch,count in toc_counts.items():
        if type(count) is not int or not refs.get(ch) or count!=sum(span(k) for k in refs.get(ch,[])):
            errors["toc_number_count"].append(ch)
    for ch,ks in refs.items():
        for prefix in ("l","c"):
            f=root/prefix/(ch+".json")
            if not f.exists(): errors["chapter_file"].append(prefix+"/"+ch); continue
            doc=read(f); vs=doc.get("verses",[])
            if [v.get("ref") for v in vs]!=ks: errors["chapter_order"].append(prefix+"/"+ch); continue
            if eq(plain(doc.get("title")))!=eq(plain(names["compiled"].get(ch))): errors["chapter_title"].append(prefix+"/"+ch)
            for k,v in zip(ks,vs):
                if v.get("translation")!=rows[k].get("translation") or (prefix=="c" and any(v.get(f)!=rows[k].get(f) for f in ("devanagari","translit","words","blocks","extra","tokens"))):
                    errors["chapter_content"].append(prefix+"/"+k)
    check_search(root,toc_order,refs,rows,errors)
    controls={}
    for k in sorted(CONTROL&rows.keys()):
        v=rows[k]
        controls[k]={"script_chars":len(eq(v.get("devanagari"))),"blocks":len(v.get("blocks",[])),
                     "type_counts":dict(Counter(b[0] for b in v.get("blocks",[]))),
                     "end_marker_blocks":sum("КОНЕЦ" in plain(b[1]) for b in v.get("blocks",[]))}
    report=lambda d:{k:{"count":len(v),"keys":sorted(v)} for k,v in d.items() if v}
    return {"counts":counts,"structural":report(errors),"differences_without_spaces":report(diffs),"control":controls}

def main():
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument("source"); p.add_argument("compiled",type=Path)
    p.add_argument("--through",type=int,choices=EXPECTED,default=2)
    p.add_argument("--edition",default="sb-ru"); a=p.parse_args()
    try:
        with gzip.open(a.source,"rt",encoding="utf8") as f: data=json.load(f)
        r=compare(data,a.compiled,a.through,a.edition)
    except (OSError,ValueError,TypeError,KeyError) as e:
        print(json.dumps({"error":type(e).__name__})); return 2
    print(json.dumps(r,ensure_ascii=False,sort_keys=True))
    return int(bool(r["structural"] or r["differences_without_spaces"]))

if __name__=="__main__": sys.exit(main())




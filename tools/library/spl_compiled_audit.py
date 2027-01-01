#!/usr/bin/env python3
"""Offline structural audit of a compiled SPL edition. No network or writes.
python tools/library/spl_compiled_audit.py /private/out/spl/ru/REV /private/out/ready.json --language ru
No text in reports; content hashes/counts are evidence, not editorial approval.
"""
import argparse
import hashlib
import html
import json
import re
import sys
import unicodedata
from pathlib import Path
from collections import Counter, defaultdict

CHAPTERS = [f"{1 if n <= 36 else 2}.{n}" for n in range(1,66)]
ADDITIONAL = [
    "1.preface","1.acknowledgments","1.introduction","1.invocation",
    "1.foreword-1st-ed-vol-1","1.foreword-1st-ed-vol-2","1.foreword-1st-ed-vol-3","1.foreword-1st-ed-vol-4",
    "1.prayer-lotus-feet-krsna","1.markine-bhagavata-dharma",
    "2.preface","2.acknowledgments","2.introduction","2.foreword-1st-ed-vol-5","2.foreword-1st-ed-vol-6",
    "2.preface-1st-print-prabhupada-lila","2.introduction-1st-print-prabhupada-lila","2.gaura-arati","2.letter-to-pope-paul-vi",
]
REQUIRED = set(CHAPTERS + ADDITIONAL)
KINDS = {"h","g","p","v","c","i","e"}

def sha(data): return hashlib.sha256(data).hexdigest()

def plain(s):
    return html.unescape(re.sub(r"<[^>]+>","",s.replace("<br>","\n")))

def norm(s):
    s = re.sub(r"^\s*\d+\.\s+","",plain(s))
    return " ".join(s.split()).casefold()

def tokens(s):
    # Same normalization as compile.py's token_plain(bare(s)).
    s = plain(s).lower().replace("ё", "е").replace("й", "\u0001")
    s = "".join(c for c in unicodedata.normalize("NFD",s) if not unicodedata.combining(c)).replace("\u0001","й")
    return {w for w in re.findall(r"[^\W_]+",s) if len(w)>1}

def audit_index(files, order, errors):
    index=files.get("x",{})
    starts=index.get("starts",[])
    if not isinstance(starts,list) or not starts or any(not isinstance(s,str) or not s for s in starts) or starts!=sorted(set(starts)):
        errors["index_starts"].append("x")
        return
    expected=defaultdict(list)
    for i,k in enumerate(order):
        f=files.get("l/"+k)
        if not isinstance(f,dict): continue
        blocks=f.get("blocks")
        if not isinstance(blocks,list) or any(not isinstance(b,list) or len(b)!=2 or b[0] not in KINDS or not isinstance(b[1],str) for b in blocks):
            continue
        words=set()
        for _,s in blocks: words.update(tokens(s))
        for w in words: expected[w].append(i)
    seen=set(); mismatches=0
    for i,start in enumerate(starts):
        name=f"x/{i}"
        shard=files.get(name)
        if not isinstance(shard,dict) or not shard:
            errors["index_shard_shape"].append(name)
            continue
        if min(shard)!=start or any(w<start or (i+1<len(starts) and w>=starts[i+1]) for w in shard):
            errors["index_shard_boundary"].append(name)
        for w,ids in shard.items():
            if w in seen:
                errors["index_duplicate_word"].append(name)
            seen.add(w)
            if not isinstance(ids,list) or not ids or any(type(n) is not int for n in ids) or ids[0]<0 or any(n<=0 for n in ids[1:]) or sum(ids)>=len(order):
                errors["index_posting_shape"].append(name)
                continue
            want=expected.get(w,[])
            if ids != ([want[0]]+[b-a for a,b in zip(want,want[1:])] if want else []):
                mismatches+=1
    # Only counts/file keys in reports; never vocabulary or book content.
    if mismatches: errors["index_posting_mismatch"].append(str(mismatches))
    misses=len(set(expected)-seen)
    if misses: errors["index_missing_words"].append(str(misses))

def revision(files):
    # Exactly compile.py's revision algorithm, not a hash of directory names.
    return sha(json.dumps(files,ensure_ascii=False,sort_keys=True).encode())[:10]

def audit(root, entry, expected_manifest=None):
    errors = defaultdict(list)
    files = {}; hashes = {}
    for p in sorted(root.rglob("*.json")):
        rel = p.relative_to(root).as_posix()
        raw = p.read_bytes()
        hashes[rel] = sha(raw)
        files[rel[:-5]] = json.loads(raw)
    fingerprint = sha("".join(f"{k}\t{v}\n" for k,v in sorted(hashes.items())).encode())
    if expected_manifest is not None and fingerprint != expected_manifest:
        errors["compiled_manifest_mismatch"].append("manifest")
    rev = revision(files)
    if entry.get("rev") != rev or root.name != rev:
        errors["revision"].append("ready")
    if (entry.get("chapters"),entry.get("parts"),entry.get("verses"),entry.get("prose")) != (65,2,0,1) or entry.get("soon",0)!=0 or "in" in entry:
        errors["ready_shape"].append("ready")
    if type(entry.get("words")) is not int or entry["words"]<=0:
        errors["ready_words"].append("ready")
    toc=files.get("toc",{})
    groups=toc.get("divisions",[])
    if [g.get("id") for g in groups]!=["spl.1","spl.2"] or [g.get("slug") for g in groups]!=["1","2"]:
        errors["groups"].append("toc")
    rows={}; order=[]
    for g in groups:
        for row in g.get("chapters",[]):
            full=row.get("id","")
            if not isinstance(full,str) or not re.fullmatch(r"spl\.[12]\.[a-z0-9-]{1,80}",full):
                errors["toc_key"].append("invalid-id"); continue
            k=full.removeprefix("spl.")
            if not full.startswith("spl.") or not k.startswith(g.get("slug","")+".") or k in rows:
                errors["toc_key"].append(k)
            rows[k]=row; order.append(k)
    if [k for k in order if k in CHAPTERS]!=CHAPTERS:
        errors["chapter_order"].append("toc")
    if [k for k in order if k in ADDITIONAL]!=ADDITIONAL:
        errors["additional_order"].append("toc")
    # Additional synthetic prose pages generated by compile.py must be
    # identified manually before acceptance; do not drop or label them.
    errors["unexpected_toc"] += sorted(set(rows)-REQUIRED)
    errors["missing_toc"] += sorted(REQUIRED-set(rows))
    lkeys={k[2:] for k in files if k.startswith("l/")}
    errors["missing_read_file"] += sorted(set(rows)-lkeys)
    errors["unexpected_read_file"] += sorted(lkeys-set(rows))
    total_words=0
    readings={}
    for k,row in rows.items():
        f=files.get("l/"+k)
        if not isinstance(f,dict): continue
        if f.get("id")!="spl."+k or f.get("number")!=k.rsplit(".",1)[-1] or row.get("number")!=f.get("number") or row.get("title_ru")!=f.get("title") or row.get("prose")!=1 or "verses" in f:
            errors["read_identity"].append(k)
        blocks=f.get("blocks")
        if not isinstance(blocks,list) or any(not isinstance(b,list) or len(b)!=2 or b[0] not in KINDS or not isinstance(b[1],str) for b in blocks):
            errors["read_blocks"].append(k); continue
        words=sum(len(plain(b[1]).split()) for b in blocks)
        body=[plain(b[1]) for b in blocks if b[0] not in {"h","g"} and any(c.isalpha() for c in plain(b[1]))]
        labels={norm(f.get("title") or ""),norm(f.get("kick") or "")}
        substantive=[t for t in body if norm(t) not in labels]
        nw=sum(len(t.split()) for t in substantive)
        if not substantive:
            errors["empty_or_title_only"].append(k)
        if type(row.get("words")) is not int or row["words"]!=words:
            errors["chapter_words"].append(k)
        # compile.py represents prose with a page-count approximation in toc.verses.
        # It must not be mistaken for the number of numbered verses.
        if row.get("verses")!=max(1,round(words/250)):
            errors["prose_count"].append(k)
        total_words+=words
        readings[k]={"sha256":hashes["l/"+k+".json"],"words":words,"body_words":nw,
                      "blocks":len(blocks),"types":dict(Counter(b[0] for b in blocks))}
    if total_words!=entry.get("words"):
        errors["total_words"].append("ready")
    index=files.get("x",{})
    units=index.get("units",[])
    starts=index.get("starts",[])
    if units!=["@"+k for k in order] or len(units)!=len(set(units)):
        errors["index_units"].append("x")
    if isinstance(starts,list):
        shards={k for k in files if k.startswith("x/")}
        if shards!={f"x/{i}" for i in range(len(starts))}:
            errors["index_shards"].append("x")
    audit_index(files,order,errors)
    wanted={"toc","x"}|{"l/"+k for k in lkeys}|{k for k in files if k.startswith("x/")}
    errors["unexpected_compiled_file"]+=sorted(set(files)-wanted)
    return {"rev":rev,"compiledManifestSha256":fingerprint,"compiledTocSha256":hashes.get("toc.json"),
            "files":len(files),"required_readings":len(REQUIRED),"readings":readings,
            "words":total_words,"errors":{k:sorted(v) for k,v in errors.items() if v},
            "scope":"structure_and_bytes_only_not_source_text_completeness"}

def main():
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument("compiled",type=Path); p.add_argument("ready",type=Path)
    p.add_argument("--language",choices=("ru","en"),required=True)
    p.add_argument("--expected-compiled-manifest-sha256")
    a=p.parse_args()
    try:
        data=json.loads(a.ready.read_text(encoding="utf8"))
        if not a.compiled.is_dir(): raise FileNotFoundError()
        entry=data[a.language]["spl"]
        r=audit(a.compiled,entry,a.expected_compiled_manifest_sha256)
    except (OSError,ValueError,TypeError,KeyError,AttributeError) as e:
        print(json.dumps({"error":type(e).__name__}));return 2
    print(json.dumps(r,ensure_ascii=False,sort_keys=True))
    return int(bool(r["errors"]))

if __name__=="__main__": sys.exit(main())


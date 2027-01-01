"""Read-only comparison of an already exported own-storage inventory.
No HTTP, credentials, storage SDK or file downloads. A passing result means
only that the supplied inventory metadata satisfies the contract.
"""
import argparse
import collections
import json
import re
from pathlib import Path
from urllib.parse import urlsplit

CODES = {f"ct08-{i:03}" for i in range(7, 209)}
LAYOUTS = {
    "oft": {"o":("jpg","image/jpeg","b"), "f":("webp","image/webp","fb"), "t":("webp","image/webp","tb")},
    "current": {"o":("jpg","image/jpeg","b"), "full":("webp","image/webp","fb"), "small":("webp","image/webp","tb")},
}
FIELDS={"key","size","mime","url","code","sha1","etag","width","height"}
HEX=re.compile(r"[0-9a-fA-F]{40}")
CODE_RE=re.compile(r"ct0*8[-_/]0*(\d+)",re.I)

def normalized_code(text):
    m=CODE_RE.search(str(text))
    return f"ct08-{int(m[1]):03}" if m else None

def strict_json(path):
    def unique(pairs):
        d={}
        for k,v in pairs:
            if k in d:
                raise ValueError(f"Duplicate JSON field: {k}")
            d[k]=v
        return d
    return json.loads(path.read_text(encoding="utf-8"),object_pairs_hook=unique)

def expected(have,layout):
    table={}
    for row in have:
        code=normalized_code(row.get("key",""))
        if code not in CODES:
            continue
        if row["key"] != code or row["file"] != code.upper()+".JPG" or row.get("g")!="CT08" or code in table:
            raise ValueError(f"Invalid/duplicate CT08 manifest code: {code}")
        if not isinstance(row.get("sha"),str) or not HEX.fullmatch(row["sha"]):
            raise ValueError(f"Invalid source SHA1: {code}")
        if any(type(row.get(field)) is not int or row[field]<=0 for field in ("b","fb","tb","w","h","fw","fh","tw","th")):
            raise ValueError(f"Invalid manifest size/dimensions: {code}")
        table[code]=row
    if set(table)!=CODES or len({row["sha"].lower() for row in table.values()})!=202:
        raise ValueError("Manifest doesn't contain exactly 202 distinct source SHA1s")
    return {f"sp-archive/{variant}/{code}.{ext}":(code,variant,mime,table[code][size],table[code]["sha"].lower()) for code in sorted(table) for variant,(ext,mime,size) in LAYOUTS[layout].items()}

def validate(have,inventory,layout):
    targets=expected(have,layout)
    if not isinstance(inventory,list):
        raise ValueError("Inventory must be a list of exported object metadata rows")
    other=expected(have,"current" if layout=="oft" else "oft"); other_keys=set()
    errors=[]; seen=collections.Counter(); valid=set(); fingerprints=collections.defaultdict(list); original_matches=set()
    dims={r["key"]:r for r in have if r.get("key") in CODES}
    for n,row in enumerate(inventory,1):
        if not isinstance(row,dict) or not isinstance(row.get("key"),str):
            errors.append(f"row {n}: missing object key");continue
        key=row["key"]
        code=normalized_code(key)
        if code not in CODES and normalized_code(row.get("code","")) not in CODES:
            continue
        if key not in targets:
            if key in other:
                other_keys.add(key);continue
            # Never silently treat an alias or upper-case object as expected.
            errors.append(f"row {n}: noncanonical or wrong-layout CT08 key {key}");continue
        seen[key]+=1
        if seen[key]>1:
            valid.discard(key);original_matches.discard(key);errors.append(f"row {n}: duplicate object key {key}");continue
        c,variant,mime,size,origin_sha=targets[key]
        problem=[]
        if set(row)-FIELDS:problem.append("unknown metadata field")
        if "code" in row and row["code"]!=c:problem.append("code mismatch")
        if row.get("mime")!=mime:problem.append(f"MIME must be {mime}")
        if type(row.get("size")) is not int or row["size"]<=0:problem.append("invalid size")
        elif row["size"]!=size:problem.append(f"size differs from manifest ({size})")
        if "width" in row or "height" in row:
            wh_fields={"o":("w","h"),"f":("fw","fh"),"full":("fw","fh"),"t":("tw","th"),"small":("tw","th")}[variant]
            if any(type(row.get(k)) is not int or row[k]<=0 for k in ("width","height")):
                problem.append("invalid or incomplete dimensions")
            elif tuple(row[k] for k in ("width","height"))!=tuple(dims[c][k] for k in wh_fields):
                problem.append("dimensions differ from manifest")
        if "url" in row:
            try:
                u=urlsplit(row["url"])
                if u.scheme!="https" or u.netloc!="mahabhava.com" or u.path!="/media/"+key or u.query or u.fragment:
                    problem.append("URL isn't the exact own-domain object URL")
            except (ValueError,TypeError,AttributeError):problem.append("invalid URL")
        if variant=="o" and "sha1" not in row:problem.append("original SHA1 missing; original identity unconfirmed")
        if "sha1" in row:
            digest=row["sha1"]
            if not isinstance(digest,str) or not HEX.fullmatch(digest):problem.append("invalid SHA1")
            elif variant=="o" and digest.lower()!=origin_sha:problem.append("original SHA1 differs from manifest")
            if isinstance(digest,str) and HEX.fullmatch(digest):
                fingerprints[digest.lower()].append(key)
        if "etag" in row and (not isinstance(row["etag"],str) or not row["etag"].strip()):
            problem.append("invalid ETag")
        if problem:errors += [f"row {n}: {key}: {p}" for p in problem]
        else:
            valid.add(key)
            if variant=="o":original_matches.add(key)
    missing=sorted(set(targets)-set(seen))
    # Only exact repeated explicit SHA1 values are noteworthy. Size/ETag and a
    # repeated suffix number across variants never establish duplicate photos.
    shared=[{"variants":sorted({targets[k][1] for k in ks}),"sha1":digest,"keys":sorted(set(ks)),"codes":sorted({targets[k][0] for k in ks})} for digest,ks in sorted(fingerprints.items()) if len({targets[k][0] for k in ks})>1]
    originals={k for k,(_,v,*_) in targets.items() if v=="o"}
    unconfirmed=sorted(originals-original_matches)
    metadata_pass=not errors and not missing and len(valid)==len(targets)
    acceptance_pass=metadata_pass and not unconfirmed and not shared
    complete=sum(all(k in valid for k,(c,*_) in targets.items() if c==code) for code in CODES)
    return dict(layout=layout,manifest_codes=len(CODES),expected_objects=len(targets),valid_object_rows=len(valid),complete_photo_codes=complete,
                missing_objects=missing,errors=errors,other_layout_keys_present=len(other_keys),original_sha1_matches=len(original_matches),unconfirmed_originals=unconfirmed,shared_explicit_sha1=shared,
                metadata_pass=metadata_pass,acceptance_pass=acceptance_pass,
                proof="Supplied inventory metadata only; no object/file/delivery/rights verified.")

if __name__=="__main__":
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument("--have",type=Path,required=True);p.add_argument("--inventory",type=Path)
    p.add_argument("--layout",choices=LAYOUTS,required=True)
    a=p.parse_args()
    have=strict_json(a.have)
    targets=expected(have,a.layout)
    if a.inventory is None:
        print(json.dumps(dict(layout=a.layout,manifest_codes=202,expected_objects=len(targets),metadata_pass=False,acceptance_pass=False,proof="Only manifest supplied; inventory absent. No files verified."),indent=2))
        raise SystemExit(2)
    r=validate(have,strict_json(a.inventory),a.layout)
    print(json.dumps(r,indent=2,ensure_ascii=False))
    raise SystemExit(0 if r["acceptance_pass"] else 1)

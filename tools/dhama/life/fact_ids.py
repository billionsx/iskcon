"""Permanent public chronology fact IDs. No new persistent date or text register."""
import argparse
import copy
import hashlib
import json
from pathlib import Path
import re
import tempfile

ID = re.compile(r"lf-[a-f0-9]{24}")
YEAR = re.compile(r"\d{4}\.json")
KINDS = {"e":"life", "r":"recording", "l":"letter-summary", "i":"initiation-summary"}

def compact(value):
    return json.dumps(value, ensure_ascii=False, separators=(",", ":"))

def legacy(row, kind, fact=None):
    p = fact[3:5] if fact is not None else row.get("w", [])
    place = {"ru":p[0], "en":p[1]} if len(p)==2 and all(p) else None
    head = [row["d"], row.get("to"), bool(row.get("a")), KINDS[kind]]
    body = [fact[1], fact[2], place] if fact is not None else [place]
    return "lf-" + hashlib.sha256(compact(head+body).encode()).hexdigest()[:24]

def entries(years):
    seen=set()
    for year, rows in sorted(years.items()):
        for row in rows:
            if row["d"][:4] != year: raise ValueError("row outside source year")
            if "ids" in row and (not isinstance(row["ids"],dict) or not row["ids"] or set(row["ids"])-{"l","i"}):
                raise ValueError("invalid aggregate IDs")
            for k in ("e","r"):
                for i, f in enumerate(row.get(k, [])):
                    if len(f) not in (3,5,6) or (len(f)==6 and (not isinstance(f[5],str) or not ID.fullmatch(f[5]))):
                        raise ValueError("invalid fact tuple")
                    if len(f)>=5 and not ((f[3] is None and f[4] is None) or (isinstance(f[3],str) and isinstance(f[4],str))):
                        raise ValueError("invalid place slots")
                    key=legacy(row,k,f)
                    if key in seen: raise ValueError("duplicate legacy fact key "+key)
                    seen.add(key)
                    yield year,row,k,i,key,f[5] if len(f)==6 else None
            for k in ("l","i"):
                prior=row.get("ids",{}).get(k)
                if prior is not None and (not isinstance(prior,str) or not ID.fullmatch(prior) or not row.get(k)):
                    raise ValueError("orphan or invalid aggregate ID")
                if row.get(k):
                    key=legacy(row,k)
                    if key in seen: raise ValueError("duplicate legacy aggregate key "+key)
                    seen.add(key)
                    yield year,row,k,None,key,prior

def assign(row,k,i,id_):
    if k in ("e","r"):
        f=row[k][i]
        if len(f)==3: f.extend([None,None])
        if len(f)==5: f.append(id_)
        else: f[5]=id_
    else: row.setdefault("ids",{})[k]=id_

def index(years, require_ids=False):
    by_key={}; used=set()
    for _,_,_,_,key,id_ in entries(years):
        if require_ids and id_ is None: raise ValueError("missing permanent ID "+key)
        if id_ is not None:
            if id_ in used: raise ValueError("duplicate permanent ID "+id_)
            used.add(id_)
        by_key[key]=id_
    return by_key

def without_ids(years):
    result=copy.deepcopy(years)
    for rows in result.values():
        for row in rows:
            row.pop("ids",None)
            for k in ("e","r"):
                for f in row.get(k,[]):
                    if len(f)==6:
                        del f[5:]
                        if f[3:]==[None,None]:del f[3:]
    return result

def migrate(years):
    result=copy.deepcopy(years)
    index(result)
    for _,row,k,i,key,id_ in entries(result):assign(row,k,i,id_ or key)
    index(result,True)
    if without_ids(result)!=without_ids(years): raise ValueError("migration altered source content")
    return result

def carry_ids(previous, proposed, decisions=None):
    """Regeneration cannot infer that edited content is the same fact.
    Optional explicit one-time decision JSON: {carry:{newLegacyKey:oldPermanentId},
    new:[newLegacyKey], retire:[oldPermanentId]}. Unknown changes abort before writes.
    """
    if not previous: raise ValueError("existing public chronology is required")
    old=index(previous,True); existing=set(old.values())
    result=copy.deepcopy(proposed); new=index(result)
    decisions=decisions or {}
    if set(decisions)-{"carry","new","retire"}:raise ValueError("unknown decision field")
    carry=decisions.get("carry",{}); additions=set(decisions.get("new",[])); retire=set(decisions.get("retire",[]))
    if not isinstance(carry,dict) or set(carry)&additions or set(carry)-set(new) or additions-set(new):
        raise ValueError("invalid explicit ID decisions")
    if retire-existing or set(carry.values())-existing:raise ValueError("unknown old ID")
    used=set(); unresolved=[]
    for _,row,k,i,key,id_ in entries(result):
        if key in carry:
            chosen=carry[key]
        elif key in old:
            chosen=old[key]
        elif key in additions:
            chosen=key
            if chosen in existing:raise ValueError("new ID would reuse a former ID")
        else:
            unresolved.append(key);continue
        if id_ is not None and id_!=chosen:raise ValueError("new source supplied a conflicting ID")
        if chosen in used or chosen in retire:raise ValueError("duplicate or retired ID "+chosen)
        used.add(chosen);assign(row,k,i,chosen)
    missing=existing-used-retire
    if unresolved or missing:
        raise ValueError("review ID decisions before writing; new/edited keys: "+compact(sorted(unresolved))+"; old IDs missing: "+compact(sorted(missing)))
    if additions & set(old) or set(carry)&set(old):
        raise ValueError("explicit decisions cannot replace existing exact identities")
    index(result,True)
    if without_ids(result)!=without_ids(proposed):raise ValueError("regeneration altered content")
    return result

def load_years(folder):
    return {p.stem:json.loads(p.read_text(encoding="utf8")) for p in sorted(Path(folder).glob("*.json")) if YEAR.fullmatch(p.name)}

def write_years(folder, years):
    """Stage all files before replacement. Never remove non-year files."""
    folder=Path(folder);folder.mkdir(parents=True,exist_ok=True)
    index(years,True)
    with tempfile.TemporaryDirectory(dir=folder.parent,prefix="life-ids-") as tmp:
        stage=Path(tmp)
        for y,rows in sorted(years.items()):
            if not re.fullmatch(r"\d{4}",y):raise ValueError("invalid year")
            (stage/(y+".json")).write_text("[\n"+",\n".join(compact(r) for r in rows)+"\n]\n",encoding="utf8")
        for p in stage.iterdir():p.replace(folder/p.name)
        for p in folder.glob("*.json"):
            if YEAR.fullmatch(p.name) and p.stem not in years:p.unlink()

def main():
    parser=argparse.ArgumentParser(description="Assign permanent IDs to the existing public chronology; no source words change.")
    parser.add_argument("folder",type=Path);parser.add_argument("--write",action="store_true")
    args=parser.parse_args();old=load_years(args.folder)
    if not old:raise ValueError("no year files")
    result=migrate(old)
    print("years",len(result),"permanent IDs",len(index(result,True)),"source words unchanged",without_ids(result)==without_ids(old))
    if args.write:write_years(args.folder,result)

if __name__=="__main__":main()

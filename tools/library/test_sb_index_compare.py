#!/usr/bin/env python3
"""Regression runner for the pinned map wrapper. Synthetic fixtures only.
Usage: python3 tools/library/test_sb_index_compare.py /path/to/sb_ru_audit.py /path/to/sb_ru_compare.py
The two reference tools are the reviewed #122/#159 files, not duplicated here.
"""
import argparse, collections, copy, gzip, hashlib, importlib.util, json, subprocess, sys, tempfile
from pathlib import Path
sys.dont_write_bytecode=True
import sb_index_compare as new
def load_module(name,path):
    spec=importlib.util.spec_from_file_location(name,path)
    m=importlib.util.module_from_spec(spec);sys.modules[name]=m;spec.loader.exec_module(m);return m
def sample(canto,old,expected):
    verses=[]
    for chapter,(pages,count,comments) in enumerate(old.BASE[canto],1):
        key=f"sb.{canto}.{chapter}"
        mandatory={v[len(key)+1:] for v in old.REFERENCE[canto]|old.NO_SCRIPT[canto] if v.startswith(key+".")}
        spans=[r.rsplit(".",1)[-1] for r in expected[canto,chapter][2]]
        assert len(spans)==pages
        labels={key+"."+v for v in spans};marked=labels&old.REFERENCE[canto]
        selected=marked|set(sorted(labels-marked)[:comments-len(marked)])
        for n in spans:
            ref=key+"."+n
            verses.append({"id":ref,"division_id":key,"devanagari":"" if ref in old.NO_SCRIPT[canto] else "अ","translit":"T","tokens":[["a","b"]],"texts":[{"edition_id":"sb-ru","translation":"T","purport":"P" if ref in selected else ""}]})
    return {"work":"sb","verses":verses}

def run(oldpath,comparepath,mappath):
    old=new.load_audit(oldpath);prev=load_module("prior_compare",comparepath)
    map_text=mappath.read_bytes().decode("utf8");early=(mappath.parent/"sb-ordinary-index-1-2.md").read_bytes().decode("utf8");e=new.read_map(map_text,old,early)
    assert len(e)==335 and sum(x[0] for x in e.values())==13000 and sum(x[1] for x in e.values())==14090
    assert sum(sum("-" in ref for ref in x[2]) for x in e.values())==770
    assert prev.BASE==old.BASE and prev.EXPECTED=={k:(old.TOTALS[k][0],*tuple(map(sum,zip(*old.BASE[k])))) for k in (1,2)}
    assert tuple(map(sum,zip(*old.TOTALS.values())))==(335,13000,14090)
    def fixture(canto):
        if canto<=2:return sample(canto,old,e)
        verses=[]
        for (n,ch),(p,s,refs) in e.items():
            if n!=canto:continue
            for ref in refs:verses.append({"id":ref,"division_id":ref.rsplit(".",1)[0],"devanagari":"अ","translit":"T","tokens":[["a","b"]],"texts":[{"edition_id":"sb-ru","translation":"T","purport":"P" if int(ref.split(".")[-1].split("-")[0])%2 else ""}]})
        return {"work":"sb","verses":verses}
    for canto in range(1,13):
        r=new.check(fixture(canto),canto,old,e)
        assert not r["exact_reference_errors"],r["exact_reference_errors"]
        assert r["blocked"]==(canto>=3)
        assert bool(r["pending_RU_href"])==(canto==5)
        if canto>=3:assert r["legacy_errors"]==["no independent per-chapter/commentary counts: obtain where report"],r["legacy_errors"]
        else:assert r["legacy_errors"]==[]
    # The newly reviewed #122 variant reports contaminated originals separately.
    # The previously pinned audit remains usable, but cannot certify this layer.
    d=fixture(3);d["verses"][0]["devanagari"]="Деванагари।"
    rr=new.check(d,3,old,e)
    assert rr["blocked"] and not rr["exact_reference_errors"]
    if hasattr(old,"original_state"):
        assert rr["legacy_original_diagnostics"]["mixed_heading"]["keys"]==[d["verses"][0]["id"]]
    else:
        assert rr["legacy_original_diagnostics"] is None
    def replace(d,src,dst,newdiv=False):
        v=next(v for v in d["verses"] if v["id"]==src);v["id"]=dst
        if newdiv:v["division_id"]=dst.rsplit(".",1)[0]
    # Same count and last number, wrong group boundary.
    d=fixture(3);replace(d,"sb.3.9.27-28","sb.3.9.27");replace(d,"sb.3.9.29","sb.3.9.28-29")
    r=new.check(d,3,old,e);assert r["legacy_errors"]==["no independent per-chapter/commentary counts: obtain where report"];assert r["exact_reference_errors"]["missing_exact_ref"] and r["exact_reference_errors"]["unexpected_or_duplicate_ref"]
    # Compensation between chapters: exact totals of canto unchanged.
    d=fixture(3);v=next(v for v in d["verses"] if v["id"]=="sb.3.1.45");d["verses"].remove(v);v["id"]="sb.3.2.35";v["division_id"]="sb.3.2";idx=next(i for i,v in enumerate(d["verses"]) if v["division_id"]=="sb.3.3");d["verses"].insert(idx,v)
    r=new.check(d,3,old,e);assert r["legacy_errors"]==["no independent per-chapter/commentary counts: obtain where report"];assert len(r["exact_reference_errors"]["independent_chapter_count"])==2
    # Degenerate 1–1 accepted by legacy numeric check.
    d=fixture(3);replace(d,"sb.3.1.1","sb.3.1.1-1");r=new.check(d,3,old,e);assert r["legacy_errors"]==["no independent per-chapter/commentary counts: obtain where report"];assert r["exact_reference_errors"]["invalid_ref_or_degenerate_range"]
    # Legacy 1–2 counts unchanged but new general strict check detects 1–1.
    d=fixture(1);replace(d,"sb.1.1.1","sb.1.1.1-1");r=new.check(d,1,old,e);assert not r["legacy_errors"];assert r["blocked"] and r["exact_reference_errors"]["invalid_ref_or_degenerate_range"]
    # Order, duplicate, missing, wrong division and malformed source label.
    for kind in ["order","duplicate","missing","wrong_div","malformed"]:
        d=fixture(3 if kind!="malformed" else 5)
        if kind=="order":d["verses"][0],d["verses"][1]=d["verses"][1],d["verses"][0]
        elif kind=="duplicate":d["verses"].insert(1,copy.deepcopy(d["verses"][0]))
        elif kind=="missing":d["verses"].pop(0)
        elif kind=="wrong_div":d["verses"][0]["id"]="sb.3.2.1"
        else:replace(d,"sb.5.16.20-21","sb.5.16.20-2")
        r=new.check(d,3 if kind!="malformed" else 5,old,e);assert r["blocked"] and r["exact_reference_errors"],kind

    # Tampered map must be refused even if chapter totals remain equal.
    bad=[map_text.replace("| 45 | 45 | — |","| 46 | 45 | — |",1),
         map_text.replace("| 43 | 44 | 27-28 |","| 43 | 44 | 27-28, 28-29 |",1),
         map_text.replace("| [1](https://vedabase.io/ru/library/sb/3/1/) | 45 | 45 | — |","",1)]
    shifted=map_text.replace("| 43 | 44 | 27-28 |","| 43 | 44 | 28-29 |",1)
    assert shifted!=map_text
    for src in [*bad,shifted]:
        try:new.read_map(src,old,early)
        except ValueError:pass
        else:raise AssertionError("unreviewed map accepted")
    # Structural guards are separately exercised on a synthetic test-only pin.
    pin=new.MAP_SHA256
    try:
        for src in bad:
            new.MAP_SHA256=hashlib.sha256(src.encode("utf8")).hexdigest()
            try:new.read_map(src,old,early)
            except ValueError:pass
            else:raise AssertionError("invalid map structure accepted")
    finally:new.MAP_SHA256=pin
    # Compiled filenames and TOC: prove the previous source-only check cannot
    # detect a compensated shift confined to the compiled result.
    with tempfile.TemporaryDirectory() as td:
        root=Path(td);(root/"v").mkdir()
        d=fixture(3);ids=[v["id"] for v in d["verses"]]
        toc={"divisions":[{"id":"sb.3","slug":"3","chapters":[
            {"id":f"sb.3.{h}","verses":row[1]} for (n,h),row in e.items() if n==3]}]}
        (root/"toc.json").write_text(json.dumps(toc))
        for ref in ids:(root/"v"/(ref.removeprefix("sb.")+".json")).touch()
        assert new.compare_compiled(root,[3],old,e,ids)=={}
        for before,after in [("3.9.27-28","3.9.27"),("3.9.29","3.9.28-29")]:
            (root/"v"/(before+".json")).rename(root/"v"/(after+".json"))
        assert not new.check(d,3,old,e)["exact_reference_errors"]
        r=new.compare_compiled(root,[3],old,e,ids)
        assert len(r["missing_independent_compiled_ref"])==2 and len(r["unexpected_independent_compiled_ref"])==2
        for before,after in [("3.9.27","3.9.27-28"),("3.9.28-29","3.9.29")]:
            (root/"v"/(before+".json")).rename(root/"v"/(after+".json"))
        toc["divisions"][0]["chapters"][0]["verses"]+=1
        (root/"toc.json").write_text(json.dumps(toc))
        assert new.compare_compiled(root,[3],old,e,ids)["toc_number_count"]==["sb.3.1"]
        toc["divisions"][0]["chapters"][0]["verses"]-=1
        toc["divisions"][0]["chapters"][:2]=reversed(toc["divisions"][0]["chapters"][:2])
        (root/"toc.json").write_text(json.dumps(toc))
        assert "toc_chapter_order" in new.compare_compiled(root,[3],old,e,ids)
    for c in (1,2):
        r=new.check(fixture(c),c,old,e)
        assert not r["unverified_grouped_chapters"] and len(new.known_refs(c,old,e))==old.TOTALS[c][0]
        assert not r["exact_reference_errors"]
    # Same chapter counts, same known control refs, but wrong grouping at 1.2.
    d=fixture(1);replace(d,"sb.1.2.28-29","sb.1.2.28");replace(d,"sb.1.2.30","sb.1.2.29-30")
    r=new.check(d,1,old,e);assert not r["legacy_errors"] and r["exact_reference_errors"]["missing_exact_ref"]
    try:new.read_map(map_text,old,early.replace("28-29","29-30",1))
    except ValueError:pass
    else:raise AssertionError("unreviewed early map accepted")
    # CLI end-to-end: the valid synthetic extract remains blocked, invalid map
    # and unreviewed old script give the sanitized input-error exit2.
    with tempfile.TemporaryDirectory() as td:
        root=Path(td); data=root/"fixture.json.gz";badmap=root/"bad.md";badold=root/"bad.py"
        with gzip.open(data,"wt",encoding="utf8") as f:json.dump(fixture(3),f)
        badmap.write_text(shifted,encoding="utf8");badold.write_text("# changed",encoding="utf8");(root/"sb-ordinary-index-1-2.md").write_text(early,encoding="utf8")
        cmd=[sys.executable,str(Path(new.__file__).resolve()),str(data)]
        def cli(m,o):
            r=subprocess.run([*cmd,str(m),str(o),"--canto","3"],text=True,capture_output=True)
            return r.returncode,json.loads(r.stdout)
        rc,out=cli(mappath,oldpath);assert rc==1 and out[0]["blocked"] and not out[0]["exact_reference_errors"]
        for m,o in [(badmap,oldpath),(mappath,badold)]:
            rc,out=cli(m,o);assert rc==2 and out=={"error":"ValueError"}
    print("OK: compiled 4 scenarios; 1–2 exact 2 controls + compensated/refusal; 12 baseline, 4 compensated/degenerate, 5 structural negatives, 4 pin refusals, 3 structure refusals, 3 CLI; 335 chapters / 13000 synthetic refs / 14090 numbers")

if __name__=="__main__":
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument("old",type=Path);p.add_argument("prior_compare",type=Path)
    p.add_argument("--map",type=Path,default=Path(__file__).resolve().parents[2]/"docs/library/sb-ordinary-index.md")
    a=p.parse_args();run(a.old,a.prior_compare,a.map)

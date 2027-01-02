#!/usr/bin/env python3
"""Synthetic compiled nod fixtures; no network, no book text."""
import hashlib
import json
import tempfile
import unittest
from pathlib import Path
from collections import defaultdict
from nod_compiled_audit import audit, AuditError, SOURCE

CONCLUSION = "fixture-conclusion"  # synthetic identifier, not a claim about Vedabase slug
IDS = ["dedication","preface","introduction"]+[str(i) for i in range(1,52)]+[CONCLUSION]
ROLES = ["dedication","preface","introduction"]+["chapter"]*51+["conclusion"]

def manifest():
    return {"source":SOURCE,"entries":[{"id":i,"role":r} for i,r in zip(IDS,ROLES)]}

def data(front=False, many=False):
    ids=(["about"] if front else [])+IDS
    rows=[]; out={}; vocab=defaultdict(list)
    for i,k in enumerate(ids):
        label="Fixture "+k
        body="контроль маркер"+str(i)
        if many and i==0:
            body += " "+" ".join("синтетика"+str(x).zfill(5) for x in range(2400))
        row={"id":"brs."+k,"number":k,"title_ru":label,"title_en":"","source_url":"",
             "prose":1,"words":len(body.split()),"verses":max(1,round(len(body.split())/250))}
        rows.append(row)
        out["l/"+k]={"id":row["id"],"number":k,"title":label,"kick":"","blocks":[["p",body]]}
        for w in set(body.split()):
            vocab[w].append(i)
    # Independently build the fixture from simple plain lexical words.
    shards=[];starts=[];current={};size=0
    for w,positions in sorted(vocab.items()):
        delta=[positions[0]]+[b-a for a,b in zip(positions,positions[1:])]
        cost=len(w)+4+sum(len(str(x))+1 for x in delta)
        if current and size+cost>24000:
            shards.append(current);current={};size=0
        if not current:starts.append(w)
        current[w]=delta;size+=cost
    if current:shards.append(current)
    out["toc"]={"name":"Synthetic Nod","chapters":rows}
    out["x"]={"units":["@"+k for k in ids],"starts":starts}
    out.update({f"x/{k}":v for k,v in enumerate(shards)})
    return out

def write(root, obj, meta=None, rev=None):
    compiled=hashlib.sha256(json.dumps(obj,ensure_ascii=False,sort_keys=True).encode()).hexdigest()
    folder=root/(rev or compiled[:10]);folder.mkdir()
    for name,v in obj.items():
        f=folder/(name+".json");f.parent.mkdir(parents=True,exist_ok=True)
        f.write_text(json.dumps(v,ensure_ascii=False),encoding="utf-8")
    m=root/"ordinary.json";m.write_text(json.dumps(meta if meta is not None else manifest()),encoding="utf-8")
    return folder,m

class Checks(unittest.TestCase):
    def run_case(self, mutate=None, *, front=False,many=False,meta=None,expected=None,rev=None,pin=None):
        x=data(front,many)
        if mutate:mutate(x)
        with tempfile.TemporaryDirectory() as d:
            folder,m=write(Path(d),x,meta,rev)
            if expected:
                with self.assertRaisesRegex(AuditError,expected):audit(folder,m,toc_pin=pin)
                return None
            return audit(folder,m,toc_pin=pin)
    def test_complete(self):
        r=self.run_case()
        self.assertEqual((r["numbered_chapters"],r["source_additions"],r["toc_rows"],r["indexed_units"]),(51,4,55,55))
        self.assertFalse(r["editorial_or_rights_verified"])
    def test_front(self):
        r=self.run_case(front=True);self.assertEqual((r["generated_front_matter"],r["toc_rows"],r["indexed_units"]),(1,56,56))
    def test_many_shards(self):
        self.assertGreater(self.run_case(many=True)["shards"],1)
    def test_missing_preface(self):
        def f(x):
            x["toc"]["chapters"].pop(1);del x["l/preface"];x["x"]["units"].pop(1)
        self.run_case(f,expected="toc:row-count")
    def test_header_only(self):
        def f(x):x["l/preface"]["blocks"]=[["h","Fixture heading"]]
        self.run_case(f,expected="page:no-body-preface")
    def test_signature_only(self):
        def f(x):x["l/preface"]["blocks"]=[["e","Fixture signature"]]
        self.run_case(f,expected="page:no-body-preface")
    def test_repeated_title_as_paragraph(self):
        def f(x):x["l/preface"]["blocks"]=[["p",x["l/preface"]["title"]]]
        self.run_case(f,expected="page:no-body-preface")
    def test_missing_page(self):
        self.run_case(lambda x:x.pop("l/preface"),expected="l/preface:missing-file")
    def test_empty_page(self):
        self.run_case(lambda x:x["l/preface"].update(blocks=[]),expected="page:empty-preface")
    def test_row_swap(self):
        def f(x):
            a=x["toc"]["chapters"];a[3],a[4]=a[4],a[3]
        self.run_case(f,expected="toc:ordered-IDs")
    def test_bad_index_unit(self):
        self.run_case(lambda x:x["x"]["units"].__setitem__(0,"@preface"),expected="search:units")
    def test_missing_token(self):
        self.run_case(lambda x:x["x/0"].pop("маркер0"),expected="search:tokens-0")
    def test_missing_posting(self):
        self.run_case(lambda x:x["x/0"]["контроль"].pop(),expected="search:postings-0")
    def test_wrong_posting(self):
        self.run_case(lambda x:x["x/0"].__setitem__("маркер1",[2]),expected="search:postings-0")
    def test_duplicate_posting(self):
        self.run_case(lambda x:x["x/0"].__setitem__("маркер0",[0,0]),expected="search:invalid-delta")
    def test_out_of_range(self):
        self.run_case(lambda x:x["x/0"].__setitem__("маркер0",[55]),expected="search:position-out-of-range")
    def test_wrong_start(self):
        self.run_case(lambda x:x["x"]["starts"].__setitem__(0,"zzz"),expected="search:starts")
    def test_orphan_shard(self):
        self.run_case(lambda x:x.__setitem__("x/99",{"extra":[0]}),expected="compiled:unexpected")
    def test_unknown_front(self):
        def f(x):
            x["toc"]["chapters"][0]["id"]="brs.fake";x["toc"]["chapters"][0]["number"]="fake"
        self.run_case(f,front=True,expected="toc:unknown-front")
    def test_wrong_revision(self):
        self.run_case(rev="0000000000",expected="revision:digest-mismatch")
    def test_wrong_manifest_source(self):
        m=manifest();m["source"]="fixture";self.run_case(meta=m,expected="official-toc:source")
    def test_missing_manifest_extra(self):
        m=manifest();m["entries"].pop(1);self.run_case(meta=m,expected="official-toc:55-required")
    def test_pin(self):
        self.run_case(pin="0"*64,expected="official-toc:digest-mismatch")
    def test_word_count(self):
        self.run_case(lambda x:x["toc"]["chapters"][0].update(words=3),expected="toc:word-count")
    def test_duplicate_json_key(self):
        with tempfile.TemporaryDirectory() as d:
            folder,m=write(Path(d),data())
            f=folder/"x.json";f.write_text('{"units":[],"units":[],"starts":[]}',encoding="utf-8")
            with self.assertRaisesRegex(AuditError,"duplicate-key"):audit(folder,m)

if __name__=="__main__":
    unittest.main()

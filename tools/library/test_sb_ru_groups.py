"""Synthetic SB grouped verse and postings contract; no texts from books."""
import json
import tempfile
import unittest
from pathlib import Path
from sb_ru_compare import compare

def run(mode="normal",comparator=compare):
    refs=["1.1.1-2","1.1.3"]
    count=3
    if mode=="self_range": refs=["1.1.1-1","1.1.2"];count=2
    if mode=="gap": refs=["1.1.1-2","1.1.4"]
    if mode=="overlap": refs=["1.1.1-2","1.1.2"]
    verses=[];base=[]
    for i,ref in enumerate(refs):
        tr=["Alpha synthetic","Beta synthetic"][i]
        b=[["p","Group body"]] if i==0 else []
        v={"ref":ref,"division":"sb.1.1","division_number":"1","label":"Synthetic","devanagari":"अ","translit":"A","words":"W — G","translation":tr,"blocks":b,"tokens":[],"prev":refs[i-1] if i else None,"next":refs[i+1] if i+1<len(refs) else None}
        verses.append(v)
        base.append({"id":"sb."+ref,"division_id":"sb.1.1","devanagari":"अ","translit":"A","tokens":[["W","G"]],"texts":[{"edition_id":"sb-ru","translation":tr,"purport":"Group body" if i==0 else ""}]})
    data={"work":"sb","divisions":[{"id":"sb.1","title":{"ru":"Canto"}},{"id":"sb.1.1","title":{"ru":"Chapter"}}],"verses":base}
    toc={"divisions":[{"id":"sb.1","slug":"1","title_ru":"Canto","chapters":[{"id":"sb.1.1","number":"1","title_ru":"Chapter","verses":count-1 if mode=="toc_count" else count}]}]}
    ch={"title":"Chapter","intro":[["p","Prelude synthetic"]]}
    lv=[{"ref":v["ref"],"translation":v["translation"]} for v in verses]
    cv=[{k:v[k] for k in ("ref","label","devanagari","translit","words","translation","blocks","tokens")} for v in verses]
    shard={"alpha":[0],"beta":[1],"body":[0],"group":[0],"prelude":[2],"synthetic":[0,1,1]}
    if mode=="wrong_posting": shard["alpha"]=[1]
    if mode=="bad_posting": shard["alpha"]=[3]
    if mode=="missing_posting": del shard["group"]
    files={"toc":toc,"l/1.1":{**ch,"verses":lv},"c/1.1":{**ch,"verses":cv},"x":{"starts":["alpha"],"units":refs+["@1.1"]}}
    files.update({"v/"+v["ref"]:v for v in verses})
    if mode!="missing_shard": files["x/0"]=shard
    if mode=="missing_intro_unit": files["x"]["units"]=refs
    if mode=="prose":
        # Actual compiler shape: an independently stored non-numbered prose
        # section before the chapter, and chapter intro after its two units.
        toc["divisions"][0]["chapters"].insert(0,{"id":"sb.1.preface","number":"preface","title_ru":"Artificial preface","prose":1,"verses":1})
        files["l/1.preface"]={"title":"Artificial preface","blocks":[["p","Preface synthetic"]]}
        files["x"]={"starts":["alpha"],"units":["@1.preface",*refs,"@1.1"]}
        files["x/0"]={"alpha":[1],"beta":[2],"body":[1],"group":[1],"preface":[0],"prelude":[3],"synthetic":[0,1,1,1]}
    with tempfile.TemporaryDirectory() as d:
        p=Path(d)
        for k,x in files.items():
            f=p/(k+".json");f.parent.mkdir(parents=True,exist_ok=True);f.write_text(json.dumps(x,ensure_ascii=False),encoding="utf8")
        return comparator(data,p,through=1,expected={1:(1,2,count,1)},no_script={1:set()},per_chapter={1:[(2,count,1)]})

class Test(unittest.TestCase):
    def test_true_group(self):
        r=run()
        self.assertEqual(r["structural"],{})
        self.assertEqual(r["differences_without_spaces"],{})
        self.assertEqual(r["counts"]["1"]["compiled"]["pages"],2)
        self.assertEqual(r["counts"]["1"]["compiled"]["numbers"],3)
    def test_prose_before_and_intro_after(self):
        r=run("prose")
        self.assertEqual(r["structural"],{})
        self.assertEqual(r["differences_without_spaces"],{})
    def test_self_range(self): self.assertTrue(run("self_range")["structural"])
    def test_gap(self): self.assertTrue(run("gap")["structural"])
    def test_overlap(self): self.assertTrue(run("overlap")["structural"])
    def test_toc_count(self): self.assertTrue(run("toc_count")["structural"])
    def test_wrong_posting(self): self.assertTrue(run("wrong_posting")["structural"])
    def test_invalid_posting(self): self.assertTrue(run("bad_posting")["structural"])
    def test_missing_posting(self): self.assertTrue(run("missing_posting")["structural"])
    def test_missing_shard(self): self.assertTrue(run("missing_shard")["structural"])
    def test_intro_unit(self): self.assertTrue(run("missing_intro_unit")["structural"])

if __name__=="__main__": unittest.main()


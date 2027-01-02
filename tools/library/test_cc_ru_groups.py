"""Synthetic grouped verse contract for the offline CC comparator."""
import json
import tempfile
import unittest
from pathlib import Path
from cc_ru_compare import compare

def run(mode="normal", comparator=compare):
    # One actual group and one individual row. The index uses row offsets,
    # not individual verse numbers.
    refs=["adi.1.1-2","adi.1.3"]
    if mode=="self_range": refs=["adi.1.1-1","adi.1.2"]
    if mode=="gap": refs=["adi.1.1-2","adi.1.4"]
    if mode=="overlap": refs=["adi.1.1-2","adi.1.2"]
    expected_count=2 if mode=="self_range" else 3
    verses=[];base=[]
    for i,ref in enumerate(refs):
        tr=["Alpha synthetic","Beta synthetic"][i]
        b=[["p","Group body"]] if i==0 else []
        v={"ref":ref,"division":"cc.adi.1","division_number":"1","label":"Synthetic","devanagari":"ক","translit":"A","words":"W — G","translation":tr,"blocks":b,"tokens":[],"prev":refs[i-1] if i else None,"next":refs[i+1] if i+1<len(refs) else None}
        verses.append(v)
        base.append({"id":"cc."+ref,"devanagari":"ক","translit":"A","tokens":[["W","G"]],"texts":[{"edition_id":"cc-ru","translation":tr,"purport":"Group body" if i==0 else ""}]})
    data={"divisions":[{"id":"cc.adi","title":{"ru":"Volume"}},{"id":"cc.adi.1","title":{"ru":"Chapter"}}],"verses":base}
    toc={"divisions":[{"id":"cc.adi","slug":"adi","title_ru":"Volume","chapters":[{"id":"cc.adi.1","title_ru":"Chapter","verses":expected_count-1 if mode=="toc_count" else expected_count}]}]}
    ch={"title":"Chapter","intro":[["p","Prelude synthetic"]]}
    lv=[{"ref":v["ref"],"translation":v["translation"]} for v in verses]
    cv=[{k:v[k] for k in ("ref","label","devanagari","translit","words","translation","blocks","tokens")} for v in verses]
    shard={"alpha":[0],"beta":[1],"body":[0],"group":[0],"prelude":[2],"synthetic":[0,1,1]}
    if mode=="wrong_posting": shard["alpha"]=[1]
    if mode=="bad_posting": shard["alpha"]=[3]
    if mode=="missing_posting": del shard["group"]
    files={"toc":toc,"l/adi.1":{**ch,"verses":lv},"c/adi.1":{**ch,"verses":cv},"x":{"starts":["alpha"],"units":refs+["@adi.1"]}}
    files.update({"v/"+v["ref"]:v for v in verses})
    if mode!="missing_shard": files["x/0"]=shard
    if mode=="missing_intro_unit": files["x"]["units"]=refs
    with tempfile.TemporaryDirectory() as d:
        p=Path(d)
        for k,x in files.items():
            f=p/(k+".json");f.parent.mkdir(parents=True,exist_ok=True);f.write_text(json.dumps(x,ensure_ascii=False),encoding="utf8")
        return comparator(data,p,expected=(("adi",1,2),))

class Test(unittest.TestCase):
    def test_true_group(self):
        r=run()
        self.assertEqual(r["structural"],{})
        self.assertEqual(r["differences_without_spaces"],{})
        self.assertEqual(r["counts"]["adi"]["compiled_rows"],2)
        self.assertEqual(r["counts"]["adi"]["compiled_numbers"],3)
    def test_self_range(self):
        self.assertTrue(run("self_range")["structural"])
    def test_gap(self):
        self.assertTrue(run("gap")["structural"])
    def test_overlap(self):
        self.assertTrue(run("overlap")["structural"])
    def test_toc_count(self):
        self.assertTrue(run("toc_count")["structural"])
    def test_wrong_posting(self):
        self.assertTrue(run("wrong_posting")["structural"])
    def test_invalid_posting(self):
        self.assertTrue(run("bad_posting")["structural"])
    def test_missing_posting(self):
        self.assertTrue(run("missing_posting")["structural"])
    def test_missing_shard(self):
        self.assertTrue(run("missing_shard")["structural"])
    def test_missing_intro_unit(self):
        self.assertTrue(run("missing_intro_unit")["structural"])

if __name__=="__main__": unittest.main()


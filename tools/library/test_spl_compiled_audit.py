"""Synthetic compiler-format files only. No real book texts, network or writes outside tempdir."""
import json
import tempfile
import unittest
from pathlib import Path
from spl_compiled_audit import ADDITIONAL,CHAPTERS,audit,plain,revision,tokens
import re
from collections import defaultdict

def sample(mode="good"):
    files={}
    groups=[]
    total=0
    for v in (1,2):
        rows=[]
        keys=[k for k in ADDITIONAL+CHAPTERS if k.startswith(f"{v}.")]
        for k in keys:
            no=k.split(".",1)[1]
            title=f"Fixture {k}"
            blocks=[["h",title],["p",f"Artificial payload for {k}. Unique{v}{no.replace(chr(45), chr(120))}."]]
            if k=="1.1":
                if mode=="empty": blocks=[]
                elif mode=="heading": blocks=[["h",title]]
                elif mode=="label": blocks=[["p","1. "+title],["g",""]]
                elif mode=="changed": blocks=[["h",title],["p","Different artificial payload."]]
            words=sum(len(plain(b[1]).split()) for b in blocks);total+=words
            row={"id":"spl."+k,"number":no,"title_ru":title,"title_en":"","source_url":"","verses":max(1,round(words/250)),"words":words,"prose":1}
            rows.append(row)
            files["l/"+k]={"id":row["id"],"number":no,"title":title,"kick":"","blocks":blocks}
        groups.append({"id":f"spl.{v}","slug":str(v),"number":str(v),"kick":"","title_ru":f"Volume {v}","chapters":rows})
    files["toc"]={"name":"Fixture","divisions":groups}
    files["x"]={"starts":["artificial"],"units":["@"+r["id"][4:] for g in groups for r in g["chapters"]]}
    # The compiler indexes the entire prose page, including headings.
    postings=defaultdict(list)
    for i,u in enumerate(files["x"]["units"]):
        for w in {w for b in files["l/"+u[1:]]["blocks"] for w in re.findall(r"[^\W_]+",plain(b[1]).lower()) if len(w)>1}:
            postings[w].append(i)
    index={w:[ids[0]]+[b-a for a,b in zip(ids,ids[1:])] for w,ids in sorted(postings.items())}
    words=sorted(index); mid=len(words)//2
    files["x"]["starts"]=[words[0],words[mid]]
    files["x/0"]={w:index[w] for w in words[:mid]}
    files["x/1"]={w:index[w] for w in words[mid:]}
    # Each additional page gets an independent term in its body; all pages share 'artificial'.
    target=files["x"]["units"].index("@1.preface")
    chapter=files["x"]["units"].index("@1.1")
    shard=next(s for k,s in files.items() if k.startswith("x/") and "unique1preface" in s)
    if mode=="missing-posting": del shard["unique1preface"]
    elif mode=="chapter-substitution": shard["unique1preface"]=[chapter]
    elif mode=="out-of-range": shard["unique1preface"]=[84]
    elif mode=="duplicate-posting": shard["unique1preface"]=[target,0]
    elif mode=="wrong-start": files["x"]["starts"][1]="zzzzzz"
    elif mode=="wrong-shard": (files["x/1"] if shard is files["x/0"] else files["x/0"])["unique1preface"]=shard.pop("unique1preface")

    if mode=="missing": del files["l/1.1"]
    if mode=="index": files["x"]["units"].pop()
    if mode=="tocwords": groups[0]["chapters"][0]["words"]+=1
    if mode=="badid": groups[0]["chapters"][0]["id"]="Untrusted arbitrary sentence."
    entry={"rev":revision(files),"words":total,"chapters":65,"parts":2,"verses":0,"prose":1}
    return files,entry

def evaluate(mode="good",pin=None):
    files,entry=sample(mode)
    with tempfile.TemporaryDirectory() as d:
        root=Path(d)/entry["rev"]
        for k,v in files.items():
            f=root/(k+".json");f.parent.mkdir(parents=True,exist_ok=True)
            f.write_text(json.dumps(v,ensure_ascii=False,separators=(",",":")),encoding="utf8")
        return audit(root,entry,pin)

class Test(unittest.TestCase):
    def test_valid_format(self):
        r=evaluate()
        self.assertEqual(r["errors"],{})
        self.assertEqual(len(r["readings"]),84)
        self.assertEqual(r["files"],88)
    def test_empty_even_with_matching_revision(self):
        r=evaluate("empty")
        self.assertEqual(r["errors"]["empty_or_title_only"],["1.1"])
        self.assertNotIn("revision",r["errors"])
    def test_heading_only_even_with_positive_words(self):
        r=evaluate("heading")
        self.assertEqual(r["errors"]["empty_or_title_only"],["1.1"])
        self.assertGreater(r["readings"]["1.1"]["words"],0)
        self.assertNotIn("chapter_words",r["errors"])
    def test_plain_title_only(self):
        self.assertEqual(evaluate("label")["errors"]["empty_or_title_only"],["1.1"])
    def test_missing(self):
        self.assertEqual(evaluate("missing")["errors"]["missing_read_file"],["1.1"])
    def test_index(self):
        self.assertEqual(evaluate("index")["errors"]["index_units"],["x"])
    def test_toc_words(self):
        self.assertEqual(evaluate("tocwords")["errors"]["chapter_words"],["1.preface"])
    def test_independent_content_pin(self):
        r=evaluate()
        self.assertEqual(evaluate("changed")["errors"],{}) # structural data cannot certify semantic accuracy
        self.assertEqual(evaluate("changed",r["compiledManifestSha256"])["errors"],{"compiled_manifest_mismatch":["manifest"]})
    def test_bad_id_does_not_echo_value(self):
        r=evaluate("badid")
        self.assertEqual(r["errors"]["toc_key"],["invalid-id"])
        self.assertNotIn("Untrusted arbitrary sentence",json.dumps(r))
    def test_no_text_in_report(self):
        r=evaluate()
        self.assertNotIn("Artificial payload",json.dumps(r))
        self.assertNotIn("Fixture 1.1",json.dumps(r))

    def test_search_additional_pages(self):
        files,_=sample()
        units=files["x"]["units"]
        for key in ADDITIONAL:
            v,no=key.split(".",1)
            word="unique"+v+no.replace("-","x")
            shard=next(s for k,s in files.items() if k.startswith("x/") and word in s)
            self.assertEqual([units[i] for i in shard[word]],["@"+key])
        self.assertEqual(len([u for u in units if u[1:] in CHAPTERS]),65)
        shared=next(s["artificial"] for k,s in files.items() if k.startswith("x/") and "artificial" in s)
        self.assertEqual(shared,[0]+[1]*83)
    def test_compiler_tokenization(self):
        self.assertEqual(tokens("<i>Élan</i><br>Ёж Йога&nbsp;Ḳṛṣṇa a"),{"elan","еж","йога","krsna"})
    def test_bad_search_postings(self):
        cases={"missing-posting":"index_missing_words","chapter-substitution":"index_posting_mismatch","out-of-range":"index_posting_shape","duplicate-posting":"index_posting_shape","wrong-start":"index_shard_boundary","wrong-shard":"index_shard_boundary"}
        for mode,error in cases.items():
            with self.subTest(mode=mode):
                r=evaluate(mode)
                self.assertEqual(set(r["errors"]),{error})
                self.assertNotIn("unique1preface",json.dumps(r))

if __name__=="__main__": unittest.main()


"""Synthetic compiler-format files only. No real book texts, network or writes outside tempdir."""
import json
import tempfile
import unittest
from pathlib import Path
from spl_compiled_audit import ADDITIONAL,CHAPTERS,audit,plain,revision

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
            blocks=[["h",title],["p",f"Artificial payload for {k}."]]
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
    files["x/0"]={"artificial":[0]}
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
        self.assertEqual(r["files"],87)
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

if __name__=="__main__": unittest.main()


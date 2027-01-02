"""Pure JSON regressions for the offline CC comparator. Artificial words only."""
import json
import tempfile
import unittest
from pathlib import Path
from cc_ru_compare import compare

REF="adi.1.1"
CH="adi.1"
GROUP="adi"

def run(mode="normal", comparator=compare, part=GROUP):
    GROUP,CH,REF=part,part+".1",part+".1.1"
    title="Artificial chapter"
    v={"ref":REF,"division":"cc."+CH,"division_number":"1","label":"Text","devanagari":"ক","translit":"A","words":"W — G","translation":"Artificial meaning","blocks":[["h","Heading"],["p","Body"],["v","Closing"]],"tokens":[],"prev":None,"next":None}
    t={"edition_id":"cc-ru","translation":v["translation"],"purport":"HeadingBodyClosing"}
    base={"id":"cc."+REF,"division_id":"cc."+CH,"devanagari":v["devanagari"],"translit":v["translit"],"tokens":[["W","G"]],"texts":[t]}
    missing=set(); comments=1
    if mode=="empty_optional":
        v["devanagari"]=base["devanagari"]=""
        v["blocks"]=[];t["purport"]="";missing={REF};comments=0
    if mode=="labels":
        v["translation"]=t["translation"]="Перевод"
        v["translit"]=base["translit"]="Текст"
        v["words"]=" — ";base["tokens"]=[["",""]]
    if mode=="punctuated_labels":
        v["translation"]=t["translation"]="Перевод:"
        v["translit"]=base["translit"]="Текст."
        v["words"]="Синонимы: — ";base["tokens"]=[["Синонимы:",""]]
        v["blocks"]=[["p","Комментарий:"]];t["purport"]="Комментарий:"
    if mode=="colophon_only":
        v["blocks"]=[["v","КОНЕЦ УСЛОВНОЙ ГЛАВЫ"]];t["purport"]="КОНЕЦ УСЛОВНОЙ ГЛАВЫ"
    if mode=="ru_with_iast":
        v["translation"]=t["translation"]="Русский пример Ārya"
    if mode=="latin_vs_ru":
        t["translation"]="Искусственный перевод"
    if mode=="script":
        v["devanagari"]=base["devanagari"]="Artificial heading"
    if mode=="script_prefix":
        # A compiler must not carry the Russian heading into the original.
        v["devanagari"]="Деванагариক";base["devanagari"]=v["devanagari"]
    if mode=="heading":
        v["blocks"]=[["h","Heading"]];t["purport"]="Heading"
    if mode=="purport_label":
        v["blocks"]=[["p","Комментарий"]];t["purport"]="Комментарий"
    if mode=="label_only":
        v["blocks"]=[["h","Комментарий"],["p","Перевод"]];t["purport"]="КомментарийПеревод"
    data={"work":"cc","divisions":[{"id":"cc."+GROUP,"title":{"ru":"Artificial group"}},{"id":"cc."+CH,"title":json.dumps({"ru":title})}],"verses":[base]}
    row={"id":"cc."+CH,"number":"1","title_ru":title,"verses":1}
    toc={"divisions":[{"id":"cc."+GROUP,"slug":GROUP,"title_ru":"Artificial group","chapters":[row]}]}
    cv={k:v[k] for k in ("ref","label","devanagari","translit","words","translation","blocks","tokens")}
    if mode=="chapter_kind": cv["blocks"]=[["h","Heading"],["h","Body"],["v","Closing"]]
    lv={"ref":REF,"translation":v["translation"]}
    if mode=="chapter_translation": lv["translation"]="Other"
    # Exact compiler-format index for this small synthetic example.
    terms={"artificial","meaning","heading","body","closing"}
    if mode=="empty_optional": terms={"artificial","meaning"}
    elif mode=="labels": terms={"перевод","текст","heading","body","closing"}
    elif mode=="punctuated_labels": terms={"перевод","текст","синонимы","комментарий"}
    elif mode=="colophon_only": terms={"artificial","meaning","конец","условной","главы"}
    elif mode=="ru_with_iast": terms={"русский","пример","arya","heading","body","closing"}
    elif mode=="heading": terms={"artificial","meaning","heading"}
    elif mode=="purport_label": terms={"artificial","meaning","комментарий"}
    elif mode=="label_only": terms={"artificial","meaning","комментарий","перевод"}
    files={"toc":toc,"v/"+REF:v,"c/"+CH:{"title":title,"verses":[cv]},"l/"+CH:{"title":title,"verses":[lv]},"x":{"units":[REF],"starts":[min(terms)]},"x/0":{word:[0] for word in terms}}
    with tempfile.TemporaryDirectory() as d:
        p=Path(d)
        for k,x in files.items():
            f=p/(k+".json");f.parent.mkdir(parents=True,exist_ok=True);f.write_text(json.dumps(x,ensure_ascii=False),encoding="utf8")
        return comparator(data,p,through=part,expected=((part,1,1),))

class Test(unittest.TestCase):
    def assert_flag(self,r,k):
        self.assertEqual(r["structural"][k]["keys"],[REF])
    def test_good_and_optional(self):
        for mode in ("normal","empty_optional"):
            r=run(mode)
            self.assertEqual(r["structural"],{})
            self.assertEqual(r["differences_without_spaces"],{})
    def test_matching_non_script(self):
        r=run("script")
        self.assertEqual(r["differences_without_spaces"],{})
        for side in ("base","compiled"): self.assert_flag(r,side+"_original_without_script")
    def test_heading_in_original(self):
        r=run("script_prefix")
        for side in ("base","compiled"): self.assert_flag(r,side+"_original_with_heading")
    def test_matching_label_only_fields(self):
        r=run("labels")
        self.assertEqual(r["differences_without_spaces"],{})
        for side in ("base","compiled"):
            for field in ("translation","translit","words"): self.assert_flag(r,side+"_empty_or_label_"+field)
    def test_commentary_heading_without_body(self):
        r=run("heading")
        self.assertEqual(r["differences_without_spaces"],{})
        self.assert_flag(r,"compiled_commentary_without_body")
    def test_commentary_service_label(self):
        r=run("purport_label")
        for side in ("base","compiled"): self.assert_flag(r,side+"_commentary_without_body")
    def test_commentary_only_labels(self):
        self.assert_flag(run("label_only"),"compiled_commentary_without_body")
    def test_madhya_punctuated_service_labels(self):
        r=run("punctuated_labels",part="madhya")
        self.assertEqual(r["parts"],["madhya"])
        self.assertEqual(r["differences_without_spaces"],{})
        for side in ("base","compiled"):
            for field in ("translation","translit","words"):
                self.assertEqual(r["structural"].get(side+"_empty_or_label_"+field,{}).get("keys"),["madhya.1.1"])
            self.assertEqual(r["structural"].get(side+"_commentary_without_body",{}).get("keys"),["madhya.1.1"])
    def test_madhya_colophon_only_is_not_heading(self):
        r=run("colophon_only",part="madhya")
        self.assertEqual(r["parts"],["madhya"])
        self.assertEqual(r["structural"],{})
        self.assertEqual(r["differences_without_spaces"],{})
    def test_same_latin_translation_is_review_not_structural_error(self):
        r=run()
        self.assertEqual(r["structural"],{})
        self.assertEqual(r["differences_without_spaces"],{})
        for side in ("base","compiled"):
            self.assertEqual(r["translation_script_review"][side+"_latin_without_cyrillic"],{"count":1,"keys":[REF]})
    def test_cyrillic_translation_with_iast_not_flagged(self):
        r=run("ru_with_iast")
        self.assertEqual(r["structural"],{})
        self.assertEqual(r["differences_without_spaces"],{})
        self.assertEqual(r["translation_script_review"],{})
    def test_difference_and_script_review_remain_independent(self):
        r=run("latin_vs_ru")
        self.assertEqual(r["structural"],{})
        self.assertEqual(r["differences_without_spaces"]["translation"]["keys"],[REF])
        self.assertEqual(r["translation_script_review"],{"compiled_latin_without_cyrillic":{"count":1,"keys":[REF]}})
    def test_duplicate_chapter_drops_format(self):
        r=run("chapter_kind")
        self.assertEqual(r["structural"]["chapter_content"]["keys"],["c/"+REF])
    def test_chapter_translation_differs(self):
        r=run("chapter_translation")
        self.assertEqual(r["structural"]["chapter_content"]["keys"],["l/"+REF])

if __name__=="__main__": unittest.main()


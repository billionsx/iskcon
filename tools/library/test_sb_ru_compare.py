"""Synthetic HTML only; no book content, network or publication."""
import contextlib, importlib.util, io, json, tempfile, unittest
from pathlib import Path
from sb_ru_compare import compare
spec=importlib.util.spec_from_file_location("compiler",Path(__file__).with_name("compile.py"))
compiler=importlib.util.module_from_spec(spec); spec.loader.exec_module(compiler)

def page(title,body): return f'<main><section><h1>{title}</h1></section><div>{body}</div></main>'
def link(path,title): return f'<p><a href="/ru/library/{path}/">{title}</a></p>'
def area(k,body): return f'<div class="av-{k}">{body}</div>'
def fixture(split=False, outside=False):
    h={"ru/sb":page("Книга",link("sb/1","Песнь")),
       "ru/sb/1":page("Песнь",link("sb/1/1","Глава")),
       "ru/sb/1/1":page("1. Глава","<p>Введение.</p>"+link("sb/1/1/1-2","Тексты 1-2")+link("sb/1/1/3","Текст 3")),
       "ru/sb/1/1/1-2":page("Тексты 1-2",
          area("devanagari","<h2>Деванагари</h2><p>अ</p>")+
          area("verse_text","<p>ā</p>")+
          area("synonyms","<p>a — А; b — Б</p>")+
          area("translation","<p>Перевод.</p>")+
          area("purport",'<h2>Комментарий</h2><p>Один.</p><p>Два.</p><p class="italic text-center">КОНЕЦ УСЛОВНОЙ ГЛАВЫ</p>')),
       "ru/sb/1/1/3":page("Текст 3",area("devanagari","<h2>Деванагари</h2>")+
          area("verse_text","<p>ī</p>")+area("synonyms","<p>c — В</p>")+area("translation","<p>Другой.</p>"))}
    if split:
        h["ru/sb/1/1/1-2"]=h["ru/sb/1/1/1-2"].replace("<p>a — А; b — Б</p>","<p>a — А;</p><p>b — Б</p>").replace("<h2>Деванагари</h2>","<div><h2>Деванагари</h2></div>")
    if outside:
        h["ru/sb/1/1/1-2"]=h["ru/sb/1/1/1-2"].replace("</div></main>","<p>Внешний колофон.</p></div></main>")
    data={"work":"sb","divisions":[{"id":"sb.1","title":json.dumps({"ru":"Песнь","en":"Wrong"})},{"id":"sb.1.1","title":{"ru":"Глава","en":"Wrong"}}],
        "verses":[{"id":"sb.1.1.1-2","division_id":"sb.1.1","devanagari":"अ","translit":"ā","tokens":[["a","А"],["b","Б"]],"texts":[{"edition_id":"sb-ru","translation":"Перевод.","purport":"Один.Два.КОНЕЦ УСЛОВНОЙ ГЛАВЫ"}]},
                  {"id":"sb.1.1.3","division_id":"sb.1.1","devanagari":"","translit":"ī","tokens":[["c","В"]],"texts":[{"edition_id":"sb-ru","translation":"Другой.","purport":""}]}]}
    if outside: data["verses"][0]["texts"][0]["purport"]+="Внешний колофон."
    return h,data

class Store:
    def __init__(self,h,p): self.h=h; self.p=p
    def list(self,root): return set(self.h)
    def get(self,k): return self.h[k]
    def put(self,k,v):
        f=self.p/k; f.parent.mkdir(parents=True,exist_ok=True); f.write_text(json.dumps(v),encoding="utf8")

class Test(unittest.TestCase):
    def run_case(self,extra=False):
        h,data=fixture(extra)
        with tempfile.TemporaryDirectory() as d:
            p=Path(d)
            with contextlib.redirect_stdout(io.StringIO()):
                m=compiler.compile_book(Store(h,p),"ru/sb",kept=h)
            root=p/"sb"/"ru"/m["rev"]
            r=compare(data,root,1,expected={1:(1,2,3,1)},no_script={1:{"1.1.3"}},per_chapter={1:[(2,3,1)]})
            def get(k): return json.loads((root/(k+".json")).read_text())
            return r,get("v/1.1.1-2"),get("v/1.1.3"),get("c/1.1")
    def test_baseline(self):
        r,v,empty,ch=self.run_case()
        self.assertEqual(r["structural"],{})
        self.assertEqual(r["differences_without_spaces"],{})
        self.assertEqual(ch["title"],"Глава")
        self.assertEqual(ch["intro"],[["p","Введение."]])
        self.assertEqual(v["blocks"],[["p","Один."],["p","Два."],["v","КОНЕЦ УСЛОВНОЙ ГЛАВЫ"]])
        self.assertIsNone(empty["devanagari"])
    def test_split_layers_preserved(self):
        r,v,_,_=self.run_case(True)
        self.assertEqual(r["structural"],{})
        self.assertEqual(r["differences_without_spaces"],{})
        self.assertEqual(v["devanagari"],"अ")
    def test_outside_av_rejected_before_output(self):
        for split in (False,True):
            with self.subTest(split=split), tempfile.TemporaryDirectory() as d:
                h,_=fixture(split=split,outside=True)
                p=Path(d)
                log=io.StringIO()
                with contextlib.redirect_stdout(log):
                    m=compiler.compile_book(Store(h,p),"ru/sb",kept=h)
                self.assertIsNone(m)
                self.assertIn("содержимое вне слоёв",log.getvalue())
                self.assertEqual(list(p.iterdir()),[])


if __name__=="__main__": unittest.main()


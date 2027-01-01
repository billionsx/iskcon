import gzip,tempfile,unittest
from pathlib import Path
from antya_purport_audit import audit_page,run,expected,CHAPTERS

def fixture(block="", extra=""):
    return '<main><div class="av-translation"><h2>Перевод</h2><p>Placeholder</p></div>'+block+extra+'</main>'

def purport(x):
    return '<div class="av-purport"><h2>Комментарий</h2>'+x+'</div>'

class Audit(unittest.TestCase):
    def test_structural(self):
        cases=[
            ("no_purport",fixture()),
            ("heading_or_empty",fixture(purport('<h3>Другой заголовок</h3>'))),
            ("commentary_body",fixture(purport('<p>Placeholder</p>'))),
            ("commentary_body",fixture(purport('<p class="text-center italic">Verse placeholder</p>'))),
            ("colophon_only",fixture(purport('<p class="italic">Конец главы. Placeholder.</p>'))),
            ("colophon_only",fixture(purport('<h3>Конец главы</h3>'))),
            ("colophon_only",fixture(extra='<div class="av-colophon"><p>Placeholder</p></div>')),
            ("ambiguous_italic_only",fixture(purport('<p class="italic">Placeholder</p>'))),
            ("commentary_body",fixture(purport('<p>Placeholder</p><p class="italic">Конец главы</p>'))),
        ]
        for want,html in cases:self.assertEqual(audit_page(html)["status"],want)
        self.assertEqual(audit_page('<main><div class="av-translation"><h2>Перевод</h2></div></main>')["page"],"invalid_translation_marker")
        self.assertEqual(audit_page('<body>Not a page</body>')["page"],"invalid_main")
    def test_count_and_missing(self):
        self.assertEqual(sum(len(expected(ch)) for ch in CHAPTERS),490)
        with tempfile.TemporaryDirectory() as d:
            root=Path(d)
            for ch in CHAPTERS:
                f=root/"ru"/"cc"/"antya"/str(ch);f.mkdir(parents=True)
                for i,r in enumerate(expected(ch)):
                    source=fixture(purport('<p>Placeholder</p>') if i==0 else '')
                    with gzip.open(f/(r+".html.gz"),"wt",encoding="utf8") as stream:stream.write(source)
            report=run(root)
            self.assertEqual(sum(x["counts"]["valid_pages"] for x in report.values()),490)
            self.assertEqual(sum(x["counts"]["commentary_body"] for x in report.values()),5)
            self.assertFalse(any(x["missing"] or x["unexpected"] or x["invalid"] for x in report.values()))
            (root/"ru/cc/antya/17/1.html.gz").unlink()
            report=run(root)
            self.assertEqual(report["17"]["missing"],["1"])
if __name__=="__main__": unittest.main()

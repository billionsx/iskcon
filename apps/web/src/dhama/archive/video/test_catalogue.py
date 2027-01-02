"""Checks the closed catalogue uses bibliographic metadata only."""
import importlib.util
from pathlib import Path
import unittest
from html.parser import HTMLParser

P=Path(__file__).with_name("catalogue.py")
spec=importlib.util.spec_from_file_location("catalogue",P)
c=importlib.util.module_from_spec(spec);spec.loader.exec_module(c)

class HTMLCheck(HTMLParser):
    def __init__(self):
        super().__init__();self.rows=0;self.media=[];self.external=[];self.robots=None
    def handle_starttag(self,tag,attrs):
        a=dict(attrs)
        if tag=="li" and a.get("class")=="vc-row":self.rows+=1
        if tag in {"video","audio","iframe","object","embed","img","source"}:self.media.append(tag)
        for k in ("href","src","srcset","poster","action"):
            if "://" in a.get(k,"") or a.get(k,"").startswith("//"):self.external.append((tag,k))
        if tag=="meta" and a.get("name")=="robots":self.robots=a.get("content")

class PreviewTest(unittest.TestCase):
    def test_bibliography_only(self):
        rows=c.read_records()
        self.assertEqual(len(rows),224)
        self.assertEqual(len({r["key"] for r in rows}),224)
        for l in ("ru","en"):
            html=c.render(rows,l);p=HTMLCheck();p.feed(html)
            self.assertEqual(p.rows,224);self.assertEqual(p.media,[]);self.assertEqual(p.external,[])
            self.assertEqual(p.robots,"noindex,nofollow");self.assertIn("media-src 'none'",html)
            self.assertNotIn("https://",html);self.assertIn("224",html)
    def test_unknown_fields(self):
        r=next(x for x in c.read_records() if x["precision"]=="unknown" and not x["place"])
        html=c.render([r],"en")
        self.assertIn('data-year="" data-place=""',html)
        self.assertNotIn("1900",html)
    def test_precise_range(self):
        r=next(x for x in c.read_records() if x["date"]=="1967" and x["date_to"]=="1968")
        self.assertIn('data-year="1967 1968"',c.render([r],"ru"))
    def test_escape(self):
        r=dict(c.read_records()[0],title='<script src="https://evil.invalid"></script>')
        self.assertNotIn('<script src="https://evil.invalid">',c.render([r],"en"))

if __name__=="__main__":unittest.main()

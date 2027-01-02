#!/usr/bin/env python3
"""Compiler opt-in controls on neutral parsed-page fixtures only (no corpus/parser test)."""
import contextlib
import copy
import hashlib
import importlib.util
import io
import json
import pathlib
import sys
import tempfile
import types
import unittest
from unittest.mock import patch
from phrase_index import PhraseIndexError, local_phrase_paths, validate_phrase_index

HERE = pathlib.Path(__file__).resolve().parent
PACK = lambda obj: json.dumps(obj, ensure_ascii=False, sort_keys=True, separators=(",", ":")).encode()


def module(path, name):
    spec = importlib.util.spec_from_file_location(name, path)
    m = importlib.util.module_from_spec(spec)
    # These tests replace Page with already-parsed, neutral structures. bs4 is
    # not invoked; a stub only permits importing compiler code when not installed.
    try:
        import bs4  # noqa: F401
    except ImportError:
        stub = types.ModuleType("bs4")
        stub.BeautifulSoup = stub.Comment = stub.NavigableString = type("UnusedParser", (), {})
        with patch.dict(sys.modules, {"bs4": stub}):
            spec.loader.exec_module(m)
    else:
        spec.loader.exec_module(m)
    return m


class Page:
    def __init__(self, path, data):
        self.path = path
        self.title = data.get("title", "Neutral")
        self.kick = ""
        self.kids = copy.deepcopy(data.get("kids", []))
        self.intro = copy.deepcopy(data.get("intro", []))
        self.verse = bool(data.get("verse"))
        self._blocks = copy.deepcopy(data.get("verse", []))

    def verse_blocks(self, n):
        return [["n", n], *self._blocks], {b[0] for b in self._blocks}

    def outside_av_text_count(self):
        return 0


def bg():
    root = "en/bg"
    return {
        root: {"kids": [(root+"/1", "Chapter 1")]},
        root+"/1": {"title":"Chapter 1", "intro":[["p","Neutral intro"]],
                    "kids":[(root+"/1/1","Text 1"),(root+"/1/2","Text 2")]},
        root+"/1/1": {"verse":[["r","a a blue bird"],["s","neutral translit"],["w","neutral words"],["p","separate paragraph","c"]]},
        root+"/1/2": {"verse":[["r","blue"],["w","bird"]]},
    }


def partial_cc():
    root="en/cc"
    return {
        root: {"kids":[(root+"/adi","Adi"),(root+"/madhya","Madhya")]},
        root+"/adi":{"kids":[(root+"/adi/1","Chapter 1")]},
        root+"/adi/1":{"kids":[(root+"/adi/1/1","Text 1")]},
        root+"/adi/1/1":{"verse":[["r","a blue bird"],["p","neutral body","c"]]},
        root+"/madhya":{"kids":[(root+"/madhya/1","Chapter 1")]},
        # madhya/1 absent: compiler must retain completed adi and forward opt-in through recursion.
    }


class Store:
    def __init__(self, pages):
        self.pages=pages; self.files={}; self.src="neutral source"; self.out="neutral output"

    def list(self, root):
        return set(self.pages)

    def get(self, p):
        return self.pages[p]

    def put(self, key, obj):
        self.files[key]=json.dumps(obj,ensure_ascii=False,separators=(",",":"))


def run_compile(m, root, pages, **kw):
    s=Store(copy.deepcopy(pages))
    m.Page=Page
    with contextlib.redirect_stdout(io.StringIO()):
        result=m.compile_book(s,root,**kw)
    return result,s.files


def inner(man, files, root):
    lang,work=root.split("/")
    prefix=f"{work}/{lang}/{man['rev']}/"
    return {k.removeprefix(prefix).removesuffix(".json"):json.loads(v)
            for k,v in files.items()}


def plain_text():
    return "# Fixture\nNeutral intro\n@ 1\nr: a a blue bird\nNeutral paragraph\n@ 2\nr: blue\nw: bird\n"


class Compilers(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.compile=module(HERE/"compile.py","phrase_test_compile")
        cls.plain=module(HERE/"plain.py","phrase_test_plain")

    def test_compiled_opt_in_and_default(self):
        m=self.compile
        for root,pages in (("en/bg",bg()),("en/cc",partial_cc())):
            man,files=run_compile(m,root,pages)
            man_off,files_off=run_compile(m,root,pages,phrase=False)
            self.assertEqual((man,files),(man_off,files_off))
            expected = {"en/bg": ("9105c5522d","0870a9f2c66cc8e4a5c1b814162e8b557284efdeeafe7fe99dc476d89a11ecf1"),
                        "en/cc": ("a2484dd840","fee438fd92b6624577313623213c140702acdf421064ba594cdddbfbb4126a6a")}[root]
            self.assertEqual((man["rev"],hashlib.sha256(PACK((man,files))).hexdigest()),expected)
            pos,pfiles=run_compile(m,root,pages,phrase=True)
            self.assertEqual(pos["phrase"],1)
            self.assertNotEqual(pos["rev"],man["rev"])
            self.assertNotIn("phrase",man)
            a,b=inner(man,files,root),inner(pos,pfiles,root)
            sidecar={k:v for k,v in b.items() if k=="x/p" or k.startswith("x/p-")}
            validate_phrase_index(a,sidecar)
            self.assertEqual(a,{k:v for k,v in b.items() if k not in sidecar})
            if root.endswith("cc"):
                self.assertEqual(pos["soon"],1)

    def test_remote_rejected(self):
        s=Store(bg());s.src=None
        with self.assertRaises(PhraseIndexError): self.compile.compile_book(s,"en/bg",phrase=True)
        self.assertEqual(s.files,{})

    def test_plain_opt_in_and_default(self):
        p=self.plain
        old=p.build("fixture","en",plain_text(),"Fixture")
        same=p.build("fixture","en",plain_text(),"Fixture",phrase=False)
        self.assertEqual(old,same)
        self.assertEqual((old[0],hashlib.sha256(PACK(old)).hexdigest()),("da88a1e6ae","411feba09f3a4efb37951a8424799e4e1cd493b1b1040e7dd8bd95ee2f546e24"))
        rev,out,man=p.build("fixture","en",plain_text(),"Fixture",phrase=True)
        self.assertEqual(man["phrase"],1);self.assertNotEqual(rev,old[0])
        sidecar={k:v for k,v in out.items() if k=="x/p" or k.startswith("x/p-")}
        validate_phrase_index(old[1],sidecar)
        self.assertEqual(old[1],{k:v for k,v in out.items() if k not in sidecar})

    def test_path_guard(self):
        with tempfile.TemporaryDirectory() as tmp:
            root=pathlib.Path(tmp);repo=root/"project";repo.mkdir()
            src=root/"src";src.mkdir();dst=root/"dst"
            self.assertEqual(local_phrase_paths(src,dst,repo),(str(src),str(dst)))
            for a,b in ((None,dst),(src,None),(repo,dst),(src,repo/"out"),(src,src),(src,src/"out"),(src,root)):
                with self.assertRaises(PhraseIndexError): local_phrase_paths(a,b,repo)
            with tempfile.TemporaryDirectory() as sibling:
                other = pathlib.Path(sibling)
                with self.assertRaises(PhraseIndexError): local_phrase_paths(root,other/"out",repo)
                with self.assertRaises(PhraseIndexError): local_phrase_paths(other,root,repo)
            dst.mkdir();(dst/"file").write_text("neutral")
            with self.assertRaises(PhraseIndexError): local_phrase_paths(src,dst,repo)

    def test_compile_cli_guard_and_local_manifest(self):
        m=self.compile
        with tempfile.TemporaryDirectory() as tmp:
            root=pathlib.Path(tmp);repo=root/"project";repo.mkdir();src=root/"src";src.mkdir();dst=root/"dst"
            ready=repo/"ready.json";ready.write_text("guard")
            calls=[]
            def local_store(a,b):
                calls.append((a,b));return Store(bg())
            args=["--phrase-index","--dir",str(src),"--out",str(dst),"en/bg"]
            with patch.object(m,"REPO",repo),patch.object(m,"READY",ready),patch.object(m,"Store",local_store),patch.object(m,"Page",Page),contextlib.redirect_stdout(io.StringIO()):
                for bad in (["--phrase-index","en/bg"],args[:-1]+["new"],args[:-1]+["en/bg","--mask"]):
                    self.assertEqual(m.main(bad),2)
                self.assertEqual(calls,[])
                self.assertEqual(m.main(args),0)
            self.assertEqual(ready.read_text(),"guard")
            self.assertEqual(json.loads((dst/"ready.json").read_text())["en"]["bg"]["phrase"],1)

    def test_compile_cli_no_flag(self):
        m=self.compile
        with tempfile.TemporaryDirectory() as tmp:
            root=pathlib.Path(tmp);repo=root/"project";repo.mkdir();src=root/"src";src.mkdir();dst=root/"dst"
            ready=repo/"ready.json";ready.write_text('{"en":{},"ru":{}}')
            with patch.object(m,"REPO",repo),patch.object(m,"READY",ready),patch.object(m,"Store",lambda a,b: Store(bg())),patch.object(m,"Page",Page),contextlib.redirect_stdout(io.StringIO()):
                self.assertEqual(m.main(["--dir",str(src),"--out",str(dst),"en/bg"]),0)
            self.assertEqual(json.loads(ready.read_text()),{"en":{},"ru":{}})
            entry=json.loads((dst/"ready.json").read_text())["en"]["bg"]
            self.assertEqual(entry["rev"],"9105c5522d")
            self.assertNotIn("phrase",entry)

    def test_plain_cli_no_flag(self):
        p=self.plain
        with tempfile.TemporaryDirectory() as tmp:
            root=pathlib.Path(tmp);repo=root/"project";repo.mkdir();lib=repo/"library";lib.mkdir()
            src=repo/"source";src.mkdir();dst=root/"dst";(src/"fixture.en.txt").write_text(plain_text())
            (lib/"catalog.json").write_text(json.dumps({"books":[{"id":"fixture","title":{"en":"Fixture"}}]}))
            with patch.object(p,"REPO",repo),patch.object(p,"LIB",lib),patch.object(p,"SRC",src),contextlib.redirect_stdout(io.StringIO()):
                p.main(["--out",str(dst)])
            manifest=json.loads((lib/"ready.json").read_text())
            rev,out,man=p.build("fixture","en",plain_text(),"Fixture")
            self.assertEqual(manifest,{"en":{"fixture":man},"ru":{"fixture":{**man,"in":"en"}}})
            actual={str(f.relative_to(dst/"fixture"/"en"/rev)).removesuffix(".json"):json.loads(f.read_text()) for f in (dst/"fixture"/"en"/rev).rglob("*.json")}
            self.assertEqual(actual,out)
            self.assertNotIn("phrase",man)
            self.assertFalse((dst/"ready.json").exists())

    def test_plain_cli_local_only(self):
        p=self.plain
        with tempfile.TemporaryDirectory() as tmp:
            root=pathlib.Path(tmp);repo=root/"project";repo.mkdir();lib=repo/"library";lib.mkdir()
            src=root/"source";src.mkdir();dst=root/"dst";(src/"fixture.en.txt").write_text(plain_text())
            ready=lib/"ready.json";ready.write_text("guard")
            (lib/"catalog.json").write_text(json.dumps({"books":[{"id":"fixture","title":{"en":"Fixture"}}]}))
            args=["--phrase-index","--dir",str(src),"--out",str(dst)]
            with patch.object(p,"REPO",repo),patch.object(p,"LIB",lib),patch.object(p,"SRC",repo/"must-not-read"),contextlib.redirect_stdout(io.StringIO()):
                self.assertEqual(p.main(["--phrase-index","--out",str(dst)]),2)
                p.main(args)
                self.assertEqual(p.main(args),2) # nonempty existing output: refuse overwrite
            self.assertEqual(ready.read_text(),"guard")
            self.assertEqual(json.loads((dst/"ready.json").read_text())["en"]["fixture"]["phrase"],1)


if __name__=="__main__":
    unittest.main()

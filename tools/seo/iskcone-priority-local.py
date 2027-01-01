#!/usr/bin/env python3
"""Read-only priority migration diagnostic. No network, no text output, no redirects.
Usage: python3 p2-priority10.py --archive-root <extracted archive parent> --dist <local built dist>
Archive root is the local directory containing the indexed page<ID>body.html files. The comparison is
strict normalized-text evidence only; never content/media/Apple/SEO approval.
"""
import argparse, hashlib, json, re, sys, unicodedata, unittest
from unittest.mock import patch
from pathlib import Path
from html.parser import HTMLParser

ROWS = json.loads(r'''[{"source":"/ru/lila","pageid":"49138229","bytes":74136,"sha":"88a47bea1413a1f8f88b2532913d07e1eedf97decaf92880bbc9823d71642b6d","target":"seo/ru/companions.html","route":"/ru/companions"},{"source":"/ru/ramananda-rai","pageid":"10738405","bytes":75342,"sha":"c71f2e2543024eeee63a49fc16e216e418d2dd2011a5b598e54f303cf1f209c8","target":"persona/ramananda-raya/ru.html","route":"/ru/ramananda-ray"},{"source":"/ru/bhajans/bhaktivinod-thakur/gurudev","pageid":"30649766","bytes":47019,"sha":"bb8853740e170c3dabfc0288c07175aca4418c9821f2a3165775ecbbc880cd2f","target":"works-shell/t/saranagati-43.json","route":"/ru/acharya-books/works/saranagati-43"},{"source":"/ru/bhajans/bhaktivinod-thakur/ohe-vaishnava-thakur","pageid":"39599739","bytes":46876,"sha":"8f990f4ca3c102ffff07337de5d96607a11edf1b126e1ba7d8dd917c899060fd","target":"works-shell/t/saranagati-39.json","route":"/ru/acharya-books/works/saranagati-39"},{"source":"/ru/books","pageid":"49156703","bytes":48189,"sha":"87e079d0947df02f45b4544b8bc063109f266d16ac5ee079d2ef0f4e0ceadbf1","target":null,"route":null},{"source":"/ru/prabhupada-siksamrita/jivopis","pageid":"49213161","bytes":146502,"sha":"fc30d6155479edb0823d2e1dfbe8cc1ff2ead1027fd20de3f201ef57c9232044","target":null,"route":null},{"source":"/ru/prabhupada-siksamrita/obshestvo-predannih","pageid":"49923321","bytes":105905,"sha":"9bb87471cc0f3279de7a0bb27207e288e0834254dfc0f0e3aabb97e914b86690","target":null,"route":null},{"source":"/ru/prabhupada-siksamrita/gbc","pageid":"50075127","bytes":400855,"sha":"7340096a58b493703fd2f4f2db87d6dfc236cf05c3e65c51284e73abdda1e4fc","target":null,"route":null},{"source":"/mahabhava","pageid":"43557308","bytes":310611,"sha":"530d15d5281ed13d451f139a6cde7042448cff0ddc6b6f4cc572420565c99706","target":"seo/ru/home.html","route":"/ru"},{"source":"/en/mahabhava","pageid":"104278716","bytes":281091,"sha":"bb0880073b38155dafad67f20da4ee628a8d1441f599ef1ddc62aab99087a45f","target":"seo/en/home.html","route":"/"}]''')
VOID = set("area base br col embed hr img input link meta param source track wbr".split())
SKIP = set("script style noscript template svg head nav footer header".split())
BLOCKS = set("p div section article h1 h2 h3 h4 h5 h6 li blockquote br tr td".split())
LIMIT = 20 * 1024 * 1024

def norm(s):
    return " ".join(unicodedata.normalize("NFC", s).split())

class Page(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.stack, self.records, self.text, self.main, self.media = [], {}, [], [], {}
        self.headings = []
        self.has_main = False
    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        parent = self.stack[-1] if self.stack else (None, False, None, False)
        key = a.get("id","")
        rec = key if re.fullmatch(r"rec\d+", key) else parent[2]
        skip = parent[1] or tag in SKIP or "hidden" in a or a.get("aria-hidden") == "true"
        inside_main = parent[3] or tag == "main" or a.get("role") == "main"
        if inside_main: self.has_main = True
        if rec and rec not in self.records: self.records[rec] = []
        if rec and not skip and (tag in ("img","video","audio","iframe") or a.get("data-original") or a.get("data-bg-img")):
            self.media[rec] = self.media.get(rec,0)+1
        if tag in BLOCKS and not skip: self.add(" ", rec, inside_main)
        if tag not in VOID: self.stack.append((tag,skip,rec,inside_main))
    def handle_startendtag(self,tag,attrs):
        self.handle_starttag(tag,attrs)
        if tag not in VOID: self.handle_endtag(tag)
    def handle_endtag(self,tag):
        for i in range(len(self.stack)-1,-1,-1):
            if self.stack[i][0] == tag:
                _,skip,rec,inside_main = self.stack[i]
                if tag in BLOCKS and not skip: self.add(" ",rec,inside_main)
                del self.stack[i:]
                break
    def add(self, data, rec, inside_main):
        self.text.append(data)
        if inside_main: self.main.append(data)
        if rec: self.records.setdefault(rec,[]).append(data)
    def handle_data(self,data):
        _,skip,rec,inside_main = self.stack[-1] if self.stack else (None,False,None,False)
        if not skip: self.add(data,rec,inside_main)
    def content(self):
        return norm("".join(self.main if self.has_main else self.text))
    def record_texts(self):
        return {k:norm("".join(v)) for k,v in self.records.items() if norm("".join(v))}

def read_inside(root, rel):
    root = root.resolve(strict=True)
    p = (root / rel).resolve(strict=True)
    if not p.is_relative_to(root) or not p.is_file() or p.stat().st_size > LIMIT:
        raise ValueError("unsafe or oversized")
    return p.read_bytes()

def page(data):
    p=Page()
    p.feed(data.decode("utf-8-sig"))
    p.close()
    return p

def local_target(dist, row):
    data=read_inside(dist,row["target"])
    if row["target"].endswith(".json"):
        d=json.loads(data)
        # The built works payload, not the complete rendered page. Text-only comparison,
        # no audio or notation and no output of source text.
        layers=[norm(" ".join(v)) for key in ("cyr","ru") if isinstance((v:=d.get(key)),list) and all(isinstance(s,str) for s in v)]
        return layers, "works-payload-only"
    p=page(data)
    return [p.content()], "static-main" if p.has_main else "static-fragment"

def compare(records, target):
    matched = [k for k,v in records.items() if any(v in t for t in target)]
    return len(matched), [k for k in records if k not in matched]

def check(row, archive, dist):
    result = {"source":row["source"], "pageid":row["pageid"], "candidate":row["route"], "redirect_ready":False}
    try: raw = read_inside(archive,"page"+row["pageid"]+"body.html")
    except (OSError,ValueError):
        return dict(result,status="source-unavailable")
    if len(raw)!=row["bytes"] or hashlib.sha256(raw).hexdigest()!=row["sha"]:
        return dict(result,status="source-integrity-mismatch")
    try: source=page(raw)
    except (UnicodeError, ValueError):
        return dict(result,status="source-parse-failed")
    records=source.record_texts()
    result.update(source_sha_ok=True,source_nonempty_records=len(records),source_media_refs=sum(source.media.values()))
    if not row["target"]: return dict(result,status="no-approved-local-candidate")
    try: target,kind=local_target(dist,row)
    except (OSError,ValueError,UnicodeError,TypeError):
        return dict(result,status="target-unavailable")
    matched,missing=compare(records,target)
    result.update(target_kind=kind,exact_record_matches=matched,unmatched_records=missing)
    if not records or not all(target): return dict(result,status="insufficient-extraction")
    # Even 100% text overlap is not a redirect release gate. Media, structure,
    # authorship, navigation, canonical URL and owner approval remain separate.
    return dict(result,status="text-overlap-only" if not missing else "text-differences")

class Test(unittest.TestCase):
    def test_records(self):
        p=page(b'<body><div id="rec10"><p>one <b>two</b></p><script>excluded</script><p>three</p><img src="x"></div><div id="rec11">other</div></body>')
        self.assertEqual(p.record_texts(),{"rec10":"one two three","rec11":"other"})
        self.assertEqual(sum(p.media.values()),1)
        self.assertEqual(compare(p.record_texts(),["one two three then other"]), (2,[]))
        self.assertEqual(compare(p.record_texts(),["one two and three"]), (0,["rec10","rec11"]))
    def test_main(self):
        p=page(b'<header>ignore</header><main><p>alpha</p><p>beta</p><div aria-hidden="true">ignore</div></main><footer>ignore</footer>')
        self.assertEqual(p.content(),"alpha beta")
    def test_norm(self):
        self.assertEqual(norm("a\u0301\u00a0 b"),"á b")
    def test_integrity_and_comparison(self):
        raw=b'<div id="rec44"><p>unique text</p></div>'
        row=dict(ROWS[0],bytes=len(raw),sha=hashlib.sha256(raw).hexdigest())
        with patch(__name__+".read_inside",side_effect=[raw,b"<main>unique text</main>"]):
            good=check(row,Path("."),Path("."))
        self.assertEqual(good["status"],"text-overlap-only")
        self.assertFalse(good["redirect_ready"])
        self.assertEqual(good["exact_record_matches"],1)
        with patch(__name__+".read_inside",return_value=raw+b"!"):
            bad=check(row,Path("."),Path("."))
        self.assertEqual(bad["status"],"source-integrity-mismatch")
    def test_missing(self):
        x=check(ROWS[0],Path("/nonexistent-archive"),Path("/nonexistent-dist"))
        self.assertEqual(x["status"],"source-unavailable")
        self.assertFalse(x["redirect_ready"])

def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--archive-root",type=Path)
    parser.add_argument("--dist",type=Path)
    parser.add_argument("--self-test",action="store_true")
    args=parser.parse_args()
    if args.self_test:
        suite=unittest.defaultTestLoader.loadTestsFromTestCase(Test)
        return 0 if unittest.TextTestRunner().run(suite).wasSuccessful() else 1
    if args.archive_root is None or args.dist is None: parser.error("both local roots required")
    out=[check(row,args.archive_root,args.dist) for row in ROWS]
    for row in out: print(json.dumps(row,ensure_ascii=False))
    complete=sum(row.get("source_sha_ok",False) for row in out)
    compare_count=sum("exact_record_matches" in row for row in out)
    print(json.dumps({"expected":len(ROWS),"source_integrity_ok":complete,"targets_compared":compare_count,"source_missing_or_invalid":len(ROWS)-complete,"no_target":sum(not row["candidate"] for row in out),"redirect_approved":0}))
    # Nonzero exit if source/target inaccessible or coverage partial. We deliberately
    # never return a redirect pass even if every text block is matched.
    return 2 if complete!=len(ROWS) or compare_count!=len(ROWS) else 1 if any(r["status"]!="text-overlap-only" for r in out) else 0

if __name__=="__main__": sys.exit(main())

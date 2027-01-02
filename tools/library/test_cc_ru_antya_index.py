"""Independent ordinary Antya index structure; synthetic bodies only, no source text."""
import ast
import json
import re
import tempfile
import unittest
from pathlib import Path

from cc_ru_compare import compare, EXPECTED, plain, span

# Numeric ordinary-index map only; docs/library/cc-antya-ordinary-index.md
# on chatgpt/p3-cc-index-audit (76c678b). Each interval is one page.
CHAPTERS = [
    (223, [[3,4],[103,104]]),
    (172, [[5,6],[24,25],[34,35],[48,49],[153,154]]),
    (272, [[4,5],[78,79],[114,115],[252,253]]),
    (239, [[108,110],[129,130]]),
    (164, [[35,36],[45,46],[49,50],[104,105],[124,125]]),
    (329, [[159,160]]),
    (173, [[50,52],[73,74],[110,111],[153,154]]),
    (103, [[57,58],[67,68],[90,91]]),
    (153, []),
    (162, [[9,11],[15,16],[29,30],[83,84],[125,126],[135,136],[140,141],[154,155]]),
    (108, [[91,93]]),
    (155, [[46,47]]),
    (139, [[136,137]]),
    (123, [[65,66]]),
    (99, []),
    (151, [[108,109],[121,122]]),
    (73, []),
    (121, [[16,17]]),
    (112, []),
    (157, [[67,68],[90,91],[96,98],[142,143],[144,146]]),
]


def refs():
    for chapter, (last, groups) in enumerate(CHAPTERS, 1):
        ends = dict(groups)
        n = 1
        while n <= last:
            end = ends.get(n, n)
            yield f"antya.{chapter}.{n}" + (f"-{end}" if end != n else "")
            n = end + 1


def guard():
    # Execute exact pure structure checker, without importing the HTML parser.
    # Full HTML testing of compile.py stays in test_cc_ru_source.py.
    path = Path(__file__).with_name("compile.py")
    tree = ast.parse(path.read_text(encoding="utf8"))
    selected = [n for n in tree.body if (
        isinstance(n, ast.Assign) and any(isinstance(t, ast.Name) and t.id == "CC_RU_EXPECTED" for t in n.targets)
        or isinstance(n, ast.FunctionDef) and n.name == "cc_ru_structure")]
    ctx = {"re": re, "bare": plain}
    exec(compile(ast.Module(body=selected, type_ignores=[]), str(path), "exec"), ctx)
    return ctx["CC_RU_EXPECTED"], ctx["cc_ru_structure"]


def fixture(refs_list, directory):
    # Ten synthetic omissions exercise diagnostics only; not real missing IDs.
    absent = set(refs_list[:10])
    by = {}
    raw = []
    vrows = []
    for i, ref in enumerate(refs_list):
        ch = ref.rsplit(".", 1)[0]
        script = "" if ref in absent else "ক"
        row = {
            "ref": ref, "division": "cc." + ch, "label": "Synthetic",
            "devanagari": script, "translit": "Translit",
            "words": "Gloss — Meaning", "translation": "Translation",
            "blocks": [], "tokens": [],
            "prev": refs_list[i-1] if i else None,
            "next": refs_list[i+1] if i+1 < len(refs_list) else None,
        }
        vrows.append(row)
        by.setdefault(ch, []).append(row)
        raw.append({
            "id": "cc." + ref, "devanagari": "Бенгальский" + script if script else "",
            "translit": "Translit", "tokens": [["Gloss", "Meaning"]],
            "texts": [{"edition_id": "cc-ru", "translation": "Translation", "purport": ""}],
        })
    div = [{"id": "cc.antya", "title": {"ru": "Part"}}]
    chapters = []
    files = {}
    for ch, vs in by.items():
        div.append({"id": "cc." + ch, "title": {"ru": "Chapter"}})
        chapters.append({"id": "cc." + ch, "title_ru": "Chapter", "verses": sum(span(v["ref"]) for v in vs)})
        files["l/" + ch] = {"title": "Chapter", "verses": [{"ref": v["ref"], "translation": v["translation"]} for v in vs]}
        files["c/" + ch] = {"title": "Chapter", "verses": [{k: v[k] for k in ("ref","label","devanagari","translit","words","translation","blocks","tokens")} for v in vs]}
    files.update({"v/" + v["ref"]: v for v in vrows})
    files["toc"] = {"divisions": [{"id": "cc.antya", "slug": "antya", "title_ru": "Part", "chapters": chapters}]}
    files["x"] = {"starts": ["gloss"], "units": refs_list}
    files["x/0"] = {word: [0] + [1]*(len(refs_list)-1) for word in ("gloss","meaning","translation","translit")}
    for key, value in files.items():
        p = Path(directory) / (key + ".json")
        p.parent.mkdir(parents=True, exist_ok=True)
        p.write_text(json.dumps(value, ensure_ascii=False), encoding="utf8")
    return {"divisions": div, "verses": raw}, sorted(absent)


class Antya(unittest.TestCase):
    def test_guard_and_exact_index(self):
        expected, check = guard()
        self.assertEqual(expected, EXPECTED)
        self.assertEqual(expected[-1], ("antya", 20, 3176))
        full = list(refs())
        self.assertEqual((len(CHAPTERS), len(full), sum(span(v) for v in full),
                          sum(len(g) for _, g in CHAPTERS)), (20,3176,3228,46))
        groups = []
        rows = []
        for slug, nc, nv in expected:
            groups.append({"id": slug})
            for i in range(1, nc+1):
                chapter = f"{slug}.{i}"
                if slug == "antya":
                    numbers = [v.rsplit(".",1)[1] for v in full if v.rsplit(".",1)[0] == chapter]
                else:
                    n = nv // nc + (i <= nv % nc)
                    numbers = [str(j) for j in range(1,n+1)]
                rows.append({"id":chapter,"n":str(i),"g":slug,"v":[{"n":n,"b":[["r","Placeholder"]]} for n in numbers]})
        self.assertEqual(check(rows,groups), [])
        self.assertEqual(sum(len(c["v"]) for c in rows if c["g"]=="antya"),3176)
        rows[-1]["v"] = rows[-1]["v"][:-10]
        self.assertTrue(any("3166/3176" in message for message in check(rows,groups)))

    def test_comparator_full_and_ten_without_original(self):
        full = list(refs())
        with tempfile.TemporaryDirectory() as d:
            data, missing = fixture(full,d)
            r = compare(data,Path(d),through="antya",expected=(EXPECTED[-1],))
        self.assertEqual(r["structural"],{})
        self.assertEqual(r["differences_without_spaces"],{})
        self.assertEqual((r["counts"]["antya"]["base_rows"],r["counts"]["antya"]["compiled_rows"],
                          r["counts"]["antya"]["base_numbers"],r["counts"]["antya"]["compiled_numbers"]),
                         (3176,3176,3228,3228))
        self.assertEqual(r["counts"]["antya"]["base_without_script"],10)
        self.assertEqual(r["counts"]["antya"]["compiled_without_script"],10)
        self.assertEqual(r["without_original"]["base"]["count"],10)
        self.assertEqual(r["without_original"]["compiled"]["count"],10)
        self.assertEqual(sorted(r["without_original"]["base"]["keys"]),missing)
        self.assertEqual(sorted(r["without_original"]["compiled"]["keys"]),missing)

    def test_comparator_rejects_old_partial_total(self):
        with tempfile.TemporaryDirectory() as d:
            data, _ = fixture(list(refs())[:-10],d)
            r = compare(data,Path(d),through="antya",expected=(EXPECTED[-1],))
        self.assertEqual(r["counts"]["antya"]["base_rows"],3166)
        self.assertEqual(r["counts"]["antya"]["compiled_rows"],3166)
        self.assertEqual(r["structural"]["base_row_count"]["keys"],["antya"])
        self.assertEqual(r["structural"]["compiled_row_count"]["keys"],["antya"])

if __name__ == "__main__":
    unittest.main()

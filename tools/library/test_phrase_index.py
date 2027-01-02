#!/usr/bin/env python3
"""Synthetic positional index fixtures; no book bodies, files, network, or I/O."""
import copy
import json
import unittest
from phrase_index import build_phrase_index, validate_phrase_index, phrase_tokens, strip_open, PhraseIndexError, SHARD_BYTES


def fixture():
    return {
        "x": {"starts": ["a"], "units": ["1.1", "@1", "1.2", "1.3", "@2"]},
        "x/0": {"a": [0]},  # deliberately unrelated legacy index; preserve it
        "v/1.1": {"ref": "1.1", "translation": "A a blue <i>bird</i>.",
                  "blocks": [["h", "Neutral heading"], ["p", "bird blue"]],
                  "words": "one token", "translit": "йод ёж", "extra": [["p", "final field"]],
                  "devanagari": "never-index-this-script", "purport": "unseen-fallback"},
        "l/1": {"id": "fixture.1", "blocks": [["p", "blue bird"], ["p", "a blue"]]},
        "v/1.2": {"ref": "1.2", "translation": "blue", "words": "bird", "translit": "neutral"},
        "v/1.3": {"ref": "1.3", "translation": "", "blocks": [["g", "   "]]},
        "l/2": {"id": "fixture.2", "blocks": [], "intro": [["p", "not-selected"]]},
    }


def positions(index):
    words = {}
    m = index["x/p"]
    for i, part in enumerate(m["parts"]):
        shard = index[f"x/p-{i}"]
        for word, flat in shard.items():
            words.setdefault(word, []).extend(tuple(flat[k:k+3]) for k in range(0, len(flat), 3))
    return words


def phrase_units(index, text):
    words, q = positions(index), phrase_tokens(text)
    if not q:
        return []
    others = [set(words.get(w, [])) for w in q[1:]]
    hits = {u for u, s, p in words.get(q[0], []) if all((u, s, p+i+1) in bucket for i, bucket in enumerate(others))}
    return [index["x/p"]["units"][i] for i in sorted(hits)]


class Check(unittest.TestCase):
    def test_exact_fields_and_nonmutation(self):
        src = fixture()
        before = copy.deepcopy(src)
        index = build_phrase_index(src)
        self.assertEqual(src, before)
        self.assertEqual(index["x/p"]["units"], src["x"]["units"])
        self.assertEqual(index["x/p"]["segments"], [[4,2,2,2,2,2],[2,2],[1,1,1],[],[]])
        self.assertEqual(index["x/p"]["positions"], 21)
        self.assertEqual(validate_phrase_index(src, index)["positions"],21)
        self.assertEqual(set(index), {"x/p", "x/p-0"})
        for word in ("never","index","this","script","unseen","fallback","not","selected"):
            self.assertNotIn(word, positions(index))
    def test_repetition_and_one_character(self):
        index = build_phrase_index(fixture())
        self.assertEqual(positions(index)["a"], [(0,0,0),(0,0,1),(1,1,0)])
        self.assertEqual(phrase_units(index,"A A"),["1.1"])
        self.assertEqual(phrase_units(index,"a blue"),["1.1","@1"])
    def test_fields_do_not_join(self):
        idx=build_phrase_index(fixture())
        self.assertEqual(phrase_units(idx,"blue bird"),["1.1","@1"])
        self.assertEqual(phrase_units(idx,"bird neutral"),[])
        self.assertEqual(phrase_units(idx,"bird heading"),[])
        self.assertEqual(phrase_units(idx,"bird a"),[])
        self.assertEqual(phrase_units(idx,"blue a"),[])
        self.assertEqual(phrase_units(idx,"bird blue"),["1.1"])
    def test_intro_nullish_fallback(self):
        src=fixture()
        src["l/2"]["blocks"]=None
        index=build_phrase_index(src)
        self.assertEqual(phrase_units(index,"not selected"),["@2"])
    def test_normalization(self):
        self.assertEqual(phrase_tokens("Ёж И\u0306од Ā a ā 𐐀 ①"),["еж","йод","a","a","a","𐐨","①"])
        self.assertEqual(phrase_tokens("A-a_1"),["a","a","1"])
        self.assertEqual(phrase_tokens("ка\u0301к"),["как"])
        self.assertEqual(phrase_tokens(""),[])
    def test_html_order(self):
        self.assertEqual(strip_open(" A<br />  <i>B</i>&nbsp;&amp;lt;&gt; "), "A B &lt;>")
        self.assertEqual(phrase_tokens(strip_open("ab<i>cd</i>")) ,["abcd"])
        self.assertEqual(phrase_tokens(strip_open("&lt;neut&gt;")) ,["neut"])
    def test_utf16_order(self):
        src={"x":{"units":["a"]},"v/a":{"ref":"a","translation":"ﬀ 𐐀"}}
        index=build_phrase_index(src, 32)
        self.assertEqual(index["x/p"]["parts"][0][0],"𐐨")
        self.assertEqual(index["x/p"]["parts"][-1][1],"ﬀ")
    def test_repeated_term_bounded(self):
        src={"x":{"units":["a","b","c"]}}
        for u in src["x"]["units"]:
            src["v/"+u]={"ref":u,"translation":" ".join(["a"]*5500)+" z"}
        idx=build_phrase_index(src)
        m=idx["x/p"]
        self.assertGreater(len(m["parts"]),3)
        self.assertEqual(m["positions"],16503)
        self.assertEqual(len(positions(idx)["a"]),16500)
        self.assertEqual(phrase_units(idx,"a a z"),["a","b","c"])
        for i,(first,last,lo,hi) in enumerate(m["parts"]):
            sh=idx[f"x/p-{i}"]
            size=len(json.dumps(sh,ensure_ascii=False,separators=(",",":")).encode())
            self.assertLessEqual(size,SHARD_BYTES)
            self.assertEqual([first,last],[next(iter(sh)),next(reversed(sh))])
            values=[flat[k] for flat in sh.values() for k in range(0,len(flat),3)]
            self.assertEqual([lo,hi],[min(values),max(values)])
        validate_phrase_index(src,idx)
    def test_many_small_shards_against_naive(self):
        import random
        rng = random.Random(516)
        vocab = ("a","b","blue","bird","йод","ёж")
        src = {"x":{"units":[f"u{i}" for i in range(12)]}}
        plain = {}
        for unit in src["x"]["units"]:
            fields=[" ".join(rng.choices(vocab,k=rng.randrange(0,30))) for _ in range(4)]
            plain[unit]=[phrase_tokens(s) for s in fields]
            src["v/"+unit]={"ref":unit,"translation":fields[0],"blocks":[["p",p] for p in fields[1:]]}
        idx=build_phrase_index(src, 96)
        validate_phrase_index(src,idx,96)
        self.assertGreater(len(idx["x/p"]["parts"]),10)
        for _ in range(500):
            query=rng.choices(vocab,k=rng.randrange(1,5))
            expected=[unit for unit,fields in plain.items()
                      if any(any(seg[i:i+len(query)]==phrase_tokens(" ".join(query)) for i in range(len(seg))) for seg in fields)]
            self.assertEqual(phrase_units(idx," ".join(query)),expected)

    def test_empty_input_preserves_unit_index(self):
        src={"x":{"units":[]} }
        index=build_phrase_index(src)
        self.assertEqual(index,{"x/p":{"version":1,"units":[],"segments":[],"positions":0,"parts":[]}})
        validate_phrase_index(src,index)
    def test_missing_index(self):
        with self.assertRaises(PhraseIndexError): build_phrase_index({})
    def test_missing_unit(self):
        src=fixture();del src["v/1.1"]
        with self.assertRaises(PhraseIndexError): build_phrase_index(src)
    def test_wrong_ref(self):
        src=fixture();src["v/1.1"]["ref"]="1.2"
        with self.assertRaises(PhraseIndexError): build_phrase_index(src)
    def test_duplicate_unit(self):
        src=fixture();src["x"]["units"].append("1.1")
        with self.assertRaises(PhraseIndexError): build_phrase_index(src)
    def test_nonstring_field(self):
        src=fixture();src["v/1.1"]["translation"]=True
        with self.assertRaises(PhraseIndexError): build_phrase_index(src)
    def test_bad_block(self):
        src=fixture();src["v/1.1"]["blocks"]=[["p"]]
        with self.assertRaises(PhraseIndexError): build_phrase_index(src)
    def test_too_long_token_fails(self):
        src={"x":{"units":["a"]},"v/a":{"ref":"a","translation":"x"*SHARD_BYTES}}
        with self.assertRaises(PhraseIndexError): build_phrase_index(src)
    def test_bad_bound(self):
        with self.assertRaises(PhraseIndexError): build_phrase_index(fixture(),31)
    def test_validator_mutations(self):
        src=fixture(); valid=build_phrase_index(src)
        mutations=[
          lambda x:x.pop("x/p-0"),
          lambda x:x["x/p"].update(version=True),
          lambda x:x["x/p"].update(positions=20),
          lambda x:x["x/p"]["units"].reverse(),
          lambda x:x["x/p"]["segments"][0].__setitem__(0,3),
          lambda x:x["x/p"]["parts"][0].__setitem__(2,1),
          lambda x:x["x/p"]["parts"][0].__setitem__(3,0),
          lambda x:x["x/p-0"].pop("a"),
          lambda x:x["x/p-0"]["a"].__setitem__(2,1),
          lambda x:x["x/p-0"]["a"].extend(x["x/p-0"]["a"][:3]),
          lambda x:x.update({"x/p-unexpected":{}}),
        ]
        for mutate in mutations:
            copy_idx=copy.deepcopy(valid);mutate(copy_idx)
            with self.assertRaises(PhraseIndexError): validate_phrase_index(src,copy_idx)

if __name__=="__main__":
    unittest.main()

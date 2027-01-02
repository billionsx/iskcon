"""Offline proof of the public migration and conservative regeneration."""
import argparse
import copy
import csv
import hashlib
import json
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile
import unittest

from fact_ids import carry_ids, entries, index, legacy, load_years, migrate, without_ids, write_years

ROOT=Path(__file__).resolve().parents[3]
CURRENT=ROOT/"apps/web/src/dhama/persons/content/prabhupada/life"

class PermanentIds(unittest.TestCase):
    def fixture(self):
        return {"1966":[{"d":"1966-09-09","e":[[1,"Слова","Words"],[2,"Место","Place","Нью-Йорк","New York"]],"r":[[2,"Запись","Recording"]],"l":2,"i":3,"w":["Нью-Йорк","New York"]}]}
    def test_migration_preserves_words_and_positions(self):
        old=self.fixture();result=migrate(old)
        self.assertEqual(without_ids(result),old)
        self.assertEqual(result,migrate(result))
        self.assertEqual(result["1966"][0]["e"][0][3:5],[None,None])
        self.assertEqual(result["1966"][0]["e"][1][:5],old["1966"][0]["e"][1])
        self.assertEqual(len(index(result,True)),5)
    def test_exact_regeneration_and_editorial_change(self):
        old=migrate(self.fixture())
        proposed=without_ids(old)
        self.assertEqual(index(carry_ids(old,proposed),True),index(old,True))
        proposed["1966"][0]["e"][0][2]="Corrected words"
        with self.assertRaises(ValueError):carry_ids(old,proposed)
        newkey=legacy(proposed["1966"][0],"e",proposed["1966"][0]["e"][0]);oldid=old["1966"][0]["e"][0][5]
        revised=carry_ids(old,proposed,{"carry":{newkey:oldid}})
        self.assertEqual(revised["1966"][0]["e"][0][5],oldid)
        self.assertEqual(without_ids(revised),proposed)
        self.assertEqual(carry_ids(revised,proposed),revised)
    def test_add_remove_and_duplicates(self):
        old=migrate(self.fixture()); new=without_ids(old)
        removed=old["1966"][0]["r"][0][5];new["1966"][0]["r"]=[[2,"Новая","New"]]
        key=legacy(new["1966"][0],"r",new["1966"][0]["r"][0])
        with self.assertRaises(ValueError):carry_ids(old,new,{"new":[key]})
        result=carry_ids(old,new,{"new":[key],"retire":[removed]})
        self.assertNotEqual(result["1966"][0]["r"][0][5],removed)
        dup=copy.deepcopy(old);dup["1966"][0]["r"][0][5]=dup["1966"][0]["e"][0][5]
        with self.assertRaises(ValueError):index(dup,True)
        dup=copy.deepcopy(self.fixture());dup["1966"][0]["e"].append(dup["1966"][0]["e"][0][:])
        with self.assertRaises(ValueError):migrate(dup)
    def test_real_generator_refuses_unresolved_change_before_write(self):
        with tempfile.TemporaryDirectory() as tmp:
            root=Path(tmp);tool=root/"tools/dhama/life";tool.mkdir(parents=True)
            for name in ["fact_ids.py","build_life.py"]:shutil.copy(Path(__file__).with_name(name),tool/name)
            out=root/"apps/web/src/dhama/persons/content/prabhupada/life"
            # Source row explicitly contains a place, as does generated tuple.
            old=migrate({"1966":[{"d":"1966-09-09","e":[[1,"Слова.","Words.","Нью-Йорк","New York"]],"w":["Нью-Йорк","New York"]}]})
            write_years(out,old);before=(out/"1966.json").read_bytes()
            selection=root/"selection"; selection.mkdir()
            table=root/"table.csv";fields=["Дата","До","Раздел","Место","Точность","Событие"]
            with table.open("w",encoding="utf8",newline="") as f:
                w=csv.DictWriter(f,fields);w.writeheader();w.writerow(dict(zip(fields,["1966-09-09","1966-09-09","Рассказы и дневники","NY","день","Source"])))
            key=hashlib.sha1("1966-09-09|Source".encode()).hexdigest()[:8]
            for name,body in {"all.psv":key+"|1|Words|Слова\n","places.psv":"NY|Нью-Йорк|New York\n","lec.psv":"","fix.psv":""}.items():
                (selection/name).write_text(body,encoding="utf8")
            cmd=[sys.executable,"-B",str(tool/"build_life.py"),str(table),str(selection)]
            ok=subprocess.run(cmd,capture_output=True,text=True);self.assertEqual(ok.returncode,0,ok.stderr)
            self.assertEqual((out/"1966.json").read_bytes(),before)
            (selection/"all.psv").write_text(key+"|1|Edited|Слова\n",encoding="utf8")
            fail=subprocess.run(cmd,capture_output=True,text=True);self.assertNotEqual(fail.returncode,0)
            self.assertEqual((out/"1966.json").read_bytes(),before)
    def test_public_input_complete(self):
        now=load_years(CURRENT); self.assertTrue(now)
        ids=index(now,True);self.assertTrue(all(ids.values()))
        self.assertEqual(now,migrate(now))
        expected=migrate(without_ids(now))
        # The initial migration must preserve legacy output IDs. Later accepted
        # editorial changes can keep a different permanent ID; don't recalculate.
        self.assertEqual(len(index(expected,True)),len(ids))

def prove(before):
    old=load_years(before); new=load_years(CURRENT)
    assert set(old)==set(new)
    assert without_ids(new)==old, "source field changed"
    expected=migrate(old);assert new==expected
    counts={"years":len(old),"rows":sum(len(v) for v in old.values()),"e":0,"r":0,"l":0,"i":0}
    for _,_,kind,_,_,_ in entries(new):counts[kind]+=1
    print("public source proof:",counts,"unique IDs",len(index(new,True)),"unchanged field content",True)

if __name__=="__main__":
    p=argparse.ArgumentParser();p.add_argument("--before",type=Path);args=p.parse_args()
    if args.before:prove(args.before)
    unittest.main(argv=[sys.argv[0]])

"""Local synthetic registry tests; no media, no network, no catalogue writes."""
import csv
import io
import json
from pathlib import Path
import tempfile
import unittest
from unittest.mock import patch
import shutil
import consolidate as module
from consolidate import consolidate, read_rights, ROOT

KEY = "vimeo-11090550"
ENTRY = dict(key=KEY, owner="BBT", basis="owner-confirmed-bbt-permission",
             evidence_url="https://example.invalid/record-specific-claim", date="2027-01-01")

class RightsTest(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)
        self.path = Path(self.tmp.name) / "rights.json"

    def write(self, v):
        self.path.write_text(json.dumps(v), encoding="utf-8")

    def test_empty_is_exact_and_closed(self):
        self.write([])
        psv, prov, count, links = consolidate(self.path)
        self.assertEqual(psv, (ROOT / "catalog.psv").read_text())
        self.assertEqual(prov, (ROOT / "provenance.jsonl").read_text())
        self.assertEqual(count, 224)
        self.assertEqual(links, 49)
        self.assertTrue(all(r["owner"] == "unknown" for r in csv.DictReader(io.StringIO(psv), delimiter="|")))

    def test_one_reviewed_key_only(self):
        self.write([ENTRY])
        psv, prov, count, _ = consolidate(self.path)
        before = list(csv.DictReader(io.StringIO((ROOT / "catalog.psv").read_text()), delimiter="|"))
        after = list(csv.DictReader(io.StringIO(psv), delimiter="|"))
        groups = [json.loads(line) for line in prov.splitlines()]
        self.assertEqual(count, len(before))
        self.assertEqual(sum("reviewed_rights" in g for g in groups),1)
        for a, b, g in zip(before, after, groups):
            self.assertEqual(a["open_for_public"], b["open_for_public"])
            if g["key"] == KEY:
                self.assertEqual(b["owner"], "BBT")
                self.assertEqual(g["reviewed_rights"], ENTRY)
                self.assertEqual(b["owner_evidence"], ENTRY["evidence_url"]+"; "+ENTRY["basis"]+"; "+ENTRY["date"])
                self.assertEqual({k for k in a if a[k] != b[k]}, {"owner", "owner_evidence"})
            else:
                self.assertEqual(a, b)
                self.assertNotIn("reviewed_rights", g)

    def test_invalid_entries_fail_closed(self):
        invalid = [
            {}, [dict(ENTRY, owner="ITV")], [dict(ENTRY, basis="public")],
            [dict(ENTRY, evidence_url="http://example.invalid/claim")],
            [dict(ENTRY, evidence_url="https://example.invalid/")],
            [dict(ENTRY, evidence_url="https://user@example.invalid/claim")],
            [dict(ENTRY, evidence_url="https://vanimedia.org/wiki/Video")],
            [dict(ENTRY, evidence_url="https://vanimedia.org/wiki/Vanimedia%3ACopyright")],
            [dict(ENTRY, evidence_url="https://prabhupada.com/About/AAbout.html")],
            [dict(ENTRY, date="2027-02-30")], [dict(ENTRY, date="2027")],
            [dict(ENTRY, key="")], [dict(ENTRY, extra="yes")], [ENTRY, ENTRY],
            [{k:v for k,v in ENTRY.items() if k != "date"}],
        ]
        for v in invalid:
            with self.subTest(value=v):
                self.write(v)
                with self.assertRaises(ValueError):
                    read_rights(self.path)

    def test_duplicate_field_fails_closed(self):
        self.path.write_text('[{"key":"one","key":"two"}]')
        with self.assertRaises(ValueError):
            read_rights(self.path)

    def test_rights_cannot_transfer_to_cross_listed_variant(self):
        self.write([dict(ENTRY, key="vimeo-9906595")])
        with self.assertRaisesRegex(ValueError, "cross-listed video variants"):
            consolidate(self.path)

    def test_reordering_and_added_title_do_not_transfer(self):
        self.write([ENTRY])
        dest = Path(self.tmp.name) / "catalogue"
        dest.mkdir()
        for name in (*module.FILES, "vanimedia.psv"):
            shutil.copyfile(ROOT / name, dest / name)
        for name in module.FILES:
            f=dest/name
            lines=f.read_text().splitlines()
            f.write_text(lines[0]+"\n"+"\n".join(reversed(lines[1:]))+"\n")
        f=dest/"vanimedia.psv"
        f.write_text("\n".join(reversed(f.read_text().splitlines()))+"\n")
        # Same title as the authorized synthetic fixture, different direct ID.
        f=dest/"A-vani-itv.psv"
        original=next(r for _,r in module.rows("A-vani-itv.psv") if module.key(r["url"])==KEY)
        duplicate=dict(original, url="https://vimeo.com/987654321987", other_urls="")
        with f.open("a",encoding="utf-8",newline="") as out:
            csv.DictWriter(out,fieldnames=list(duplicate),delimiter="|",lineterminator="\n").writerow(duplicate)
        with patch.object(module,"ROOT",dest):
            psv, prov, _, _=consolidate(self.path)
        groups={g["key"]:(g,r) for g,r in zip(map(json.loads,prov.splitlines()),csv.DictReader(io.StringIO(psv),delimiter="|"))}
        self.assertEqual(groups[KEY][1]["owner"],"BBT")
        self.assertEqual(groups["vimeo-987654321987"][1]["owner"],"unknown")
        self.assertEqual(sum("reviewed_rights" in g for g,r in groups.values()),1)
        # Add an alternative direct version to the same key: do not silently retain permission.
        f=dest/"A-vani-itv.psv"
        with f.open(newline="",encoding="utf-8") as inp:
            rows=list(csv.DictReader(inp,delimiter="|"))
        for row in rows:
            if module.key(row["url"])==KEY:
                row["other_urls"] += "; https://www.youtube.com/watch?v=abcdefGhI12"
        with f.open("w",encoding="utf-8",newline="") as out:
            w=csv.DictWriter(out,fieldnames=list(rows[0]),delimiter="|",lineterminator="\n")
            w.writeheader()
            w.writerows(rows)
        with patch.object(module,"ROOT",dest):
            with self.assertRaisesRegex(ValueError,"cross-listed video variants"):
                consolidate(self.path)

    def test_unknown_key_fails_closed(self):
        self.write([dict(ENTRY, key="vimeo-nonexistent")])
        with self.assertRaises(ValueError):
            consolidate(self.path)

    def test_missing_file_fails_closed(self):
        with self.assertRaises(FileNotFoundError):
            read_rights(self.path)

if __name__ == "__main__":
    unittest.main()

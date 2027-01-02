#!/usr/bin/env python3
"""Synthetic contract tests: no real feed writes and no calendar computation."""
import contextlib
import io
import json
import tempfile
import unittest
from pathlib import Path

import build_allowlist_2026_2027 as m


class AllowlistTest(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)
        self.root = Path(self.tmp.name)
        self.rows = [
            {"key":"Z [Fixture]","lat":1.25,"lng":2.5,"tz":"Region/A | Region/B"},
            {"key":"Azores, Horta [Fixture]","lat":-3,"lng":4,"tz":"Region/C"},
        ]
        (self.root / m.SOURCE).parent.mkdir(parents=True)
        (self.root / m.FEEDS).mkdir()
        (self.root / m.OUTPUT).parent.mkdir(parents=True)
        self.write_source()
        for row in self.rows:
            self.write_feed(row)
        self.old = "preserve existing allowlist\n"
        (self.root / m.OUTPUT).write_text(self.old)

    def write_source(self):
        (self.root / m.SOURCE).write_text(json.dumps(
            {"countries":[{"cities":[{**row,"ru":"test"} for row in self.rows]}]}))

    def write_feed(self,row,**extra):
        slug = m.slug(row["key"])
        d = {"key":row["key"],"slug":slug,"location":{k:row[k] for k in m.FIELDS[1:]},**extra}
        (self.root / m.FEEDS / (slug+".json")).write_text(json.dumps(d))

    def run_cli(self,*args):
        with contextlib.redirect_stdout(io.StringIO()),contextlib.redirect_stderr(io.StringIO()):
            return m.main(list(args),root=self.root,expected_count=2)

    def assert_old(self):
        self.assertEqual((self.root / m.OUTPUT).read_text(),self.old)

    def test_read_only(self):
        self.assertEqual(self.run_cli(),0); self.assert_old()

    def test_exact_order_fields_and_dual_zone(self):
        self.assertEqual(self.run_cli("--write"),0)
        self.assertEqual(json.loads((self.root/m.OUTPUT).read_text()),self.rows)
        self.assertEqual(self.run_cli("--check"),0)

    def test_outdated_output(self):
        self.assertEqual(self.run_cli("--check"),1); self.assert_old()

    def test_wrong_tz(self):
        row=self.rows[0]; self.write_feed(row,location={**row,"tz":"Region/Unknown"})
        self.assertEqual(self.run_cli("--write"),1); self.assert_old()

    def test_coordinate_difference(self):
        row=self.rows[0]; self.write_feed(row,location={**row,"lat":1.2501})
        self.assertEqual(self.run_cli("--write"),1); self.assert_old()

    def test_wrong_feed_identity(self):
        self.write_feed(self.rows[0],key="Other [Fixture]")
        self.assertEqual(self.run_cli("--write"),1); self.assert_old()

    def test_wrong_slug(self):
        self.write_feed(self.rows[0],slug="other")
        self.assertEqual(self.run_cli("--write"),1); self.assert_old()

    def test_missing_feed(self):
        (self.root/m.FEEDS/(m.slug(self.rows[0]["key"])+".json")).unlink()
        self.assertEqual(self.run_cli("--write"),1); self.assert_old()

    def test_duplicate_key(self):
        self.rows[1]=self.rows[0]; self.write_source()
        self.assertEqual(self.run_cli("--write"),1); self.assert_old()

    def test_duplicate_slug(self):
        self.rows[1]={**self.rows[0],"key":"Z. [Fixture]"}; self.write_source()
        self.assertEqual(self.run_cli("--write"),1); self.assert_old()

    def test_missing_zone(self):
        self.rows[1]["tz"]=""; self.write_source()
        self.assertEqual(self.run_cli("--write"),1); self.assert_old()

    def test_count_change(self):
        self.rows.pop(); self.write_source()
        self.assertEqual(self.run_cli("--write"),1); self.assert_old()

    def test_no_coordinate_guessing(self):
        self.rows[1]["lat"]=True; self.write_source()
        self.assertEqual(self.run_cli("--write"),1); self.assert_old()

    def test_other_feeds_untouched(self):
        other=self.root/m.FEEDS/"other.json"; other.write_text("not our feed")
        before={p.name:p.read_bytes() for p in (self.root/m.FEEDS).iterdir()}
        self.assertEqual(self.run_cli("--write"),0)
        self.assertEqual(before,{p.name:p.read_bytes() for p in (self.root/m.FEEDS).iterdir()})


if __name__ == "__main__":
    unittest.main()


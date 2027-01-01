#!/usr/bin/env python3
"""Unit and optional full local metadata tests; prints counts, not records."""
import copy
import os
import unittest
from pathlib import Path
from compact_index import Lookup, make_index, read_input, verify, report


class CompactTests(unittest.TestCase):
    def fixture(self):
        metadata = {"places": ["", "City"], "dates": ["", "1975", "1975/1976"],
                    "own": {"CT01-003": ["x", "y", "Author 1", "z"],
                            "CT01-004": ["x", "y", "Author 2", "z"]}}
        rows = ["CT01-001 1 0", "CT01-003 1 2 - 7", "CT01-004 1 2",
                "CT01-005 1 2", "CT01-006 1 2", "CT02-101113 0 0",
                "BN01-001 0 0"]
        rows.extend(f"CT03-{n:03d} 1 1" for n in range(1, 260))
        return metadata, rows

    def test_exact_groups_gaps_and_opaque(self):
        meta, rows = self.fixture()
        index, shards = make_index(meta, rows)
        lookup = verify(meta, rows, index, shards)
        self.assertIsNone(lookup.exact("CT01-002"))
        self.assertIsNone(lookup.exact("CT02-101"))
        self.assertIsNone(lookup.exact("CT02-113"))
        self.assertIsNotNone(lookup.exact("ct02-101113"))
        self.assertNotEqual(lookup.exact("CT01-003")[0], lookup.exact("CT01-004")[0])
        self.assertEqual(index["groups"][lookup.exact("CT01-005")[0]], ["City", "1975/1976", ""])
        self.assertEqual(index["groups"][lookup.exact("BN01-001")[0]], ["", "", ""])
        self.assertEqual(len(shards), 3)
        for row in rows:
            code = row.split()[0]
            _, ordinal = lookup.exact(code)
            self.assertEqual(lookup.hydrate(code.lower(), shards[ordinal // 128]),
                             (row, meta["own"].get(code)))

    def test_refuses_wrong_shards_and_records(self):
        meta, rows = self.fixture()
        index, shards = make_index(meta, rows)
        lookup = Lookup(index)
        for change in ("version", "ordinal", "row", "attribution", "missing"):
            shard = copy.deepcopy(shards[0])
            if change == "version":
                shard["version"] = "old"
            elif change == "ordinal":
                shard["shard"] = 1
            elif change == "row":
                shard["rows"][0] = "CT01-099 1 0"
            elif change == "attribution":
                shard["own"]["CT01-003"][2] = "Author 2"
            else:
                del shard["rows"][0]
            with self.subTest(change=change), self.assertRaises(ValueError):
                lookup.hydrate("CT01-003", shard)

    def test_rejects_bad_source(self):
        meta, rows = self.fixture()
        for extra in ("CT01-001 1 0", "CT99-001 99 0", "CT99-001 1 -1", "CT99-001  1 0"):
            with self.subTest(extra=extra), self.assertRaises(ValueError):
                make_index(meta, rows + [extra])
        meta["own"]["CT01-002"] = ["x", "y", "a", "z"]
        with self.assertRaises(ValueError):
            make_index(meta, rows)

    def test_version_changes_on_data_and_determinism(self):
        meta, rows = self.fixture()
        index, shards = make_index(meta, rows)
        self.assertEqual((index, shards), make_index(meta, rows))
        changed = list(rows)
        changed[0] = "CT01-001 1 1"
        other, _ = make_index(meta, changed)
        self.assertNotEqual(index["version"], other["version"])
        with self.assertRaises(ValueError):
            Lookup(other).hydrate("CT01-001", shards[0])

    @unittest.skipUnless(os.environ.get("PHOTO_METADATA_DIR"), "optional full local source")
    def test_full_local(self):
        meta, rows = read_input(Path(os.environ["PHOTO_METADATA_DIR"]))
        index, shards = make_index(meta, rows)
        lookup = verify(meta, rows, index, shards)
        brute = {row.split()[0]: row for row in rows}
        self.assertEqual(set(lookup.by_code), set(brute))
        for code, row in brute.items():
            _, ordinal = lookup.exact(code)
            self.assertEqual(lookup.hydrate(code.lower(), shards[ordinal // 128]),
                             (row, meta["own"].get(code)))
        for prefix in {span[0] for span in index["spans"]}:
            for n in range(1000):
                code = f"{prefix}-{n:03d}"
                self.assertEqual(lookup.exact(code) is not None, code in brute)
        self.assertEqual(report(meta, rows, index, shards)["roundtrip"], len(rows))


if __name__ == "__main__":
    unittest.main()

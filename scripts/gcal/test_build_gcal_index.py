"""Synthetic unit tests; all files created only in TemporaryDirectory."""
import contextlib
import io
import json
from pathlib import Path
import sys
import tempfile
import unittest

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
import build_gcal_index as gcal_index


class IndexGuardTest(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)
        self.root = Path(self.tmp.name)
        self.web = self.root / "data"
        (self.web / "gcal").mkdir(parents=True)

    def put(self, name, value):
        path = self.web / name
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_text(json.dumps(value), encoding="utf-8")
        return path

    def feed(self, key, lat, lng, *, declared=None):
        return self.put("gcal/" + key + ".json", {
            "slug": key if declared is None else declared,
            "location": {"lat": lat, "lng": lng}, "events": [],
        })

    def run_index(self, *args):
        out = io.StringIO()
        with contextlib.redirect_stdout(out):
            rc = gcal_index.main([str(self.web), *args])
        return rc, out.getvalue()

    def test_feed_is_only_coordinate_source_and_order_preserved(self):
        self.feed("suzhou-china", 31.311388, 120.618057)
        self.feed("first-city", 10, 20)
        self.feed("new-city", 11, 21)
        p = self.put("gcal-index.json", [
            {"slug": "first-city", "lat": 10, "lng": 20},
            {"slug": "suzhou-china", "lat": 39.766666, "lng": 98.566666},
            {"slug": "no-feed", "lat": 1, "lng": 2},
        ])
        self.put("vaisnava-locations.json", {"countries": [{"cities": [
            {"key": "Suzhou [China]", "lat": 39.766666, "lng": 98.566666},
            {"key": "Gansu [China]", "lat": 39.766666, "lng": 98.566666},
        ]}]})
        ga = self.root / "legacy-package"
        (ga / "gaurabda/res").mkdir(parents=True)
        (ga / "gaurabda/res/locations.json").write_text("not JSON — must never be read", encoding="utf-8")
        rc, _ = self.run_index(str(ga))
        self.assertEqual(rc, 0)
        self.assertEqual(json.loads(p.read_text()), [
            {"slug": "first-city", "lat": 10, "lng": 20},
            {"slug": "suzhou-china", "lat": 31.311388, "lng": 120.618057},
            {"slug": "new-city", "lat": 11, "lng": 21},
        ])

    def test_fresh_index_preserves_curated_priority(self):
        self.feed("z-city", 1, 1)
        self.feed("a-city", 1, 1)
        self.put("vaisnava-locations.json", {"countries": [{"cities": [{"key": "Z City"}]}]})
        self.assertEqual(self.run_index()[0], 0)
        rows = json.loads((self.web / "gcal-index.json").read_text())
        self.assertEqual([x["slug"] for x in rows], ["z-city", "a-city"])

    def test_check_existing_far_fails_without_writing(self):
        self.feed("suzhou-china", 31.311388, 120.618057)
        p = self.put("gcal-index.json", [{"slug": "suzhou-china", "lat": 39.766666, "lng": 98.566666}])
        before = p.read_bytes()
        rc, out = self.run_index("--check-existing")
        self.assertEqual(rc, 1)
        self.assertIn("ERROR: suzhou-china", out)
        self.assertEqual(p.read_bytes(), before)

    def test_minor_difference_not_a_far_failure(self):
        self.feed("constanta-romania", 44.187374, 28.637152)
        p = self.put("gcal-index.json", [{"slug": "constanta-romania", "lat": 44.183334, "lng": 28.65}])
        before = p.read_bytes()
        rc, out = self.run_index("--check-existing")
        self.assertEqual(rc, 0)
        self.assertIn("WARN", out)
        self.assertEqual(p.read_bytes(), before)
        problems, minor = gcal_index.validate_index(json.loads(before), {"constanta-romania": (44.187374, 28.637152)}, exact=True)
        self.assertEqual(len(problems), 1)
        self.assertFalse(minor)

    def test_threshold_and_dateline(self):
        points = {"a": (0, 0)}
        near = [{"slug": "a", "lat": 0, "lng": 0.044}]
        far = [{"slug": "a", "lat": 0, "lng": 0.046}]
        self.assertEqual(len(gcal_index.validate_index(near, points)[0]), 0)
        self.assertEqual(len(gcal_index.validate_index(far, points)[0]), 1)
        self.assertLess(gcal_index.hav_km((0, 179.99), (0, -179.99)), 5)

    def test_bad_input_does_not_replace_index(self):
        old = self.put("gcal-index.json", [{"slug": "a", "lat": 0, "lng": 0}])
        before = old.read_bytes()
        for coordinate in (None, True, float("nan"), 91):
            with self.subTest(coordinate=coordinate):
                self.feed("a", coordinate, 0)
                self.assertEqual(self.run_index()[0], 1)
                self.assertEqual(old.read_bytes(), before)
        self.feed("a", 0, 0, declared="other")
        self.assertEqual(self.run_index()[0], 1)
        self.assertEqual(old.read_bytes(), before)

    def test_missing_duplicate_unexpected_rows_fail(self):
        points = {"a": (0, 0), "b": (1, 1)}
        for index in ([], [{"slug": "a", "lat": 0, "lng": 0}] * 2,
                      [{"slug": "unknown", "lat": 0, "lng": 0}]):
            self.assertTrue(gcal_index.validate_index(index, points)[0])

    def test_no_feeds_does_not_create_index(self):
        self.assertEqual(self.run_index()[0], 1)
        self.assertFalse((self.web / "gcal-index.json").exists())


if __name__ == "__main__":
    unittest.main()

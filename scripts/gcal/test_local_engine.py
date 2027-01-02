"""Import-only regression tests; never calculate a calendar or write a feed."""
import builtins
import json
from pathlib import Path
import subprocess
import sys
import unittest
from unittest.mock import patch

import local_engine


class LocalEngineTest(unittest.TestCase):
    def test_resources_and_module_path(self):
        orig_open = builtins.open
        engine = local_engine.load_engine()
        import res_data
        from gaurabda import GCEventList, GCTimeZone

        self.assertEqual(Path(engine.__file__).resolve(), local_engine._PACKAGE / "__init__.py")
        self.assertEqual(Path(res_data.__file__).resolve(), local_engine._SRC / "res_data.py")
        self.assertEqual(GCTimeZone.gzone, GCTimeZone._actualize(json.loads(res_data.RES["timezones.json"])))
        self.assertEqual(GCEventList.Count(), len(json.loads(res_data.RES["events.json"])))
        self.assertGreater(GCEventList.Count(), 0)
        self.assertIs(builtins.open, orig_open)
        self.assertIs(local_engine.load_engine(), engine)
        self.assertIs(builtins.open, orig_open)

    def test_missing_checkout_does_not_fallback(self):
        with patch.object(local_engine, "_PACKAGE", local_engine._SRC / "__missing_package__"):
            with self.assertRaisesRegex(RuntimeError, "source or embedded resources is missing"):
                local_engine.load_engine()

    def test_foreign_engine_is_rejected(self):
        code = """
import sys, types
from local_engine import load_engine
wrong = types.ModuleType("gaurabda")
wrong.__file__ = "/outside/gaurabda/__init__.py"
sys.modules["gaurabda"] = wrong
try:
    load_engine()
except RuntimeError as exc:
    assert "outside the checked-in" in str(exc)
else:
    raise AssertionError("foreign engine accepted")
"""
        subprocess.run([sys.executable, "-B", "-c", code], cwd=Path(__file__).parent, check=True)

    def test_foreign_submodule_is_rejected(self):
        import types
        wrong = types.ModuleType("gaurabda.Foreign")
        wrong.__file__ = "/outside/gaurabda/Foreign.py"
        with patch.dict(sys.modules, {"gaurabda.Foreign": wrong}):
            with self.assertRaisesRegex(RuntimeError, "outside the checked-in"):
                local_engine.load_engine()

    def test_open_restored_on_error(self):
        orig_open = builtins.open
        real_import = local_engine.importlib.import_module

        def fail(name):
            if name == "gaurabda":
                raise ImportError("synthetic import failure")
            return real_import(name)

        with patch.object(local_engine.importlib, "import_module", side_effect=fail):
            with self.assertRaisesRegex(ImportError, "synthetic import failure"):
                local_engine.load_engine()
        self.assertIs(builtins.open, orig_open)


if __name__ == "__main__":
    unittest.main()

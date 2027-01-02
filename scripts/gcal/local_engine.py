"""Load the checked-in worker engine and its embedded read-only resources."""
from __future__ import annotations

import builtins
import importlib
import io
import os
from pathlib import Path
import sys

_SRC = Path(__file__).resolve().parents[2] / "apps" / "gcal" / "src"
_PACKAGE = _SRC / "gaurabda"
_RES_DIR = _PACKAGE / "res"


def _require_local(name, expected):
    module = sys.modules.get(name)
    if module is not None and Path(getattr(module, "__file__", "") or "").resolve() != expected:
        raise RuntimeError(f"{name} was loaded outside the checked-in GCal source")


def _require_local_engine_modules():
    for name, module in tuple(sys.modules.items()):
        if name.startswith("gaurabda."):
            file = getattr(module, "__file__", None)
            if not file or _PACKAGE not in Path(file).resolve().parents:
                raise RuntimeError(f"{name} was loaded outside the checked-in GCal source")


def load_engine():
    """Fail closed instead of falling back to a package installed in Python."""
    expected = _PACKAGE / "__init__.py"
    resources_file = _SRC / "res_data.py"
    if not expected.is_file() or not resources_file.is_file():
        raise RuntimeError("Checked-in GCal source or embedded resources is missing")
    _require_local("gaurabda", expected)
    _require_local("res_data", resources_file)
    _require_local_engine_modules()
    if not sys.path or sys.path[0] != str(_SRC):
        sys.path.insert(0, str(_SRC))
    res_data = importlib.import_module("res_data")
    _require_local("res_data", resources_file)
    resources = res_data.RES
    orig_open = builtins.open

    def open_resource(file, mode="r", *args, **kwargs):
        if not isinstance(file, (str, os.PathLike)):
            return orig_open(file, mode, *args, **kwargs)
        path = Path(file)
        # Same embedded resources as entry.py, but only for the engine's
        # own resource paths or its legacy bare file names.
        if (path.parent == Path(".") or path.resolve().parent == _RES_DIR) and "r" in mode and not any(c in mode for c in "bwa+x"):
            if path.name in resources:
                return io.StringIO(resources[path.name])
            if path.name == "displays.json":
                # Worker has no external displays file: use the engine default.
                raise FileNotFoundError(path)
        return orig_open(file, mode, *args, **kwargs)

    try:
        builtins.open = open_resource
        engine = importlib.import_module("gaurabda")
        _require_local("gaurabda", expected)
        # GCEventList is otherwise lazy and would later try to reopen the
        # missing filesystem resources. Preload while the shim is scoped.
        importlib.import_module("gaurabda.GCEventList").get_list()
        _require_local_engine_modules()
        return engine
    finally:
        builtins.open = orig_open

"""Verify the exact approved mirror-selection jq query without network or live D1.
Usage: python3 tools/d1-mirror-selection-test.py [workflow path]
"""
import json
import re
import subprocess
import sys
from pathlib import Path

path = Path(sys.argv[1]) if len(sys.argv) > 1 else Path(__file__).resolve().parents[1] / ".github/workflows/laws-lint.yml"
text = path.read_text()
match = re.search(r"gh release view d1-mirror --json assets --jq '([^']+)'", text)
assert match, "Mirror selector not found"
query = match.group(1)

def asset(name, size=100, state="uploaded"):
    return {"name": name, "size": size, "state": state}

old = asset("d1-content-20260901.sqlite.gz")
new = asset("d1-content-20261230.sqlite.gz")
other = asset("people-sheets.tar", 10000)
cases = [
    ("cross-artifact", [old, other], old["name"]),
    ("date-not-order", [new, old, other], new["name"]),
    ("date-not-order-reverse", [old, other, new], new["name"]),
    ("upload-incomplete", [old, asset("d1-content-20261231.sqlite.gz", state="new")], old["name"]),
    ("empty-upload", [old, asset("d1-content-20261231.sqlite.gz", size=0)], old["name"]),
    ("wrong-format", [old, asset("d1-content-20261231.sql.gz"), asset("d1-content-20261231.sqlite.gz.extra")], old["name"]),
    ("empty-release", [], ""),
    ("no-valid-snapshot", [other, asset("d1-content-20261231.sqlite.gz", size=0)], ""),
]
for name, data, expected in cases:
    run = subprocess.run(["jq", "-r", query], input=json.dumps({"assets": data}), text=True, capture_output=True, check=True)
    got = run.stdout.strip()
    assert got == expected, (name, expected, got)
    print(name, "PASS")
assert 'if [ -z "$ASSET" ]' in text, "Missing explicit no-snapshot error"
assert 'gunzip -f "$ASSET"' in text, "Unpack must use selected asset"
print("8/8 fixtures; query and explicit failure verified")

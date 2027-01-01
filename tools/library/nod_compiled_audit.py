#!/usr/bin/env python3
"""Read-only structural audit of a compiled Russian Nectar of Devotion (nod/brs).

Input: immutable compiled directory .../nod/ru/<rev>/ and INDEPENDENT metadata
from the ordinary https://vedabase.io/ru/library/nod/ TOC, not from compiled toc.
The metadata JSON is {"source":"https://vedabase.io/ru/library/nod/","entries":[
{"id":"dedication","role":"dedication"},{"id":"preface","role":"preface"},
{"id":"introduction","role":"introduction"},{"id":"1","role":"chapter"}, ...,
{"id":"51","role":"chapter"},{"id":"<actual last link slug>","role":"conclusion"}]}.
Supply actual conclusion slug from the ordinary TOC; do not guess it.
Optional --toc-sha256 pins that independent input; report always includes its digest.
No ready writes, network, book text output, or publication. Internal consistency
does not establish the textual edition, rights or completeness of source bodies.
"""
import argparse
import hashlib
import html
import json
import re
import sys
import unicodedata
from collections import defaultdict
from pathlib import Path

SOURCE = "https://vedabase.io/ru/library/nod/"
ID = re.compile(r"[A-Za-z0-9_-]+\Z")
REV = re.compile(r"[0-9a-f]{10}\Z")
FRONT = {"about", "title-page"}
BODY = {"p", "i", "c", "v"}
BLOCKS = BODY | {"h", "g", "e"}
SHARD = 24000

class AuditError(ValueError):
    pass

def need(ok, code):
    if not ok:
        raise AuditError(code)

def decode(data, label):
    try:
        def strict(pairs):
            result = {}
            for k, v in pairs:
                if k in result:
                    raise AuditError(label + ":duplicate-key")
                result[k] = v
            return result
        def bad_constant(_):
            raise AuditError(label + ":non-finite-json")
        return json.loads(data, object_pairs_hook=strict, parse_constant=bad_constant)
    except (UnicodeError, json.JSONDecodeError):
        raise AuditError(label + ":invalid-json") from None

def read(path, label):
    try:
        return path.read_bytes()
    except OSError:
        raise AuditError(label + ":missing-file") from None

def digest(raw):
    return hashlib.sha256(raw).hexdigest()

def bare(s):
    # Match compile.py's representation, not a new editorial normalization.
    return (html.unescape(re.sub(r"<br>", "\n", s)).replace("\u00a0", " ")
            if "<" not in s.replace("<br>", "")
            else html.unescape(re.sub(r"<[^>]+>", "", s.replace("<br>", "\n"))))

def token_plain(s):
    s = s.lower().replace("ё", "е")
    return "".join(c for c in unicodedata.normalize("NFD", s.replace("й", "\u0001"))
                   if not unicodedata.combining(c)).replace("\u0001", "й")

def tokens(s):
    return {w for w in re.findall(r"[^\W_]+", token_plain(bare(s))) if len(w) > 1}

def nonempty(s):
    return isinstance(s, str) and bool(bare(s).strip())

def expect_toc(raw, pin=None):
    need(pin is None or digest(raw) == pin.lower(), "official-toc:digest-mismatch")
    m = decode(raw, "official-toc")
    need(isinstance(m, dict) and m.get("source") == SOURCE, "official-toc:source")
    e = m.get("entries")
    roles = ["dedication", "preface", "introduction"] + ["chapter"] * 51 + ["conclusion"]
    need(isinstance(e, list) and len(e) == len(roles), "official-toc:55-required")
    ids = []
    for i, (entry, role) in enumerate(zip(e, roles)):
        need(isinstance(entry, dict) and entry.get("role") == role, f"official-toc:role-{i}")
        value = entry.get("id")
        need(isinstance(value, str) and bool(ID.fullmatch(value)), f"official-toc:id-{i}")
        ids.append(value)
    need(ids[:3] == roles[:3], "official-toc:front-ids")
    need(ids[3:54] == [str(n) for n in range(1, 52)], "official-toc:chapter-ids")
    need(not ids[-1].isdigit() and ids[-1] not in FRONT and len(set(ids)) == 55,
         "official-toc:conclusion-id-or-duplicate")
    return ids

def expected_index(rows, contents):
    units, vocab = [], defaultdict(list)
    for row in rows:
        key = row["id"].removeprefix("brs.")
        blocks = contents[key]["blocks"]
        units.append("@" + key)
        words = set()
        for block in blocks:  # compiler indexes every non-devanagari block, including headings
            words.update(tokens(block[1]))
        for word in words:
            vocab[word].append(len(units) - 1)
    shards, starts, current, n0 = [], [], {}, 0
    for word in sorted(vocab):
        ids = vocab[word]
        delta = [ids[0]] + [b-a for a,b in zip(ids, ids[1:])]
        n = len(word)+4+sum(len(str(x))+1 for x in delta)
        if current and n0+n > SHARD:
            shards.append(current)
            current, n0 = {}, 0
        if not current:
            starts.append(word)
        current[word] = delta
        n0 += n
    if current:
        shards.append(current)
    return {"starts":starts, "units":units}, shards

def audit(folder, manifest, *, toc_pin=None, expected_rev=None):
    folder, manifest = Path(folder), Path(manifest)
    rev = expected_rev or folder.name
    need(isinstance(rev, str) and REV.fullmatch(rev), "revision:format")
    raw = read(manifest, "official-toc")
    official = expect_toc(raw, toc_pin)
    out = {}
    def obj(name):
        v = decode(read(folder / (name + ".json"), name), name)
        out[name] = v
        return v
    toc = obj("toc")
    need(isinstance(toc, dict) and nonempty(toc.get("name")) and "divisions" not in toc, "toc:flat-prose")
    rows = toc.get("chapters")
    need(isinstance(rows, list) and len(rows) in (55, 56), "toc:row-count")
    ids = []
    for i, row in enumerate(rows):
        need(isinstance(row, dict), f"toc:row-{i}")
        key = row.get("id")
        need(isinstance(key, str) and key.startswith("brs.") and ID.fullmatch(key[4:]), f"toc:id-{i}")
        k = key[4:]
        need(row.get("number") == k and type(row.get("prose")) is int and row["prose"] == 1 and
             nonempty(row.get("title_ru")), f"toc:metadata-{k}")
        ids.append(k)
    front = ids[:1] if len(ids) == 56 else []
    need(not front or front[0] in FRONT, "toc:unknown-front")
    need(ids[len(front):] == official, "toc:ordered-IDs-do-not-match-official")
    need(len(ids) == len(set(ids)), "toc:duplicate-id")
    contents, words_total = {}, 0
    for row, k in zip(rows, ids):
        page = obj("l/" + k)
        need(isinstance(page, dict) and page.get("id") == row["id"] and page.get("number") == k and
             page.get("title") == row["title_ru"] and "verses" not in page, f"page:identity-{k}")
        bl = page.get("blocks")
        need(isinstance(bl, list) and bool(bl), f"page:empty-{k}")
        for b in bl:
            need(isinstance(b, list) and len(b) == 2 and isinstance(b[0], str)
                 and b[0] in BLOCKS and isinstance(b[1], str), f"page:block-shape-{k}")
        headings = {token_plain(bare(x)).strip() for x in (page.get("title"), page.get("kick"))
                    if isinstance(x, str)}
        body = any(b[0] in BODY and tokens(b[1]) and token_plain(bare(b[1])).strip() not in headings for b in bl)
        # Generated title page may legitimately consist only of headings; all
        # 55 source-linked units must have body, not just headings or signature.
        need(body if k not in FRONT else any(nonempty(b[1]) for b in bl), f"page:no-body-{k}")
        nw = sum(len(bare(b[1]).split()) for b in bl)
        need(type(row.get("words")) is int and row["words"] == nw > 0,
             f"toc:word-count-{k}")
        need(type(row.get("verses")) is int and row["verses"] == max(1,round(nw/250)),
             f"toc:weight-{k}")  # compiler's reading weight, NOT authorial verses
        words_total += nw
        contents[k] = page
    want_x, want_shards = expected_index(rows, contents)
    x = obj("x")
    need(isinstance(x, dict) and x.get("units") == want_x["units"], "search:units")
    need(x.get("starts") == want_x["starts"], "search:starts")
    for i, expected in enumerate(want_shards):
        shard = obj(f"x/{i}")
        need(isinstance(shard, dict) and set(shard) == set(expected), f"search:tokens-{i}")
        for deltas in shard.values():
            need(isinstance(deltas, list) and len(deltas) > 0, f"search:delta-shape-{i}")
            pos = 0
            for j, step in enumerate(deltas):
                need(type(step) is int and step >= (0 if j == 0 else 1), f"search:invalid-delta-{i}")
                pos += step
                need(pos < len(ids), f"search:position-out-of-range-{i}")
        need(shard == expected, f"search:postings-{i}")
    actual = {f.relative_to(folder).as_posix()[:-5] for f in folder.rglob("*.json")}
    need(actual == set(out), "compiled:unexpected-or-missing-json")
    compiled = digest(json.dumps(out, ensure_ascii=False, sort_keys=True).encode())
    need(compiled[:10] == rev, "revision:digest-mismatch")
    return {"id":"nod","work":"brs","language":"ru","revision":rev,"numbered_chapters":51,
            "source_additions":4,"generated_front_matter":len(front),"toc_rows":len(rows),
            "indexed_units":len(x["units"]),"shards":len(want_shards),"words":words_total,
            "token_keys":sum(map(len,want_shards)), "ordinary_toc_sha256":digest(raw),
            "compiled_sha256":compiled,"editorial_or_rights_verified":False}

def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("compiled_dir", type=Path)
    p.add_argument("ordinary_toc_manifest", type=Path)
    p.add_argument("--toc-sha256")
    p.add_argument("--expected-rev")
    a = p.parse_args()
    try:
        result=audit(a.compiled_dir,a.ordinary_toc_manifest,toc_pin=a.toc_sha256,expected_rev=a.expected_rev)
    except (AuditError, OSError):
        error=sys.exc_info()[1]
        print(json.dumps({"ok":False,"error":str(error) if isinstance(error,AuditError) else "io-error"}), file=sys.stderr)
        return 1
    print(json.dumps({"ok":True,**result},sort_keys=True))
    return 0

if __name__=="__main__":
    sys.exit(main())

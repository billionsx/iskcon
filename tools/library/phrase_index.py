#!/usr/bin/env python3
"""Opt-in positional metadata for exact phrase search.

Pure functions over an already compiled output dictionary, not source downloads.
The caller must explicitly merge result into a *new* immutable revision before hashing;
this module does not write files, alter x, ready, data, or launch anything.
Fields follow library/search.ts open(), with one segment per displayed block/field.
"""
import json
import re
import unicodedata
from collections import defaultdict
from pathlib import Path

VERSION = 1
SHARD_BYTES = 24_000
# ECMAScript whitespace for the strip() used by open(); no implicit entity expansion.
_WS = r"[\u0009-\u000d\u0020\u00a0\u1680\u2000-\u200a\u2028\u2029\u202f\u205f\u3000\ufeff]"


class PhraseIndexError(ValueError):
    """Invalid compiled input or incomplete/different sidecar; never report its text."""


def strip_open(html):
    text = re.sub(r"<br" + _WS + r"*/?>", " ", html)
    text = re.sub(r"<[^>]+>", "", text)
    for entity, value in (("&lt;", "<"), ("&gt;", ">"), ("&amp;", "&"), ("&nbsp;", " ")):
        text = text.replace(entity, value)
    return re.sub(_WS + "+", " ", text).strip(" ")


def phrase_tokens(text):
    """Client plain() + Unicode L/N tokens; do not discard repetitions/short tokens."""
    text = unicodedata.normalize("NFC", text).lower().replace("ё", "е").replace("й", "\x01")
    text = "".join(c for c in unicodedata.normalize("NFD", text)
                   if unicodedata.category(c)[0] != "M").replace("\x01", "й")
    words, token = [], []
    for c in text:
        if unicodedata.category(c)[0] in ("L", "N"):
            token.append(c)
        elif token:
            words.append("".join(token))
            token.clear()
    if token:
        words.append("".join(token))
    return words


def _json(obj, sort=False):
    try:
        return json.dumps(obj, ensure_ascii=False, sort_keys=sort, allow_nan=False,
                          separators=(",", ":")).encode("utf-8")
    except (TypeError, ValueError, UnicodeError) as exc:
        raise PhraseIndexError("invalid JSON shape") from exc


def _order(word):
    """JS string comparison is UTF-16 code-unit order, not Unicode codepoint order."""
    try:
        return word.encode("utf-16-be")
    except UnicodeError as exc:
        raise PhraseIndexError("invalid token encoding") from exc


def _units(compiled):
    if not isinstance(compiled, dict) or not isinstance(compiled.get("x"), dict):
        raise PhraseIndexError("missing existing search index")
    units = compiled["x"].get("units")
    if (not isinstance(units, list) or any(type(x) is not str or not x for x in units)
            or len(set(units)) != len(units)):
        raise PhraseIndexError("invalid or repeated search unit")
    return units


def _block_fields(blocks):
    if blocks is None:
        return []
    if not isinstance(blocks, list):
        raise PhraseIndexError("invalid search blocks")
    values = []
    for b in blocks:
        if (not isinstance(b, (list, tuple)) or len(b) != 2
                or type(b[0]) is not str or type(b[1]) is not str):
            raise PhraseIndexError("invalid search block")
        values.append(b[1])
    return values


def _visible_fields(compiled, unit):
    # Mirror the list of fields inspected by open() in apps/web/src/library/search.ts.
    # Deliberately no original-script d field, headings outside blocks, or fallback
    # purport text not inspected by open(). Each block is a separate segment.
    if unit.startswith("@"):
        row = compiled.get("l/" + unit[1:])
        if not isinstance(row, dict):
            raise PhraseIndexError("missing compiled prose/introduction unit")
        blocks = row.get("blocks")
        if blocks is None:
            blocks = row.get("intro")
        fields = _block_fields(blocks)
    else:
        row = compiled.get("v/" + unit)
        if not isinstance(row, dict) or row.get("ref") != unit:
            raise PhraseIndexError("missing or mismatched compiled verse unit")
        fields = [row.get("translation"),
                  *_block_fields(row.get("blocks")),
                  row.get("words"), row.get("translit"),
                  *_block_fields(row.get("extra"))]
    result = []
    for field in fields:
        if field is None:
            continue
        if type(field) is not str:
            raise PhraseIndexError("invalid search field")
        tokens = phrase_tokens(strip_open(field))
        if tokens:
            result.append(tokens)
    return result


def build_phrase_index(compiled, shard_bytes=SHARD_BYTES):
    """Return only new x/p and x/p-N objects; does not mutate compiled.

    parts entries [firstTerm,lastTerm,minUnit,maxUnit] are inclusive;
    same term may continue across several adjacent bounded shards.
    Each word has flat absolute triples [unit,segment,offset,...], strictly sorted.
    All coordinates are zero-based; phrase matching must stay within one segment.
    """
    if type(shard_bytes) is not int or shard_bytes < 32:
        raise PhraseIndexError("invalid shard byte bound")
    units = _units(compiled)
    vocab = defaultdict(list)
    lengths, positions = [], 0
    for u, unit in enumerate(units):
        segments = _visible_fields(compiled, unit)
        lengths.append([len(tokens) for tokens in segments])
        for s, tokens in enumerate(segments):
            for p, word in enumerate(tokens):
                vocab[word].extend((u, s, p))
                positions += 1
    result, parts = {}, []
    current, size, lo, hi = {}, 2, None, None

    def flush():
        nonlocal current, size, lo, hi
        if not current:
            return
        body_size = len(_json(current))
        if body_size != size or body_size > shard_bytes:
            raise PhraseIndexError("incorrect shard serialization bound")
        terms = list(current)
        result[f"x/p-{len(parts)}"] = current
        parts.append([terms[0], terms[-1], lo, hi])
        current, size, lo, hi = {}, 2, None, None

    def cost(word, u, s, p):
        triple = len(str(u)) + len(str(s)) + len(str(p)) + 2
        if word in current:
            return triple + 1
        # JSON key, colon, and two brackets, plus separator if needed.
        return triple + len(_json(word)) + 3 + bool(current)

    for word in sorted(vocab, key=_order):
        flat = vocab[word]
        for i in range(0, len(flat), 3):
            u, s, p = flat[i:i+3]
            extra = cost(word, u, s, p)
            if current and size + extra > shard_bytes:
                flush()
                extra = cost(word, u, s, p)
            if size + extra > shard_bytes:
                raise PhraseIndexError("a posting cannot fit shard byte bound")
            current.setdefault(word, []).extend((u, s, p))
            size += extra
            lo = u if lo is None else min(lo, u)
            hi = u if hi is None else max(hi, u)
    flush()
    result["x/p"] = {
        "version": VERSION, "units": list(units), "segments": lengths,
        "positions": positions, "parts": parts,
    }
    return result


def validate_phrase_index(compiled, candidate, shard_bytes=SHARD_BYTES):
    """Exact deterministic comparison, no corpus output. False or stale input fails.

    Equality is canonical UTF-8 JSON (bool is not int). Rebuilding from the same
    already compiled objects proves completeness, boundaries, bounds, ordering,
    posting ownership and all shard contents, not identity of the original edition.
    """
    expected = build_phrase_index(compiled, shard_bytes)
    if not isinstance(candidate, dict) or set(candidate) != set(expected):
        raise PhraseIndexError("missing or unexpected positional sidecar object")
    for i, key in enumerate(expected):
        if _json(expected[key], sort=True) != _json(candidate[key], sort=True):
            raise PhraseIndexError("positional sidecar object differs: " + str(i))
    return {"units": len(expected["x/p"]["units"]), "positions": expected["x/p"]["positions"],
            "parts": len(expected["x/p"]["parts"])}


def local_phrase_paths(source, output, repo):
    """Explicit local-only CLI guard. Never touch checked-in sources/ready.
    Reject overlapping paths and nonempty destination, including symlink targets.
    Pure check: no files are opened or written here.
    """
    if not source or not output:
        raise PhraseIndexError("--phrase-index needs explicit --dir and --out")
    src, dst, project = map(lambda p: Path(p).resolve(), (source, output, repo))
    if (src == project or project in src.parents or src in project.parents
            or dst == project or project in dst.parents or dst in project.parents
            or dst == src or src in dst.parents or dst in src.parents):
        raise PhraseIndexError("phrase index requires separate paths outside repository")
    if not src.is_dir():
        raise PhraseIndexError("missing local input directory")
    if dst.exists() and (not dst.is_dir() or any(dst.iterdir())):
        raise PhraseIndexError("phrase index requires an empty new output directory")
    return str(src), str(dst)

#!/usr/bin/env python3
"""Сверка локальной сборки ru/cc с закрытой выгрузкой БД: только счёт и ключи.

    python tools/library/cc_ru_compare.py /private/cc.json.gz /private/out/cc/ru/REV --through adi

Ни сети, ни записи, ни готовности книги. Отличия между изданием и БД не
исправляются: комментарии берутся из страниц издания, БД — контрольный счёт.
"""
import argparse
import gzip
import json
import re
import sys
import unicodedata
from collections import Counter, defaultdict
from html.parser import HTMLParser
from pathlib import Path

EXPECTED = (("adi", 17, 2253), ("madhya", 25, 5930), ("antya", 20, 3176))
VERSE = re.compile(r"(adi|madhya|antya)\.(\d+)\.(\d+)(?:-(\d+))?")


class Plain(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.parts = []

    def handle_data(self, data):
        self.parts.append(data)

    def handle_starttag(self, tag, attrs):
        if tag == "br": self.parts.append("\n")


def plain(value):
    p = Plain(); p.feed(value or ""); p.close()
    return "".join(p.parts)


def joined(value):
    # Сверка именно без пробелов, не исправление: знаки, буквы, акценты и
    # регистр неизменны. NFC уравнивает только формы представления Unicode.
    return "".join(c for c in unicodedata.normalize("NFC", value or "") if not c.isspace())


# This is a structural review flag, not a replacement for the source.
# A heading is not a translation, a script, a glossary or a commentary.
_SERVICE = {joined("Бенгальский").casefold(), joined("Деванагари").casefold(), joined("Перевод").casefold(), joined("Комментарий").casefold(), joined("Комментарии").casefold(), joined("Пословный перевод").casefold(), joined("Синонимы").casefold(), joined("Транслитерация").casefold(), joined("Текст").casefold(), joined("Санскрит").casefold(), joined("Оригинал").casefold()}
_SCRIPT_HEADS = tuple(joined(s).casefold() for s in ("Бенгальский", "Деванагари"))


def has_body(value):
    v = joined(value)
    return v.casefold().rstrip(":：.。—–-") not in _SERVICE and any(c.isalpha() for c in v)


def check_layers(fields, side, ref, errors, blocks=None):
    # Empty original/optional commentary: not filled in by the tool.
    # Nonempty original must contain a letter of the edition's script.
    for field in ("translit", "words", "translation"):
        if not has_body(fields[field]):
            errors[side + "_empty_or_label_" + field].append(ref)
    d = joined(fields["devanagari"])
    if d and not any(c.isalpha() and ("\u0980" <= c <= "\u09ff" or "\u0900" <= c <= "\u097f") for c in d):
        errors[side + "_original_without_script"].append(ref)
    if d.casefold().startswith(_SCRIPT_HEADS):
        errors[side + "_original_with_heading"].append(ref)
    if joined(fields["purport"]) and (not has_body(fields["purport"]) or
            (blocks is not None and not any(b[0] not in {"h","g"} and has_body(plain(b[1])) for b in blocks))):
        errors[side + "_commentary_without_body"].append(ref)


def title(value):
    v = json.loads(value) if isinstance(value, str) else value
    if not isinstance(v, dict) or not isinstance(v.get("ru"), str) or not v["ru"].strip():
        raise ValueError("title")
    return v["ru"]


def span(ref):
    m = VERSE.fullmatch(ref)
    if not m: raise ValueError("ref")
    if m[4] is not None and int(m[4]) <= int(m[3]): return -1
    return int(m[4] or m[3]) - int(m[3]) + 1


def order(ref):
    m = VERSE.fullmatch(ref)
    if not m: raise ValueError("ref")
    return (list(x[0] for x in EXPECTED).index(m[1]), int(m[2]), int(m[3]))


def fields_base(v, edition):
    texts = [t for t in v["texts"] if t["edition_id"] == edition]
    if len(texts) != 1: raise ValueError("edition")
    t = texts[0]; d = v.get("devanagari") or ""
    # В БД подтверждена одна служебная приставка. Снимаем только её в начале,
    # оставляя всякий иной знак, чтобы различие было видно при сверке.
    label = d.lstrip().startswith("Бенгальский")
    if label: d = d.lstrip()[len("Бенгальский"):]
    words = "; ".join(f"{term} — {gloss}" for term, gloss in v["tokens"])
    return {"devanagari": d, "translit": v.get("translit") or "", "words": words,
            "translation": t.get("translation") or "", "purport": t.get("purport") or ""}, label


def fields_compiled(v):
    return {"devanagari": v.get("devanagari") or "", "translit": v.get("translit") or "",
            "words": plain(v.get("words")), "translation": v.get("translation") or "",
            "purport": "\n".join(plain(b[1]) for b in v.get("blocks", []))}


def read(path):
    return json.loads(path.read_text(encoding="utf-8"))


def check_sequence(refs, side, structural):
    by = defaultdict(list)
    for ref in sorted(refs, key=order):
        by[ref.rsplit(".",1)[0]].append(ref)
    for ch, verses in by.items():
        last = 0
        for ref in verses:
            m = VERSE.fullmatch(ref)
            if int(m[3]) != last + 1:
                structural[side + "_number_sequence"].append(ref)
            last = int(m[4] or m[3])


def index_words(text):
    s = text.lower().replace("ё", "е")
    s = "".join(c for c in unicodedata.normalize("NFD", s.replace("й","\u0001")) if not unicodedata.combining(c)).replace("\u0001","й")
    return {w for w in re.findall(r"[^\W_]+",s) if len(w)>1}


def check_search(root, toc_order, chapters, rows, structural):
    # Exactly the compiler's units: a group is one key, not its span of numbers.
    # Chapter introductions/prose occupy their own @ key after that chapter.
    units=[]; words_by_unit=[]
    for k in toc_order:
        for ref in chapters.get(k,[]):
            v=rows[ref]
            values=[v.get("translit") or "",v.get("translation") or "",plain(v.get("words"))]
            values += [plain(b[1]) for b in [*v.get("blocks",[]),*(v.get("extra") or [])] if b[0]!="d"]
            units.append(ref);words_by_unit.append(index_words("\n".join(values)))
        p=root/"l"/(k+".json")
        if not p.exists():
            structural["search_section"].append(k); continue
        ch=read(p)
        bl=ch.get("intro") or ch.get("blocks") or []
        if bl:
            units.append("@"+k)
            words_by_unit.append(index_words("\n".join(plain(b[1]) for b in bl if b[0]!="d")))
    x=read(root/"x.json")
    if x.get("units")!=units or len(units)!=len(set(units)):
        structural["search_units"].append("x.json")
    wanted=defaultdict(set)
    for i,ws in enumerate(words_by_unit):
        for w in ws: wanted[w].add(i)
    starts=x.get("starts")
    if not isinstance(starts,list) or any(not isinstance(w,str) for w in starts) or starts!=sorted(set(starts)):
        structural["search_shards"].append("x.json"); return
    if {p.stem for p in (root/"x").glob("*.json")} != {str(i) for i in range(len(starts))}:
        structural["search_shards"].append("x/")
    seen=set()
    for i,start in enumerate(starts):
        p=root/"x"/(str(i)+".json")
        if not p.exists(): continue
        shard=read(p)
        if not isinstance(shard,dict) or not shard or min(shard)!=start:
            structural["search_shards"].append("x/"+str(i)); continue
        bad=False
        for word,delta in shard.items():
            if word in seen or (i+1<len(starts) and word>=starts[i+1]):
                bad=True
            seen.add(word)
            if not isinstance(delta,list) or not delta or any(type(d) is not int or d<0 or (j>0 and d==0) for j,d in enumerate(delta)):
                bad=True;continue
            acc=0;actual=set()
            for d in delta:
                acc+=d
                if acc>=len(units): bad=True
                actual.add(acc)
            if actual!=wanted.get(word,set()): bad=True
        if bad: structural["search_postings"].append("x/"+str(i))
    if seen!=set(wanted):
        structural["search_vocabulary"].append("x.json")


def translation_latin_without_cyrillic(value):
    """Script-only review hint, not a language detector or a release gate."""
    names = [unicodedata.name(c, "") for c in plain(value) if c.isalpha()]
    return any(n.startswith("LATIN ") for n in names) and not any(
        n.startswith("CYRILLIC ") for n in names)


def compare(data, root, through="adi", edition="cc-ru", expected=EXPECTED):
    selected = [s for s, _, _ in expected]
    selected = selected[:selected.index(through) + 1]
    base, built, titles, btitles = {}, {}, {}, {}
    compiled_rows = {}
    toc_order = []; toc_counts = {}
    metrics = ("rows", "numbers", "commentaries", "without_script")
    fields = ("devanagari", "translit", "words", "translation", "purport")
    summary = {s: Counter({**{f"{a}_{k}": 0 for a in ("base", "compiled") for k in metrics},
                           **{f"{a}_{k}_chars": 0 for a in ("base", "compiled") for k in fields},
                           "base_bengali_prefix": 0, "base_uvaca": 0, "compiled_extra": 0}) for s in selected}
    differences, structural = defaultdict(list), defaultdict(list)
    without_original = defaultdict(list)
    translation_script_review = defaultdict(list)

    for row in data["divisions"]:
        key = row["id"].removeprefix("cc.")
        if key.split(".")[0] not in selected: continue
        if not re.fullmatch(r"(?:adi|madhya|antya)(?:\.\d+)?", key): continue
        if key in titles: structural["duplicate_base_title"].append(key)
        try: titles[key] = title(row["title"])
        except (ValueError, TypeError): structural["base_title"].append(key)
    for row in data["verses"]:
        ref = row["id"].removeprefix("cc.")
        if ref.split(".")[0] not in selected: continue
        if not VERSE.fullmatch(ref) or span(ref) < 1: structural["base_ref"].append(ref); continue
        if ref in base: structural["duplicate_base_verse"].append(ref); continue
        try: fields, label = fields_base(row, edition)
        except (ValueError, KeyError, TypeError): structural["base_fields"].append(ref); continue
        base[ref] = fields
        check_layers(fields, "base", ref, structural)
        if translation_latin_without_cyrillic(fields["translation"]):
            translation_script_review["base_latin_without_cyrillic"].append(ref)
        n = summary[ref.split(".")[0]]
        n["base_rows"] += 1; n["base_numbers"] += span(ref)
        n["base_commentaries"] += bool(joined(fields["purport"]))
        n["base_bengali_prefix"] += label
        n["base_without_script"] += not joined(fields["devanagari"])
        if not joined(fields["devanagari"]): without_original["base"].append(ref)
        for k, v in fields.items(): n[f"base_{k}_chars"] += len(joined(v))
        u = joined(row.get("uvaca")); n["base_uvaca"] += bool(u)
        if u and not joined(fields["translit"]).startswith(u): differences["uvaca_not_prefix"].append(ref)

    toc = read(root / "toc.json")
    groups = toc.get("divisions", [])
    if [g.get("slug") for g in groups] != selected: structural["compiled_parts"].append("toc.json")
    for g in groups:
        k = g["id"].removeprefix("cc.")
        if k in btitles: structural["duplicate_compiled_title"].append(k)
        btitles[k] = g.get("title_ru") or ""
        for ch in g.get("chapters", []):
            k = ch["id"].removeprefix("cc.")
            if not re.fullmatch(r"(?:adi|madhya|antya)\.[a-z0-9_-]+", k):
                structural["toc_key"].append("toc.json"); continue
            toc_order.append(k)
            if not re.fullmatch(r"(?:adi|madhya|antya)\.\d+", k): continue  # дополнительные страницы не из БД стихов
            toc_counts[k] = ch.get("verses")
            if k in btitles: structural["duplicate_compiled_title"].append(k)
            btitles[k] = ch.get("title_ru") or ""

    if not (root / "v").is_dir(): structural["missing_directory"].append("v")
    for p in sorted((root / "v").glob("*.json")):
        ref = p.stem
        if not VERSE.fullmatch(ref) or span(ref) < 1 or ref.split(".")[0] not in selected:
            structural["unexpected_file"].append(ref); continue
        row = read(p)
        if row.get("ref") != ref or row.get("division") != "cc." + ref.rsplit(".", 1)[0]:
            structural["compiled_key"].append(ref)
        fields = fields_compiled(row)
        built[ref] = (fields, row.get("prev"), row.get("next"))
        compiled_rows[ref] = row
        check_layers(fields, "compiled", ref, structural, row.get("blocks", []))
        if translation_latin_without_cyrillic(fields["translation"]):
            translation_script_review["compiled_latin_without_cyrillic"].append(ref)
        n = summary[ref.split(".")[0]]
        n["compiled_rows"] += 1; n["compiled_numbers"] += span(ref)
        n["compiled_commentaries"] += bool(joined(fields["purport"]))
        n["compiled_without_script"] += not joined(fields["devanagari"])
        if not joined(fields["devanagari"]): without_original["compiled"].append(ref)
        for k, v in fields.items(): n[f"compiled_{k}_chars"] += len(joined(v))
        n["compiled_extra"] += bool(row.get("extra"))
        if fields["devanagari"].lstrip().startswith("Бенгальский"):
            structural["compiled_bengali_header"].append(ref)

    for s, nc, nv in expected:
        if s not in selected: continue
        want = {f"{s}.{i}" for i in range(1, nc + 1)} | {s}
        for name, actual in (("base", titles), ("compiled", btitles)):
            keys = {k for k in actual if k.split(".")[0] == s}
            structural[f"{name}_missing_title"].extend(sorted(want - keys))
            structural[f"{name}_extra_title"].extend(sorted(keys - want))
            if summary[s][f"{name}_rows"] != nv: structural[f"{name}_row_count"].append(s)

    structural["missing_verse"].extend(sorted(set(base) - set(built), key=order))
    structural["extra_verse"].extend(sorted(set(built) - set(base), key=order))
    for k in sorted(set(titles) & set(btitles)):
        if joined(titles[k]) != joined(plain(btitles[k])): differences["title"].append(k)
    for ref in sorted(set(base) & set(built), key=order):
        actual = built[ref][0]
        for field, value in base[ref].items():
            if joined(value) != joined(actual[field]): differences[field].append(ref)

    check_sequence(base, "base", structural)
    check_sequence(built, "compiled", structural)
    refs = sorted(built, key=order)
    chapters = defaultdict(list)
    for i, ref in enumerate(refs):
        if built[ref][1:] != (refs[i-1] if i else None, refs[i+1] if i+1 < len(refs) else None):
            structural["prev_next"].append(ref)
        chapters[ref.rsplit(".", 1)[0]].append(ref)
    for k, count in toc_counts.items():
        if type(count) is not int or not chapters.get(k) or count != sum(span(ref) for ref in chapters.get(k, [])):
            structural["toc_number_count"].append(k)
    for k, verses in chapters.items():
        for prefix in ("l", "c"):
            p = root / prefix / (k + ".json")
            if not p.exists():
                structural["chapter_list"].append(prefix + "/" + k); continue
            chapter = read(p).get("verses", [])
            if [v.get("ref") for v in chapter] != verses:
                structural["chapter_list"].append(prefix + "/" + k); continue
            for ref, v in zip(verses, chapter):
                row = compiled_rows[ref]
                if v.get("translation") != row.get("translation") or (prefix == "c" and any(
                    v.get(f) != row.get(f) for f in ("devanagari","translit","words","blocks","extra","tokens"))):
                    structural["chapter_content"].append(prefix + "/" + ref)
    check_search(root, toc_order, chapters, compiled_rows, structural)

    def report(x):
        return {k: {"count": len(v), "keys": v} for k, v in sorted(x.items()) if v}
    return {"parts": selected, "counts": {s: dict(summary[s]) for s in selected},
            "structural": report(structural), "differences_without_spaces": report(differences),
             # Отдельная ведомость ID; отсутствие письма не исключает стих и ничем не заполняется.
             "without_original": report(without_original),
             "translation_script_review": report(translation_script_review)}


def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("source"); p.add_argument("compiled", type=Path)
    p.add_argument("--through", choices=[x[0] for x in EXPECTED], default="adi")
    p.add_argument("--edition", default="cc-ru")
    a = p.parse_args()
    try:
        with gzip.open(a.source, "rt", encoding="utf-8") as f: data = json.load(f)
        result = compare(data, a.compiled, a.through, a.edition)
    except (OSError, ValueError, KeyError, TypeError) as e:
        # Никогда не печатать ошибочное значение поля или содержимое файла.
        print(json.dumps({"error": type(e).__name__})); return 2
    print(json.dumps(result, ensure_ascii=False, sort_keys=True))
    # Различия не чинятся автоматически. Их разбирает приёмка по источнику.
    return int(bool(result["structural"] or result["differences_without_spaces"]))


if __name__ == "__main__":
    sys.exit(main())


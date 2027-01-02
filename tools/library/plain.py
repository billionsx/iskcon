#!/usr/bin/env python3
"""Книги двух ачарьев: сверенный текст из data/acharya/<книга>.<язык>.txt в файлы для экранов чтения, в том же виде, что и compile.py.

Строка файла — один блок: «# » имя главы, «## » подзаголовок, «> » стих внутри текста, «| » строка по центру, «* » сноска издания, иначе абзац.
Стих с переводом начинается строкой «@ <номер>», ниже «d: », «s: », «w: », «r: » — письмо оригинала, IAST, слова, перевод; дальше абзацы комментария.
В тексте остаются только <i>, <b> и <br>. Сверка и источник записаны первыми строками «% ».

  python tools/library/plain.py --out out             все книги в папку: out/<книга>/<язык>/<сборка>/… и счёт в apps/web/src/library/acharya/ready.json
"""
import hashlib, html, json, re, sys, unicodedata
from collections import defaultdict
from pathlib import Path
REPO = Path(__file__).resolve().parents[2]; SRC = REPO / "data/acharya"; LIB = REPO / "apps/web/src/library/acharya"; SHARD = 24_000
bare = lambda s: html.unescape(re.sub(r"<[^>]+>", "", s.replace("<br>", "\n")))
KEEP = re.compile(r"&lt;(/?(?:i|b)|br)&gt;")
clean = lambda s: KEEP.sub(r"<\1>", html.escape(s.strip(), quote=False))
def fold(s):      # то же, что plain() в src/library/search.ts: без знаков над и под буквами, в любом письме
    return "".join(c for c in unicodedata.normalize("NFD", unicodedata.normalize("NFC", s).lower().replace("ё", "е").replace("й", "\u0001")) if unicodedata.category(c)[0] != "M").replace("\u0001", "й")
def parse(text):
    ch = []; x = None
    for l in text.split("\n"):
        l = l.rstrip()
        if not l or l.startswith("% "): continue
        if l.startswith("# "): ch.append({"t": clean(l[2:]), "b": [], "v": []}); x = None; continue
        if l.startswith("@ "): x = {"n": l[2:].strip(), "b": []}; ch[-1]["v"].append(x); continue
        m = re.match(r"([dswr]): (.*)", l) if x else None
        b = [m[1], clean(m[2])] if m else ["h", clean(l[3:])] if l.startswith("## ") else ["v", clean(l[2:])] if l.startswith("> ") else ["c", clean(l[2:])] if l.startswith("| ") else ["i", "* " + clean(l[2:])] if l.startswith("* ") else ["p", clean(l)]
        (x or ch[-1])["b"].append(b)
    return ch
def build(work, lang, text, name, *, phrase=False):
    ch = parse(text); out, vocab, units, words, order = {}, defaultdict(list), [], 0, []
    label = {"en": "Text {0}", "ru": "Текст {0}"}.get(lang, "{0}"); one = len(ch) == 1
    join = lambda bl, k: "\n".join(bare(b[1]) for b in bl if b[0] == k) or None
    for i, c in enumerate(ch, 1):
        c["n"] = str(i)
        for x in c["v"]:
            x["f"] = {"ref": x["n"] if one else f"{i}.{x['n']}", "label": label.format(x["n"]), "devanagari": join(x["b"], "d"), "translit": join(x["b"], "s"), "tokens": [], "words": next((b[1] for b in x["b"] if b[0] == "w"), None), "translation": join(x["b"], "r"), "purport": None, "blocks": [b for b in x["b"] if b[0] not in "dswr"]}; order.append((c, x))
    for i, (c, x) in enumerate(order): out[f"v/{x['f']['ref']}"] = {**x["f"], "division": f"{work}.{c['n']}", "division_number": c["n"], "source_url": None, "prev": order[i-1][1]["f"]["ref"] if i else None, "next": order[i+1][1]["f"]["ref"] if i + 1 < len(order) else None}
    for c in ch:
        every = c["b"] + [b for x in c["v"] for b in x["b"]]; c["w"] = sum(len(bare(b[1]).split()) for b in every); words += c["w"]
        head = {"id": f"{work}.{c['n']}", "number": c["n"], "title": c["t"], "kick": "", **({"intro": c["b"]} if c["v"] and c["b"] else {})}
        if c["v"]:
            out[f"l/{c['n']}"] = {**head, "verses": [{"ref": x["f"]["ref"], "label": x["f"]["label"], "devanagari": None, "translit": None, "tokens": [], "translation": x["f"]["translation"] or x["f"]["translit"], "purport": None} for x in c["v"]]}; out[f"c/{c['n']}"] = {**head, "verses": [x["f"] for x in c["v"]]}
        else: out[f"l/{c['n']}"] = {**head, "blocks": c["b"]}
        for u, bl in [(x["f"]["ref"], x["b"]) for x in c["v"]] + ([("@" + c["n"], c["b"])] if c["b"] else []):
            k = len(units); units.append(u)
            for w in {w for b in bl if b[0] != "d" for w in re.findall(r"[^\W_]+", fold(bare(b[1]))) if len(w) > 1}: vocab[w].append(k)
    shards, starts, cur, n0 = [], [], {}, 0
    for w in sorted(vocab):
        ids = vocab[w]; ids = [ids[0]] + [b - a for a, b in zip(ids, ids[1:])]; n = len(w) + 4 + sum(len(str(x)) + 1 for x in ids)
        if cur and n0 + n > SHARD: shards.append(cur); cur, n0 = {}, 0
        if not cur: starts.append(w)
        cur[w] = ids; n0 += n
    if cur: shards.append(cur)
    out["x"] = {"starts": starts, "units": units}; out.update({f"x/{i}": s for i, s in enumerate(shards)})
    out["toc"] = {"name": name, "chapters": [{"id": f"{work}.{c['n']}", "number": c["n"], "title_ru": c["t"], "title_en": "", "source_url": "", "verses": len(c["v"]) or max(1, round(c["w"] / 250)), "words": c["w"], **({} if c["v"] else {"prose": 1})} for c in ch]}
    if phrase:
        from phrase_index import build_phrase_index, validate_phrase_index
        positional = build_phrase_index(out)
        validate_phrase_index(out, positional)
        out.update(positional)
    rev = hashlib.sha256(json.dumps(out, ensure_ascii=False, sort_keys=True).encode()).hexdigest()[:10]
    return rev, out, {"rev": rev, "words": words, "verses": len(order), "chapters": len(ch), **({} if order else {"prose": 1}), **({"phrase": 1} if phrase else {})}
def main(a):
    phrase = "--phrase-index" in a
    if phrase:
        from phrase_index import PhraseIndexError, local_phrase_paths
        try:
            src, out = local_phrase_paths(a[a.index("--dir") + 1], a[a.index("--out") + 1], REPO)
        except (ValueError, IndexError) as e:
            print("::error::phrase index needs explicit separate local input and empty output"); return 2
        source, to = Path(src), Path(out)
    else:
        source, to = SRC, Path(a[a.index("--out") + 1])
    cat = {b["id"]: b for b in json.loads((LIB / "catalog.json").read_text())["books"]}; ready = {"en": {}, "ru": {}}; got = {}
    files = sorted(source.glob("*.txt"))
    if phrase and not files:
        print("::error::empty local phrase index input"); return 2
    for f in files:
        work, lang = f.stem.split("."); rev, out, man = build(work, lang, f.read_text(encoding="utf-8"), cat[work]["title"].get(lang) or cat[work]["title"]["en"], phrase=phrase); got.setdefault(work, {})[lang] = man
        for k, v in out.items(): p = to / work / lang / rev / (k + ".json"); p.parent.mkdir(parents=True, exist_ok=True); p.write_text(json.dumps(v, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
        print(work, lang, man)
    # на полке каждого языка стоит перевод на этот язык, а где его нет — подлинник, и язык текста назван на карточке
    for work, by in got.items():
        for l in ready:
            t = l if l in by else next(x for x in ("en", "bn", "sa", "ru") if x in by); ready[l][work] = {**by[t], **({"in": t} if t != l else {})}
    (to / "ready.json" if phrase else LIB / "ready.json").write_text(json.dumps(ready, ensure_ascii=False, indent=1, sort_keys=True) + "\n", encoding="utf-8")
if __name__ == "__main__": sys.exit(main(sys.argv[1:]))

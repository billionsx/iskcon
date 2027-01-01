"""Из локальной выгрузки library/raw/base/cc.json.gz в отдельную папку.
Только Ади. Не меняет базу, ready.json, хранилище или публичный сайт.
python tools/library/adi_ru.py cc.json.gz /папка/вне/репозитория
"""
import argparse
import gzip
import html
import json
import re
from pathlib import Path
from compile import REPO, Store, emit_book
from cc_ru_layout import LAYOUT, purport_blocks, title_ru

COUNTS = [(103,110),(120,121),(113,114),(263,277),(231,235),(113,120),
          (165,171),(84,85),(53,55),(158,164),(60,61),(96,96),(122,124),
          (97,97),(34,34),(111,111),(330,336)]


def require(ok, key):
    if not ok:
        raise ValueError(key)


def convert(data, store, edition="cc-ru"):
    require(data["work"] == "cc", "cc")
    by_id = {d["id"]: d for d in data["divisions"]}
    rows = {}
    for v in data["verses"]:
        if v["division_id"].startswith("cc.adi."):
            rows.setdefault(v["division_id"], []).append(v)
    require(set(rows) == {f"cc.adi.{i}" for i in range(1, 18)}, "состав глав")
    chapters = []
    annotated = 0
    for i, (pages, count) in enumerate(COUNTS, 1):
        key = f"cc.adi.{i}"
        d = by_id[key]
        require(d.get("title") and len(rows[key]) == pages, key)
        chapter = {"g":"adi", "id":f"adi.{i}", "n":str(i), "k":f"Глава {i}",
                   "t":title_ru(d["title"], key), "b":[], "v":[]}
        chapters.append(chapter)
        last = 0
        for v in rows[key]:
            n = v["id"].split(".")[-1]
            require(v["id"] == key + "." + n and re.fullmatch(r"\d+(?:-\d+)?", n), key)
            ends = list(map(int, n.split("-")))
            require(ends[0] == last + 1 and ends[-1] >= ends[0], v["id"])
            last = ends[-1]
            texts = [t for t in v["texts"] if t["edition_id"] == edition]
            require(len(texts) == 1 and texts[0]["translation"] and v["devanagari"]
                    and v["translit"] and v["tokens"], v["id"])
            t = texts[0]
            esc = lambda s: html.escape(s, quote=False)
            words = "; ".join(f"<i>{esc(term)}</i> — {esc(gloss)}" for term, gloss in v["tokens"])
            blocks = [["d",esc(v["devanagari"])], ["s",esc(v["translit"])],
                      ["w",words], ["r",esc(t["translation"])]]
            if v.get("uvaca"):
                # Как в английской ЧЧ: строки оригинала в одном блоке до транслитерации.
                require(isinstance(v["uvaca"], str) and v["uvaca"].strip(), v["id"])
                blocks.insert(0, ["d", esc(v["uvaca"].strip())])
            if t.get("purport") or v["id"] in LAYOUT:
                require((t.get("purport") or "").strip(), v["id"])
                annotated += 1
                blocks.extend(purport_blocks(v["id"], t["purport"]))
            chapter["v"].append({"n":n, "l":("ТЕКСТЫ " if "-" in n else "ТЕКСТ ") + n, "b":blocks})
        require(last == count, key)
    require(annotated == 904, "комментарии")
    group = {"id":"adi", "k":"Часть 1", "t":"Ади-лила"}
    return emit_book(store, "ru/cc", "Шри Чайтанья-чаритамрита", chapters, [group], 2, {}, [])


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("source", type=Path)
    parser.add_argument("out", type=Path)
    parser.add_argument("--edition", default="cc-ru")
    args = parser.parse_args()
    require(not args.out.resolve().is_relative_to(REPO.resolve()), "папка вне репозитория")
    with gzip.open(args.source, "rt", encoding="utf8") as stream:
        m = convert(json.load(stream), Store(src=args.source, out=args.out), args.edition)
    manifest = {k:m[k] for k in ("rev","words","verses","chapters","parts","soon")}
    print(json.dumps(manifest, sort_keys=True))

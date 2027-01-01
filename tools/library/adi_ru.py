"""Из локальной выгрузки library/raw/base/cc.json.gz в отдельную папку.
По умолчанию Ади, с --through madhya обе первые лилы. Не меняет базу, ready.json, хранилище или публичный сайт.
python tools/library/adi_ru.py cc.json.gz /папка/вне/репозитория
"""
import argparse
import gzip
import html
import json
import re
from pathlib import Path
from compile import REPO, Store, emit_book

COUNTS = [(103,110),(120,121),(113,114),(263,277),(231,235),(113,120),
          (165,171),(84,85),(53,55),(158,164),(60,61),(96,96),(122,124),
          (97,97),(34,34),(111,111),(330,336)]


# Глава: записи / номера стихов. №26, issuecomment-8277014077, library-base 53112798201.
MADHYA = [(284,287),(95,95),(215,219),(212,213),(159,161),(282,286),
          (152,155),(309,313),(361,365),(190,190),(239,243),(220,222),
          (209,209),(256,257),(299,302),(280,290),(231,234),(228,229),
          (253,257),(400,406),(148,149),(160,169),(111,127),(355,355),(282,283)]
PARTS = {
    "adi": ("Ади-лила", COUNTS, 904),
    "madhya": ("Мадхья-лила", MADHYA, 1534),
}


def require(ok, key):
    if not ok:
        raise ValueError(key)


def convert(data, store, edition="cc-ru", through="adi"):
    require(through in PARTS, "последняя лила")
    require(data["work"] == "cc", "cc")
    chapters, groups = [], []
    for i, (slug, (title, counts, expected)) in enumerate(PARTS.items(), 1):
        chapters.extend(read_part(data, edition, slug, counts, expected))
        groups.append({"id":slug, "k":f"Часть {i}", "t":title})
        if slug == through:
            break
    # У ru/cc одна ревизия: оглавление, поиск и переходы сразу для всех открываемых лил.
    return emit_book(store, "ru/cc", "Шри Чайтанья-чаритамрита", chapters, groups, 3-len(groups), {}, [])


def read_part(data, edition, slug, counts, expected):
    by_id = {d["id"]: d for d in data["divisions"]}
    rows = {}
    for v in data["verses"]:
        if v["division_id"].startswith(f"cc.{slug}."):
            rows.setdefault(v["division_id"], []).append(v)
    require(set(rows) == {f"cc.{slug}.{i}" for i in range(1, len(counts) + 1)}, "состав глав")
    chapters = []
    annotated = 0
    for i, (pages, count) in enumerate(counts, 1):
        key = f"cc.{slug}.{i}"
        d = by_id[key]
        require(d.get("title") and len(rows[key]) == pages, key)
        chapter = {"g":slug, "id":f"{slug}.{i}", "n":str(i), "k":f"Глава {i}",
                   "t":d["title"], "b":[], "v":[]}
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
            if v["id"] == "cc.madhya.14.157":
                # В издании комментарий заканчивается стихами, точку не дописываем.
                require((t.get("purport") or "").strip(), v["id"])
            if t.get("purport"):
                require(t["purport"].strip(), v["id"])
                annotated += 1
                blocks.extend(["p",esc(p).replace("\n","<br>"),1]
                              for p in t["purport"].split("\n\n") if p.strip())
            chapter["v"].append({"n":n, "l":("ТЕКСТЫ " if "-" in n else "ТЕКСТ ") + n, "b":blocks})
        require(last == count, key)
    require(annotated == expected, f"{slug}: комментарии {annotated}/{expected}")
    return chapters


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("source", type=Path)
    parser.add_argument("out", type=Path)
    parser.add_argument("--edition", default="cc-ru")
    parser.add_argument("--through", choices=PARTS, default="adi")
    args = parser.parse_args()
    require(not args.out.resolve().is_relative_to(REPO.resolve()), "папка вне репозитория")
    with gzip.open(args.source, "rt", encoding="utf8") as stream:
        m = convert(json.load(stream), Store(src=args.source, out=args.out), args.edition, args.through)
    manifest = {k:m[k] for k in ("rev","words","verses","chapters","parts","soon")}
    print(json.dumps(manifest, sort_keys=True))

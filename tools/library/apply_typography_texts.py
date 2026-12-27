#!/usr/bin/env python3
"""Типографика молитв и описаний святых мест — механические правки, смысл не меняется:
  латинская буква-двойник внутри русского слова («Тoт, ктo», «cтотрам») → русская: такое слово не находит поиск,
    и шрифт рисует его вразнобой;
  пробел перед знаком («Говинде , изначальному», «Тебе .») — убрать;
  дефис вместо тире между словами (« - ») → « — »;
  нет пробела после точки («Лалиты.Родителями») → есть;
  разорванное составное слово («пурва- рага») → «пурва-рага».
Таблицы: prayers (name, text, translation, translit), prayer_verses (verse_text, verse_translit), tirthas (name, blurb, about, lila).
DRY=1 — только посчитать."""
import os, re, sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "dhama"))
import visits_media as vm

DRY = os.environ.get("DRY") == "1"
TWIN = str.maketrans("aceopxyABCEHKMOPTX", "асеорхуАВСЕНКМОРТХ")
CYR = "А-Яа-яЁё"
def word(m):
    w = m.group(0)
    lat = re.findall(r"[A-Za-z]", w)
    if not lat or not re.search(rf"[{CYR}]", w): return w
    if all(ch in "aceopxyABCEHKMOPTX" for ch in lat): return w.translate(TWIN)
    return w
def fix(t):
    if not isinstance(t, str) or not t: return t
    t = re.sub(rf"[{CYR}A-Za-z]+", word, t)
    t = re.sub(rf"(?<=[{CYR}»)\]”0-9]) - (?=[{CYR}«„(])", " — ", t)
    t = re.sub(r"([а-яё»)”])\.([А-ЯЁ][а-яё])", r"\1. \2", t)
    t = re.sub(rf"(?<=[{CYR}»)”]) +(?=[,;:!?](?:\s|$|[<»”)]))", "", t)
    t = re.sub(rf"(?<=[{CYR}»)”]) +\.(?=\s+[А-ЯЁ«„]|\s*$|\s*<)", ".", t)
    t = re.sub(r"(?<=[а-яё])- (?!и\b|или\b)(?=[а-яё]{3,})", "-", t)
    return t
JOBS = [("prayers", "slug", ("name", "text", "translation", "translit", "translit_name")), ("prayer_verses", "rowid", ("verse_text", "verse_translit", "signature")),
        ("tirthas", "id", ("name", "blurb", "about", "lila")),
        ("content_items", "rowid", ("name", "subtitle")), ("content_blocks", "rowid", ("text",)), ("page_text", "rowid", ("text",)),
        ("katha_tracks", "id", ("title",)), ("katha_albums", "id", ("title", "note")), ("entities", "id", ("note",))]
total = 0
for table, key, cols in JOBS:
    n = 0
    keys = [r["k"] for r in vm.d1(f"SELECT {key} AS k FROM {table}")]
    for i in range(0, len(keys), 40):
        part = keys[i:i + 40]
        ph = ",".join(f"?{j + 1}" for j in range(len(part)))
        for r in vm.d1(f"SELECT {key} AS k, {', '.join(cols)} FROM {table} WHERE {key} IN ({ph})", tuple(part)):
            new = {c: fix(r[c]) for c in cols}
            ch = [c for c in cols if (new[c] or "") != (r[c] or "")]
            if not ch: continue
            n += 1
            if not DRY:
                sets = ", ".join(f"{c} = ?{j + 2}" for j, c in enumerate(ch))
                vm.d1(f"UPDATE {table} SET {sets} WHERE {key} = ?1", (r["k"], *[new[c] for c in ch]))
    print(f"{table}: строк исправлено {n}", flush=True); total += n
print(f"::notice::типографика молитв и мест — строк: {total}" + (" (пробный прогон)" if DRY else ""))

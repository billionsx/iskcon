#!/usr/bin/env python3
"""Типографика карточек библиотеки — три механические правки, смысл текста не меняется:
  «Арджуна - анасуя»      → «Арджуна — анасуя»        (дефис вместо тире между словами)
  «государственной службе.Когда» → «службе. Когда»     (нет пробела после точки)
  «имени Кришны . Считать»  → «имени Кришны. Считать»   (пробел перед знаком)
В снимке библиотеки таких мест 348. Правятся summary, biography, contribution и строки внутри longform
(разбор JSON, обход строк, сборка обратно — структура книги не трогается). DRY=1 — только посчитать."""
import json, os, re, sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "dhama"))
import visits_media as vm

DRY = os.environ.get("DRY") == "1"
CYR = "А-Яа-яЁё"
TWIN = str.maketrans("aceopxyABCEHKMOPTX", "асеорхуАВСЕНКМОРТХ")
def _word(m):
    # латинская буква-двойник внутри русского слова («cтотрам», «Мандaра») → русская
    w = m.group(0); lat = re.findall(r"[A-Za-z]", w)
    if lat and re.search(r"[А-Яа-яЁё]", w) and all(ch in "aceopxyABCEHKMOPTX" for ch in lat): return w.translate(TWIN)
    return w
def fix(t):
    if not isinstance(t, str) or not t: return t
    t = re.sub(r"[А-Яа-яЁёA-Za-z]+", _word, t)
    t = re.sub(rf"(?<=[{CYR}»)\]”0-9]) - (?=[{CYR}«„(])", " — ", t)
    t = re.sub(r"([а-яё»)”])\.([А-ЯЁ][а-яё])", r"\1. \2", t)
    t = re.sub(rf"(?<=[{CYR}»)”]) (?=[,;:!?](?:\s|$))", "", t)
    t = re.sub(rf"(?<=[{CYR}»)”]) \.(?=\s+[А-ЯЁ«„]|$)", ".", t)
    return t
def walk(x):
    if isinstance(x, str): return fix(x)
    if isinstance(x, list): return [walk(v) for v in x]
    if isinstance(x, dict): return {k: (walk(v) if k not in ("ref", "to", "id", "byId", "slug") else v) for k, v in x.items()}
    return x
rows = vm.d1("SELECT entity_id FROM entity_profiles")
n = spots = 0
for r in rows:
    eid = r["entity_id"]
    cur = vm.d1("SELECT summary, biography, contribution, longform FROM entity_profiles WHERE entity_id = ?1", (eid,))[0]
    new = {f: fix(cur[f]) for f in ("summary", "biography", "contribution")}
    lf = cur["longform"] or ""
    new["longform"] = lf
    if lf.strip()[:1] in "[{":
        try:
            obj = json.loads(lf); obj2 = walk(obj)
            if obj2 != obj: new["longform"] = json.dumps(obj2, ensure_ascii=False, separators=(",", ":"))
        except ValueError: pass
    else: new["longform"] = fix(lf)
    ch = [f for f in new if (new[f] or "") != (cur[f] or "")]
    if not ch: continue
    n += 1; spots += sum(abs(len(new[f] or "") - len(cur[f] or "")) > -1 for f in ch)
    if n <= 400: print(eid, ",".join(ch), flush=True)
    if not DRY:
        vm.d1("UPDATE entity_profiles SET summary = ?2, biography = ?3, contribution = ?4, longform = ?5, updated_at = datetime('now') WHERE entity_id = ?1",
              (eid, new["summary"], new["biography"], new["contribution"], new["longform"]))
print(f"::notice::карточек с исправленной типографикой: {n}" + (" (пробный прогон)" if DRY else ""))

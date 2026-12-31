#!/usr/bin/env python3
"""Сверка партии перевода с исходником: check.py <язык> <партия> <исходник.tsv> <перевод.tsv>. Показывает места для глаз, не каждое из них ошибка."""
import re, sys
l, part, src, out = sys.argv[1:5]
S = [x.rstrip("\n").split("\t") for x in open(src, encoding="utf8")]; T = {}; bad = []
for i, x in enumerate(open(out, encoding="utf8"), 1):
    x = x.rstrip("\n")
    if not x.strip(): continue
    p = x.split("\t")
    if len(p) != 2 or not p[0].isdigit(): bad.append(f"строка {i}: нужно «номер⇥перевод»: {x[:80]}"); continue
    if p[0] in T: bad.append(f"{p[0]}: дважды")
    T[p[0]] = p[1].strip()
SCRIPT = {"zh-hans": "[\u4e00-\u9fff]", "zh-hant": "[\u4e00-\u9fff]", "ja": "[\u3040-\u30ff\u4e00-\u9fff]", "ko": "[\uac00-\ud7af]", "ar": "[\u0600-\u06ff]"}.get(l)
num = lambda s: sorted(re.findall(r"\d+", re.sub(r"(?<=\d)[ ,.\u00a0\u202f٬](?=\d{3}(?!\d))", "", s)))
strip = lambda s: re.sub(r"[“”«»„‘’「」『』\u202f\u00a0]", "", s)
prev = []
for n, c, e in S:
    t = T.get(n)
    if not t: bad.append(f"{n}: нет перевода: {e[:70]}"); continue
    if re.search("[А-Яа-яЁё]", t): bad.append(f"{n}: русские буквы: {t[:70]}")
    if re.search("[٠-٩۰-۹０-９]", t): bad.append(f"{n}: цифры не латинские: {t[:70]}")
    for m in ["|", "~", "{0}", "{1}"]:
        if e.count(m) != t.count(m): bad.append(f"{n}: «{m}» было {e.count(m)}, стало {t.count(m)}: {t[:90]}")
    if "|" in e and e.count("⏎") != t.count("⏎"): bad.append(f"{n}: переносы строк ⏎")
    if num(e) != num(t): bad.append(f"{n}: числа {num(e)} → {num(t)}: {t[:90]}")
    if SCRIPT and re.search("[A-Za-z]{3}", e) and not re.search(SCRIPT, t) and t not in ("dāsa",): bad.append(f"{n}: не своим письмом: {t[:70]}")
    if not SCRIPT and t == e and re.search(r"\b(the|and|with|from|for|Learn|this|his)\b", e): bad.append(f"{n}: осталось по-английски: {t[:70]}")
    if e.startswith("“") and t[0] not in "“«「『": bad.append(f"{n}: цитата без открывающей кавычки: {t[:60]}")
    if "dāsa" in e and re.search(r"(^|[^ā-ž\w] ?|(?<![āīūa-z]) )dāsa (met|and|studied|wrote|lived|explored|saw|affirms|received|heard)", e) and "dāsa" not in t: bad.append(f"{n}: dāsa латиницей: {t[:70]}")
    if c.endswith(".key") and not any(strip(t) in strip(x) for x in prev[-6:]):
        later = [T.get(S[k][0], "") for k in range(S.index([n, c, e]) + 1, min(len(S), S.index([n, c, e]) + 4))]
        if not any(strip(t) in strip(x) for x in later): bad.append(f"{n}: слова подсветки не найдены в цитате: {t[:80]}")
    prev.append(t)
extra = [n for n in T if n not in {x[0] for x in S}]
if extra: bad.append("лишние номера: " + ", ".join(extra[:20]))
print("\n".join(bad)); print(f"{l} {part}: строк {len(S)}, переведено {len(T)}, замечаний {len(bad)}")

#!/usr/bin/env python3
"""Сверяет цитаты сцены «Путь» (apps/web/src/dhama/path.tsx) с библиотекой. Запуск: path_check.py <снимок-базы.sqlite>"""
import re, sqlite3, sys, unicodedata, pathlib
src = (pathlib.Path(__file__).resolve().parents[2] / "apps/web/src/dhama/path.tsx").read_text()
db = sqlite3.connect(sys.argv[1])
def norm(s):
    s = "".join(c for c in unicodedata.normalize("NFD", s) if not unicodedata.combining(c) or c == "\u0306" or c == "\u0308")
    s = unicodedata.normalize("NFC", s); return re.sub(r"\s+", " ", s.translate({ord(c): None for c in "«»„“‘’"})).lower().replace("пранайа", "праная").replace("…", "").strip(" .:")
def book(ref):
    r = db.execute("select t.translation, t.purport from verses v join verse_texts t on t.verse_id=v.id where v.ref=? and t.edition_id like '%-ru'", (ref,)).fetchall()
    return norm(" ".join((a or "") + " " + (b or "") for a, b in r))
bad = 0
def need(q, refs):
    global bad
    ok = any(norm(q) in book(r) for r in refs); bad += not ok; print("ok " if ok else "НЕТ", refs, q[:90])
M = '"Шри Чайтанья'
for name, body in re.findall(r'\{ name: "([^"]+)"(.*?)\n(?=  \{ name|\];)', src, re.S):
    vine, at = re.search(r'vine: "([^"]*)", at: "([^"]*)"', body).groups()
    if vine: need(vine, ["ЧЧ " + at])
    text = re.search(r'text: "([^"]+)"', body).group(1); sign = re.search(r'sign: (.+?) \},?$', body.strip(), re.S).group(1)
    m = re.search(r'M \+ "(\d+), стих\w* ([\d–, и]+)"', sign)
    if m: refs = [f"ЧЧ Мадхья {m[1]}.{v.replace('–', '-')}" for v in re.split(r", | и ", m[2])]
    elif "Бхагаватам" in sign: refs = ["ШБ " + re.search(r"[\d.]+", sign)[0]]
    else: refs = ["НП 28.54"]
    need(text, refs)
    ru = re.search(r'ru: "(«[^"]+)"', body)
    if ru: need(ru.group(1), refs)
    s = re.search(r"signs: \[(.*?)\]", body, re.S)
    for x in re.findall(r'"([^"]+)"', s.group(1)) if s else []: need(x, refs)
sys.exit(bool(bad))

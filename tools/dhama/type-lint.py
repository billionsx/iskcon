#!/usr/bin/env python3
"""Сторож шрифта Махабхава Дхамы (закон В90).

На страницах Махабхава Дхамы одна гарнитура, системный шрифт Apple, как на apple.com. Сторож останавливает публикацию, если:
  1. в блоке стоит своя гарнитура, шрифт с засечками, имя «SF Pro» или курсив;
  2. у размера из таблицы стоит разрядка, не снятая с apple.com;
  3. на странице личности встретился вид текста (размер и вес), которого нет в таблице видов.
Запуск: python3 tools/dhama/type-lint.py [--count]
"""
import pathlib, re, sys

ROOT = pathlib.Path(__file__).resolve().parents[2] / "apps/web/src/dhama"
PERSONS = [ROOT / "persons/persona.css", ROOT / "persons/landing.css", ROOT / "persons/works.css", *sorted((ROOT / "persons/blocks").glob("*.css"))]
FACE = r"(var\(--(text|display|font-text|font-display|font-scripture|face)\)|inherit)( !important)?$"
# размер → разрядка, при которой строка системным шрифтом той же ширины, что строка apple.com (замер на Mac, 02.01.2027)
K = {12: -.12, 14: -.075, 17: .055, 19: -.3, 21: -.145, 24: -.11, 28: -.2, 32: -.29, 40: -.39, 48: -.52, 56: -.6, 64: -.82, 80: -1.24, 96: -1.48}
# виды текста страницы личности: размер → вес, который ему разрешён
KINDS = {"hero": {600}, "phrase": {600}, "giant": {600}, "poster": {600}, "figure": {600}, "number": {600}, "eyebrow": {600}, "title": {600, 400}, "tile": {600}, "title2": {600, 400},
         "sub": {600}, "sub2": {600, 400}, "body": {600, 400}, "sign": {600, 400}, "note": {600, 400}}
bad = []
def read(f): return re.sub(r"/\*.*?\*/", lambda m: re.sub(r"[^\n]", " ", m[0]), f.read_text(), flags=re.S)
for f in [ROOT / "show.css", *PERSONS]:
    s = read(f); at = lambda i: f"{f.name}:{s[:i].count(chr(10)) + 1}"
    for m in re.finditer(r"(?<![-\w])font-family:\s*([^;}]+)", s):
        if not re.match(FACE, m[1].strip()): bad.append(f"{at(m.start())}  своя гарнитура: {m[1].strip()}")
    for m in re.finditer(r"SF Pro|ui-serif|(?<!sans-)\bserif\b|font-style:\s*(?:italic|oblique)", s): bad.append(f"{at(m.start())}  {m[0]}")
for f in PERSONS:
    s = read(f)
    for m in re.finditer(r"\{([^{}]*)\}", s):
        z, w = re.search(r"(?<![-\w])font-size:[^;]*var\(--t-(\w+)\)", m[1]), re.search(r"(?<![-\w])font-weight:\s*(\d+)", m[1])
        if z and (z[1] not in KINDS or w and int(w[1]) not in KINDS[z[1]]): bad.append(f"{f.name}:{s[:m.start()].count(chr(10)) + 1}  вид текста вне таблицы: {z[1]} {w[1] if w else ''}")
s = read(ROOT / "standard.css").split(":root:is(:lang(hi)")[0]
for block in re.findall(r"\{([^{}]*)\}", s):
    size = {n: float(v) for n, v in re.findall(r"--t-(\w+):\s*(?:min\()?([\d.]+)px", block)}
    for n, v in re.findall(r"--k-(\w+):\s*(-?[\d.]+)px", block):
        if n in size and (size[n] not in K or abs(K[size[n]] - float(v)) > .001): bad.append(f"standard.css  {n}: размер {size[n]:g}, разрядка {v}; по замеру {K.get(size[n], 'такого размера нет')}")
if "--count" in sys.argv: print(len(bad)); sys.exit(0)
if bad: print(f"ШРИФТ: вне стандарта {len(bad)} мест:"); print("\n".join(bad)); sys.exit(1)
print("ШРИФТ: одна гарнитура, все виды текста и разрядка из таблицы")

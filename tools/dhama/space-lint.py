#!/usr/bin/env python3
"""Сторож шкалы отступов Махабхава Дхамы (закон В67).

Отступы живут в одном месте: apps/web/src/dhama/standard.css, ступени --sp-1 … --sp-36 и отношения --sp-kicker … --sp-item
для iPhone, iPad и MacBook. В блоках страниц личностей margin, padding и gap берутся только оттуда.
Число в px, набранное руками, останавливает публикацию; то же внутри clamp() и calc(). Остаются 0, 1px и 2px: волосяные сдвиги.
Запуск: python3 tools/dhama/space-lint.py [--count]
"""
import pathlib, re, sys

ROOT = pathlib.Path(__file__).resolve().parents[2] / "apps/web/src/dhama"
FILES = [ROOT / "persons/landing.css", *sorted((ROOT / "persons/blocks").glob("*.css"))]
SPACE = r"(?<![-\w])((?:margin|padding)(?:-(?:top|right|bottom|left|inline|block)(?:-(?:start|end))?)?|gap|row-gap|column-gap)\s*:\s*([^;{}]+)"
FREE = {0, 1, 2}   # 0, 1px и 2px со знаком и без
bad = []
for f in FILES:
    if not f.exists(): bad.append(f"{f.name}  файла нет"); continue
    clean = re.sub(r"/\*.*?\*/", lambda m: re.sub(r"[^\n]", " ", m[0]), f.read_text(), flags=re.S)
    for m in re.finditer(SPACE, clean):
        px = [x for x in re.findall(r"(?<![\w.])-?(\d*\.?\d+)px", m[2]) if float(x) not in FREE]
        if px: bad.append(f"{f.name}:{clean[:m.start()].count(chr(10)) + 1}  {m[1]}: {' '.join(m[2].split())}")
if "--count" in sys.argv: print(len(bad)); sys.exit(0)
if bad:
    print(f"ШКАЛА ОТСТУПОВ: вне шкалы {len(bad)} мест. Возьмите отношение или ближайшую ступень --sp-* из standard.css:"); print("\n".join(bad)); sys.exit(1)
print("ШКАЛА ОТСТУПОВ: все отступы взяты из standard.css")

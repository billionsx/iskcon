#!/usr/bin/env python3
"""Сторож стандарта Махабхава Дхамы.

Размеры живут в одном месте: apps/web/src/dhama/standard.css (мерки apple.com для iPhone, iPad и MacBook).
В блоках размер, высота строки, расстояние между буквами и пороги экранов берутся только оттуда.
Число, набранное руками, останавливает публикацию. Исключение одно: логотип и слоган «Беспрецедентно» (стиль slogan).
Запуск: python3 tools/dhama/standard-lint.py [--count]
"""
import pathlib, re, sys

ROOT = pathlib.Path(__file__).resolve().parents[2] / "apps/web/src/dhama"
STYLES = "eyebrow|number|slogan|hero|phrase|title|title2|sub|sub2|body|card|note|sign|menu|link|name|wide|tile|tile2|figure|giant|poster|mhead|msmall|mbig|family|strip|quick|local|side|read"
FILES = [ROOT / "show.css", ROOT / "roles.css", ROOT / "trip.css", ROOT / "passage.css", *sorted((ROOT / "persons").glob("**/*.css")), ROOT / "book/book.css", ROOT / "blocks/blocks.css", ROOT / "disciples/disciples.css", ROOT / "photos/photos.css", ROOT / "menu/menu.css", ROOT.parent / "library/library.css", ROOT.parent / "library/acharya/works.css"]
CODE = ["MahabhavaShow", "course", "galleries", "life", "visions", "stage", "path", "trip", "passage", "ascent", "dasa"]
STEPS = {"min": {"735px", "834px", "1069px", "1441px"}, "max": {"734px", "833px", "1068px", "1440px"}}
RADII = {8, 12, 18, 20, 28, 32, 980, 999}   # 8 только у рамки фокуса, 20 у плиток бегущего ряда, 32 у карточки строки страницы
MENU = {"вес букв (только 600 и 400)", "порог", "угол"}   # меню снято с apple.com как есть: вес 500, пороги 641 и 833.98, капсулы по высоте
RULES = [
    ("размер букв", r"(?<![-\w])font-size:\s*([^;}]+)", rf"(var\(--t-({STYLES})\)|min\(.+, var\(--t-(figure|poster|giant)\)\)|min\(var\(--t-({STYLES})\), [\d.]+vw\))( !important)?$"),
    ("высота строки", r"(?<![-\w])line-height:\s*([^;}]+)", rf"(var\(--l-({STYLES})\)|0|1)( !important)?$"),
    ("между буквами", r"(?<![-\w])letter-spacing:\s*([^;}]+)", rf"(var\(--k-({STYLES})\)|0|normal)( !important)?$"),
    ("вес букв (только 600 и 400)", r"(?<![-\w])font-weight:\s*([^;}]+)", r"(400|600|inherit)( !important)?$"),
    ("размер букв в сокращении font", r"(?<![-\w])font:\s*([^;}]+)", r"inherit$"),
    ("угол карточки", r"(?<![-\w])border-radius:\s*(clamp\([^;}]+)", r"$^"),
]
bad = []
for f in FILES:
    if not f.exists(): continue
    s = f.read_text(); s = s.split("/* ── Буквы экранов библиотеки")[0] if f.name == "library.css" else s; s = re.sub(r"[^{}]*lib-print[^{}]*\{[^{}]*\}", lambda m: re.sub(r"[^\n]", " ", m[0]), s); clean = re.sub(r"/\*.*?\*/", lambda m: re.sub(r"[^\n]", " ", m[0]), s, flags=re.S)
    at = lambda i: f"{f.name}:{clean[:i].count(chr(10)) + 1}"
    for name, find, ok in RULES:
        for m in re.finditer(find, clean):
            if f.name == "menu.css" and name in MENU: continue
            if not re.match(ok, m[1].strip()): bad.append(f"{at(m.start())}  {name}: {m[1].strip()}")
    if f.name != "menu.css":
     for m in re.finditer(r"\{[^{}]*\}", clean):   # угол: из таблицы, круг, капсула или половина высоты
        tall = {round(float(x) / 2) for x in re.findall(r"height:\s*([\d.]+)px", m[0])}
        for r in re.findall(r"border-radius:\s*([\d.]+)px(?=[;\s}])", m[0]):
            if float(r) > 6 and float(r) not in RADII and round(float(r)) not in tall: bad.append(f"{at(m.start())}  угол {r}px не из таблицы (28, 18, 12) и не половина высоты")
    for m in re.finditer(r"\{[^{}]*\}", clean):   # три числа стиля ходят вместе
        z = re.search(rf"(?<![-\w])font-size:\s*var\(--t-({STYLES})\)", m[0])
        if z and not (f"var(--l-{z[1]})" in m[0] and f"var(--k-{z[1]})" in m[0]) and f.name != "menu.css" and "letter-spacing: 0;" not in m[0]: bad.append(f"{at(m.start())}  стиль {z[1]} без высоты строки или расстояния между буквами")
    for m in re.finditer(r"@media[^{]*", clean):
        for side, v in re.findall(r"(min|max)-width:\s*([\d.]+\w+)", m[0]):
            if f.name != "menu.css" and v not in STEPS[side]: bad.append(f"{at(m.start())}  порог экрана: {side}-width {v}")
for n in CODE:
    f = ROOT / f"{n}.tsx"
    if not f.exists(): continue
    for i, line in enumerate(f.read_text().split("\n"), 1):
        for m in re.finditer(r"\b(fontSize|lineHeight|letterSpacing|fontWeight):\s*([^,}]+)", line):
            if "var(--" not in m[2]: bad.append(f"{f.name}:{i}  размер в коде: {m[0]}")
hold = re.search(r"\bLEN = 1 \+ ([\d.]+)", (ROOT / "path.tsx").read_text())   # лиана бхакти: «раз десять сейчас прокрутить» (владелец, 31.12.2026)
if not hold or float(hold[1]) > 3: bad.append("path.tsx  лиана держит экран дольше трёх экранов прокрутки: ступени целиком стоят на /what-is-mahabhava")
if "--count" in sys.argv: print(len(bad)); sys.exit(0)
if bad:
    print(f"СТАНДАРТ: вне таблицы {len(bad)} мест. Возьмите ближайший стиль из standard.css:"); print("\n".join(bad)); sys.exit(1)
print("СТАНДАРТ: все размеры взяты из standard.css")

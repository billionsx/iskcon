#!/usr/bin/env python3
"""Сторож сверки: standard.css против мерок живых страниц apple.com.

Мерки лежат в tools/dhama/apple-types.json: у каждой переменной адрес страницы Apple, элемент и числа на iPhone 390, iPad 820, MacBook 1440.
Сторож вычисляет standard.css на этих трёх экранах и останавливает публикацию, если:
  · число в standard.css разошлось с меркой;
  · в standard.css появился стиль, которого нет в таблице (своё не вносится молча);
  · у мерки нет адреса или элемента, а «своё» не отмечено.
Запуск: python3 tools/dhama/apple-lint.py          проверить
        python3 tools/dhama/apple-lint.py --write  заново собрать docs/dhama/standard-sverka.md
"""
import json, pathlib, re, sys

ROOT = pathlib.Path(__file__).resolve().parents[2]
CSS = re.sub(r"/\*.*?\*/", "", (ROOT / "apps/web/src/dhama/standard.css").read_text(), flags=re.S)
DATA = json.loads((ROOT / "tools/dhama/apple-types.json").read_text())
DOC = ROOT / "docs/dhama/standard-sverka.md"
SCREENS = DATA["screens"]


def tokens(width):
    """Значения :root на экране этой ширины: общие и из порогов min-width, в порядке файла."""
    out = {}
    for m in re.finditer(r"(?:@media\s*\(min-width:\s*(\d+)px\)\s*\{\s*)?:root\s*\{([^{}]*)\}", CSS):
        if m[1] and width < int(m[1]): continue
        if "@media (min-aspect-ratio" in CSS[max(0, m.start() - 40):m.start()]: continue
        for k, v in re.findall(r"--([\w-]+):\s*([^;]+)", m[2]): out[k] = v.strip()
    return out


def px(v, tok, width):
    v = re.sub(r"var\(--([\w-]+)\)", lambda m: tok[m[1]], v)
    v = re.sub(r"([\d.]+)vw", lambda m: str(float(m[1]) * width / 100), v).replace("px", "")
    if not re.fullmatch(r"[\d\s.,()+\-*/a-z]*", v) or re.search(r"[a-z]+", re.sub(r"min|max|calc", "", v)): raise ValueError(v)
    return float(eval(v.replace("calc", ""), {"__builtins__": {}}, {"min": min, "max": max}))


# Разрядка: веб-шрифт Apple букв сам не сближает, системный шрифт сближает. Поэтому в standard.css стоит число, при котором строка той же ширины (закон В90, замер на Mac 2.01.2027).
K = {12: -.12, 14: -.075, 17: .055, 19: -.3, 21: -.145, 24: -.11, 28: -.2, 32: -.29, 40: -.39, 48: -.52, 56: -.6, 64: -.82, 80: -1.24, 96: -1.48}
TOK = [tokens(w) for w in SCREENS]
num = lambda x: f"{x:g}".replace(".", ",")
bad, got = [], {}
for t in DATA["types"]:
    now = []
    for i, w in enumerate(SCREENS):
        k = TOK[i]
        if t["own"]: break
        size, line, track = (px(k[f"{x}-{t['id']}"], k, w) for x in "tlk")
        now.append((size, line, track))
        a, b = t["apple"][i].split(" ") ; s, l = a.split("/")
        if abs(size - float(s)) > .05 or abs(line - float(l)) > .05 or abs(track - K[float(s)]) > .002:
            bad.append(f"стиль {t['id']}, экран {w}: {size:g}/{line:g}, разрядка {track:g}; у Apple {t['apple'][i]} ({t['source']}), системному шрифту нужна {K[float(s)]:g}")
    got[t["id"]] = now
    if not t["own"] and not (t["source"] and t["element"]): bad.append(f"стиль {t['id']}: нет адреса или элемента Apple")
for s in DATA["spaces"]:
    now = [px(TOK[i][s["id"]], TOK[i], w) for i, w in enumerate(SCREENS)]
    got[s["id"]] = now
    for i, w in enumerate(SCREENS):
        if abs(now[i] - s["apple"][i]) > .8: bad.append(f"отступ {s['id']}, экран {w}: {now[i]:g}, в таблице {s['apple'][i]} ({s['source'] or 'своё'})")
    if not s["own"] and not (s["source"] and s["element"]): bad.append(f"отступ {s['id']}: нет адреса или элемента Apple")
for c, v, *_ in DATA["colours"] + [[a, b] for a, b, _ in DATA["motion"]]:
    if TOK[0].get(c, "").lower() != v.lower(): bad.append(f"{c}: {TOK[0].get(c)}, в таблице {v}")
known = {t["id"] for t in DATA["types"]}
for k in {x[2:] for t in TOK for x in t if x.startswith("t-")} - known: bad.append(f"стиль {k} есть в standard.css, но в таблице сверки его нет: сначала образец apple.com")
known = {s["id"] for s in DATA["spaces"]}
for k in {x for t in TOK for x in t if re.fullmatch(r"sp-[a-z][\w-]*", x)} - known: bad.append(f"отступ {k} есть в standard.css, но в таблице сверки его нет")


def doc():
    o = ["# Сверка standard.css с apple.com", "",
         f"Снято {DATA['when']} с живых страниц apple.com: вычисленные стили и расстояния в браузере, iPhone 390, iPad 820, MacBook 1440. Файл собирает `python3 tools/dhama/apple-lint.py --write` из `tools/dhama/apple-types.json`, руками его не правят.", "",
         "Страницы: " + ", ".join(f"[{p}](https://www.apple.com{p})" for p in DATA["pages"]) + ".", "",
         "Размеры: размер / высота строки, разрядка. «Страниц» значит, на скольких страницах из двадцати встречен этот ряд из трёх экранов.", "",
         "Разрядка в таблице записана так, как её даёт apple.com своему веб-шрифту. Системный шрифт сближает буквы сам, поэтому в `standard.css` стоит число, при котором та же строка выходит той же ширины: " + ", ".join(f"{k} → {num(v)}" for k, v in K.items()) + ".", "",
         "## Расхождения, исправленные 2.01.2027", "", "| Переменная | Стало, как у Apple | Было | Почему |", "|---|---|---|---|"]
    fit = lambda t: " · ".join(x.split(" ")[0].replace(".", ",") for x in t["apple"])
    for t in DATA["types"]:
        if t["own"]: continue
        was = [x.split(" ")[0] for x in t["was"]]; now = [x.split(" ")[0] for x in t["apple"]]; track = any(" " in x for x in t["was"])
        if was != now or track: o.append(f"| {t['name']} `{t['id']}` | {' · '.join(x.replace('.', ',') for x in t['apple']) if track else fit(t)} | {' · '.join(x.replace('.', ',') for x in t['was'])} | {t['note']} |")
    for s in DATA["spaces"]:
        if s["was"] != s["apple"]: o.append(f"| {s['name']} `{s['id']}` | {' · '.join(map(num, s['apple']))} | {' · '.join(map(num, s['was']))} | {s['note'] or 'ряд снят заново'} |")
    o += ["", "## Типы текста: мерка и правило", "", "| Стиль | iPhone · iPad · MacBook | Вес | Образец apple.com | Страниц | Какой текст | Где стоит | Сколько |", "|---|---|---|---|---|---|---|---|"]
    for t in DATA["types"]:
        if not t["own"]: o.append(f"| **{t['name']}** `{t['id']}` | {' · '.join(x.replace('.', ',') for x in t['apple'])} | {t['weight']} | {t['source']} {t['element']} | {t['pages']} | {t['role']} | {t['where']} | {t['limit'] or '—'} |")
    o += ["", "## Отступы и углы", "", "| Отношение | iPhone · iPad · MacBook | Образец apple.com | Страниц | Где стоит | Примечание |", "|---|---|---|---|---|---|"]
    for s in DATA["spaces"]:
        if not s["own"]: o.append(f"| **{s['name']}** `{s['id']}` | {' · '.join(map(num, s['apple']))} | {s['source']} {s['element']} | {s['pages']} | {s['role']} | {s['note'] or '—'} |")
    o += ["", "## Своё, у Apple такого нет", "", "| Переменная | Где разрешено | Почему стоит |", "|---|---|---|"]
    for t in DATA["types"] + DATA["spaces"]:
        if t["own"]: o.append(f"| {t['name']} `{t['id']}` | {t.get('limit') or t['role']} | {t['note']} |")
    o += ["| Золотой `accent` | надзаголовки, метки, число, главная кнопка | слово владельца 1.01.2027; у Apple на этом месте синяя ссылка |", "",
          "## Краски и движение", "", "| Переменная | Значение | Где у Apple |", "|---|---|---|"]
    o += [f"| `{c}` | {v} | {r}, {n} стр. |" for c, v, r, n in DATA["colours"]] + [f"| `{c}` | {v} | {r} |" for c, v, r in DATA["motion"]]
    o += ["", "## Порядок строк в разделе", "",
          "1. Надзаголовок (`eyebrow`), если раздел открывает главу: тема в 1–4 словах.", "2. Заголовок: один на раздел, говорит вывод. Обычный раздел `title`, глава `giant` или `hero`.", "3. Вступление (`sub2`, 600, серый, главные слова белым): 40–70 слов.",
          "4. Содержание: снимок, карточки, список или цитата.", "5. Подпись и источник (`note`).", "",
          "Два заголовка одного размера подряд не стоят. Под крупной строкой идёт строка хотя бы на две ступени меньше. Вес только 600 и 400."]
    return "\n".join(o) + "\n"


if "--write" in sys.argv: DOC.write_text(doc()); print("записано:", DOC.relative_to(ROOT))
elif not DOC.exists() or DOC.read_text() != doc(): bad.append("docs/dhama/standard-sverka.md старее таблицы: python3 tools/dhama/apple-lint.py --write")
if bad: print(f"СВЕРКА С APPLE.COM: расхождений {len(bad)}:"); print("\n".join(bad)); sys.exit(1)
print(f"СВЕРКА С APPLE.COM: {sum(not t['own'] for t in DATA['types'])} стилей и {sum(not s['own'] for s in DATA['spaces'])} отступов совпадают с мерками на трёх экранах, своих: {sum(t['own'] for t in DATA['types'] + DATA['spaces'])}")

#!/usr/bin/env python3
"""Сторож набора блоков: своей вёрстки у страницы быть не может (слово владельца 02.01.2027: «Я запрещал тебе верстать не так, как отверстано у них»).

  1. Новая страница личности собирается только из общих блоков (blocks/landing.ts). Своего файла стилей у неё нет.
  2. У страниц, которые верстали раньше, своё только убывает: число своих строк шрифта, отступов, красок и число своих блоков
     записано в tools/dhama/kit-baseline.json и расти не может. Сцена, собранная из общих частей (blocks/parts.ts), своей не считается.
  3. Каждый общий блок описан в tools/dhama/bloki.json: задача, страница и раздел apple.com, что совпало, что нет, когда нельзя.
     Образца нет: так и написано. Из этого файла собирается каталог docs/dhama/bloki.md.
Запуск: python3 tools/dhama/kit-lint.py           проверить
        python3 tools/dhama/kit-lint.py --write   записать каталог и новые, меньшие числа (вверх числа не пишет)
"""
import json, pathlib, re, sys

ROOT = pathlib.Path(__file__).resolve().parents[2]
B = ROOT / "apps/web/src/dhama/persons/blocks"
BASE, DATA, DOC = ROOT / "tools/dhama/kit-baseline.json", json.loads((ROOT / "tools/dhama/bloki.json").read_text()), ROOT / "docs/dhama/bloki.md"
WHAT = {"шрифт": r"font(?:-size|-weight|-family|-style)?|line-height|letter-spacing|text-transform", "отступы": r"(?:margin|padding)(?:-[a-z]+)*|gap|row-gap|column-gap", "краски": r"color|background(?:-color|-image)?|border-radius|box-shadow"}
SHARED = {"landing", "index", "babajis", "parts"}   # общие блоки и общие части
OWN = re.compile(r'class="[^"]*(?<![-\w])(?:bs|bv|gk|jd|jp|rr|sp|tv)-[a-z]')   # своя разметка страницы
now = {}
for f in sorted(B.glob("*.css")):
    s = re.sub(r"/\*.*?\*/", "", f.read_text(), flags=re.S)
    now[f.stem] = {k: len(re.findall(rf"(?<![-\w])(?:{p})\s*:", s)) for k, p in WHAT.items()}
for f in sorted(B.glob("*.ts")):
    if f.stem not in SHARED and not f.stem.endswith(".test"): now.setdefault(f.stem, {k: 0 for k in WHAT})["блоки"] = sum(bool(OWN.search(x)) for x in re.split(r'^  "(?=[a-z]{2}-[a-z0-9-]+":)', f.read_text(), flags=re.M)[1:])
old = json.loads(BASE.read_text()) if BASE.exists() else None
bad = []
for page, c in now.items():
    was = (old or now).get(page)
    if was is None: bad.append(f"{page}: своя вёрстка у новой страницы. Соберите её из общих блоков (docs/dhama/bloki.md)"); continue
    bad += [f"{page}: {k} {n}, было {was.get(k, 0)}. Своё не растёт: возьмите общий блок (docs/dhama/bloki.md)" for k, n in c.items() if n > was.get(k, 0)]
shared = re.findall(r'^  "(pl-[a-z0-9-]+)":', (B / "landing.ts").read_text(), flags=re.M)
known = {b["block"] for b in DATA["blocks"]}
bad += [f"общий блок {k} не описан в tools/dhama/bloki.json: сначала образец apple.com" for k in shared if k not in known]
bad += [f"{b['block']}: нет образца и не сказано, что его нет" for b in DATA["blocks"] if not b["source"] and "образ" not in b["apple"]]


def doc():
    link = lambda b: f"[{b['source']}](https://www.apple.com{b['source']}) {b['section']}: {b['apple']}" if b["source"] else b["apple"]
    o = ["# Каталог блоков: какая задача, какой блок", "", f"Собирает `python3 tools/dhama/kit-lint.py --write` из `tools/dhama/bloki.json`. Мерки сняты с живых страниц apple.com 29.12.2026 и {DATA['when']}. Размеры букв и отступы: [standard-sverka.md](standard-sverka.md).", "",
         "Страница собирается только из этих блоков. Нужного блока нет: сначала образец apple.com с адресом и мерками трёх экранов, потом общий блок в `persons/blocks/landing.ts`, потом страница. Свой блок внутри страницы не пишется, сторож `kit-lint.py` не даст его выпустить.", "",
         "## Блоки", "", "| Задача | Блок | Образец apple.com | Совпало | Не совпало | Когда | Нельзя | Состояние |", "|---|---|---|---|---|---|---|---|"]
    o += [f"| **{b['task']}** | `{b['block']}` | {link(b)} | {b['same'] or '—'} | {b['differs'] or '—'} | {b['rule']} | {b['never']} | {b['status']} |" for b in DATA["blocks"]]
    o += ["", "## Одна вещь, четыре размера (закон 15.10)", "", "Имя, титул, лицо и волна во всех четырёх одни и те же: они берутся из одной записи.", "", "| Размер | Где стоит | Блок | Образец | Что видно | Состояние |", "|---|---|---|---|---|---|"] + [f"| **{x['size']}** | {x['where']} | {x['block']} | {x['sample']} | {x['shows']} | {x['state']} |" for x in DATA["sizes"]]
    o += ["", "## Образец снят, общего блока ещё нет", "", "| Задача | Образец | Мерки |", "|---|---|---|"] + [f"| {w['task']} | {w['source'] if not w['source'].startswith('/') else '[' + w['source'].split(' ')[0] + '](https://www.apple.com' + w['source'].split(' ')[0] + ')' + w['source'][len(w['source'].split(' ')[0]):]} | {w['apple']} |" for w in DATA["wanted"]]
    o += ["", "## Своя вёрстка, которая осталась у страниц", "", "| Страница | Своих блоков | Шрифт | Отступы | Краски |", "|---|---|---|---|---|"] + [f"| {p} | {c.get('блоки', 0)} | {c['шрифт']} | {c['отступы']} | {c['краски']} |" for p, c in now.items()]
    return "\n".join(o) + "\n"


if "--write" in sys.argv and not bad: BASE.write_text(json.dumps(now, ensure_ascii=False, indent=1) + "\n"); DOC.write_text(doc()); print("записано:", DOC.relative_to(ROOT))
elif not bad and (not DOC.exists() or DOC.read_text() != doc()): bad.append("каталог docs/dhama/bloki.md старее данных: python3 tools/dhama/kit-lint.py --write")
if bad: print(f"НАБОР БЛОКОВ: {len(bad)}:"); print("\n".join(bad)); sys.exit(1)
print(f"НАБОР БЛОКОВ: общих {len(shared)}, у каждого назван образец; своей вёрстки у страниц не прибавилось")

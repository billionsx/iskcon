#!/usr/bin/env python3
"""Сторож источников и кавычек (слова владельца 02.01.2027; В83, В84, В85 в docs/dhama/landing-lichnosti.md).

1. Перед источником ничего не пишется: «Где сказано:», «Источник:», «Source:», «Where it is told:» останавливают выкладку.
2. В русских текстах кавычки только «ёлочки», и внутри «ёлочек» тоже; двух одинаковых знаков подряд нет.
3. Слова dāsa подписаны источником «dāsa» со ссылкой на его страницу, а не ярлыком «Понимание dāsa».
Смотрит данные страниц: apps/web/src/dhama и apps/web/src/library. Готовые страницы личностей проверяет persons/build.ts.
Запуск: python3 tools/dhama/quotes-lint.py
"""
import pathlib, re, sys

ROOT = pathlib.Path(__file__).resolve().parents[2] / "apps/web/src"
TOKEN = re.compile(r'"(?:[^"\\\n]|\\.)*"')
CYR = re.compile("[А-Яа-яЁё]")
MARK = re.compile("[„“”]|««|»»")
LABEL = re.compile(r'^"(?:Где (?:это )?сказано|Источники?|Where it is (?:told|said)|Sources?)(?::[^"]*|(?<=сказано)|(?<=told)|(?<=said))"$')
DASA = re.compile(r"(?:Понимание|Слова|По словам) dāsa|(?:understanding|words) of dāsa", re.I)
bad = []
for f in sorted([*(ROOT / "dhama").rglob("*.json"), *(ROOT / "library").rglob("*.json")]):
    for n, line in enumerate(f.read_text(encoding="utf8").split("\n"), 1):
        if not re.search("[„“”«»āИГSWПс]", line): continue
        for m in TOKEN.finditer(line):
            t = m[0]
            at = f"{f.relative_to(ROOT)}:{n}"
            if CYR.search(t) and (q := MARK.search(t)): bad.append(f"{at}  кавычки «ёлочки»: …{t[max(0, q.start() - 30):q.end() + 30]}…")
            if LABEL.match(t): bad.append(f"{at}  перед источником ничего не пишется: {t[:80]}")
            if "persons/content" in at and DASA.search(t): bad.append(f"{at}  dāsa стоит источником, без ярлыка: {t[:80]}")
if bad:
    print(f"ИСТОЧНИКИ И КАВЫЧКИ: {len(bad)}"); print("\n".join("  " + x for x in bad[:60])); sys.exit(1)
print("ИСТОЧНИКИ И КАВЫЧКИ: перед источниками ничего нет, кавычки «ёлочки» ✓")

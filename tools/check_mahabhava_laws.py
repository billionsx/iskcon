"""Локальная проверка реестра и ссылок. Не заменяет контроль сайта и приёмку."""
from pathlib import Path
import re
import sys

root = Path(__file__).resolve().parents[1]
standard = "STANDARD_mahabhava.md"
docs = root / "docs"
text = (docs / standard).read_text(encoding="utf-8")
index = (docs / "LAWS.md").read_text(encoding="utf-8")
plain = (docs / "LAWS_plain.md").read_text(encoding="utf-8")
errors = []


def check(ok, message):
    if not ok:
        errors.append(message)


for filename in ("AGENTS.md", "CLAUDE.md"):
    page = (root / filename).read_text(encoding="utf-8")
    check(f"](docs/{standard})" in page and "](docs/LAWS.md)" in page, filename)
    check("§18.06" in page, f"{filename}: нет порядка обновления")

version = re.search(r"^\*\*Редакция (\d+\.\d+) · (\d{2}\.\d{2}\.\d{4})", text, re.M)
check(version and f"- **{version[1]} · {version[2]}**" in text, "Нет записи о редакции")
sections = re.findall(r'^<a id="s(\d+)"></a>', text, re.M)
codes = re.findall(r"^\*\*(\d+\.\d+) · ", text, re.M)
check(len(codes) == len(set(codes)), "Повторён номер пункта")
check(len(sections) == len(set(sections)), "Повторён якорь")
for n in range(1, 25):
    key = f"{n:02}"
    check(key in sections and f"](#s{key})" in text, f"Нет раздела или ссылки {key}")
    for i in range(1, 6):
        check(f"{key}.{i:02}" in codes, f"Пропущен пункт {key}.{i:02}")
for key in ("05.06", "06.06", "07.06", "08.06", "18.06", "18.07"):
    check(key in codes, f"Нет {key}")
for key in ("04", "24"):
    part = text.split(f'<a id="s{key}"></a>')[-1].split('<a id="s')[0]
    check("apple.com 2027" in part, f"Нет эталона в §{key}")
check(text.count("**Приёмка.**") == len(sections), "Не для всех разделов есть приёмка")
for number in ("010", "011", "012", "013", "014", "015", "016"):
    check(index.count(f"| ЗКН-Пр{number} |") == 1, f"Проверить ID Пр{number} в реестре")
    check(plain.count(f"**Пр{number}.") == 1, f"Нет объяснения Пр{number}")
for line in index.splitlines():
    if line.startswith("| ЗКН-") and standard in line:
        code = line.split("|")[1].strip()[4:]
        check(f"**{code}." in plain, f"Нет объяснения {code}")
        check("](STANDARD_mahabhava.md#s" in line, f"Нет якоря {code}")
for page in (index, plain):
    for key in re.findall(r"\(STANDARD_mahabhava\.md#s(\d+)\)", page):
        check(key in sections, f"Битая ссылка на §{key}")
if errors:
    sys.exit("\n".join(errors))
print(f"Проверены ссылки и структура: {len(sections)} разделов, {len(codes)} пунктов.")

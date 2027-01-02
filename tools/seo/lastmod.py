"""Снимок дат контента для карты сайта. Из полного клона main: python3 tools/seo/lastmod.py.
Сравнивает соседние версии записи, а не дату пересборки или время файла на диске.
"""
import argparse
import json
import subprocess
from pathlib import Path
from datetime import datetime, timezone

ROOT = Path(__file__).resolve().parents[2]
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("repo", nargs="?", type=Path, default=ROOT)
parser.add_argument("--check", action="store_true", help="сравнить с lastmod.json без записи")
args = parser.parse_args()
REPO = args.repo.resolve()
SRC = "apps/web/src/"
LIB = SRC + "library/"
D = SRC + "dhama/"

def git(*args):
    return subprocess.check_output(["git", "-C", str(REPO), *args], text=True).strip()

def day(seconds):
    return datetime.fromtimestamp(int(seconds), timezone.utc).date().isoformat()

def changed(*paths):
    stamp = git("log", "--first-parent", "-1", "--format=%ct", "HEAD", "--", *paths)
    if not stamp:
        raise ValueError(paths)
    return day(stamp)

def rows(path, project):
    # Ключи, исчезнувшие и появившиеся снова, получают дату повторного добавления.
    history = git("log", "--first-parent", "--reverse", "--format=%H %ct", "HEAD", "--", path)
    old, dates = {}, {}
    for line in history.splitlines():
        sha, stamp = line.split()
        row = git("ls-tree", sha, path)
        data = json.loads(git("cat-file", "blob", row.split()[2])) if row else None
        cur = project(data) if data else {}
        dates = {k: dates[k] if k in old and old[k] == v else day(stamp) for k,v in cur.items()}
        old = cur
    return dates

if git("rev-parse", "--is-shallow-repository") != "false":
    raise SystemExit("Нужна полная история для проверки дат.")

revisions, pages = {}, {}
for prefix in ("", "acharya/"):
    revisions.update(rows(LIB + prefix + "ready.json", lambda data: {
        f"{lang}/{key}/{book['rev']}": True
        for lang, values in data.items() for key, book in values.items()
    }))

for path in git("ls-tree", "-r", "--name-only", "HEAD", D+"editorial/sources/").splitlines():
    if path.endswith(".json"):
        pages.update(rows(path, lambda items: {"dasa/"+x["slug"]: x for x in items}))

works = rows(LIB + "acharya/works.json", lambda data: {x["id"]:x for x in data["works"]})
for key,date in works.items():
    pages["acharya-books/works/" + key] = date
pages["acharya-books/works"] = max(works.values())
for record in (ROOT / D / "persons/content").glob("*/record.json"):
    data = json.loads(record.read_text(encoding="utf8"))
    if data.get("status") == "live":
        pages[data["slug"]] = changed(record.parent.relative_to(ROOT).as_posix())
for slug, paths in {
    "dasa": ["book/author.json","editorial/sources"],
    "disciples": ["disciples/disciples.json","disciples/marks.json"],
    "srila-prabhupada/photos": ["archive/photos/ct14.json"],
    "parampara-chronology": ["chrono/data.ts","chrono/words"],
    "s-class": ["book/s-class.json"],
    "gauranga-book": ["book/book.json","book/book.en.json","book/ui.json"],
    "gauranga-book/read": ["book/book.json","book/book.en.json"],
    "what-is-mahabhava": ["levels.tsx"],
}.items():
    pages[slug] = changed(*(D+p for p in paths))

for slug,prefix in (("prabhupada-books",""),("acharya-books","acharya/")):
    pages[slug] = changed(LIB+prefix+"ready.json",LIB+prefix+"catalog.json")

# Презентация собирается из общих файлов. Одна правка в них не меняет все страницы.
# Храним последние проверенные содержательные правки отдельно по адресам.
# При изменении раздела заменить его коммит, а не дату на часах сборщика.
first = "144f5651"  # первый экран стал частью документа каждого раздела
for slug, commit in {
    "": "29dfd6c3", "everyone": "29dfd6c3", "companions": "3d6249f8",
    "goloka": "f0c5b293", "lineage": "639e4442", "history": first,
    "about": first, "now": first, "movement": first,
}.items():
    pages[slug] = day(git("show", "-s", "--format=%ct", commit))

# Компактный указатель дат: в репозиторий не попадают тексты или снимки.
dest = ROOT / SRC / "seo/lastmod.json"
snapshot = {"revisions": revisions, "pages": pages}
encoded = (json.dumps(snapshot, ensure_ascii=False, sort_keys=True, indent=1) + "\n").encode("utf-8")
if args.check:
    if not dest.exists() or dest.read_bytes() != encoded:
        raise SystemExit("lastmod.json отсутствует или устарел. В полном клоне запустите python3 tools/seo/lastmod.py и добавьте обновлённый файл.")
else:
    dest.write_bytes(encoded)
print(len(revisions), len(pages))

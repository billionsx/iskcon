#!/usr/bin/env python3
"""Сторож открытого кода: не пускает в репозиторий рабочие тексты, сканы и книги, права на которые не проверены.

  python tools/library/guard.py [<коммит> [<с чем сравнить>]]     смотрит, что коммит добавляет к основной ветке
  как хук git pre-push:  ln -s ../../tools/library/guard.py .git/hooks/pre-push   (строки «ветка коммит ветка коммит» приходят на вход)

Можно: data/acharya/<книга>.<язык>.txt, если книга записана в data/acharya/free.json с изданием и причиной, почему она свободна.
Нельзя: любой другой большой текст, скан, книга или распознанный файл в новых путях.
"""
import json, re, subprocess, sys
BOOK = re.compile(r"data/acharya/([a-z0-9-]+)\.(?:[a-z]{2}\.txt|errata\.md)$"); FREE = "data/acharya/free.json"
NEVER = re.compile(r"\.(pdf|djvu|epub|jp2|mobi|fb2|docx?|hocr|chocr|tiff?|rar|7z)(\.gz)?$|_(djvu|hocr|chocr|abbyy)[._]", re.I); TEXT = re.compile(r"\.(txt|html?|xml|csv|tsv)$", re.I); LIMIT = 20_000
git = lambda *a: subprocess.run(["git", *a], capture_output=True, text=True)
def tree(c):
    r = git("ls-tree", "-r", "-l", "-z", c); return {p: (m.split()[2], int(m.split()[3]) if m.split()[3] != "-" else 0) for m, p in (x.split("\t", 1) for x in r.stdout.split("\0") if x)} if r.returncode == 0 else None
def look(commit, base):
    new = tree(commit)
    if new is None: return [f"коммит {commit[:10]} не читается"]
    old = tree(base) or {}; bad = []; f = git("show", f"{commit}:{FREE}"); free = json.loads(f.stdout) if f.returncode == 0 else {}
    for p, (h, n) in new.items():
        if old.get(p, ("",))[0] == h: continue
        m = BOOK.match(p)
        if m:
            if not (free.get(m[1], {}).get("edition") and free[m[1]].get("why")): bad.append(f"{p}: книги «{m[1]}» нет в {FREE}")
        elif p.startswith("data/acharya/") and TEXT.search(p): bad.append(f"{p}: рабочий текст, его место в закрытой папке")
        elif NEVER.search(p) and p not in old: bad.append(f"{p}: скан, книга или распознанный файл")
        elif TEXT.search(p) and n > LIMIT and p not in old: bad.append(f"{p}: новый текст в {n // 1000} КБ, права не отмечены")
    return bad
def shelves():
    """Файлы книг лежат по короткому id, один на обе полки: id и адреса двух каталогов не должны совпадать."""
    c = [json.load(open(f"apps/web/src/library/{d}catalog.json"))["books"] for d in ("", "acharya/")]
    return [f"{k} «{x}» есть на обеих полках" for k in ("id", "slug") for x in sorted({b[k] for b in c[0]} & {b[k] for b in c[1]})]
def main(a):
    base = next((b for b in ("refs/remotes/origin/main", "origin/main") if git("rev-parse", "-q", "--verify", b).returncode == 0), "0" * 40); todo = []
    if a and not re.match(r"https?:|git@|origin$", a[-1]): todo = [(a[0], a[1] if len(a) > 1 else base)]
    elif not a: todo = [("HEAD", base)]
    else:
        for l in sys.stdin.read().splitlines():
            s = l.split()
            if len(s) == 4 and set(s[1]) != {"0"}:
                old = git("rev-list", s[1], "--not", "--remotes").stdout.split() or [s[1]]     # каждый новый коммит: в открытом коде остаётся и промежуточный
                todo += [(c, base) for c in old]
    bad = sorted({b for c, x in todo for b in look(c, x)} | set(shelves()))
    if bad: print("Не отправлено в открытый код:\n  " + "\n  ".join(bad), file=sys.stderr); return 1
    print(f"сторож: чисто, коммитов {len(todo)}"); return 0
if __name__ == "__main__": sys.exit(main(sys.argv[1:]))

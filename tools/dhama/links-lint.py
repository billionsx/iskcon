#!/usr/bin/env python3
"""Проверка ссылок на лендингах личностей перед выпуском (docs/dhama/landing-lichnosti.md, В20, В21, В25, В26, В30, В33, В46, В51–В55).

Читает СОБРАННЫЕ русские и английские страницы всех личностей (apps/web/dist/persona/<id>/{ru,en}.html) и считает:
  a  имя личности из общего списка (apps/web/src/dhama/persons/names.json, те же выражения, что у сборки) стоит в тексте,
     в строке автора цитаты, в подписи или в строке списка и не ведёт ни на лендинг, ни в окно личности
     (окно личности: запись со строками в people.json, имя несёт data-person и открывает dialog#person-<id>);
  b  строка источника (.pl-ref, footer.by, .bs-src, строки «Источники» в подвале) не ведёт ни к стиху или книге на сайте,
     ни в окно об издании;
  c  место из places.json названо в тексте или в строке «где» без кнопки окна места;
  d  в одном блоке (section) одна и та же ссылка на источник напечатана дважды;
  e  название книги из names.json стоит в тексте без ссылки на страницу книги.
Не считаются: имя самой личности на её странице, заголовки h1–h6 и надзаголовки (.pl-kick, .pl-eye), лента разделов и прочая
навигация, описания снимков (alt); места и книги внутри окон (окно в окне не открывается).
Класс d считает повтор внутри одной строки блока (лила, строка сведений, карточка, раскрытые по нажатию стихи) и вне строк; одна и та же ссылка в разных
строках одного блока (у каждой лилы свой источник) показана отдельным числом «в разных строках блока» и в счёт не идёт.
Повтор имени в том же абзаце считается: сборка размечает каждое вхождение, проверка требует того же.
Имя внутри чужой ссылки или кнопки (карточка ведёт к главе, строка источника уже ссылка) в счёт не идёт: ссылку в ссылку не вложить;
такие случаи показаны отдельной строкой «внутри другой ссылки».

  python3 tools/dhama/links-lint.py            код 1, если хоть один счёт не ноль
  python3 tools/dhama/links-lint.py --report   тот же отчёт и списки «нет данных», код всегда 0
  --dist <папка>   где лежит сборка (по умолчанию apps/web/dist);  --page <id>   одна личность;  --all   все примеры, не первые 8
Сборка: cd apps/web && bun run build.  Только стандартная библиотека.
"""
import json, re, sys
from collections import Counter, defaultdict
from html.parser import HTMLParser
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
SRC = ROOT / "apps/web/src/dhama/persons"
LANGS = ("ru", "en")
CLASSES = ("a", "b", "c", "d", "e")
TITLE = {"a": "имя личности без ссылки", "b": "строка источника без ссылки", "c": "место без окна", "d": "источник дважды в блоке", "e": "название книги без ссылки"}

VOID = {"img", "br", "hr", "input", "source", "meta", "link", "track", "wbr", "col", "area", "base", "embed", "param"}
INLINE = {"a", "span", "b", "strong", "em", "u", "sup", "sub", "mark", "wbr"}
DEAD = {"script", "style", "svg", "title", "select", "textarea", "video", "audio", "template"}
HEAD = {"h1", "h2", "h3", "h4", "h5", "h6", "nav"}
KICK = {"pl-kick", "pl-eye"}   # надзаголовок: часть заголовка, сборка его не размечает
BOOKS = re.compile(r"(?:^|/)(?:prabhupada-books|acharya-books|books|gauranga-book)(?:/|$)")


def names():
    """Список сборки: те же выражения, тот же порядок, тот же запрет на имя после дефиса и перед дефисом с буквой."""
    out = []
    for n in json.loads((SRC / "names.json").read_text("utf8")):
        kind = "book" if n["id"].startswith("book-") else "place" if n["id"].startswith("place-") else "person"
        out.append({**n, "kind": kind, "re": {l: re.compile("(?<![-\u2010\u2011])(?:%s)(?![-\u2010\u2011][^\\W\\d_])" % n[l]) for l in LANGS}})
    return out


class El:
    __slots__ = ("tag", "a", "cls", "buf", "block", "src", "links", "text", "n")
    count = 0

    def __init__(self, tag, attrs):
        self.tag, self.a = tag, dict(attrs)
        self.cls = set((self.a.get("class") or "").split())
        self.block = tag not in INLINE
        self.buf, self.src, self.links, self.text = [], None, 0, []
        El.count += 1
        self.n = El.count


def goes(e):
    """Ссылка или кнопка, которая открывает стих, книгу или окно об издании."""
    if e.tag == "button":
        return True
    if e.tag != "a":
        return False
    href, place = e.a.get("href") or "", e.a.get("data-place") or ""
    if place:
        return not place.startswith(("place-", "person-"))   # окно места и окно личности не источник
    if "data-open" in e.a and href.startswith("#"):
        return True
    if re.fullmatch(r"(?:/[a-z]{2}(?:-[A-Za-z]+)?)?/dasa", href):
        return True                          # слова dāsa: источник — его страница (В85)
    return bool(BOOKS.search(href.split("#")[0].split("?")[0]))


class Page(HTMLParser):
    def __init__(self, names_, places, lang, own, people=()):
        super().__init__(convert_charrefs=True)
        self.N, self.P, self.lang, self.own = names_, places, lang, own
        self.W = set(people)                # личности с окном: запись со строками в people.json
        self.st, self.main, self.foot = [], 0, 0
        self.hits = []                      # (класс, блок, слова, пометка)
        self.side = Counter()               # внутри другой ссылки
        self.refs = defaultdict(list)       # блок → [(ключи строки, слова)]
        self.where = []                     # строки «где» без известного места

    # ── где мы ──
    def at(self):
        for e in self.st:
            if e.tag == "dialog" and e.a.get("id"):
                return "окно " + e.a["id"]
        for e in self.st:
            if e.tag == "section" and e.a.get("id") and any(c.startswith("b-") for c in e.cls):
                return e.a["id"]
        return "источники" if self.foot else "—"

    def state(self):
        """Что за место для имени: dead (не текст), head (заголовок или навигация), own (уже ссылка имени), none (размечено, страницы нет), side (чужая ссылка или кнопка), text."""
        s = "text"
        for i, e in enumerate(self.st):
            if e.src in ("ref", "go") or (e.src == "by" and not any(x.tag in ("cite", "small") for x in self.st[i + 1:])):
                return "dead", None      # строка источника считается целиком, в классе b
        for e in self.st:
            if e.tag in DEAD:
                return "dead", None
            if e.tag in HEAD or e.cls & KICK:
                return "head", None
        for e in self.st:
            if e.tag == "a" and "pl-nm" in e.cls:
                return "own", e.a.get("data-place") or e.a.get("href") or ""
            if e.a.get("data-person"):
                return ("own" if e.a["data-person"] in self.W else "none"), e.a["data-person"]     # имя открывает окно личности (people.json)
            if e.tag in ("a", "button", "summary"):
                s = "side"
            if e.tag == "span" and "pl-nm" in e.cls and e.a.get("data-to") and s == "text":
                return "none", e.a["data-to"]
        return s, None

    # ── разбор ──
    def handle_starttag(self, tag, attrs):
        if tag in VOID:
            return
        e = El(tag, attrs)
        if tag == "main":
            self.main += 1
        if "gf-notes" in e.cls:
            self.foot += 1
        if self.main or self.foot:
            if (tag == "footer" and "by" in e.cls) or "pl-ref" in e.cls or "bs-src" in e.cls or (self.foot and tag == "li" and self.st and self.st[-1].tag == "ul"):
                e.src = "by" if "by" in e.cls else "ref"
            elif tag == "a" and "data-open" in e.a and any("pl-links" in x.cls for x in self.st):
                e.src = "go"
            if goes(e):
                for x in self.st:
                    if x.src:
                        x.links += 1
        self.cut()
        self.st.append(e)

    def handle_startendtag(self, tag, attrs):
        pass                                 # <br/>, <img/>: текста в них нет

    def cut(self):
        """Граница тега: имя ищется внутри одного куска текста, как у сборки."""
        for e in reversed(self.st):
            if e.block:
                if e.buf:
                    e.buf.append(("\x03", ("dead", None)))
                break
        for e in self.st:
            if e.src and e.text:
                e.text.append(("\x03", False))

    def handle_endtag(self, tag):
        if tag in VOID:
            return
        while self.st:
            self.cut()
            e = self.st.pop()
            self.shut(e)
            if e.tag == tag:
                break

    def handle_data(self, data):
        if not (self.main or self.foot) or not self.st:
            return
        for e in reversed(self.st):
            if e.block:
                e.buf.append((data, self.state()))
                break
        for i, e in enumerate(self.st):
            if e.src:
                e.text.append((data, e.src == "by" and any(x.tag in ("cite", "small") for x in self.st[i + 1:])))

    def shut(self, e):
        if e.tag == "main":
            self.main -= 1
        if "gf-notes" in e.cls:
            self.foot -= 1
        if e.block and e.buf:
            self.words(e)
            for up in reversed(self.st):
                if up.block:
                    up.buf.append(("\n", ("dead", None)))
                    break
        if e.src:
            self.source(e)

    def row(self):
        """Строка списка или сведений, в которой стоит источник: так видно, повтор в одной строке или в соседних."""
        for i in range(len(self.st) - 1, -1, -1):
            x = self.st[i]
            if x.tag in ("li", "figure", "details") or (x.tag == "div" and i and self.st[i - 1].tag == "dl"):
                return x.n
        return 0

    def words(self, e):
        text = "".join(t for t, _ in e.buf).replace("\x03", "\n")
        flags = []
        for t, s in e.buf:
            flags.extend([s] * len(t))
        if not text.strip():
            return
        taken = [False] * len(text)
        here = self.at()
        is_where = "pl-where" in e.cls
        found_place = False
        for n in self.N:
            for m in n["re"][self.lang].finditer(text):
                i, j = m.span()
                if any(taken[i:j]):
                    continue
                for k in range(i, j):
                    taken[k] = True
                st = flags[i][0]
                if n["kind"] == "place":
                    found_place = True
                if st in ("dead", "head"):
                    continue
                pg = n.get("page")
                pg = pg if isinstance(pg, str) or pg is None else pg.get(self.lang)
                if n["kind"] == "person" and pg == self.own:
                    continue
                if n["kind"] == "person" and here == "окно person-" + n["id"]:
                    continue                 # имя личности в её собственном окне: окно само себя не открывает
                if st == "own":
                    continue
                if st == "side":
                    self.side[n["kind"]] += 1
                    continue
                ctx = clip(text, i, j)
                if n["kind"] == "person":
                    self.hits.append(("a", here, ctx, ("" if pg else "нет страницы и окна: ") + n["id"]))
                elif n["kind"] == "book":
                    if "окно " in here:
                        continue
                    self.hits.append(("e", here, ctx, ("" if pg else "нет страницы книги: ") + n["id"]))
                else:
                    if "окно " in here:
                        continue
                    self.hits.append(("c", here, ctx, ("" if n["id"] in self.P else "нет окна места: ") + n["id"]))
        if is_where and not found_place:
            self.where.append(" ".join(text.split()))

    def source(self, e):
        join = lambda xs: " ".join(" · ".join(y for y in "".join(xs).split("\x03") if y.strip()).split())
        whole = join(t for t, _ in e.text)
        if not whole:
            return
        here = self.at()
        if e.src == "go":
            self.refs[here].append(({norm(whole.split(": ", 1)[-1])}, clip(whole), self.row()))
            return
        if e.src == "by":
            rows = join(t for t, k in e.text if not k)
            keys = {norm(rows), norm(whole)} - {""}
            shown = rows or whole
        else:
            keys, shown = {norm(whole)}, whole
        self.refs[here].append((keys, clip(shown), self.row()))
        if e.links:
            return
        if any(x.tag in ("a", "button") for x in self.st):
            self.side["source"] += 1
            return
        self.hits.append(("b", here, clip(shown), ""))

    def done(self):
        for here, rows in self.refs.items():
            seen = []
            for keys, shown, row in rows:
                rows_ = [r for k, r in seen if k & keys]
                if rows_:
                    self.hits.append(("d" if row in rows_ else "D", here, shown, ""))
                seen.append((keys, row))


def norm(s):
    return " ".join(re.sub(r"[·,;:.«»“”\"'()\u2060]", " ", s.replace("\u00a0", " ").replace("\u2011", "-")).lower().split())


def clip(text, i=0, j=None, n=60):
    if j is None:
        t = " ".join(text.replace("\u2060", "").split())
        return t if len(t) <= n else t[: n - 1] + "…"
    pad = max(0, (n - (j - i)) // 2)
    a, b = max(0, i - pad), min(len(text), j + pad)
    return ("…" if a else "") + " ".join((text[a:i] + "[" + text[i:j] + "]" + text[j:b]).replace("\n\u2060", "").replace("\u2060", "").split()) + ("…" if b < len(text) else "")


def main(argv):
    report, every = "--report" in argv, "--all" in argv
    dist = Path(argv[argv.index("--dist") + 1]) if "--dist" in argv else ROOT / "apps/web/dist"
    only = argv[argv.index("--page") + 1] if "--page" in argv else None
    N, P = names(), json.loads((SRC / "places.json").read_text("utf8"))
    W = {k for k, v in json.loads((SRC / "people.json").read_text("utf8")).items() if v.get("rows")}
    ids = sorted(p.name for p in (SRC / "content").iterdir() if p.is_dir() and (not only or p.name == only))
    if not ids:
        print("нет такой личности"); return 2
    count, shown, side, lack, where = {}, defaultdict(list), Counter(), defaultdict(set), defaultdict(set)
    for pid in ids:
        for lang in LANGS:
            f = dist / "persona" / pid / f"{lang}.html"
            if not f.exists():
                print(f"нет собранной страницы {f}: сначала cd apps/web && bun run build"); return 2
            html = f.read_text("utf8")
            m = re.search(r'<link rel="canonical" href="https?://[^/"]+(?:/(?:ru|hi|bn))?(/[^"]*)"', html)
            pg = Page(N, P, lang, m.group(1) if m else "", W)
            pg.feed(html); pg.close()
            while pg.st:
                pg.shut(pg.st.pop())
            pg.done()
            c = Counter(h[0] for h in pg.hits)
            side["источник в разных строках блока"] += c.pop("D", 0)
            pg.hits = [h for h in pg.hits if h[0] != "D"]
            count[(pid, lang)] = c
            side.update(pg.side)
            for k, here, ctx, note in pg.hits:
                shown[k].append(f"{pid}/{lang} #{here}: {ctx}" + (f"  ({note})" if note else ""))
                if note.startswith("нет "):
                    lack[note.split(": ")[0]].add((note.split(": ")[1], pid))
                if k == "b":
                    lack["строка источника без ссылки"].add((ctx, f"{pid}/{lang}"))
            for t in pg.where:
                where[t].add(f"{pid}/{lang}")
    total = Counter()
    print("страница".ljust(34) + "".join(k.rjust(6) for k in CLASSES))
    for (pid, lang), c in count.items():
        total.update(c)
        print(f"{pid}/{lang}".ljust(34) + "".join(str(c[k]).rjust(6) for k in CLASSES))
    print("всего".ljust(34) + "".join(str(total[k]).rjust(6) for k in CLASSES))
    print("  " + "; ".join(f"{k}: {TITLE[k]}" for k in CLASSES))
    if side:
        W = {"person": "имя личности внутри другой ссылки", "book": "название книги внутри другой ссылки", "place": "место внутри другой ссылки", "source": "строка источника внутри другой ссылки"}
        print("в счёт не идёт: " + "; ".join(f"{W.get(k, k)} {v}" for k, v in sorted(side.items()) if v))
    for k in CLASSES:
        if shown[k]:
            print(f"\n{k}. {TITLE[k]}: {len(shown[k])}")
            for x in shown[k] if every else shown[k][:8]:
                print("  " + x)
    if report:
        for what in ("нет страницы и окна", "нет страницы книги", "нет окна места"):
            if lack[what]:
                by = defaultdict(set)
                for i, pid in lack[what]:
                    by[i].add(pid)
                print(f"\n{what}:")
                for i in sorted(by):
                    print(f"  {i}: {', '.join(sorted(by[i]))}")
        if lack["строка источника без ссылки"]:
            print("\nстроки источников без ссылки:")
            for ctx, at in sorted(lack["строка источника без ссылки"]):
                print(f"  {at}: {ctx}")
        if where:
            print("\nстроки «где» без места из places.json (окна места нет):")
            for t in sorted(where):
                print(f"  {clip(t, n=70)}: {', '.join(sorted(where[t]))}")
    bad = sum(total.values())
    print("\n" + ("ссылки на месте" if not bad else f"без ссылки: {bad}"))
    return 0 if report or not bad else 1


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))

#!/usr/bin/env python3
"""Книги Шрилы Прабхупады: из собранных страниц (R2, library/raw/) в текст для экранов чтения (R2, library/app/<книга>/<язык>/<сборка>/).

Текст не меняется ни в одной букве: снимается только разметка страницы, остаются абзацы, стихи, курсив и жирный.
Какая сборка открыта на сайте, решает apps/web/src/library/ready.json: язык → книга → сборка и счёт глав и стихов. Старые сборки не стираются.
В журнал идут только счётчики и список того, чего не хватает: текстов книг в журнале нет.

  python tools/library/compile.py en/noi ru/noi …            собрать и положить в хранилище
  python tools/library/compile.py --dir raw --out out en/noi  то же из папки в папку, без хранилища
  python tools/library/compile.py --mask en/noi/1             показать разбор страницы, где каждая буква заменена на «x»
"""
import gzip, hashlib, html, json, re, sys, unicodedata
from collections import Counter, defaultdict
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from bs4 import BeautifulSoup, Comment, NavigableString

REPO = Path(__file__).resolve().parents[2]
READY = REPO / "apps/web/src/library/ready.json"
RAW, TEXT = "library/raw/", "library/app/"
SHARD = 24_000
WORK = {"nod": "brs"}      # шифр книги в приложении, где он другой
NUMBERED = re.compile(r"^(text|texts|mantra|verse|invocation|текст|тексты|мантра|стих|обращение|призывание|воззвание)\b", re.I)
BLOCK = {"div", "p", "h1", "h2", "h3", "h4", "h5", "ul", "ol", "li", "table", "tbody", "thead", "tr", "td", "th", "blockquote", "section", "article", "figure", "hr", "nav", "dl", "dt", "dd"}
INLINE = {"em": "i", "i": "i", "strong": "b", "b": "b"}
AREA = {"devanagari": "d", "bengali": "d", "verse_text": "s", "synonyms": "w", "translation": "r"}
odd = Counter()


# ── хранилище ────────────────────────────────────────────────────────────────
class Store:
    def __init__(self, src=None, out=None):
        self.src, self.out = src and Path(src), out and Path(out)
        if not src:
            sys.path.insert(0, str(REPO / "tools/dhama")); import visits_media as vm
            self.s3, self.b = vm.s3(), vm.BUCKET

    def list(self, prefix):
        if self.src: return {str(p.relative_to(self.src))[:-8] for p in (self.src / prefix).rglob("*.html.gz")} | ({prefix} if (self.src / (prefix + ".html.gz")).exists() else set())
        have, tok = set(), None
        while True:
            r = self.s3.list_objects_v2(Bucket=self.b, Prefix=RAW + prefix, **({"ContinuationToken": tok} if tok else {}))
            have |= {o["Key"][len(RAW):-8] for o in r.get("Contents", [])}
            if not r.get("IsTruncated"): break
            tok = r["NextContinuationToken"]
        return {k for k in have if k == prefix or k.startswith(prefix + "/")}

    def get(self, path):
        raw = (self.src / (path + ".html.gz")).read_bytes() if self.src else self.s3.get_object(Bucket=self.b, Key=RAW + path + ".html.gz")["Body"].read()
        return gzip.decompress(raw).decode()

    def put(self, key, obj):
        body = json.dumps(obj, ensure_ascii=False, separators=(",", ":")).encode()
        if self.out: f = self.out / key; f.parent.mkdir(parents=True, exist_ok=True); f.write_bytes(body)
        else: self.s3.put_object(Bucket=self.b, Key=TEXT + key, Body=body, ContentType="application/json; charset=utf-8", CacheControl="public, max-age=31536000, immutable")


# ── разбор страницы ──────────────────────────────────────────────────────────
def inline(e):
    out = []
    for c in e.children:
        if isinstance(c, Comment): continue
        if isinstance(c, NavigableString): out.append(html.escape(unicodedata.normalize("NFC", str(c)), quote=False)); continue
        if c.name == "br": out.append("<br>"); continue
        t = inline(c)
        if c.name in INLINE and t.strip(): out.append(f"<{INLINE[c.name]}>{t}</{INLINE[c.name]}>")
        else:
            if c.name not in ("a", "span", *INLINE): odd["тег " + c.name] += 1
            out.append(t)
    return "".join(out)


def tidy(s):
    s = re.sub(r"[ \t\r\n]+", " ", s)
    s = re.sub(r"\s*<br>\s*", "<br>", s)
    s = re.sub(r"^(?:\s|<br>)+|(?:\s|<br>)+$", "", s)
    s = re.sub(r"</i>(\s*)<i>|</b>(\s*)<b>", lambda m: m[1] or m[2] or "", s)
    return s


bare = lambda s: html.unescape(re.sub(r"<br>", "\n", s)).replace("\u00a0", " ") if "<" not in s.replace("<br>", "") else html.unescape(re.sub(r"<[^>]+>", "", s.replace("<br>", "\n")))


def leaves(e, up=()):
    """Самые мелкие блоки внутри e: (тег, классы вместе с родителями до .copy, элемент)."""
    cls = [*up, *e.get("class", [])]
    if e.name == "br": return
    if any(getattr(c, "name", None) in BLOCK for c in e.children):
        for c in e.children:
            if isinstance(c, NavigableString):
                if not isinstance(c, Comment) and c.strip(): odd["текст между блоками"] += 1; yield "p", cls, _wrap(c)
            elif c.name in BLOCK: yield from leaves(c, cls)
            elif c.get_text(strip=True): odd[f"строчный {c.name} между блоками"] += 1; yield "p", cls, c
    else: yield e.name, cls, e


def _wrap(s):
    t = BeautifulSoup("<p></p>", "lxml").p; t.append(NavigableString(str(s))); return t


KNOWN = re.compile(r"^(em-|text-(base|lg|sm|center|justify|right|left|vb)|s-justify|copy|user-select|italic|mb-|mt-|px-|py-|pt-|pb-|p-|w-|mx-|max-w|md:|font-|hidden|text-(xl|2xl|3xl|\[)|leading|tracking|uppercase|hover|bb|border|av-)")


def kind(tag, cls):
    for c in cls:
        if not KNOWN.match(c): odd["класс " + c] += 1
    if tag in ("h1", "h2", "h3", "h4", "h5"): return "h"
    if tag == "hr": return "g"
    if tag in ("li", "dt", "dd"): odd["строка списка"] += 1; return "p"
    if tag in ("td", "th"): odd["ячейка таблицы"] += 1; return "p"
    if "text-center" in cls: return "v" if "italic" in cls else "c"
    if "text-right" in cls: return "e"
    return "i" if "italic" in cls else "p"


def blocks(root, flag=0):
    out = []
    for tag, cls, e in leaves(root):
        s = tidy(inline(e)); k = kind(tag, cls)
        if k == "g": out.append(["g", ""]); continue
        if not s: continue
        if k == "h": s = re.sub(r"</?[ib]>", "", s)
        if k == "v": s = tidy(re.sub(r"</?i>", "", s))
        out.append([k, s, 1] if flag else [k, s])
    return out


class Page:
    def __init__(self, path, raw):
        self.path, self.lang = path, path.split("/")[0]
        # служебные знаки, которых глаз не видит, а шрифт рисует прямоугольником: знаки Windows-1252 читаются своим значением, остальные не показываем
        # U+0002 — неразрывный дефис издательской программы: «Бхагавад\\u0002гита»; рядом с настоящим дефисом он лишний
        n2 = raw.count("\x02"); raw = re.sub(r"(?<=[^\W\d_])\x02(?=[^\W\d_])", "-", raw); odd["U+0002 → дефис"] += n2 - raw.count("\x02")
        for ch in set(re.findall(r"[\x00-\x08\x0b\x0c\x0e-\x1f\x7f-\x9f\ufeff\ue000-\uf8ff\ufffd]", raw)):
            try: to = bytes([ord(ch)]).decode("cp1252") if 0x80 <= ord(ch) <= 0x9f else ""
            except UnicodeDecodeError: to = ""
            kind = lambda c: "буква" if c.isalpha() or unicodedata.combining(c) else "тег" if c in "<>" else c
            for x in re.finditer(re.escape(ch), raw): odd[f"знак U+{ord(ch):04X} → «{to}», рядом: {kind(raw[x.start() - 1])} и {kind(raw[x.end()])}"] += 1
            raw = raw.replace(ch, to)
        m = BeautifulSoup(raw, "lxml"); m = m.find("main") or m.body
        head = m.find("section"); h1 = (head or m).find("h1")
        self.title = tidy(re.sub(r"</?[ib]>", "", inline(h1))) if h1 else ""
        kick = head and h1 and h1.find_previous("p", class_="uppercase")
        self.kick = tidy(inline(kick)) if kick else ""
        if self.kick and self.kick.upper() == self.kick: self.kick = self.kick.capitalize() if self.lang == "ru" else self.kick.title()
        box = head.find_next_sibling("div") if head else m
        for n in box.find_all("div", class_="justify-between"):
            if "mt-10" in n.get("class", []): n.decompose()
        self.box, self.kids, rest = box, [], re.escape(path.split("/", 1)[1])
        pat = re.compile(rf"(?:https?://[^/]+)?/{self.lang}/library/({rest}/[^/?#]+)/?$"); intro, seen = [], set()
        self.verse = box.select('[class^="av-"]')
        if not self.verse:
            def walk(e):
                for c in list(e.children):
                    if not getattr(c, "name", None): continue
                    links = [a for a in c.find_all("a", href=True) if pat.match(a["href"])] + ([c] if c.name == "a" and pat.match(c.get("href", "")) else [])
                    if not links: intro.append(c); continue
                    if len({a["href"] for a in links}) > 1: walk(c); continue
                    a = links[0]; p = f"{self.lang}/{pat.match(a['href'])[1]}"
                    if p not in seen: seen.add(p); self.kids.append((p, tidy(re.sub(r"</?[ib]>", "", inline(a))).rstrip(": ")))
            walk(box)
            self.intro = [b for e in intro for b in blocks(e)] if self.kids else blocks(box)
        else: self.intro = []
        self.verse = [e for e in self.verse if not any("av-" in " ".join(p.get("class", [])) for p in e.parents)]

    def outside_av_text_count(self):
        # Не угадываем роль неразмеченного текста: вернуть только счёт.
        verse_ids = {id(e) for e in self.verse}
        return sum(1 for s in self.box.find_all(string=True)
                   if not isinstance(s, Comment) and s.strip()
                   and not any(id(e) in verse_ids for e in s.parents))

    def verse_blocks(self, n):
        out, got = [["n", n]], set()
        for e in self.verse:
            name = next(c[3:] for c in e["class"] if c.startswith("av-"))
            label = e.find("h2", recursive=False)
            if label: label.decompose()
            if name in AREA:
                k = AREA[name]
                bb = blocks(e)
                # У русской ЧЧ название письма — служебный заголовок, а не стих.
                # В обычной странице он может быть внутри дополнительной обёртки.
                # Снимаем только первый отдельный заголовок, никогда не текст стиха.
                if self.path.startswith("ru/cc/") and k == "d" and bb and bb[0][0] == "h" and bare(bb[0][1]).strip() == "Бенгальский":
                    bb = bb[1:]
                if self.path.startswith("ru/sb/") and name == "devanagari" and bb and bb[0][0] == "h" and bare(bb[0][1]).strip() == "Деванагари":
                    bb = bb[1:]
                for b in bb:
                    s = b[1] if k == "w" else tidy(re.sub(r"</?i>", "", b[1])) if k in "ds" else b[1]
                    if k == "r" and re.fullmatch(r"<b>(?:(?!</?b>).)*</b>", s): s = s[3:-4]      # перевод в издании набран жирным целиком: это вид, а не выделение
                    out.append([k, s]); got.add(k)
            elif name == "purport": out += blocks(e, 1); got.add("k")
            else: odd["часть стиха " + name] += 1; out += blocks(e, 1)
        return out, got


# ── книга ────────────────────────────────────────────────────────────────────
PARTED = {"sb", "cc"}
CC_RU_EXPECTED = (("adi", 17, 2253), ("madhya", 25, 5930), ("antya", 20, 3176))


def cc_ru_structure(chapters, groups, expected=CC_RU_EXPECTED):
    """Закрытый до точного счёта префикс лил; только номера, без чтения базы."""
    slugs = [g["id"] for g in groups]
    errs = []
    if not slugs or slugs != [x[0] for x in expected[:len(slugs)]]:
        errs.append("порядок/состав лил: " + ",".join(slugs))
    for slug, nc, nv in expected:
        if slug not in slugs: continue
        rows = [c for c in chapters if c["g"] == slug and str(c["n"]).isdigit()]
        needed = [f"{slug}.{i}" for i in range(1, nc + 1)]
        if [c["id"] for c in rows] != needed:
            errs.append(f"{slug}: главы {len(rows)}/{nc}, состав или порядок")
        count = sum(len(c["v"]) for c in rows)
        if count != nv: errs.append(f"{slug}: записей {count}/{nv}")
        for c in rows:
            last = 0
            for x in c["v"]:
                m = re.fullmatch(r"(\d+)(?:-(\d+))?", x["n"])
                if not m or int(m[1]) != last + 1 or (m[2] is not None and int(m[2]) <= int(m[1])):
                    errs.append(f"{c['id']}.{x['n']}: разрыв или повтор номера")
                if m: last = int(m[2] or m[1])
                if not any(b[0] == "r" and len(b) == 2 and bare(b[1]).strip() for b in x["b"]):
                    errs.append(f"{c['id']}.{x['n']}: нет перевода")
                if any(b[0] == "d" and len(b) == 2 and bare(b[1]).lstrip().startswith("Бенгальский") for b in x["b"]):
                    errs.append(f"{c['id']}.{x['n']}: заголовок в письме")
        # Стиховые записи не должны проваливаться в служебные разделы.
        if any(c["v"] for c in chapters if c["g"] == slug and not str(c["n"]).isdigit()):
            errs.append(f"{slug}: стихи вне нумерованных глав")
    return errs


def token_plain(s):
    s = s.lower().replace("ё", "е")
    return "".join(c for c in unicodedata.normalize("NFD", s.replace("й", "\u0001")) if not unicodedata.combining(c)).replace("\u0001", "й")


def span(x):
    """Сколько стихов стоит под одним номером: «16-18» — три. В «Бхагавад-гите» их так 700, а страниц 657."""
    m = re.fullmatch(r"(\d+)-(\d+)", x["n"])
    return int(m[2]) - int(m[1]) + 1 if m else 1


def compile_book(st, root, skip=(), kept=None, *, phrase=False):
    """Книга в том виде, в каком её берут экраны ISKCON ONE LOVE: оглавление, лист главы (номер и перевод), стих целиком, глава целиком (печать), указатель слов."""
    if phrase:
        from phrase_index import PhraseIndexError, build_phrase_index, validate_phrase_index
        if not getattr(st, "src", None) or not getattr(st, "out", None):
            raise PhraseIndexError("phrase index must use a local input and output")
    lang, book = root.split("/"); have = st.list(root); work = WORK.get(book, book)
    if root not in have and root != "ru/cc": print(f"{root}: ещё не собрана"); return None
    if root == "ru/cc": have.add(root)
    if kept is None and root == "ru/cc":
        top0 = st.get("en/cc").replace("/en/library/cc", "/ru/library/cc"); rest = sorted(have - {root})
        with ThreadPoolExecutor(24) as ex: kept = dict(zip(rest, ex.map(st.get, rest)))
        kept[root] = top0
    if kept is None:
        with ThreadPoolExecutor(24) as ex: kept = dict(zip(sorted(have), ex.map(st.get, sorted(have))))
    raw = dict(kept)
    lost, notes, layers = [], [], Counter()
    page = lambda p: Page(p, raw.pop(p)) if p in raw else lost.append(p)
    top = page(root); groups, chapters = [], []
    whole = {p for p, _ in top.kids}; top.kids = [k for k in top.kids if k[0] not in skip]
    cid = lambda p: ".".join(p.split("/")[2:])

    def chapter(p, k, t, bl, vs=None):
        n = p.split("/")[-1]
        if n.isdigit(): t = re.sub(rf"^{n}\.\s+", "", t)      # «1. Religion…»: номер главы стоит рядом отдельно, дважды не пишем
        chapters.append({"id": cid(p), "k": k, "t": t, "b": bl, "v": vs or [], "g": groups[-1]["id"] if groups and cid(p).startswith(groups[-1]["id"] + ".") else ""})

    def verse(pg, label=""):
        n = pg.path.split("/")[-1]; bl, got = pg.verse_blocks(n)
        layers.update(got)
        if root == "ru/sb" and pg.outside_av_text_count():
            notes.append(f"{cid(pg.path)}: незачтённый блок вне av")
        if "r" not in got: notes.append(f"{cid(pg.path)}: нет перевода")
        return {"n": n, "l": label, "b": bl[1:]}

    def node(pg, label):
        kids = list(pg.kids)
        if not kids: chapter(pg.path, pg.kick, pg.title or label, pg.intro); return
        first = [q for q in (page(p) for p, _ in kids) if q]; by = {q.path: q for q in first}
        if first and all(q.verse for q in first) and pg.path != root:      # глава из стихов
            chapter(pg.path, pg.kick, pg.title or label, list(pg.intro), [verse(by[p], l) for p, l in kids if p in by]); return
        if pg.path != root: groups.append({"id": cid(pg.path), "t": pg.title or label, "k": pg.kick})
        if pg.intro: chapter(pg.path + ("/title-page" if pg.path == root and pg.path + "/about" in by else "/about"), "", pg.title if pg.path != root else {"en": "Title page", "ru": "Титульная страница"}[lang], pg.intro)
        row = None
        for p, l in kids:
            q = by.get(p)
            if not q: row = None; continue
            if q.verse:
                # стихи прямо в книге («Нектар наставлений», «Шри Ишопанишад») — одна глава; у «Молитв царицы Кунти» у каждого стиха своё имя, это главы
                own = not NUMBERED.match(re.sub(r"<[^>]+>", "", l))
                if own: x = verse(q, l); chapter(p, q.kick, l, x["b"]); row = None
                elif row is None: chapter(pg.path + "/1", "", pg.title, [], [verse(q, l)]); row = chapters[-1]
                else: row["v"].append(verse(q, l))
            else: row = None; node(q, l)
    node(top, "")
    if lost:
        # большая книга открывается частями: песнь или лила выходит, когда собрана целиком
        wait = {"/".join(p.split("/")[:3]) for p in lost}
        if book in PARTED and not skip and any(g["id"] not in {cid(p) for p in wait} for g in groups): return compile_book(st, root, wait, kept, phrase=phrase)
        print(f"::notice::{root}: собрано страниц {len(have)}, не хватает не меньше {len(lost)}"); return None
    seen = Counter(c["id"] for c in chapters)
    for i, n in seen.items():
        if n > 1: notes.append(f"глава {i} встретилась {n} раза")
    # главы до первой части и после последней (предисловия у «Бхагаватам» и «Чаритамриты») стоят в ближайшей части
    if groups:
        for i, c in enumerate(chapters):
            if not c["g"]:
                near = next((x["g"] for x in chapters[i:] if x["g"]), "") or next((x["g"] for x in reversed(chapters[:i]) if x["g"]), "")
                c["g"], c["id"] = near, near + "." + c["id"]
    for c in chapters:
        c["n"] = c["id"].split(".")[-1]
        if groups and c["id"].count(".") != 1: notes.append(f"{c['id']}: глубина адреса")
        last = 0
        for x in c["v"]:
            m = re.fullmatch(r"(\d+)(?:-(\d+))?", x["n"])
            if not m: notes.append(f"{c['id']}.{x['n']}: номер не разобран"); continue
            if int(m[1]) != last + 1: notes.append(f"{c['id']}: после {last} идёт {x['n']}")
            last = int(m[2] or m[1])
    empty = [c["id"] for c in chapters if not c["b"] and not c["v"]]
    if root == "ru/cc":
        # Сбор обычных страниц издателя; база нужна только для отдельной сверки.
        # До прохождения проверки не создаём ни одного файла сборки.
        errs = cc_ru_structure(chapters, groups)
        errs += [f"{i}: пустая глава" for i in empty]
        errs += [x for x in notes if "встретилась" in x or "глубина адреса" in x]
        if errs:
            print(f"::warning::{root}: структура не принята ({len(errs)}): " + "; ".join(errs[:60]))
            return None
    if root == "ru/sb" and any("незачтённый блок вне av" in x for x in notes):
        print(f"::warning::{root}: содержимое вне слоёв: " + "; ".join([x for x in notes if "незачтённый блок вне av" in x][:60]))
        return None
    # ── то, что берут экраны ──
    size = lambda bl: sum(len(bare(b[1]).replace("\n", "")) for b in bl); count = lambda bl: sum(len(bare(b[1]).split()) for b in bl)
    pre = lambda c, n: (c["id"] + "." if len(chapters) > 1 or groups else "") + n
    order = [(c, x) for c in chapters for x in c["v"]]; ref = {id(x): pre(c, x["n"]) for c, x in order}
    out, vocab, units, words, chars = {}, defaultdict(list), [], 0, 0
    join = lambda bl, k: "\n".join(bare(b[1]) for b in bl if b[0] == k and len(b) == 2) or None

    def full(c, x):
        bl = x["b"]
        words = next((b[1] for b in bl if b[0] == "w"), None)
        if root in ("ru/cc", "ru/sb"):  # Не теряем последующие абзацы синонимов русского издания.
            words = "<br>".join(b[1] for b in bl if b[0] == "w" and len(b) == 2) or None
        return {"ref": ref[id(x)], "label": x["l"], "devanagari": join(bl, "d"), "translit": join(bl, "s"), "tokens": [], "words": words,
                "translation": join(bl, "r"), "purport": None, "blocks": [b[:2] for b in bl if len(b) > 2], "extra": [b for b in bl if len(b) == 2 and b[0] not in "dswr"] or None}
    for i, (c, x) in enumerate(order):
        f = full(c, x)
        if not f["extra"]: del f["extra"]
        else: notes.append(f"{f['ref']}: строки вне частей стиха {len(f['extra'])}")
        out[f"v/{f['ref']}"] = {**f, "division": f"{work}.{c['id']}", "division_number": c["n"], "source_url": None,
                                "prev": ref[id(order[i - 1][1])] if i else None, "next": ref[id(order[i + 1][1])] if i + 1 < len(order) else None}
        x["f"] = f
    for c in chapters:
        nw = count(c["b"]) + sum(count(x["b"]) for x in c["v"]); c["w"] = nw; words += nw; chars += size(c["b"]) + sum(size(x["b"]) for x in c["v"])
        head = {"id": f"{work}.{c['id']}", "number": c["n"], "title": c["t"], "kick": c["k"], **({"intro": [b[:2] for b in c["b"]]} if c["v"] and c["b"] else {})}
        if c["v"]:
            out[f"l/{c['id']}"] = {**head, "verses": [{"ref": x["f"]["ref"], "label": x["l"], "devanagari": None, "translit": None, "tokens": [], "translation": x["f"]["translation"], "purport": None} for x in c["v"]]}
            out[f"c/{c['id']}"] = {**head, "verses": [x["f"] for x in c["v"]]}
        else: out[f"l/{c['id']}"] = {**head, "blocks": [b[:2] for b in c["b"]]}
        for u, bl in ([(x["f"]["ref"], x["b"]) for x in c["v"]] if c["v"] else [("@" + c["id"], [])]) + ([("@" + c["id"], c["b"])] if c["b"] else []):
            if not bl: continue
            k = len(units); units.append(u); seen = set()
            for b in bl:
                if b[0] != "d": seen.update(w for w in re.findall(r"[^\W_]+", token_plain(bare(b[1]))) if len(w) > 1)
            for w in seen: vocab[w].append(k)
    shards, starts, cur, n0 = [], [], {}, 0
    for w in sorted(vocab):
        ids = vocab[w]; ids = [ids[0]] + [b - a for a, b in zip(ids, ids[1:])]; n = len(w) + 4 + sum(len(str(x)) + 1 for x in ids)
        if cur and n0 + n > SHARD: shards.append(cur); cur, n0 = {}, 0
        if not cur: starts.append(w)
        cur[w] = ids; n0 += n
    if cur: shards.append(cur)
    out["x"] = {"starts": starts, "units": units}
    out.update({f"x/{i}": s for i, s in enumerate(shards)})
    row = lambda c: {"id": f"{work}.{c['id']}", "number": c["n"], "title_ru": c["t"], "title_en": "", "source_url": "", "verses": sum(map(span, c["v"])) or max(1, round(c["w"] / 250)), "words": c["w"], **({} if c["v"] else {"prose": 1})}
    toc = {"name": top.title}
    if groups: toc["divisions"] = [{"id": f"{work}.{g['id']}", "slug": g["id"], "number": g["id"], "kick": g["k"], "title_ru": g["t"], "chapters": [row(c) for c in chapters if c["g"] == g["id"]]} for g in groups]
    else: toc["chapters"] = [row(c) for c in chapters]
    out["toc"] = toc
    if phrase:
        positional = build_phrase_index(out)
        validate_phrase_index(out, positional)
        out.update(positional)
    rev = hashlib.sha256(json.dumps(out, ensure_ascii=False, sort_keys=True).encode()).hexdigest()[:10]
    where = f"{book}/{lang}/{rev}/"
    with ThreadPoolExecutor(32) as ex: list(ex.map(lambda x: st.put(where + x[0] + ".json", x[1]), out.items()))
    nv = sum(span(x) for _, x in order); man = {"id": book, "lang": lang, "rev": rev, "title": top.title, "words": words, "verses": nv, "chapters": sum(1 for c in chapters if str(c["n"]).isdigit()) or len(chapters), **({"parts": len(groups)} if groups else {}), **({"soon": len(whole & set(skip))} if skip else {}), **({} if nv else {"prose": 1}),
                            "keys": {"c": [c["id"] for c in chapters], "v": [r for r in ref.values()]}}
    if phrase: man["phrase"] = 1
    kinds = Counter(b[0] for c in chapters for bl in [c["b"], *[x["b"] for x in c["v"]]] for b in bl)
    print(f"::notice::{root}: глав {len(chapters)}, частей {len(groups)}, стихов {nv}, слов {words}, указателей {len(shards)}, слои {dict(layers)}, блоки {dict(kinds)}, файлов {len(out)}, сборка {rev}")
    print("  начало глав:", [(c["id"], c["k"], c["t"][:40]) for c in chapters[:9]], "части:", [(g["id"], g["k"], g["t"][:40]) for g in groups[:14]], "подписи стихов:", [x["l"] for _, x in order[:3]] + [x["l"] for _, x in order if "-" in x["n"]][:2])
    print(f"  лишние страницы вне оглавления: {len(raw)} {sorted(raw)[:8]}")
    if lost: print(f"::warning::{root}: в оглавлении есть, а страницы нет: {len(lost)} {lost[:12]}")
    if empty: print(f"::warning::{root}: пустые главы {empty[:20]}")
    if notes: print(f"::warning::{root}: {len(notes)} замечаний: " + "; ".join(notes[:60]))
    man["bad"] = len(lost) + len(empty) + sum("встретилась" in x or "глубина" in x for x in notes)
    return man


def main(a):
    src = a[a.index("--dir") + 1] if "--dir" in a else None; out = a[a.index("--out") + 1] if "--out" in a else None
    books = [x for i, x in enumerate(a) if not x.startswith("--") and (i == 0 or a[i - 1] not in ("--dir", "--out"))]
    phrase = "--phrase-index" in a
    if phrase:
        from phrase_index import PhraseIndexError, local_phrase_paths
        try:
            if not books or any(not re.fullmatch(r"(en|ru)/[a-z0-9-]+", b) for b in books) or "--mask" in a:
                raise PhraseIndexError("phrase index needs explicit books, not new/--mask")
            src, out = local_phrase_paths(src, out, REPO)
        except PhraseIndexError as e:
            print(f"::error::{e}"); return 2
    st = Store(src, out)
    if "--mask" in a:
        x = lambda s: re.sub(r"[^\W\d_]", "x", re.sub(r"(<[^>]+>)|([^<]+)", lambda m: m[1] or m[2], s)) if "<" not in s else "".join(t if t.startswith("<") else re.sub(r"[^\W\d_]", "x", t) for t in re.split(r"(<[^>]+>)", s))
        for p in books:
            pg = Page(p, st.get(p)); bl = pg.verse_blocks(p.split("/")[-1])[0] if pg.verse else pg.intro
            print("==", p, "|", pg.kick, "|", pg.title, "| страниц ниже:", len(pg.kids), pg.kids[:2])
            for b in bl[:14]: print("  ", b[0], *b[2:], x(b[1])[:260])
        print(dict(odd)); return 0
    ready = json.loads(READY.read_text()) if not phrase and READY.exists() else {"en": {}, "ru": {}}; bad, got = 0, {}
    if books == ["new"]:      # всё, что ещё не открыто или открыто не до конца
        ids = [b["id"] for b in json.loads(READY.with_name("catalog.json").read_text())["books"]]
        books = [f"{l}/{i}" for i in ids for l in ("en", "ru") if i not in ready[l] or ready[l][i].get("soon")]
    if out: ready = {"en": {}, "ru": {}}
    for r in books:
        m = compile_book(st, r, phrase=phrase)
        if not m: bad += 1; continue
        keys = m.pop("keys"); got[r] = keys
        if m.pop("bad"): bad += 1; print(f"::warning::{r}: не полна, в ready.json не записана"); continue
        ready[m["lang"]][m["id"]] = {k: m[k] for k in ("rev", "words", "verses", "chapters", "parts", "prose", "soon", "phrase") if k in m}
    # два языка рядом
    for r in [x for x in got if x.startswith("en/") and "ru/" + x[3:] in got]:
        e, u = got[r], got["ru/" + r[3:]]
        for k, name in (("c", "главы"), ("v", "стихи")):
            print(f"{r[3:]}: {name}: только по-английски {[x for x in e[k] if x not in set(u[k])][:24]}, только по-русски {[x for x in u[k] if x not in set(e[k])][:24]}")
    f = Path(out) / "ready.json" if out else READY; f.parent.mkdir(parents=True, exist_ok=True)
    f.write_text(json.dumps(ready, ensure_ascii=False, indent=1, sort_keys=True) + "\n", encoding="utf-8")
    if phrase and bad: return 1
    print("необычное в разметке:", dict(odd.most_common(40)))
    return 1 if bad and (not out or "ru/cc" in books or "ru/sb" in books) else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))


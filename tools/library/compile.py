#!/usr/bin/env python3
"""Книги Шрилы Прабхупады: из собранных страниц (R2, library/raw/) в текст для чтения (R2, library/text/) и оглавления для сайта.

Текст не меняется ни в одной букве: снимается только разметка страницы, остаются абзацы, стихи, курсив и жирный.
Оглавления (имена глав, номера стихов, размеры, без текста книг) ложатся в apps/web/src/dhama/books/data/<книга>.<язык>.json.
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
DATA = REPO / "apps/web/src/dhama/books/data"
RAW, TEXT = "library/raw/", "library/text/"
VERSE_CUT, PROSE_CUT, SHARD = 40_000, 80_000, 70_000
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

    def verse_blocks(self, n):
        out, got = [["n", n]], set()
        for e in self.verse:
            name = next(c[3:] for c in e["class"] if c.startswith("av-"))
            label = e.find("h2", recursive=False)
            if label: label.decompose()
            if name in AREA:
                k = AREA[name]
                for b in blocks(e):
                    s = b[1] if k == "w" else tidy(re.sub(r"</?i>", "", b[1])) if k in "ds" else b[1]
                    if k == "r" and re.fullmatch(r"<b>(?:(?!</?b>).)*</b>", s): s = s[3:-4]      # перевод в издании набран жирным целиком: это вид, а не выделение
                    out.append([k, s]); got.add(k)
            elif name == "purport": out += blocks(e, 1); got.add("k")
            else: odd["часть стиха " + name] += 1; out += blocks(e, 1)
        return out, got


# ── книга ────────────────────────────────────────────────────────────────────
def token_plain(s):
    s = s.lower().replace("ё", "е")
    return "".join(c for c in unicodedata.normalize("NFD", s.replace("й", "\u0001")) if not unicodedata.combining(c)).replace("\u0001", "й")


def compile_book(st, root):
    lang, book = root.split("/"); have = st.list(root)
    if root not in have: print(f"::error::{root}: книга не собрана"); return None
    with ThreadPoolExecutor(24) as ex: raw = dict(zip(sorted(have), ex.map(st.get, sorted(have))))
    lost, notes, layers = [], [], Counter()
    page = lambda p: Page(p, raw.pop(p)) if p in raw else lost.append(p)
    top = page(root); groups, chapters = [], []
    cid = lambda p: ".".join(p.split("/")[2:])

    def chapter(p, k, t, bl, vs=None): chapters.append({"id": cid(p), "k": k, "t": t, "b": bl, **({"v": vs} if vs else {})})

    def verse(pg, label=""):
        n = pg.path.split("/")[-1]; bl, got = pg.verse_blocks(n)
        layers.update(got)
        if "r" not in got: notes.append(f"{cid(pg.path)}: нет перевода")
        return n, bl

    def node(pg, label):
        kids = [(p, l) for p, l in pg.kids]
        if not kids: chapter(pg.path, pg.kick, pg.title or label, pg.intro); return
        first = [q for q in (page(p) for p, _ in kids) if q]; by = {q.path: q for q in first}
        if first and all(q.verse for q in first) and pg.path != root:      # глава из стихов
            bl, vs = list(pg.intro), []
            for p, _ in kids:
                if p in by: n, b = verse(by[p]); vs.append(n); bl += b
            chapter(pg.path, pg.kick, pg.title or label, bl, vs); return
        if pg.path != root: groups.append({"id": cid(pg.path), "t": pg.title or label, "k": pg.kick, "from": len(chapters)})
        if pg.intro: chapter(pg.path + "/0" if pg.path != root else root + "/title", "", pg.title, pg.intro)
        for p, l in kids:
            q = by.get(p)
            if not q: continue
            if q.verse: n, b = verse(q); chapter(p, "", l, b, [n])
            else: node(q, l)
    node(top, "")
    # стихи идут подряд?
    for c in chapters:
        vs = c.get("v") or []; last = 0
        if len(vs) < 2: continue
        for v in vs:
            m = re.fullmatch(r"(\d+)(?:-(\d+))?", v)
            if not m: notes.append(f"{c['id']}.{v}: номер не разобран"); continue
            if int(m[1]) != last + 1: notes.append(f"{c['id']}: после {last} идёт {v}")
            last = int(m[2] or m[1])
    empty = [c["id"] for c in chapters if not c["b"]]
    # куски: стих и абзац не режутся
    chunks, words = [], 0; vocab = defaultdict(list)
    for c in chapters:
        c["s"] = []; cur, b0, size = [], 0, 0
        cut = VERSE_CUT if c.get("v") and len(c["v"]) > 1 else PROSE_CUT
        def flush(end):
            nonlocal cur, b0, size
            if cur: c["s"].append([len(chunks), b0, len(cur), size]); chunks.append({"c": c["id"], "o": b0, "b": cur})
            cur, b0, size = [], end, 0
        for j, b in enumerate(c["b"]):
            n = len(bare(b[1]).replace("\n", ""))
            if size > cut and (b[0] == "n" or (cut == PROSE_CUT and (b[0] == "h" or size > cut * 1.3))): flush(j)
            cur.append(b); size += n; words += len(bare(b[1]).split()) if b[0] != "n" else 0
        if c["s"] and size < cut * .3:      # короткий хвост остаётся с предыдущим куском
            q = c["s"][-1]; q[2] += len(cur); q[3] += size; chunks[-1]["b"] += cur; cur = []
        flush(len(c["b"]))
    for i, ch in enumerate(chunks):
        seen = set()
        for b in ch["b"]:
            if b[0] in "dn": continue
            seen.update(w for w in re.findall(r"[^\W_]+", token_plain(bare(b[1]))) if len(w) > 1)
        for w in seen: vocab[w].append(i)
    shards, starts, cur, size = [], [], {}, 0
    for w in sorted(vocab):
        ids = vocab[w]; ids = [ids[0]] + [b - a for a, b in zip(ids, ids[1:])]; n = len(w) + 4 + sum(len(str(x)) + 1 for x in ids)
        if cur and size + n > SHARD: shards.append(cur); cur, size = {}, 0
        if not cur: starts.append(w)
        cur[w] = ids; size += n
    if cur: shards.append(cur)
    rev = hashlib.sha256(json.dumps(chunks, ensure_ascii=False).encode()).hexdigest()[:10]
    where = f"{book}/{lang}/{rev}/"
    with ThreadPoolExecutor(24) as ex: list(ex.map(lambda x: st.put(where + x[0], x[1]), [(f"{i}.json", c) for i, c in enumerate(chunks)] + [(f"x{i}.json", s) for i, s in enumerate(shards)]))
    man = {"id": book, "lang": lang, "rev": rev, "title": top.title, "chars": sum(s[3] for c in chapters for s in c["s"]), "words": words, "verses": sum(len(c.get("v") or []) for c in chapters), "layers": "".join(k for k in "dswrk" if layers[k]), "groups": groups, "x": starts,
           "ch": [{k: c[k] for k in ("id", "k", "t", "v", "s") if c.get(k)} for c in chapters]}
    kinds = Counter(b[0] + ("k" if len(b) > 2 else "") for c in chunks for b in c["b"])
    print(f"::notice::{root}: глав {len(chapters)}, разделов {len(groups)}, стихов {man['verses']}, слов {words}, кусков {len(chunks)}, указателей {len(shards)}, слои {dict(layers)}, блоки {dict(kinds)}")
    print(f"  лишние страницы вне оглавления: {len(raw)} {sorted(raw)[:8]}")
    if lost: print(f"::warning::{root}: в оглавлении есть, а страницы нет: {len(lost)} {lost[:12]}")
    if empty: print(f"::warning::{root}: пустые главы {empty[:20]}")
    if notes: print(f"::warning::{root}: {len(notes)} замечаний: " + "; ".join(notes[:60]))
    man["bad"] = len(lost) + len(empty)
    return man


def main(a):
    src = a[a.index("--dir") + 1] if "--dir" in a else None; out = a[a.index("--out") + 1] if "--out" in a else None
    books = [x for i, x in enumerate(a) if not x.startswith("--") and (i == 0 or a[i - 1] not in ("--dir", "--out"))]
    st = Store(src, out)
    if "--mask" in a:
        x = lambda s: re.sub(r"[^\W\d_]", "x", re.sub(r"(<[^>]+>)|([^<]+)", lambda m: m[1] or m[2], s)) if "<" not in s else "".join(t if t.startswith("<") else re.sub(r"[^\W\d_]", "x", t) for t in re.split(r"(<[^>]+>)", s))
        for p in books:
            pg = Page(p, st.get(p)); bl = pg.verse_blocks(p.split("/")[-1])[0] if pg.verse else pg.intro
            print("==", p, "|", pg.kick, "|", pg.title, "| страниц ниже:", len(pg.kids), pg.kids[:2])
            for b in bl[:14]: print("  ", b[0], *b[2:], x(b[1])[:260])
        print(dict(odd)); return 0
    data = Path(out) if out else DATA; data.mkdir(parents=True, exist_ok=True); bad = 0
    for r in books:
        m = compile_book(st, r)
        if not m: bad += 1; continue
        if m.pop("bad"): bad += 1; print(f"::warning::{r}: не полна, оглавление не записано"); continue
        (data / f"{m['id']}.{m['lang']}.json").write_text(json.dumps(m, ensure_ascii=False, separators=(",", ":")) + "\n", encoding="utf-8")
    # два языка рядом
    for f in sorted(data.glob("*.en.json")):
        r = f.with_name(f.name.replace(".en.", ".ru."))
        if not r.exists(): continue
        e, u = json.loads(f.read_text()), json.loads(r.read_text()); ids = lambda m: [c["id"] for c in m["ch"]]
        vs = lambda m: {f"{c['id']}.{v}" for c in m["ch"] for v in c.get("v", [])}
        d = [x for x in ids(e) if x not in ids(u)], [x for x in ids(u) if x not in ids(e)], sorted(vs(e) ^ vs(u))
        print(f"{e['id']}: главы только по-английски {d[0][:20]}, только по-русски {d[1][:20]}, стихи расходятся {len(d[2])} {d[2][:14]}")
    print("необычное в разметке:", dict(odd.most_common(40)))
    return 1 if bad and not out else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))

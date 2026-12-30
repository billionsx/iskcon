#!/usr/bin/env python3
"""Файлы книги dāsa «GAURANGA!» для скачивания: EPUB 3 и PDF из apps/web/src/dhama/book: русские из book.json, остальные из book.<язык>.json.

Текст берётся слово в слово. Запуск: pip install weasyprint pillow; python3 tools/dhama/book_files.py <ru|en|hi|bn> <обложка.png>
Кладёт в apps/web/public/gauranga-book (остальные языки в en/, hi/, bn/): GAURANGA.epub, GAURANGA.pdf, обложку для сайта и files.json с числом страниц.
На английской обложке та же картина и то же место подзаголовка, набранного шрифтом Whisper (Google Fonts, лицензия OFL); на хинди Kalam, на бенгали Atma (там же, OFL).

Хинди и бенгали в PDF набирает Chrome: weasyprint не берёт сюда индийские буквы. Нужны playwright-core и шрифты Tiro (OFL):
  npm i playwright-core @fontsource/tiro-devanagari-hindi @fontsource/tiro-bangla; pip install pypdf
  MODULES=<папка node_modules со шрифтами> PLAYWRIGHT=<папка node_modules с playwright-core> CHROME=<файл Chrome>
"""
import html, io, json, os, re, subprocess, sys, tempfile, uuid, zipfile
from pathlib import Path

REPO = Path(__file__).resolve().parents[2]
WEB = REPO / "apps/web"
L = sys.argv[1] if sys.argv[1:2] and sys.argv[1] in ("en", "hi", "bn") else "ru"
EN, INDIC = L == "en", L in ("hi", "bn")
LANG = "en-US" if EN else L
OUT = WEB / "public/gauranga-book" / ("" if L == "ru" else L)
B = json.loads((WEB / f"src/dhama/book/book{'' if L == 'ru' else '.' + L}.json").read_text())
W = dict(zip(("cover", "toc", "imprint", "start"), {"en": ("Cover", "Contents", "Edition", "Beginning"), "ru": ("Обложка", "Содержание", "Издание", "Начало"), "hi": ("आवरण", "विषय-सूची", "संस्करण", "आरम्भ"), "bn": ("প্রচ্ছদ", "সূচিপত্র", "সংস্করণ", "শুরু")}[L]))
FONTS = WEB / "fonts"
FULL = f"{B['title']} {B['subtitle']}"
STAMP = "2026-12-29T00:00:00Z"

def glue(s):
    """Русский набор: тире не начинает строку, предлог из одной буквы её не кончает. Меняется только вид пробела."""
    if L != "ru": return s
    s = re.sub(r" (?=[—–])", "\u00a0", s)
    for _ in range(2): s = re.sub(r"(^|[\s(«])([авикосуя]) ", "\\1\\2\u00a0", s, flags=re.I)
    return s


# Санскритские имена в английском тексте не переносятся: словарь делит их неверно.
names = (lambda s: re.sub(r"[\w’-]*[āīūṛṝḷēōṃṁḥṅñṇṭḍśṣĀĪŪṚṬḌṆŚṢ][\w’-]*", r'<span class="nm">\g<0></span>', s)) if L != "ru" else (lambda s: s)
own = lambda s: names(html.escape(glue(s), quote=False)).replace("\x02", "<em>").replace("\x03", "</em>")
bare = lambda s: re.sub("[\x02\x03]", "", s)


def body(c):
    r = [f"<h2>{own(c['title'])}</h2>"]
    first = True
    for b in c["text"]:
        if b[0] == "gap":
            r.append('<hr class="gap"/>'); first = True; continue
        cls = "v" if b[0] == "i" else ("f" if first else "")
        r.append(f"<p{f' class={chr(34)}{cls}{chr(34)}' if cls else ''}>{own(b[1])}</p>"); first = False
    return "\n".join(r)


def part(p):
    return f'<div class="part"><p class="nth">{own(p["title"])}</p><h1>{own(p["name"])}</h1><blockquote><p>{own(p["epigraph"])}</p><p class="by">{own(p["by"])}</p></blockquote></div>'


FRONT = "".join(f"<p>{own(x)}</p>" for x in B["front"])
AFTER = "".join(f"<p>{own(x)}</p>" for x in [*B["after"]["text"], B["after"]["about"], B["after"]["thanks"]]) + f'<p class="wish">{own(B["after"]["wish"])}</p>'
FIRST = {"en": "First edition, in Russian: Tochka, Kharkiv", "hi": "पहला संस्करण, रूसी में: Tochka, ख़ारकीव", "bn": "প্রথম সংস্করণ, রুশ ভাষায়: Tochka, খারকিভ"}
IMPRINT = f"<p>{B['title']}<br/>{B['subtitle']}</p><p>{B['author']}</p><p>{FIRST[L]}, {B['year']}<br/>ISBN 978-966-8669-74-3</p><p>mahabhava.com{'' if EN else '/' + L}/gauranga-book</p>" if L != "ru" else f"<p>{B['title']}<br/>{B['subtitle']}</p><p>{B['author']}</p><p>Текст печатного издания: «Точка», Харьков, {B['year']}<br/>ISBN {B['isbn']}</p><p>Редактор Ольга Герасимова<br/>Технический редактор Борис Прядкин<br/>Корректор Татьяна Утешинская</p><p>mahabhava.com/gauranga-book</p>"


# ── обложка ──────────────────────────────────────────────────────────────────
def covers(src):
    from PIL import Image
    im = Image.open(src).convert("RGB")
    im = im.point(lambda v: 255 if v >= 250 else v)   # поле вокруг картины было чуть серее обложки
    for w in (480, 960, 1462):
        im.resize((w, round(im.height * w / im.width)), Image.LANCZOS).save(OUT / f"cover-{w}.webp", quality=88, method=6)
    b = io.BytesIO(); im.save(b, "JPEG", quality=90, optimize=True, progressive=False)
    share = Image.new("RGB", (1200, 630), (0, 0, 0)); h = 560; c = im.resize((round(im.width * h / im.height), h), Image.LANCZOS)
    share.paste(c, ((1200 - c.width) // 2, 35)); share.save(OUT / "share.jpg", quality=88, optimize=True)
    return b.getvalue(), im.size


# ── EPUB ─────────────────────────────────────────────────────────────────────
ECSS = """html { font-size: 100%; }
body { margin: 0; padding: 0; line-height: 1.5; -webkit-hyphens: auto; -epub-hyphens: auto; hyphens: auto; }
h1, h2 { font-weight: bold; text-align: left; line-height: 1.2; -webkit-hyphens: none; -epub-hyphens: none; hyphens: none; page-break-after: avoid; break-after: avoid; }
h2 { font-size: 1.45em; margin: 1.6em 0 1.1em; }
p { margin: 0; text-indent: 1.5em; widows: 2; orphans: 2; }
p.f { text-indent: 0; }
p.v { text-indent: 0; text-align: center; margin: 0; }
hr.gap { border: 0; height: 1.5em; margin: 0; }
.part, .front, .after, .imprint { text-align: center; }
.part p, .front p, .after p, .imprint p { text-align: center; text-indent: 0; }
.part { margin-top: 18%; }
.part h1 { text-align: center; font-size: 1.9em; margin: 0.35em 0 1.4em; }
.part .nth { font-size: 1em; }
.part blockquote { margin: 0 6%; font-style: italic; }
.part .by { margin-top: 1em; font-style: normal; }
.front { margin-top: 30%; }
.front p + p { margin-top: 2em; font-style: italic; }
.after { margin-top: 12%; }
.after p + p { margin-top: 1.3em; }
.after .wish { font-style: italic; font-size: 1.2em; }
.imprint { margin-top: 20%; font-size: 0.85em; }
.imprint p + p { margin-top: 1.4em; }
{NM}.cover { margin: 0; padding: 0; text-align: center; }
.cover img { max-width: 100%; max-height: 100%; }
nav ol { list-style: none; padding-left: 0; } nav ol ol { padding-left: 1.2em; } nav li { margin: 0.4em 0; } nav a { text-decoration: none; color: inherit; }
"""


# индийское письмо: строка выше, без курсива и переноса слов
INDIC_CSS = "body { line-height: 1.75; -webkit-hyphens: none; -epub-hyphens: none; hyphens: none; }\nh1, h2 { line-height: 1.4; }\n.part blockquote, .front p + p, .after .wish, em { font-style: normal; }\n"


def xhtml(title, inner, kind="bodymatter"):
    return f'<?xml version="1.0" encoding="UTF-8"?>\n<!DOCTYPE html>\n<html xmlns="http://www.w3.org/1999/xhtml" xmlns:epub="http://www.idpf.org/2007/ops" lang="{LANG}" xml:lang="{LANG}">\n<head><meta charset="UTF-8"/><title>{html.escape(bare(title))}</title><link rel="stylesheet" type="text/css" href="style.css"/></head>\n<body epub:type="{kind}">\n{inner}\n</body>\n</html>\n'


def epub(jpg, size):
    docs = [("cover", W["cover"], xhtml(B["title"], f'<div class="cover"><img src="cover.jpg" alt="GAURANGA. {B["subtitle"]}"/></div>', "cover")),
            ("front", B["title"], xhtml(B["title"], f'<div class="front">{FRONT}</div>', "frontmatter"))]
    toc = []
    for i, p in enumerate(B["parts"], 1):
        docs.append((f"p{i}", p["name"], xhtml(p["name"], f'<section epub:type="part">{part(p)}</section>')))
        kids = []
        for c in p["chapters"]:
            docs.append((f"c{c['n']:02d}", bare(c["title"]), xhtml(c["title"], f'<section epub:type="chapter">\n{body(c)}\n</section>'))); kids.append((f"c{c['n']:02d}", bare(c["title"])))
        toc.append((f"p{i}", p["name"], kids))
    docs += [("after", B["after"]["wish"], xhtml(B["after"]["wish"], f'<div class="after">{AFTER}</div>', "backmatter")), ("imprint", W["imprint"], xhtml(W["imprint"], f'<div class="imprint">{IMPRINT}</div>', "backmatter"))]
    e = html.escape
    nav = xhtml(W["toc"], f'<nav epub:type="toc" id="toc"><h1>{W["toc"]}</h1><ol>' + "".join(f'<li><a href="{a}.xhtml">{e(t)}</a><ol>' + "".join(f'<li><a href="{x}.xhtml">{e(y)}</a></li>' for x, y in ks) + "</ol></li>" for a, t, ks in toc) + f'</ol></nav><nav epub:type="landmarks" hidden="hidden"><ol><li><a epub:type="cover" href="cover.xhtml">{W["cover"]}</a></li><li><a epub:type="toc" href="nav.xhtml">{W["toc"]}</a></li><li><a epub:type="bodymatter" href="p1.xhtml">{W["start"]}</a></li></ol></nav>', "frontmatter")
    n = [0]
    def pt(a, t, ks=()):
        n[0] += 1; k = n[0]
        return f'<navPoint id="n{k}" playOrder="{k}"><navLabel><text>{e(t)}</text></navLabel><content src="{a}.xhtml"/>' + "".join(pt(x, y) for x, y in ks) + "</navPoint>"
    uid = f"urn:uuid:{uuid.uuid5(uuid.NAMESPACE_URL, 'https://mahabhava.com' + ('' if EN else '/' + L) + '/gauranga-book')}" if L != "ru" else "urn:isbn:" + B["isbn"].replace("-", "")
    ncx = f'<?xml version="1.0" encoding="UTF-8"?>\n<ncx xmlns="http://www.daisy.org/z3986/2005/ncx/" version="2005-1" xml:lang="{LANG}"><head><meta name="dtb:uid" content="{uid}"/><meta name="dtb:depth" content="2"/><meta name="dtb:totalPageCount" content="0"/><meta name="dtb:maxPageNumber" content="0"/></head><docTitle><text>{e(FULL)}</text></docTitle><navMap>{"".join(pt(*x) for x in toc)}</navMap></ncx>'
    opf = f'''<?xml version="1.0" encoding="UTF-8"?>
<package xmlns="http://www.idpf.org/2007/opf" version="3.0" unique-identifier="uid" xml:lang="{LANG}" prefix="ibooks: http://vocabulary.itunes.apple.com/rdf/ibooks/vocabulary-extensions-1.0/">
<metadata xmlns:dc="http://purl.org/dc/elements/1.1/">
<dc:identifier id="uid">{uid}</dc:identifier>
<dc:title id="t1">{e(FULL)}</dc:title><meta refines="#t1" property="title-type">main</meta>
<dc:creator id="a1">{e(B["author"])}</dc:creator><meta refines="#a1" property="role" scheme="marc:relators">aut</meta>
<dc:language>{LANG}</dc:language>{"<dc:date>2026</dc:date>" if L != "ru" else f"<dc:date>{B['year']}</dc:date><dc:publisher>Точка</dc:publisher>"}
<dc:description>{e(bare(B["parts"][0]["chapters"][0]["text"][-1][1]) if len(B["parts"][0]["chapters"][0]["text"][-1][1]) < 200 else B["subtitle"])}</dc:description>
<meta property="dcterms:modified">{STAMP}</meta><meta property="ibooks:specified-fonts">false</meta><meta name="cover" content="cover-image"/>
</metadata>
<manifest>
<item id="nav" href="nav.xhtml" media-type="application/xhtml+xml" properties="nav"/><item id="ncx" href="toc.ncx" media-type="application/x-dtbncx+xml"/><item id="css" href="style.css" media-type="text/css"/><item id="cover-image" href="cover.jpg" media-type="image/jpeg" properties="cover-image"/>
{"".join(f'<item id="{a}" href="{a}.xhtml" media-type="application/xhtml+xml"/>' for a, _, _ in docs)}
</manifest>
<spine toc="ncx">{"".join(f'<itemref idref="{a}"/>' + ('<itemref idref="nav"/>' if a == "front" else "") for a, _, _ in docs)}</spine>
</package>
'''
    to = OUT / "GAURANGA.epub"
    with zipfile.ZipFile(to, "w") as z:
        def put(name, data, how=zipfile.ZIP_DEFLATED):
            i = zipfile.ZipInfo(name, (2026, 12, 29, 0, 0, 0)); i.compress_type = how; i.external_attr = 0o644 << 16; z.writestr(i, data)
        put("mimetype", "application/epub+zip", zipfile.ZIP_STORED)
        put("META-INF/container.xml", '<?xml version="1.0" encoding="UTF-8"?>\n<container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container"><rootfiles><rootfile full-path="OEBPS/content.opf" media-type="application/oebps-package+xml"/></rootfiles></container>')
        put("OEBPS/content.opf", opf); put("OEBPS/nav.xhtml", nav); put("OEBPS/toc.ncx", ncx); put("OEBPS/style.css", ECSS.replace("{NM}", ".nm { -webkit-hyphens: none; -epub-hyphens: none; hyphens: none; }\n" if EN else INDIC_CSS if INDIC else "")); put("OEBPS/cover.jpg", jpg, zipfile.ZIP_STORED)
        for a, _, x in docs: put(f"OEBPS/{a}.xhtml", x)
    return to


# ── PDF: формат печатной книги, набор Gentium ────────────────────────────────
PCSS = f"""
@font-face {{ font-family: G; src: url("{(FONTS / 'GentiumBookPlus-Regular.ttf').as_uri()}"); }}
@font-face {{ font-family: G; font-style: italic; src: url("{(FONTS / 'GentiumBookPlus-Italic.ttf').as_uri()}"); }}
@font-face {{ font-family: G; font-weight: 600; src: url("{(FONTS / 'GentiumBookPlus-Bold.ttf').as_uri()}"); }}
@page {{ size: 148mm 205mm; margin: 17mm 17mm 20mm; @bottom-center {{ content: counter(page); font: 9pt G; color: #6e6e73; }} }}
@page bare {{ @bottom-center {{ content: none; }} }}
@page cover {{ margin: 0; @bottom-center {{ content: none; }} }}
html {{ font: 10.6pt/1.42 G; color: #1d1d1f; hyphens: auto; hyphenate-limit-chars: {"7 3 3" if EN else "5 2 2"}; font-variant-numeric: oldstyle-nums; }}
* {{ margin: 0; padding: 0; }}
.cover {{ page: cover; height: 205mm; break-after: page; }} .cover img {{ display: block; width: 148mm; height: 205.1mm; }}
.solo {{ page: bare; break-before: page; break-after: page; text-align: center; hyphens: none; }}
.front {{ padding-top: 62mm; }} .front p + p {{ margin-top: 9mm; font-style: italic; }}
.part {{ padding-top: 46mm; }} .part .nth {{ color: #6e6e73; }}
.part h1 {{ font-size: 24pt; line-height: 1.15; font-weight: 600; margin: 3mm 0 12mm; bookmark-level: 1; string-set: none; }}
.part blockquote {{ font-style: italic; margin: 0 6mm; }} .part .by {{ font-style: normal; margin-top: 4mm; color: #6e6e73; }}
.toc {{ page: bare; break-before: page; break-after: page; }} .toc h1 {{ font-size: 19pt; line-height: 1.2; font-weight: 600; margin-bottom: 7mm; bookmark-level: 1; }}
.toc h3 {{ font-size: 11pt; font-weight: 600; margin: 5mm 0 1.4mm; break-after: avoid; bookmark-level: none; }}
.toc a {{ display: block; color: inherit; text-decoration: none; font-size: 9.6pt; line-height: 1.4; }} .toc a::after {{ content: leader(" . ") target-counter(attr(href), page); color: #6e6e73; }}
.ch {{ break-before: page; }} h2 {{ font-size: 17pt; line-height: 1.2; font-weight: 600; hyphens: none; margin-bottom: 6mm; break-after: avoid; bookmark-level: 2; }}
.ch p {{ text-align: justify; text-indent: 1.5em; widows: 2; orphans: 2; }} .ch p.f {{ text-indent: 0; }} .ch p.v {{ text-indent: 0; text-align: center; }}
hr.gap {{ border: 0; height: 1.42em; }}
.tight p {{ line-height: 1.36; }}
{".nm { hyphens: none; } .tight h2 { margin-bottom: 4.5mm; } .tight p { line-height: 1.35; } .ch p:last-child { widows: 4; }" if EN else ""}
.after {{ padding-top: 34mm; }} .after p + p {{ margin-top: 5.5mm; }} .after .wish {{ font-style: italic; font-size: 14pt; }}
.imprint {{ padding-top: 92mm; font-size: 9pt; color: #55555a; }} .imprint p + p {{ margin-top: 4mm; }}
"""


# Главы, у которых на последнюю страницу уходили три-четыре строки: набраны чуть плотнее, и хвоста нет.
# У английской книги такие главы находит сама сборка.
TIGHT = {6, 10, 11, 16, 20, 22, 26, 59, 66}


def pdf(jpg):
    from weasyprint import HTML
    import base64
    toc = f'<div class="toc"><h1>{W["toc"]}</h1>' + "".join(f"<h3>{own(p['name'])}</h3>" + "".join(f'<a href="#c{c["n"]}">{own(c["title"])}</a>' for c in p["chapters"]) for p in B["parts"]) + "</div>"
    def render(tight):
        main = "".join(f'<div class="solo" id="p{i}">{part(p)}</div>' + "".join(f'<section class="ch{" tight" if c["n"] in tight else ""}" id="c{c["n"]}">{body(c)}</section>' for c in p["chapters"]) for i, p in enumerate(B["parts"], 1))
        return HTML(string=f'<!doctype html><html lang="{LANG}"><head><meta charset="utf-8"><title>{FULL}</title><meta name="author" content="{B["author"]}"><style>{PCSS}</style></head><body><div class="cover"><img src="data:image/jpeg;base64,{base64.b64encode(jpg).decode()}" alt="GAURANGA. {B["subtitle"]}"></div><div class="solo front">{FRONT}</div>{toc}{main}<div class="solo after" id="after">{AFTER}</div><div class="solo imprint">{IMPRINT}</div></body></html>').render()

    def spans(doc):
        """Сколько страниц занимает каждая глава."""
        at = {a: i for i, p in enumerate(doc.pages) for a in p.anchors}; n = [c["n"] for p in B["parts"] for c in p["chapters"]]; marks = sorted([at[f"c{k}"] for k in n] + [at[f"p{k}"] for k in range(1, len(B["parts"]) + 1)] + [at["after"]])
        return {k: marks[marks.index(at[f"c{k}"]) + 1] - at[f"c{k}"] for k in n}

    if EN: loose, close = spans(render(set())), spans(render(set(range(1, 86)))); tight = {k for k in loose if close[k] < loose[k]}; print("плотнее набраны главы", sorted(tight))
    q = render(tight if EN else TIGHT)
    q.write_pdf(OUT / "GAURANGA.pdf")
    return len(q.pages)


def pdf_indic(jpg):
    """Хинди и бенгали. Номера страниц в содержании: первый проход показывает, где стоит глава, второй их печатает."""
    import base64
    from pypdf import PdfReader
    fs = Path(os.environ["MODULES"]) / "@fontsource" / {"hi": "tiro-devanagari-hindi", "bn": "tiro-bangla"}[L] / "files"
    script = {"hi": "devanagari", "bn": "bengali"}[L]; face = "".join(f'@font-face {{ font-family: G; src: url(data:font/woff2;base64,{base64.b64encode((fs / f"{fs.parent.name}-{x}-400-normal.woff2").read_bytes()).decode()}); unicode-range: {r}; }}' for x, r in ((script, "U+0900-09FF, U+1CD0-1CFF, U+200C-200D, U+20B9, U+25CC, U+A830-A839, U+A8E0-A8FF"), ("latin-ext", "U+0100-02FF, U+1E00-1EFF"), ("latin", "U+0000-00FF, U+2000-200B, U+200E-206F")))
    css = face + """
@page { size: 148mm 205mm; margin: 17mm 17mm 20mm; @bottom-center { content: counter(page); font: 9pt G; color: #6e6e73; } }
@page bare { @bottom-center { content: none; } } @page cover { margin: 0; @bottom-center { content: none; } }
* { margin: 0; padding: 0; } html { font: 10.8pt/1.62 G; color: #1d1d1f; } em { font-style: normal; } h1, h2, h3 { font-weight: 400; text-wrap: balance; }
.cover { page: cover; height: 205mm; break-after: page; } .cover img { display: block; width: 148mm; height: 205mm; }
.solo { page: bare; break-before: page; break-after: page; text-align: center; text-wrap: pretty; }
.front { padding-top: 62mm; } .front p + p { margin-top: 9mm; }
.part { padding-top: 44mm; } .part .nth { color: #6e6e73; } .part h1 { font-size: 25pt; line-height: 1.35; margin: 2mm 0 11mm; } .part blockquote { margin: 0 6mm; } .part .by { margin-top: 4mm; color: #6e6e73; }
.toc { page: bare; break-before: page; break-after: page; } .toc h1 { font-size: 20pt; line-height: 1.4; margin-bottom: 6mm; } .toc h3 { font-size: 12.5pt; margin: 5mm 0 1.4mm; break-after: avoid; }
.toc h3 a { color: inherit; text-decoration: none; } .toc > a { display: flex; align-items: baseline; gap: 2mm; color: inherit; text-decoration: none; font-size: 9.6pt; line-height: 1.44; } .toc > a i { flex: 1; border-bottom: .4pt dotted #a1a1a6; } .toc > a b { font-weight: 400; color: #6e6e73; }
.ch { break-before: page; } h2 { font-size: 18pt; line-height: 1.4; margin-bottom: 6mm; break-after: avoid; }
.ch p { text-align: justify; text-indent: 1.5em; widows: 2; orphans: 2; } .ch p.f { text-indent: 0; } .ch p.v { text-indent: 0; text-align: center; text-wrap: balance; } hr.gap { border: 0; height: 1.62em; }
.tight p { line-height: 1.54; } .tight h2 { margin-bottom: 4.5mm; }
.after { padding-top: 30mm; } .after p + p { margin-top: 5.5mm; } .after .wish { font-size: 15pt; } .imprint { padding-top: 92mm; font-size: 9pt; color: #55555a; } .imprint p + p { margin-top: 4mm; }
"""
    ids = [f"p{i}" for i in range(1, len(B["parts"]) + 1)] + [f"c{c['n']}" for p in B["parts"] for c in p["chapters"]] + ["after"]
    def render(tight, nums, to):
        toc = f'<div class="toc"><h1>{W["toc"]}</h1>' + "".join(f"<h3><a href=\"#p{i}\">{own(p['name'])}</a></h3>" + "".join(f'<a href="#c{c["n"]}"><span>{own(c["title"])}</span><i></i><b>{nums.get(f"c{c['n']}", 100)}</b></a>' for c in p["chapters"]) for i, p in enumerate(B["parts"], 1)) + "</div>"
        main = "".join(f'<div class="solo" id="p{i}">{part(p)}</div>' + "".join(f'<section class="ch{" tight" if c["n"] in tight else ""}" id="c{c["n"]}">{body(c)}</section>' for c in p["chapters"]) for i, p in enumerate(B["parts"], 1))
        page = f'<!doctype html><html lang="{LANG}"><head><meta charset="utf-8"><title>{FULL}</title><meta name="author" content="{B["author"]}"><style>{css}</style></head><body><div class="cover"><img src="data:image/jpeg;base64,{base64.b64encode(jpg).decode()}" alt="GAURANGA. {B["subtitle"]}"></div><div class="solo front">{FRONT}</div>{toc}{main}<div class="solo after" id="after">{AFTER}</div><div class="solo imprint">{IMPRINT}</div></body></html>'
        with tempfile.NamedTemporaryFile("w", suffix=".html", delete=False) as f: f.write(page)
        subprocess.run(["node", str(REPO / "tools/dhama/book_pdf.mjs"), f.name, str(to)], check=True); os.unlink(f.name)
        r = PdfReader(to); return r, {k.lstrip("/"): r.get_destination_page_number(v) + 1 for k, v in r.named_destinations.items()} | {"after": len(r.pages) - 1}   # после глав только слово на прощание и выходные данные
    order = lambda at: {x: min(at[y] for y in ids if at[y] > at[x]) - at[x] for x in ids if x[0] == "c"}
    with tempfile.TemporaryDirectory() as d:
        _, a = render(set(), {}, Path(d) / "a.pdf"); _, b = render(set(range(1, 86)), {}, Path(d) / "b.pdf"); loose, close = order(a), order(b)
        tight = {int(k[1:]) for k in loose if close[k] < loose[k]}; print("плотнее набраны главы", sorted(tight)); _, nums = render(tight, {}, Path(d) / "c.pdf")
    r, at = render(tight, nums, OUT / "GAURANGA.pdf"); assert at == nums, "номера страниц в содержании разошлись"
    return len(r.pages)


if __name__ == "__main__":
    OUT.mkdir(parents=True, exist_ok=True)
    jpg, size = covers(sys.argv[-1]); epub(jpg, size); n = (pdf_indic if INDIC else pdf)(jpg)
    (OUT / "files.json").write_text(json.dumps({"pages": n}) + "\n")
    print(n, *[f"{f.name} {f.stat().st_size}" for f in sorted(OUT.iterdir())], sep="\n")

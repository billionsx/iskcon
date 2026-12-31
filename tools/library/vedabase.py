#!/usr/bin/env python3
"""Книги Шрилы Прабхупады с vedabase.io: страницы как есть, в закрытую часть своего хранилища (R2, library/raw/).

Разрешение подтвердил владелец 29.12.2026, письменное подтверждение ожидается (docs/library/RIGHTS.md).
Правила сайта соблюдаются: robots.txt читается при каждом запуске, между страницами 10 секунд, один поток,
программа называет себя программой. Отказ (401, 403, 429, 451) останавливает сбор, обходить его нельзя.
Уже собранная страница второй раз не запрашивается, поэтому запуск продолжает предыдущий.

  python tools/library/vedabase.py en/noi en/iso ru/noi        собрать книги
  python tools/library/vedabase.py ru/sb@2                    только оглавления: два шага вниз от страницы книги
  python tools/library/vedabase.py covers/en covers/ru        обложки изданий со страницы библиотеки
  python tools/library/vedabase.py --look en/noi/1 …           показать устройство страниц без текста
"""
import gzip, json, os, re, sys, time, urllib.error, urllib.parse, urllib.request, urllib.robotparser
from pathlib import Path
from bs4 import BeautifulSoup

SITE, UA, PREFIX = "https://vedabase.io", "BookLibraryReader/1.0 (automated; follows robots.txt)", "library/raw/"
STOP = {401, 403, 407, 429, 451}
BUDGET = float(os.environ.get("MINUTES") or 330) * 60
T0 = time.time()


class Refused(Exception):
    pass


class Site:
    def __init__(self):
        self.last, self.robots = 0.0, urllib.robotparser.RobotFileParser()
        self.robots.parse(self.fetch(SITE + "/robots.txt").splitlines())
        self.delay = max(10.0, float(self.robots.crawl_delay(UA) or 0))
        # правила вида /*/search/* стандартный разбор не понимает, проверяем сами
        print(f"::notice::robots.txt прочитан, пауза {self.delay:.0f} с", flush=True)

    def fetch(self, url, raw=False):
        err = ""
        for k in range(3):
            wait = getattr(self, "delay", 10.0) - (time.time() - self.last)
            if wait > 0: time.sleep(wait)
            self.last = time.time()
            try:
                with urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": UA, "Accept": "image/*" if raw else "text/html,text/plain"}), timeout=60) as r:
                    b = r.read(); return b if raw else b.decode("utf-8", "replace")
            except urllib.error.HTTPError as e:
                if e.code in STOP: raise Refused(f"{e.code} {url}")
                if e.code == 404: return ""
                err = str(e.code)
            except Exception as e:  # noqa: BLE001
                err = str(e)[:120]
            time.sleep(30 * (k + 1))
        print(f"::warning::не открылось: {url} {err}", flush=True)
        return None

    def page(self, path):
        url = f"{SITE}/{path.split('/')[0]}/library/{'/'.join(path.split('/')[1:])}/"
        if not self.robots.can_fetch(UA, url) or re.search(r"/(accounts|user|side-by-side|search|paragraph-tool|advanced-view)(/|$)", url): raise Refused("robots.txt " + url)
        return self.fetch(url)


def keep(s3, **kw):
    """Запись в хранилище: его минутный сбой (30.12.2026) не должен останавливать сбор на полпути."""
    for k in range(8):
        try: return s3.put_object(**kw)
        except Exception as e:  # noqa: BLE001
            if k == 7: raise
            print(f"::warning::хранилище не приняло {kw['Key']}: {str(e)[:120]}", flush=True); time.sleep(20 * (k + 1))


def body(html):
    s = BeautifulSoup(html, "lxml"); m = s.find("main") or s.find(id="content") or s.body
    for t in m.find_all(["script", "style", "svg", "noscript"]): t.decompose()
    return m


def kids(html, path):
    """Страницы книги ниже этой, в порядке ссылок."""
    lang, rest = path.split("/", 1); out = []
    for a in body(html).find_all("a", href=True):
        m = re.fullmatch(rf"(?:{SITE})?/{lang}/library/({re.escape(rest)}/[^?#]+?)/?", a["href"])
        if m and "advanced-view" not in m[1]:
            p = f"{lang}/{m[1]}"
            if p not in out: out.append(p)
    return out


def look(html):
    """Скелет: теги и классы, у текста только длина и первые 24 знака."""
    rows = []
    def go(e, d):
        for c in e.children:
            if isinstance(c, str):
                t = c.strip()
                if t: rows.append("  " * d + f"«{t[:24]}» {len(t)}")
            elif c.name:
                a = " ".join(f"{k}={' '.join(v) if isinstance(v, list) else v}"[:120] for k, v in c.attrs.items() if k in ("class", "id", "href", "src", "alt"))
                rows.append("  " * d + f"<{c.name} {a}>"); go(c, d + 1)
    go(body(html), 0)
    return "\n".join(rows[:400])


def covers(site, s3, bucket, lang):
    """Обложки изданий: картинки, которые сайт показывает рядом с книгами на странице библиотеки."""
    url = f"{SITE}/{lang}/library/"; n = 0; page = site.fetch(url)
    for img in BeautifulSoup(page or "", "lxml").select('a[href*="/library/"] img[src*="media%2Fimages"], a[href*="/library/"] img[src*="media/images"]'):
        book = re.search(r"/library/([^/]+)/", img.find_parent("a")["href"])[1]; key = f"{PREFIX}covers/{lang}/{book}.jpg"
        src = urllib.parse.urljoin(url, img["src"])
        if s3.list_objects_v2(Bucket=bucket, Prefix=key).get("KeyCount"): continue
        if not src.startswith(SITE + "/") or not site.robots.can_fetch(UA, src): print("::warning::обложка вне правил сайта", src); continue
        b = site.fetch(src, raw=True)
        if b: keep(s3, Bucket=bucket, Key=key, Body=b, ContentType="image/jpeg"); n += 1
    return n


def main(args):
    site = Site()
    if args[0] == "--look":
        out = Path("out"); out.mkdir(exist_ok=True)
        for p in args[1:]:
            h = site.page(p); (out / (p.replace("/", "_") + ".txt")).write_text(look(h) if h else str(h), encoding="utf-8"); print(p, len(h or ""), flush=True)
        return 0
    sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "dhama"))
    import visits_media as vm
    s3, have, tok = vm.s3(), set(), None
    while True:
        r = s3.list_objects_v2(Bucket=vm.BUCKET, Prefix=PREFIX, **({"ContinuationToken": tok} if tok else {}))
        have |= {o["Key"][len(PREFIX):-8] for o in r.get("Contents", [])}
        if not r.get("IsTruncated"): break
        tok = r["NextContinuationToken"]
    print(f"::notice::уже собрано страниц: {len(have)}", flush=True)
    new, lost, state = 0, [], {}
    try:
        for root in args:
            if root.startswith("covers/"):
                n = covers(site, s3, vm.BUCKET, root[7:]); new += n; state[root] = n; print(f"::notice::{root}: новых обложек {n}", flush=True); continue
            root, _, deep = root.partition("@"); deep = root.count("/") + int(deep) if deep else 99
            todo, seen, n = [root], {root}, 0
            while todo:
                if time.time() - T0 > BUDGET: raise TimeoutError
                p = todo.pop(0); key = PREFIX + p + ".html.gz"
                if p in have: html = gzip.decompress(s3.get_object(Bucket=vm.BUCKET, Key=key)["Body"].read()).decode()
                else:
                    raw = site.page(p)
                    if not raw: lost.append(p); continue
                    html = f"<html><body>{body(raw)}</body></html>"
                    keep(s3, Bucket=vm.BUCKET, Key=key, Body=gzip.compress(html.encode()), ContentType="application/gzip"); have.add(p); new += 1
                n += 1; more = [k for k in kids(html, p) if k not in seen and k.count("/") <= deep]; seen.update(more); todo = more + todo
                if new and new % 50 == 0 and p in have: print(f"{p}: новых {new}, в очереди {len(todo)}", flush=True)
            state[root] = n; print(f"::notice::{root}: страниц {n}", flush=True)
        left = 0
    except TimeoutError: left = 1
    except Refused as e:
        print(f"::error::сайт отказал, сбор остановлен: {e}", flush=True); return 1
    for p in lost: print(f"::warning::страницы нет: {p}", flush=True)
    if os.environ.get("GITHUB_OUTPUT"): open(os.environ["GITHUB_OUTPUT"], "a").write(f"left={left}\nnew={new}\n")
    print(json.dumps({"готово": state, "новых": new, "осталось": bool(left), "нет": lost[:40]}, ensure_ascii=False), flush=True)
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))

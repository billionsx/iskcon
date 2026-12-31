"""Английские издания для английской версии презентации: точные тексты стихов по ссылкам страницы.

Запуск на GitHub: python tools/dhama/en_sources.py адреса.txt папка. Каждая строка — путь в vedabase.io/en/library/.
Кладёт перевод и комментарий в out/<путь>.txt и живую страницу Дхамы в out/live.json. Ничего не публикует."""
if __package__:
    from .source_http import read_source
else:
    from source_http import read_source

import json, re, sys, time, urllib.request
from pathlib import Path
UA = {"User-Agent": "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124 Safari/537.36"}
def get(u):
    for k in range(3):
        try:
            return read_source(urllib.request.Request(u, headers=UA), timeout=60, operation="Проверка текста").decode("utf-8", "replace")
        except Exception as e: err = str(e)[:80]; time.sleep(2 + 3 * k)
    return "ОШИБКА " + err
out = Path(sys.argv[2]); out.mkdir(parents=True, exist_ok=True)
(out / "live.json").write_text(get("https://mahabhava.com/api/content/detail?slug=-mahabhava"), encoding="utf-8")
from bs4 import BeautifulSoup
from urllib.parse import urljoin
pages = {}
def hop(url, want):
    """Ссылка на странице, у которой такой текст; «2#Chapter 15» — вторая по счёту."""
    n, w = (want.split("#", 1) + [""])[:2] if "#" in want else ("1", want)
    if url not in pages: pages[url] = BeautifulSoup(get(url), "lxml"); time.sleep(0.3)
    hit = [a["href"] for a in pages[url].find_all("a", href=True) if re.match(re.escape(w.replace("_", " ")) + r"(?!\d)", a.get_text(" ", strip=True))]
    hit = list(dict.fromkeys(hit))
    return urljoin(url, hit[int(n) - 1]) if len(hit) >= int(n) else ""
for p in Path(sys.argv[1]).read_text().split():
    if "::" in p:   # адрес::текст ссылки::текст ссылки — книга, глава, стих
        name, (p, *way) = p, p.split("::")
        for w in way: p = hop(p, w) or p
        print(name, "→", p)
    h = get(p if p.startswith("http") else "https://vedabase.io/en/library/" + p)
    s = BeautifulSoup(h, "lxml"); main = s.find("main") or s.find(id="content") or s.body
    t = "\n".join(x for x in (y.strip() for y in main.get_text("\n").split("\n")) if x) if main else h[:200]
    (out / (re.sub(r"[^\w.-]+", "_", re.sub(r"^https?://", "", p)).strip("_")[:120] + ".txt")).write_text(t[:400000], encoding="utf-8"); print(p, len(t)); time.sleep(0.4)

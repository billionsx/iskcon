"""Английские издания для английской версии презентации: точные тексты стихов по ссылкам страницы.

Запуск на GitHub: python tools/dhama/en_sources.py адреса.txt папка. Каждая строка — путь в vedabase.io/en/library/.
Кладёт перевод и комментарий в out/<путь>.txt и живую страницу Дхамы в out/live.json. Ничего не публикует."""
import json, re, sys, time, urllib.request
from pathlib import Path
UA = {"User-Agent": "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124 Safari/537.36"}
def get(u):
    for k in range(3):
        try:
            with urllib.request.urlopen(urllib.request.Request(u, headers=UA), timeout=60) as r: return r.read().decode("utf-8", "replace")
        except Exception as e: err = str(e)[:80]; time.sleep(2 + 3 * k)
    return "ОШИБКА " + err
out = Path(sys.argv[2]); out.mkdir(parents=True, exist_ok=True)
(out / "live.json").write_text(get("https://mahabhava.com/api/content/detail?slug=-mahabhava"), encoding="utf-8")
from bs4 import BeautifulSoup
for p in Path(sys.argv[1]).read_text().split():
    h = get(p if p.startswith("http") else "https://vedabase.io/en/library/" + p)
    s = BeautifulSoup(h, "lxml"); main = s.find("main") or s.find(id="content") or s.body
    t = "\n".join(x for x in (y.strip() for y in main.get_text("\n").split("\n")) if x) if main else h[:200]
    (out / (re.sub(r"[^\w.-]+", "_", re.sub(r"^https?://", "", p)).strip("_")[:120] + ".txt")).write_text(t[:400000], encoding="utf-8"); print(p, len(t)); time.sleep(0.4)

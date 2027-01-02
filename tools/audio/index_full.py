#!/usr/bin/env python3
"""Перечень записей Шрилы Прабхупады 1966–1977 по открытому указателю prabhupadavani.org: код, имя, день, место, род, есть ли звук.

Берутся только строки указателя, сами расшифровки и записи не открываются. robots.txt читается при каждом запуске, пауза 10 секунд, один поток.
Отказ сайта (401, 403, 429, 451) останавливает сбор: обхода нет. Итог: index.json.
"""
import json, re, sys, time, urllib.error, urllib.request, urllib.robotparser
from bs4 import BeautifulSoup

SITE, UA, last, delay = "https://prabhupadavani.org", "BookLibraryReader/1.0 (automated; follows robots.txt)", 0.0, 10.0
robots = urllib.robotparser.RobotFileParser()


def get(url):
    global last
    wait = delay - (time.time() - last)
    if wait > 0: time.sleep(wait)
    last = time.time()
    try:
        with urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": UA, "Accept": "text/html,text/plain"}), timeout=90) as r: return r.read().decode("utf-8", "replace")
    except urllib.error.HTTPError as e:
        if e.code == 404: return ""
        sys.exit(f"отказ {e.code} {url}: сбор остановлен")


robots.parse(get(SITE + "/robots.txt").splitlines())
delay = max(10.0, float(robots.crawl_delay(UA) or 0))
rows, seen = [], set()
for year in range(1966, 1978):
    todo, done = [f"{SITE}/transcriptions/year/{year}/"], set()
    while todo:
        url = todo.pop(0); done.add(url)
        if not robots.can_fetch(UA, url): sys.exit("robots.txt не разрешает " + url)
        s = BeautifulSoup(get(url), "html.parser"); n = 0
        for a in s.find_all("a", href=re.compile(r"/transcriptions/\d{6}")):
            i = a["href"].rstrip("/").split("/")[-1]
            if i in seen: continue
            box = a.find_parent(["li", "tr", "article"]) or a
            seen.add(i); n += 1
            rows.append({"id": i, "text": [" ".join(t.split()) for t in box.stripped_strings if t.strip()]})
        for a in s.find_all("a", href=re.compile(rf"/transcriptions/year/{year}/.+")):
            u = a["href"] if a["href"].startswith("http") else SITE + a["href"]
            if u not in done and u not in todo and "#" not in u: todo.append(u)
        print(year, url, n, len(rows), flush=True)
json.dump(rows, open("index.json", "w"), ensure_ascii=False, indent=0)

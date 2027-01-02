#!/usr/bin/env python3
"""Перечень всех записей Шрилы Прабхупады 1966–1977 по указателю vedabase.io/en/library/transcripts: код, имя, день, место, род.

Берутся только строки указателя, сами расшифровки не открываются. robots.txt читается при каждом запуске, пауза 10 секунд, один поток.
Отказ сайта (401, 403, 429, 451) останавливает сбор: обхода нет. Итог: index.json.
"""
import json, re, sys, time, urllib.error, urllib.request, urllib.robotparser
from bs4 import BeautifulSoup

SITE, UA = "https://vedabase.io", "BookLibraryReader/1.0 (automated; follows robots.txt)"
STOP, last = {401, 403, 407, 429, 451}, 0.0
robots = urllib.robotparser.RobotFileParser()
delay = 10.0


def get(url):
    global last
    for k in range(3):
        wait = delay - (time.time() - last)
        if wait > 0: time.sleep(wait)
        last = time.time()
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": UA, "Accept": "text/html"}), timeout=60) as r: return r.read().decode("utf-8", "replace")
        except urllib.error.HTTPError as e:
            if e.code in STOP: sys.exit(f"отказ {e.code} {url}: сбор остановлен")
            if e.code == 404: return ""
        except OSError as e: print("повтор", url, e, flush=True)
        time.sleep(30 * (k + 1))
    return ""


robots.parse(get(SITE + "/robots.txt").splitlines())
delay = max(10.0, float(robots.crawl_delay(UA) or 0))
rows, seen = [], set()
TYPES = ["", "Interview", "Initiation", "Appearance+and+Disappearance+days", "Other", "Purport", "Lectures+and+Addresses", "Conversation", "Walk"]
for year in range(1966, 1978):
    page = 1
    while True:
        url = f"{SITE}/en/library/transcripts/?page={page}&year={year}"
        if not robots.can_fetch(UA, url): sys.exit("robots.txt не разрешает " + url)
        s = BeautifulSoup(get(url), "html.parser"); n = 0
        for a in s.find_all("a", href=True):
            m = re.search(r"/en/library/transcripts/(\d{6}[a-z0-9_.-]+)/?$", a["href"])
            if not m or m[1] in seen: continue
            box = a
            while box.parent is not None and len(box.parent.find_all("a", href=re.compile(r"/transcripts/\d{6}"))) == 1: box = box.parent
            seen.add(m[1]); n += 1
            rows.append({"id": m[1], "name": " ".join(a.get_text(" ").split()), "text": " | ".join(t for t in (" ".join(x.split()) for x in box.stripped_strings) if t)[:300]})
        print(year, page, n, len(rows), flush=True)
        if not n or not s.find("a", href=re.compile(rf"page={page + 1}\b")): break
        page += 1
json.dump(rows, open("index.json", "w"), ensure_ascii=False, indent=0)

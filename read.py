import urllib.request, re, html, json, time, collections
CH = [("madhya", n) for n in (1, 10, 13, 14, 15, 25)] + [("antya", n) for n in (3, 4, 6, 7, 8, 10, 12, 13, 14, 15, 16, 17, 18, 19, 20)]
PAT = {"en": re.compile(r"R[āa]m[āa]nanda"), "ru": re.compile(r"Рамананд")}
def get(u):
    for n in range(4):
        try: return urllib.request.urlopen(urllib.request.Request(u, headers={"User-Agent": "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126 Safari/537.36", "Accept-Language": "en"}), timeout=60).read().decode("utf-8", "replace")
        except Exception as e: print("retry", u, e); time.sleep(10 * (n + 1))
    return ""
text = lambda s: re.sub(r"\s+", " ", html.unescape(re.sub(r"<[^>]+>", " ", s))).strip()
out, first = [], True
for lila, ch in CH:
    for lang in ("en", "ru"):
        h = get(f"https://vedabase.io/{lang}/library/cc/{lila}/{ch}/advanced-view/"); time.sleep(2)
        if first: print("LEN", len(h)); print("CLASSES", collections.Counter(re.findall(r'class="([^"]*)"', h)).most_common(40)); first = False
        parts = re.split(rf'href="/{lang}/library/cc/{lila}/{ch}/(\d+(?:-\d+)?)/"', h)
        print("::group::", lila, ch, lang, "len", len(h), "verses", len(parts) // 2)
        for i in range(1, len(parts) - 1, 2):
            no, body = parts[i], parts[i + 1]
            m = re.search(r'class="av-translation"(.*?)(?:class="av-purport"|$)', body, re.S)
            t = re.sub(r"^\s*(Translation|Перевод)\s*", "", text("<" + m.group(1)).split(" <a")[0]) if m else ""
            if PAT[lang].search(t): out.append({"lila": lila, "ch": ch, "no": no, "lang": lang, "t": t})
            elif PAT[lang].search(text(body)): out.append({"lila": lila, "ch": ch, "no": no, "lang": lang, "purport": True})
        print("::endgroup::")
print("RESULT_JSON " + json.dumps(out, ensure_ascii=False))

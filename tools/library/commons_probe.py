#!/usr/bin/env python3
"""Образы для карточек личностей: что есть на Викискладе под свободной лицензией.

Только чтение открытых API Wikidata и Wikimedia Commons, в базу ничего не пишет. Вход —
docs/entity-registry/audit/images/noimg-names.json (личности без образа, имена на трёх языках).
По каждому имени: поиск элемента Wikidata, отбор по описанию (вайшнавская и эпическая тема —
чтобы тёзка-футболист не попал в карточку), картинка P18, её лицензия и автор со Склада.
Выход — out/commons-candidates.json: кандидаты для просмотра куратором; на сайт уходит только
то, что куратор отметил глазами. Берём лишь общественное достояние и CC0 / CC BY / CC BY-SA.
"""
import json, os, re, sys, time, urllib.error, urllib.parse, urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
SRC = ROOT / "docs" / "entity-registry" / "audit" / "images" / (os.environ.get("SRC") or "noimg-names.json")
UA = "MahabhavaLibraryBot/1.0 (https://mahabhava.com; ceo@billionsx.com)"
TOPIC = re.compile(r"iskcon|hare krishna|krishna|vaishnav|gaudiya|hindu|vedic|deity|goddess|\bgod\b|avatar|sage|rishi|saint|guru|swami|"
                   r"mahabharata|ramayana|purana|bhagavata|mytholog|chaitanya|bhakti|monk|religious|spiritual|theolog|philosopher|poet|king of|character", re.I)
# Святые места ищутся своим списком (SRC=places-names.json): у них описание — «храм в Пури», «озеро во Вриндаване».
if os.environ.get("PLACES"):
    TOPIC = re.compile(r"temple|lake|pond|tank|kund|hill|mount|town|city|village|forest|ghat|pilgrim|sacred|holy|shrine|island|"
                       r"vrindavan|mathura|braj|puri|odisha|uttar pradesh|west bengal|nadia|mayapur|hindu|krishna", re.I)
FREE = re.compile(r"^(public domain|pd\b|cc0|cc[ -]by([ -]sa)?[ -]\d)", re.I)


def get(url):
    for attempt in range(4):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": UA}), timeout=40) as r:
                return json.loads(r.read().decode("utf-8"))
        except urllib.error.HTTPError as e:
            body = e.read()[:200]
            if e.code in (429, 503) and attempt < 3: time.sleep(5 * (attempt + 1)); continue
            print(f"::warning::{e.code} {url[:120]} {body!r}", flush=True); return None
        except Exception as e:  # сеть моргнула — ещё попытка
            if attempt < 3: time.sleep(3); continue
            print(f"::warning::{type(e).__name__} {url[:120]}", flush=True); return None


def strip(html): return re.sub(r"\s+", " ", re.sub(r"<[^>]+>", "", html or "")).strip()


ALIAS = {}
_ap = SRC.parent / "aliases.json"   # имена, под которыми личность стоит в Wikidata, — подобраны куратором
if _ap.exists(): ALIAS = json.loads(_ap.read_text(encoding="utf-8"))


def main():
    people = json.loads(SRC.read_text(encoding="utf-8"))
    known = {p["id"] for p in people}
    people += [{"id": i, "en": v[0], "iast": None, "ru": i, "dataset": "alias"} for i, v in ALIAS.items() if i not in known]
    only = set(filter(None, (os.environ.get("IDS") or "").split(",")))
    out = []
    for n, p in enumerate(people):
        if only and p["id"] not in only: continue
        bare = re.sub(r"\b(Maharaja|Maharaj|Muni|Thakura|Thakur|Prabhu|Lord|Sri|Srila|Goswami|Gosvami|Pandita|dasa|Swami)\b", "", p.get("en") or "").strip()
        bare = re.sub(r"\s+", " ", bare)
        names = [x for x in dict.fromkeys(ALIAS.get(p["id"], []) + [p.get("en"), bare, p.get("iast")]) if x]
        found = None
        for name in names:
            q = urllib.parse.quote(name)
            r = get(f"https://www.wikidata.org/w/api.php?action=wbsearchentities&search={q}&language=en&uselang=en&type=item&limit=6&format=json")
            time.sleep(0.15)
            for hit in (r or {}).get("search", []):
                desc = hit.get("description") or ""
                if not TOPIC.search(desc): continue
                ent = get(f"https://www.wikidata.org/w/api.php?action=wbgetentities&ids={hit['id']}&props=claims|sitelinks&format=json")
                time.sleep(0.15)
                e = ((ent or {}).get("entities") or {}).get(hit["id"]) or {}
                p18 = [c["mainsnak"]["datavalue"]["value"] for c in (e.get("claims") or {}).get("P18", []) if c.get("mainsnak", {}).get("datavalue")]
                wiki = ((e.get("sitelinks") or {}).get("enwiki") or {}).get("title")
                if wiki and os.environ.get("PAGEIMAGE"):   # второй проход: главная картинка статьи (API отдаёт только свободные)
                    pi = get("https://en.wikipedia.org/w/api.php?action=query&prop=pageimages&piprop=name&format=json&titles=" + urllib.parse.quote(wiki))
                    time.sleep(0.15)
                    nm = next((pg.get("pageimage") for pg in (((pi or {}).get("query") or {}).get("pages") or {}).values() if pg.get("pageimage")), None)
                    if nm: p18 = [nm.replace("_", " ")] + p18
                if not p18: continue
                found = {"qid": hit["id"], "label": hit.get("label"), "desc": desc, "file": p18[0],
                         "enwiki": ((e.get("sitelinks") or {}).get("enwiki") or {}).get("title")}
                break
            if found: break
        if not found: continue
        t = urllib.parse.quote("File:" + found["file"])
        info = get(f"https://commons.wikimedia.org/w/api.php?action=query&titles={t}&prop=imageinfo&iiprop=url|size|extmetadata&iiurlwidth=1280&format=json")
        time.sleep(0.15)
        pages = ((info or {}).get("query") or {}).get("pages") or {}
        ii = next((pg["imageinfo"][0] for pg in pages.values() if pg.get("imageinfo")), None)
        if not ii: continue
        md = ii.get("extmetadata") or {}
        lic = strip((md.get("LicenseShortName") or {}).get("value"))
        if not FREE.search(lic): continue
        if min(ii.get("width") or 0, ii.get("height") or 0) < int(os.environ.get("MINSIDE") or 0): continue
        out.append({**p, **found, "license": lic, "artist": strip((md.get("Artist") or {}).get("value"))[:160],
                    "credit": strip((md.get("Credit") or {}).get("value"))[:160], "thumb": ii.get("thumburl"), "url": ii.get("url"),
                    "page": ii.get("descriptionurl"), "w": ii.get("width"), "h": ii.get("height")})
        if len(out) % 20 == 0: print(f"… {n + 1}/{len(people)} просмотрено, кандидатов {len(out)}", flush=True)
    (ROOT / "out").mkdir(exist_ok=True)
    (ROOT / "out" / (os.environ.get("OUT") or "commons-candidates.json")).write_text(json.dumps(out, ensure_ascii=False, indent=1), encoding="utf-8")
    print(f"::notice::кандидатов со свободной лицензией: {len(out)} из {len(people)}", flush=True)


if __name__ == "__main__":
    main()

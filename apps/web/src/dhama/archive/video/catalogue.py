"""Closed, local-only bibliography preview. Never registered as a web route."""
from pathlib import Path
from html import escape
from urllib.parse import urlsplit
import argparse
import csv
import json
import re

ROOT = Path(__file__).resolve().parents[6]
DATA = ROOT / "docs/chatgpt/video"
HERE = Path(__file__).resolve().parent
LABELS = {
    "en": dict(title="Śrīla Prabhupāda Video Catalogue", desc="Bibliographic records of archival films and video recordings. Dates and locations are those identified in the catalogue.", search="Title, year, place or speaker", year="Year", place="Place", kind="Recording type", all="All", reset="Reset", records="records", empty="No matching records.", source="Catalogue source", undated="Undated", date="Catalogue date", duration="Duration", author="Credit", about="Subject", range="Period"),
    "ru": dict(title="Каталог видеозаписей Шрилы Прабхупады", desc="Библиографический каталог архивных фильмов и видеозаписей. Даты и места указаны по источникам каталога.", search="Название, год, место или говорящий", year="Год", place="Место", kind="Тип записи", all="Все", reset="Сбросить", records="записей", empty="Нет записей по этому запросу.", source="Источник описи", undated="Без даты", date="Дата по описи", duration="Продолжительность", author="Авторство", about="Тема", range="Период"),
}
TYPES = {
    "lecture": ("Lecture", "Лекция"), "walk": ("Walk", "Прогулка"), "conversation": ("Conversation", "Беседа"),
    "festival": ("Festival", "Праздник"), "arrival": ("Arrival", "Прибытие"), "kirtan": ("Kīrtana", "Киртан"),
    "installation": ("Installation", "Установление Божеств"), "documentary": ("Documentary", "Документальный фильм"),
    "news": ("News", "Новости"), "tv": ("Television", "Телевидение"), "compilation": ("Compilation", "Сборник"),
    "raw": ("Unedited footage", "Хроникальная съёмка"), "other": ("Other", "Другое"),
}
PLACES = {
 "San Francisco, USA":"Сан-Франциско, США", "Boston, USA":"Бостон, США", "Los Angeles, USA":"Лос-Анджелес, США",
 "New Vrindaban, USA":"Новый Вриндаван, США", "Vrindavan, India":"Вриндаван, Индия",
 "New York, USA (airport)":"Нью-Йорк, США (аэропорт)", "New York, USA":"Нью-Йорк, США",
 "New York, USA (Brooklyn Botanical Gardens)":"Нью-Йорк, США (Бруклинский ботанический сад)",
 "Venezuela":"Венесуэла", "Germany":"Германия", "Bombay, India":"Бомбей, Индия", "Mauritius":"Маврикий",
 "Sydney, Australia":"Сидней, Австралия", "Melbourne, Australia":"Мельбурн, Австралия", "Philadelphia, USA":"Филадельфия, США",
 "Denver, USA":"Денвер, США", "Pittsburgh, USA":"Питтсбург, США", "Paris, France":"Париж, Франция",
 "Calcutta, Vrindavan, Mayapur, India":"Калькутта, Вриндаван, Маяпур, Индия", "Stockholm, Sweden":"Стокгольм, Швеция",
 "Mayapur, India":"Маяпур, Индия", "London, UK":"Лондон, Великобритания", "Geneva, Switzerland":"Женева, Швейцария",
}
def read_records(root=DATA):
    with (root/"catalog.psv").open(encoding="utf-8", newline="") as f:
        entries = list(csv.DictReader(f, delimiter="|"))
    provenance = [json.loads(x) for x in (root/"provenance.jsonl").read_text(encoding="utf-8").splitlines() if x]
    if len(entries) != len(provenance) or not entries:
        raise ValueError("Catalogue and provenance length mismatch")
    keys=set()
    out=[]
    for i,(r,p) in enumerate(zip(entries,provenance),2):
        key=p["key"]
        if not isinstance(key,str) or key in keys or p["row"]!=i or r["url"] not in p["source_urls"]:
            raise ValueError("Catalogue provenance identity mismatch")
        keys.add(key)
        if not r["title"] or r["kind"] not in TYPES or r["precision"] not in {"day","month","year","period","unknown"}:
            raise ValueError("Incomplete bibliographic row")
        for d in [r["date"],r["date_to"]]:
            if d and not re.fullmatch(r"\d{4}(?:-\d{2}(?:-\d{2})?)?",d):
                raise ValueError("Invalid date value")
        if bool(r["date"])==(r["precision"]=="unknown"):
            raise ValueError("Unknown date must remain empty")
        # Bibliographic metadata only, no playable URL even if the source is accessible.
        host=urlsplit(r["url"]).hostname or ""
        if not host:
            raise ValueError("Missing catalogue source host")
        out.append({**r,"key":key,"source_host":host})
    return out

def render(records,lang):
    u=LABELS[lang]; e=lambda v:escape(str(v),quote=True)
    def kind(k): return TYPES[k][lang=="ru"]
    def place(p): return PLACES.get(p,p) if lang=="ru" else p
    def opts(name,values,fmt=lambda v:v):
        return f'<label class="t-card">{u[name]}<select name="{name}"><option value="">{u["all"]}</option>'+ "".join(f'<option value="{e(v)}">{e(fmt(v))}</option>' for v in values)+'</select></label>'
    years=sorted({str(y) for r in records if r["date"] for y in range(int(r["date"][:4]),int((r["date_to"] or r["date"])[:4])+1)})
    rows=[]
    for r in sorted(records,key=lambda r:(not bool(r["date"]),r["date"],r["key"])):
        date=r["date"]+((" · "+r["date_to"]) if r["date_to"] else "")
        # Original record titles and credits remain verbatim; no machine-translated historical title.
        title=r["title"]; credit=r["author"]; loc=place(r["place"])
        year_list=" ".join(str(y) for y in range(int(r["date"][:4]),int((r["date_to"] or r["date"])[:4])+1)) if r["date"] else ""
        terms=" ".join([title,date,year_list,r["place"],loc,r["speaker"],credit,kind(r["kind"]),r["key"]])
        meta=" · ".join(x for x in (date,loc,kind(r["kind"]),r["duration"]) if x)
        # No URL, data URL, iframe, image, media player, or external resource in HTML.
        rows.append(f'<li class="vc-row" data-key="{e(r["key"])}" data-year="{e(year_list)}" data-place="{e(r["place"])}" data-kind="{e(r["kind"])}" data-search="{e(terms)}"><h2 class="t-sub" lang="en">{e(title)}</h2><p class="t-card">{e(meta)}</p>'+ (f'<p class="t-card" lang="en">{e(u["author"])}: {e(credit)}</p>' if credit else '')+f'<p class="t-note">{e(u["source"])}: {e(r["source_host"])}</p></li>')
    return f'''<!doctype html><html lang="{lang}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex,nofollow"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'self'; script-src 'self'; base-uri 'none'; form-action 'none'; media-src 'none'; connect-src 'none'"><title>{u["title"]}</title><link rel="stylesheet" href="standard.css"><link rel="stylesheet" href="catalogue.css"></head><body><main class="vc"><header><h1 class="t-hero">{u["title"]}</h1><p class="t-body">{u["desc"]}</p></header><form class="vc-filter" hidden><label class="t-card">{u["search"]}<input name="q" type="search" autocomplete="off"></label>{opts("year",years)}{opts("place",sorted({r["place"] for r in records if r["place"]}),place)}{opts("kind",sorted({r["kind"] for r in records}),kind)}<button type="reset" class="t-body">{u["reset"]}</button></form><p class="t-body" role="status" id="vc-count" data-unit="{u["records"]}">{len(records)} {u["records"]}</p><p id="vc-empty" hidden class="t-body">{u["empty"]}</p><ul class="vc-list">{"".join(rows)}</ul></main><script src="catalogue.js" defer></script></body></html>'''

def build(out):
    out.mkdir(parents=True,exist_ok=True)
    records=read_records()
    for l in LABELS:
        (out/(l+".html")).write_text(render(records,l),encoding="utf-8")
    for path in [HERE.parent.parent/"standard.css", HERE/"catalogue.css",HERE/"catalogue.js"]:
        (out/path.name).write_bytes(path.read_bytes())
    print(f"Closed local preview: {len(records)} bibliographic records, no playable media or route")
if __name__=="__main__":
    arg=argparse.ArgumentParser(description=__doc__);arg.add_argument("output",type=Path)
    build(arg.parse_args().output)

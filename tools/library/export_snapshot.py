#!/usr/bin/env python3
"""Снимок библиотеки личностей из живой D1 — для сверки карточек (чтение, ничего не пишет в базу).

Кладёт library-snapshot.json.gz: сущности, имена, связи, категории, профили, состав алтаря Дхамы.
Рядом — текст «Гаура-ганоддеша-дипики» (санскрит, IAST) для сверки тождеств стих в стих.
"""
import gzip, json, os, sys, urllib.error, urllib.request
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "dhama"))
import visits_media as vm

OUT = Path(os.environ.get("OUT_DIR", "out")); OUT.mkdir(exist_ok=True)


def table(name, cols="*", page=400):
    """Листаем по ключу rowid (ЗКН-Ф027 §А): обход со смещением читает таблицу квадратично."""
    rows, last = [], 0
    while True:
        part = vm.d1(f"SELECT rowid AS _rid, {cols} FROM {name} WHERE rowid > ? ORDER BY rowid LIMIT {page}", (last,))
        if not part: return rows
        last = part[-1]["_rid"]
        for r in part: r.pop("_rid", None)
        rows += part
        if len(part) < page: return rows


snap = {}
for t in ("entities", "entity_names", "entity_relations", "entity_categories"):
    snap[t] = table(t); print(t, len(snap[t]), flush=True)
snap["entity_profiles"] = table("entity_profiles", "entity_id, summary, biography, contribution, level, reviewed_by, updated_at, length(longform) AS longform_len", 100)
print("entity_profiles", len(snap["entity_profiles"]), flush=True)
names = {r["name"] for r in vm.d1("SELECT name FROM sqlite_master WHERE type='table'")}
snap["tables"] = sorted(names)
for t in ("dhama_roster", "entity_images", "entity_links"):
    if t in names: snap[t] = table(t); print(t, len(snap[t]), flush=True)
with gzip.open(OUT / "library-snapshot.json.gz", "wt", encoding="utf-8") as f: json.dump(snap, f, ensure_ascii=False)

try:
    rq = urllib.request.Request("https://www.prabhupada-books.de/pdf/gaura-ganoddesa-dipika_diacritic.pdf", headers={"User-Agent": "Mozilla/5.0"})
    pdf = OUT / "ggd.pdf"; pdf.write_bytes(urllib.request.urlopen(rq, timeout=120).read())
    from pdfminer.high_level import extract_text
    (OUT / "ggd-sanskrit.txt").write_text(extract_text(str(pdf)), encoding="utf-8"); pdf.unlink()
    print("ggd text", (OUT / "ggd-sanskrit.txt").stat().st_size, flush=True)
except urllib.error.HTTPError as e:
    print(f"::warning::текст ГГД не получен: {e.code} {e.read().decode(errors='replace')[:200]}", flush=True)
except Exception as e:
    print(f"::warning::текст ГГД не получен: {e}", flush=True)

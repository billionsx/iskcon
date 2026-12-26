#!/usr/bin/env python3
"""Диагностика серверного поиска: какие таблицы на месте и отвечает ли полнотекстовый индекс. Только чтение."""
import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "dhama"))
import visits_media as vm

def run(label, sql, params=()):
    try:
        r = vm.d1(sql, params)
        print(f"OK   {label}: {str(r)[:300]}", flush=True)
    except BaseException as e:  # noqa: BLE001 — помощник завершает процесс при ошибке базы, а нам нужна вся картина
        print(f"FAIL {label}: {str(e)[:600]}", flush=True)

run("таблицы", "SELECT name, type FROM sqlite_master WHERE name IN ('verse_fts','page_text','content_items','centers','divisions','verses','verse_texts','entities','entity_names','prayers','prayer_verses','entity_profiles') ORDER BY name")
run("fts match", "SELECT f.verse_id FROM verse_fts f WHERE verse_fts MATCH ?1 ORDER BY bm25(verse_fts) LIMIT 3", ("бали*",))
run("fts count", "SELECT COUNT(*) AS n FROM verse_fts")
run("entity names", "SELECT COUNT(*) AS n FROM entity_names n WHERE instr(lower(n.value), ?1) > 0", ("бали",))
run("page_text", "SELECT COUNT(*) AS n FROM page_text")
run("centers", "SELECT slug, name, city FROM centers ORDER BY name LIMIT 2")
run("prayers", "SELECT slug, name FROM prayers ORDER BY slug LIMIT 2")
run("divisions title", "SELECT d.id, json_extract(d.title,'$.ru') AS t FROM divisions d ORDER BY d.id LIMIT 2")

FOLD = [(c, c.lower()) for c in "АБВГДЕЖЗИЙКЛМНОПРСТУФХЦЧШЩЪЫЬЭЮЯ"] + [("Ё", "е"), ("ё", "е")] + [
    ("Ā","a"),("ā","a"),("Ī","i"),("ī","i"),("Ū","u"),("ū","u"),("Ṛ","r"),("ṛ","r"),("Ṝ","r"),("ṝ","r"),("Ḷ","l"),("ḷ","l"),("Ḹ","l"),("ḹ","l"),
    ("Ṅ","n"),("ṅ","n"),("Ñ","n"),("ñ","n"),("Ṭ","t"),("ṭ","t"),("Ḍ","d"),("ḍ","d"),("Ṇ","n"),("ṇ","n"),("Ś","s"),("ś","s"),("Ṣ","s"),("ṣ","s"),("Ḥ","h"),("ḥ","h"),
    ("Ṁ","m"),("ṁ","m"),("Ṃ","m"),("ṃ","m")]
def norm(col):
    x = "lower(%s)" % col
    for a, b in FOLD:
        x = "replace(%s,'%s','%s')" % (x, a, b)
    return x
run("имена: одна свёртка", "SELECT COUNT(*) AS n FROM entity_names n WHERE instr(%s, ?1) > 0" % norm("n.value"), ("бали",))
ent = """SELECT id, type, name_ru, name_iast FROM (
 SELECT e.id AS id, e.type AS type,
  (SELECT value FROM entity_names n WHERE n.entity_id=e.id AND n.lang='ru' AND n.kind='canonical' LIMIT 1) AS name_ru,
  (SELECT value FROM entity_names n WHERE n.entity_id=e.id AND n.lang='iast' AND n.kind='canonical' LIMIT 1) AS name_iast,
  trim(replace(replace(replace(replace(replace(replace(
   (SELECT value FROM entity_names n WHERE n.entity_id=e.id AND n.lang='ru' AND n.kind='canonical' LIMIT 1),
   'Шри Шримати ',''),'Шри Шри ',''),'Шримати ',''),'Шрила ',''),'Господь ',''),'Шри ','')) AS core
 FROM entities e
 WHERE e.type=?2 AND EXISTS (SELECT 1 FROM entity_names n WHERE n.entity_id=e.id AND instr(%s, ?1) > 0))
 ORDER BY (%s = ?1) DESC, (instr(%s, ?1) = 1) DESC, (instr(%s, ?1) > 0) DESC, length(core), (name_ru IS NULL), name_ru LIMIT 20""" % (norm("n.value"), norm("core"), norm("core"), norm("name_ru"))
run("личности: отбор без сортировки в SQL", "SELECT e.id, e.type FROM entities e WHERE e.type=?2 AND EXISTS (SELECT 1 FROM entity_names n WHERE n.entity_id=e.id AND instr(%s, ?1) > 0) ORDER BY e.id LIMIT 5" % norm("n.value"), ("бали", "personality"))
run("главы", "SELECT d.id FROM divisions d WHERE instr(%s, ?1) > 0 ORDER BY d.work_id, d.ordinal LIMIT 3" % norm("json_extract(d.title,'$.ru')"), ("бали",))
N = norm
pr = """SELECT ci.slug FROM content_items ci WHERE ci.lang='ru' AND ci.type='prayer'
 AND (instr(%s, ?1) > 0 OR instr(%s, ?1) > 0 OR EXISTS (SELECT 1 FROM page_text pt WHERE pt.slug=ci.slug AND instr(%s, ?1) > 0))
 ORDER BY (%s = ?1) DESC, (instr(%s, ?1) = 1) DESC, (instr(%s, ?1) > 0) DESC, (instr(%s, ?1) > 0) DESC, length(ci.name), ci.name LIMIT 3""" % (N("ci.name"), N("ci.subtitle"), N("pt.text"), N("ci.name"), N("ci.name"), N("ci.name"), N("ci.subtitle"))
run("молитвы", pr, ("бали",))
run("центры", "SELECT slug FROM centers WHERE status='live' AND (instr(%s, ?1) > 0 OR instr(%s, ?1) > 0 OR instr(%s, ?1) > 0 OR instr(%s, ?1) > 0) LIMIT 3" % (N("name"), N("city"), N("country"), N("region")), ("москва",))
run("личности: запрос поиска целиком", ent, ("бали", "personality"))
run("места: запрос поиска целиком", ent, ("бали", "place"))
run("страницы", "SELECT COUNT(*) AS n FROM content_items ci WHERE EXISTS (SELECT 1 FROM page_text pt WHERE pt.slug=ci.slug AND instr(%s, ?1) > 0)" % norm("pt.text"), ("бали",))
run("fts snippet", "SELECT v.id, snippet(verse_fts, 1, '', '', '…', 12) AS hl FROM verse_fts f JOIN verses v ON v.id=f.verse_id WHERE verse_fts MATCH ?1 ORDER BY rank LIMIT 2", ("бали*",))

H = len(FOLD) // 2
def fa(col):
    x = "lower(%s)" % col
    for a, b in FOLD[:H]:
        x = "replace(%s,'%s','%s')" % (x, a, b)
    return x
def fb(col):
    x = col
    for a, b in FOLD[H:]:
        x = "replace(%s,'%s','%s')" % (x, a, b)
    return x
print("свёртка: всего замен", len(FOLD), flush=True)
nm = "nm1 AS MATERIALIZED (SELECT entity_id, %s AS a FROM entity_names), nm AS MATERIALIZED (SELECT entity_id, %s AS nv FROM nm1)" % (fa("value"), fb("a"))
run("НОВОЕ личности", "WITH " + nm + """ SELECT e.id, e.type,
 (SELECT value FROM entity_names n WHERE n.entity_id=e.id AND n.lang='ru' AND n.kind='canonical' LIMIT 1) AS name_ru,
 (SELECT value FROM entity_names n WHERE n.entity_id=e.id AND n.lang='iast' AND n.kind='canonical' LIMIT 1) AS name_iast
 FROM entities e WHERE e.type=?2 AND e.id IN (SELECT entity_id FROM nm WHERE instr(nv, ?1) > 0) ORDER BY e.id LIMIT 200""", ("бали", "personality"))
ci = ("ci1 AS MATERIALIZED (SELECT slug, name, subtitle, type, %s AS na, %s AS sa FROM content_items WHERE lang='ru'), "
      "ci2 AS MATERIALIZED (SELECT slug, name, subtitle, type, %s AS nn, %s AS sn FROM ci1), "
      "pt1 AS MATERIALIZED (SELECT slug, %s AS ta FROM page_text), pt2 AS MATERIALIZED (SELECT slug, %s AS tn FROM pt1)") % (fa("name"), fa("subtitle"), fb("na"), fb("sa"), fa("text"), fb("ta"))
run("НОВОЕ молитвы", "WITH " + ci + """ SELECT c.slug, c.name, c.subtitle, (SELECT substr(pt.text,1,4000) FROM page_text pt WHERE pt.slug=c.slug) AS body
 FROM ci2 c WHERE c.type='prayer' AND (instr(c.nn, ?1) > 0 OR instr(c.sn, ?1) > 0 OR c.slug IN (SELECT slug FROM pt2 WHERE instr(tn, ?1) > 0))
 ORDER BY (c.nn = ?1) DESC, (instr(c.nn, ?1) = 1) DESC, (instr(c.nn, ?1) > 0) DESC, (instr(c.sn, ?1) > 0) DESC, length(c.name), c.name LIMIT 20""", ("говинд",))

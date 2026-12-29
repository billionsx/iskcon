#!/usr/bin/env python3
"""Кураторские правки личностей → живая база. Преобразования — tools/library/curate.py.

FILES — имена файлов из docs/entity-registry/audit/curated через запятую (без .json), по порядку.
HEAL=1 — вдобавок пройти по всем карточкам и убрать общие сбои автозамены. DRY=1 — только посчитать.
Прежние строки базы складываются в out/curated-before-*.json.gz (уходит в релиз d1-mirror) — это путь назад.
Повторный запуск безопасен: разделы, связи и имена не двоятся.
"""
import gzip, json, os, sys, time
from pathlib import Path
sys.path[:0] = [str(Path(__file__).resolve().parent), str(Path(__file__).resolve().parents[1] / "dhama")]
import curate
import visits_media as vm

DRY = os.environ.get("DRY") == "1"
DIR = vm.ROOT / "docs/entity-registry/audit/curated"
FIX, NEW, ROST = {}, [], []
for f in filter(None, (x.strip() for x in (os.environ.get("FILES") or "").split(","))):
    j = json.loads((DIR / f"{f}.json").read_text(encoding="utf-8"))
    for x in j.get("fixes", []): FIX.setdefault(x["id"], []).append(x)
    NEW += j.get("new_entities", []); ROST += j.get("roster", [])

cnt = dict(cards=0, healed=0, names=0, rel_add=0, rel_drop=0, new=0, marks=0, warn=0)
before = []


def w(sql, params):
    if not DRY: vm.d1(sql, params)


def warn(i, m): cnt["warn"] += 1; print(f"  ! {i}: {m}", flush=True)


def canon(eid, lang): 
    r = vm.d1("SELECT id, value FROM entity_names WHERE entity_id = ?1 AND lang = ?2 AND kind = 'canonical' LIMIT 1", (eid, lang))
    return r[0] if r else None


def add_name(eid, lang, val, kind):
    if vm.d1("SELECT 1 AS x FROM entity_names WHERE entity_id = ?1 AND lang = ?2 AND value = ?3", (eid, lang, val)): return
    w("INSERT INTO entity_names (entity_id, lang, value, kind) VALUES (?1, ?2, ?3, ?4)", (eid, lang, val, kind)); cnt["names"] += 1


def add_rel(a, r, b):
    ok = vm.d1("SELECT COUNT(*) AS n FROM entities WHERE id IN (?1, ?2)", (a, b))[0]["n"]
    if ok < 2: warn(a, f"связь {r} {b}: нет карточки"); return
    if vm.d1("SELECT 1 AS x FROM entity_relations WHERE from_id = ?1 AND relation = ?2 AND to_id = ?3", (a, r, b)): return
    w("INSERT INTO entity_relations (from_id, relation, to_id) VALUES (?1, ?2, ?3)", (a, r, b)); cnt["rel_add"] += 1


for n in NEW:   # новые карточки: сначала они, на них ссылаются связи
    lf = json.dumps(n.get("sections") or [], ensure_ascii=False, separators=(",", ":"))
    if not vm.d1("SELECT 1 AS x FROM entities WHERE id = ?1", (n["id"],)):
        w("INSERT INTO entities (id, type, tattva, note, source_ref, confidence, iast_status, dataset, status) VALUES (?1, ?2, ?3, ?4, ?5, 'verified', 'verified', ?6, 'published')",
          (n["id"], n.get("type", "personality"), n.get("tattva"), n["note"], n.get("source_ref"), n["dataset"]))
        w("INSERT INTO entity_profiles (entity_id, summary, level, longform, updated_at) VALUES (?1, ?2, ?3, ?4, datetime('now'))", (n["id"], n["summary"], n.get("level", "bronze"), lf))
        cnt["new"] += 1; print("новая карточка:", n["id"], flush=True)
    for lang in ("ru", "iast", "en"):
        if n.get(lang) and not (DRY or canon(n["id"], lang)): add_name(n["id"], lang, n[lang], "canonical")
    if DRY: continue
    for a in n.get("aliases") or []: add_name(n["id"], "ru", a, "alias")
    for c in n.get("categories") or []:
        if not vm.d1("SELECT 1 AS x FROM entity_categories WHERE entity_id = ?1 AND category = ?2", (n["id"], c)):
            w("INSERT INTO entity_categories (entity_id, category) VALUES (?1, ?2)", (n["id"], c))
if not DRY:
    for n in NEW:
        for r in n.get("relations") or []: add_rel(*r)

ids = list(FIX) if os.environ.get("HEAL") != "1" else sorted({r["id"] for r in vm.d1("SELECT id FROM entities")} | set(FIX))
ROWS = {}   # карточки читаем пачками по 40: по одной — слишком долго
for k in range(0, len(ids), 40):
    q = ",".join("'" + i.replace("'", "''") + "'" for i in ids[k:k + 40])
    for r in vm.d1(f"SELECT e.id AS eid, e.note, e.source_ref, p.summary, p.biography, p.contribution, p.longform FROM entities e JOIN entity_profiles p ON p.entity_id = e.id WHERE e.id IN ({q})"):
        ROWS[r.pop("eid")] = r
print("прочитано карточек:", len(ROWS), flush=True)
for eid in ids:
    if eid not in ROWS: warn(eid, "нет карточки"); continue
    rows = [ROWS[eid]]
    row = rows[0]; new = dict(row)
    for x in FIX.get(eid) or [None]: new = curate.apply(new, x, lambda m: warn(eid, m)); 
    src = next((x["source_ref"] for x in FIX.get(eid, []) if x.get("source_ref")), None)
    if any((new.get(k) or "") != (row.get(k) or "") for k in ("summary", "biography", "contribution", "longform")):
        before.append({"id": eid, **row}); cnt["cards" if eid in FIX else "healed"] += 1
        w("UPDATE entity_profiles SET summary = ?2, biography = ?3, contribution = ?4, longform = ?5, updated_at = datetime('now') WHERE entity_id = ?1",
          (eid, new.get("summary"), new.get("biography"), new.get("contribution"), new.get("longform")))
    if (new.get("note") or "") != (row.get("note") or "") or src:
        if not (before and before[-1]["id"] == eid): before.append({"id": eid, **row})
        w("UPDATE entities SET note = ?2, source_ref = COALESCE(?3, source_ref), updated_at = datetime('now') WHERE id = ?1", (eid, new.get("note"), src))
    for x in FIX.get(eid, []):
        for m in x.get("names") or []:
            cur = canon(eid, m["lang"])
            if m["old"] == "@canonical" or (cur and m["old"] and cur["value"].strip().lower() == m["old"].strip().lower()):
                if cur and cur["value"] != m["new"]:
                    before.append({"id": eid, "name": cur, "lang": m["lang"]}); w("UPDATE entity_names SET value = ?2 WHERE id = ?1", (cur["id"], m["new"])); cnt["names"] += 1
            elif not m["old"]: add_name(eid, m["lang"], m["new"], "alias" if cur else "canonical")
            else:
                r = vm.d1("SELECT id, value FROM entity_names WHERE entity_id = ?1 AND lang = ?2 AND value = ?3", (eid, m["lang"], m["old"]))
                if r: w("UPDATE entity_names SET value = ?2 WHERE id = ?1", (r[0]["id"], m["new"])); cnt["names"] += 1
                else: warn(eid, f"нет имени «{m['old']}»")
        for r in x.get("rel_drop") or []:
            g = vm.d1("SELECT id FROM entity_relations WHERE from_id = ?1 AND relation = ?2 AND to_id = ?3", (r["from"], r["relation"], r["to"]))
            for q in g:
                before.append({"id": eid, "rel": r}); w("DELETE FROM entity_relations WHERE id = ?1", (q["id"],)); cnt["rel_drop"] += 1
        for r in x.get("rel_add") or []: add_rel(r["from"], r["relation"], r["to"])
        if x.get("tattva"):
            old = vm.d1("SELECT tattva FROM entities WHERE id = ?1", (eid,))[0]["tattva"]
            if old != x["tattva"]: before.append({"id": eid, "tattva": old}); w("UPDATE entities SET tattva = ?2 WHERE id = ?1", (eid, x["tattva"])); cnt["marks"] += 1
        for c in x.get("cat_drop") or []:
            if vm.d1("SELECT 1 AS x FROM entity_categories WHERE entity_id = ?1 AND category = ?2", (eid, c)):
                before.append({"id": eid, "cat": c}); w("DELETE FROM entity_categories WHERE entity_id = ?1 AND category = ?2", (eid, c)); cnt["marks"] += 1
        for a in x.get("alias_drop") or []:
            for q in vm.d1("SELECT id, lang, value FROM entity_names WHERE entity_id = ?1 AND value = ?2 AND kind != 'canonical'", (eid, a)):
                before.append({"id": eid, "alias": q}); w("DELETE FROM entity_names WHERE id = ?1", (q["id"],)); cnt["names"] += 1
for r in ROST:
    before.append({"roster": r})
    w("UPDATE dhama_roster SET entity_id = ?1 WHERE list = ?2 AND n = ?3 AND entity_id = ?4", (r["to"], r["list"], r["n"], r["from"]))
out = Path("out"); out.mkdir(exist_ok=True)
with gzip.open(out / f"curated-before-{time.strftime('%Y%m%d-%H%M%S')}.json.gz", "wt", encoding="utf-8") as f: json.dump(before, f, ensure_ascii=False)
print("::notice::" + " · ".join(f"{k} {v}" for k, v in cnt.items()) + (" (пробный прогон)" if DRY else ""), flush=True)

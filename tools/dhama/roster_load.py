#!/usr/bin/env python3
"""Заливка реестра алтаря Mahābhāva Dhāma в D1 — идемпотентно.

Источник истины — два файла в git:
  docs/data/mahabhava-dhama-roster.tsv         порядок, подписи и пометки основателя
  docs/data/mahabhava-dhama-new-entities.json  личности, которых в базе не было

Что делает:
  1. создаёт таблицу dhama_roster (DDL из миграции 0026);
  2. заводит недостающие личности: entities + entity_names + entity_profiles + категории.
     Только имя и пометка основателя. Биография НЕ сочиняется (закон ПКЛ: нет источника — пусто);
  3. ставит категорию `mahabhava-dhama` всем личностям алтаря;
  4. переписывает dhama_roster целиком (таблица мала, порядок важен).

Строки с пометкой «не публикуется» в открытом коде без имени: сами записи лежат в личной папке проекта.
Без неё заливка останавливается, иначе она стёрла бы эти позиции в базе. Папку называет DHAMA_CLOSED:
в ней строки.tsv (те же колонки) и новые.json.

Запуск:  roster_load.py --dry            напечатать SQL и счётчики
         roster_load.py --sqlite FILE    применить к локальной копии (проверка на зеркале)
         roster_load.py                  применить к боевой D1 (нужны CLOUDFLARE_API_TOKEN и др.)
"""
import csv, json, os, sys, time, urllib.error, urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
TSV = ROOT / "docs" / "data" / "mahabhava-dhama-roster.tsv"
NEW = ROOT / "docs" / "data" / "mahabhava-dhama-new-entities.json"
DDL = ROOT / "apps" / "api" / "migrations" / "0026_dhama_roster.sql"
SRC = "Реестр алтаря Mahābhāva Dhāma (списки основателя, 24.12.2026)"
DATASET = "Махабхава Дхама"


def build():
    rows = list(csv.reader(open(TSV, encoding="utf-8"), delimiter="\t"))[1:]
    new = json.load(open(NEW, encoding="utf-8"))
    hidden = {r[0] for r in rows if r[1] == "не публикуется"}
    if hidden:
        box = os.environ.get("DHAMA_CLOSED")
        if not box: raise SystemExit(f"{len(hidden)} позиций не публикуются: нужна личная папка в DHAMA_CLOSED, без неё заливка сотрёт их в базе")
        full = {r[0]: r for r in list(csv.reader(open(Path(box) / "строки.tsv", encoding="utf-8"), delimiter="\t"))[1:]}
        if hidden - full.keys(): raise SystemExit(f"в личной папке нет {len(hidden - full.keys())} позиций из {len(hidden)}")
        rows = [full[r[0]] if r[0] in hidden else r for r in rows]
        new += [e for e in json.load(open(Path(box) / "новые.json", encoding="utf-8")) if e["key"] in hidden]
    notes = {r[0]: r[2] for r in rows}
    st = []  # (sql, params)
    # комментарии SQL снимаем целиком: в них встречается «;», а делим мы по «;»
    ddl = "\n".join(l.split("--", 1)[0] for l in DDL.read_text(encoding="utf-8").splitlines())
    for s in [x.strip() for x in ddl.split(";") if x.strip()]:
        st.append((s, []))
    for e in new:
        note = notes.get(e["key"]) or None
        st.append(("INSERT OR IGNORE INTO entities (id, type, tattva, note, source_ref, dataset, status) "
                   "VALUES (?, 'personality', 'jiva-tattva', ?, ?, ?, 'published')", [e["id"], note, SRC, DATASET]))
        names = [("ru", e["ru"], "canonical"), ("en", e["en"], "canonical")] + [("alias", a, "alias") for a in e.get("alias", [])]
        for lang, val, kind in names:
            st.append(("INSERT OR IGNORE INTO entity_names (entity_id, lang, value, kind) VALUES (?, ?, ?, ?)", [e["id"], lang, val, kind]))
        summary = "Личность алтаря Mahābhāva Dhāma." + (f" {note[0].upper() + note[1:]}." if note else "")
        st.append(("INSERT OR IGNORE INTO entity_profiles (entity_id, summary, level) VALUES (?, ?, 'bronze')", [e["id"], summary.replace("..", ".")]))
        cats = ["lila-gauranga", "gauranga-lila"] + (["wave-iskcon", "iskcon"] if e.get("iskcon") else [])
        for c in cats:
            st.append(("INSERT OR IGNORE INTO entity_categories (entity_id, category) VALUES (?, ?)", [e["id"], c]))
    st.append(("DELETE FROM dhama_roster", []))
    n_ent = 0
    for pos, r in enumerate(rows, 1):
        key, label, note, eid = r[0], r[1], r[2], r[3]
        eid = None if eid in ("", "—") else eid
        if eid:
            n_ent += 1
            st.append(("INSERT OR IGNORE INTO entity_categories (entity_id, category) VALUES (?, 'mahabhava-dhama')", [eid]))
        st.append(("INSERT INTO dhama_roster (pos, list, n, entity_id, label, note) VALUES (?, ?, ?, ?, ?, ?)",
                   [pos, key[0], key[1:], eid, label, note or None]))
    return st, len(rows), n_ent, len(new)


def run_sqlite(path, st):
    import sqlite3
    c = sqlite3.connect(path); c.execute("PRAGMA foreign_keys=ON")
    for s, p in st: c.execute(s, p)
    c.commit(); return c


def run_d1(st):
    acc = os.environ["CLOUDFLARE_ACCOUNT_ID"]; db = os.environ["D1_DATABASE_ID"]; tok = os.environ["CLOUDFLARE_API_TOKEN"]
    url = f"https://api.cloudflare.com/client/v4/accounts/{acc}/d1/database/{db}/query"
    def q(sql, params):
        rq = urllib.request.Request(url, data=json.dumps({"sql": sql, "params": params}).encode(),
                                    headers={"Authorization": f"Bearer {tok}", "Content-Type": "application/json"})
        # 24.12.2026: первая заливка шла 763 запросами подряд одновременно с четырьмя кузницами —
        # D1 ответила 429 «overloaded», и прод на минуту начал отдавать 500. Поэтому: пауза между
        # запросами и терпеливый повтор на 429/5xx. Скрипт идемпотентен, повтор безопасен.
        for attempt in range(8):
            try:
                with urllib.request.urlopen(rq, timeout=60) as r: return json.loads(r.read().decode())["result"][0]["results"]
            except urllib.error.HTTPError as e:
                body = e.read().decode()[:300]
                if e.code in (429, 500, 502, 503) and attempt < 7:
                    time.sleep(5 * (attempt + 1)); continue
                raise SystemExit(f"D1 HTTP {e.code}: {body}\n  на запросе: {sql[:120]} {params}")
    for i, (s, p) in enumerate(st, 1):
        q(s, p); time.sleep(0.2)
        if i % 100 == 0: print(f"  … {i}/{len(st)}", flush=True)
    return q


def main():
    st, n_rows, n_ent, n_new = build()
    print(f"реестр: {n_rows} позиций · личностей {n_ent} · новых {n_new} · запросов {len(st)}")
    if "--dry" in sys.argv:
        for s, p in st[:12]: print("  ", s[:110], p)
        return 0
    check = ("SELECT (SELECT COUNT(*) FROM dhama_roster) AS roster, "
             "(SELECT COUNT(*) FROM dhama_roster r WHERE r.entity_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM entities e WHERE e.id = r.entity_id)) AS broken, "
             "(SELECT COUNT(*) FROM entity_categories WHERE category = 'mahabhava-dhama') AS in_dhama, "
             "(SELECT COUNT(*) FROM entities WHERE dataset = ?) AS created")
    if "--sqlite" in sys.argv:
        c = run_sqlite(sys.argv[sys.argv.index("--sqlite") + 1], st)
        got = dict(zip(["roster", "broken", "in_dhama", "created"], c.execute(check, [DATASET]).fetchone()))
    else:
        q = run_d1(st); got = q(check, [DATASET])[0]
    print("итог:", got)
    ok = got["roster"] == n_rows and got["broken"] == 0 and got["in_dhama"] == n_ent and got["created"] == n_new
    print("✓ реестр залит и сходится" if ok else "✗ РАСХОЖДЕНИЕ с ожидаемым")
    return 0 if ok else 1


if __name__ == "__main__":
    sys.exit(main())

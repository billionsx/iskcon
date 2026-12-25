#!/usr/bin/env python3
"""Карточки личностей из «Гаура-ганоддеша-дипики»: текст по самим стихам.

Данные — docs/entity-registry/audit/ggd-cards.json: пары, сверенные с санскритским текстом, и перевод
каждого стиха. Для карточек начального уровня (bronze) этого свода:
  • в начало подробного текста встаёт раздел «В „Гаура-ганоддеша-дипике“» — перевод стиха и сам стих;
  • если карточка держалась на толковании имени («имя означает…»), весь её текст заменяется стихом:
    толкование писалось не по источнику (так «Джитамрита» получил смысл несуществующего имени).
Карточки silver/gold и карточки с подробным текстом иного устройства не трогаются. Идемпотентен.
Env: как у visits_media.py · DRY=1 — только посчитать и показать примеры.
"""
import json, os, re, sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "dhama"))
import visits_media as vm

D = json.loads((vm.ROOT / "docs" / "entity-registry" / "audit" / "ggd-cards.json").read_text(encoding="utf-8"))
V, PAIRS, CTX = D["verses"], D["pairs"], D["list_ctx"]
HEAD = "В «Гаура-ганоддеша-дипике»"
FILLER = re.compile(r"имя (его |её |ее )?(означает|указывает)|[Ии]мя (его|её|ее) (означает|указывает)")
dry = bool(os.environ.get("DRY"))

mine, other = {}, {}
for k, v in PAIRS.items():
    a, b = k.split(">")
    mine.setdefault(a, set()).add(v); mine.setdefault(b, set()).add(v)
    other.setdefault(a, []).append(b); other.setdefault(b, []).append(a)

names, last = {}, 0
while True:   # листаем по ключу (ЗКН-Ф027)
    part = vm.d1("SELECT id, entity_id, value FROM entity_names WHERE lang = 'ru' AND kind = 'canonical' AND id > ? ORDER BY id LIMIT 500", (last,))
    if not part: break
    last = part[-1]["id"]
    for r in part: names[r["entity_id"]] = r["value"]
    if len(part) < 500: break

stat = {"раздел добавлен": 0, "текст заменён стихом": 0, "уже стоит": 0, "не bronze": 0, "иное устройство": 0, "не из свода ГГД": 0}
shown = 0
for eid in sorted(mine):
    row = vm.d1("SELECT e.dataset, p.level, p.summary, p.longform FROM entities e JOIN entity_profiles p ON p.entity_id = e.id WHERE e.id = ?", (eid,))
    if not row: continue
    r = row[0]
    if not (r["dataset"] or "").startswith("Гаура-ганоддеша"): stat["не из свода ГГД"] += 1; continue
    if r["level"] != "bronze": stat["не bronze"] += 1; continue
    try: lf = json.loads(r["longform"] or "[]")
    except Exception: lf = None
    if not (isinstance(lf, list) and all(isinstance(x, dict) and "h" in x and "p" in x for x in lf)): stat["иное устройство"] += 1; continue
    vs = sorted(mine[eid])
    paras = []
    if len(vs) > 4:   # собирательная карточка: стихов много — даём только общий смысл перечня
        paras.append(CTX)
    else:
        for v in vs:
            if 199 <= v <= 207 and CTX not in paras: paras.append(CTX)
            paras.append(V[str(v)]["ru"]); paras.append(f"Стих {v}: {V[str(v)]['iast']}")
    see = [{"id": o, "t": names.get(o, o)} for o in dict.fromkeys(other[eid])][:6]
    sec = {"h": HEAD, "p": paras, "see": see}
    blob = (r["summary"] or "") + " " + json.dumps(lf, ensure_ascii=False)
    rest = [x for x in lf if x.get("h") != HEAD]
    if FILLER.search(blob):
        first = V[str(vs[0])]["ru"] if len(vs) <= 4 else CTX
        new_lf, kind = [sec], "текст заменён стихом"
        if not dry:
            vm.d1("UPDATE entity_profiles SET summary = ?, biography = ?, contribution = ?, longform = ?, updated_at = datetime('now') WHERE entity_id = ?",
                  (first, " ".join(p for p in paras if not p.startswith("Стих ")), f"Источник: «Гаура-ганоддеша-дипика» Кави Карнапуры, стих {', '.join(map(str, vs)) if len(vs) <= 4 else '194–207'}.",
                   json.dumps(new_lf, ensure_ascii=False), eid))
    elif len(rest) != len(lf) and lf and lf[0] == sec:
        stat["уже стоит"] += 1; continue
    else:
        new_lf, kind = [sec] + rest, "раздел добавлен"
        if not dry: vm.d1("UPDATE entity_profiles SET longform = ?, updated_at = datetime('now') WHERE entity_id = ?", (json.dumps(new_lf, ensure_ascii=False), eid))
    stat[kind] += 1
    if shown < 4: shown += 1; print(f"{eid} · {kind}: {json.dumps(sec, ensure_ascii=False)[:500]}", flush=True)
print("::notice::" + " · ".join(f"{k}: {v}" for k, v in stat.items()), flush=True)

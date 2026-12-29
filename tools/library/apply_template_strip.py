#!/usr/bin/env python3
"""Карточки свода ГГД, где под стихом остались только шаблонные слова: оставить стих.

Список — docs/entity-registry/audit/template-only-cards.json: карточки начального уровня, в прежних
разделах которых не названо ни одного имени, места или события, кроме собственного имени личности
(«преданный спутник…», «его преданность прославляется в традиции»), и объём этих разделов мал.
Такие слова писались не по источнику (Варуни-деви, супруга Баларамы по стиху 65, значилась
«преданной женщиной Враджа»). Остаются разделы со стихами; описание — перевод стиха.
"""
import json, os, sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "dhama"))
import visits_media as vm

IDS = json.loads((vm.ROOT / "docs" / "entity-registry" / "audit" / "template-only-cards.json").read_text(encoding="utf-8"))
KEEP = ("В «Гаура-ганоддеша-дипике»", "В «Чайтанья-чаритамрите» и «Чайтанья-бхагавате»")
dry = bool(os.environ.get("DRY")); n = 0
for eid in IDS:
    row = vm.d1("SELECT level, longform FROM entity_profiles WHERE entity_id = ?", (eid,))
    if not row or row[0]["level"] != "bronze": continue
    lf = json.loads(row[0]["longform"] or "[]")
    kept = [x for x in lf if isinstance(x, dict) and x.get("h") in KEEP]
    ggd = next((x for x in kept if x["h"] == KEEP[0]), None)
    if not ggd or len(kept) == len(lf): continue
    said = [p for p in ggd["p"] if not p.startswith("Стих ") and not p.startswith("Этот стих стоит в перечне")] or ggd["p"][:1]
    verses = [p.split(":")[0].replace("Стих ", "") for p in ggd["p"] if p.startswith("Стих ")]
    if not dry:
        vm.d1("UPDATE entity_profiles SET summary = ?, biography = ?, contribution = ?, longform = ?, updated_at = datetime('now') WHERE entity_id = ?",
              (said[0], " ".join(said), f"Источник: «Гаура-ганоддеша-дипика» Кави Карнапуры, стих {', '.join(verses) or '194–207'}.", json.dumps(kept, ensure_ascii=False), eid))
    n += 1
print(f"::notice::карточек очищено от шаблонных слов: {n} из {len(IDS)}", flush=True)

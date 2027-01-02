#!/usr/bin/env python3
"""Строки помощников → записи единой базы (docs/dhama/zapis.md).

    python3 tools/graph/convert.py <файл.jsonl> <тема> [> apps/web/src/dhama/graph/records/<тема>.jsonl]

Имена людей и мест остаются словами: ключи по именам находит сборка. Чего перевести нельзя, печатается в stderr.
"""
import json, re, sys

FACT = ("dimension", "number", "count", "material", "space", "system", "design", "document", "channel", "people", "archive", "unpublished", "chronology", "relief", "art")
# порядок важен: «opening_target» это план, а не открытие
TYPE = {"target": "plan", "deadline": "plan", "birth": "birth", "departure": "departure", "disappearance": "departure", "initiation": "initiation", "sannyasa": "initiation", "installation": "installation", "deity": "installation",
        "opening": "opening", "foundation": "foundation", "cornerstone": "foundation", "arrival": "arrival", "travel": "arrival", "lecture": "lecture", "letter": "letter", "book": "publication",
        "publication": "publication", "magazine": "publication", "press": "publication", "festival": "festival", "ceremony": "festival", "construction": "construction", "milestone": "construction", "pause": "construction",
        "plan": "plan", "inaugurated": "opening", "installed": "installation", "founding": "foundation", "restored": "foundation", "gbc": "decision", "appointment": "appointment", "guru": "appointment", "award": "award", "prediction": "prediction", "prophecy": "prediction", "meeting": "meeting", "conversation": "meeting"}


def convert(r, theme):
    n = re.sub(r"[^a-z0-9.-]+", "-", str(r.get("id", "")).lower()).strip("-")
    kind = (r.get("kind") or "").lower()
    out = {"key": f"event:{theme}-{n}", "kind": "event", "type": next((v for k, v in TYPE.items() if k in kind), "life"), "en": r.get("what_en", ""), "ru": r.get("what_ru", "")}
    other = "quote" if kind in ("quote", "memoir") or kind.endswith("_words") else "photo" if kind == "photo" else "fact" if kind in FACT or kind.startswith("material") or not r.get("date") and out["type"] == "life" else None
    if other:
        out["key"], out["kind"] = f"{other}:{theme}-{n}", other; out.pop("type")
    d = str(r.get("date") or "")
    if d and d.lower() != "none":
        out["date"] = d
        if r.get("date_to"): out["to"] = str(r["date_to"])
        out["precision"] = r.get("precision") or {4: "year", 7: "month", 10: "day"}.get(len(d), "about")
    if r.get("place"): out["place"] = r["place"]
    if r.get("people"): out["who"] = r["people"]
    out["source"] = {k: v for k, v in (("name", r.get("source")), ("url", r.get("url"))) if v}
    out["sure"] = "witness" if kind == "memoir" else "secondary" if r.get("weak") or "weak" in str(r.get("note", "")).lower() else "primary"
    if r.get("quote"): out["quote"] = {"text": r["quote"], "lang": r.get("quote_lang", "en"), "checked": r.get("quote_checked") in (True, "yes", "true")}
    if r.get("note"): out["note"] = r["note"]
    return out


if __name__ == "__main__":
    bad = 0
    for i, line in enumerate(open(sys.argv[1], encoding="utf-8"), 1):
        if not line.strip(): continue
        try:
            o = convert(json.loads(line), sys.argv[2])
            miss = [k for k in ("en", "ru") if not o[k]] + ([] if o["source"].get("name") else ["source"])
            if miss: print(f"строка {i}: нет {', '.join(miss)}", file=sys.stderr); bad += 1
            print(json.dumps(o, ensure_ascii=False))
        except ValueError as e:
            print(f"строка {i}: {e}", file=sys.stderr); bad += 1
    sys.exit(0 if not bad else 0)

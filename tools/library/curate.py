#!/usr/bin/env python3
"""Кураторские правки карточек личностей — чистые преобразования (без сети), чтобы проверять их на снимке.

Правило неизменности: дословный текст цитаты (t, translit) не меняется ничем, кроме починки сбоя
автозамены («!» когда-то превратилось в «Гауранга Лил»). Всё остальное — проза, заголовки, подписи.
Формат правки — docs/entity-registry/audit/curated/README.md.
"""
import json, re

BANG = re.compile(r"Гауранга Лил(?![а-яё])")
SKIP = {"t", "translit", "ref", "to", "id", "byId", "params", "orderIds", "realm", "collection"}
BOOK = "Шри Гаура-ганоддеша-дипика"
DISC = "Ученики Шрилы Прабхупады"


def walk(o, fn, key=None):
    """fn(key, str) -> str по всем строкам дерева."""
    if isinstance(o, dict): return {k: walk(v, fn, k) for k, v in o.items()}
    if isinstance(o, list): return [walk(v, fn, key) for v in o]
    return fn(key, o) if isinstance(o, str) else o


def fixold(s):
    """Кусок старого текста из правки приводится к вылеченному виду (правки писались по больному снимку)."""
    return heal([{"p": [s]}])[0]["p"][0]


def norm(s): return re.sub(r"[\s.,;:!—–-]+", " ", s or "").strip().lower()


def heal(o):
    """Общие сбои: «!», опечатка в названии книги, подпись комментариев после 10.13."""
    def f(k, s):
        s = re.sub(r"\[CCN [\d.]+\] ?", "", BANG.sub("!", s))   # [CCN 3.44] — внутренний шифр издания, читателю не нужен
        s = re.sub(r" ?<&> ?", " ", re.sub(r"-<&> ?", "-", s)) if "<&>" in s else s   # знак переноса из вёрстки книги
        s = re.sub(r"!(?=[А-ЯЁ«О])", "! ", s) if "!" in s and k in ("t", "p") else s
        return s if k in ("t", "translit") else s.replace("Шри Гаура ганнодеша дипика", BOOK)
    o = walk(o, f)
    def q(x):
        if isinstance(x, dict):
            r = x.get("ref") if isinstance(x.get("ref"), str) else ""
            m = re.search(r"(?:ШБ|Бхагаватам),? (\d+)\.(\d+)\.", r or "")
            if x.get("byId") == "prabhupada" and m and "коммент" in r and (int(m[1]) > 10 or (int(m[1]) == 10 and int(m[2]) > 13)):
                x["by"] = DISC; x.pop("byId", None)
            for s in x["see"] if isinstance(x.get("see"), list) else []:
                if isinstance(s, dict) and s.get("id") == "prabhupada": s["t"] = "Шрила Прабхупада"
            for v in x.values(): q(v)
        elif isinstance(x, list):
            for v in x: q(v)
    q(o); return o


def sections_of(lf):
    """Все списки разделов карточки (их можно менять на месте)."""
    if isinstance(lf, list): return [lf]
    out = []
    for t in lf.get("tabs", []):
        if t.get("sections"): out.append(t["sections"])
        out += [s["sections"] for s in t.get("subtabs") or [] if s.get("sections")]
    return out


def empty(sec): return not any(sec.get(k) for k in ("p", "list", "quotes", "quote", "cite", "see", "hierarchy", "catalog"))


def prune(lf):
    if isinstance(lf, list): return [s for s in lf if not empty(s)]
    for t in lf["tabs"]:
        if t.get("subtabs") is not None:
            for s in t["subtabs"]: s["sections"] = [x for x in s.get("sections") or [] if not empty(x)]
            t["subtabs"] = [s for s in t["subtabs"] if s["sections"] or s.get("rails") or s.get("cards")]
        if t.get("sections"): t["sections"] = [x for x in t["sections"] if not empty(x)]
    lf["tabs"] = [t for t in lf["tabs"] if t.get("subtabs") or t.get("sections") or t.get("rails") or t.get("cards")]
    return lf


def apply(row, fix, warn):
    """row: {summary, note, biography, contribution, longform(str)} → новый row."""
    new = dict(row)
    raw = (row.get("longform") or "").strip()
    lf = json.loads(raw) if raw else []
    lf = heal(lf)
    for k in ("summary", "biography", "contribution", "note"):
        if new.get(k): new[k] = heal({"p": new[k]})["p"]
    if not fix:
        new["longform"] = json.dumps(lf, ensure_ascii=False, separators=(",", ":")) if raw else row.get("longform")
        return new
    if fix.get("drop_tabs") and isinstance(lf, dict):
        labels = set(fix["drop_tabs"]); lf["tabs"] = [t for t in lf["tabs"] if t.get("label") not in labels]
        if not lf["tabs"]: lf = []
    for h in map(fixold, fix.get("drop_sections") or []):
        n = 0
        for secs in sections_of(lf):
            k = [s for s in secs if s.get("h") != h]; n += len(secs) - len(k); secs[:] = k
        if not n: warn(f"нет раздела «{h}»")
    for ref in map(fixold, fix.get("drop_quotes") or []):
        n = 0
        for secs in sections_of(lf):
            for s in secs:
                if s.get("quotes"):
                    k = [q for q in s["quotes"] if q.get("ref") != ref]; n += len(s["quotes"]) - len(k); s["quotes"] = k
        if not n: warn(f"нет цитаты «{ref}»")
    for h, ps in (fix.get("set_p") or {}).items():   # новый текст раздела вместо отписки
        n = 0
        for secs in sections_of(lf):
            for s in secs:
                if s.get("h") == h and not n: s["p"] = ps; n = 1
        if not n: warn(f"нет раздела «{h}»")
    for h in fix.get("move_last") or []:   # раздел связей — в конец своей вкладки, а не первым
        for secs in sections_of(lf):
            tail = [s for s in secs if s.get("h") == h]
            if tail: secs[:] = [s for s in secs if s.get("h") != h] + tail
    # старая строка обложки, повторённая в «Кто он», меняется вместе с обложкой
    if fix.get("summary"):
        olds = {norm(row.get("summary")), norm(row.get("note"))} - {""}
        lf = walk(lf, lambda k, s: fix["summary"] if k in ("p", "lead") and norm(s) in olds else s)
    for r in fix.get("replace") or []:
        r = {"old": fixold(r["old"]), "new": r["new"]}
        cnt = [0]
        def f(k, s, r=r):
            if k in SKIP or r["old"] not in s: return s
            cnt[0] += 1; return s.replace(r["old"], r["new"])
        lf = walk(lf, f)
        for k in ("biography", "contribution"):
            if k not in fix and new.get(k) and r["old"] in new[k]: new[k] = new[k].replace(r["old"], r["new"]); cnt[0] += 1
        if not cnt[0] and norm(r["old"]) not in {norm(row.get("summary")), norm(row.get("note"))}: warn(f"не найдено: «{r['old'][:70]}»")
    lf = prune(lf)
    add = [dict(s) for s in fix.get("add_sections") or []]
    if add:
        have = {s.get("h") for secs in sections_of(lf) for s in secs}
        add = [s for s in add if s.get("h") not in have]
        if isinstance(lf, list):
            pos = 0 if fix.get("add_first") else len([s for s in lf if s.get("h") != "Источники"])
            lf[pos:pos] = add
        else:
            t = lf["tabs"][0]
            host = next((s for x in lf["tabs"] for s in x.get("subtabs") or [] if s.get("label") == fix.get("add_to")), None) if fix.get("add_to") else None
            if host is None: host = (t.get("subtabs") or [t])[0]
            host.setdefault("sections", []); pos = 0 if fix.get("add_first") else min(1, len(host["sections"])); host["sections"][pos:pos] = add
    for k in ("summary", "biography", "contribution", "note"):
        if k in fix: new[k] = fix[k]
    new["longform"] = json.dumps(lf, ensure_ascii=False, separators=(",", ":")) if lf else ""
    return new

#!/usr/bin/env python3
"""Статьи для карточек писаний: где и как книга названа в книгах самой библиотеки (ЧЧ, ШБ, БГ, НН, ЧБ).

Только цитаты из книг, со ссылкой на стих; своего текста нет. Название ищется в кавычках-ёлочках.
Тёзки названий исключены руками (Анубхашья, Чайтанья-мангала, Субодхини). Работает по локальному зеркалу базы."""
import sqlite3, gzip, json, re
from collections import Counter, defaultdict
c = sqlite3.connect("mirror/m.sqlite")
d = json.load(gzip.open("lib/snap17.json.gz"))
E = {e["id"]: e for e in d["entities"]}
P = {r["entity_id"]: r for r in d["entity_profiles"]}
names = defaultdict(list)
for n in d["entity_names"]:
    if n["lang"] in ("ru", "alias", "en") and re.search("[А-Яа-я]", n["value"]): names[n["entity_id"]].append(n["value"])
SKIP = {"vedas", "puranas", "upanishads", "sb", "tlc", "ggd", "bg", "cc", "cb", "prabhupada-lilamrita", "mahabharata", "ramayana", "vedanta-sutra", "anubhashya", "iso", "cm"}
def norm(s):
    s = s.lower().replace("ё", "е")
    s = re.sub(r"[\s\-–—]+", "", s)
    s = re.sub(r"(.)\1+", r"\1", s)
    for a in ("дждж", "джж", "ддж"): s = s.replace(a, "дж")
    return s
targets = {}
for i, e in E.items():
    if e["type"] != "scripture" or i in SKIP or (P.get(i, {}).get("longform") or "").strip(): continue
    st = set()
    for n in names[i]:
        n = re.sub(r"^(Шри|Шримад)[\s\-]+", "", n.strip())
        k = norm(n)
        if len(k) < 8: continue
        st.add(k[:-1] if k[-1] in "ая" else k)
    if st: targets[i] = st
print(len(targets), "целей")
WORKS = {"cc": "«Шри Чайтанья-чаритамрите»", "sb": "«Шримад-Бхагаватам»", "bg": "«Бхагавад-гите как она есть»", "noi": "«Нектаре наставлений»", "iso": "«Шри Ишопанишад»", "cb": "«Шри Чайтанья-бхагавате»"}
ORDER = ["cc", "sb", "bg", "noi", "iso", "cb"]
rows = c.execute("select v.work_id, v.ref, t.translation, t.purport from verses v join verse_texts t on t.verse_id=v.id where v.work_id in ('cc','sb','bg','noi','iso','cb') and t.edition_id like '%-ru' order by v.work_id, v.ordinal").fetchall()
print(len(rows), "стихов")
hits = defaultdict(list)   # id -> [(work, ref, sentence)]
cnt = defaultdict(Counter)
TITLE = re.compile(r"«([^«»]{4,60})»")
for w, ref, tr, pu in rows:
    for kind, text in (("t", tr or ""), ("p", pu or "")):
        if "«" not in text: continue
        found = set()
        for m in TITLE.finditer(text):
            k = norm(re.sub(r"^(Шри|Шримад)[\s\-]+", "", m.group(1)))
            for i, st in targets.items():
                if any(k.startswith(s) and len(k) <= len(s) + 3 for s in st): found.add(i)
        if not found: continue
        sents = re.split(r"(?<=[.!?…»])\s+(?=[А-ЯЁ«„])", re.sub(r"(?<=[а-яё»][.!?])(?=[«А-ЯЁ])", " ", text.replace("\n", " ")))
        for i in found:
            cnt[i][w] += 1
            for s in sents:
                s = s.strip()
                if not (60 <= len(s) <= 380) or re.search(r"[\u0300-\u036f]", s) or s[-1] not in ".!?»)": continue
                ks = [norm(re.sub(r"^(Шри|Шримад)[\s\-]+", "", m.group(1))) for m in TITLE.finditer(s)]
                if any(k.startswith(x) and len(k) <= len(x) + 3 for k in ks for x in targets[i]):
                    hits[i].append((w, ref, s)); break
out = {}
for i in targets:
    if not cnt[i]: continue
    total = sum(cnt[i].values())
    parts = ", ".join("в %s — %d" % (WORKS[w], cnt[i][w]) for w in ORDER if cnt[i][w])
    name = re.sub(r"^(Шри|Шримад)[\s\-]+", "", names[i][0])
    p = ["В книгах библиотеки «%s» названа в %d %s: %s." % (name, total, "стихе и комментарии" if total == 1 else "стихах и комментариях", parts)]
    chosen, per = [], Counter()
    for w in ORDER:
        for (hw, ref, s) in hits[i]:
            if hw != w: continue
            ch = ref.rsplit(".", 1)[0]
            if per[ch] >= 2 or any(s == x[2] for x in chosen): continue
            per[ch] += 1; chosen.append((hw, ref, s))
            if len(chosen) >= 8: break
        if len(chosen) >= 8: break
    for (w, ref, s) in chosen: p.append("%s — %s" % (s, ref))
    if i == 'subodhini': p = [x for x in p if ' — ЧБ ' not in x]
    if len(p) < 2: continue
    out[i] = [{"h": "В книгах библиотеки", "p": p}]
json.dump(out, open("lib/scripture-articles.json", "w", encoding="utf-8"), ensure_ascii=False, indent=1)
print(len(out), "карточек;", sum(len(v[0]["p"]) - 1 for v in out.values()), "цитат")
for i in ("laghu-bhagavatamrita", "ujjvala-nilamani", "padyavali", "stava-mala"):
    if i in out: print(i, json.dumps(out[i], ensure_ascii=False)[:900], "\n")
print(sorted((sum(cnt[i].values()), i) for i in out))

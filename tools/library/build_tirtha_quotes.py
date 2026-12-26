#!/usr/bin/env python3
"""Святые места раздела «Дхама»: что о месте сказано в книгах самой библиотеки (ЧЧ, ШБ, НН, ЧБ).

Только цитаты со ссылкой на стих. Берутся места с однозначным именем: имя единственное среди мест, в нём есть
слово места (кунда, гхат, ван, двипа…), а в предложении о месте что-то сообщается. Работает по локальному зеркалу."""
import sqlite3, json, re
from collections import Counter, defaultdict
c = sqlite3.connect("mirror/m.sqlite")
PLACEWORD = re.compile(r"(кунд|гхат|саровар|ван[аы]?$|ван[аы]?[\s\-]|двип|тил[аы]|парват|[\s\-]ват[аы]|кшетр|грам|[\s\-]тал[аы]|бхаван|байтхак|куп[аы]?$|кхор|шил[аы]|гири|пахар|гамбхир|бакул|матх)", re.I)
BOOKS = {"cc": "Шри Чайтанья-чаритамрита", "sb": "Шримад-Бхагаватам", "noi": "Нектар наставлений", "cb": "Шри Чайтанья-бхагавата"}
ORDER = ["cc", "sb", "noi", "cb"]
TELL = re.compile(r"находи|располож|называ|назван|озер|\bлес|холм|храм|мест[оаеу]|берег|остров|деревн|пруд|гхат|дерев|обител|омы|пришел|пришёл|посети|побывал", re.I)
DANGLE = re.compile(r"^(Он|Она|Оно|Они|Его|Ее|Её|Их|Там|Тогда|Тем|Позже|Затем|Потом|Поэтому|Однако|Но|И|А|Этот|Эта|Эти|Это)\b")
def rx(name):
    parts = [re.escape(p[:-1]) + r"[а-яё]{0,3}" if len(p) > 4 and p[-1] in "аяыуеой" else re.escape(p) + r"[а-яё]{0,2}" for p in re.split(r"[\s\-]+", name)]
    return re.compile(r"(?<![А-Яа-яЁё\-])" + r"[\s\-]".join(parts) + r"(?![А-Яа-яЁё\-])")
rows_t = c.execute("select id, name from tirthas").fetchall()
def clean(n): return re.sub(r"\s*\(.*?\)", "", re.sub(r"^(Шри|Шримати)\s+", "", n)).strip()
cnt_name = Counter(clean(n).lower() for _, n in rows_t)
targets = {}
for i, n in rows_t:
    k = clean(n)
    if cnt_name[k.lower()] != 1 or len(k) < 9 or " и " in k or not PLACEWORD.search(k) or len(re.split(r"[\s\-]+", k)) > 3: continue
    targets[i] = (k, rx(k))
print(len(targets), "мест с однозначным именем из", len(rows_t))
rows = c.execute("select v.work_id, v.ref, t.translation, t.purport from verses v join verse_texts t on t.verse_id=v.id where v.work_id in ('cc','sb','noi','cb') and t.edition_id like '%-ru' order by v.work_id, v.ordinal").fetchall()
hits = defaultdict(list)
for w, ref, tr, pu in rows:
    text = ((tr or "") + " \n " + (pu or "")).replace("\n", " ")
    low = None
    for i, (k, r) in targets.items():
        if k[:5] not in text: continue
        if not r.search(text): continue
        sents = re.split(r"(?<=[.!?…»])\s+(?=[А-ЯЁ«„])", re.sub(r"(?<=[а-яё»][.!?])(?=[«А-ЯЁ])", " ", text))
        for s in sents:
            s = s.strip()
            if not (70 <= len(s) <= 340) or re.search(r"[\u0300-\u036f]", s) or s[-1] not in ".!?)" or s.count("«") != s.count("»") or s[0] in "«„" or DANGLE.match(s): continue
            m = r.search(s)
            if not m or re.match(r"\s+(дас|Маджум|Ачарь|Пандит|Тхакур)", s[m.end():m.end() + 12]) or not TELL.search(s): continue
            score = (3 if m.start() < 12 else 0) + (2 if re.search(r"находи|располож|называ", s, re.I) else 0) - len(s) / 400
            hits[i].append((score, w, ref, s))
out = {}
for i, hs in hits.items():
    src, used = [], set()
    for w in ORDER:
        per, paras = Counter(), []
        for (sc, hw, ref, s) in sorted((h for h in hs if h[1] == w), key=lambda h: -h[0]):
            ch = ref.rsplit(".", 1)[0]
            if per[ch] or s in used: continue
            per[ch] += 1; used.add(s); paras.append("%s — %s" % (s, ref))
            if len(paras) >= 3: break
        if paras: src.append({"book": BOOKS[w], "paragraphs": paras, "lib": True})
    if src: out[i] = src
json.dump(out, open("lib/tirtha-quotes.json", "w", encoding="utf-8"), ensure_ascii=False, indent=1)
print(len(out), "мест;", sum(len(s["paragraphs"]) for v in out.values() for s in v), "цитат")

#!/usr/bin/env python3
"""Статьи для карточек святых мест: что о месте сказано в книгах самой библиотеки (ЧЧ, ШБ, БГ, НН, ЧБ).

Только цитаты со ссылкой на стих; своего текста нет. Берутся предложения, где о месте что-то сообщается
(где находится, чем является, что там произошло), а не где оно просто упомянуто. Работает по локальному зеркалу."""
import sqlite3, gzip, json, re
from collections import Counter, defaultdict
c = sqlite3.connect("mirror/m.sqlite")
d = json.load(gzip.open("lib/snap17.json.gz"))
E = {e["id"]: e for e in d["entities"]}
P = {r["entity_id"]: r for r in d["entity_profiles"]}
names = defaultdict(list)
for n in d["entity_names"]:
    if n["lang"] in ("ru", "alias") and re.search("[А-Яа-я]", n["value"]): names[n["entity_id"]].append(n["value"].strip())
# имена, которые носят и не места (лес Мадхуван и т. п. — оставляем; «Санкет», «Равал», «Яват» слишком коротки и многозначны)
SKIP = {"sanket", "raval", "yavat", "vraja-mandala", "nilachala", "gambhira"}
def rx(name):
    parts = [re.escape(p[:-1]) + r"[а-яё]{0,3}" if len(p) > 4 and p[-1] in "аяыуеой" else re.escape(p) + r"[а-яё]{0,2}" for p in re.split(r"[\s\-]+", name)]
    return re.compile(r"(?<![А-Яа-яЁё\-])" + r"[\s\-]".join(parts) + r"(?![А-Яа-яЁё\-])")
targets = {}
for i, e in E.items():
    if e["type"] != "place" or i in SKIP or (P.get(i, {}).get("longform") or "").strip(): continue
    ns = [n for n in names[i] if len(n) >= 6]
    if ns: targets[i] = [rx(n) for n in ns]
def valid(text, m):
    """Тёзки места: Вриндаван дас Тхакур, Говардхана Маджумадар, Южная Матхура (Мадурай)."""
    after, before = text[m.end():m.end() + 24], text[max(0, m.start() - 12):m.start()]
    if re.match(r"\s+(дас|Маджум|Ачарь)", after) or re.search(r"(Южн\w+|Хираньи и)\s+$", before): return False
    return True
def find(i, text):
    for r in targets[i]:
        for m in r.finditer(text):
            if valid(text, m): return m
    return None
print(len(targets), "мест")
WORKS = {"cc": "«Шри Чайтанья-чаритамрите»", "sb": "«Шримад-Бхагаватам»", "bg": "«Бхагавад-гите как она есть»", "noi": "«Нектаре наставлений»", "cb": "«Шри Чайтанья-бхагавате»"}
ORDER = ["cc", "sb", "noi", "bg", "cb"]
TELL = re.compile(r"находи|располож|называ|назван|озеро|\bлес|холм|храм|мест[оае]|берег|остров|деревн|пруд|гхат|дерев|обител|земл", re.I)
rows = c.execute("select v.work_id, v.ref, t.translation, t.purport from verses v join verse_texts t on t.verse_id=v.id where v.work_id in ('cc','sb','bg','noi','cb') and t.edition_id like '%-ru' order by v.work_id, v.ordinal").fetchall()
cnt = defaultdict(Counter); hits = defaultdict(list)
for w, ref, tr, pu in rows:
    text = ((tr or "") + " \n " + (pu or "")).replace("\n", " ")
    found = [i for i in targets if find(i, text)]
    if not found: continue
    sents = re.split(r"(?<=[.!?…»])\s+(?=[А-ЯЁ«„])", re.sub(r"(?<=[а-яё»][.!?])(?=[«А-ЯЁ])", " ", text))
    for i in found:
        cnt[i][w] += 1
        for s in sents:
            s = s.strip()
            if not (70 <= len(s) <= 340) or re.search(r"[\u0300-\u036f]", s) or s[-1] not in ".!?)" or s.count("«") != s.count("»") or s.count("„") != s.count("“") or s[0] in "«„": continue
            m = find(i, s)
            if not m or not TELL.search(s): continue
            score = (3 if m.start() < 12 else 0) + (2 if re.search(r"находи|располож|называ", s, re.I) else 0) - len(s) / 400
            hits[i].append((score, w, ref, s))
out = {}
for i in targets:
    total = sum(cnt[i].values())
    if not total or not hits[i]: continue
    name = names[i][0]
    parts = ", ".join("в %s — %d" % (WORKS[w], cnt[i][w]) for w in ORDER if cnt[i][w])
    p = ["В книгах библиотеки это место названо в %d %s: %s." % (total, "стихе и комментарии" if total == 1 else "стихах и комментариях", parts)]
    chosen, per = [], Counter()
    for w in ORDER:
        for (sc, hw, ref, s) in sorted((h for h in hits[i] if h[1] == w), key=lambda h: -h[0]):
            ch = ref.rsplit(".", 1)[0]
            if per[ch] >= 1 or any(s == x["t"] for x in chosen): continue
            per[ch] += 1; chosen.append({"t": s, "ref": ref})
            if len([x for x in chosen]) >= 8 or sum(1 for x in chosen if x["ref"].split()[0] == ref.split()[0]) >= 5: break
        if len(chosen) >= 8: break
    out[i] = [{"h": "В книгах библиотеки", "p": p, "quotes": chosen}]
json.dump(out, open("lib/place-articles.json", "w", encoding="utf-8"), ensure_ascii=False, indent=1)
print(len(out), "карточек;", sum(len(v[0]["quotes"]) for v in out.values()), "цитат")

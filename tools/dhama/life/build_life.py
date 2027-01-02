"""Хронология жизни Шрилы Прабхупады для страницы /prabhupada.

Берёт общую таблицу хронологии (закрытая папка проекта) и отбор с переводом, пишет apps/web/src/dhama/persons/content/prabhupada/life/<год>.json.
Запуск: python3 tools/dhama/life/build_life.py <таблица.csv> <папка отбора>
Папка отбора: all.psv (ключ|важность|английский|русский, пусто = как в таблице), places.psv и lec.psv (как в таблице|русское|английское), fix.psv (правки поверх, ключ|- убирает строку).
Ключ строки: первые 8 знаков sha1(дата|событие). Новая строка таблицы, которой нет в отборе, на страницу не попадает и печатается числом: её надо посмотреть и перевести.
Из писем и посвящений берётся только число: адресатов и имён на странице нет.
"""
import argparse, collections, csv, hashlib, json, os, re
from fact_ids import load_years, carry_ids, write_years

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("table"); parser.add_argument("selection"); parser.add_argument("--id-map", help="Explicit one-time ID migration decisions for edited/new/removed facts")
args = parser.parse_args()
csv_path, d = args.table, args.selection
out = os.path.join(os.path.dirname(__file__), "../../../apps/web/src/dhama/persons/content/prabhupada/life")
rows = list(csv.DictReader(open(csv_path, encoding="utf-8-sig")))
key = lambda r: hashlib.sha1((r["Дата"] + "|" + r["Событие"]).encode()).hexdigest()[:8]
psv = lambda f: [l.rstrip("\n").split("|") for l in open(os.path.join(d, f), encoding="utf8") if l.strip()]

take = {a[0]: a[1:4] for a in psv("all.psv")}
for a in psv("fix.psv"):
    if a[1] == "-": take.pop(a[0], None)
    else: take[a[0]] = [a[1] or take[a[0]][0], a[2] or take[a[0]][1], a[3] or take[a[0]][2]]
place = {a[0]: (a[1], a[2]) for a in psv("places.psv")}
talk = {a[0]: (a[1] or a[0], a[2]) for a in psv("lec.psv")}
num = r"\d+(?:[.–\-, ]+\d+)*"
shape = {re.sub(num, "#", a): (a, *talk[a]) for a in talk}

EN = {"Radhagovinda": "Rādhā-Govinda", "Hari-śauri": "Hariśauri", "Ādikeśava": "Ādi-keśava", "Bhavatarini": "Bhavatāriṇī", "Kṛṣṇa-kānti": "Kṛṣṇakānti", "Nanda-kumāra": "Nandakumāra", "Rādhā-Vallabha": "Rādhāvallabha", "Paramananda": "Paramānanda",
      "Pishima": "Piśimā", "Pisimā": "Piśimā", "Sivananda": "Śivānanda", "Satadhanya": "Śatadhanya", "Kausalyā": "Kauśalyā", "Kartikeya": "Kārtikeya", "Hanuman": "Hanumān", "Damodara": "Dāmodara", "Patrika": "Patrikā", "Kurukshetra": "Kurukṣetra",
      "Gītā-nāgarī": "Gita-nagari", "Vaikuntha": "Vaikuṇṭha", "Vishnu": "Viṣṇu", "Tulasi": "Tulasī", "Baradrāja": "Baradraja", "Bhagatjī": "Bhagatji", "Haridāspur": "Haridaspur", "Hitsharan": "Hitsaran", "Kaliya": "Kāliya", "Koshi": "Kosi", "Gurvaṣṭaka": "Gurv-aṣṭaka",
      "Devanagari": "Devanāgarī", "Mondakini": "Mandākinī", "Jadurāṇī": "Yadurāṇī", "Rāya Rāma": "Rāyarāma", "Lalita Prasad": "Lalitā Prasāda", "Rādhā and Kṛṣṇa": "Śrīmatī Rādhārāṇī and Kṛṣṇa", "Gaurāṅga and Nitāi": "Gaurāṅga Mahāprabhu and Nityānanda Prabhu", "Gaurāṅga and Nityānanda": "Gaurāṅga Mahāprabhu and Nityānanda Prabhu",
      "“Śrīmatī Rādhārāṇī and Kṛṣṇa": "“Rādhā and Kṛṣṇa", "Śrī Śrī Śrīmatī": "Śrīmatī", "small Śrīmatī": "small Deity of Śrīmatī", "a small Deity of Śrīmatī Rādhārāṇī and Kṛṣṇa": "small Deities of Śrīmatī Rādhārāṇī and Kṛṣṇa"}
RU = [(r"(?<![«-])\b(маленьк\w+ )?Радх[аиуой]+ и Кришн", lambda m: (m[1] or "") + "Шримати Радхарани и Кришн"), (r"Гаурангу и Нитая", "Гаурангу Махапрабху и Нитьянанду Прабху"), (r"Гауранги и Нит(ая|ьянанды)", "Гауранги Махапрабху и Нитьянанды Прабху"),
      (r"Шри Шри Шримати", "Шримати"), (r"маленьких Шримати Радхарани и Кришну", "маленькие Божества Шримати Радхарани и Кришны"), (r"Джадуран", "Ядуран"), (r"Рая Рама", "Раярама"), (r"Мондакини", "Мандакини"), (r"Расавихари", "Расабихари"), (r"Хансадутт", "Хамсадутт"), (r"Ядувар", "Ядубар"),
      (r"\bгитара?\b", lambda m: m[0]), (r"\s+—\s+", ": "), (r"ё", "ё")]
def en(s):
    for a, b in EN.items(): s = re.sub(r"(?<![\w-])" + re.escape(a) + r"(?!\w)", b, s)
    return s.strip().rstrip(".") + ("" if s.strip()[-1:] in "?!…”" else ".") if s else s
def ru(s):
    for a, b in RU: s = re.sub(a, b, s)
    s = s.strip().rstrip(".;"); return s[:1].upper() + s[1:] + ("" if s[-1:] in "?!…" else ".")

years, miss, skipped = collections.defaultdict(list), set(), collections.Counter()
KIND = {"день": 0, "месяц": 1, "год": 2, "период": 0, "сезон": 1, "примерно": 3}
for r in rows:
    part, day, to = r["Раздел"], r["Дата"], r["До"]
    p = r["Место"].strip(); q = place.get(p) or place.get(re.match(r"^(.*?)\s*(?:\((.*)\))?$", p)[1]) or (None if not p else ("?", "?"))
    lost = bool(q and q[0] == "?"); q = None if lost else q
    where = [q[0], q[1]] if q and q[0] else None
    about = 1 if r["Точность"] == "примерно" else 0
    if part == "Рассказы и дневники":
        t = take.get(key(r))
        if not t: skipped["рассказ"] += 1; continue
        e = ["s", int(t[0]), ru(t[2] or r["Событие"]), en(t[1])]
    elif part == "Письма": 
        m = re.match(r"Письма \((\d+)\)", r["Событие"]); e = ["l", int(m[1]) if m else 1]
        if r["Событие"].startswith("Письмо, адресат") is False and not m: e = ["l", 1]
    elif part == "Посвящения": e = ["i", 1]
    else:
        s = r["Событие"]; hit = talk.get(s)
        if not hit:
            z = shape.get(re.sub(num, "#", s))
            if not z: skipped["запись без перевода"] += 1; print("нет:", s); continue
            a, b = re.findall(num, z[0]), re.findall(num, s); hit = [z[1], z[2]]
            for i in (0, 1):
                for x, y in zip(a, b): hit[i] = hit[i].replace(x, "\0" + y + "\0", 1) if x != y else hit[i]
                hit[i] = hit[i].replace("\0", "")
        if hit[0] == "-": skipped["запись скрыта"] += 1; continue
        e = ["r", 2, hit[0], hit[1]]
    if lost: miss.add(p)
    years[int(day[:4])].append([day, to if to != day else "", about, where, e])

if miss: print("нет места:", len(miss), sorted(miss)[:20])
previous = load_years(out); proposed = {}; tot = collections.Counter()
for y in sorted(years):
    # день: места и записи вместе; письма и посвящения сложены в одно число
    days = {}
    for day, to, about, where, e in years[y]:
        g = days.setdefault((day, to, about), {"d": day, **({"to": to} if to else {}), **({"a": 1} if about else {}), "e": [], "r": [], "l": 0, "i": 0})
        if e[0] == "l": g["l"] += e[1]; tot["писем"] += e[1]; g.setdefault("w", where) if where else None
        elif e[0] == "i": g["i"] += 1; tot["посвящений"] += 1; g.setdefault("w", where) if where else None
        else:
            row = [e[1], e[2], e[3], *(where or [])]; box = g["e" if e[0] == "s" else "r"]
            if not any(x[1] == e[2] and x[3:] == row[3:] for x in box): box.append(row); tot[e[0]] += 1
            if where: g["w"] = where if "w" not in g else g["w"]
    keep = [{k: v for k, v in g.items() if v} for g in sorted(days.values(), key=lambda g: (g["d"].ljust(10, " "), g.get("to", "")))]
    proposed[str(y)] = keep
# Never remove or rewrite the old chronology until all persistent IDs are accounted for.
decisions = json.load(open(args.id_map, encoding="utf8")) if args.id_map else None
proposed = carry_ids(previous, proposed, decisions)
write_years(out, proposed)
print(dict(tot), dict(skipped), len(years), "лет", sum(os.path.getsize(os.path.join(out, f)) for f in os.listdir(out)) // 1024, "КБ")

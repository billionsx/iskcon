#!/usr/bin/env python3
"""Хинди и бенгали в данных страниц: числа те же, что в английском, чужих букв нет, имена по канону, знаки свои.
Запуск: python3 tools/dhama/tongues_audit.py            (страницы личностей)
        python3 tools/dhama/tongues_audit.py файл.json …  (любые файлы с объектами {en, ru, hi, bn})
Печатает места для глаз; выпуск не останавливает: число в переводе бывает словом."""
import json, re, sys, glob, os
R = os.path.join(os.path.dirname(__file__), "../../apps/web/src/dhama/")
files = sys.argv[1:] or sorted(glob.glob(R + "persons/content/**/*.json", recursive=True)) + [R + "persons/ui.json"]
DEVA, BENG, CYR = re.compile(r"[\u0900-\u0963\u0966-\u097f]"), re.compile(r"[\u0980-\u09ff]"), re.compile(r"[А-Яа-яЁё]")
nums = lambda s: sorted(re.findall(r"\d+", re.sub(r"(?<=\d)[ \u00a0,.](?=\d{3})", "", s)))
CANON = {"hi": [(r"गौर (?:महाप्रभु|लीला)", "Гауранга, не Гаура"), (r"भक्तिसिद्धान्त सरस्वती(?! ठाकुर| गोस्वामी)", "полный титул"), (r"वेदी", "не алтарь"), (r"(?<!श्रीमती )(?<!श्री )राधारानी", "Шримати Радхарани"), (r"दास\b(?= का चैनल)", "dāsa")],
         "bn": [(r"ভক্তিসিদ্ধান্ত সরস্বতী(?! ঠাকুর| গোস্বামী)", "полный титул"), (r"বেদি|বেদী", "не алтарь"), (r"(?<!শ্রীমতী )(?<!শ্রী)রাধারানী", "Шримати Радхарани")]}
out = 0
def say(at, why, *s):
    global out; out += 1; print(f"{at}: {why}\n    " + "\n    ".join(x.replace("\n", " / ")[:260] for x in s))
def walk(o, at):
    if isinstance(o, list):
        for i, x in enumerate(o): walk(x, f"{at}[{i}]")
    elif isinstance(o, dict):
        if isinstance(o.get("en"), str) and isinstance(o.get("ru"), str):
            for l, own, other in (("hi", DEVA, BENG), ("bn", BENG, DEVA)):
                t = o.get(l)
                if not isinstance(t, str) or not t.strip(): say(at, f"нет {l}", o["en"]); continue
                if other.search(t) or CYR.search(t): say(at, f"{l}: чужие буквы", t)
                if nums(o["en"]) != nums(t) and nums(o["ru"]) != nums(t): say(at, f"{l}: числа не те", o["en"], t)
                if re.search(r"[\u0900-\u09ff]\.(?:\s|$|”)", t) and not re.search(r"(?:^|\s)\S{1,3}\.", t): say(at, f"{l}: точка вместо данды", t)
                if t.count("“") != t.count("”"): say(at, f"{l}: кавычки не парные", t)
                a, b = len(o["en"]), len(t)
                if a > 60 and not .45 < b / a < 1.6: say(at, f"{l}: длина {b} против {a}", o["en"], t)
                for rx, why in CANON[l]:
                    if re.search(rx, t): say(at, f"{l}: {why}", t)
        for k, v in o.items(): walk(v, f"{at}.{k}")
for f in files: walk(json.load(open(f)), os.path.relpath(f, R).replace("persons/content/", "").replace(".json", ""))
print(f"мест для глаз: {out}")

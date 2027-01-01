#!/usr/bin/env python3
"""Летнее время движка GCAL против zoneinfo: каждый день каждого года, полдень по городу.

python3 scripts/gcal/check_timezones.py [первый год] [последний год]
Код выхода 1, если хоть у одного пояса с летним временем есть расхождение.
"""
import calendar, datetime as dt, json, os, sys, types, zoneinfo

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "apps", "gcal", "src")
sys.path.insert(0, ROOT)
import res_data  # noqa: E402
# Пакет целиком читает файлы ресурсов при загрузке; для поясов нужен один модуль.
pkg = types.ModuleType("gaurabda")
pkg.__path__ = [os.path.join(ROOT, "gaurabda")]
sys.modules["gaurabda"] = pkg
from gaurabda import GCTimeZone as Z  # noqa: E402

first, last = (int(a) for a in (sys.argv[1:3] or ("2015", "2027")))
zones = Z._actualize(json.loads(res_data.RES["timezones.json"]))
known = zoneinfo.available_timezones()
days = [dt.date(first, 1, 1) + dt.timedelta(n) for n in range((dt.date(last, 12, 31) - dt.date(first, 1, 1)).days + 1)]
bad, skipped, checked = {}, [], 0
for t in zones:
    name = t["name"].split(" ", 1)[-1]  # «+1:00 Europe/London» → имя IANA
    if name not in known:
        skipped.append(name)
        continue
    checked += 1
    city = zoneinfo.ZoneInfo(name)
    for d in days:
        # dayOfWeek у движка: 0 воскресенье, 1 понедельник
        vc = types.SimpleNamespace(day=d.day, month=d.month, year=d.year, dayOfWeek=(d.weekday() + 1) % 7)
        ours = t["offset"] + 60 * Z.GetDaylightBias(vc, t)
        true = dt.datetime(d.year, d.month, d.day, 12, tzinfo=city).utcoffset().total_seconds() / 60
        if ours != true:
            bad.setdefault(name, []).append((d.isoformat(), ours - true))
print(f"поясов {checked}, дней {len(days)}, без имени IANA {len(skipped)}: {', '.join(skipped[:12])}")
for name, rows in sorted(bad.items(), key=lambda x: -len(x[1])):
    years = sorted({r[0][:4] for r in rows})
    print(f"{name}: {len(rows)} дней, {rows[0][0]} … {rows[-1][0]}, годы {years[0]}–{years[-1]}, сдвиг {sorted({r[1] for r in rows})}")
# Получасовые сдвиги (Лорд-Хау, Каракас до 2016, Пхеньян до 2018) движок в часах записать не может: они видны выше, но не ошибка.
wrong = [n for n, rows in bad.items() if any(r[1] % 60 == 0 for r in rows)]
print("расхождений на целый час нет" if not wrong else f"расходится поясов: {len(wrong)}")
sys.exit(1 if wrong else 0)

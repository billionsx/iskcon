#!/usr/bin/env python3
"""Адреса центров России, Беларуси, Украины и Казахстана: вернуть русское написание
(docs/entity-registry/audit/place-address-fixes.json).

Этот файл один для всех исправлений справочника. Поля записи, все необязательные, кроме адреса источника у новых:
address и name по-русски; address_en, city, country, continent по-английски; source (откуда исправление).
Координаты здесь не ставятся: их проверяют отдельно.


Справочник прошёл через латиницу и обратно: «Ленинградскй проспект», «Селскохозяиственнайа 36»,
«Сайнт Петерсбург», «стрит». Правится только написание — в двух таблицах (places и centers).
Заодно: шесть записей-образцов на английском получают русские названия, образец «Москва» без адреса
(повтор трёх настоящих московских храмов) убирается из показа. DRY=1 — только посчитать."""
import json, os, sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "dhama"))
import visits_media as vm

DRY = os.environ.get("DRY") == "1"
fx = json.loads((vm.ROOT / "docs/entity-registry/audit/place-address-fixes.json").read_text(encoding="utf-8"))
# Что стоит в базе до правки: по этим строкам правку можно вернуть.
print(json.dumps(vm.d1("SELECT continent, count(*) AS n FROM places GROUP BY 1"), ensure_ascii=False))
for pid, f in fx.items():
    if f.get("country"): print(pid, json.dumps(vm.d1("SELECT name_ru, address_ru, address, city, country, continent FROM places WHERE id = ?1", (pid,)), ensure_ascii=False))
a = b = 0
for pid, f in fx.items():
    p = vm.d1("SELECT id FROM places WHERE id = ?1", (pid,)); c = vm.d1("SELECT id FROM centers WHERE id = ?1", ("plc_" + pid,))
    if p:
        a += 1
        if not DRY: vm.d1("UPDATE places SET address_ru = COALESCE(?2, address_ru), name_ru = COALESCE(?3, name_ru), address = COALESCE(?4, address), city = COALESCE(?5, city), country = COALESCE(?6, country), continent = COALESCE(?7, continent) WHERE id = ?1", (pid, f.get("address"), f.get("name"), f.get("address_en"), f.get("city"), f.get("country"), f.get("continent")))
    if c:
        b += 1
        if not DRY: vm.d1("UPDATE centers SET address = COALESCE(?2, ?4, address), name = COALESCE(?3, name), city = CASE WHEN ?3 IS NOT NULL AND city = name THEN ?3 ELSE COALESCE(NULLIF(city, ''), ?5) END, country = COALESCE(NULLIF(country, ''), ?6) WHERE id = ?1", ("plc_" + pid, f.get("address"), f.get("name"), f.get("address_en"), f.get("city"), f.get("country")))
    if not p and not c: print(f"{pid}: нет записи")
SEED = {"ctr_mayapur": ("Маяпур — Шри Маяпур Чандродая Мандир", "Маяпур"), "ctr_vrindavan": ("Вриндаван — Шри Кришна-Баларам Мандир", "Вриндаван"),
        "ctr_manor": ("Бхактиведанта Мэнор", "Олденхем"), "ctr_brooklyn": ("Нью-Йорк — Шри Шри Радха-Говинда Мандир", "Нью-Йорк"),
        "ctr_juhu": ("Мумбаи — Джуху, Шри Шри Радха-Расабихари", "Мумбаи")}
if not DRY:
    for cid, (name, city) in SEED.items(): vm.d1("UPDATE centers SET name = ?2, city = ?3 WHERE id = ?1", (cid, name, city))
    vm.d1("UPDATE centers SET status = 'draft' WHERE id = 'ctr_moscow' AND address IS NULL")
print(f"::notice::адресов исправлено: в каталоге мест {a}, в каталоге центров {b}" + (" (пробный прогон)" if DRY else ""))

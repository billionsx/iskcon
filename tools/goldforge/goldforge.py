#!/usr/bin/env python3
"""
КУЗНИЦА ЗОЛОТА · конвейер онлайн-книги о личности.

    python3 tools/goldforge/goldforge.py forge jiva-goswami

Одна команда: паспорт имён → жатва по СЕМИ каналам → сборка книги → гейт →
запись в D1. Ни одного вопроса пользователю по дороге (ЗКН-П008: если скрипт
спрашивает «идти ли дальше» — значит он неполон, и чинить надо скрипт).

СЕМЬ КАНАЛОВ ЖАТВЫ (ЗКН-П001):
  k1 книги приложения · k2 архив библиотеки · k3 книги онлайн ·
  k4 бхаджаны приложения · k5 бхаджаны онлайн · k6 Википедия ·
  k7 сайты ИСККОН и связанные

ТРИ УРОВНЯ УВЕРЕННОСТИ (ЗКН-П009 — ничего не выбрасывается):
  strong    точное имя с титулом       → идёт в книгу
  candidate голое имя                  → идёт в бриф куратору
  homonym   нарицательное («джива»)    → остаётся в досье, в книгу не идёт

Стадии по отдельности: passport · harvest · compose · gate · publish · audit · sql.
"""
import argparse
import json
import re
import sys
import unicodedata
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from goldforge import canon, cardaudit, channels, compose, d1, gate, prose  # noqa: E402,F401
from goldforge.channels import CHANNELS, REQUIRED                 # noqa: E402

ROOT = Path(__file__).resolve().parents[2]
DOSSIERS = ROOT / "docs" / "dossiers"
PASSPORTS = DOSSIERS / "passports"
CARDS = ROOT / "data" / "pkl"

MIN_STEM = 4      # «Рупа», «Сита», «Джива» — четыре буквы. Пять их убивало
STOP = {"дас", "даса", "das", "dasa", "деви", "devi", "шри", "sri", "шрила", "srila",
        "госвами", "gosvami", "goswami", "тхакур", "thakura", "thakur", "прабху",
        "prabhu", "махарадж", "maharaja", "пандит", "pandita", "ачарья", "acarya",
        "acharya", "кавирадж", "kaviraja", "the", "of", "and"}
QUALIFIERS = ["госвами", "тхакур", "прабху", "пандит", "ачарья", "махарадж", "кавирадж",
              "дас", "деви", "свами", "goswami", "gosvami", "thakur", "thakura",
              "prabhu", "pandit", "acarya", "das", "dasa", "swami"]
ENDINGS = ["ы", "е", "у", "ой", "ою", "и", "ом", "а"]


def fold(s):
    s = (s or "").lower().replace("ё", "е")
    s = unicodedata.normalize("NFD", s)
    return "".join(c for c in s if not unicodedata.combining(c))


def stem(tok):
    t = fold(tok)
    while len(t) > MIN_STEM and t[-1] in "аеиоуыэюяaeiou":
        t = t[:-1]
    return t


STOP_STEMS = {stem(w) for w in STOP | {"свами", "swami", "svami", "муни", "muni", "бхатта", "bhatta", "манджари",
                                        "manjari", "гопи", "gopi", "сакхи", "sakhi", "гхош", "ghosh", "ghosa", "мишра",
                                        "mishra", "misra", "pandit", "maharaj", "махараджа", "кавираджа", "царь",
                                        "бабаджи", "babaji", "господь", "lord", "шримати", "srimati"}}


def declensions(name):
    """«Джива Госвами» → Джива/Дживы/Дживе/Дживу/Дживой… + « Госвами»."""
    toks = name.split()
    if len(toks) < 2:
        return [name]
    first, rest = toks[0], " ".join(toks[1:])
    base = first[:-1] if first[-1] in "аяьй" else first
    out = {name, "%s %s" % (first, rest)}
    for e in ENDINGS:
        out.add("%s%s %s" % (base, e, rest))
    return sorted(out)


def build_forms(names, extra=()):
    forms = set()
    for n in names:
        for tok in re.split(r"[\s\-·,\.]+", n or ""):
            f = fold(tok.strip())
            if not f or f in STOP or len(f) < MIN_STEM:
                continue
            s = stem(tok)
            # 26.12.2026: «Махараджа» в списке не было (там «махарадж»), и основой Махараджи Панду
            # становился титул — по нему находилась любая молитва со словом «Махараджа». Титул сверяем
            # по основе: в любом падеже и написании он не имя.
            if s in STOP_STEMS:
                continue
            if len(s) >= MIN_STEM:
                forms.add(s)
    for e in extra:
        if len(stem(e)) >= MIN_STEM:
            forms.add(stem(e))
    return sorted(forms)


def names_from_d1(eid):
    rows = d1.query("SELECT lang, value FROM entity_names WHERE entity_id=?1", [eid]) or []
    return [r["value"] for r in rows]


def genitive(full):
    """«Джива Госвами» → «Дживы Госвами». Титул не склоняем — он и так несклоняем."""
    toks = full.split()
    if not toks:
        return full
    f = toks[0]
    if f[-1] in "ая":
        g = f[:-1] + ("и" if f[-1] == "я" else "ы")
    elif f[-1] in "оеиуыэюй":
        g = f
    else:
        g = f + "а"
    return " ".join([g] + toks[1:])


def full_name(eid, names):
    ru = [n for n in names if re.search(r"[А-Яа-я]", n)]
    ru.sort(key=len, reverse=True)
    full = ru[0] if ru else (names[0] if names else eid)
    return full.split()[0], full


# ── passport ──────────────────────────────────────────────────────────────
def cmd_passport(a):
    names = names_from_d1(a.entity_id) if d1.available() else []
    names += (a.name or [])
    if not names:
        sys.exit("нет имён: ни в entity_names, ни в --name")
    pp = PASSPORTS / ("%s.json" % a.entity_id)
    old = json.loads(pp.read_text(encoding="utf-8")) if pp.exists() else {}
    # ПАСПОРТ КУРАТОРА СИЛЬНЕЕ АВТОМАТИКИ. У Господа автоформы дают основу
    # «кришн» — она стоит в десятках тысяч стихов как имя Самого Кришны.
    # У Шрилы Прабхупады «Прабхупада» — ТИТУЛ, его носил и его гуру. Такие
    # паспорта пишутся рукой и не пересобираются.
    if old.get("curated"):
        print("паспорт: %s (КУРИРОВАННЫЙ — не пересобираю)" % pp)
        print("  полное имя: «%s» · точных форм %d · основ %d"
              % (old["full"], len(old["strict"]), len(old["forms"])))
        return old
    short, full = full_name(a.entity_id, names)
    strict = sorted({s for n in names if re.search(r"[А-Яа-я]", n) and len(n.split()) > 1
                     for s in declensions(n)})
    # 26.12.2026: «Амбариша Махарадж» в текстах стоит как «Махараджа Амбариша» и «царь Амбариша» — титул
    # ВПЕРЕДИ. Точные формы знали только порядок карточки, и 146 найденных мест уходили в «широкие»:
    # в книгу не попадало ни одно. Для имён с титулом «Махарадж» добавляется и обратный порядок.
    # Тот же день, вечер: порог в 6 букв отсёк «Бали» и «Нанду» — у Бали Махараджа в книгу не вошла ни одна
    # глава Восьмой песни (там 74 стиха «Махараджа Бали»), у Нанды Махараджа вышло 2 тысячи знаков.
    # Титул впереди сам отсекает тёзок, поэтому порог — 4. Несклоняемое имя («Бали», «Притху», «Ними»)
    # идёт как есть, а склоняется титул: «Бали Махараджа», «Бали Махараджу».
    # 26.12.2026, вечер: у «Махараджи Какудми» кратким именем выходит ТИТУЛ («Махараджа»), и формы строились
    # из него: «царь Махараджа», «Махараджу Махараджа». По ним в карточки Какудми, Вришабхану и Кулашекхары
    # легли стих о Махарадже Парикшите и двадцать чужих молитв. Имя — то слово, что не титул.
    _TITLES = {"махараджа", "махарадж", "шри", "шрила", "шримати", "царь", "господь"}
    _own = [w for w in full.split() if w.lower() not in _TITLES]
    hero_word = short if short.lower() not in _TITLES else (_own[-1] if _own else "")
    if re.search(r"\bМахарадж[а]?\b", full) and len(hero_word) >= 4:
        if hero_word[-1] in "аяй":
            shapes = [hero_word[:-1] + t for t in ("а", "у", "ы", "е", "ой", "и")]
        elif hero_word[-1] in "иуоеэю":
            shapes = [hero_word]
        else:
            shapes = [hero_word + t for t in ("", "а", "у", "е", "ом")]
        fronts = ("Махараджа", "Махараджу", "Махараджи", "Махарадже", "царь", "царя")
        strict = sorted(set(strict) | {"%s %s" % (f, w) for f in fronts for w in shapes}
                        | {"%s Махарадж%s" % (w, t) for w in shapes[:1] for t in ("", "а", "у", "е", "ем", "и")})

    def _junk(form):
        """Форма из одних титулов («царь Махараджа») — не имя: по ней находится кто угодно."""
        return all(re.sub(r"(а|у|и|е|ы|ой|ом|ою|ем)$", "", w.lower()) in ("махарадж", "цар", "царь", "шри", "шрил", "господ", "госвам", "свам", "прабх", "тхакур")
                   or w.lower() in _TITLES for w in form.split())
    strict = [f for f in strict if not _junk(f)]
    old["strict"] = [f for f in (old.get("strict") or []) if not _junk(f)]
    if not strict and not old["strict"] and _junk(full):
        sys.exit("паспорт: у «%s» нет имени, кроме титула — формы не строю" % full)
    doc = {
        "entity_id": a.entity_id, "names": sorted(set(names)),
        "short": short, "full": full, "gen": genitive(full),
        "strict": sorted(set(strict + (old.get("strict") or []))) or [full],
        "forms": build_forms(names, a.form or []),
        "qualifiers": sorted(set((a.qualifier or []) + old.get("qualifiers", []) + QUALIFIERS)),
        "homonyms": sorted(set((a.homonym or []) + old.get("homonyms", []))),
        "excludes": sorted(set((a.exclude or []) + old.get("excludes", []))),
    }
    PASSPORTS.mkdir(parents=True, exist_ok=True)
    pp.write_text(json.dumps(doc, ensure_ascii=False, indent=2), encoding="utf-8")
    print("паспорт: %s" % pp)
    print("  полное имя: «%s»  ·  краткое: «%s»" % (doc["full"], doc["short"]))
    print("  имён %d · точных форм %d · основ %d"
          % (len(doc["names"]), len(doc["strict"]), len(doc["forms"])))
    print("  основы: %s" % ", ".join(doc["forms"]))
    return doc


def load_passport(eid):
    pp = PASSPORTS / ("%s.json" % eid)
    if not pp.exists():
        sys.exit("нет паспорта %s — сначала стадия passport" % pp)
    return json.loads(pp.read_text(encoding="utf-8"))


# ── harvest ───────────────────────────────────────────────────────────────
def cmd_harvest(a):
    doc = load_passport(a.entity_id)
    only = [x.strip() for x in (a.only or "").split(",") if x.strip()] or None
    findings = channels.harvest(doc, only=only, net=not a.offline)
    per_ch, per_tier = {}, {"strong": 0, "candidate": 0, "homonym": 0}
    for f in findings:
        c = per_ch.setdefault(f["ch"], {"n": 0, "chars": 0})
        c["n"] += 1
        c["chars"] += len(f["text"])
        per_tier[f["tier"]] = per_tier.get(f["tier"], 0) + 1
    DOSSIERS.mkdir(parents=True, exist_ok=True)
    out = DOSSIERS / ("%s.dossier.json" % a.entity_id)
    total = sum(len(f["text"]) for f in findings)
    out.write_text(json.dumps({
        "entity_id": a.entity_id, "passport": doc,
        "stats": {"passages": len(findings), "chars": total,
                  "per_channel": per_ch, "per_tier": per_tier},
        "findings": findings}, ensure_ascii=False, indent=1), encoding="utf-8")
    print("досье: %s" % out)
    print("  пассажей %d · материала %s симв."
          % (len(findings), format(total, ",").replace(",", " ")))
    print("\n  уверенность (ничего не выброшено):")
    print("    strong    точное имя      %5d  → в книгу" % per_tier["strong"])
    print("    candidate голое имя       %5d  → в бриф куратору" % per_tier["candidate"])
    print("    homonym   нарицательное   %5d  → не в книгу" % per_tier["homonym"])
    print("\n  каналы:")
    for c, title in CHANNELS.items():
        v = per_ch.get(c)
        got = ("%4d пасс. / %9s симв." % (v["n"], format(v["chars"], ",").replace(",", " "))
               if v else "НЕ СОБРАН")
        print("    %s %-16s %-38s %s" % ("✓" if v else "—", c, title[:38], got))
    miss = REQUIRED - set(per_ch)
    if miss:
        print("\n::warning::обязательные каналы пусты: %s" % ", ".join(sorted(miss)))
    return findings


def load_dossier(eid):
    dp = DOSSIERS / ("%s.dossier.json" % eid)
    if not dp.exists():
        sys.exit("нет досье %s — сначала harvest" % dp)
    return json.loads(dp.read_text(encoding="utf-8"))


def keep_source(eid):
    """Что переносим при перековке — РАБОТА ЧЕЛОВЕКА, а не то, что от неё осталось.

    Моя чистка «пустых секций» съела у Шрилы Прабхупады четыре курированных
    таба — «Ранние годы», «Вриндаван», «ИСККОН», «Книги»: в них была только
    авторская проза, без цитат. В базе их уже нет. Но есть резерв — карточка
    ДО кузницы. Берём главы оттуда И из базы: что уцелело, что курировали
    позже — всё вместе, по id, оригинал сильнее.
    """
    live = prev_card(eid) or {"tabs": []}
    prevp = DOSSIERS / ("%s.prev.json" % eid)
    if not prevp.exists():
        return live
    orig = json.loads(prevp.read_text(encoding="utf-8"))
    merged, seen = [], set()
    for t in orig.get("tabs", []) + live.get("tabs", []):
        tid = t.get("id")
        if tid in seen:
            continue
        seen.add(tid)
        merged.append(t)
    return {"tabs": merged}


def prev_card(eid):
    if not d1.available():
        return None
    r = d1.query("SELECT longform FROM entity_profiles WHERE entity_id=?1", [eid]) or []
    if not r or not r[0].get("longform"):
        return None
    try:
        o = json.loads(r[0]["longform"])
        return o if isinstance(o, dict) and o.get("tabs") else None
    except Exception:                                            # noqa: BLE001
        return None


# ── compose ───────────────────────────────────────────────────────────────
def cmd_compose(a):
    dos = load_dossier(a.entity_id)
    pp = dos["passport"]
    hero = {"short": pp.get("short") or a.entity_id, "full": pp.get("full") or a.entity_id,
            "gen": pp.get("gen") or pp.get("full") or a.entity_id}
    keep = keep_source(a.entity_id) if a.keep_old else None
    tiers = ("strong",) if not a.candidates else ("strong", "candidate")
    sel = dict(dos, findings=[f for f in dos["findings"] if f["tier"] in tiers])
    book, per_work, size = compose.build_fit(sel, hero, keep=keep)
    if per_work < compose.MAX_PER_WORK:
        print("  вес: потолок по книге снижен до %d — карточка обязана влезать (%s симв.)"
              % (per_work, format(size, ",").replace(",", " ")))
    ev = {compose.ref_of(f): f["text"] for f in sel["findings"]}
    if not a.no_prose:
        _, msg = prose.polish(book, hero["full"], ev)
        print("  проза: %s" % msg)
    CARDS.mkdir(parents=True, exist_ok=True)
    card = CARDS / ("%s.json" % a.entity_id)
    card.write_text(json.dumps(book, ensure_ascii=False, indent=1), encoding="utf-8")
    # Конвейер предъявляет гейту свою бухгалтерию: числа, которые он ПОСЧИТАЛ,
    # а не взял из источника. Всё прочее по-прежнему обязано иметь улику.
    (DOSSIERS / ("%s.counts.json" % a.entity_id)).write_text(
        json.dumps(sorted(compose.OWN_NUMBERS), ensure_ascii=False), encoding="utf-8")
    st = compose.stats(book)
    print("книга: %s" % card)
    print("  табов %d · суб-табов %d · секций %d · цитат %d · %s симв."
          % (st["tabs"], st["subtabs"], st["sections"], st["quotes"],
             format(st["chars"], ",").replace(",", " ")))
    brief(a.entity_id, dos)
    return book


def brief(eid, dos):
    """Бриф куратору: кандидаты и омонимы. Ничего не потеряно (ЗКН-П009)."""
    cand = [f for f in dos["findings"] if f["tier"] == "candidate"]
    hom = [f for f in dos["findings"] if f["tier"] == "homonym"]
    idle = [f for f in dos["findings"]
            if f["tier"] == "strong" and f["ch"] == "k1-books-app"
            and f.get("role") == "упоминание"]
    p = DOSSIERS / ("%s.brief.md" % eid)
    lines = ["# Бриф куратора · %s" % eid, "",
             "Материал, который конвейер НЕ внёс в книгу автоматически.",
             "Он не выброшен (ЗКН-П009) — он ждёт решения человека.", "",
             "## Пустые упоминания — имя есть, факта нет: %d" % len(idle), "",
             "ЗКН-П016: факт, который не даёт ни события, ни труда, ни учения, ни славы,",
             "ни связи, в книгу о личности не входит. Он здесь — реши сам.", ""]
    for f in idle[:60]:
        lines.append("- **%s** — %s" % (f["ref"], f["text"][:150].replace("\n", " ")))
    lines += ["", "## Кандидаты (голое имя — нужен взгляд куратора): %d" % len(cand), ""]
    for f in cand[:100]:
        lines.append("- **%s** · `%s` — %s"
                     % (f["ref"], f["ch"], f["text"][:170].replace("\n", " ")))
    lines += ["", "## Омонимы (нарицательное, в книгу не идут): %d" % len(hom), ""]
    for f in hom[:30]:
        lines.append("- %s · `%s`" % (f["ref"], f["ch"]))
    p.write_text("\n".join(lines), encoding="utf-8")
    print("  бриф: %s (кандидатов %d, омонимов %d)" % (p, len(cand), len(hom)))


# ── gate / audit ──────────────────────────────────────────────────────────
def cmd_gate(a):
    dos = load_dossier(a.entity_id)
    card = CARDS / ("%s.json" % a.entity_id)
    if not card.exists():
        sys.exit("нет книги %s — сначала compose" % card)
    book = json.loads(card.read_text(encoding="utf-8"))
    pp = dos["passport"]
    cf = DOSSIERS / ("%s.counts.json" % a.entity_id)
    gate.OWN_NUMBERS = set(json.loads(cf.read_text(encoding="utf-8"))) if cf.exists() else set()
    print("ГЕЙТ · %s" % a.entity_id)
    base = None
    if not a.no_ratchet:
        prevp = DOSSIERS / ("%s.prev.json" % a.entity_id)
        base = (json.loads(prevp.read_text(encoding="utf-8")) if prevp.exists()
                else prev_card(a.entity_id))
    bad = gate.run(book, dos, base, pp.get("short"), pp.get("full"))
    st = compose.stats(book)
    used = set(dos["stats"]["per_channel"])
    strong = dos["stats"]["per_tier"].get("strong", 0)
    # ЗОЛОТО = ИСТОЧНИКИ ИСЧЕРПАНЫ (ЗКН-Р003), а не «много букв».
    # Мерить покрытие долей ВСЕХ улик — ошибка: пассаж из Википедии или из
    # архива библиотеки цитатой стать НЕ МОЖЕТ (ЗКН-П004 — он идёт в прозу).
    # Считать его «непокрытым» — значит наказывать карточку за богатство
    # внешних источников. Мерим то, что ОБЯЗАНО было стать цитатой: стих,
    # комментарий и куплет из самого приложения.
    # ЗОЛОТО = исчерпаны факты, КОТОРЫЕ ЧТО-ТО ДАЮТ (ЗКН-П016 · Р003).
    # Считать покрытие по всем найденным пассажам — значит требовать, чтобы в
    # карточку попало и то, что закон намеренно отсеял: пустые упоминания.
    # Такой метрикой золото недостижимо, а карточка наказана за чистоту.
    from goldforge import role as _roles
    quotable = sum(1 for f in dos["findings"]
                   if f.get("tier") == "strong"
                   and f.get("ch") in ("k1-books-app", "k4-bhajans-app")
                   and f.get("kind") in ("translation", "purport", "bhajan")
                   and f.get("role", "качество") in _roles.IN_CARD)
    external = len(used & {"k2-archive", "k3-books-web", "k5-bhajans-web",
                           "k6-wikipedia", "k7-iskcon-web"})
    coverage = min(100.0, st["quotes"] / quotable * 100) if quotable else 0.0
    # 27.12.2026: «золото» получала книга из одной цитаты (Шригарбха — 172 знака, Картикея — одна цитата):
    # покрытие 100% от одной улики. Золото — это полнота, а не отсутствие материала: меньше десяти цитат — серебро.
    verdict = ("gold" if (not bad and not (REQUIRED - used) and coverage >= 85 and external >= 2
                          and st["quotes"] >= 10)
               else ("silver" if not bad else "bronze"))
    print("  " + "─" * 62)
    print("  каналов %d/%d (внешних %d) · цитируемых улик %d · цитат %d · ПОКРЫТИЕ %.0f%%"
          % (len(used), len(CHANNELS), external, quotable, st["quotes"], coverage))
    print("  ВЕРДИКТ: %s" % verdict)
    if bad:
        print("\n  НАРУШЕНИЙ: %d" % len(bad))
        for name, path, why in bad[:25]:
            print("    ✗ %-20s %-36s %s" % (name[:20], str(path)[:36], why[:66]))
        return 1, verdict
    print("  нарушений нет ✓")
    return 0, verdict


# ── publish ───────────────────────────────────────────────────────────────
def cmd_publish(a):
    rc, verdict = cmd_gate(a)
    if rc and not a.force:
        sys.exit("::error title=ГЕЙТ::книга не прошла гейт — публикация отменена")
    if a.dry:
        print("\n--dry: в D1 не пишу")
        return 0
    card = CARDS / ("%s.json" % a.entity_id)
    longform = card.read_text(encoding="utf-8")
    old = prev_card(a.entity_id)
    # 26.12.2026: у Сурдаса, Симантини-деви и Гопишвары в библиотеке не нашлось ничего — кузница собрала книгу
    # из одной строки «Кто он», стёрла прежний текст карточки и поставила «серебро». Книга беднее прежней
    # карточки не публикуется: прежний текст остаётся, личность идёт в отчёт как не выкованная.
    # прежний текст читается из базы как есть: prev_card отдаёт только выкованные книги, а карточка начального
    # уровня — простой список разделов, и первая версия этой проверки её не видела (Амбариша, Бхарата Махарадж)
    _raw = (d1.query("SELECT longform FROM entity_profiles WHERE entity_id=?1", [a.entity_id]) or [{}])[0].get("longform") or ""
    # мерим так, как база хранит: без отступов и переносов. Файл книги с отступами казался длиннее,
    # и четыре книги короче прежних карточек прошли (Шаранга Тхакур, Нимбаркачарья, две манджари).
    _new = len(json.dumps(json.loads(longform), ensure_ascii=False, separators=(",", ":")))
    _old = len(json.dumps(json.loads(_raw), ensure_ascii=False, separators=(",", ":"))) if _raw.strip() else 0
    if not a.force and _new < 6000 and _old * 1.15 > _new:
        sys.exit("::error title=ГЕЙТ::✗ книга беднее прежней карточки (%d против %d симв.) — публикация отменена"
                 % (_new, _old))
    prevp = DOSSIERS / ("%s.prev.json" % a.entity_id)
    # Резерв пишется ОДИН раз — это карточка ДО кузницы, работа человека.
    # Перековка не имеет права затереть её своей же прошлой сборкой.
    if old and not prevp.exists():
        prevp.write_text(json.dumps(old, ensure_ascii=False, indent=1), encoding="utf-8")
    if d1.query("UPDATE entity_profiles SET longform=json(?1), level=?2, "
                "updated_at=datetime('now') WHERE entity_id=?3",
                [longform, verdict, a.entity_id]) is None:
        sys.exit("нет доступа к D1 (CLOUDFLARE_API_TOKEN)")
    d1.query("INSERT INTO entity_profiles (entity_id, longform, level) "
             "SELECT ?1, json(?2), ?3 WHERE NOT EXISTS "
             "(SELECT 1 FROM entity_profiles WHERE entity_id=?1)",
             [a.entity_id, longform, verdict])
    print("\nЗАПИСАНО в D1 · %s · level=%s · %s симв."
          % (a.entity_id, verdict, format(len(longform), ",").replace(",", " ")))
    print("Карточка: https://gaurangers.com/%s" % a.entity_id)
    return 0


def cmd_forge(a):
    print("=" * 70)
    print("КУЗНИЦА · %s" % a.entity_id)
    print("=" * 70)
    # 27.12.2026: кузница сделана для личностей. У места (Годрумадвипа) она собрала вкладку «Вклад в Гауранга Лилу»
    # с разделом «Кто он». Место и писание куются своим шаблоном, которого пока нет, — здесь им отказ.
    if d1.available():
        _t = (d1.query("SELECT type FROM entities WHERE id=?1", [a.entity_id]) or [{}])[0].get("type")
        if _t and _t != "personality":
            sys.exit("::error title=ГЕЙТ::✗ %s — не личность (%s): кузница куёт только личностей" % (a.entity_id, _t))
    print("\n[1/5] ПАСПОРТ ИМЁН")
    cmd_passport(a)
    print("\n[2/5] ЖАТВА · 7 каналов")
    cmd_harvest(a)
    print("\n[3/5] СБОРКА КНИГИ")
    cmd_compose(a)
    print("\n[4/5] ГЕЙТ И [5/5] ПУБЛИКАЦИЯ")
    return cmd_publish(a)


def cmd_check(a):
    """ЗКН-П017 · проверить карточку, которая УЖЕ стоит в проде.

    Гейт судит сборку. Люди читают базу. Проверять надо базу.
    """
    ids = [x.strip() for x in a.entity_id.split(",") if x.strip()]
    worst = 0
    rows = []
    for eid in ids:
        pp = PASSPORTS / ("%s.json" % eid)
        if not pp.exists():
            print("  %-28s паспорта нет — пропускаю" % eid)
            continue
        res = cardaudit.audit(eid, json.loads(pp.read_text(encoding="utf-8")))
        if not res:
            print("  %-28s карточки в базе нет" % eid)
            continue
        cardaudit.report(eid, res)
        worst = max(worst, res["total"])
        rows.append((eid, res))
    if len(rows) > 1:
        print("\n" + "=" * 72)
        print("СВОДКА")
        print("=" * 72)
        print("  %-28s %6s %6s  %s" % ("личность", "цитат", "брак", "по статьям"))
        for eid, r in sorted(rows, key=lambda x: -x[1]["total"]):
            arts = ", ".join("%s:%d" % (k[:4], len(v)) for k, v in r["bad"].items() if v)
            print("  %-28s %6d %6d  %s" % (eid, r["quotes"], r["total"], arts or "чисто"))
    return 1 if worst else 0


def cmd_queue(a):
    """Очередь ковки: самые бедные карточки — первыми, уже выкованные — вон.

    `--since` отсекает тех, кого кузница уже прошла в эту волну. Без него
    самоцепочка ходила бы по кругу вечно: выкованная карточка становится
    богатой, уезжает в конец очереди — и через 700 шагов возвращается.
    """
    since = a.since or "1970-01-01"
    rows = d1.query(
        "SELECT e.id, coalesce(length(p.longform),0) AS n FROM entities e "
        "LEFT JOIN entity_profiles p ON p.entity_id=e.id "
        "WHERE e.type='personality' AND e.status='published' "
        "AND (p.updated_at IS NULL OR p.updated_at < ?1) "
        "ORDER BY n ASC, e.id LIMIT ?2", [since, int(a.limit or 730)]) or []
    print(",".join(r["id"] for r in rows))
    print("# в очереди: %d" % len(rows), file=sys.stderr)


def cmd_sql(a):
    doc = load_passport(a.entity_id)
    print("-- k1\nSELECT v.ref FROM verses v JOIN verse_texts vt ON vt.verse_id=v.id "
          "WHERE (%s) OR (%s);" % (d1.ors("vt.translation", doc["forms"]),
                                   d1.ors("vt.purport", doc["forms"])))
    print("\n-- k4\nSELECT slug, ord FROM prayer_verses WHERE %s;"
          % d1.ors("verse_text", doc["forms"]))


def main():
    ap = argparse.ArgumentParser(description="Кузница золота — онлайн-книга о личности")
    sub = ap.add_subparsers(dest="cmd", required=True)

    def common(p):
        p.add_argument("entity_id", nargs="?", default="")
        p.add_argument("--name", action="append")
        p.add_argument("--form", action="append")
        p.add_argument("--exclude", action="append")
        p.add_argument("--qualifier", action="append")
        p.add_argument("--homonym", action="append")
        p.add_argument("--only", default="")
        p.add_argument("--offline", action="store_true")
        p.add_argument("--keep-old", action="store_true")
        p.add_argument("--candidates", action="store_true")
        p.add_argument("--no-prose", action="store_true")
        p.add_argument("--no-ratchet", action="store_true")
        p.add_argument("--dry", action="store_true")
        p.add_argument("--force", action="store_true")
        p.add_argument("--since", default="")
        p.add_argument("--limit", default="")
        return p

    for name, fn in (("passport", lambda a: cmd_passport(a) and 0),
                     ("harvest", lambda a: cmd_harvest(a) and 0),
                     ("compose", lambda a: cmd_compose(a) and 0),
                     ("gate", lambda a: cmd_gate(a)[0]),
                     ("audit", lambda a: cmd_gate(a)[0]),
                     ("publish", cmd_publish),
                     ("forge", cmd_forge),
                     ("check", cmd_check),
                     ("queue", lambda a: cmd_queue(a) and 0),
                     ("sql", lambda a: cmd_sql(a) and 0)):
        common(sub.add_parser(name)).set_defaults(func=fn)
    a = ap.parse_args()
    sys.exit(a.func(a) or 0)


if __name__ == "__main__":
    main()

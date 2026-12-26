#!/usr/bin/env python3
"""
СБОРКА ОНЛАЙН-КНИГИ · досье → `entity_profiles.longform`.

Что здесь важно понять раз и навсегда.

**Цитата рождается в БД, а не в голове.** Текст стиха, комментария и куплета
берётся ИЗ D1 и кладётся в карточку без единой правки (ЗКН-П002 · ЗКН-БТ004).
Поэтому дословность тут не обещание, а свойство конвейера: чтобы её нарушить,
надо специально сломать код.

**Внешний источник не даёт дословной цитаты.** Википедия, сайты ИСККОН,
онлайн-книги и вторичная литература дают ФАКТ — и он идёт в прозу со ссылкой
на источник, но НИКОГДА не в кавычки как шастра (ЗКН-П004). Дословный блок
появляется только тогда, когда книга внесена в приложение и у цитаты есть `to`.

**Структура — не украшение.** Первый таб ВСЕГДА «Вклад в Гауранга Лилу»
(крит. 10 плейбука): смысл жизни героя — впереди хронологии, а не в приложении
к ней.

Формат рендера (`EntityPage.tsx`):
  {tabs:[{id,label,kicker,subtabs:[{id,label,sections:[
     {h, p:[…], quotes:[{t,translit?,ref,to,by,byId}], cite:[{ref}], see:[{id,t}]}
  ]}]}]}
"""
import json
import re
from pathlib import Path

from . import canon, d1, quality, role as roles
from .channels import WORKS, fold, pattern

MAX_PURPORT = 1000          # выдержка из комментария (дословная, не пересказ)
MAX_QUOTE = 1500            # «Прабхупада-шикшамрита» держит письма целиком — стена текста
MIN_QUOTE = 30              # «А.Ч. Бхактиведанта Свами» — подпись (3 слова), а не цитата
MIN_WORDS = 5               # стих может быть коротким, но он — фраза
# ═══ ВИД ИСТОЧНИКА. Раздел определяет РОЛЬ факта × ВИД ИСТОЧНИКА ═══════════
#
# Мало знать, ЧТО факт даёт. Надо знать, ОТКУДА он взят: письмо ученику — не
# шастра и не прославление, жизнеописание — не учение, а наставление — не житие.
# Без этой матрицы конвейер положил письмо Шрилы Прабхупады из «Шикшамриты» в
# раздел «Прославление · В шастрах».
NARRATIVE = {"cc", "cb", "cm", "br", "ndm", "spl", "gl"}    # рассказывают жизнь
EPIC = {"sb"}                                               # писание-повествование
DOCTRINE = {"bg", "bs", "iso", "noi", "brs", "ks", "rkgd", "vp",
            "siksastaka", "manah-siksa", "mukunda-mala-stotra"}   # учение, не сюжет
TEACHING = {"prabhupada-shikshamrita"}                      # письма и наставления
POPULAR = {"owk", "rv", "pop", "bbd", "poy", "sc", "tqk", "lob"}   # книги-беседы

# ЖИТИЕ — только там, где книга РАССКАЗЫВАЕТ. «Нектар преданности, глава 11 —
# Аспекты трансцендентного служения» это доктрина, а не эпизод биографии Рупы
# Госвами: глагол в тексте есть, события — нет.
LIFE_SRC = NARRATIVE | EPIC
SHASTRA = EPIC | DOCTRINE               # чем славят: писанием, не письмом
GLORY_SRC = NARRATIVE | EPIC | DOCTRINE
MAX_PER_SECTION = 14        # глава редко даёт больше — а если даёт, это уже не глава
MAX_PER_WORK = 180          # книга-о-герое не переписывается в карточку, а линкуется
MAX_CARD = 600_000          # воркер отдаёт longform ЦЕЛИКОМ: карточка обязана влезать
# Табы, которые СТРОИТ конвейер. Всё остальное в карточке — работа куратора.
FORGE_TABS = {"vklad-gauranga-lila", "zhitie", "trudy", "uchenie", "proslavlenie",
              "prabhupada", "kniga-o-nem", "istochniki", "upominaniya", "bhajany"}
TRANSLIT_MAP = {
    "а": "a", "б": "b", "в": "v", "г": "g", "д": "d", "е": "e", "ё": "e", "ж": "zh",
    "з": "z", "и": "i", "й": "y", "к": "k", "л": "l", "м": "m", "н": "n", "о": "o",
    "п": "p", "р": "r", "с": "s", "т": "t", "у": "u", "ф": "f", "х": "h", "ц": "ts",
    "ч": "ch", "ш": "sh", "щ": "sch", "ъ": "", "ы": "y", "ь": "", "э": "e", "ю": "yu",
    "я": "ya", " ": "-", "·": "-", ".": "-", ",": "", "«": "", "»": "",
}
LILA_LABEL = {"adi": "Ади", "madhya": "Мадхья", "antya": "Антья", "sutra": "Сутра",
              "shesha": "Шеша", "khanda": "Кханда"}
SITE_NAMES = {
    "wikipedia-ru": "Википедия (русская)", "wikipedia-en": "Википедия (английская)",
    "vaniquotes": "Vaniquotes — цитаты Шрилы Прабхупады",
    "vanisource": "Vanisource — исходные тексты BBT",
    "vanipedia": "Vanipedia", "vedabase": "Vedabase (BBT)",
    "iskcon-org": "iskcon.org — официальный сайт", "iskcon-news": "ISKCON News",
    "iskcon-desire-tree": "ISKCON Desire Tree", "gaudiya-history": "Gaudiya History",
    "harekrishna-ru": "harekrishna.ru", "kksongs": "Vaishnava Songbook (kksongs)",
    "vaishnavasongs": "Vaishnava Songs", "gaudiya-granthamandira": "Granthamandira",
}


def slugify(s):
    out = "".join(TRANSLIT_MAP.get(c, c if c.isalnum() else "-") for c in (s or "").lower())
    out = re.sub(r"-{2,}", "-", out).strip("-")
    return re.sub(r"[^a-z0-9-]", "", out) or "razdel"


def top_div(f):
    """Верхний уровень книги: `cc.madhya.19` → `madhya`; `sb.3.24` → `3`."""
    parts = (f.get("div") or "").split(".")
    return parts[1] if len(parts) > 1 else ""


DIV_WORD = {"sb": "Песнь", "spl": "Том", "br": "Волна", "cb": "Кханда"}


def div_label(f):
    """Верхний раздел книги называется по-своему: у ШБ — Песнь, у «Лиламриты» —
    ТОМ, а не Глава. Мелочь, которая выдаёт машину, не читавшую книгу."""
    t = top_div(f)
    if not t:
        return f.get("book") or f["src"]
    if t.isdigit():
        return "%s %s" % (DIV_WORD.get(f["src"], "Глава"), t)
    return "%s-лила" % LILA_LABEL.get(t, t.capitalize())


ABBR = re.compile(r"^[А-ЯЁA-Z]{1,6}(?=[\s\d])")


def locator(f):
    """«ЧЧ Мадхья 19.117» → «Мадхья 19.117». Аббревиатура книги снимается только
    если за ней ПРОБЕЛ или ЦИФРА — иначе срез съедает букву названия («ечать»).

    ЗКН-БТ003 — АДРЕС ЛЕЖИТ НЕ ВСЕГДА ПЕРЕД ЗАПЯТОЙ.
    У писания ссылка «ЧЧ Мадхья 19.117, перевод»: адрес В ПЕРВОМ сегменте, за
    запятой — вид текста. У бхаджана она обратная: «„Нама-санкиртана“, куплет 4»
    — в первом сегменте НАЗВАНИЕ, а адрес за запятой. Слепой `split(",")[0]`
    оставлял название и ВЫБРАСЫВАЛ куплет, а `ref_of` дописывал книгу спереди:
    получалось «Нама-санкиртана, „Нама-санкиртана“» — ссылка без стиха
    (7 таких уехало в карточку Дживы Госвами 29.07). Поэтому: если ссылка
    ОТКРЫВАЕТСЯ названием книги, локатор — это ОСТАТОК, а не голова."""
    ref = (f.get("ref") or "").strip()
    book = (f.get("book") or "").strip()
    if book:
        for head in ("«%s»" % book, book):
            if ref.startswith(head):
                return ref[len(head):].lstrip(" ,").strip()
    ref = ref.split(",")[0]
    return ABBR.sub("", ref).strip() or ref


def chapter_label(f):
    """Заголовок = НАЗВАНИЕ ГЛАВЫ из базы. Оно чистое; обрубок ссылки — нет."""
    book = f.get("book") or f["src"]
    title = (f.get("div_title") or "").strip()
    if title:
        return "%s · %s" % (book, title)
    loc = re.sub(r"\.\d+([-–]\d+)?$", "", locator(f)).strip()
    return "%s · %s" % (book, loc) if loc else book


def ref_of(f):
    """Как в эталоне `rupa-goswami`: «Книга, локатор, перевод|комментарий»."""
    base = f.get("ref") or ""
    book = f.get("book") or ""
    kind = {"translation": "перевод", "purport": "комментарий"}.get(f.get("kind"), "")
    parts = [x for x in (book, locator(f), kind) if x]
    return ", ".join(parts) if parts else base


def extract(text, forms, limit=MAX_PURPORT):
    """Выдержка ЦЕЛЫМИ предложениями (ЗКН-П021). Слово не режем никогда."""
    return quality.excerpt(text, pattern(forms), limit)



def quote_of(f, forms, ids_ok, used=None):
    """Цитата рождается в БД. Подпись — ЗАРАБАТЫВАЕТСЯ (ЗКН-П013 · П014).

    Раньше сюда безоговорочно ставился «повествователь книги». Это и породило
    Вриндавана даса Тхакура, рассказывающего о Шриле Прабхупаде. Теперь подпись
    проходит проверку анахронизмом, а не проходит — снимается вместе с цитатой:
    ссылка на источник остаётся правдой, ложное свидетельство — нет.
    """
    # ЗКН-П016: факт без роли — факт, который ничего не даёт. Он не цитируется.
    # Это ПОСЛЕДНИЙ рубеж: даже если сборка ошибётся разделом, свалка не пройдёт.
    if f["ch"] == "k1-books-app" and f.get("role") not in roles.IN_CARD:
        return None
    ref = ref_of(f)
    if used is not None:
        if ref in used:
            return None                    # ЗКН-П003: 0 дублей ссылок
        used.add(ref)
    lim = quality.MAX_PURPORT if f["kind"] == "purport" else quality.MAX_VERSE
    t = extract(f["text"], forms, lim)
    # ЗКН-П021: цитата — ВЫСКАЗЫВАНИЕ. Не стена, не обрывок списка, не шапка письма.
    if quality.worthy(t):
        return None
    # ЦИТАТА ОБЯЗАНА НЕСТИ ФАКТ. Роль присвоена ПАССАЖУ, а в карточку идёт
    # ВЫРЕЗКА из него. Бывает, что факт остался за краем окна — и на экран
    # выходит абзац, где имя есть, а смысла нет. Проверяем то, что УВИДИТ ЧЕЛОВЕК.
    if f["ch"] == "k1-books-app" and len(t) < len(f["text"]):
        keep_roles = roles.IN_CARD
        if roles.classify(t, pattern(forms), ()) not in keep_roles:
            return None
    why = canon.anachronism(t, f.get("byId"))
    if why:
        return None                        # ЗКН-П014: ложное свидетельство — вон
    if used is not None:
        key = "t:" + re.sub(r"\W+", "", t)[:80]
        if key in used:
            return None                    # тот же текст под другой ссылкой — дубль
        used.add(key)
    q = {"t": t, "ref": ref}
    if f.get("translit"):
        q["translit"] = f["translit"]
    if f.get("to"):
        q["to"] = f["to"]
    if f.get("by"):
        q["by"] = canon.clean_card_text(f["by"])     # ЗКН-И004: никаких «А.Ч.»
        if f.get("byId") and f["byId"] in ids_ok:
            q["byId"] = f["byId"]
    return q


OWN_NUMBERS = set()          # числа, посчитанные конвейером (не факты источника)


def section(h, p, quotes=None, cite=None, see=None, hero=None):
    quotes = [q for q in (quotes or []) if q]          # снятые дубли отсеиваются
    for line in (p or []):
        OWN_NUMBERS.update(re.findall(r"\d{2,6}", str(line)))
    s = {"h": canon.clean_card_text(canon.enforce_hero(h, *hero) if hero else h)}
    if p:
        s["p"] = [canon.clean_card_text(canon.enforce_hero(x, *hero) if hero else x) for x in p]
    if quotes:
        s["quotes"] = quotes
    if cite:
        s["cite"] = cite
    if see:
        s["see"] = see
    return s


def verified_ids(cands):
    """byId обязан существовать в `entities` — иначе ссылка ведёт в никуда."""
    cands = sorted({c for c in cands if c})
    ck = ("ids", tuple(cands))
    if ck in _CACHE:
        return _CACHE[ck]
    if not cands or not d1.available():
        return set()
    ok = set()
    for chunk in d1.chunks(cands, 60):
        inlist = ",".join("'" + c.replace("'", "''") + "'" for c in chunk)
        for r in (d1.query("SELECT id FROM entities WHERE id IN (%s)" % inlist) or []):
            ok.add(r["id"])
    _CACHE[ck] = ok
    return ok


def graph_see(hero, ids_ok, limit=12):
    if not d1.available():
        return []
    rows = d1.query(
        "SELECT r.to_id AS id, coalesce((SELECT value FROM entity_names n WHERE n.entity_id=r.to_id "
        "AND n.lang='ru' LIMIT 1), r.to_id) AS t, r.relation FROM entity_relations r "
        "WHERE r.from_id=?1 LIMIT 60", [hero]) or []
    out, seen = [], set()
    for r in rows:
        if r["id"] in seen or r["id"] == hero:
            continue
        seen.add(r["id"])
        out.append({"id": r["id"], "t": r["t"]})
        if len(out) >= limit:
            break
    return out


def own_work_ids(hero):
    """id книг, автор которых — герой. Его слово живёт только в его книгах."""
    if not d1.available():
        return set()
    ck = ("own", hero)
    if ck not in _CACHE:
        _CACHE[ck] = {r["id"] for r in (d1.query(
            "SELECT id FROM book_catalog WHERE author_entity_id=?1", [hero]) or [])}
    return _CACHE[ck]


def own_works(hero):
    """Его книги в библиотеке. slug бывает пуст — тогда ссылки нет, но труд назван."""
    if not d1.available():
        return []
    return d1.query("SELECT title, slug FROM book_catalog WHERE author_entity_id=?1 "
                    "AND title IS NOT NULL ORDER BY sort", [hero]) or []


_CACHE = {}


def build_fit(dossier, hero_names, keep=None):
    """Собрать книгу, ужимая потолок по книгам, пока карточка не влезет.

    У Шрилы Прабхупады «Лиламрита» — 8 585 стихов, у Гауранги Махапрабху три
    полных жизнеописания. Без этого карточка вырастет в мегабайты, и страница,
    которая грузит longform целиком, встанет колом на телефоне.
    """
    for per_work in (MAX_PER_WORK, 120, 80, 50, 30, 20):
        book = build(dossier, hero_names, keep=keep, per_work=per_work)
        size = len(json.dumps(book, ensure_ascii=False))
        if size <= MAX_CARD:
            return book, per_work, size
    return book, 20, size


def cap(pool, per_work=MAX_PER_WORK):
    """Отобрать самое плотное по книге. Остальное — в бриф, не в мусор."""
    by_work, out, cut = {}, [], {}
    for f in sorted(pool, key=lambda x: (-len(x.get("text", "")), x.get("ordinal", 0))):
        w = f["src"]
        by_work.setdefault(w, []).append(f)
    for w, fs in by_work.items():
        out += fs[:per_work]
        if len(fs) > per_work:
            cut[w] = (len(fs) - per_work, fs[0].get("book") or w)
    return out, cut


SOURCE_HEADS = ("В «Гаура-ганоддеша-дипике»", "В «Чайтанья-чаритамрите» и «Чайтанья-бхагавате»", "В «Радха-Кришна-ганоддеша-дипике»",
                "В «Шримад-Бхагаватам»", "В «Шрила Прабхупада-лиламрите»")   # 26.12.2026: у Шридамы раздел со стихами «Бхагаватам» терялся


def build(dossier, hero_names, keep=None, per_work=MAX_PER_WORK):
    """Досье → КНИГА О ЛИЧНОСТИ.

    ЗКН-П016. Раздел карточки определяет РОЛЬ факта, а не книга, в которой он
    лежит. Факт, который не даёт ни события, ни труда, ни учения, ни славы, ни
    связи, В КАРТОЧКУ НЕ ВХОДИТ — он уходит в бриф куратору.

    Прежняя сборка была свальщиком: «все стихи, где встретилось имя», разложенные
    по книгам и главам. Сто цитат, из которых девяносто не говорят о герое ничего.
    """
    hero = dossier["entity_id"]
    full = hero_names["full"]
    short = hero_names["short"]
    gen = hero_names.get("gen") or full
    HN = (short, full)
    _sm = ""
    if d1.available():
        _r = d1.query("SELECT summary FROM entity_profiles WHERE entity_id=?1", [hero])
        _sm = ((_r or [{}])[0].get("summary") or "")
    # род не всегда виден по имени и первой строке (Ганга, Йогамайя, Путана, Гандхари, Сатьябхама
    # вышли с «Кто он») — такие героини названы поимённо.
    FEM_IDS = {"ganga", "yamuna", "yogamaya", "putana", "gandhari", "satyabhama", "padmavati", "subhadra",
               "rukmini", "devaki", "yashoda", "rohini", "kunti", "draupadi", "sita", "lakshmi", "radha",
               "paurnamasi", "damayanti", "shachi", "vishnupriya", "lakshmipriya", "jahnava", "vasudha",
               "lalita", "vishakha", "champakalata", "chitra", "tungavidya", "indulekha", "rangadevi", "sudevi",
               "savitri", "sati", "parvati", "durga", "aditi", "diti", "devahuti", "anasuya", "arundhati",
               "kubja", "trivakra", "mandodari", "shurpanakha", "tara", "ahalya", "shakuntala", "urvashi",
               "jambavati", "kalindi", "mitravinda", "nagnajiti", "bhadra", "lakshmana-devi", "uttara",
               "madri", "satyavati", "amba", "kaikeyi", "kaushalya", "sumitra", "mirabai", "gangamata-gosvamini"}
    fem = bool(hero in FEM_IDS or re.search(r"(?i)(деви|даси|-гопи|манджари|шримати|госвамини|тхакурани)", full)
               or re.match(r"(?i)\s*(приёмная |вечная |первая |вторая |главная |старшая |младшая )?(мать|мама|супруга|жена|царица|дочь|сестра|подруга|богиня|гопи|няня|кормилица|служанка|бабушка|племянница|царевна|ведьма|демоница|вдова|невеста|добродетельная царица|священная река)\b", _sm))
    F = [f for f in dossier["findings"] if f.get("tier") != "homonym"]
    forms = dossier["passport"]["forms"]
    ids_ok = verified_ids([f.get("byId") for f in F] + [hero])
    used = set()
    if keep:
        # Реестр бережёт цитаты КУРАТОРА — чтобы машина не повторила их вторым
        # экраном. Но свои собственные прошлые цитаты машина обязана пересобрать
        # заново: подмешав их сюда, перековка выбрасывала всё, что нашла, как
        # «дубли» — и карточка молча худела с 233 цитат до 59.
        curated = {"tabs": [t for t in keep.get("tabs", [])
                            if t.get("id") not in FORGE_TABS]}
        used |= {q["ref"] for _p, k, q in _walk_quotes(curated) if q.get("ref")}
    see = graph_see(hero, ids_ok)
    slugmap = work_slugs()

    # Книга, чей ГЕРОЙ — он сам: там пустых упоминаний не бывает, там житие.
    own = own_work_ids(hero)
    for f in F:
        if f["ch"] != "k1-books-app":
            continue
        about_him = WORKS.get(f["src"], {}).get("about") == hero
        his_book = f["src"] in own
        if (about_him or his_book) and f.get("role") in ("упоминание", "перечисление"):
            f["role"] = "актор"          # его книга или книга о нём — там нет пустот
        elif about_him and f.get("role") == "качество":
            f["role"] = "актор"

    def pick(ch, kind=None, role=None):
        out = [f for f in F if f["ch"] == ch]
        if kind:
            out = [f for f in out if f["kind"] == kind]
        if role:
            out = [f for f in out if f.get("role") in role]
        return out

    # ЗАКОН НЕОБХОДИМОСТИ: в карточку идут ТОЛЬКО роли, которые что-то дают
    # АВТОРСТВО решает, чьё это слово. «По ту сторону рождения и смерти» —
    # книга Шрилы Прабхупады, и цитата оттуда НЕ становится «словом Рупы
    # Госвами» только потому, что он там действует.
    mine = own
    actor_all = pick("k1-books-app", "translation", ("актор",))
    speech = [f for f in F if f["ch"] == "k1-books-app" and f["src"] in mine
              and f["kind"] == "translation" and f.get("role") in roles.IN_CARD]
    actor = [f for f in actor_all if f["src"] in LIFE_SRC and f["src"] not in mine]
    told = [f for f in actor_all if f["src"] in (TEACHING | POPULAR)
            and f["src"] not in mine]                # о нём рассказывает Прабхупада
    labour = pick("k1-books-app", "translation", ("труд",))
    author = [f for f in pick("k1-books-app", "translation", ("авторитет",))
              if f["src"] not in mine]
    glory = [f for f in pick("k1-books-app", "translation", ("качество",))
             if f["src"] in GLORY_SRC and f["src"] not in mine]
    purports = pick("k1-books-app", "purport", roles.IN_CARD)
    bhajans = pick("k4-bhajans-app")
    archive = pick("k2-archive")
    online = [f for f in F if f["ch"] in ("k3-books-web", "k5-bhajans-web",
                                          "k6-wikipedia", "k7-iskcon-web")]

    actor, cut_a = cap(actor, per_work)
    purports, cut_p = cap(purports, per_work)
    tabs = []

    # ── ТАБ 0 · ВКЛАД В ГАУРАНГА ЛИЛУ ────────────────────────────────────
    #
    # ЗКН-П022. Этот раздел отвечает на ОДИН вопрос: ЧТО ЧЕЛОВЕК ДАЛ ЛИЛЕ.
    # Список его книг и заглушка «Личности, с которыми он связан в источниках»
    # — не ответ. Это метаданные, выставленные на место смысла.
    #
    # Если куратор УЖЕ написал ответ (главы «Ачарья», «Наследие», «Пророчества»),
    # машина НЕ строит свой таб: она не соревнуется с человеком и не ставит
    # пустышку перед его текстом. Карточка открывается его главой.
    #
    # Если куратор не писал — машина даёт то, что может предъявить честно:
    # кто он в лиле (из графа), его труды (кликабельно) и слово шастры о нём.
    has_chapters = bool(keep and [t for t in keep.get("tabs", [])
                                  if t.get("id") not in FORGE_TABS])
    books = own_works(hero)
    own_bhajans = sorted({f["book"] for f in bhajans if f.get("byId") == hero})
    top = sorted([f for f in purports if f.get("role") in ("качество", "авторитет")],
                 key=quality.rank)[:4]
    if not has_chapters:
        vk = []
        note = (d1.query("SELECT note FROM entities WHERE id=?1", [hero])
                if d1.available() else None)
        txt = (note or [{}])[0].get("note") if note else None
        # 26.12.2026: у 22 карточек ответом на «кто он» стояла служебная пометка свода —
        # «тождество в Гауранга Лиле (ГГД 86)». Это адрес, а не ответ: берём строку карточки.
        if txt and re.match(r"\s*тождество в ", txt):
            txt = None
        # 24.12.2026: у 323 личностей из 730 пометка (note) пуста — таб «Вклад» не строился, карточка
        # открывалась «Житием», и гейт ЗКН-П018 справедливо её отклонял (20 отказов из 25 в первых
        # пакетах алтаря). Ответ на вопрос «кто он в лиле» у них есть — это опубликованная краткая
        # строка карточки (entity_profiles.summary). Берём её, когда пометки нет.
        if not txt and d1.available():
            sm = d1.query("SELECT summary FROM entity_profiles WHERE entity_id=?1", [hero])
            txt = ((sm or [{}])[0].get("summary") or "").strip() or None
        # 26.12.2026: у Яшоды стояло «Кто он в Гауранга Лиле» и «Слово шастры о нём». Род — по имени и
        # краткой строке; лила — по своду, в котором личность стоит (Гауранга Лила только у спутников Гауранги).
        ds = ""
        if d1.available():
            dr = d1.query("SELECT dataset FROM entities WHERE id=?1", [hero])
            ds = ((dr or [{}])[0].get("dataset") or "")
        who = "Кто она" if fem else "Кто он"
        lila = " в Гауранга Лиле" if "Гауранга Лила" in ds or not ds else (" в Кришна Лиле" if "Кришна Лила" in ds else "")
        if txt:
            vk.append(section(who + lila, [txt], hero=HN))
        # 26.12.2026: разделы со стихами, записанные сверкой библиотеки (стих «Гаура-ганоддеша-дипики»
        # с переводом, стихи ЧЧ и ЧБ, места «Радха-Кришна-ганоддеша-дипики»), кузница стирала вместе
        # со всем прежним текстом. Это первоисточник о герое — переносим как есть.
        if d1.available():
            old = d1.query("SELECT longform FROM entity_profiles WHERE entity_id=?1", [hero])
            try:
                prev = json.loads(((old or [{}])[0].get("longform")) or "[]")
            except (ValueError, TypeError):
                prev = []
            if isinstance(prev, dict):   # уже выкованная книга: разделы лежат в первом табе
                prev = [x for t in prev.get("tabs", [])[:1] for st in t.get("subtabs", []) for x in st.get("sections", [])]
            for x in prev if isinstance(prev, list) else []:
                if isinstance(x, dict) and str(x.get("h", "")).startswith(SOURCE_HEADS) and x.get("p"):
                    y = {k: x[k] for k in ("h", "p", "see") if x.get(k)}
                    # перенесённый раздел — тоже проза карточки: тот же канон имён, что и у выкованного текста (ЗКН-И001, ЗКН-П003/11)
                    y["p"] = [canon.BARE_RADHA.sub(lambda m: "Шримати " + m.group(0),   # ЗКН-И002: в перенесённом стихе тоже
                                                   canon.clean_card_text(str(t) if canon.is_cited_verse(str(t))
                                                                         else canon.enforce_hero(str(t), *HN))) for t in y["p"]]
                    vk.append(y)
        if books or own_bhajans:
            cite = [({"ref": b["title"], "to": "/" + b["slug"]} if b.get("slug")
                     else {"ref": b["title"]}) for b in books]
            vk.append(section("Что она оставила" if fem else "Что он оставил", [], cite=cite or None, hero=HN))
        if top and hero != "prabhupada":
            vk.append(section(
                "Слово шастры о ней" if fem else "Слово шастры о нём", [],
                quotes=[quote_of(f, forms, ids_ok, used) for f in top], hero=HN))
        if vk:
            tabs.append({"id": "vklad-gauranga-lila", "label": "Вклад в Гауранга Лилу",
                         "kicker": "МИССИЯ", "subtabs": [
                             {"id": "missiya", "label": "Миссия", "sections": vk}]})

    # ── ТАБ · ЖИТИЕ — только там, где герой ДЕЙСТВУЕТ ─────────────────────
    zh = {}
    # 26.12.2026: части шли как строки — «Песнь 10, 11, 2, 5, 6, 8» и «Антья-лила» раньше «Мадхья-лилы».
    # Порядок книги: песни по номеру, лилы — Ади, Мадхья, Антья.
    _LILA = {"sutra": 0, "adi": 1, "madhya": 2, "antya": 3, "sesha": 4, "uttara": 5}

    def _divkey(d):
        return [(0, int(t), "") if t.isdigit() else (1, _LILA.get(t, 9), t)
                for t in re.split(r"[.\-_/]", d or "") if t]
    for f in sorted(actor, key=lambda x: (x["src"], _divkey(x.get("div", "")), x.get("ordinal", 0))):
        zh.setdefault((f["src"], top_div(f)), {}).setdefault(chapter_label(f), []).append(f)
    subs = []
    # 26.12.2026: книги шли по алфавиту кода, и «Житие» Дхрувы Махараджа открывалось одной строкой из
    # «Чайтанья-мангалы», а Четвёртая песнь «Бхагаватам» стояла второй. Первой идёт книга, где о герое
    # сказано больше всего. Внутри книги порядок прежний — по песням и главам.
    _w = {}
    for f in actor:
        _w[f["src"]] = _w.get(f["src"], 0) + 1
    for (src, _t), chapters in sorted(zh.items(), key=lambda kv: -_w.get(kv[0][0], 0)):
        sample = next(iter(next(iter(chapters.values()))))
        secs = []
        for h, fs in chapters.items():
            fs = sorted(fs, key=lambda x: x.get("ordinal", 0))[:MAX_PER_SECTION]
            secs.append(section(h, [],
                                quotes=[quote_of(f, forms, ids_ok, used) for f in fs],
                                hero=HN))
        subs.append({"id": slugify("%s %s" % (sample.get("book", src), div_label(sample))),
                     "label": "%s · %s" % (sample.get("book", src), div_label(sample)),
                     "sections": secs})
    if subs:
        tabs.append({"id": "zhitie", "label": "Житие", "kicker": "СОБЫТИЯ",
                     "subtabs": subs})

    # ── ТАБ · ТРУДЫ ──────────────────────────────────────────────────────
    tr = []
    if books:
        tr.append(section(
            "Книги в библиотеке приложения",
            [],
            cite=[({"ref": b["title"], "to": "/" + b["slug"]} if b.get("slug")
                   else {"ref": b["title"]}) for b in books], hero=HN))
    by_work = {}
    for f in labour:
        by_work.setdefault(f["book"], []).append(f)
    for book, fs in by_work.items():
        tr.append(section(
            "О его трудах · %s" % book,
            [],
            quotes=[quote_of(f, forms, ids_ok, used) for f in fs[:MAX_PER_SECTION]],
            hero=HN))
    if tr:
        tabs.append({"id": "trudy", "label": "Труды", "kicker": "НАСЛЕДИЕ",
                     "subtabs": [{"id": "knigi", "label": "Книги и свидетельства",
                                  "sections": tr}]})

    # ── ТАБ · УЧЕНИЕ И АВТОРИТЕТ — где на него ССЫЛАЮТСЯ ─────────────────
    subs = []
    for pool, sid, label in ((speech, "ego-slovo", "Его слово"),
                             (author, "avtoritet", "На него ссылаются")):
        by_book = {}
        for f in pool:
            by_book.setdefault(f["book"], []).append(f)
        for book, fs in by_book.items():
            subs.append({"id": slugify("%s %s" % (sid, book)),
                         "label": "%s · %s" % (label, book),
                         "sections": [section(
                             "%s · %s" % (book, div_label(fs[0])), [],
                             quotes=[quote_of(f, forms, ids_ok, used)
                                     for f in fs[:MAX_PER_SECTION * 2]], hero=HN)]})
    if subs:
        tabs.append({"id": "uchenie", "label": "Учение и авторитет",
                     "kicker": "СЛОВО И ПРАМАНА", "subtabs": subs})

    # ── ТАБ · ПРОСЛАВЛЕНИЕ ───────────────────────────────────────────────
    subs = []
    for pool, sid, label in (
            ([f for f in glory if f["src"] in SHASTRA], "v-shastrah", "В шастрах"),
            ([f for f in glory if f["src"] in NARRATIVE], "v-zhizneopisaniyah",
             "В жизнеописаниях")):
        if not pool:
            continue
        gl = {}
        for f in pool:
            gl.setdefault(f["book"], []).append(f)
        secs = [section(book, [],
                        quotes=[quote_of(f, forms, ids_ok, used)
                                for f in fs[:MAX_PER_SECTION]], hero=HN)
                for book, fs in gl.items()]
        subs.append({"id": sid, "label": label, "sections": secs})
    by_song = {}
    for f in bhajans:
        if f["kind"] == "bhajan":
            by_song.setdefault(f["book"], []).append(f)
    if by_song:
        mine = {k: v for k, v in by_song.items() if any(x.get("byId") == hero for x in v)}
        other = {k: v for k, v in by_song.items() if k not in mine}
        for label, group, sid in (("Её сочинения" if fem else "Его сочинения", mine, "sochineniya"),
                                  ("Молитвы к ней" if fem else "Молитвы к нему", other, "molitvy")):
            if not group:
                continue
            secs = [section(
                name,
                [],
                quotes=[quote_of(f, forms, ids_ok, used)
                        for f in sorted(fs, key=lambda x: x["ordinal"])],
                hero=HN) for name, fs in group.items()]
            subs.append({"id": sid, "label": label, "sections": secs})
    if subs:
        tabs.append({"id": "proslavlenie", "label": "Прославление",
                     "kicker": "СЛАВА", "subtabs": subs})

    # ── ТАБ · ШРИЛА ПРАБХУПАДА О НЁМ (комментарии — только по существу) ───
    pr = {}
    for f in sorted(purports + told,
                    key=lambda x: (x["src"], x.get("div", ""), x.get("ordinal", 0))):
        pr.setdefault(f["src"], {}).setdefault(chapter_label(f), []).append(f)
    subs = []
    for src, groups in pr.items():
        book = next(iter(next(iter(groups.values()))))["book"]
        secs = [section(g, [],
                        quotes=[quote_of(f, forms, ids_ok, used) for f in fs[:MAX_PER_SECTION]],
                        hero=HN) for g, fs in groups.items()]
        subs.append({"id": slugify(book), "label": book, "sections": secs})
    if subs and hero != "prabhupada":
        tabs.append({"id": "prabhupada", "label": "Шрила Прабхупада о ней" if fem else "Шрила Прабхупада о нём",
                     "kicker": "КОММЕНТАРИИ", "subtabs": subs})
    elif subs:
        tabs.append({"id": "prabhupada", "label": "Его комментарии",
                     "kicker": "СЛОВО", "subtabs": subs})

    # ═══ ЗКН-П019 · КАРТОЧКА — НЕ ПРОВЕНАНС ══════════════════════════════
    # Раздела «Источники» в карточке НЕТ. Человек читает биографию, а не путь
    # к txt-файлу: «docs/sources/hagiography/Rosen_Six-Goswamis.RU.txt» — это
    # моя бухгалтерия, а не житие. Провенанс живёт в досье и брифе куратора,
    # где ему и место. У каждой цитаты и так стоит ссылка на стих.

    # ═══ ЗКН-П018 · ПОРЯДОК: СМЫСЛ ВПЕРЁД, АППАРАТ НАЗАД ═════════════════
    #
    # У Шрилы Прабхупады было 14 вкладок: восемь машинных, потом шесть
    # курированных. Человек открывал карточку и получал КАТАЛОГ («Житие ·
    # Лиламрита · Том 1»), а СМЫСЛ («Джаладута», «Пророчества», «Парампара»)
    # ждал его на девятой вкладке.
    #
    # Курированные главы — это КНИГА. Машинные табы — АППАРАТ к ней: источники,
    # цитаты, провенанс. Аппарат не имеет права стоять впереди книги.
    #
    # Порядок: [Вклад в Гауранга Лилу] → [главы куратора] → [аппарат машины].
    curated = []
    if keep:
        have = {t["id"] for t in tabs}
        for t in keep.get("tabs", []):
            tid = t.get("id")
            # Таб, который СТРОИТ конвейер, но в этой сборке не построил, —
            # УСТАРЕЛ, а не «сохранён» (так вчерашняя свалка переезжала под
            # видом работы куратора). Переносим ТОЛЬКО чужие, рукописные табы.
            if tid not in have and tid not in FORGE_TABS:
                curated.append(heal(t, HN, slugmap))
    if curated:
        first = [t for t in tabs if t.get("id") == "vklad-gauranga-lila"]
        rest = [t for t in tabs if t.get("id") != "vklad-gauranga-lila"]
        for t in rest:
            t["kicker"] = "ИСТОЧНИКИ · " + (t.get("kicker") or "")
        tabs = first + curated + rest

    # Пустые секции чистим ТОЛЬКО в своих табах. В курированном табе секция без
    # цитат — это авторская проза куратора, а не пустота. Резать её — уничтожать
    # работу человека (ЗКН-Р002). Храповик поймал это на Шриле Прабхупаде:
    # «секций стало МЕНЬШЕ: 15 → 8» — я вырезал его «Ачарью» и «Гуру».
    for t in tabs:
        if t.get("id") not in FORGE_TABS:
            continue
        for sub in t.get("subtabs", []):
            sub["sections"] = [x for x in sub["sections"]
                               if x.get("quotes") or x.get("cite") or x.get("see")
                               or x.get("p")]
        t["subtabs"] = [x for x in t.get("subtabs", []) if x["sections"]]
    tabs = [t for t in tabs
            if t.get("id") not in FORGE_TABS or t.get("subtabs") or t.get("sections")]

    dedupe_headings({"tabs": tabs})
    return {"tabs": tabs}


def _walk_quotes(book):
    """Все цитаты книги — нужно, чтобы машина не повторяла процитированное куратором."""
    for t in book.get("tabs", []):
        for sub in (t.get("subtabs") or [{"sections": t.get("sections") or []}]):
            for sec in sub.get("sections", []):
                for q in ([sec["quote"]] if sec.get("quote") else []) + sec.get("quotes", []):
                    yield (None, "quote", q)


def work_slugs():
    if not d1.available():
        return {}
    if "slugs" not in _CACHE:
        _CACHE["slugs"] = {r["id"]: r["slug"] for r in (d1.query(
            "SELECT id, slug FROM book_catalog WHERE readable=1 AND slug IS NOT NULL") or [])}
    return _CACHE["slugs"]


def prayer_slugs():
    if not d1.available():
        return set()
    if "prayers" not in _CACHE:
        _CACHE["prayers"] = {r["slug"] for r in (d1.query(
            "SELECT slug FROM prayers") or [])}
    return _CACHE["prayers"]


def fix_to(to, slugmap):
    """`/book/cc/madhya/19/117` → `/chaitanya-charitamrita/madhya/19/117` (ЗКН-Н008).
    И `/ru/srila-prabhupada-pranama-mantra` → `/bhajans/…`: молитва живёт по
    адресу бхаджана, а не в несуществующей языковой папке (ссылка была битой)."""
    if to and to.startswith("/ru/"):
        slug = to[4:].strip("/")
        if slug in prayer_slugs():
            return "/bhajans/" + slug
    if not to or not to.startswith("/book/"):
        return to
    seg = to.strip("/").split("/")[1:]
    if not seg:
        return to
    slug = slugmap.get(seg[0], seg[0])
    return "/" + "/".join([slug] + seg[1:])


def heal(node, hero, slugmap):
    """Прогнать чужой (рукописный) узел через законы текста и адресов."""
    if isinstance(node, dict):
        out = {}
        for k, v in node.items():
            if k in ("h", "label", "kicker", "title", "lead") and isinstance(v, str):
                out[k] = canon.clean_card_text(canon.enforce_hero(v, *hero))
            elif k == "p" and isinstance(v, list):
                out[k] = [canon.clean_card_text(canon.enforce_hero(x, *hero))
                          if isinstance(x, str) else x for x in v]
            elif k == "to" and isinstance(v, str):
                out[k] = fix_to(v, slugmap)
            elif k == "see" and isinstance(v, list):
                out[k] = [{**x, "t": canon.clean_card_text(x.get("t", ""))}
                          if isinstance(x, dict) else x for x in v]
            elif k in ("t", "translit"):        # ЗКН-БТ004: чужой голос не правим
                out[k] = v
            else:
                out[k] = heal(v, hero, slugmap)
        return out
    if isinstance(node, list):
        return [heal(x, hero, slugmap) for x in node]
    return node


def dedupe_headings(book):
    """total_h = distinct_h — по построению, а не по молитве.

    Дубль заголовка — не косметика: в оглавлении две одинаковые строки, и человек
    не знает, куда он уже заходил.
    """
    seen = {}
    for t in book.get("tabs", []):
        for sub in t.get("subtabs", []) or [{"label": "", "sections": t.get("sections") or []}]:
            for sec in sub.get("sections", []):
                h = sec.get("h")
                if not h:
                    continue
                if h not in seen:
                    seen[h] = 1
                    continue
                seen[h] += 1
                lab = sub.get("label") or t.get("label") or ""
                # 26.12.2026: во вкладке Шрилы Прабхупады подраздел назван книгой, и второй заголовок той же
                # главы выходил «Шримад-Бхагаватам · Глава · Шримад-Бхагаватам» (433 заголовка в 79 карточках).
                # Там стоит комментарий к главе — так и называем.
                if lab and h.startswith(lab + " · "):
                    lab = "комментарий" if t.get("id") == "prabhupada" else (t.get("label") or lab)
                alt = "%s · %s" % (h, lab)
                if alt in seen:
                    alt = "%s (%d)" % (h, seen[h])
                sec["h"] = alt.strip(" ·")
                seen[sec["h"]] = 1


def stats(book):
    j = json.dumps(book, ensure_ascii=False)
    hs = re.findall(r'"h":\s*"([^"]*)"', j)
    return {"tabs": len(book.get("tabs", [])),
            "subtabs": sum(len(t.get("subtabs", [])) for t in book.get("tabs", [])),
            "sections": len(hs), "distinct_h": len(set(hs)),
            "quotes": j.count('"ref":'), "chars": len(j)}

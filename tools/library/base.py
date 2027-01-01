#!/usr/bin/env python3
"""Русские книги Шрилы Прабхупады из базы приложения ISKCON ONE LOVE (D1): выгрузка в закрытую часть хранилища и сверка полноты.

Базу только читает. В журнал идут счётчики и адреса стихов, без текста книг.
  python tools/library/base.py dump sb cc bg      D1 → R2 library/raw/base/<книга>.json.gz
  python tools/library/base.py audit sb cc        полнота по песням, лилам и главам
  python tools/library/base.py where sb.1          счёт по главам и адреса пустых слоёв, без текста
  python tools/library/base.py twin bg            текст базы рядом с собранной страницей издания, слой за слоем
"""
import gzip, json, os, re, sys, unicodedata
from collections import Counter, defaultdict
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "dhama"))
import visits_media as vm

KEY = "library/raw/base/{}.json.gz"


def pages(sql, first, n):
    last = first
    while True:
        r = vm.d1(sql, (last,)); yield from r
        if len(r) < n: return
        last = r[-1]["rid"]


def dump(w):
    div = vm.d1("SELECT rowid AS rid, * FROM divisions WHERE work_id = ?1 ORDER BY ordinal", (w,)); out = {"work": w, "divisions": div, "editions": vm.d1("SELECT * FROM editions WHERE work_id = ?1", (w,)), "verses": []}
    for i, d in enumerate(div):
        vs = vm.d1("SELECT id, ref, ordinal, devanagari, translit, uvaca, source_url, division_id FROM verses WHERE division_id = ?1 ORDER BY ordinal, id", (d["id"],))
        if not vs: continue
        tx = defaultdict(list); tk = defaultdict(list)
        # крупная глава не помещается в один ответ: тексты берём порциями по 40 стихов
        for k in range(0, len(vs), 40):
            ids = [v["id"] for v in vs[k:k + 40]]; q = ",".join(f"?{j + 1}" for j in range(len(ids)))
            for t in vm.d1(f"SELECT verse_id, edition_id, translation, purport FROM verse_texts WHERE verse_id IN ({q})", ids): tx[t["verse_id"]].append(t)
            for t in vm.d1(f"SELECT verse_id, ordinal, term, gloss FROM verse_tokens WHERE verse_id IN ({q}) ORDER BY verse_id, ordinal", ids): tk[t["verse_id"]].append([t["term"], t["gloss"]])
        for v in vs: v["texts"] = tx[v["id"]]; v["tokens"] = tk[v["id"]]
        out["verses"] += vs
    b = gzip.compress(json.dumps(out, ensure_ascii=False).encode()); vm.s3().put_object(Bucket=vm.BUCKET, Key=KEY.format(w), Body=b, ContentType="application/gzip")
    print(f"::notice::{w}: разделов {len(div)}, стихов {len(out['verses'])}, байт {len(b)}", flush=True); return out


def load(w):
    return json.loads(gzip.decompress(vm.s3().get_object(Bucket=vm.BUCKET, Key=KEY.format(w))["Body"].read()))


def text(v, w):
    t = sorted(v["texts"], key=lambda t: (t["edition_id"] != w + "-ru", not t["translation"])); return t[0] if t else {"translation": None, "purport": None, "edition_id": None}


def audit(w):
    d = load(w); by = defaultdict(list)
    for v in d["verses"]: by[v["division_id"]].append(v)
    print(f"== {w}: издания", [{k: e[k] for k in e if k != "meta"} for e in d["editions"]])
    print("уровни:", dict(Counter(x["level"] for x in d["divisions"])), "номера:", [x["id"] for x in d["divisions"]][:12], "…", [x["id"] for x in d["divisions"]][-6:])
    print("тексты по изданиям:", dict(Counter(t["edition_id"] for v in d["verses"] for t in v["texts"])), "источник:", dict(Counter(re.sub(r"^(https?://[^/]+/[^/]*/?).*", r"\1", v["source_url"] or "нет") for v in d["verses"])))
    tot = defaultdict(Counter); bad = defaultdict(list)
    for x in d["divisions"]:
        vs = by.get(x["id"], []); g = ".".join(x["id"].split(".")[:2]); t = tot[g]; t["разделов"] += 1
        if not vs: bad["раздел без стихов"].append(x["id"]); continue
        last = 0
        for v in vs:
            n = v["id"].split(".")[-1]; m = re.fullmatch(r"(\d+)(?:-(\d+))?[a-zа-я]?", n); tx = text(v, w); t["страниц"] += 1
            if m:
                a, b = int(m[1]), int(m[2] or m[1]); t["стихов"] += b - a + 1
                if a not in (last + 1, last): bad["разрыв номеров"].append(f"{x['id']}: {last}→{n}")
                last = b
            else: bad["номер иной"].append(v["id"])
            for k, val in (("письмо", v["devanagari"]), ("транслит", v["translit"]), ("пословный", v["tokens"]), ("перевод", tx["translation"]), ("комм", tx["purport"])):
                if val: t[k] += 1
                elif k != "комм" and k != "письмо": bad["нет: " + k].append(v["id"])
            for k in ("translation", "purport"):
                s = tx[k] or ""
                if re.search(r"<[a-z/]", s): t["разметка в " + k] += 1
                if re.search(r"[A-Za-z]{4,} [A-Za-z]{4,} [A-Za-z]{4,} [A-Za-z]{4,}", s): t["латиница в " + k] += 1
                if s and not re.search(r"[.!?…»)\]”\"’'—:;*\d]\s*$", s): t["обрыв " + k] += 1
                if "\n\n" in s: t["абзацы 2"] += 1
                elif "\n" in s: t["абзацы 1"] += 1
                t["знаков"] += len(s)
        t["глав"] += 1
    for g, c in tot.items(): print(g, dict(c))
    for k, l in bad.items(): print(f"-- {k}: {len(l)}:", l[:70])
    for x in d["divisions"][:3] + d["divisions"][-2:]: print("раздел:", {k: x[k] for k in x})
    v = next(v for v in d["verses"] if v["tokens"] and text(v, w)["purport"]); tx = text(v, w)
    print("образец:", v["id"], v["ref"], v["source_url"], repr(v["devanagari"])[:160], repr(v["translit"])[:160], v["tokens"][:4], repr(tx["translation"])[:160], repr(tx["purport"])[:500], "…", repr(tx["purport"])[-160:])


def where(g):
    """Адреса мест, где слой пуст или комментарий оборван, и счёт по главам: where sb.1. Без текста книг."""
    w = g.split(".")[0]; d = load(w); by = defaultdict(list)
    for v in d["verses"]: by[v["division_id"]].append(v)
    for x in d["divisions"]:
        if not (x["id"] == g or x["id"].startswith(g + ".")) or not by.get(x["id"]): continue
        vs = by[x["id"]]; n = 0; hole = defaultdict(list)
        for v in vs:
            m = re.fullmatch(r"(\d+)(?:-(\d+))?[a-zа-я]?", v["id"].split(".")[-1]); n += int(m[2] or m[1]) - int(m[1]) + 1 if m else 0; tx = text(v, w)
            for k, val in (("письмо", v["devanagari"]), ("транслит", v["translit"]), ("пословный", v["tokens"]), ("перевод", tx["translation"])):
                if not val: hole["нет: " + k].append(v["id"])
            s = tx["purport"] or ""
            if s and not re.search(r"[.!?…»)\]”\"’'—:;*\d]\s*$", s): hole["обрыв purport"].append(f"{v['id']} (знаков {len(s)})")
        print(x["id"], f"страниц {len(vs)}, стихов {n}, с комментарием {sum(1 for v in vs if text(v, w)['purport'])}", dict(hole) or "")


flat = lambda s: re.sub(r"\s+", " ", unicodedata.normalize("NFC", s or "").replace("\u00a0", " ").replace("\u00ad", "")).strip()
letters = lambda s: re.sub(r"[\W_]+", "", unicodedata.normalize("NFC", s or "")).lower()


def probe(w):
    """Устройство полей без текста: что лежит в uvaca и devanagari, как разделены абзацы комментария, где слиплось."""
    from collections import Counter
    data = load(w); cyr = re.compile(r"[а-яё]", re.I); lat = re.compile(r"[a-zāīūṛṝḷṁṃḥṅñṭḍṇśṣ]", re.I); ind = re.compile(r"[\u0900-\u09ff]")
    kind = lambda t: "+".join(n for n, r in (("кир", cyr), ("лат", lat), ("инд", ind)) if r.search(t or "")) or "пусто"
    print("probe", w, "title", dict(Counter("json" if str(d.get("title") or "").lstrip().startswith("{") else type(d.get("title")).__name__ for d in data["divisions"])), flush=True)
    part = lambda v: ".".join(v["id"].split(".")[:2]) if w != "cc" else v["id"].split(".")[1]
    groups = {}
    for v in data["verses"]: groups.setdefault(part(v), []).append(v)
    for g, vs in groups.items():
        dev = Counter(kind(v.get("devanagari")) for v in vs); lab = [v["id"] for v in vs if re.match(r"\s*(Бенгальский|Деванагари|Санскрит)", v.get("devanagari") or "")]
        pur = [(v["id"], t.get("purport") or "") for v in vs for t in v.get("texts", []) if t.get("purport")]
        glue = {i: len(re.findall(r"[.:;!?»][А-ЯЁа-яё]", re.sub(r"(?<=\d)[.:](?=\d)", "", p))) for i, p in pur}; glue = {k: n for k, n in glue.items() if n}
        nums = sum((int(x.split("-")[1]) - int(x.split("-")[0]) + 1) if "-" in x else 1 for x in (v["id"].split(".")[-1] for v in vs) if re.fullmatch(r"\d+(-\d+)?", x))
        print("probe", g, "записей", len(vs), "номеров", nums, "комментариев", len(pur), "| devanagari", dict(dev), "с меткой", len(lab), lab[:6], "| двойной перевод строки", sum("\n\n" in p for _, p in pur), "одиночный", sum(bool(re.search(r"(?<!\n)\n(?!\n)", p)) for _, p in pur), "| склеек", sum(glue.values()), "в", len(glue), "напр.", list(glue)[:8], flush=True)
    for v in data["verses"]:
        u = v.get("uvaca")
        if u:
            f = lambda t: re.sub(r"[\W_]+", "", unicodedata.normalize("NFC", t or "")).lower(); tl = [x for x in (v.get("translit") or "").split("\n") if x.strip()]
            print("probe uvaca", v["id"], "длина", len(u), "знаки", repr(u.strip()[:2]), kind(u), "= строке транслитерации" if any(f(u) == f(x) for x in tl) else ("внутри транслитерации" if f(u) and f(u) in f(v.get("translit")) else "нет в транслитерации"), "| devanagari начинается", repr((v.get("devanagari") or "").strip()[:2]), "метка", bool(re.match(r"\s*(Бенгальский|Деванагари|Санскрит)", v.get("devanagari") or "")), flush=True)


def adi(mode):
    """Русская Ади-лила из выгрузки: dry — только счётчики, во временную папку; put — в хранилище текста."""
    import tempfile, adi_ru, compile as cp
    data = load("cc"); out = Path(tempfile.mkdtemp())
    st = cp.Store(src=out, out=out) if mode != "put" else cp.Store()
    by = {x["id"]: x for x in data["divisions"]}; r1 = [v for v in data["verses"] if v["division_id"] == "cc.adi.1"]
    print("adi look", "work", data.get("work"), "keys", sorted(data.keys()), "div keys", sorted(by.get("cc.adi.1", {}).keys()), "title_ru", bool(by.get("cc.adi.1", {}).get("title_ru")), "rows", len(r1), "verse keys", sorted(r1[0].keys()) if r1 else None, "ids", [v["id"] for v in r1[:3]], "editions", sorted({t.get("edition_id") for v in r1 for t in v.get("texts", [])}), "text keys", sorted(r1[0]["texts"][0].keys()) if r1 and r1[0].get("texts") else None, "tokens type", type(r1[0].get("tokens")).__name__ if r1 else None, "token0 type", type(r1[0]["tokens"][0]).__name__ if r1 and r1[0].get("tokens") else None, "divs", len(data["divisions"]), [x["id"] for x in data["divisions"][:4]], flush=True)
    uv = [(v["id"], len(v["uvaca"]), v["uvaca"][:2].isascii()) for v in data["verses"] if v.get("uvaca")]
    print("adi uvaca", "всего", len(uv), "в ади", sum(1 for x in uv if x[0].startswith("cc.adi.")), "длины", sorted({x[1] for x in uv})[:12], "латиница", sum(1 for x in uv if x[2]), [x[0] for x in uv if x[0].startswith("cc.adi.")][:40], flush=True)
    for v in data["verses"]:
        if v["id"] in ("cc.adi.17.117", "cc.adi.17.335-336"):
            for t in v.get("texts", []):
                ps = [x for x in re.split(r"\n+|</p>", t.get("purport") or "") if re.sub(r"<[^>]*>", "", x).strip()]
                ws = [re.sub(r"<[^>]*>", " ", x).split() for x in ps]
                print("adi конец", v["id"], "абзацев", len(ps), "слов", [len(w) for w in ws], "последние слова", [w[-1] for w in ws if w][-4:], flush=True)
    m = adi_ru.convert(data, st)
    print("adi", mode, json.dumps({k: m.get(k) for k in ("id", "lang", "rev", "words", "verses", "chapters", "parts", "soon", "bad")}, ensure_ascii=False, sort_keys=True), flush=True)
    if mode != "put":      # строка uvaca не повторяет ли первую строку письма
        f26 = json.loads(next(iter(out.rglob("v/adi.2.6.json"))).read_text(encoding="utf-8")); L = f26["devanagari"].split("\n")
        print("adi 2.6", "строк письма", len(L), "повторов", len(L) - len({flat(x) for x in L}), "длины", [len(x) for x in L], flush=True)
        dup = [v["id"] for v in data["verses"] if v["id"].startswith("cc.adi.") and v.get("uvaca") and flat(v["uvaca"]) in flat(v["devanagari"])]
        print("adi uvaca уже в письме", len(dup), dup, flush=True)
    if mode != "put": fs = [f for f in out.rglob("*") if f.is_file()]; print("adi files", len(fs), sum(f.stat().st_size for f in fs), sorted(str(f.relative_to(out)) for f in fs)[:12], flush=True)


def twin(w):
    """Что база сохранила из страницы издания: сравнение со страницами, которые собраны заново."""
    import compile as cp
    d = load(w); st = cp.Store(); have = st.list(f"ru/{w}"); res = defaultdict(Counter); ex = defaultdict(list)
    from concurrent.futures import ThreadPoolExecutor
    pair = [(v, "ru/" + v["id"].replace(".", "/")) for v in d["verses"]]
    pair = [(v, p if p in have else re.sub(r"^ru/" + w + "/", f"ru/{w}/1/", p)) for v, p in pair]
    miss = [v["id"] for v, p in pair if p not in have]; pair = [x for x in pair if x[1] in have]
    with ThreadPoolExecutor(16) as e: raws = list(e.map(st.get, [p for _, p in pair]))
    for (v, p), raw in zip(pair, raws):
        pg = cp.Page(p, raw); bl, _ = pg.verse_blocks("1"); tx = text(v, w); j = lambda k: " ".join(cp.bare(b[1]) for b in bl if b[0] == k and len(b) == 2)
        got = {"письмо": (v["devanagari"], j("d")), "транслит": (v["translit"], j("s")), "пословный": (" ".join(f"{a} {b}" for a, b in v["tokens"]), j("w")), "перевод": (tx["translation"], j("r")), "комм": (tx["purport"], " ".join(cp.bare(b[1]) for b in bl if len(b) > 2))}
        for k, (a, b) in got.items():
            r = "нет в обоих" if not flat(a) and not flat(b) else "только в базе" if not flat(b) else "НЕТ В БАЗЕ" if not flat(a) else "то же" if flat(a) == flat(b) else "буквы те же" if letters(a) == letters(b) else "РАЗНОЕ"
            res[k][r] += 1
            if r in ("РАЗНОЕ", "НЕТ В БАЗЕ") and len(ex[k]) < 6:
                A, B = letters(a), letters(b); i = next((i for i in range(min(len(A), len(B))) if A[i] != B[i]), min(len(A), len(B)))
                ex[k].append((v["id"], len(A), len(B), i, A[max(0, i - 15):i + 25], B[max(0, i - 15):i + 25]))
    print(f"== {w}: сверено {len(pair)}, нет страницы {len(miss)} {miss[:12]}")
    for k in res: print(k, dict(res[k])); [print("   ", x) for x in ex[k]]


if __name__ == "__main__":
    for w in sys.argv[2:]:
        try: {"dump": dump, "audit": audit, "twin": twin, "where": where, "adi": adi, "probe": probe}[sys.argv[1]](w)
        except Exception as e: print(f"::error::{sys.argv[1]} {w}: {type(e).__name__} {e}", flush=True)

#!/usr/bin/env python3
"""Каталог записей Шрилы Прабхупады: из плана заливки (tools/tg-archive/katha_plan.json), киртанов базы и сверки с полным перечнем
собирает apps/web/src/dhama/audio/catalog.json. Ничего не придумывает: дата, место, стих и тема стоят в подписи записи; обрезанная
подписью тема («…») не показывается. Запуск: python3 tools/audio/catalog.py [--review]
"""
import collections, gzip, json, pathlib, re, sys

ROOT = pathlib.Path(__file__).resolve().parents[2]
HERE = pathlib.Path(__file__).resolve().parent
OUT = ROOT / "apps/web/src/dhama/audio/catalog.json"
fix = json.loads((HERE / "catalog_fix.json").read_text())

# место: как в подписи → ключ
PLACE = {}
for k, v in fix["places"].items():
    for s in v["in"]: PLACE[s] = k
SUB = [(re.compile(a), b) for a, b in fix["words"]]


def theme(s):
    """Тема записи словами канала: сокращения раскрыты, имена по единому написанию. Обрезанная тема не берётся."""
    s = s.strip(" -–—.")
    if not s or "…" in s: return ""
    if s in fix["themes"]: return fix["themes"][s]
    s = re.sub(r"^(?:Беседа|Беседы|Лекция|Интервью)(?: в комнате)? - ", "", s)      # род записи уже стоит рядом
    for a, b in SUB: s = a.sub(b, s)
    s = re.sub(r"^((?:Беседа|Лекция|Речь|Обращение|Даршан|Публичная лекция)[^-–]*) - ", r"\1. ", s)
    s = re.sub(r"\s+[-–]\s*|\s*[-–]\s+", " — ", s); s = re.sub(r"\s+", " ", s).strip(" —-")
    return s[:1].upper() + s[1:]


def verse(work, raw):
    """«01.08.47», «02.1-5», «08.28-9.01» → глава и стихи без ведущих нулей."""
    n = lambda x: str(int(x)) if x.isdigit() else x
    return ".".join("–".join(n(p) for p in re.split(r"[-–]", part)) for part in raw.split("."))


plan = json.loads((ROOT / "tools/tg-archive/katha_plan.json").read_text())
rows, odd = [], []
for a in plan["albums"]:
    if a.get("speaker") != "prabhupada": continue
    for t in next(v for v in a.values() if isinstance(v, list)):
        src = re.sub(r"\s+", " ", t["source"]).strip()
        m = re.match(r"(\d\d)\.(\d\d)\.(\d{4}) - ([^-]+(?:-[А-Я][а-я]+)?) - ?(.*)$", src) or re.match(r"(\d\d)\.(\d\d)\.(\d{4}) - (Неизвестно|[^-]+(?:-[А-Я][а-я]+)?)()$", src)
        if not m: odd.append(src); continue
        d, mo, y, place, rest = m.groups()
        date = "" if y == "0000" else y + (f"-{mo}" if mo != "00" else "") + (f"-{d}" if d != "00" and mo != "00" else "")
        r = {"id": t["file"][:-4], "file": f"{a['identifier']}/{t['file']}", "album": a["id"], "date": date, "sec": t["duration"], "size": t["size"], "msg": t["msg_id"], "src": src}
        p = PLACE.get(place.strip())
        if p is None: odd.append("место: " + place); p = ""
        r["place"] = p; rest = rest.strip()
        v = ""
        if a["id"][:3] == "sb-":
            q = re.match(r"(?:Ш\.?Б )?(\d+)\.(\d+)(?:\.([\dx]+(?:-\d+)?))?\s*(.*)$", rest)
            if q: v = f"{int(q[1])}.{int(q[2])}" + ("" if not q[3] or "x" in q[3] else "." + verse("", q[3])); rest = q[4]
            else: odd.append(src)
        elif a["id"] == "bg":
            q = re.match(r"БГ ?(?:(\d+)\.([\d]+(?:-[\d.]+)?))?\s*(.*)$", rest)
            if q: v = "" if not q[1] or int(q[1]) == 0 else f"{int(q[1])}." + "–".join(".".join(str(int(z)) for z in x.split(".")) for x in q[2].split("-")); rest = q[3]
            else: odd.append(src)
        elif a["id"] == "cc":
            q = re.match(r"ЧЧ (Ади|Мадхйа|Мадхья|Антйа|Антья)[- ][Лл]ила (?:8\.)?(\d+)\.(\d+(?:-\d+)?)\s*(.*)$", rest)
            if q: v = {"А": "adi", "М": "madhya"}[q[1][0]] if q[1][:3] != "Ант" else "antya"; v += f".{int(q[2])}." + "–".join(str(int(x)) for x in q[3].split("-")); rest = q[4]
            else: odd.append(src)
        elif a["id"] == "iso":
            q = re.match(r"Шри Ишопани[шщ][aа]д ?(\d+)?\s*(.*)$", rest)
            if q: v = str(int(q[1])) if q[1] and int(q[1]) else ""; rest = q[2]
            else: odd.append(src)
        elif a["id"] == "nod":
            q = re.match(r"НП (?:Гл\.? ?(\d+)(?:-\d+)?|(Введ\w*|Предисл\w*))?\s*(?:[сС]тр\.? ?(\d+))?\s*(.*)$", rest)
            if q: v = f"{int(q[1])}" if q[1] else ("intro" if (q[2] or "").startswith("Введ") else "preface" if q[2] else ""); rest = q[4]
            else: odd.append(src)
        elif a["id"] == "walks": rest = re.sub(r"^(?:\S+ - )?Утр\S+ +прогулк\S+\s*(?:- )?(?:Утренние прогулки - )?", "", rest)
        r["ref"] = v; r["raw"] = rest.strip(" -"); r["theme"] = theme(rest); rows.append(r)

# ── киртаны и бхаджаны: имя песни по имени файла, одинаковая запись под двумя именами остаётся одна ──
base = json.load(gzip.open(ROOT / "apps/web/src/dhama/graph/base.media.json.gz"))
heard = {}
for f in sorted((HERE / "data").glob("heard-*.json")):
    for x in json.loads(f.read_text()): heard[x["id"]] = x
SONGS = [(re.compile(a, re.I), *b) for a, *b in fix["songs"]]
music, songs = [], {}
for t in sorted((t for t in base["kirtan_tracks"] if t["artist_slug"] == "srila-prabhupada" or t["artist_slug"] == "shrila-prabhupada"), key=lambda t: (t["id"].split("/")[1].replace(" - .", " - "), t["id"])):
    name = t["id"].split("/")[1]
    s = next((s for s in SONGS if s[0].search(name)), None)
    if not s: odd.append("песня: " + name); continue
    songs[s[1]] = {"ru": s[2], "en": s[3], "kind": s[4], "text": s[5]}
    music.append({"file": t["id"], "song": s[1], "sec": t["duration"]})
print("киртаны и бхаджаны:", len(music), "песен", len(songs)) if "--count" in sys.argv else None

if "--review" in sys.argv:
    for x in odd: print("НЕ РАЗОБРАНО", x)
    for r in rows:
        if r["theme"]: print(r["album"], r["ref"], "|", r["theme"], "" if r["theme"] == r["raw"] else "  ←  " + r["raw"])
    sys.exit()

# ── повторы: одна и та же запись остаётся один раз, снятый адрес ведёт на оставшийся ──
moved = {}
def same(a, b):
    x, y = heard.get(a["file"]), heard.get(b["file"])
    if x and y and x.get("md5") and x["md5"] == y["md5"]: return True
    if "song" in a or "song" in b: return a.get("song") == b.get("song") and abs(a["sec"] - b["sec"]) <= 1
    if a["size"] == b["size"] and a["sec"] == b["sec"]: return True
    return a["album"] == b["album"] and a["place"] == b["place"] and a["ref"] == b["ref"] and a["theme"] and a["theme"] == b["theme"] and abs(a["sec"] - b["sec"]) <= 3
known = json.loads((HERE / "data/known.json").read_text()) if (HERE / "data/known.json").exists() else {}
weight = lambda r: (r.get("id") in known, len(r.get("date", "")), bool(r.get("theme")), -len(r["src"]) if "src" in r else 0)
def once(items):
    keep, by = [], collections.defaultdict(list)
    for r in items:
        twin = next((k for q in (r["sec"] - 3, r["sec"] - 2, r["sec"] - 1, r["sec"], r["sec"] + 1, r["sec"] + 2, r["sec"] + 3) for k in by[q] if same(k, r)), None)
        if twin is None: keep.append(r); by[r["sec"]].append(r); continue
        if weight(r) > weight(twin): keep[keep.index(twin)] = r; by[twin["sec"]].remove(twin); by[r["sec"]].append(r); twin, r = r, twin
        moved[r["file"]] = twin["file"]
    return keep
speech, sung = once([r for r in rows if r["id"] not in fix.get("drop", {})]), once(music)
n = collections.Counter()
for r in sorted(sung, key=lambda r: (r["song"], -r["sec"])): n[r["song"]] += 1; r["id"] = f"{r['song']}-{n[r['song']]}"

# ── каталог для сайта ──
COLL = {"cc": "caitanya-caritamrta", "bg": "bhagavad-gita", "iso": "sri-isopanisad", "nod": "nectar-of-devotion", "walks": "morning-walks", "talks": "conversations", "lectures": "lectures", "festivals": "festivals", "interviews": "interviews"}
out = []
for r in speech: out.append([r["id"], r["file"], COLL.get(r["album"]) or f"srimad-bhagavatam-{int(r['album'][3:])}", r["date"], r["place"], r["ref"], r["theme"], r["sec"], r["size"]])
for r in sorted(sung, key=lambda r: r["id"]): out.append([r["id"], r["file"], {"kirtan": "kirtans"}.get(songs[r["song"]]["kind"], "bhajans"), "", "", r["song"], "", r["sec"], (heard.get(r["file"]) or {}).get("size", 0)])
if len({r[0] for r in out}) != len(out): sys.exit("два одинаковых адреса: " + str([k for k, v in collections.Counter(r[0] for r in out).items() if v > 1]))
byfile = {r[1]: r[0] for r in out}
OUT.parent.mkdir(parents=True, exist_ok=True)
OUT.write_text("{\n" + f'"places":{json.dumps({k: [v["ru"], v["en"]] for k, v in fix["places"].items() if k}, ensure_ascii=False)},\n"songs":{json.dumps({k: [v["ru"], v["en"], v["kind"], v["text"]] for k, v in sorted(songs.items())}, ensure_ascii=False)},\n"sources":{json.dumps(fix["sources"], ensure_ascii=False)},\n"moved":{json.dumps({a: byfile[b] for a, b in sorted(moved.items())}, ensure_ascii=False)},\n"records":[\n' + ",\n".join(json.dumps(r, ensure_ascii=False, separators=(",", ":")) for r in out) + "\n]}\n")
ids = [r[0] for r in out]
stem = lambda f: re.sub(r"\.mp3$", "", f.split("/")[1])
old = {"katha/prabhupada": "/", "kirtans/srila-prabhupada": "bhajans", "kirtans/shrila-prabhupada": "bhajans"}
for a in {r["album"] for r in rows}: old[f"katha/{a}"] = COLL.get(a) or f"srimad-bhagavatam-{int(a[3:])}"
lists = sorted({r[2] for r in out} | {r[3][:4] for r in out if r[3]} | {r[4] for r in out if r[4]})
(OUT.parent / "slugs.json").write_text(json.dumps({"lists": lists, "ids": ids, "moved": {stem(a): byfile[b] for a, b in sorted(moved.items()) if re.fullmatch(r"[a-z0-9-]+", stem(a))}, "old": dict(sorted(old.items()))}, ensure_ascii=False, separators=(",", ":")) + "\n")
print(f"каталог: {len(out)} записей ({len(speech)} речей, {len(sung)} киртанов, бхаджанов и молитв), {sum(r[7] for r in out) / 3600:.0f} ч; повторов снято {len(moved)}")

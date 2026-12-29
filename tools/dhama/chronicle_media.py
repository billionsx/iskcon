#!/usr/bin/env python3
"""Хроника Mahābhāva Dhāma: фото и видео канала слуги Дхамы и @mahabhava → своё хранилище → страница.

Берёт всё, что не вошло в раздел «Гости Дхамы»: из выгрузки канала — фото и видео любой длины, из Instagram — посты по
адресам официального доступа владельца. Кладёт в хранилище R2 (chronicle/…) и пишет на страницу Дхамы
ДВА блока: kind="chronicle" (ord 9001) — только Telegram, строки по месяцам, свежие сверху; и
kind="instagram" (ord 9002) — лента @mahabhava одной строкой БЕЗ дат. Слово основателя 26.12.2026:
«хроника и инстаграмная лента — не одно и то же, в инстаграм мы выкладываем не по порядку» — число
поста Instagram днём события не считается. Раздел переписывается по ходу переноса — страница наполняется, не дожидаясь конца.
Идемпотентен: что уже лежит в хранилище — не качает.

Env: как у visits_media.py · ONLY=ig|tg (по умолчанию оба) · LIMIT=N (сколько новых файлов за запуск)
"""
import asyncio, json, os, re, subprocess, sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import visits_media as vm

ROOT = vm.ROOT
PREFIX = "chronicle/"
ORD = 9001
ORD_IG = 9002
DL = Path(os.environ.get("DL_DIR", "/tmp/dhama-chronicle"))
MONTHS = ["Январь", "Февраль", "Март", "Апрель", "Май", "Июнь", "Июль", "Август", "Сентябрь", "Октябрь", "Ноябрь", "Декабрь"]
CT = {"mp4": "video/mp4", "jpg": "image/jpeg"}


def stored():
    out, tok = set(), None
    while True:
        kw = {"Bucket": vm.BUCKET, "Prefix": PREFIX, **({"ContinuationToken": tok} if tok else {})}
        r = vm.s3().list_objects_v2(**kw)
        out |= {o["Key"][len(PREFIX):] for o in r.get("Contents", [])}
        if not r.get("IsTruncated"): return out
        tok = r["NextContinuationToken"]


def put(name, path):
    vm.s3().upload_file(str(path), vm.BUCKET, PREFIX + name, ExtraArgs={"ContentType": CT[name.rsplit(".", 1)[-1]],
                                                                       "CacheControl": "public, max-age=31536000, immutable"})
    Path(path).unlink(missing_ok=True)


def poster_of(video, dest):
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-ss", "1", "-i", str(video), "-frames:v", "1",
                    "-vf", "scale='min(1280,iw)':-2", "-q:v", "3", str(dest)], check=False)
    if not dest.exists():  # ролик короче секунды — берём первый кадр
        subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", str(video), "-frames:v", "1", "-q:v", "3", str(dest)], check=False)
    return dest.exists()


MONTHS_OF = ["января", "февраля", "марта", "апреля", "мая", "июня", "июля", "августа", "сентября", "октября", "ноября", "декабря"]
# Instagram подписан по-английски: гость, прямо названный в подписи, получает имя по-русски, как на всей странице.
# Метка аккаунта (@…) именем не считается: она не говорит, кто в кадре.
IG_NAMES = [
    (r"departure of a prem[iī] Vai[sṣ][nṇ]ava", "Памяти Шрилы Нава Кишора даса Бабаджи Махараджа"),
    (r"^Meeting in Mayapur with Śrīla Nirañjana Swāmī", "Встреча со Шрилой Ниранджаной Свами Махараджем в Маяпуре"),
    (r"^Meeting with Śrīla Nirañjana Swāmī", "Встреча со Шрилой Ниранджаной Свами Махараджем"),
    (r"Bhakti Vijñāna Goswāmī Mahārāja", "Шрила Бхакти Вигьяна Госвами Махарадж, последний даршан Картики"),
    (r"^Last Kārtika Darśan of Mahābhāva Dhāma, V", "Последний даршан Картики в Махабхава Дхаме"),
    (r"^About Indradyumna Swami", "Об Индрадьюмне Свами Махарадже. Дханурдхара Свами Махарадж"),
    (r"^Radha Damodara Vilasa Bus", "Автобус «Радха Дамодара Виласа». Вишнуджана Свами, Тамал Кришна Госвами и Дханурдхара Свами Махараджи"),
    (r"^Just Believe", "Встреча со Шрилой Ниранджаной Свами Махараджем"),
    (r"^S P I R I T U A L", "Е.С. Бхакти Вигьяна Госвами Махарадж в Махабхава Дхаме"),
    (r"^(B L E S S I N G S|Blessings)", "Благословения"),
    (r"^Divine Darshan", "Божественный даршан"),
    (r"^Kartika Devi", "Картика Деви"),
    (r"^Kuṇḍeśvara", "Кундешвара Махадев в Махабхава Дхаме"),
    (r"^Mahābhāva Dhāma — a Hare", "Махабхава Дхама"),
    (r"^Prāṇ Kṛṣṇa Dāsa Bābājī Mahārāja is", "Пран Кришна дас Бабаджи Махарадж в Махабхава Дхаме"),
]


def caption_of(text, limit=140):
    """Подпись кадра — первая строка поста слугой Дхамы: без эмодзи, подписи «dāsa», ссылок и меток аккаунтов."""
    t = re.sub(r"[\U0001F000-\U0001FAFF\u2600-\u27BF\uFE0F\u200d]", "", text or "")
    t = re.sub(r"(?im)^\s*d[aā]sa\s*$", "", t)
    t = re.sub(r"\(?https?://\S+\)?|@[\w.]+|\*\*|__", "", t)
    line = next((p.strip(" —-") for p in t.split("\n") if len(p.strip(" —-.")) > 2), "")
    if re.fullmatch(r"\S(\s+\S)+", line): line = " ".join("".join(w.split()) for w in re.split(r"\s{2,}", line))   # «Ж И В О Й   А Л Т А Р Ь»
    line = re.sub(r"\s+", " ", line)
    if len(line) > limit:
        ends = [m.end() for m in re.finditer(r"[.!?…]»?(?=\s)", line[:limit + 1])]
        line = line[:ends[-1]] if ends and ends[-1] > 24 else line[:limit].rsplit(" ", 1)[0].rstrip(" ,;:—-") + "…"
        if line.count("«") > line.count("»"): line += "»"
    return line


def ig_caption(text):
    t = re.sub(r"@[\w.]+", "", text or "").strip()
    return next((ru for rx, ru in IG_NAMES if re.search(rx, t)), None) or caption_of(text)


def plan():
    """Что должно быть в хронике: [{key, kind, date, file, poster, dur, src}] — свежие сверху."""
    visits = json.loads(vm.PLAN.read_text(encoding="utf-8"))
    ms = json.loads((ROOT / "docs" / "data" / "dhama" / "telegram-anudasa.json").read_text(encoding="utf-8"))["messages"]
    by = {m["id"]: m for m in ms}
    used, used_ig = set(), set()
    for g in visits["guests"]:
        used_ig |= set((g.get("ig") or [])[:vm.IG_PER_GUEST]) | set(g.get("ig_dupes") or [])
        for pid in g["posts"]:
            head = by.get(pid); used.add(pid)
            if head and head.get("grouped_id"):
                used |= {m["id"] for m in ms if m.get("grouped_id") == head["grouped_id"]}
    album = {}   # подпись альбома стоит у одного его кадра — она относится ко всем
    for m in ms:
        if m.get("grouped_id") and (m.get("text") or "").strip(): album.setdefault(m["grouped_id"], m["text"])
    own = visits.get("chronicle_caps") or {}   # слово основателя к кадру без подписи
    text_of = lambda m: own.get(str(m["id"])) or (m.get("text") or "").strip() or album.get(m.get("grouped_id"), "")
    igt = json.loads((ROOT / "docs" / "data" / "dhama" / "instagram-mahabhava.json").read_text(encoding="utf-8"))["posts"]
    igt = {p["shortcode"]: p.get("caption") or "" for p in igt}
    off = json.loads((ROOT / "docs" / "data" / "dhama" / "not-dhama.json").read_text(encoding="utf-8"))   # не о Дхаме — слово основателя 28.12.2026
    off_tg = {i for v in off["telegram"].values() for i in v}; off_ig = {i for v in off["instagram"].values() for i in v}
    items = []
    for m in ms:
        if m["id"] in used or m["id"] in off_tg or m.get("fwd_from"): continue
        if m.get("media") == "photo":
            items.append({"key": f"tg-{m['id']}", "kind": "image", "date": m["date"][:10], "file": f"anudasa-{m['id']}.jpg", "tg": m["id"], "cap": caption_of(text_of(m))})
        elif m.get("media") == "video":
            items.append({"key": f"tg-{m['id']}", "kind": "video", "date": m["date"][:10], "file": f"anudasa-{m['id']}.mp4",
                          "poster": f"anudasa-{m['id']}-poster.jpg", "dur": int(m.get("duration") or 0), "tg": m["id"], "cap": caption_of(text_of(m))})
    ig = json.loads(vm.IG_URLS.read_text(encoding="utf-8"))["media"]
    for code, mi in ig.items():
        if code in used_ig or code in off_ig or not mi.get("date"): continue
        if mi.get("type") == "VIDEO":
            items.append({"key": f"ig-{code}", "kind": "video", "date": mi["date"], "file": f"ig-{code}.mp4", "poster": f"ig-{code}-poster.jpg",
                          "url": mi.get("url"), "thumb": mi.get("thumb"), "cap": ig_caption(igt.get(code))})
        else:
            items.append({"key": f"ig-{code}", "kind": "image", "date": mi["date"], "file": f"ig-{code}.jpg", "url": mi.get("url"), "cap": ig_caption(igt.get(code))})
    items.sort(key=lambda x: (x["date"], x["key"]), reverse=True)
    return visits["page_slug"], items


def publish(slug, items, have):
    def row_of(it):
        row = {"kind": it["kind"], "src": "/media/" + PREFIX + it["file"]}
        if it.get("poster") and it["poster"] in have: row["poster"] = "/media/" + PREFIX + it["poster"]
        if it.get("dur"): row["dur"] = it["dur"]
        if it.get("cap"): row["cap"] = it["cap"]
        if "tg" in it: row["when"] = f"{int(it['date'][8:])} {MONTHS_OF[int(it['date'][5:7]) - 1]} {it['date'][:4]}"   # у Instagram числа поста днём события не считаются
        return row
    rows, cur, feed = [], None, []
    for it in items:
        if it["file"] not in have: continue
        if "tg" not in it: feed.append(row_of(it)); continue
        y, mo = it["date"][:4], int(it["date"][5:7])
        title = f"{MONTHS[mo - 1]} {y}"
        if not cur or cur["who"] != title:
            cur = {"who": title, "when": "", "items": []}; rows.append(cur)
        cur["items"].append(row_of(it))
    for ord_, kind, data in ((ORD, "chronicle", rows), (ORD_IG, "instagram", [{"who": "@mahabhava", "when": "", "items": feed}] if feed else [])):
        vm.d1("DELETE FROM content_blocks WHERE slug = ? AND ord = ?", (slug, ord_))
        if data: vm.d1("INSERT INTO content_blocks (slug, ord, kind, text, image) VALUES (?,?,?,?,?)", (slug, ord_, kind, json.dumps(data, ensure_ascii=False), None))
    n = sum(len(r["items"]) for r in rows)
    print(f"::notice::на странице: хроника {n} кадров за {len(rows)} мес. · лента Instagram {len(feed)}", flush=True)
    return n


async def main():
    slug, items = plan()
    only = os.environ.get("ONLY", ""); limit = int(os.environ.get("LIMIT") or 100000)
    print(f"::notice::в хронике по плану {len(items)}: фото {sum(1 for i in items if i['kind'] == 'image')}, видео {sum(1 for i in items if i['kind'] == 'video')}", flush=True)
    if os.environ.get("DRY"): return
    have = stored(); DL.mkdir(parents=True, exist_ok=True); new = 0

    def tick():
        nonlocal new
        new += 1
        if new % 20 == 0: publish(slug, items, have)

    # 1) Instagram — первым: адреса временные
    if only in ("", "ig"):
        for it in items:
            if new >= limit: break
            if "url" not in it or it["file"] in have or not it["url"]: continue
            dest = DL / it["file"]
            if not vm.fetch(it["url"], dest): continue
            if it["kind"] == "video":
                pp = DL / it["poster"]
                if (it.get("thumb") and vm.fetch(it["thumb"], pp)) or poster_of(dest, pp): put(it["poster"], pp); have.add(it["poster"])
            put(it["file"], dest); have.add(it["file"]); print(f"готово: {it['key']}", flush=True); tick()
        publish(slug, items, have)
    # 2) Telegram: сначала фото (лёгкие), потом видео, свежие первыми
    if only in ("", "tg"):
        todo = [it for it in items if "tg" in it and it["file"] not in have]
        todo.sort(key=lambda x: x["kind"] != "image")   # устойчиво: порядок по дате сохраняется
        if todo and new < limit:
            from tg_archive import build_client, ensure_faststart
            client = build_client(); await client.start()
            ent = await client.get_entity(json.loads(vm.PLAN.read_text(encoding="utf-8"))["channel"])
            for it in todo:
                if new >= limit: break
                m = await client.get_messages(ent, ids=it["tg"])
                if not m or not (m.photo or m.video): print(f"::warning::поста {it['tg']} нет"); continue
                dest = DL / it["file"]
                try: await client.download_media(m, file=str(dest))
                except Exception as e: print(f"::warning::не скачался пост {it['tg']}: {e}", flush=True); continue
                if not dest.exists(): continue
                if it["kind"] == "video":
                    try: ensure_faststart(dest)
                    except Exception as e: print(f"faststart {it['file']}: {e}")
                    pp = DL / it["poster"]
                    if poster_of(dest, pp): put(it["poster"], pp); have.add(it["poster"])
                put(it["file"], dest); have.add(it["file"]); print(f"готово: {it['key']} ({it['kind']})", flush=True); tick()
            await client.disconnect()
    publish(slug, items, have)


if __name__ == "__main__":
    asyncio.run(main())

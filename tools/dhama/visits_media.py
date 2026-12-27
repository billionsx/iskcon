#!/usr/bin/env python3
"""Гости Mahābhāva Dhāma: медиа из канала слуги Дхамы → своё хранилище R2 → страница Дхамы.

Берёт docs/data/dhama/visits.json, скачивает из Telegram фото/видео/звук названных постов
(альбом — целиком), кладёт в своё хранилище Cloudflare R2 и пишет на страницу
Дхамы раздел «Гости Дхамы» блоками content_blocks (ord ≥ 9000; раздел переписывается целиком,
остальная страница не трогается). Идемпотентен: что уже лежит в хранилище — не качает повторно.

Env: TG_API_ID, TG_API_HASH, TG_SESSION_STRING ·
     CLOUDFLARE_API_TOKEN, CLOUDFLARE_ACCOUNT_ID, D1_DATABASE_ID · DRY=1 (только план)
"""
import asyncio, json, os, subprocess, sys, time, urllib.request, urllib.error
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "tools" / "tg-archive"))
PLAN = ROOT / "docs" / "data" / "dhama" / "visits.json"
OUT = ROOT / "docs" / "data" / "dhama" / "visits-media.json"
DL = Path(os.environ.get("DL_DIR", "/tmp/dhama-dl"))
ORD0 = 9000
EXT = {"video": "mp4", "photo": "jpg", "audio": "mp3"}


def kind_of(m):
    if m.photo: return "photo"
    if m.video: return "video"
    if m.audio or m.voice: return "audio"
    return None


BUCKET = "mahabhava-media"
PREFIX = "guests/"
CT = {"mp4": "video/mp4", "jpg": "image/jpeg", "mp3": "audio/mpeg", "m4a": "audio/mp4", "ogg": "audio/ogg",
      "oga": "audio/ogg", "aac": "audio/aac", "wav": "audio/wav", "flac": "audio/flac"}
_s3 = None


def cf(method, path, body=None):
    tok = os.environ["CLOUDFLARE_API_TOKEN"]
    rq = urllib.request.Request("https://api.cloudflare.com/client/v4" + path, method=method,
                                data=json.dumps(body).encode() if body is not None else None,
                                headers={"Authorization": f"Bearer {tok}", "Content-Type": "application/json"})
    try:
        with urllib.request.urlopen(rq, timeout=60) as r: return r.status, json.loads(r.read().decode())
    except urllib.error.HTTPError as e:
        return e.code, {"raw": e.read().decode()[:300]}


def s3():
    """Своё хранилище Cloudflare R2 (решение основателя 24.12.2026: archive.org отклонил новый раздел
    как «спам»). Ключи S3 выводятся из токена выкладки: id токена + SHA-256 его значения — так
    описано у Cloudflare, отдельный секрет не нужен. Корзина создаётся здесь же, если её нет."""
    global _s3
    if _s3: return _s3
    import boto3, hashlib
    acc = os.environ["CLOUDFLARE_ACCOUNT_ID"]; tok = os.environ["CLOUDFLARE_API_TOKEN"]
    st, j = cf("GET", "/user/tokens/verify")
    if st != 200: raise SystemExit(f"токен Cloudflare не проверился: {st} {j}")
    st, j2 = cf("POST", f"/accounts/{acc}/r2/buckets", {"name": BUCKET})
    if st == 200: print(f"корзина {BUCKET} создана", flush=True)
    elif st != 409: raise SystemExit(f"R2: корзину создать не удалось: {st} {j2}")
    _s3 = boto3.client("s3", endpoint_url=f"https://{acc}.r2.cloudflarestorage.com", region_name="auto",
                       aws_access_key_id=j["result"]["id"], aws_secret_access_key=hashlib.sha256(tok.encode()).hexdigest())
    return _s3


def stored():
    out, tok = set(), None
    while True:
        kw = {"Bucket": BUCKET, "Prefix": PREFIX, **({"ContinuationToken": tok} if tok else {})}
        r = s3().list_objects_v2(**kw)
        out |= {o["Key"][len(PREFIX):] for o in r.get("Contents", [])}
        if not r.get("IsTruncated"): return out
        tok = r["NextContinuationToken"]


def put(part):
    for name, path in part.items():
        s3().upload_file(path, BUCKET, PREFIX + name, ExtraArgs={"ContentType": CT.get(name.rsplit(".", 1)[-1], "application/octet-stream"),
                                                                 "CacheControl": "public, max-age=31536000, immutable"})


def d1(sql, params=()):
    acc = os.environ["CLOUDFLARE_ACCOUNT_ID"]; db = os.environ["D1_DATABASE_ID"]; tok = os.environ["CLOUDFLARE_API_TOKEN"]
    rq = urllib.request.Request(f"https://api.cloudflare.com/client/v4/accounts/{acc}/d1/database/{db}/query",
                                data=json.dumps({"sql": sql, "params": list(params)}).encode(),
                                headers={"Authorization": f"Bearer {tok}", "Content-Type": "application/json"})
    for attempt in range(8):
        try:
            with urllib.request.urlopen(rq, timeout=60) as r:
                time.sleep(0.15)
                return json.loads(r.read().decode())["result"][0]["results"]
        except urllib.error.HTTPError as e:
            body = e.read().decode()[:300]
            if e.code in (429, 500, 502, 503) and attempt < 7:
                time.sleep(3 * (attempt + 1)); continue
            raise SystemExit(f"D1 {e.code}: {body}")


async def collect(plan):
    from tg_archive import build_client, ensure_faststart
    client = build_client(); await client.start()
    ent = await client.get_entity(plan["channel"])
    have = stored()
    DL.mkdir(parents=True, exist_ok=True)
    out, upload = [], {}
    for g in plan["guests"]:
        items, caption = [], ""
        for pid in g["posts"]:
            head = await client.get_messages(ent, ids=pid)
            if not head: print(f"::warning::поста {pid} нет"); continue
            msgs = [head]
            if head.grouped_id:
                near = await client.get_messages(ent, ids=list(range(pid - 10, pid + 11)))
                msgs = sorted([m for m in near if m and m.grouped_id == head.grouped_id], key=lambda m: m.id)
            for m in msgs:
                if m.message and not caption: caption = m.message.strip()
                k = kind_of(m)
                if not k: continue
                ext = EXT[k]
                if k == "audio":
                    ext = (getattr(m.file, "ext", "") or ".mp3").lstrip(".").lower()
                    if ext not in ("mp3", "m4a", "ogg", "oga", "aac", "wav", "flac"): ext = "mp3"
                name = f"anudasa-{m.id}.{ext}"
                poster = f"anudasa-{m.id}-poster.jpg" if k == "video" else None
                it = {"post": m.id, "kind": k, "file": name, "poster": poster, "date": m.date.strftime("%Y-%m-%d"),
                      "duration": int(getattr(m.file, "duration", 0) or 0) or None}
                need = name not in have or (poster and poster not in have)
                if need and not os.environ.get("DRY"):
                    dest = DL / name
                    if not dest.exists():
                        print(f"качаю пост {m.id} ({k})", flush=True); await client.download_media(m, file=str(dest))
                    if k == "video":
                        try: ensure_faststart(dest)
                        except Exception as e: print(f"faststart {name}: {e}")
                        pp = DL / poster
                        if not pp.exists():
                            subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-ss", "1", "-i", str(dest), "-frames:v", "1",
                                            "-vf", "scale='min(1280,iw)':-2", "-q:v", "3", str(pp)], check=False)
                        if pp.exists(): upload[poster] = str(pp)
                        else: it["poster"] = None
                    upload[name] = str(dest)
                    # Сразу в хранилище и долой с диска: первый запуск 24.12.2026 копил всё до конца,
                    # за два часа не показал ни строки и при обрыве потерял бы скачанное.
                    part = {k: upload[k] for k in ([name] + ([poster] if it["poster"] else []))}
                    put(part)
                    for fp in part.values(): Path(fp).unlink(missing_ok=True)
                    print(f"готово: пост {m.id} ({k}) в хранилище", flush=True)
                items.append(it)
        out.append({**g, "caption": caption, "items": items})
    await client.disconnect()
    return out, upload


IG_URLS = ROOT / "docs" / "data" / "dhama" / "instagram-media-urls.json"
IG_PER_GUEST = 3   # на страницу — не больше трёх рилсов гостя: в Instagram один визит часто нарезан на десяток


def fetch(url, dest):
    rq = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0"})
    try:
        with urllib.request.urlopen(rq, timeout=180) as r, open(dest, "wb") as f:
            while True:
                chunk = r.read(1 << 20)
                if not chunk: break
                f.write(chunk)
        return True
    except urllib.error.HTTPError as e:
        print(f"::warning::не скачалось {dest.name}: {e.code} {e.read().decode(errors='replace')[:120]}", flush=True); return False
    except Exception as e:
        print(f"::warning::не скачалось {dest.name}: {e}", flush=True); return False


def add_instagram(guests):
    """Рилсы гостей из @mahabhava (поле ig в visits.json) — в то же хранилище, тем же разделом."""
    if not IG_URLS.exists(): return
    media = json.loads(IG_URLS.read_text(encoding="utf-8"))["media"]
    have = stored()
    for g in guests:
        for code in (g.get("ig") or [])[:IG_PER_GUEST]:
            mi = media.get(code)
            if not mi or mi.get("type") != "VIDEO" or not mi.get("url"): continue
            name, poster = f"ig-{code}.mp4", f"ig-{code}-poster.jpg"
            it = {"post": code, "kind": "video", "file": name, "poster": poster, "date": mi.get("date"), "duration": None, "from": "instagram"}
            if not os.environ.get("DRY") and not os.environ.get("DRY_IG"):
                if name not in have:
                    if not fetch(mi["url"], DL / name): continue
                    put({name: str(DL / name)}); (DL / name).unlink(missing_ok=True); have.add(name)
                    print(f"готово: рилс {code} в хранилище", flush=True)
                if poster not in have:
                    if mi.get("thumb") and fetch(mi["thumb"], DL / poster):
                        put({poster: str(DL / poster)}); (DL / poster).unlink(missing_ok=True); have.add(poster)
                    else: it["poster"] = None
            g["items"].append(it)


def blocks_of(plan, guests):
    """Раздел — ОДИН блок kind="guests": строки гостей с узкой лентой кадров (DhamaGuests.tsx).
    Первая вёрстка (24.12.2026) ставила каждое видео отдельным блоком во всю ширину — основатель
    справедливо назвал это вёрсткой студента."""
    base = "/media/" + PREFIX   # адрес наш; где лежит файл — решает воркер (переезд без правки страниц)
    gs = []
    for g in guests:
        items = []
        for it in g["items"]:
            row = {"kind": "image" if it["kind"] == "photo" else it["kind"], "src": base + it["file"]}
            if it.get("poster"): row["poster"] = base + it["poster"]
            if it.get("duration"): row["dur"] = it["duration"]
            row.update({k: v for k, v in ((g.get("frames") or {}).get(str(it["post"])) or {}).items() if k in ("who", "cap", "when")})
            items.append(row)
        if items: gs.append({"who": g["who"], "when": g["when"], "items": items})
    return [("guests", json.dumps(gs, ensure_ascii=False), None)] if gs else []


def collect_offline(plan):
    """Без Telegram: состав постов и альбомов берём из готовой выгрузки канала, а на страницу ставим
    то, что уже лежит в хранилище. Нужен, чтобы раздел появлялся по мере переноса, а не в самом конце."""
    ms = json.loads((ROOT / "docs" / "data" / "dhama" / "telegram-anudasa.json").read_text(encoding="utf-8"))["messages"]
    by = {m["id"]: m for m in ms}
    out = []
    for g in plan["guests"]:
        items = []
        for pid in g["posts"]:
            head = by.get(pid)
            if not head: continue
            grp = [m for m in ms if head.get("grouped_id") and m.get("grouped_id") == head["grouped_id"]] or [head]
            for m in sorted(grp, key=lambda x: x["id"]):
                k = m.get("media")
                if k not in EXT: continue
                names = [f"anudasa-{m['id']}.{e}" for e in ([EXT[k]] if k != "audio" else ["mp3", "m4a", "ogg", "oga", "aac", "wav", "flac"])]
                items.append({"post": m["id"], "kind": k, "names": names, "file": names[0],
                              "poster": f"anudasa-{m['id']}-poster.jpg" if k == "video" else None,
                              "date": (m.get("date") or "")[:10], "duration": int(m.get("duration") or 0) or None})
        out.append({**g, "caption": "", "items": items})
    return out


def main():
    plan = json.loads(PLAN.read_text(encoding="utf-8"))
    if os.environ.get("PUBLISH_ONLY"):
        guests, upload = collect_offline(plan), {}
        have = stored()
        for g in guests:
            for it in g["items"]:
                it["file"] = next((n for n in it.pop("names") if n in have), it["file"])
                if it["poster"] and it["poster"] not in have: it["poster"] = None
        os.environ["DRY_IG"] = "1"
    else:
        guests, upload = asyncio.run(collect(plan))
    n = sum(len(g["items"]) for g in guests)
    print(f"::notice::гостей {len(guests)} · медиа {n} · к загрузке файлов {len(upload)}")
    if os.environ.get("DRY"):
        print(json.dumps(guests, ensure_ascii=False)[:3000]); return
    add_instagram(guests)
    have = stored()
    for g in guests:  # на страницу идёт только то, что реально лежит в хранилище
        g["items"] = [it for it in g["items"] if it["file"] in have or it["file"] in upload]
        for it in g["items"]:
            if it.get("poster") and it["poster"] not in have: it["poster"] = None
    blocks = blocks_of(plan, guests)
    slug = plan["page_slug"]
    base = d1("SELECT COUNT(*) AS n FROM content_blocks WHERE slug = ? AND ord < ?", (slug, ORD0))[0]["n"]
    if not base: raise SystemExit(f"у страницы {slug} нет блоков — раздел некуда дописывать")
    d1("DELETE FROM content_blocks WHERE slug = ? AND ord >= ? AND kind = 'guests'", (slug, ORD0))  # хронику (ord 9001) ведёт chronicle_media.py
    for i, (kind, text, image) in enumerate(blocks):
        d1("INSERT INTO content_blocks (slug, ord, kind, text, image) VALUES (?,?,?,?,?)", (slug, ORD0 + i, kind, text, image))
    got = d1("SELECT COUNT(*) AS n FROM content_blocks WHERE slug = ? AND ord >= ? AND kind = 'guests'", (slug, ORD0))[0]["n"]
    if got != len(blocks): raise SystemExit(f"записано {got} блоков из {len(blocks)}")
    OUT.write_text(json.dumps({"bucket": BUCKET, "prefix": PREFIX, "page_slug": slug, "blocks": len(blocks), "guests": guests},
                              ensure_ascii=False, indent=1), encoding="utf-8")
    print(f"::notice::раздел «Гости Дхамы»: {len(blocks)} блоков на странице {slug} (основных блоков {base})")


if __name__ == "__main__":
    main()

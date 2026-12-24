#!/usr/bin/env python3
"""Гости Mahābhāva Dhāma: медиа из канала слуги Дхамы → archive.org → страница Дхамы.

Берёт docs/data/dhama/visits.json, скачивает из Telegram фото/видео/звук названных постов
(альбом — целиком), кладёт на archive.org (свой объект, не чужой сервер) и пишет на страницу
Дхамы раздел «Гости Дхамы» блоками content_blocks (ord ≥ 9000; раздел переписывается целиком,
остальная страница не трогается). Идемпотентен: что уже лежит на archive.org — не качает повторно.

Env: TG_API_ID, TG_API_HASH, TG_SESSION_STRING · IA_ACCESS_KEY, IA_SECRET_KEY ·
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


def ia_files(ident):
    try:
        with urllib.request.urlopen(f"https://archive.org/metadata/{ident}", timeout=60) as r:
            return {f["name"] for f in (json.loads(r.read().decode()).get("files") or [])}
    except urllib.error.HTTPError as e:
        print(f"archive.org metadata {e.code}: {e.read().decode()[:200]}"); return set()
    except Exception as e:
        print(f"archive.org metadata: {e}"); return set()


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


def ia_put(ident, part):
    from internetarchive import upload as ia_upload
    md = {"mediatype": "movies", "collection": "opensource_movies", "title": "Mahābhāva Dhāma — гости Дхамы",
          "description": "Те, кто пришёл в Mahābhāva Dhāma лично. Летопись слуги Дхамы.", "language": "rus"}
    rs = ia_upload(ident, files=part, metadata=md, access_key=os.environ["IA_ACCESS_KEY"],
                   secret_key=os.environ["IA_SECRET_KEY"], retries=5, retries_sleep=20, verbose=False)
    bad = [r for r in rs if getattr(r, "status_code", 200) not in (200, None)]
    if bad: raise SystemExit(f"archive.org: не загрузилось {len(bad)} файлов")


async def collect(plan):
    from tg_archive import build_client, ensure_faststart
    client = build_client(); await client.start()
    ent = await client.get_entity(plan["channel"])
    have = ia_files(plan["ia_identifier"])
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
                    # Сразу на archive.org и долой с диска: первый запуск 24.12.2026 копил всё до конца,
                    # за два часа не показал ни строки и при обрыве потерял бы скачанное.
                    part = {k: upload[k] for k in ([name] + ([poster] if it["poster"] else []))}
                    ia_put(plan["ia_identifier"], part)
                    for fp in part.values(): Path(fp).unlink(missing_ok=True)
                    print(f"готово: пост {m.id} ({k}) на archive.org", flush=True)
                items.append(it)
        out.append({**g, "caption": caption, "items": items})
    await client.disconnect()
    return out, upload


def blocks_of(plan, guests):
    ident = plan["ia_identifier"]; ia = f"https://archive.org/download/{ident}/"
    b = [("heading", "Гости Дхамы", None)]
    for g in guests:
        if not g["items"]: continue
        b.append(("accent", f'{g["who"]} · {g["when"]}', None))
        for it in g["items"]:
            if it["kind"] == "video": b.append(("video", f'/video/{ident}/{it["file"]}', ia + it["poster"] if it["poster"] else None))
            elif it["kind"] == "audio": b.append(("audio", f'/audio/{ident}/{it["file"]}', None))
            else: b.append(("image", None, ia + it["file"]))
    return b


def main():
    plan = json.loads(PLAN.read_text(encoding="utf-8"))
    guests, upload = asyncio.run(collect(plan))
    n = sum(len(g["items"]) for g in guests)
    print(f"::notice::гостей {len(guests)} · медиа {n} · к загрузке файлов {len(upload)}")
    if os.environ.get("DRY"):
        print(json.dumps(guests, ensure_ascii=False)[:3000]); return
    have = ia_files(plan["ia_identifier"])
    for g in guests:  # на страницу идёт только то, что реально лежит на archive.org
        g["items"] = [it for it in g["items"] if it["file"] in have or it["file"] in upload]
    blocks = blocks_of(plan, guests)
    slug = plan["page_slug"]
    base = d1("SELECT COUNT(*) AS n FROM content_blocks WHERE slug = ? AND ord < ?", (slug, ORD0))[0]["n"]
    if not base: raise SystemExit(f"у страницы {slug} нет блоков — раздел некуда дописывать")
    d1("DELETE FROM content_blocks WHERE slug = ? AND ord >= ?", (slug, ORD0))
    for i, (kind, text, image) in enumerate(blocks):
        d1("INSERT INTO content_blocks (slug, ord, kind, text, image) VALUES (?,?,?,?,?)", (slug, ORD0 + i, kind, text, image))
    got = d1("SELECT COUNT(*) AS n FROM content_blocks WHERE slug = ? AND ord >= ?", (slug, ORD0))[0]["n"]
    if got != len(blocks): raise SystemExit(f"записано {got} блоков из {len(blocks)}")
    OUT.write_text(json.dumps({"ia_identifier": plan["ia_identifier"], "page_slug": slug, "blocks": len(blocks), "guests": guests},
                              ensure_ascii=False, indent=1), encoding="utf-8")
    print(f"::notice::раздел «Гости Дхамы»: {len(blocks)} блоков на странице {slug} (основных блоков {base})")


if __name__ == "__main__":
    main()

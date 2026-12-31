#!/usr/bin/env python3
"""Быстрые копии медиа презентации Дхамы. Исходники не меняются.

Видео канала лежали как сняты: 1080p по 6–9 Мбит/с, отдельные ролики до 1,6 ГБ — на телефоне они
открывались секундами. Здесь каждому ролику из guests/ и chronicle/ делается v720/<ключ>.mp4
(короткая сторона 720, до 2 Мбит/с, указатель в начале файла, ключевой кадр каждые 2 с), каждой
записи киртана — a96/<ключ>.mp3 (96 кбит/с, без вшитой обложки 1920×1920), каждому снимку —
t1280/<ключ>.webp для экранов телефонов с тройной плотностью. Обложки Instagram пришли шириной 640:
тот же самый кадр находится в самом ролике и берётся оттуда в полном размере.

Env: как у visits_media.py · MODE=video|photo · SHARD=i/n · FORCE=1. Готовые копии пропускает.
"""
import io, json, os, re, subprocess, sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent))
import visits_media as vm
from PIL import Image, ImageOps

s3 = vm.s3(); FORCE = bool(os.environ.get("FORCE")); CACHE = "public, max-age=31536000, immutable"


def keys(prefix):
    out = {}
    for page in s3.get_paginator("list_objects_v2").paginate(Bucket=vm.BUCKET, Prefix=prefix):
        for o in page.get("Contents", []): out[o["Key"]] = o["Size"]
    return out


def webp(im, key, q=84, side=0):
    side = side or (1280 if im.height >= im.width else 1920)
    if im.width > side: im = im.resize((side, round(im.height * side / im.width)), Image.LANCZOS)
    buf = io.BytesIO(); im.convert("RGB").save(buf, "WEBP", quality=q, method=5)
    s3.put_object(Bucket=vm.BUCKET, Key=key, Body=buf.getvalue(), ContentType="image/webp", CacheControl=CACHE)


def big(k): return "t1280/" + re.sub(r"\.[A-Za-z0-9]+$", "", k) + ".webp"


def full():
    """t2560/ — почти исходник для Мака с Retina: снимок стоит во всю колонку, а исходник заметно крупнее t1280. PNG на 5–7 МБ туда не ставим."""
    have = keys("t2560/"); src = {}
    for p in ("site/", "chronicle/"): src.update(keys(p))
    todo = [k for k in src if re.search(r"\.(jpe?g|png|webp)$", k, re.I) and "site/acharya/" not in k and "-poster." not in k and (FORCE or big(k).replace("t1280/", "t2560/") not in have)]

    def one(k):
        try:
            im = ImageOps.exif_transpose(Image.open(io.BytesIO(s3.get_object(Bucket=vm.BUCKET, Key=k)["Body"].read())))
            if im.width <= (1280 if im.height >= im.width else 1920) * 1.2: return None
            webp(im, big(k).replace("t1280/", "t2560/"), 82, 2560); return True
        except Exception as e:
            print(f"::warning::{k}: {type(e).__name__} {e}", flush=True); return False
    with ThreadPoolExecutor(6) as ex: r = list(ex.map(one, todo))
    print(f"::notice::снимков в t2560: сделано {r.count(True)}, не крупнее t1280 {r.count(None)}, не вышло {r.count(False)}")


def photos():
    have = keys("t1280/"); src = {}
    for p in ("site/", "guests/", "chronicle/"): src.update(keys(p))
    todo = [k for k in src if re.search(r"\.(jpe?g|png|webp)$", k, re.I) and (FORCE or big(k) not in have)]

    def one(k):
        try:
            im = ImageOps.exif_transpose(Image.open(io.BytesIO(s3.get_object(Bucket=vm.BUCKET, Key=k)["Body"].read())))
            if re.search(r"/ig-.+-poster\.", k) and im.width < 720: return None   # этим кадр в полном размере достанет видео
            webp(im, big(k)); return True
        except Exception as e:
            print(f"::warning::{k}: {type(e).__name__} {e}", flush=True); return False
    with ThreadPoolExecutor(6) as ex: r = list(ex.map(one, todo))
    print(f"::notice::снимков в t1280: сделано {r.count(True)} из {len(todo)}, обложек ждут видео {r.count(None)}, не вышло {r.count(False)}")


def probe(p):
    r = subprocess.run(["ffprobe", "-v", "error", "-show_streams", "-show_format", "-of", "json", str(p)], capture_output=True, text=True)
    j = json.loads(r.stdout); v = next(s for s in j["streams"] if s["codec_type"] == "video")
    return v, float(j["format"]["duration"]), int(j["format"].get("bit_rate") or 0)


def ff(*a): subprocess.run(["ffmpeg", "-y", "-loglevel", "error", *map(str, a)], check=True)


def cover(video, key, dur):
    """Тот же кадр, что на маленькой обложке, — из самого ролика. Похожего нет — остаётся обложка."""
    pk = re.sub(r"\.mp4$", "-poster.jpg", key)
    try: small = Image.open(io.BytesIO(s3.get_object(Bucket=vm.BUCKET, Key=pk)["Body"].read())).convert("RGB")
    except Exception: return
    if small.width >= 720: return
    W, H = 36, 64
    ref = list(small.resize((W, H), Image.BILINEAR).getdata()); fps = 4 if dur < 200 else 1
    raw = subprocess.run(["ffmpeg", "-loglevel", "error", "-i", str(video), "-vf", f"fps={fps},scale={W}:{H}:flags=bilinear", "-f", "rawvideo", "-pix_fmt", "rgb24", "-"], capture_output=True).stdout
    n = W * H * 3; flat = [c for px in ref for c in px]; best = (1e9, 0)
    for i in range(len(raw) // n):
        f = raw[i * n:(i + 1) * n]; d = sum(abs(a - b) for a, b in zip(f, flat)) / n
        if d < best[0]: best = (d, i)
    if best[0] > 9: print(f"::notice::{key}: обложки нет среди кадров ({best[0]:.1f}) — остаётся своя"); webp(small, big(pk)); return
    out = Path("/tmp/cover.png"); out.unlink(missing_ok=True)
    ff("-ss", f"{best[1] / fps:.3f}", "-i", video, "-frames:v", 1, out)
    if out.exists(): webp(Image.open(out), big(pk)); print(f"обложка {key}: {best[0]:.1f}", flush=True)


def videos():
    i, n = map(int, os.environ.get("SHARD", "0/1").split("/"))
    src = {}
    for p in ("guests/", "chronicle/"): src.update(keys(p))
    src = {k: v for k, v in src.items() if re.search(r"\.(mp4|mp3)$", k)}
    # поровну по объёму: самые тяжёлые раздаются первыми
    load, mine = [0] * n, []
    for k in sorted(src, key=lambda x: (-src[x], x)):
        j = load.index(min(load)); load[j] += src[k] + 20_000_000
        if j == i: mine.append(k)
    have = keys("v720/") | keys("a96/"); done = 0; was = now = 0
    a, b = Path("/tmp/in.bin"), Path("/tmp/out")
    for k in mine:
        audio = k.endswith(".mp3"); ok = ("a96/" if audio else "v720/") + k
        if ok in have and not FORCE: continue
        try:
            a.unlink(missing_ok=True); s3.download_file(vm.BUCKET, k, str(a)); out = b.with_suffix(".mp3" if audio else ".mp4")
            if audio: ff("-i", a, "-vn", "-map_metadata", "-1", "-c:a", "libmp3lame", "-b:a", "96k", "-ar", "44100", out)
            else:
                v, dur, rate = probe(a); w, h = v["width"], v["height"]
                sar = ["-map", "0:v:0", "-map", "0:a:0?", "-map_metadata", "-1", "-movflags", "+faststart"]
                if v["codec_name"] == "h264" and min(w, h) <= 720 and rate < 2_300_000: ff("-i", a, *sar, "-c", "copy", out)
                else:
                    vf = "scale='if(gt(iw,ih),-2,min(720,iw))':'if(gt(iw,ih),min(720,ih),-2)':flags=lanczos,format=yuv420p"
                    if v.get("color_transfer") in ("arib-std-b67", "smpte2084"): vf = "zscale=t=linear:npl=203,format=gbrpf32le,zscale=p=bt709,tonemap=hable:desat=0,zscale=t=bt709:m=bt709:r=tv," + vf
                    ff("-i", a, *sar, "-vf", vf, "-c:v", "libx264", "-preset", "veryfast", "-profile:v", "high", "-crf", 23, "-maxrate", "2000k", "-bufsize", "4000k",
                       "-g", 60, "-r", 30, "-c:a", "aac", "-b:a", "112k", "-ac", 2, out)
                if "/ig-" in k: cover(a, k, dur)
            s3.upload_file(str(out), vm.BUCKET, ok, ExtraArgs={"ContentType": "audio/mpeg" if audio else "video/mp4", "CacheControl": CACHE})
            was += src[k]; now += out.stat().st_size; done += 1; out.unlink()
            print(f"{k}: {src[k] // 1048576} МБ, готово", flush=True)
        except Exception as e: print(f"::warning::{k}: {type(e).__name__} {str(e)[:300]}", flush=True)
    print(f"::notice::{i + 1}/{n}: копий {done} из {len(mine)}, {was / 1e9:.2f} ГБ → {now / 1e9:.2f} ГБ", flush=True)


TALL = {"sp/wave-amsterdam": (0.9, 1440)}   # ключ: (ширина к высоте, ширина копии)


def tall():
    """t1280/<ключ>-tall.webp: середина широкого снимка для сцены во весь экран iPhone. Целый кадр в 5,5 Мпикс Safari раскрывал посреди листания до 0,17 с."""
    for k, (ar, side) in TALL.items():
        im = ImageOps.exif_transpose(Image.open(io.BytesIO(s3.get_object(Bucket=vm.BUCKET, Key=k + ".webp")["Body"].read()))); w = round(im.height * ar); x = (im.width - w) // 2
        webp(im.crop((x, 0, x + w, im.height)), f"t1280/{k}-tall.webp", 84, side); print(f"::notice::{k}: {im.size} → {side}", flush=True)


tall() if os.environ.get("MODE") == "tall" else (photos(), full()) if os.environ.get("MODE") == "photo" else videos()

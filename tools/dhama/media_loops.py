#!/usr/bin/env python3
"""Короткие беззвучные петли для живых обложек презентации.

Сцены с роликом (clip), танец (dance) и места Дхамы (road) из original-extras.json: из каждого видео берётся несколько
секунд без звука — loops/<папка>/<имя>.mp4, ширина 720 px. Само видео не меняется, целиком оно
открывается по нажатию. Готовые пропускает. Env: как у visits_media.py · FORCE=1.
"""
import json, os, subprocess, sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent))
import visits_media as vm

SEC = 7
ex = json.loads((vm.ROOT / "docs" / "data" / "dhama" / "original-extras.json").read_text(encoding="utf-8"))
todo = []
for x in ex.get("scenes", []):
    s = x["scene"]
    if s["t"] == "clip": todo.append((s["src"], s.get("loop_from", 1)))
    if s["t"] == "dance": todo.append((s["film"]["src"], s["film"].get("loop_from", 1)))
    if s["t"] == "road": todo += [(q["src"], q.get("loop_from", 1)) for q in s["stops"] if q["kind"] == "video"]

s3 = vm.s3(); made = 0
have = {o["Key"] for o in s3.list_objects_v2(Bucket=vm.BUCKET, Prefix="loops/").get("Contents", [])}
for src, start in todo:
    key = src.removeprefix("/media/"); out_key = "loops/" + key
    if out_key in have and not os.environ.get("FORCE"): continue
    a, b = Path("/tmp/loop-in.mp4"), Path("/tmp/loop-out.mp4")
    b.unlink(missing_ok=True); s3.download_file(vm.BUCKET, key, str(a))
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-ss", str(start), "-t", str(SEC), "-i", str(a), "-an", "-vf", "scale='min(720,iw)':-2,fps=30",
                    "-c:v", "libx264", "-profile:v", "main", "-pix_fmt", "yuv420p", "-preset", "slow", "-crf", "27", "-movflags", "+faststart", str(b)], check=True)
    s3.upload_file(str(b), vm.BUCKET, out_key, ExtraArgs={"ContentType": "video/mp4", "CacheControl": "public, max-age=31536000"})
    made += 1; print(f"::notice::{out_key}: {b.stat().st_size // 1024} КБ", flush=True)
print(f"::notice::петель сделано: {made} из {len(todo)}", flush=True)

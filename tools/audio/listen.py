#!/usr/bin/env python3
"""Наши записи Шрилы Прабхупады: размер, длительность и язык звука. Язык слышит faster-whisper по трём отрывкам из разных мест записи.

  python listen.py <доля> <всего долей>     → heard-<доля>.json
"""
import gzip, json, subprocess, sys, urllib.parse, urllib.request
from concurrent.futures import ThreadPoolExecutor

part, of = int(sys.argv[1]), int(sys.argv[2])
base = json.load(gzip.open("apps/web/src/dhama/graph/base.media.json.gz"))
mine = {a["id"] for a in base["katha_albums"] if a["speaker_slug"] == "prabhupada"}
ids = [t["id"] for t in base["katha_tracks"] if t["album_id"] in mine] + [t["id"] for t in base["kirtan_tracks"] if "prabhupada" in t["artist_slug"]]
ids = sorted(set(ids))
metas = {}
for item in sorted({i.split("/")[0] for i in ids}):
    with urllib.request.urlopen("https://archive.org/metadata/" + item, timeout=90) as r: metas[item] = {f["name"]: f for f in json.load(r).get("files", [])}
from faster_whisper import WhisperModel
model = WhisperModel("small", device="cpu", compute_type="int8", cpu_threads=4)


def cut(i, at):
    item, file = i.split("/", 1)
    url = "https://archive.org/download/" + item + "/" + urllib.parse.quote(file)
    p = subprocess.run(["ffmpeg", "-v", "error", "-ss", str(at), "-i", url, "-t", "28", "-ac", "1", "-ar", "16000", "-f", "wav", f"/tmp/{part}-{abs(hash((i, at)))}.wav", "-y"], capture_output=True, text=True, timeout=240)
    return f"/tmp/{part}-{abs(hash((i, at)))}.wav", p.stderr.strip()[:200]


def fetch(i):
    item, file = i.split("/", 1); f = metas[item].get(file) or {}
    d = f.get("length") or "0"; sec = float(d) if ":" not in d else sum(float(x) * 60 ** k for k, x in enumerate(reversed(d.split(":"))))
    cuts = []
    for q in (.12, .45, .8):
        try: cuts.append(cut(i, int(sec * q)))
        except subprocess.TimeoutExpired: cuts.append(("", "время вышло"))
    return i, f, sec, cuts


out = []
with ThreadPoolExecutor(6) as pool:
    for i, f, sec, cuts in pool.map(fetch, ids[part::of]):
        heard = []
        for path, err in cuts:
            try:
                segs, info = model.transcribe(path, beam_size=1, vad_filter=True, condition_on_previous_text=False)
                heard.append([info.language, round(info.language_probability, 2), " ".join(s.text.strip() for s in segs)[:260]])
            except Exception as e: heard.append(["", 0, (err or str(e))[:120]])  # noqa: BLE001
        out.append({"id": i, "size": int(f.get("size") or 0), "sec": round(sec), "md5": f.get("md5"), "bitrate": f.get("bitrate"), "heard": heard})
        print(len(out), i, [h[:2] for h in heard], flush=True)
        json.dump(out, open(f"heard-{part}.json", "w"), ensure_ascii=False, indent=0)

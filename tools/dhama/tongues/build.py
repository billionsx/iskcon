#!/usr/bin/env python3
"""Партии перевода → словари сайта. docs/i18n/tongues/index.json: номер, русский ключ, место, английское; out/<язык>/<партия>.tsv: номер, перевод.
Пишет apps/web/src/dhama/tongues/<язык>.json (презентация, ключ русская строка) и дополняет menu/words.more.json (ключ английская строка).
Имена и слова, которые в языках с латиницей стоят как в английском, берутся сами; H.H. и H.G. по таблице имён."""
import json, re, sys
from pathlib import Path
R = Path(__file__).resolve().parents[3]; I = R / "docs/i18n/tongues"; D = R / "apps/web/src/dhama"
LANGS = ["es", "pt-br", "fr", "zh-hans", "zh-hant", "ja", "vi", "ko", "id", "ar"]; LATIN = {"es", "pt-br", "fr", "vi", "id"}
MON = "January February March April May June July August September October November December".split()
MONTHS = {
 "es": "enero febrero marzo abril mayo junio julio agosto septiembre octubre noviembre diciembre".split(),
 "pt-br": "janeiro fevereiro março abril maio junho julho agosto setembro outubro novembro dezembro".split(),
 "fr": "janvier février mars avril mai juin juillet août septembre octobre novembre décembre".split(),
 "vi": [f"tháng {i}" for i in range(1, 13)], "id": "Januari Februari Maret April Mei Juni Juli Agustus September Oktober November Desember".split(),
 "zh-hans": [f"{i}月" for i in range(1, 13)], "zh-hant": [f"{i}月" for i in range(1, 13)], "ja": [f"{i}月" for i in range(1, 13)], "ko": [f"{i}월" for i in range(1, 13)],
 "ar": "يناير فبراير مارس أبريل مايو يونيو يوليو أغسطس سبتمبر أكتوبر نوفمبر ديسمبر".split()}
def latin(s, l): return s.replace("H.H.", "S.S.").replace("H.G.", "S.G.") if l in ("es", "pt-br", "fr") else s
index = json.loads((I / "index.json").read_text("utf8")); more = json.loads((D / "menu/words.more.json").read_text("utf8")); (D / "tongues").mkdir(exist_ok=True)
for l in LANGS:
    words = {}
    for part, rows in index.items():
        f = I / "out" / l / f"{part}.tsv"
        if not f.exists(): continue
        T = dict(x.rstrip("\n").split("\t", 1) for x in f.read_text("utf8").splitlines() if x.strip()); lack = 0
        for n, key, ctx, en in rows:
            t = T.get(str(n))
            if t: t = t.strip().replace("⏎", "\n")
            elif part == "M" and key in MON: t = MONTHS[l][MON.index(key)]
            elif l in LATIN: t = latin(en, l)
            else: print(f"{l} {part} {n}: нет перевода: {en[:80]}"); lack += 1; continue
            if part == "M": more[l][key] = t
            else: words[key] = t
    (D / f"tongues/{l}.json").write_text(json.dumps(words, ensure_ascii=False, indent=0) + "\n", "utf8"); print(l, len(words), len(more[l]))
(D / "menu/words.more.json").write_text(json.dumps(more, ensure_ascii=False, indent=1) + "\n", "utf8")

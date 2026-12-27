#!/usr/bin/env python3
"""Логотип ИСККОН для Махабхава Дхамы: официальный знак без изменений, под ним имя Дхамы на английском с IAST.
Слово владельца 28.12.2026: «Должен присутствовать логотип ИСККОН с Махабхава Дхама на английском с IAST».
Знак берётся из apps/web/public/iskcon-sign.svg (лотос, черты, ISKCON, ®); буквы имени — контуры Inter Medium, как «ONE LOVE» в знаке приложения."""
import pathlib, re, sys
from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen

PUB = pathlib.Path(__file__).resolve().parents[2] / "apps/web/public"
sign = re.findall(r'<path d="([^"]+)"', (PUB / "iskcon-sign.svg").read_text())[:10]   # дальше в файле буквы «ONE LOVE»
f = TTFont(sys.argv[1]); G, cmap, hmtx = f.getGlyphSet(), f.getBestCmap(), f["hmtx"]
TEXT, LEFT, RIGHT, BASE = "MAHĀBHĀVA DHĀMA", 42.0, 1049.0, 1056.0
cap = 54 / f["OS/2"].sCapHeight; adv = [hmtx[cmap[ord(c)]][0] * cap * (0.9 if c == " " else 1) for c in TEXT]; gap = (RIGHT - LEFT - sum(adv)) / (len(TEXT) - 1); x = LEFT; name = []
for c, a in zip(TEXT, adv):
    pen = SVGPathPen(G, ntos=lambda v: f"{v:.2f}".rstrip("0").rstrip(".")); G[cmap[ord(c)]].draw(TransformPen(pen, (cap, 0, 0, -cap, x, BASE))); x += a + gap
    if pen.getCommands(): name.append(pen.getCommands())
print("просвет между буквами", round(gap, 1))
def write(file, paths, h, fill): (PUB / file).write_text(f'<svg width="1091" height="{h}" viewBox="0 0 1091 {h}" fill="none" xmlns="http://www.w3.org/2000/svg">\n' + "\n".join(f'<path d="{p}" fill="{fill}"/>' for p in paths) + "\n</svg>\n")
write("iskcon-logo.svg", sign, 924, "white"); write("iskcon-mahabhava-dhama.svg", sign + name, 1076, "#D2AA1B")

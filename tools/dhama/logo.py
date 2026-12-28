#!/usr/bin/env python3
"""Логотип ИСККОН для Махабхава Дхамы — тот, что стоит на iskcone.com/mahabhava, с именем Дхамы вместо «ONE LOVE».
Слова владельца 28.12.2026: «Должен присутствовать логотип ИСККОН с Махабхава Дхама на английском с IAST»;
«Логотип возьми с iskcone.com/mahabhava надпись Mahabhava Dhama не должна выходить за ширину слова ISKCON».
Знак — apps/web/public/iskcon-sign.svg без изменений (он же на той странице); имя и строки об ачарье-основателе — контуры Inter,
размеры и места строк сняты с той страницы. Запуск: python3 tools/dhama/logo.py /usr/share/fonts/opentype/inter"""
import pathlib, re, sys
from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen

PUB = pathlib.Path(__file__).resolve().parents[2] / "apps/web/public"; FONTS = pathlib.Path(sys.argv[1])
sign = re.findall(r'<path d="([^"]+)"', (PUB / "iskcon-sign.svg").read_text())[:10]   # дальше в файле буквы «ONE LOVE»
def line(text, weight, left, right, base, capx):
    """Строка точно от left до right: видимые края букв, а не их поля."""
    f = TTFont(FONTS / f"Inter-{weight}.otf"); G, cmap, hm = f.getGlyphSet(), f.getBestCmap(), f["hmtx"]; k = capx / f["OS/2"].sCapHeight; cs = f["CFF "].cff.topDictIndex[0].CharStrings
    box = lambda c: cs[cmap[ord(c)]].calcBounds(cs); l0 = box(text[0])[0] * k; last = text[-1]; r0 = (hm[cmap[ord(last)]][0] - box(last)[2]) * k
    adv = [hm[cmap[ord(c)]][0] * k for c in text]; gap = (right - left + l0 + r0 - sum(adv)) / (len(text) - 1); x = left - l0; out = []
    for c, a in zip(text, adv):
        pen = SVGPathPen(G, ntos=lambda v: f"{v:.1f}".rstrip("0").rstrip(".")); G[cmap[ord(c)]].draw(TransformPen(pen, (k, 0, 0, -k, x, base))); x += a + gap
        if pen.getCommands(): out.append(pen.getCommands())
    print(f"{text}: просвет {gap / capx:.2f} высоты буквы"); return out
name = line("MAHĀBHĀVA DHĀMA", "Medium", 133, 958, 1068, 48)   # слово ISKCON стоит от 133 до 958
# Год основания: третья строка знака, теми же краями, что ISKCON и имя Дхамы, и тем же шагом 99, что от нижней черты до имени. Серый Apple.
# Слово владельца 28.12.2026: «Founded in 2009 нужно по ширине как махабхава Дхама и с нужным расстоянием от логотипа. И не золотым, а серым Apple»
year = line("FOUNDED IN 2009", "Regular", 133, 958, 1068 + 99 + 46, 46)
C = 545.5; founder = [p for t, w, wd, b in (("THE INTERNATIONAL SOCIETY", "Light", 1356, 1269), ("FOR KRISHNA CONSCIOUSNESS", "Light", 1421, 1357), ("FOUNDER-ĀCĀRYA HIS DIVINE GRACE", "Medium", 1755, 1446), ("A.C. BHAKTIVEDANTA SWAMI", "Bold", 1415, 1535), ("SHRILA PRABHUPADA", "Bold", 1049, 1624)) for p in line(t, w, C - wd / 2, C + wd / 2, b, 55)]
def write(file, paths, x, w, h, fill): (PUB / file).write_text(f'<svg width="{w}" height="{h}" viewBox="{x} 0 {w} {h}" fill="none" xmlns="http://www.w3.org/2000/svg">\n<g fill="{fill}">\n' + "\n".join(f'<path d="{p}"/>' for p in paths) + "\n</g>\n</svg>\n")
write("mahabhava-dhama-logo-gold.svg", sign + name + founder, -345, 1781, 1640, "#D2AA1B")
write("mahabhava-dhama-logo-2009-white.svg", sign + name, 0, 1091, 1222, "white"); f = PUB / "mahabhava-dhama-logo-2009-white.svg"; f.write_text(f.read_text().replace("</g>\n</svg>", '</g>\n<g fill="#86868b">\n' + "\n".join(f'<path d="{p}"/>' for p in year) + "\n</g>\n</svg>"))

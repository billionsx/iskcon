"""Уменьшенные копии листьев и цветов — прямо в том же файле, чтобы браузер ничего не резал и не считал во время листания.
Запуск: python3 tools/dhama/flora_mips.py <исходный flora.webp> <куда>. Печатает места копий для flora.ts."""
import sys, json
from PIL import Image
AT = {"lotus_pink": (0, 0, 560), "lotus_blue": (564, 0, 560), "lotus_gold": (1128, 0, 560), "petal": (0, 564, 360), "wood": (364, 564, 320), "isle": (688, 564, 320), "leaf0": (1012, 564, 300), "leaf1": (1316, 564, 300), "leaf2": (0, 928, 300), "flower": (304, 928, 300), "fruit": (608, 928, 260), "young": (872, 928, 240), "dry": (1116, 928, 240), "bud": (1360, 928, 240)}
src = Image.open(sys.argv[1]).convert("RGBA").crop((0, 0, 1760, 1228)); jobs = []; where = {k: [v] for k, v in AT.items()}
for k, (x, y, n) in AT.items():
    c = src.crop((x, y, x + n, y + n)).convert("RGBa"); s = n
    while round(s / 2) >= 18: s = round(s / 2); jobs.append((s, k, c.resize((s, s), Image.LANCZOS).convert("RGBA")))
jobs.sort(key=lambda j: -j[0]); x, y, line, put = 0, 1232, 0, []
for s, k, c in jobs:
    if x + s > 1760: x = 0; y += line + 4; line = 0
    put.append((c, x, y)); where[k].append((x, y, s)); x += s + 4; line = max(line, s)
out = Image.new("RGBA", (1760, y + line + 2), (0, 0, 0, 0)); out.paste(src, (0, 0))
for c, x, y in put: out.paste(c, (x, y))
out.save(sys.argv[2], quality=88, method=6, alpha_quality=92); print(out.size); print(json.dumps(where).replace('"', ""))

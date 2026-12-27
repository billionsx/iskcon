#!/usr/bin/env python3
"""Гейт: переменная оформления, которой нет. `var(--color-ink)` без объявления молча даёт «ничего» —
экраны «Пуджа» и «Путь ученика» полгода стояли без фона карточек и с цветом текста по наследству.
Проверяет: каждая `var(--имя)` без запасного значения объявлена в CSS или ставится из кода."""
import re, sys
from pathlib import Path
ROOT = Path(__file__).resolve().parents[1] / "apps/web"
files = [p for p in (ROOT / "src").rglob("*") if p.suffix in (".ts", ".tsx", ".css")] + [ROOT / "index.html"]
text = {p: p.read_text(encoding="utf-8", errors="ignore") for p in files if p.exists()}
defined = set()
for t in text.values():
    defined |= set(re.findall(r"(--[a-z0-9-]+)\s*:", t))
    defined |= set(re.findall(r"[\"'`](--[a-z0-9-]+)[\"'`]", t))
bad = []
for p, t in text.items():
    for n, line in enumerate(t.split("\n"), 1):
        for m in re.finditer(r"var\((--[a-z0-9-]+)\s*\)", line):   # только без запасного значения
            if m.group(1) not in defined and not m.group(1).endswith("-"):
                bad.append(f"{p.relative_to(ROOT)}:{n}  {m.group(1)}")
if bad:
    print("✗ переменные оформления без объявления:"); print("\n".join("   " + b for b in bad[:40])); sys.exit(1)
print(f"✓ css-vars-lint: объявлены все переменные ({len(defined)})")

#!/usr/bin/env python3
"""САМОПРОВЕРКА ТОЧНЫХ РАЗБОРОВ (tools/laws_exact.py).

На каждый закон: исправный код проходит, а НАСТОЯЩЕЕ нарушение падает. Второе
важнее: разбор, который перестал ловить, хуже ложной тревоги.
Запуск: python3 tools/laws-exact-selftest.py
"""
import importlib.util
import sys
import tempfile
from pathlib import Path

import laws_exact as L

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent
fails, done = [], 0


def ok(name, cond):
    global done
    done += 1
    print("  %s %s" % ("✓" if cond else "✗", name))
    if not cond:
        fails.append(name)


# ── Ф022 ──
ADD = "run: |\n  git add apps/web/public/x.json\n  git commit -m x\n  "
U = 'git push -qf "https://x@github.com/${{ github.repository }}" '
GUARD = 'case "$OUT" in site-gauge-*) ;; *) echo no; exit 1;; esac\n  '
f = lambda s: L.f022_breaks(ADD + s)
print("Ф022")
ok("ловит: пуш в main", f("git push origin HEAD:main"))
ok("ловит: голый git push", f("git push"))
ok("ловит: git push origin main", f("git push origin main 2>/dev/null || true"))
ok("ловит: refs/heads/main", f("git push origin HEAD:refs/heads/main"))
ok("ловит: своя ветка И main", f("git push origin HEAD:refs/heads/a/b\n  git push origin HEAD:main"))
ok("ловит: две ветки в одной команде", f("git push origin HEAD:refs/heads/a HEAD:refs/heads/main"))
ok("ловит: своя ветка и main в одной команде", f("git push origin HEAD:refs/heads/a HEAD:main"))
ok("ловит: ветка в переменной без сторожа", f(U + '"HEAD:refs/heads/$OUT"'))
ok("ловит: сторож после пуша", f(U + '"HEAD:refs/heads/$OUT"\n  ' + GUARD))
ok("ловит: сторож пропускает main", f(GUARD.replace("site-gauge-", "ma") + U + '"HEAD:refs/heads/$OUT"'))
ok("ловит: git push --all", f("git push --all origin HEAD:refs/heads/a"))
ok("ловит: пуш из python", f("python3 -c \"import subprocess as s; s.run(['git','push'])\"\n  git push origin HEAD:refs/heads/a"))
ok("ловит: коммит без видимого пуша", f("echo ok"))
ok("ловит: выкладка только в комментарии", f("git push origin HEAD:main\n  # gh workflow run deploy-web.yml --ref main"))
ok("ловит: читает запуски выкладки, но не зовёт", f("gh api repos/x/actions/workflows/deploy-web.yml/runs\n  git push origin HEAD:main"))
ok("ловит: выкладка другой ветки", f("git push origin HEAD:main\n  gh workflow run deploy-web.yml --ref test"))
ok("чисто: своя ветка", not f("git push -f origin HEAD:refs/heads/library/data"))
ok("чисто: снимки отдельным хранилищем", not f(U + "HEAD:refs/heads/acharya/look"))
ok("чисто: переменная со сторожем", not f(GUARD + U + '"HEAD:refs/heads/$OUT"'))
ok("чисто: main и gh workflow run", not f("git push -q origin HEAD:main\n  gh workflow run deploy-web.yml --ref main -f skip_pdf=true"))
ok("чисто: main и REST-вызов", not f("git push origin HEAD:main\n  curl -X POST https://api.github.com/repos/x/actions/workflows/deploy-web.yml/dispatches"))


def load(name):
    s = importlib.util.spec_from_file_location(name.replace("-", "_"), HERE / (name + ".py"))
    m = importlib.util.module_from_spec(s)
    s.loader.exec_module(m)
    return m


infra = load("infra-audit")
wf = ROOT / ".github" / "workflows"
ok("известный долг виден по-прежнему, весь",
   all(L.f022_breaks((wf / n).read_text(encoding="utf-8")) for n in infra.F022_DEBT if (wf / n).exists()))

# ── Д016 ──
print("Д016")
BAR = '<div className="gtab-lens-row"/>\n<div className="gtab-lens-scale gtab-lens-edge"/>\n<div className="gtab-lens-scale gtab-lens-mag"/>'
IMP = 'import { TabBar } from "./ui/TabBar";\n'


def d016(app, bar=None, stale=None):
    with tempfile.TemporaryDirectory() as d:
        d = Path(d)
        (d / "ui").mkdir()
        (d / "App.tsx").write_text(app, encoding="utf-8")
        if bar is not None:
            (d / "ui" / "TabBar.tsx").write_text(bar, encoding="utf-8")
        if stale is not None:
            (d / "ui" / "Old.tsx").write_text(stale, encoding="utf-8")
        return [k for _, k in L.d016_missing(d / "App.tsx")]


ok("чисто: слои в импортированном TabBar", d016(IMP + "<TabBar />", BAR) == [])
ok("чисто: TabBar прямо в App.tsx", d016("function TabBar() {}\n<TabBar />" + BAR) == [])
for k in L.LENS:
    ok("ловит: пропал слой " + k, d016(IMP + "<TabBar />", BAR.replace(k, "x")) == [k])
ok("ловит: слой остался только в комментарии", d016(IMP + "<TabBar />", "/* " + BAR + " */") == list(L.LENS))
ok("ловит: слои в файле, который не импортирован", d016(IMP + "<TabBar />", "<div/>", BAR) == list(L.LENS))
ok("ловит: TabBar импортирован, но не нарисован", d016(IMP, BAR) == ["<TabBar>"])

# ── Н010 ──
print("Н010")
n = lambda css: len(L.n010_layers(css, 52))
BARE = "position: sticky; top: 0; height: 44px;"
BOX = ".sheet { overflow: auto; } "
ok("ловит: полоса на странице без отступа", n(".nav { %s }" % BARE) == 1)
ok("ловит: отступ меньше строки страницы", n(".nav { position: sticky; top: 0; padding: 40px 8px; }") == 1)
ok("ловит: вторая полоса на странице", n(".a { position: sticky; top: 0; padding-top: 60px; } .b { position: sticky; top: 0; padding-top: 60px; }") == 1)
ok("ловит: вторая полоса в одном окне", n(BOX + ".sheet header { %s } .sheet nav { %s }" % (BARE, BARE)) == 1)
ok("ловит: окно без своей прокрутки", n(".sheet { overflow: hidden; } .sheet header { %s }" % BARE) == 1)
ok("ловит: полоса внутри сцены", n(".hold { position: sticky; top: 0; height: 100svh; } .hold nav { %s }" % BARE) == 1)
ok("ловит: сцена потеряла высоту", n(".hold { position: sticky; top: 0; height: 60svh; }") == 1)
ok("ловит: max-height не делает сценой", n(".hold { position: sticky; top: 0; max-height: 100svh; }") == 1)
ok("ловит: другой порядок объявлений", n(".nav { top: 0; z-index: 2; position: sticky; }") == 1)
ok("ловит: внутри @media", n("@media (min-width: 1px) { @supports (x: y) { .nav { %s } } }" % BARE) == 1)
ok("ловит: вложенное правило рядом", n(".nav { %s & b { color: red; } }" % BARE) == 1)
ok("пропускает: отступ знаком шкалы выводит из-под строки", n(".a { position: sticky; top: 0; padding: var(--sp-16) 0 0; }") == 0)
ok("ловит: знак шкалы меньше строки", n(".a { position: sticky; top: 0; padding: var(--sp-4) 0 0; }") == 1)
ok("ловит: незнакомый знак", n(".a { position: sticky; top: 0; padding: var(--side) 0 0; }") == 1)
ok("ловит: высота строки страницы неизвестна", len(L.n010_layers(".a { position: sticky; top: 0; padding-top: 60px; }", 0)) == 1)
ok("чисто: сцена во весь экран", n(".hold { position: sticky; top: 0; min-height: 100svh; }") == 0)
ok("чисто: кадр высотой в экран", n(".l figure { position: sticky; top: 0; } .l figure img { height: 100svh !important; }") == 0)
ok("чисто: одна полоса в своём окне", n(BOX + ".sheet header { %s }" % BARE) == 0)
ok("чисто: содержимое ниже строки страницы", n(".a { position: sticky; top: 0; padding: 66px 8px 10px; }") == 0)
ok("чисто: комментарий о нарушении", n("/* .nav { %s } */" % BARE) == 0)
ok("высота строки страницы читается из menu.css",
   L.page_strip((ROOT / "apps/web/src/dhama/menu/menu.css").read_text(encoding="utf-8")) > 0)

# ── И002 ──
print("И002")
lint = load("laws-lint")
rule = next(r for r in lint.RULES if r["id"] == "ЗКН-И002")
Q = [{"text": "способна только Радхарани, однако", "at": "глава 28"}]
i2 = lambda s: bool(rule["pattern"].search(L.without_exact_quotes(s, Q)))
ok("чисто: дословная цитата с источником", not i2('text: "«способна только Радхарани, однако»", sign: "глава 28"'))
ok("ловит: своя проза", i2('text: "Радхарани приходит", sign: "глава 28"'))
ok("ловит: своя проза рядом с цитатой", i2('text: "«способна только Радхарани, однако»", sign: "глава 28", alt: "Радхарани"'))
ok("ловит: цитата изменена на слово", i2('text: "«способна лишь Радхарани, однако»", sign: "глава 28"'))
ok("ловит: цитата без источника", i2('text: "«способна только Радхарани, однако»"'))
ok("ловит: те же слова без «ёлочек»", i2('text: "способна только Радхарани, однако", sign: "глава 28"'))
ok("чисто: полное имя", not i2('text: "Шримати Радхарани"'))

print("\nСАМОПРОВЕРКА: %d из %d" % (done - len(fails), done))
sys.exit(1 if fails else 0)

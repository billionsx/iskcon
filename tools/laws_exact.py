#!/usr/bin/env python3
"""ТОЧНЫЕ РАЗБОРЫ ДЛЯ ЧЕТЫРЁХ ЗАКОНОВ: Ф022 · Д016 · Н010 · И002.

Прежние проверки искали СЛЕД нарушения (слово в файле), а не само нарушение, и
кричали на исправный код. Здесь каждая смотрит на то, что запрещает её закон.
Порогов, списков долга и пропусков по имени файла тут нет: чего разбор не смог
доказать, то остаётся нарушением.

Проверка самих разборов, с отрицательными примерами: tools/laws-exact-selftest.py
"""
import json
import re
import shlex
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
QUOTES = Path(__file__).with_name("exact-quotes.json")


# ═══ Ф022 — пуш из воркфлоу в main с ассетами apps/web обязан звать выкладку ═══
def _code(text):
    """Строки воркфлоу без комментариев: закон, написанный в комментарии, — не вызов."""
    return "\n".join(re.sub(r"(^|\s)#.*$", r"\1", l) for l in text.split("\n"))


def _pushes(text):
    """Все пуши. Режем только строки, которые ЦЕЛИКОМ комментарий: лишний пуш лучше потерянного."""
    code = "\n".join(l for l in text.replace("\\\n", " ").split("\n") if not l.strip().startswith("#"))
    return [m.group(0).strip() for m in re.finditer(r"\bgit(?:\s+-[cC]\s+\S+)*\s+push\b[^\n;&|]*", code)]


def _side_branch(push, code):
    """Пуш доказанно идёт НЕ в main: ветка названа в самой команде полностью."""
    if re.search(r"\s--(all|mirror|tags)\b", push):
        return False
    try:
        words = shlex.split(re.sub(r"\$\{\{.*?\}\}", "X", push))
    except ValueError:
        return False
    args = [w for w in words[words.index("push") + 1:] if not w.startswith("-")]
    if len(args) != 2 or ":refs/heads/" not in args[1]:      # ровно «куда» и одна ветка
        return False
    ref = args[1].split(":refs/heads/", 1)[1]
    if re.fullmatch(r"[A-Za-z0-9][\w./-]*", ref):
        return ref not in ("main", "master")
    # ветка в переменной: засчитываем, только если рядом стоит сторож `case "$X" in имя-*) ;; *) … exit 1`
    var = re.fullmatch(r"\$\{?(\w+)\}?", ref)
    if not var:
        return False
    guard = re.search(r'case\s+"\$\{?%s\}?"\s+in\s+([\w./-]+)\*\)\s*;;\s*\*\)[^\n]*\bexit 1\b' % var.group(1), code)
    return bool(guard and guard.start() < code.index(push) and not "main".startswith(guard.group(1)))


def _calls_deploy(code):
    if "deploy-web.yml/dispatches" in code:
        return True
    for m in re.finditer(r"(?m)^\s*(?:run:\s*)?gh workflow run deploy-web\.yml\b([^\n;&|]*)", code):
        ref = re.search(r"--ref[ =](\S+)", m.group(1))
        if not ref or ref.group(1).strip("\"'") == "main":
            return True
    return False


def f022_breaks(text):
    """True — воркфлоу кладёт apps/web/ в main, а выкладку не зовёт."""
    if not (re.search(r"git\s+(add|commit)", text) and "apps/web/" in text):
        return False
    code = _code(text)
    if _calls_deploy(code):
        return False
    if re.search(r"[\"']git[\"'][^\]\n]*[\"']push[\"']", text):       # git зовут из python/js: куда идёт пуш, отсюда не видно
        return True
    pushes = _pushes(text)
    return not (pushes and all(_side_branch(p, text) for p in pushes))


# ═══ Д016 — слои линзы ищем в том TabBar, который приложение НА САМОМ ДЕЛЕ рисует ═══
LENS = ("gtab-lens-mag", "gtab-lens-edge", "gtab-lens-row")


def tabbar_source(app_path):
    """Файл с разметкой TabBar: сам App.tsx или модуль, откуда он импортирован."""
    text = app_path.read_text(encoding="utf-8")
    m = re.search(r"^import\s*\{[^}]*\bTabBar\b[^}]*\}\s*from\s*[\"'](\.[^\"']+)[\"']", text, re.M)
    if not m:
        return app_path
    base = (app_path.parent / m.group(1)).resolve()
    for p in (base, base.with_name(base.name + ".tsx"), base / "index.tsx"):
        if p.is_file():
            return p
    return app_path


def d016_missing(app_path):
    """[(файл, чего нет)] — и сам TabBar обязан стоять в разметке App.tsx."""
    app = app_path.read_text(encoding="utf-8")
    src = tabbar_source(app_path)
    code = re.sub(r"/\*.*?\*/", "", src.read_text(encoding="utf-8"), flags=re.S)
    code = "\n".join(l for l in code.split("\n") if not l.strip().startswith("//"))
    names = " ".join(re.findall(r"className=(?:\{\s*)?[\"'`]([^\"'`]*)[\"'`]", code)).split()
    bad = [(src, k) for k in LENS if k not in names]
    if not re.search(r"<TabBar[\s/>]", app):
        bad.append((app_path, "<TabBar>"))
    return bad


# ═══ Н010 — второй липкий слой на top:0 ═══
def css_blocks(text):
    """[(селектор, объявления, строка)] — вложенные @media/@supports раскрыты."""
    text = re.sub(r"/\*.*?\*/", lambda m: re.sub(r"[^\n]", " ", m.group(0)), text, flags=re.S)
    out, stack, start = [], [], 0
    for i, ch in enumerate(text):
        if ch == "{":
            head = text[start:i]
            stack.append((head.split(";")[-1].strip(), i + 1))
            start = i + 1
        elif ch == "}":
            if stack:
                sel, a = stack.pop()
                body = text[a:i]
                while "{" in body:              # вложенные правила сняты, свои объявления остаются
                    cut = re.sub(r"[^{};]*\{[^{}]*\}", ";", body)
                    if cut == body:
                        break
                    body = cut
                out.append((" ".join(sel.split()), body, a))
            start = i + 1
        elif ch == ";" and not stack:
            start = i + 1
    return out, text


def _decl(body, name):
    return [v.strip() for v in re.findall(r"(?:^|;)\s*%s\s*:\s*([^;]+)" % name, body)]


def _full(body):
    """Слой высотой во весь экран: это сцена, а не полоса меню."""
    return any(re.fullmatch(r"100[sld]?vh(\s*!important)?", v) for v in _decl(body, "(?:min-)?height"))


_SCALE = None


def _scale():
    """Шкала отступов --sp-* из standard.css: {"--sp-16": 64.0}. Отступ записывают её знаком, а не числом."""
    global _SCALE
    if _SCALE is None:
        import pathlib
        f = pathlib.Path(__file__).resolve().parents[1] / "apps/web/src/dhama/standard.css"
        found = re.findall(r"(--sp-\d+):\s*(\d+(?:\.\d+)?)px", f.read_text(encoding="utf-8")) if f.exists() else []
        _SCALE = {}
        for k, v in found:          # знак задан на нескольких экранах: верим наименьшему
            _SCALE[k] = min(float(v), _SCALE.get(k, float(v)))
    return _SCALE


def _px_top(body):
    v = _decl(body, "padding-top") or [x.split()[0] for x in _decl(body, "padding")]
    if not v:
        return 0.0
    m = re.fullmatch(r"(\d+(?:\.\d+)?)px", v[-1])
    if m:
        return float(m.group(1))
    m = re.fullmatch(r"var\((--sp-\d+)\)", v[-1])
    return _scale().get(m.group(1), 0.0) if m else 0.0


def n010_layers(text, strip_px):
    """Нарушения Н010 в одном CSS: [(позиция, селектор, почему)].

    Первый уровень и обязан стоять на 0, падает ВТОРОЙ. Поэтому каждому липкому
    слою на top:0 разбор ищет, что стоит над ним:
      · сцена во весь экран: полосой меню не бывает, уехать под полосу не может;
      · полоса внутри своего прокручиваемого окна (у предка overflow auto|scroll):
        одна на окно, вторая в том же окне — нарушение;
      · полоса на самой странице: над ней строка страницы (.ln). Годится, только
        если отступ сверху целиком выводит содержимое из-под этой строки, и такая
        полоса в файле одна.
    """
    blocks, clean = css_blocks(text)
    scrollers = {s.strip() for sel, b, _ in blocks for s in sel.split(",")
                 if any(re.search(r"\b(auto|scroll)\b", v) for v in _decl(b, "overflow(?:-y)?"))}
    bad, taken, seen = [], set(), 0
    for sel, body, pos in blocks:
        if "sticky" not in " ".join(_decl(body, "position")):
            continue
        if not any(re.fullmatch(r"0(px)?", v) for v in _decl(body, "top")):
            continue
        seen += 1
        if _full(body):
            continue
        for one in (x.strip() for x in sel.split(",")):
            if any(_full(b) for s, b, _ in blocks if s in (one + " img", one + " picture", one + " video")):
                continue
            parts = one.split()
            box = next((" ".join(parts[:n]) for n in range(len(parts) - 1, 0, -1)
                        if " ".join(parts[:n]) in scrollers), None)
            if box is None and not (strip_px and _px_top(body) >= strip_px):
                bad.append((pos, one, "полоса на top:0 уходит под строку страницы"))
                continue
            key = box or "страница"
            if key in taken:
                bad.append((pos, one, "вторая полоса на top:0, первая уже стоит: " + key))
            taken.add(key)
    # страховка: сколько слоёв видит простой поиск, столько обязан увидеть и разбор
    if len(re.findall(r"position:\s*sticky;\s*top:\s*0(?:px)?\s*[;}]", clean)) > seen:
        bad.append((0, "?", "разбор CSS не увидел липкий слой, проверь файл"))
    return [(clean.count("\n", 0, p) + 1, s, why) for p, s, why in bad]


def page_strip(menu_css):
    """Высота строки страницы (.ln-strip) из её же CSS. Не нашли — доказать нечем, 0."""
    m = re.search(r"\.ln-strip\s*\{[^}]*\bheight:\s*calc\((\d+)px", menu_css)
    return int(m.group(1)) if m else 0


# ═══ И002 — имя внутри ДОСЛОВНОЙ цитаты ═══
def without_exact_quotes(line, quotes=None):
    """Строка без сверенных дословных цитат. Цитата снимается, только если совпала
    ДО ЗНАКА, стоит в «ёлочках» и в той же строке назван её источник. Свои слова,
    пересказ и цитата без источника остаются под законом."""
    if quotes is None:
        quotes = json.loads(QUOTES.read_text(encoding="utf-8"))
    for q in quotes:
        if q["at"] in line:
            line = line.replace("«" + q["text"] + "»", "«»")
    return line

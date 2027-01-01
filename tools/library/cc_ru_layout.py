"""Структура комментария без текста. Числа — длины строк в NFD без пробелов.
Контрольная сумма разрешает восстановить границы только при совпадении букв.
Источники: https://vedabase.io/ru/library/cc/{лила}/{глава}/{номер}/
"""
import hashlib
import html
import json
import re
import unicodedata


LAYOUT = {
    "cc.adi.17.117": (
        "2b64477592aa50fb204a209004f69119046747f00591066b119deac312c7338c",
        [("p", [1003]), ("v", [40, 35, 50])]),
    "cc.adi.17.335-336": (
        "2c579e505bccfe03c2ba8053c3f971ac84c8fb2123a8d1391a0cb3c7cc45f502",
        [("i", [151]), ("i", [13])]),
    "cc.madhya.14.157": (
        "85efc48d4ddf1bc0cb72b7cc70b52bea7aef1a3b691c2441c1ed201a6840ca0b",
        [("p", [542]), ("v", [43, 46]), ("v", [48, 56])]),
}


def title_ru(value, key):
    if isinstance(value, str) and value.lstrip().startswith(("{", "[", '"')):
        try:
            value = json.loads(value)
        except ValueError:
            raise ValueError(f"{key}: JSON названия") from None
    if isinstance(value, dict):
        value = value.get("ru")
    if not isinstance(value, str) or not value.strip() or value.lstrip().startswith(("{", "[")):
        raise ValueError(f"{key}: нет русского названия")
    return value.strip()


def purport_blocks(key, text):
    if key not in LAYOUT:
        return [["p", html.escape(p.strip(), quote=False), 1] for p in text.splitlines() if p.strip()]
    digest, layout = LAYOUT[key]
    # Важны позиции исходных символов, а не NFD: не меняем даже вид диакритики.
    chars, ends = [], {}
    for i, ch in enumerate(text):
        if not ch.isspace():
            chars.extend(unicodedata.normalize("NFD", ch))
            ends[len(chars)] = i + 1
    normalized = unicodedata.normalize("NFD", "".join(chars))
    if hashlib.sha256(normalized.encode()).hexdigest() != digest:
        raise ValueError(f"{key}: комментарий расходится с изданием ({len(chars)} знаков без пробелов в NFD)")
    blocks, start, n = [], 0, 0
    for kind, widths in layout:
        lines = []
        for width in widths:
            n += width
            end = ends[n]
            line = re.sub(r"[\r\n]+", " ", text[start:end].strip())
            lines.append(html.escape(line, quote=False))
            start = end
        blocks.append([kind, "<br>".join(lines), 1])
    if n != len(chars):
        raise ValueError(f"{key}: неполная разметка")
    return blocks

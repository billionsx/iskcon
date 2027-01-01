#!/usr/bin/env python3
"""Только искусственная HTML-разметка и поля, без реальных текстов или сети."""
import json
import tempfile
from pathlib import Path
from unittest.mock import patch

import compile as C
from cc_ru_compare import compare


class Memory:
    def __init__(self, raw): self.raw, self.out = raw, {}
    def list(self, root): return set(self.raw)
    def get(self, path): return self.raw[path]
    def put(self, path, payload): self.out[path] = payload


def page(title, body):
    return f'<main><section><h1>{title}</h1></section><div>{body}</div></main>'


def link(path, label):
    return f'<a href="/ru/library/{path}">{label}</a>'


def fixture(missing_translation=False, extra_header=False):
    root = "ru/cc"
    return {
        root: page("Сборник", "".join(link("cc/" + x, x) for x in ("adi", "madhya", "antya"))),
        root + "/adi": page("Ади", link("cc/adi/1", "Глава 1")),
        root + "/adi/1": page("Глава 1", link("cc/adi/1/1", "Текст 1")),
        root + "/adi/1/1": page("Текст 1", (
            '<div class="av-bengali"><div><h2>Бенгальский</h2><p>ক</p></div></div>'
            '<div class="av-verse_text"><h2>Текст</h2><p>A<br>B</p></div>'
            '<div class="av-synonyms"><h2>Слова</h2><p><i>W</i> — G;</p><p><i>Z</i> — H</p></div>'
            + ('' if missing_translation else '<div class="av-translation"><h2>Перевод</h2><p><b>T</b></p></div>')
            + '<div class="av-purport"><h2>Комментарий</h2><p>A.</p>'
              '<p class="text-center italic">B.<br>C.</p><p class="italic">END</p></div>'
            + ('<div class="av-bengali"><h2>Бенгальский</h2><p>খ</p></div>' if extra_header else '')
        )),
    }


E = (("adi", 1, 1), ("madhya", 1, 1), ("antya", 1, 1))


def test_html_and_compare():
    store = Memory(fixture()); actual = C.cc_ru_structure
    with patch.object(C, "cc_ru_structure", side_effect=lambda c, g: actual(c, g, E)):
        m = C.compile_book(store, "ru/cc")
    assert m and m["parts"] == 1 and m["soon"] == 2 and m["verses"] == 1
    where = f"cc/ru/{m['rev']}/"; v = store.out[where + "v/adi.1.1.json"]
    assert v["devanagari"] == "ক" and v["translit"] == "A\nB" and v["translation"] == "T"
    assert v["words"] == "<i>W</i> — G;<br><i>Z</i> — H"
    assert v["blocks"] == [["p", "A."], ["v", "B.<br>C."], ["i", "END"]]
    assert "Бенгальский" not in json.dumps(v, ensure_ascii=False)
    data = {"divisions": [{"id": "cc.adi", "title": '{"ru":"Ади"}'},
                          {"id": "cc.adi.1", "title": '{"ru":"Глава 1"}'}],
            "verses": [{"id": "cc.adi.1.1", "devanagari": "Бенгальскийক", "translit": "A B",
                       "uvaca": "A", "tokens": [["W", "G"], ["Z", "H"]],
                       "texts": [{"edition_id": "cc-ru", "translation": "T", "purport": "A.B.C.END"}]}]}
    with tempfile.TemporaryDirectory() as tmp:
        root = Path(tmp)
        for key, value in store.out.items():
            dst = root / key.removeprefix(where); dst.parent.mkdir(parents=True, exist_ok=True)
            dst.write_text(json.dumps(value, ensure_ascii=False), encoding="utf8")
        result = compare(data, root, expected=E)
        assert not result["structural"] and not result["differences_without_spaces"], result
        assert result["counts"]["adi"]["base_bengali_prefix"] == 1
        assert result["counts"]["adi"]["base_uvaca"] == 1
        assert result["counts"]["adi"]["compiled_commentaries"] == 1
        # Различие не исправляется и не выдаёт текст в результат.
        data["verses"][0]["texts"][0]["purport"] = "A.B.C.ERR"
        result = compare(data, root, expected=E)
        assert result["differences_without_spaces"]["purport"]["keys"] == ["adi.1.1"]
        assert "ERR" not in json.dumps(result)
        v["next"] = "adi.1.2"
        (root / "v/adi.1.1.json").write_text(json.dumps(v), encoding="utf8")
        assert compare(data, root, expected=E)["structural"]["prev_next"]["count"] == 1


def test_structure():
    # Полные размеры трёх частей, только условные значения полей.
    rows, groups = [], []
    for slug, nc, nv in C.CC_RU_EXPECTED:
        groups.append({"id": slug})
        for i in range(1, nc + 1):
            n = nv // nc + (i <= nv % nc)
            rows.append({"id": f"{slug}.{i}", "n": str(i), "g": slug,
                         "v": [{"n": str(j), "b": [["r", "X"]]} for j in range(1, n+1)]})
    assert not C.cc_ru_structure(rows, groups)
    assert not C.cc_ru_structure([c for c in rows if c["g"] == "adi"], groups[:1])
    assert C.cc_ru_structure(rows, groups[1:])  # пропуск Ади
    # Одиночный 1 допустим, явно вырожденный диапазон 1-1 нет.
    rows[0]["v"][0]["n"] = "1-1"
    assert any("разрыв" in x for x in C.cc_ru_structure(rows, groups))
    rows[0]["v"][0]["n"] = "1"
    assert not C.cc_ru_structure(rows, groups)
    rows[0]["v"][0]["n"] = "2"
    assert any("разрыв" in x for x in C.cc_ru_structure(rows, groups))
    rows[0]["v"][0]["n"] = "1"
    rows[0]["v"][0]["b"] = []
    assert any("нет перевода" in x for x in C.cc_ru_structure(rows, groups))
    rows[0]["v"][0]["b"] = [["r", "X"], ["d", "БенгальскийZ"]]
    assert any("заголовок в письме" in x for x in C.cc_ru_structure(rows, groups))
    rows[0]["v"].pop()
    assert any("записей" in x for x in C.cc_ru_structure(rows, groups))
    # Неполный стиховый HTML не создаёт даже частичную сборку.
    store = Memory(fixture(missing_translation=True)); actual = C.cc_ru_structure
    with patch.object(C, "cc_ru_structure", side_effect=lambda c, g: actual(c, g, E)):
        assert C.compile_book(store, "ru/cc") is None
    assert not store.out


if __name__ == "__main__":
    test_html_and_compare(); test_structure()
    print("ru/cc: synthetic HTML, counters, no-write rejection, comparator passed")


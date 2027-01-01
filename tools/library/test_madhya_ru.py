"""Искусственная выгрузка без текстов издания и без сетевых запросов."""
from adi_ru import MADHYA, convert
from unittest.mock import patch
import hashlib
from test_adi_ru import Capture, sample


def two_parts():
    data = sample()
    left = 1533  # ещё один комментарий в 14.157
    for i, (pages, count) in enumerate(MADHYA, 1):
        key = f"cc.madhya.{i}"
        data["divisions"].append({"id": key, "title": f"Название {i}"})
        for j in range(1, pages + 1):
            n = f"{j}-{count}" if j == pages and count > j else str(j)
            text = {"edition_id": "cc-ru", "translation": f"Тест {i}.{j}"}
            if left:
                text["purport"] = "Тест"
                left -= 1
            if (i, j) == (14, 157):
                text["purport"] = "A\nB\n\nC\nD"
            data["verses"].append({
                "division_id": key, "id": f"{key}.{n}", "devanagari": "D",
                "translit": "T", "tokens": [["W", "G"]], "texts": [text],
            })
    return data


if __name__ == "__main__":
    data = two_parts()
    target = Capture()
    fixture = (hashlib.sha256(b"ABCD").hexdigest(), [("v", [1, 1]), ("v", [1, 1])])
    with patch.dict("cc_ru_layout.LAYOUT", {"cc.madhya.14.157": fixture}, clear=True):
        m = convert(data, target, through="madhya")
    assert (m["chapters"], m["verses"], m["parts"], m["soon"]) == (42, 8327, 2, 1)
    f = target.files
    a, b = f["toc.json"]["divisions"]
    assert [a["slug"], b["slug"]] == ["adi", "madhya"]
    assert len(b["chapters"]) == 25 and b["chapters"][0]["title_ru"] == "Название 1"
    refs = f["x.json"]["units"]
    assert len(refs) == len(set(refs)) == 8183
    assert f["v/adi.17.330-336.json"]["next"] == "madhya.1.1"
    assert f["v/madhya.1.1.json"]["prev"] == "adi.17.330-336"
    assert f["v/madhya.25.282-283.json"]["next"] is None
    assert f["v/madhya.14.157.json"]["blocks"] == [["v","A<br>B"], ["v","C<br>D"]]
    for i, (pages, count) in enumerate(MADHYA, 1):
        assert len(f[f"c/madhya.{i}.json"]["verses"]) == pages
        assert len(f[f"l/madhya.{i}.json"]["verses"]) == pages
        assert b["chapters"][i-1]["verses"] == count
    for field, value in [("id", "cc.madhya.25.282"), ("tokens", []), ("translit", ""),
                         ("texts", [{"edition_id":"cc-ru", "translation":"T", "purport":"A"}])]:
        data = two_parts()
        data["verses"][-1][field] = value
        target = Capture()
        try:
            with patch.dict("cc_ru_layout.LAYOUT", {"cc.madhya.14.157": fixture}, clear=True):
                convert(data, target, through="madhya")
        except ValueError:
            assert not target.files
        else:
            raise AssertionError(field)
    print("OK")

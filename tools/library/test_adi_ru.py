from adi_ru import COUNTS, convert
import json
from unittest.mock import patch
class Capture:
    def __init__(self):
        self.files = {}
    def put(self, name, payload):
        self.files[name.split("/",3)[-1]] = payload

def sample():
    data = {"work":"cc", "divisions":[], "verses":[]}
    for i,(pages,n) in enumerate(COUNTS,1):
        key = f"cc.adi.{i}"
        data["divisions"].append({"id":key,"title":json.dumps({"ru":"Глава","en":"Test"})})
        for j in range(1,pages+1):
            no = f"{j}-{n}" if j == pages and n > j else str(j)
            data["verses"].append({"division_id":key,"id":key+"."+no,"devanagari":"D",
                "translit":"T","tokens":[["word","meaning"]],"texts":[{"edition_id":"cc-ru",
                "translation":"Test", "purport":"A\n\nB" if len(data["verses"])<904 else None}]})
    return data

if __name__ == "__main__":
    st = Capture()
    a = sample()
    a["verses"][103+5]["uvaca"] = "Строка & <слово>"
    # На искусственном тексте нет контрольных сумм настоящего издания.
    with patch.dict("cc_ru_layout.LAYOUT", {}, clear=True):
        m = convert(a, st)
    assert (m["chapters"],m["verses"],m["parts"],m["soon"]) == (17,2311,1,2)
    f = st.files
    assert f["v/adi.2.6.json"]["devanagari"] == "Строка & <слово>\nD"
    assert "extra" not in f["v/adi.2.6.json"]
    assert f["v/adi.2.7.json"]["devanagari"] == "D"
    assert f["toc.json"]["divisions"][0]["chapters"][0]["title_ru"] == "Глава"
    assert f["l/adi.1.json"]["title"] == f["c/adi.1.json"]["title"] == "Глава"
    assert len(f["x.json"]["units"]) == 2253
    assert f["v/adi.1.1.json"]["prev"] is None
    assert f["v/adi.17.330-336.json"]["next"] is None
    assert f["v/adi.1.1.json"]["blocks"] == [["p","A"],["p","B"]]
    assert len(f["toc.json"]["divisions"][0]["chapters"]) == 17
    assert len([k for k in f if k.startswith("l/")]) == 17
    for field, value in [("id","cc.adi.1.2"),("tokens",[]),("texts",[]),("uvaca",["invalid"])]:
        data=sample()
        data["verses"][0][field]=value
        target=Capture()
        try:
            convert(data,target)
        except ValueError:
            assert not target.files
        else:
            raise AssertionError(field)
    print("OK")

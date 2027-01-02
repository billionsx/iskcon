from sb_ru_audit import BASE, NO_SCRIPT, REFERENCE, TOTALS, check, original_state, ORIGINAL_STATES


def sample(canto):
    verses=[]
    for chapter,(pages,count,comments) in enumerate(BASE[canto],1):
        key=f"sb.{canto}.{chapter}"
        # Контрольные адреса могут быть диапазонами: зафиксировать их,
        # а оставшиеся диапазоны распределить до первого контрольного номера.
        mandatory={v[len(key)+1:] for v in REFERENCE[canto]|NO_SCRIPT[canto] if v.startswith(key+".")}
        fixed={int(s.split("-")[0]):int(s.split("-")[-1]) for s in mandatory}
        spans=[];remaining=count-pages-sum(e-s for s,e in fixed.items())
        j=1
        while j<=count:
            end=fixed.get(j,j)
            if j not in fixed:
                while remaining and end<count and end+1 not in fixed:
                    end+=1;remaining-=1
            n=f"{j}-{end}" if end>j else str(j)
            spans.append(n);j=end+1
        assert len(spans)==pages,(key,spans)
        labels={key+"."+v for v in spans}
        marked=labels&REFERENCE[canto]
        selected=marked|set(sorted(labels-marked)[:comments-len(marked)])
        for n in spans:
            ref=key+"."+n
            verses.append({"id":ref,"division_id":key,"devanagari":"" if ref in NO_SCRIPT[canto] else "अ",
                           "translit":"T","tokens":[["a","b"]],"texts":[{"edition_id":"sb-ru","translation":"T","purport":"P" if ref in selected else ""}]})
    return {"work":"sb","verses":verses}


def test_original_diagnostics():
    cases = {
        "empty": [None, "", "  "],
        "heading_only": ["Деванагари", " Деванагари: ", "Бенгальский."],
        "mixed_heading": ["Деванагари।", "Деванагари: अ", "अ Деванагари"],
        "deva_without_letters": ["।", "१", "१ ॥"],
        "nonempty_without_deva": ["Artificial heading", "123"],
        "has_deva_letters": ["अ", "अ।"],
    }
    for state, values in cases.items():
        for value in values:
            assert original_state(value) == state, state
            d = sample(1)
            ref = d["verses"][0]["id"]
            d["verses"][0]["devanagari"] = value
            r = check(d, 1)
            diag = r["original_diagnostics"]
            assert set(diag) == set(ORIGINAL_STATES)
            assert sum(x["count"] for x in diag.values()) == TOTALS[1][1]
            assert ref in r["missing_script"] if state == "empty" else ref not in r["missing_script"]
            if state == "has_deva_letters":
                assert not r["errors"]
                assert "keys" not in diag[state]
            else:
                assert ref in diag[state]["keys"]
                assert r["errors"], state
                if state != "empty":
                    assert ref + " original " + state in r["errors"]
    print("Original states: 16 synthetic cases; no original data")


if __name__=="__main__":
    test_original_diagnostics()
    for canto in BASE:
        data=sample(canto)
        result=check(data,canto)
        assert not result["errors"],result["errors"]
        print(canto,result["total"])
        data["verses"][0]["id"]="sb.invalid"
        assert check(data,canto)["errors"]
        data=sample(canto)
        data["verses"][0]["texts"]=[]
        assert check(data,canto)["errors"]
    assert tuple(map(sum,zip(*TOTALS.values()))) == (335,13000,14090)
    # Тест известных сумм песней 3–12. Искусственное распределение по главам
    # не выдаётся за настоящую ведомость: ответ обязан остаться неполным.
    for canto in range(3,13):
        chapters,pages,numbers=TOTALS[canto]
        data={"work":"sb","verses":[]}
        for ch in range(1,chapters+1):
            key=f"sb.{canto}.{ch}"
            rows=pages//chapters + (ch <= pages%chapters)
            for j in range(1,rows+1):
                extra=numbers-pages if (ch,j)==(chapters,rows) else 0
                no=f"{j}-{j+extra}" if extra else str(j)
                data["verses"].append({"id":key+"."+no,"division_id":key,
                    "translit":"T","devanagari":"अ","tokens":[["w","m"]],
                    "texts":[{"edition_id":"sb-ru","translation":"T","purport":""}]})
        result=check(data,canto)
        assert result["total"][:2]==[pages,numbers]
        assert result["errors"]==["no independent per-chapter/commentary counts: obtain where report"]
        data["verses"].pop()
        assert "canto total" in check(data,canto)["errors"]
        print(canto,result["total"][:2],"needs where")
    print("OK")

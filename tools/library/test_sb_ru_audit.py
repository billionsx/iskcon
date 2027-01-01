from sb_ru_audit import BASE, NO_SCRIPT, REFERENCE, check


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
            verses.append({"id":ref,"division_id":key,"devanagari":"" if ref in NO_SCRIPT[canto] else "D",
                           "translit":"T","tokens":[["a","b"]],"texts":[{"edition_id":"sb-ru","translation":"T","purport":"P" if ref in selected else ""}]})
    return {"work":"sb","verses":verses}


if __name__=="__main__":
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
    print("OK")

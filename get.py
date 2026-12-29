import urllib.request,urllib.parse,time,pathlib,json
o=pathlib.Path("out"); o.mkdir(exist_ok=True); r={}
for site in("commons.wikimedia.org","en.wikisource.org","bn.wikisource.org"):
    for q in("Bhaktivinod","Bhaktivinoda","Bhaktisiddhanta","Kedarnath Dutt","Gaudiya Math","ভক্তিবিনোদ","ভক্তিসিদ্ধান্ত","কেদারনাথ দত্ত","গৌড়ীয় মঠ"):
        u=f"https://{site}/w/api.php?"+urllib.parse.urlencode({"action":"query","list":"search","srsearch":q,"srnamespace":"6|102|104|106|0","srlimit":60,"format":"json"})
        try: r[site+" "+q]=[x["title"] for x in json.load(urllib.request.urlopen(urllib.request.Request(u,headers={"User-Agent":"library-research/1.0"}),timeout=60))["query"]["search"]]
        except Exception as e: r[site+" "+q]=str(e)
        time.sleep(2)
(o/"wiki.json").write_text(json.dumps(r,ensure_ascii=False,indent=0))

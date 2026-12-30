import urllib.request,urllib.parse,json,time,pathlib
# Поиск старых изданий «Шаранагати» и «Кальяна-калпатару» на archive.org: описания и списки файлов, без скачивания книг.
o=pathlib.Path("out"); o.mkdir(exist_ok=True)
def j(u):
    for t in range(3):
        try: return json.load(urllib.request.urlopen(urllib.request.Request(u,headers={"User-Agent":"library-research/1.1"}),timeout=60))
        except Exception as e: last=str(e); time.sleep(8)
    return {"error":last}
Q=["sharanagati bhaktivinoda","saranagati bhaktivinoda","শরণাগতি ভক্তিবিনোদ","kalyana kalpataru","kalyan kalpataru bhaktivinod","কল্যাণকল্পতরু","কল্যাণ-কল্পতরু","gitavali bhaktivinoda","গীতাবলী ভক্তিবিনোদ","bhaktivinoda bengali","ভক্তিবিনোদ","ভক্তিসিদ্ধান্ত সরস্বতী","gaudiya math bengali 192*","sajjana toshani","sajjanatosani","সজ্জনতোষণী"]
S={}
for q in Q:
    r=j("https://archive.org/advancedsearch.php?"+urllib.parse.urlencode([("q","("+q+") AND mediatype:texts"),("rows","100"),("output","json")]+[("fl[]",x) for x in ("identifier","title","creator","date","language","licenseurl","imagecount")]))
    S[q]=r.get("response",{}).get("docs",r); time.sleep(4)
(o/"search.json").write_text(json.dumps(S,ensure_ascii=False))
ids=sorted({d["identifier"] for v in S.values() if isinstance(v,list) for d in v if any(x in (str(d.get("title",""))+d["identifier"]).lower() for x in ("saran","sharan","kalyan","kalpa","শরণা","কল্যাণ","gitavali","গীতাবলী"))})
M={}
for i in ids[:60]:
    m=j("https://archive.org/metadata/"+i); M[i]={"meta":m.get("metadata"),"files":[(x["name"],x.get("size"),x.get("format")) for x in m.get("files",[])]}; time.sleep(3)
(o/"meta.json").write_text(json.dumps(M,ensure_ascii=False)); print(len(ids))

import urllib.request,time,pathlib,json,subprocess,concurrent.futures as cf
# Семь книг Шрилы Бхактивиноды Тхакура на бенгали с archive.org: Навадвипа-дхама, Према-прадипа, Шикша, Нама-бхаджана, Банге самаджиката, Датта-каустубха, Годрума-калпатави: готовый распознанный текст и страницы для чтения глазами.
o=pathlib.Path("out"); o.mkdir(exist_ok=True); pathlib.Path("w").mkdir(exist_ok=True); log=[]
def g(u):
    for t in range(3):
        try: return urllib.request.urlopen(urllib.request.Request(u,headers={"User-Agent":"library-research/1.1"}),timeout=300).read()
        except Exception as e: last=e; time.sleep(15)
    raise last
def page(a):
    k,f,i=a; b=f"w/{k}-{i:03d}"
    subprocess.run(["pdftoppm","-r","200","-f",str(i),"-l",str(i),"-gray","-singlefile",f,b],check=False)
    subprocess.run(["convert",b+".pgm","-resize","1000x","-quality","55",f"out/{k}-{i:03d}.jpg"],check=False); pathlib.Path(b+".pgm").unlink(missing_ok=True)
import urllib.parse as up,re
# Второй экземпляр «Навадвипа-дхама-махатмьи» нужен для двух порванных страниц; заодно список других старых изданий двух ачарьев.
known=set(json.load(open("urls.json")).values()); found={}
Q=['title:(nabadwip OR navadvipa OR navadwip OR nabadvip OR nabadwipdham OR navadvip) AND title:(mahatmya OR mahatmyam OR dham OR dhama) AND mediatype:texts','title:(নবদ্বীপ OR নবদ্বীপধাম) AND mediatype:texts','creator:(bhaktivinoda OR bhaktivinod OR ভক্তিবিনোদ OR "Kedarnath Datta") AND language:(ben OR Bengali OR san OR Sanskrit)','title:(ভক্তিবিনোদ OR bhaktivinod) AND mediatype:texts','creator:(bhaktisiddhanta OR ভক্তিসিদ্ধান্ত) AND mediatype:texts']
for q in Q:
    try:
        d=json.loads(g("https://archive.org/advancedsearch.php?"+up.urlencode({"q":q,"rows":200,"output":"json"})+"&fl[]=identifier&fl[]=title&fl[]=creator&fl[]=date&fl[]=language&fl[]=imagecount"))
        for x in d["response"]["docs"]: found[x["identifier"]]=x
    except Exception as e: log.append([q,str(e)])
    time.sleep(5)
(o/"found.json").write_text(json.dumps(found,ensure_ascii=False,indent=0))
pick={}
for i,x in found.items():
    t=str(x.get("title"))
    if i not in known and re.search(r"(?i)na[bv]ad[wv]?[wvi]*p.*mah[aā]?tm|নবদ্বীপ ?ধাম.*মাহাত্ম",t) and not re.search(r"(?i)english|hindi|muktamala",t+str(x.get("language"))) and len(pick)<4: pick["n%d"%len(pick)]=i
for k,i in pick.items():
    try:
        m=json.loads(g("https://archive.org/metadata/"+i)); (o/f"{k}.meta.json").write_text(json.dumps([m.get("metadata"),[[x["name"],x.get("size")] for x in m.get("files",[])]],ensure_ascii=False)); time.sleep(4)
        F=[x["name"] for x in m["files"]]; p=[x for x in F if x.lower().endswith(".pdf") and not x.endswith("_text.pdf")]; t=[x for x in F if x.endswith("_djvu.txt")]
        if t: (o/f"{k}.txt").write_bytes(g(f"https://archive.org/download/{i}/"+up.quote(t[0]))); time.sleep(4)
        d=g(f"https://archive.org/download/{i}/"+up.quote(p[0])); f=f"w/{k}.pdf"; pathlib.Path(f).write_bytes(d)
        n=int([l for l in subprocess.run(["pdfinfo",f],capture_output=True,text=True).stdout.splitlines() if l.startswith("Pages")][0].split()[1])
        with cf.ThreadPoolExecutor(4) as x: list(x.map(page,[(k,f,j) for j in range(1,min(n,300)+1)]))
        log.append([k,i,len(d),n])
    except Exception as e: log.append([k,i,str(e)])
    print(log[-1],flush=True); time.sleep(8)
(o/"log.json").write_text(json.dumps(log))

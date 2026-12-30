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
# Конец сборника статей (страницы 301 и дальше) и второй экземпляр «Шриман Махапрабхура шикша»: в первом нет одной страницы.
FROM={"pb":301}; found={}
for q in ['title:(মহাপ্রভুর AND শিক্ষা) AND mediatype:texts','title:(mahaprabhu* AND (siksha OR shiksha OR siksa OR sikshya)) AND mediatype:texts','title:(মহাপ্রভুর AND শিক্ষা)']:
    try:
        d=json.loads(g("https://archive.org/advancedsearch.php?"+up.urlencode({"q":q,"rows":100,"output":"json"})+"&fl[]=identifier&fl[]=title&fl[]=creator&fl[]=date&fl[]=language"))
        for x in d["response"]["docs"]: found[x["identifier"]]=x
    except Exception as e: log.append([q,str(e)])
    time.sleep(5)
(o/"found.json").write_text(json.dumps(found,ensure_ascii=False,indent=0))
B=json.load(open("urls.json"))
for i,x in found.items():
    if i not in B.values() and i!="20191213_20191213_2209" and re.search("(?i)[\u0980-\u09ff]|bengali",str(x.get("title"))+str(x.get("language"))) and len(B)<4: B["s%d"%len(B)]=i
for k,i in B.items():
    try:
        m=json.loads(g("https://archive.org/metadata/"+i)); (o/f"{k}.meta.json").write_text(json.dumps([m.get("metadata"),[[x["name"],x.get("size")] for x in m.get("files",[])]],ensure_ascii=False)); time.sleep(4)
        F=[x["name"] for x in m["files"]]; p=[x for x in F if x.lower().endswith(".pdf") and not x.endswith("_text.pdf")]; t=[x for x in F if x.endswith("_djvu.txt")]
        if t: (o/f"{k}.txt").write_bytes(g(f"https://archive.org/download/{i}/"+up.quote(t[0]))); time.sleep(4)
        d=g(f"https://archive.org/download/{i}/"+up.quote(p[0])); f=f"w/{k}.pdf"; pathlib.Path(f).write_bytes(d)
        n=int([l for l in subprocess.run(["pdfinfo",f],capture_output=True,text=True).stdout.splitlines() if l.startswith("Pages")][0].split()[1])
        with cf.ThreadPoolExecutor(4) as x: list(x.map(page,[(k,f,j) for j in range(FROM.get(k,1),min(n,FROM.get(k,1)+299)+1)]))
        log.append([k,i,len(d),n])
    except Exception as e: log.append([k,i,str(e)])
    print(log[-1],flush=True); time.sleep(8)
(o/"log.json").write_text(json.dumps(log))

import os; os.environ["OMP_THREAD_LIMIT"]="1"
import urllib.request,time,pathlib,json,subprocess,concurrent.futures as cf
# Один сборник бхаджанов и две короткие книги с Викисклада: слой текста, распознавание, страницы для чтения глазами.
o=pathlib.Path("out"); o.mkdir(exist_ok=True); log=[]; info=json.load(open("urls.json"))
def page(a):
    k,f,i=a; b=f"w/{k}-{i:03d}"
    subprocess.run(["pdftoppm","-r","300","-f",str(i),"-l",str(i),"-gray","-singlefile",f,b],check=False)
    subprocess.run(["tesseract",b+".pgm",f"out/{k}-{i:03d}","-l","ben+san","--psm","4"],check=False,stderr=subprocess.DEVNULL)
    subprocess.run(["convert",b+".pgm","-resize","1000x","-quality","55",f"out/{k}-{i:03d}.jpg"],check=False); pathlib.Path(b+".pgm").unlink(missing_ok=True)
pathlib.Path("w").mkdir(exist_ok=True)
for k,u in info.items():
    try:
        d=urllib.request.urlopen(urllib.request.Request(u,headers={"User-Agent":"library-research/1.1"}),timeout=300).read(); f=f"w/{k}.pdf"; pathlib.Path(f).write_bytes(d)
        n=int([l for l in subprocess.run(["pdfinfo",f],capture_output=True,text=True).stdout.splitlines() if l.startswith("Pages")][0].split()[1])
        subprocess.run(["pdftotext","-layout",f,f"out/{k}.layer.txt"],check=False)
        with cf.ThreadPoolExecutor(4) as x: list(x.map(page,[(k,f,i) for i in range(1,n+1)]))
        log.append([k,len(d),n])
    except Exception as e: log.append([k,str(e)])
    print(log[-1],flush=True); time.sleep(10)
(o/"log.json").write_text(json.dumps(log))

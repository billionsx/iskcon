import urllib.request,time,pathlib,json,subprocess,concurrent.futures as cf
# Старые бенгальские издания «Шаранагати» (Калькутта, 1940) и «Кальяна-калпатару» с archive.org: готовый распознанный текст и страницы для чтения глазами.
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
for k,(p,t) in json.load(open("urls.json")).items():
    try:
        (o/f"{k}.txt").write_bytes(g(t)); time.sleep(5); d=g(p); f=f"w/{k}.pdf"; pathlib.Path(f).write_bytes(d)
        n=int([l for l in subprocess.run(["pdfinfo",f],capture_output=True,text=True).stdout.splitlines() if l.startswith("Pages")][0].split()[1])
        with cf.ThreadPoolExecutor(4) as x: list(x.map(page,[(k,f,i) for i in range(1,n+1)]))
        log.append([k,len(d),n])
    except Exception as e: log.append([k,str(e)])
    print(log[-1],flush=True); time.sleep(10)
(o/"log.json").write_text(json.dumps(log))

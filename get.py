import urllib.request,pathlib,subprocess,concurrent.futures as f
o=pathlib.Path("out"); o.mkdir(exist_ok=True); u=open("ids.txt").read().strip()
d=urllib.request.urlopen(urllib.request.Request(u,headers={"User-Agent":"library-research/1.0"}),timeout=600).read(); open("/tmp/x.pdf","wb").write(d)
subprocess.run("pdftoppm -r 170 -gray -png /tmp/x.pdf /tmp/p",shell=True)
P=sorted(pathlib.Path("/tmp").glob("p-*.png"))
def go(p):
    k=int(p.stem.split("-")[1]); r=[]
    if k<=75: r.append(("eng","e"))
    if k>=68: r.append(("san","s"))
    for l,s in r: subprocess.run(["tesseract",str(p),str(o/f"{k:03d}{s}"),"-l",l,"--psm","6"],capture_output=True,env={"OMP_THREAD_LIMIT":"1","PATH":"/usr/bin:/bin"})
with f.ThreadPoolExecutor(4) as e: list(e.map(go,P))

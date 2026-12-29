import urllib.request,time,pathlib,subprocess,json
o=pathlib.Path("out"); o.mkdir(exist_ok=True); log={}
try: log["robots"]=urllib.request.urlopen(urllib.request.Request("https://shyamdasbaba.com/robots.txt",headers={"User-Agent":"library-research/1.0"}),timeout=60).read().decode()[:1500]
except Exception as e: log["robots"]=str(e)
import urllib.robotparser as R
rp=R.RobotFileParser(); rp.parse(log["robots"].splitlines())
for u in open("ids.txt").read().split():
    n=u.rsplit("/",1)[1][:-4][:60]; time.sleep(5); wiki="wikisource" in u
    if not wiki and not rp.can_fetch("library-research",u): log[n]="robots: нельзя"; continue
    try:
        d=urllib.request.urlopen(urllib.request.Request(u,headers={"User-Agent":"library-research/1.0"}),timeout=600).read()
        open("/tmp/x.pdf","wb").write(d); log[n]=len(d); subprocess.run(["pdftotext","-layout","/tmp/x.pdf",str(o/(n+".txt"))]); log[n+"_info"]=subprocess.run(["pdfinfo","/tmp/x.pdf"],capture_output=True,text=True).stdout
        if wiki: (o/(n+".pdf")).write_bytes(d); subprocess.run(["pdftoppm","-r","130","-jpeg","/tmp/x.pdf",str(o/"lp")])
        else: subprocess.run(["pdftoppm","-r","60","-f","1","-l","8","-jpeg","/tmp/x.pdf",str(o/n)])
    except Exception as e: log[n]=str(e)
(o/"log.json").write_text(json.dumps(log,ensure_ascii=False,indent=0))

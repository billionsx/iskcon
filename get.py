import urllib.request,pathlib,subprocess,time,json
o=pathlib.Path("out"); o.mkdir(exist_ok=True); log={}
for v in ("1","2"):
    for base in ("2020/02",):
        u=f"https://shyamdasbaba.com/wp-content/uploads/{base}/The_Harmonist_As_It_Is_No_{v}.pdf"
        try: d=urllib.request.urlopen(urllib.request.Request(u,headers={"User-Agent":"library-research/1.1"}),timeout=600).read()
        except Exception as e: log[v]=str(e); time.sleep(20); continue
        log[v]=[len(d),d[:1500].decode("latin1") if d[:4]!=b"%PDF" else "pdf"]
        if d[:4]==b"%PDF": open("/tmp/x.pdf","wb").write(d); subprocess.run(["pdftotext","-layout","/tmp/x.pdf",str(o/f"harmonist_{v}.txt")])
    time.sleep(60)
(o/"log.json").write_text(json.dumps(log))

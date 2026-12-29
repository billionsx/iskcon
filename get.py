import urllib.request,pathlib,subprocess,time,json
o=pathlib.Path("out"); o.mkdir(exist_ok=True); log={}
for l in open("ids.txt"):
    v,r=l.split(); u=f"https://shyamdasbaba.com/wp-content/uploads/2020/02/The_Harmonist_As_It_Is_No_{v}.pdf"
    d=urllib.request.urlopen(urllib.request.Request(u,headers={"User-Agent":"library-research/1.0"}),timeout=600).read(); log[v]=[len(d),d[:5].decode("latin1")]
    if d[:4]!=b"%PDF": continue
    f=f"/tmp/{v}.pdf"; open(f,"wb").write(d)
    for q in r.split(","):
        a,b=q.split("-")
        for k in range(int(a),int(b)+1):
            subprocess.run(["pdftotext","-f",str(k),"-l",str(k),f,str(o/f"v{v}_{k:03d}.txt")])
            subprocess.run(["pdftoppm","-gray","-r","130","-jpeg","-f",str(k),"-l",str(k),"-singlefile",f,str(o/f"v{v}_{k:03d}")])
    time.sleep(5)
(o/"log.json").write_text(json.dumps(log))

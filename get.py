import json,time,urllib.request,urllib.parse,pathlib
out=pathlib.Path("out"); out.mkdir(exist_ok=True)
log=[]
def get(u,n=2):
    err=None
    for i in range(n):
        try: return urllib.request.urlopen(urllib.request.Request(u,headers={"User-Agent":"library-research/1.0"}),timeout=60).read()
        except Exception as e:
            err=e; time.sleep(6*(i+1))
    log.append([u,str(err)]); return b""
info=[]
for line in open("ids.txt"):
    p=line.split()
    if not p: continue
    i=p[0]; full=p[1]=="all"; w=1400 if full else 700
    m=json.loads(get("https://archive.org/metadata/"+i) or b"{}"); time.sleep(2)
    fs=[f["name"] for f in m.get("files",[])]; md=m.get("metadata",{})
    info.append({"id":i,"title":md.get("title"),"date":md.get("date"),"publisher":md.get("publisher"),"creator":md.get("creator"),"pages":md.get("imagecount"),"txt":[f for f in fs if f.endswith("_djvu.txt")],"desc":str(md.get("description"))[:700]})
    z=[f for f in fs if f.endswith("_jp2.zip")]
    base=[f"https://archive.org/download/{i}/page/n%d_w{w}.jpg"]
    if z:
        s=urllib.parse.quote(z[0][:-8]); base+=[f"https://archive.org/download/{i}/{s}/page/n%d_w{w}.jpg"]
    n=int(md.get("imagecount") or 160) if full else int(p[1]); ok=None; miss=0
    for k in range(n):
        for b in ([ok] if ok else base):
            d=get(b%k,2 if ok else 1); time.sleep(2 if full else 1.5)
            if d[:2]==b"\xff\xd8": ok=b; (out/f"{i[:40]}__{k:03d}.jpg").write_bytes(d); break
        else:
            miss+=1
            if miss>3: break
(out/"info.json").write_text(json.dumps(info,ensure_ascii=False,indent=0)); (out/"err.json").write_text(json.dumps(log,indent=0))

import json,time,urllib.request,urllib.parse,pathlib
out=pathlib.Path("out"); out.mkdir(exist_ok=True)
def get(u,n=3):
    for i in range(n):
        try: return urllib.request.urlopen(urllib.request.Request(u,headers={"User-Agent":"library-research/1.0"}),timeout=90).read()
        except Exception as e: err=e; time.sleep(15*(i+1))
    return ("ERR %s"%err).encode()
log=[]
for line in open("ids.txt"):
    p=line.split()
    if not p: continue
    i,want=p[0],len(p)>1
    m=json.loads(get("https://archive.org/metadata/"+i) or b"{}"); time.sleep(3)
    md=m.get("metadata",{}); fs=m.get("files",[])
    pages=md.get("imagecount") or ""
    log.append({"id":i,"title":md.get("title"),"date":md.get("date"),"publisher":md.get("publisher"),"pages":pages,"license":md.get("licenseurl"),"rights":md.get("rights"),"uploader_note":None,"desc":str(md.get("description"))[:500],"files":[(f["name"],f.get("format"),f.get("size")) for f in fs if not f["name"].endswith((".xml",".sqlite",".torrent"))][:14]})
    t=[f["name"] for f in fs if f["name"].endswith("_djvu.txt")]
    if want and t:
        b=get(f"https://archive.org/download/{i}/"+urllib.parse.quote(t[0])); (out/(i+".txt")).write_bytes(b); time.sleep(3)
(out/"log.json").write_text(json.dumps(log,ensure_ascii=False,indent=0))

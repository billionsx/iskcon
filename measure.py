import json,urllib.request,numpy as np,cv2
from concurrent.futures import ThreadPoolExecutor
from real import real
L=json.load(open("list.json"))
def one(a):
    p,k,w=a
    try:
        b=urllib.request.urlopen(urllib.request.Request(f"https://mahabhava.com/media/persona/{p}/{k}-{w}.webp",headers={"User-Agent":"Mozilla/5.0"}),timeout=60).read(); x=cv2.imdecode(np.frombuffer(b,"u1"),1); return [p,k,x.shape[1],real(x)]
    except Exception as e: return [p,k,w,str(e)[:60]]
with ThreadPoolExecutor(4) as e: R=list(e.map(one,[(p,k,w) for p,v in L.items() for k,w in v]))
for r in R: print("REAL",json.dumps(r))

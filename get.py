import urllib.request,urllib.parse,time,pathlib,json
T0=time.time(); LEFT=lambda: 720-(time.time()-T0)
o=pathlib.Path("out"); o.mkdir(exist_ok=True); log=[]
def api(site,**k):
    u=f"https://{site}/w/api.php?"+urllib.parse.urlencode({"format":"json","formatversion":"2","maxlag":"5",**k})
    for t in range(4):
        if LEFT()<0: return {}
        try:
            r=json.load(urllib.request.urlopen(urllib.request.Request(u,headers={"User-Agent":"library-research/1.1"}),timeout=90)); time.sleep(5)
            if "error" in r and r["error"].get("code")=="maxlag": time.sleep(10); continue
            return r
        except Exception as e: log.append([str(e),u[:200]]); print(str(e),u[:120],flush=True); time.sleep(20*(t+1))
    return {}
C="commons.wikimedia.org"; B="bn.wikisource.org"
F=["Bhagavata Precepts.pdf","The Bhagavata by BVT.pdf","শ্রীহরিনাম চিন্তামণি - ভক্তিবিনোদ ঠাকুর.pdf","দত্ত বংশ মালা - কেদারনাথ দত্ত (১৮৭৫).pdf","সৎক্রিয়া-সার-দীপিকা - ভক্তিবিনোদ ঠাকুর (১৯০৭).pdf","শ্রীহরিনাম - ভক্তিবিনোদ ঠাকুর.pdf","শ্রীশ্রীচেতন্য শিক্ষামৃত - কেদারনাথ দত্ত (১৮৮৬).pdf","শ্রীশ্রীভক্তিবিনোদ-গীতসংগ্রহ - ভক্তিবিনোদ ঠাকুর.pdf","শ্রীনবদ্বীপ ভাবতরঙ্গ - ভক্তিবিনোদ ঠাকুর.pdf","শ্রীকৃষ্ণসংহিতা.pdf","শ্রীজৈবধর্ম্ম.djvu","শ্রীশ্রীমদ্ভগবদ্গীতা (কেদারনাথ দত্ত).djvu","শ্রীভজনরহস্যম্\u200c - ভক্তিবিনোদ ঠাকুর.pdf","দত্তকৌস্তুভম্.pdf","শ্রীশ্রীচৈতন্য শিক্ষামৃত.djvu","মণি-মঞ্জরী - ভক্তিসিদ্ধান্ত সরস্বতী.pdf","প্রাকৃতরস-শতদূষণী - ভক্তিসিদ্ধান্ত সরস্বতী.pdf","সৎক্রিয়াসার-দীপিকা - ভক্তিসিদ্ধান্ত সরস্বতী (১৯৩৫).pdf","শ্রীমদ্ভক্তিবিনোদ চরিত.djvu","গীতসাহিত্যে শ্রীভক্তিবিনোদ.pdf"]
P=['শ্রীশ্রীভক্তিবিনোদ-গীতসংগ্রহ - ভক্তিবিনোদ ঠাকুর.pdf', 'শ্রীনবদ্বীপ ভাবতরঙ্গ - ভক্তিবিনোদ ঠাকুর.pdf', 'শ্রীহরিনাম - ভক্তিবিনোদ ঠাকুর.pdf', 'মণি-মঞ্জরী - ভক্তিসিদ্ধান্ত সরস্বতী.pdf', 'প্রাকৃতরস-শতদূষণী - ভক্তিসিদ্ধান্ত সরস্বতী.pdf']; F=P+[x for x in F if x not in P]
found=set(F)
info={}
L=sorted(found)
for i in range(0,len(L),20):
    for p in api(C,action="query",prop="imageinfo",iiprop="size|extmetadata|url",iiextmetadatafilter="DateTimeOriginal|Artist|ObjectName|Credit|LicenseShortName|ImageDescription|Categories",titles="|".join("File:"+x for x in L[i:i+20])).get("query",{}).get("pages",[]):
        ii=(p.get("imageinfo") or [{}])[0]; info[p["title"]]={"n":ii.get("pagecount"),"url":ii.get("url"),"size":ii.get("size"),**{k:v["value"][:400] for k,v in ii.get("extmetadata",{}).items()}}
(o/"files.json").write_text(json.dumps(info,ensure_ascii=False,indent=1))
D=str.maketrans("0123456789","০১২৩৪৫৬৭৮৯")
for f in F:
    txt={}; more={}
    while LEFT()>0:
        r=api(B,action="query",generator="allpages",gapnamespace="104",gapprefix=f+"/",gaplimit="50",prop="revisions|proofread",rvprop="content",rvslots="main",**more)
        for p in r.get("query",{}).get("pages",[]):
            if p.get("missing") or not p.get("revisions"): continue
            txt[p["title"].rsplit("/",1)[1]]={"q":(p.get("proofread") or {}).get("quality"),"t":p["revisions"][0]["slots"]["main"]["content"]}
        more=r.get("continue") or {}
        if not more: break
    if txt: (o/(f.rsplit(".",1)[0][:60]+".json")).write_text(json.dumps(txt,ensure_ascii=False))
    log.append([f,len(txt),round(LEFT())]); print(log[-1],flush=True)
r=api(B,action="query",meta="siteinfo",siprop="namespaces"); (o/"ns.json").write_text(json.dumps(r,ensure_ascii=False))
(o/"log.json").write_text(json.dumps(log,ensure_ascii=False,indent=0))

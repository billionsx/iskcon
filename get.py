import urllib.request,urllib.parse,time,pathlib,json
o=pathlib.Path("out"); o.mkdir(exist_ok=True); log=[]
def api(site,**k):
    u=f"https://{site}/w/api.php?"+urllib.parse.urlencode({"format":"json","formatversion":"2","maxlag":"5",**k})
    for t in range(6):
        try:
            r=json.load(urllib.request.urlopen(urllib.request.Request(u,headers={"User-Agent":"library-research/1.1"}),timeout=90)); time.sleep(5)
            if "error" in r and r["error"].get("code")=="maxlag": time.sleep(10); continue
            return r
        except Exception as e: log.append([str(e),u[:200]]); time.sleep(20*(t+1))
    return {}
C="commons.wikimedia.org"; B="bn.wikisource.org"
F=["Bhagavata Precepts.pdf","The Bhagavata by BVT.pdf","শ্রীহরিনাম চিন্তামণি - ভক্তিবিনোদ ঠাকুর.pdf","দত্ত বংশ মালা - কেদারনাথ দত্ত (১৮৭৫).pdf","সৎক্রিয়া-সার-দীপিকা - ভক্তিবিনোদ ঠাকুর (১৯০৭).pdf","শ্রীহরিনাম - ভক্তিবিনোদ ঠাকুর.pdf","শ্রীশ্রীচেতন্য শিক্ষামৃত - কেদারনাথ দত্ত (১৮৮৬).pdf","শ্রীশ্রীভক্তিবিনোদ-গীতসংগ্রহ - ভক্তিবিনোদ ঠাকুর.pdf","শ্রীনবদ্বীপ ভাবতরঙ্গ - ভক্তিবিনোদ ঠাকুর.pdf","শ্রীকৃষ্ণসংহিতা.pdf","শ্রীজৈবধর্ম্ম.djvu","শ্রীশ্রীমদ্ভগবদ্গীতা (কেদারনাথ দত্ত).djvu","শ্রীভজনরহস্যম্\u200c - ভক্তিবিনোদ ঠাকুর.pdf","দত্তকৌস্তুভম্.pdf","শ্রীশ্রীচৈতন্য শিক্ষামৃত.djvu","মণি-মঞ্জরী - ভক্তিসিদ্ধান্ত সরস্বতী.pdf","প্রাকৃতরস-শতদূষণী - ভক্তিসিদ্ধান্ত সরস্বতী.pdf","সৎক্রিয়াসার-দীপিকা - ভক্তিসিদ্ধান্ত সরস্বতী (১৯৩৫).pdf","শ্রীমদ্ভক্তিবিনোদ চরিত.djvu","গীতসাহিত্যে শ্রীভক্তিবিনোদ.pdf"]
found=set(F)
for q in("ভক্তিবিনোদ ঠাকুর","ভক্তিসিদ্ধান্ত সরস্বতী","কেদারনাথ দত্ত","শ্রীচৈতন্য মঠ","সজ্জনতোষণী","সিদ্ধান্ত সরস্বতী","শরণাগতি","কল্যাণকল্পতরু","গীতাবলী ভক্তিবিনোদ","বাউল সঙ্গীত","জগন্নাথ দাস বাবাজী","গৌরকিশোর দাস বাবাজী"):
    for site,ns in((C,"6"),(B,"102")):
        for x in api(site,action="query",list="search",srsearch=q,srnamespace=ns,srlimit="100").get("query",{}).get("search",[]):
            n=x["title"].split(":",1)[1]
            if n.lower().endswith((".pdf",".djvu")): found.add(n)
info={}
L=sorted(found)
for i in range(0,len(L),20):
    for p in api(C,action="query",prop="imageinfo",iiprop="size|extmetadata|url",iiextmetadatafilter="DateTimeOriginal|Artist|ObjectName|Credit|LicenseShortName|ImageDescription|Categories",titles="|".join("File:"+x for x in L[i:i+20])).get("query",{}).get("pages",[]):
        ii=(p.get("imageinfo") or [{}])[0]; info[p["title"]]={"n":ii.get("pagecount"),"url":ii.get("url"),"size":ii.get("size"),**{k:v["value"][:400] for k,v in ii.get("extmetadata",{}).items()}}
(o/"files.json").write_text(json.dumps(info,ensure_ascii=False,indent=1))
D=str.maketrans("0123456789","০১২৩৪৫৬৭৮৯")
for f in F:
    n=(info.get("File:"+f) or {}).get("n") or 0; txt={}
    for i in range(1,n+1,40):
        r=api(B,action="query",prop="revisions|proofread",rvprop="content",rvslots="main",titles="|".join(f"পাতা:{f}/{str(k).translate(D)}" for k in range(i,min(i+40,n+1))))
        for p in r.get("query",{}).get("pages",[]):
            if p.get("missing"): continue
            txt[p["title"].rsplit("/",1)[1]]={"q":(p.get("proofread") or {}).get("quality"),"t":p["revisions"][0]["slots"]["main"]["content"]}
        if not txt and i>80: break
    if txt: (o/(f.rsplit(".",1)[0][:60]+".json")).write_text(json.dumps(txt,ensure_ascii=False))
    log.append([f,n,len(txt)])
(o/"log.json").write_text(json.dumps(log,ensure_ascii=False,indent=0))

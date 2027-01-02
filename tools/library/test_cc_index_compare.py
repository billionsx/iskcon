#!/usr/bin/env python3
"""Synthetic metadata checks; optional exact #107 comparator file for regression reproduction."""
import hashlib,json,sys
from pathlib import Path
import cc_index_compare as m
maps={p:(Path(__file__).resolve().parents[2]/"docs/library"/f"cc-{p}-ordinary-index.md").read_text(encoding="utf-8") for p in m.PARTS}
refs={};counts={}
for p in m.PARTS:
 a,b=m.parse_map(p,maps[p].encode());refs.update(a);counts.update(b)
def fixture(through="antya"):
 selected=m.PARTS[:m.PARTS.index(through)+1];r={k:v for k,v in refs.items() if k.split(".")[0] in selected};n={k:counts[k] for k in r}
 all_refs=[x for a in r.values() for x in a]
 toc={"divisions":[{"id":"cc."+p,"slug":p,"chapters":[{"id":"cc."+k,"verses":n[k]} for k in r if k.startswith(p+".")]} for p in selected]}
 return r,n,["cc."+x for x in all_refs],all_refs,toc
def chapter_lists(f):return {f"{s}/{k}":list(v) for k,v in f[0].items() for s in ("l","c")}
def result(f,through="antya",lists=None):return m.compare(*f,through,chapter_lists(f) if lists is None else lists)["index_errors"]
for p in m.PARTS:assert result(fixture(p),p)=={}
def mutate_both(f,old,new):
 for idx,prefix in [(2,"cc."),(3,"")]:
  for a in old:f[idx].remove(prefix+a)
  f[idx].extend(prefix+a for a in new)
f=fixture();mutate_both(f,["adi.1.65-66","adi.1.67"],["adi.1.65","adi.1.66-67"]);e=result(f);assert all(k in e for k in ["base_missing","base_unexpected","compiled_missing","compiled_unexpected"])
f=fixture();mutate_both(f,["adi.1.110"],["adi.2.122"]);f[4]["divisions"][0]["chapters"][0]["verses"]-=1;f[4]["divisions"][0]["chapters"][1]["verses"]+=1;e=result(f);assert set(e["toc_chapter_count"])=={"adi.1","adi.2"} and e["base_missing"]==["adi.1.110"]
f=fixture();mutate_both(f,["adi.1.1"],["adi.1.1-1"]);assert "base_unexpected" in result(f)
f=fixture();f[2].append(f[2][0]);assert "base_duplicate" in result(f)
f=fixture();f[3].pop();assert "compiled_missing" in result(f)
f=fixture();f[4]["divisions"][0]["chapters"][0],f[4]["divisions"][0]["chapters"][1]=f[4]["divisions"][0]["chapters"][1],f[4]["divisions"][0]["chapters"][0];assert "toc_order" in result(f)
f=fixture("adi");f[2].append("cc.madhya.1.1");assert result(f,"adi")=={};f[3].append("madhya.1.1");assert "compiled_unexpected" in result(f,"adi")
for p in m.PARTS:
 try:m.parse_map(p,(maps[p]+"\n").encode())
 except ValueError:pass
 else:raise AssertionError("unrecognized map")
try:m.parse_map("adi",maps["adi"].replace("65-66, 69-70","65-66, 66-70").encode(),False)
except ValueError:pass
else:raise AssertionError("overlap accepted")
# Same filename set and TOC counts, but one reader layer has wrong order/body ref.
for section in ("l","c"):
 f=fixture("madhya");lists=chapter_lists(f);key=section+"/madhya.23";lists[key][0],lists[key][1]=lists[key][1],lists[key][0]
 assert result(f,"madhya",lists)=={"chapter_ref_order":[key]}
 f=fixture("madhya");lists=chapter_lists(f);lists[key][0]="madhya.23.14";assert result(f,"madhya",lists)=={"chapter_ref_order":[key]}
 f=fixture("madhya");lists=chapter_lists(f);del lists[key];assert result(f,"madhya",lists)=={"chapter_list_missing":[key]}
 f=fixture("madhya");lists=chapter_lists(f);lists[key]=None;assert result(f,"madhya",lists)=={"chapter_ref_order":[key]}
# Actual file scanner including missing and malformed rows. Synthetic metadata only.
import tempfile
with tempfile.TemporaryDirectory() as tmp:
 root=Path(tmp); (root/"l").mkdir(); (root/"c").mkdir()
 (root/"l/adi.1.json").write_text(json.dumps({"verses":[{"ref":"adi.1.1"},{"ref":"adi.1.2-3"}]}))
 (root/"c/adi.1.json").write_text(json.dumps({"verses":[{"ref":"adi.1.1"},None]}))
 (root/"l/adi.2.json").write_text(json.dumps({"verses":None}))
 assert m.read_chapter_refs(root,{"adi.1":[],"adi.2":[]})=={"l/adi.1":["adi.1.1","adi.1.2-3"],"c/adi.1":["adi.1.1",None],"l/adi.2":None}
print("3 exact prefixes, 7 negative groups, 3 unknown revision refusals, 1 malformed map, 8 chapter-order/shape regressions, 1 local scanner")

if len(sys.argv)>1:
 legacy_raw=Path(sys.argv[1]).read_bytes()
 assert hashlib.sha256(legacy_raw).hexdigest()=="6c7f39690d57f60ef75cbbe37a0f297061eba4b2430f2e951c03cf3193e1a415"
 legacy_source=legacy_raw.decode("utf-8")
 ns={'__name__':'legacy'};exec(legacy_source,ns)
 def run(refs):
  data={'work':'cc','divisions':[{'id':'cc.adi','title':{'ru':'Neutral group'}}],'verses':[]}
  chapters={};compiled={};ordered=sorted(refs,key=ns['order'])
  for i,ref in enumerate(ordered):
   ch=ref.rsplit('.',1)[0];chapters.setdefault(ch,[]).append(ref)
   v={'ref':ref,'division':'cc.'+ch,'division_number':ch.split('.')[1],'label':'Text','devanagari':'ক','translit':'A','words':'W — G','translation':'Artificial meaning','blocks':[['p','Body']],'tokens':[],'prev':ordered[i-1] if i else None,'next':ordered[i+1] if i+1<len(ordered) else None}
   compiled[ref]=v;data['verses'].append({'id':'cc.'+ref,'division_id':'cc.'+ch,'devanagari':v['devanagari'],'translit':v['translit'],'tokens':[['W','G']],'texts':[{'edition_id':'cc-ru','translation':v['translation'],'purport':'Body'}]})
  files={};toc=[]
  for ch,rr in chapters.items():
   title='Neutral chapter '+ch
   data['divisions'].append({'id':'cc.'+ch,'title':{'ru':title}})
   toc.append({'id':'cc.'+ch,'number':ch.split('.')[1],'title_ru':title,'verses':sum(ns['span'](r) for r in rr)})
   files['l/'+ch]={'title':title,'verses':[{'ref':r,'translation':compiled[r]['translation']} for r in rr]}
   files['c/'+ch]={'title':title,'verses':[{k:compiled[r][k] for k in ('ref','label','devanagari','translit','words','translation','blocks','tokens')} for r in rr]}
  files.update({'v/'+r:v for r,v in compiled.items()})
  files.update({'toc':{'divisions':[{'id':'cc.adi','slug':'adi','title_ru':'Neutral group','chapters':toc}]},'x':{'units':ordered,'starts':['artificial']},'x/0':{w:[0]+[1]*(len(refs)-1) for w in ('artificial','meaning','body')}})
  class MemPath:
   def __init__(self,key=""):self.key=key.strip("/")
   def __truediv__(self,n):return MemPath(self.key+"/"+str(n))
   def __lt__(self,other):return self.key<other.key
   @property
   def stem(self):return self.key.rsplit("/",1)[-1].removesuffix(".json")
   def read_text(self,encoding="utf-8"):return json.dumps(files[self.key.removesuffix(".json")],ensure_ascii=False)
   def exists(self):return self.key.removesuffix(".json") in files
   def is_dir(self):return any(k.startswith(self.key+"/") for k in files)
   def glob(self,pattern):return [MemPath(k+".json") for k in files if k.startswith(self.key+"/") and "/" not in k[len(self.key)+1:]]
  result=ns["compare"](data,MemPath(),expected=(("adi",2,4),))
  assert result["structural"]=={} and result["differences_without_spaces"]=={},result
 for r in (['adi.1.1-2','adi.1.3','adi.2.1','adi.2.2'],['adi.1.1','adi.1.2-3','adi.2.1','adi.2.2'],['adi.1.1-2','adi.2.1','adi.2.2','adi.2.3']):run(r)
 print("legacy compare accepts exact synthetic baseline + 2 compensated metadata corruptions")
 

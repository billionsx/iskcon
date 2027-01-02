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

# Optional prior-release preservation: tiny neutral revision, exact compiler hash.
import contextlib,copy,io
from unittest.mock import patch
def preservation_fixture(root):
 old=root/"old";new=root/"new";old.mkdir();new.mkdir()
 refs={"adi.1":["adi.1.1","adi.1.2-3"],"madhya.1":["madhya.1.1"]};counts={"adi.1":3,"madhya.1":1}
 rr=refs["adi.1"]
 def verse(k,prev,nxt):return {"ref":k,"translation":"Neutral payload","prev":prev,"next":nxt,"blocks":[["p","Fixture"]]}
 rows=[verse(rr[0],None,rr[1]),verse(rr[1],rr[0],None)]
 chapter_l={"id":"cc.adi.1","verses":[{"ref":r,"translation":"Neutral payload"} for r in rr]}
 chapter_c={"id":"cc.adi.1","verses":[{"ref":r,"blocks":[["p","Fixture"]]} for r in rr]}
 supplement={"id":"cc.adi.about","blocks":[["p","Neutral appendix"]]}
 adigroup={"id":"cc.adi","slug":"adi","title_ru":"Neutral Adi","chapters":[{"id":"cc.adi.1","verses":3},{"id":"cc.adi.about","verses":1,"prose":1}]}
 old_files={"toc":{"name":"Neutral","divisions":[adigroup]},"l/adi.1":chapter_l,"c/adi.1":chapter_c,
            "l/adi.about":supplement,"v/"+rr[0]:rows[0],"v/"+rr[1]:rows[1],"x":{"units":rr,"starts":["neutral"]},"x/0":{"neutral":[0,1]}}
 new_files=copy.deepcopy(old_files)
 new_files["v/"+rr[1]]["next"]=refs["madhya.1"][0]
 new_files["v/madhya.1.1"]=verse("madhya.1.1",rr[1],None)
 new_files["toc"]["divisions"].append({"id":"cc.madhya","slug":"madhya","chapters":[{"id":"cc.madhya.1","verses":1}]})
 for prefix in ("l","c"):new_files[prefix+"/madhya.1"]={"id":"cc.madhya.1","verses":[{"ref":"madhya.1.1"}]}
 new_files["x"]={"units":[*rr,"madhya.1.1"],"starts":["fixture"]}
 new_files["x/0"]={"neutral":[0,1,1]}
 def write(folder,files):
  for k,v in files.items():
   p=folder/(k+".json");p.parent.mkdir(exist_ok=True,parents=True);p.write_text(json.dumps(v,ensure_ascii=False))
 write(old,old_files);write(new,new_files)
 assert m.revision_hash(old)==hashlib.sha256(json.dumps(old_files,ensure_ascii=False,sort_keys=True).encode()).hexdigest()[:10]
 assert m.revision_hash(new)==hashlib.sha256(json.dumps(new_files,ensure_ascii=False,sort_keys=True).encode()).hexdigest()[:10]
 return old,new,refs,counts,old_files,new_files,write
def preserve(case):
 with tempfile.TemporaryDirectory() as tmp:
  old,new,refs,counts,old_files,new_files,write=preservation_fixture(Path(tmp))
  if case=="next":new_files["v/adi.1.2-3"]["next"]=None
  if case=="old_next":old_files["v/adi.1.2-3"]["next"]="adi.1.2-3";write(old,old_files)
  if case=="body":new_files["v/adi.1.1"]["translation"]="Private sentinel changed"
  if case=="prev":new_files["v/adi.1.1"]["prev"]="adi.1.2-3"
  if case=="l":new_files["l/adi.1"]["verses"].reverse()
  if case=="c":new_files["c/adi.1"]["verses"][0]["blocks"]=[]
  if case=="missing":(new/"c/adi.1.json").unlink();del new_files["c/adi.1"]
  if case=="toc":new_files["toc"]["divisions"][0]["chapters"][0]["verses"]=4
  if case=="named_change":new_files["l/adi.about"]["blocks"]=[]
  if case in ("named_move","named_move_change","named_duplicate","named_lost"):
   row=new_files["toc"]["divisions"][0]["chapters"][-1]
   if case!="named_duplicate":new_files["toc"]["divisions"][0]["chapters"].pop()
   if case!="named_lost":new_files["toc"]["divisions"][1]["chapters"].append(row)
   if case=="named_move_change":new_files["l/adi.about"]["blocks"]=[]
   if case=="named_lost":(new/"l/adi.about.json").unlink();del new_files["l/adi.about"]
  if case in ("named_rekey","named_rekey_change","named_rekey_ambiguous"):
   row=new_files["toc"]["divisions"][0]["chapters"].pop()
   for slug in (("madhya","antya") if case=="named_rekey_ambiguous" else ("madhya",)):
    target="cc."+slug+".about";candidate={**row,"id":target}
    group=next((g for g in new_files["toc"]["divisions"] if g["slug"]==slug),None)
    if group is None:group={"id":"cc."+slug,"slug":slug,"chapters":[]};new_files["toc"]["divisions"].append(group)
    group["chapters"].append(candidate)
    new_files["l/"+target[3:]]={**new_files["l/adi.about"],"id":target}
    if case=="named_rekey_change":new_files["l/"+target[3:]]["blocks"]=[]
   del new_files["l/adi.about"];(new/"l/adi.about.json").unlink()
  if case in ("named_rekey_duplicate","named_rekey_unrelated"):
   row=new_files["toc"]["divisions"][0]["chapters"][-1]
   target="cc.madhya.about"
   new_files["toc"]["divisions"][1]["chapters"].append({**row,"id":target})
   new_files["l/madhya.about"]={**new_files["l/adi.about"],"id":target}
   if case=="named_rekey_unrelated":new_files["l/madhya.about"]["blocks"]=[["p","Different neutral appendix"]]
  if case=="named_added":
   new_files["toc"]["divisions"][0]["chapters"].append({"id":"cc.adi.extra","verses":1,"prose":1})
   new_files["l/adi.extra"]={"id":"cc.adi.extra","blocks":[["p","New appendix"]]}
  write(new,new_files)
  result=m.compare_previous_adi(old,new,refs)
  assert "Private sentinel" not in json.dumps(result)
  return result["errors"]
assert preserve("normal")=={}
assert preserve("named_rekey_unrelated")=={}
for case,kind in {"next":"boundary_next","old_next":"boundary_next","body":"verse_changed","prev":"verse_changed",
                  "l":"section_changed","c":"section_changed","missing":"numbered_compiled_missing","toc":"toc_section_changed",
                  "named_change":"supplement_changed","named_move":"supplement_moved_unchanged","named_move_change":"supplement_moved_changed",
                  "named_duplicate":"supplement_duplicate","named_lost":"supplement_lost","named_added":"supplement_added",
                  "named_rekey":"supplement_rekeyed_unchanged","named_rekey_change":"supplement_rekey_candidate_changed","named_rekey_ambiguous":"supplement_rekey_ambiguous","named_rekey_duplicate":"supplement_duplicate_rekey_candidate"}.items():
 assert kind in preserve(case),(case,preserve(case))
with tempfile.TemporaryDirectory() as tmp:
 root=Path(tmp);old,new,rr,nn,_,_,_=preservation_fixture(root)
 base=root/"base.json";base.write_text(json.dumps({"verses":[{"id":"cc."+r} for rs in rr.values() for r in rs]}))
 argv=["cc_index_compare.py",str(base),str(new),str(root),"--through","madhya","--previous-adi",str(old)]
 with patch.object(m,"load_maps",return_value=(rr,nn)),patch.object(sys,"argv",argv),contextlib.redirect_stdout(io.StringIO()) as out,contextlib.redirect_stderr(io.StringIO()):
  assert m.main()==2 # unknown synthetic revision refused by real pin
  with patch.object(m,"ADI_ACCEPTED_REV",m.revision_hash(old)):
   assert m.main()==0
   assert json.loads(out.getvalue())["previous_adi"]["errors"]=={}
print("preserved revision: 2 positive, 18 negative/move cases, exact compiler hash, 2 CLI pin checks")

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
 

"""Offline synthetic inventory fixtures, metadata only."""
import copy,hashlib,json,random,runpy,tempfile,unittest
from pathlib import Path
m=runpy.run_path(str(Path(__file__).with_name("verify_ct08_inventory.py")))
# Synthetic, deterministic metadata fixture; no real manifest required.
H=[dict(key=f"ct08-{i:03}",file=f"CT08-{i:03}.JPG",g="CT08",
        sha=hashlib.sha1(f"synthetic-{i}".encode()).hexdigest(),
        b=50000+i,fb=40000+i,tb=20000+i,w=760,h=520,fw=723,fh=470,tw=646,th=420)
   for i in range(7,209)]
expected,validate=m["expected"],m["validate"]
def fixture(layout):
 return [dict(key=k,code=c,size=s,mime=mi,url="https://mahabhava.com/media/"+k,etag="synthetic-shared-etag",**({"sha1":sha} if v=="o" else {})) for k,(c,v,mi,s,sha) in expected(H,layout).items()]
class InventoryTest(unittest.TestCase):
 def check(self,rows,layout="oft"):return validate(H,rows,layout)
 def test_full_606(self):
  for layout in ("oft","current"):
   r=self.check(fixture(layout),layout);self.assertTrue(r["metadata_pass"]);self.assertEqual(r["complete_photo_codes"],202);self.assertEqual(r["original_sha1_matches"],202)
 def test_missing(self):
  r=self.check(fixture("oft")[1:]);self.assertFalse(r["metadata_pass"]);self.assertEqual(len(r["missing_objects"]),1);self.assertEqual(r["complete_photo_codes"],201)
 def test_mime(self):
  a=fixture("oft");next(x for x in a if "/f/" in x["key"])["mime"]="image/jpeg";self.assertFalse(self.check(a)["metadata_pass"])
 def test_external_or_spoof_url(self):
  for host in ("vanimedia.org","mahabhava.com.evil.invalid","mahabhava.com@evil.invalid"):
   a=fixture("oft");a[0]["url"]="https://"+host+"/media/"+a[0]["key"];self.assertFalse(self.check(a)["metadata_pass"])
 def test_duplicate_path_not_same_etag(self):
  a=fixture("oft");self.assertTrue(self.check(a)["metadata_pass"]) # ETag identical for all synthetic rows, no false duplicates
  a.append(copy.deepcopy(a[0]));r=self.check(a);self.assertFalse(r["metadata_pass"]);self.assertEqual(r["complete_photo_codes"],201)
 def test_swapped_code(self):
  a=fixture("oft");a[0]["code"]="ct08-008";self.assertFalse(self.check(a)["metadata_pass"])
 def test_capitalized_alias(self):
  a=fixture("oft");a[0]["key"]=a[0]["key"].replace("ct08-","CT08-");self.assertFalse(self.check(a)["metadata_pass"])
 def test_other_layout_never_substitutes(self):
  r=self.check(fixture("current"),"oft");self.assertFalse(r["metadata_pass"]);self.assertEqual(len(r["missing_objects"]),404);self.assertEqual(r["other_layout_keys_present"],404)
  a=fixture("oft");existing={x["key"] for x in a};a.extend(x for x in fixture("current") if x["key"] not in existing)
  r=self.check(a,"oft");self.assertTrue(r["metadata_pass"]);self.assertEqual(r["other_layout_keys_present"],404)
 def test_size_and_missing_mime(self):
  a=fixture("oft");a[0]["size"]+=1;self.assertFalse(self.check(a)["metadata_pass"])
  a=fixture("oft");del a[0]["mime"];self.assertFalse(self.check(a)["metadata_pass"])
 def test_original_sha_mismatch(self):
  a=fixture("oft");o=next(x for x in a if "sha1" in x);o["sha1"]="0"*40;self.assertFalse(self.check(a)["metadata_pass"])
 def test_manifest_duplicate_or_missing(self):
  with self.assertRaises(ValueError):expected(H[:-1],"current")
  with self.assertRaises(ValueError):expected(H+[copy.deepcopy(H[0])],"current")
 def test_duplicate_json_field(self):
  with tempfile.TemporaryDirectory() as t:
   p=Path(t)/"inventory.json";p.write_text('[{"key":"one","key":"two"}]')
   with self.assertRaises(ValueError):m["strict_json"](p)
 def test_shared_derivative_sha_is_not_key_duplicate(self):
  a=fixture("oft");f=[x for x in a if "/f/" in x["key"]];f[0]["sha1"]=f[1]["sha1"]="1"*40
  r=self.check(a);self.assertTrue(r["metadata_pass"]);self.assertFalse(r["acceptance_pass"]);self.assertEqual(len(r["shared_explicit_sha1"]),1)
 def test_reordered_rows_and_manifest(self):
  for layout in ("oft","current"):
   h=copy.deepcopy(H); a=fixture(layout);random.Random(281).shuffle(h);random.Random(33).shuffle(a)
   self.assertEqual(validate(h,a,layout),self.check(fixture(layout),layout))
 def test_every_variant_missing(self):
  for layout in ("oft","current"):
   for variant in m["LAYOUTS"][layout]:
    a=[x for x in fixture(layout) if f"/{variant}/" not in x["key"]]
    r=self.check(a,layout);self.assertFalse(r["acceptance_pass"]);self.assertEqual(len(r["missing_objects"]),202);self.assertEqual(r["complete_photo_codes"],0)
 def test_missing_original_sha_even_with_etag(self):
  for layout in ("oft","current"):
   a=fixture(layout);o=next(x for x in a if "/o/" in x["key"]);del o["sha1"]
   r=self.check(a,layout);self.assertFalse(r["metadata_pass"]);self.assertFalse(r["acceptance_pass"]);self.assertEqual(r["original_sha1_matches"],201);self.assertEqual(r["unconfirmed_originals"],[o["key"]]);self.assertEqual(r["complete_photo_codes"],201)
   for x in a:x.pop("sha1",None)
   r=self.check(a,layout);self.assertFalse(r["acceptance_pass"]);self.assertEqual(r["original_sha1_matches"],0);self.assertEqual(len(r["unconfirmed_originals"]),202)
 def test_invalid_sha_length_and_type(self):
  for value in ("a"*39,"a"*41,"z"*40,1,None):
   a=fixture("oft");a[0]["sha1"]=value;r=self.check(a);self.assertFalse(r["acceptance_pass"]);self.assertEqual(r["original_sha1_matches"],201)
 def test_invalid_size_type_zero_and_negative(self):
  for value in (0,-1,True,50007.0,"50007",None):
   a=fixture("oft");a[0]["size"]=value;self.assertFalse(self.check(a)["acceptance_pass"])
 def test_optional_dimension_pair_exact(self):
  for layout in ("oft","current"):
   for variant,(w,h) in {"o":(760,520),("f" if layout=="oft" else "full"):(723,470),("t" if layout=="oft" else "small"):(646,420)}.items():
    a=fixture(layout);x=next(x for x in a if f"/{variant}/" in x["key"]);x.update(width=w,height=h);self.assertTrue(self.check(a,layout)["acceptance_pass"])
    x["height"]=h+1;self.assertFalse(self.check(a,layout)["acceptance_pass"])
    del x["height"];self.assertFalse(self.check(a,layout)["acceptance_pass"])
    x["height"]=h;x["width"]=True;self.assertFalse(self.check(a,layout)["acceptance_pass"])
 def test_duplicate_manifest_source_sha(self):
  h=copy.deepcopy(H);h[1]["sha"]=h[0]["sha"]
  with self.assertRaises(ValueError):expected(h,"current")
 def test_cross_variant_same_digest_only_cross_code_blocks(self):
  for layout in ("oft","current"):
   a=fixture(layout);full="f" if layout=="oft" else "full";small="t" if layout=="oft" else "small"
   x=next(x for x in a if f"/{full}/ct08-007." in x["key"]);y=next(x for x in a if f"/{small}/ct08-007." in x["key"])
   x["sha1"]=y["sha1"]="b"*40;self.assertTrue(self.check(a,layout)["acceptance_pass"])
   z=next(x for x in a if f"/{small}/ct08-008." in x["key"]);z["sha1"]="b"*40
   r=self.check(a,layout);self.assertTrue(r["metadata_pass"]);self.assertFalse(r["acceptance_pass"]);self.assertEqual(r["shared_explicit_sha1"][0]["codes"],["ct08-007","ct08-008"])
 def test_duplicate_original_not_counted_as_confirmed(self):
  a=fixture("oft");a.append(copy.deepcopy(a[0]));r=self.check(a)
  self.assertFalse(r["acceptance_pass"]);self.assertEqual(r["original_sha1_matches"],201);self.assertEqual(r["unconfirmed_originals"],[a[0]["key"]])
 def test_invalid_original_mime_does_not_count_digest(self):
  a=fixture("oft");a[0]["mime"]="image/webp";r=self.check(a);self.assertEqual(r["original_sha1_matches"],201);self.assertFalse(r["acceptance_pass"])

if __name__=="__main__":
 unittest.main()

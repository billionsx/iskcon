import copy,hashlib,json,pathlib,unittest
from dry_run import dry_run
from manifest import build
P=pathlib.Path(__file__).parent
# Fully artificial: sizes and identifiers intentionally not sourced from files or real exports.
# Keep production-scale cardinality only to exercise complexity.
packed=[f"CT14-{i:03d} 0 0"+(" - 1001" if i==17 else "") for i in range(1,217)]
packed += [f"BN01-{i:03d} 0 0" for i in range(1,798)]
others=[f"CT{s:02d}-{i:03d} 0 0" for s in range(1,22) if s!=14 for i in range(1,1000)]
packed += others[:18286]
packed += ["CT55-101113 0 0 - 1002"]+[f"W{i:03d} 0 0" for i in range(1,22)]
M=build(packed,{f"W{i:03d}" for i in range(1,22)})
B={f"CT14-{i:03d}":[760,520] for i in range(1,217)}
def row(n,code="CT14-001",**kwargs):
 r={"record_id":f"fixture-{n}","archive_code":code,"variant_id":f"v-{n}","source_id":"synthetic-test-only","variant_role":"master","width":4000,"height":3000,"bytes":5000000,"sha256":hashlib.sha256(f"synthetic-{n}".encode()).hexdigest(),"provenance":"fixture provenance; no media or actual rights"}
 r.update(kwargs);return r
def result(rows):return dry_run(M,B,rows)
def issue(r,s):return s in r["issues"]
class Test(unittest.TestCase):
 def test_full_catalogue_synthetic(self):
  rows=[row(i,x["code"]) for i,x in enumerate(M["records"])];x=result(rows)
  self.assertEqual(x["total"],19321);self.assertEqual(x["identity_candidates"],19299);self.assertEqual(x["metadata_candidates"],216);self.assertEqual(x["issue_counts"]["unknown_or_opaque_archive_code"],22);self.assertEqual(x["issue_counts"]["baseline_unavailable"],19083);self.assertEqual(x["replace_allowed"],0);self.assertEqual(x["rights_granted"],0)
 def test_manifest_missing_exports_and_collisions(self):
  m=build(["CT01-001 0 0 a1 100","CT01-002 0 0 a1 100"],set());self.assertEqual(m["summary"]["bbt_node_collisions"],{"100":["CT01-001","CT01-002"]});self.assertIsNone(m["records"][0]["have"]);self.assertIsNone(m["records"][0]["vani_index"]);self.assertEqual(m["summary"]["vani_bucket_max"],2)
  x=dry_run(m,{},[row(1,None,bbt_node="100",node_namespace="bbtmedia")]);self.assertTrue(issue(x["records"][0],"unknown_or_ambiguous_bbt_node"))
 def test_manifest_explicit_exports(self):
  m=build(["CT01-001 0 0 a1","CT01-002 0 0"],set(),{"CT01-001"},set());self.assertTrue(m["records"][0]["vani_index"]);self.assertFalse(m["records"][0]["have"]);self.assertEqual(m["summary"]["vani_bucket_export_disagreement"],[])
  with self.assertRaises(ValueError):build(["CT01-001 0 0"],set(),{"CT01-999"},None)
 def test_catalogue(self):
  self.assertEqual(len(M["records"]),19321);self.assertEqual(len(B),216)
 def test_one_code_many_variants(self):
  x=result([row(1),row(2,width=5000,height=3500),row(3,variant_role="derivative",width=1200,height=800)])
  self.assertEqual(x["metadata_candidates"],2);self.assertEqual(x["replace_allowed"],0);self.assertEqual(x["rights_granted"],0);self.assertTrue(issue(x["records"][2],"not_master_candidate"))
 def test_smaller_same_incomparable(self):
  x=result([row(1,width=700,height=500),row(2,width=760,height=520),row(3,width=900,height=400)])
  self.assertEqual([r["quality"] for r in x["records"]],["smaller_dimensions","same_dimensions","incomparable_dimensions"]);self.assertEqual(x["metadata_candidates"],0)
 def test_no_checksum(self):
  x=result([row(1,sha256=None),row(2,sha256="0"*64),row(3,sha256="g"*64)])
  self.assertTrue(all(issue(r,"missing_or_invalid_sha256") for r in x["records"]))
 def test_code_node_agree(self):
  x=result([row(1,"SP-CT014/017",bbt_node="1001",node_namespace="bbtmedia"),row(2,None,bbt_node="1001",node_namespace="bbtmedia")])
  self.assertEqual([r["code"] for r in x["records"]],["CT14-017"]*2);self.assertEqual(x["metadata_candidates"],2)
 def test_code_node_conflict(self):
  x=result([row(1,"CT14-018",bbt_node="1001",node_namespace="bbtmedia")]);self.assertTrue(issue(x["records"][0],"code_node_conflict"));self.assertEqual(x["identity_candidates"],0)
 def test_node_wrong_namespace(self):
  x=result([row(1,bbt_node="1001",node_namespace="krishna.com")]);self.assertTrue(issue(x["records"][0],"invalid_node_namespace_or_format"))
 def test_unknown_node_and_code(self):
  x=result([row(1,bbt_node="999999",node_namespace="bbtmedia"),row(2,"CT14-999",bbt_node="1001",node_namespace="bbtmedia")]);self.assertEqual(x["identity_candidates"],0)
 def test_opaque_node(self):
  x=result([row(1,None,bbt_node="1002",node_namespace="bbtmedia"),row(2,"CT55-101113"),row(3,"W014")]);self.assertEqual(x["identity_candidates"],0)
 def test_cross_code_digest(self):
  a=row(1);b=row(2,"CT14-002",sha256=a["sha256"]);x=result([a,b]);self.assertEqual(x["metadata_candidates"],0);self.assertTrue(all(issue(r,"same_checksum_different_codes") for r in x["records"]))
 def test_same_digest_multiple_variants(self):
  a=row(1);b=row(2,sha256=a["sha256"]);x=result([a,b]);self.assertTrue(all(issue(r,"same_checksum_repeated_variant") for r in x["records"]));self.assertEqual(x["metadata_candidates"],0)
 def test_duplicate_variant_and_record_id(self):
  a=row(1);b=row(2,variant_id=a["variant_id"]);c=row(3,"CT14-002",record_id=a["record_id"]);x=result([a,b,c]);self.assertTrue(issue(x["records"][0],"duplicate_variant_id"));self.assertTrue(issue(x["records"][0],"duplicate_record_id"));self.assertEqual(x["metadata_candidates"],0)
 def test_rights_not_granted(self):
  x=result([row(1),row(2,rights_evidence="synthetic reference")]);self.assertEqual(x["metadata_candidates"],2);self.assertEqual([r["rights"] for r in x["records"]],["unverified","claimed_review_required"]);self.assertTrue(all(not r["can_replace"] for r in x["records"]));self.assertEqual(x["rights_granted"],0)
 def test_no_baseline(self):
  x=result([row(1,"BN01-001")]);self.assertEqual(x["identity_candidates"],1);self.assertTrue(issue(x["records"][0],"baseline_unavailable"));self.assertFalse(x["records"][0]["candidate"])
 def test_invalid_dims_bytes(self):
  x=result([row(1,width=True,bytes=-1),row(2,height=None,bytes=0)]);self.assertTrue(all(issue(r,"missing_or_invalid_dimensions") and issue(r,"missing_or_invalid_byte_size") for r in x["records"]))
 def test_missing_provenance(self):
  x=result([row(1,provenance=""),row(2,source_id=None)]);self.assertEqual(x["metadata_candidates"],0)
 def test_reorder_stability(self):
  rows=[row(1),row(2,"CT14-002"),row(3,sha256=None),row(4,rights_evidence="fixture claim")]
  canon=lambda x:{r["row_id"]:{k:v for k,v in r.items() if k!="input_index"} for r in result(x)["records"]}
  self.assertEqual(canon(rows),canon(list(reversed(rows))))
 def test_missing_identity_invalid_row(self):
  x=result([row(1,None),None]);self.assertEqual(x["identity_candidates"],0);self.assertTrue(issue(x["records"][0],"missing_identity"));self.assertTrue(issue(x["records"][1],"invalid_row"))
if __name__=="__main__":unittest.main()

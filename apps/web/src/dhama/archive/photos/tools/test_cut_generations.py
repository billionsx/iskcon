"""Synthetic tests only, no real catalogue or media required."""
import copy
import json
from audit_cut_generations import audit, geometry_errors

def row(n, *, cut=False, crop=None, fbytes=80, tbytes=40):
    key=f"ct01-{n:03}"
    box=crop or [0,0,700,500]
    fw,fh=box[2]-box[0],box[3]-box[1]
    tw,th=(round(fw*min(1,420/fh)),min(420,fh)) if fw>=fh else (min(420,fw),round(fh*min(1,420/fw)))
    r=dict(key=key,g="CT01",file=key.upper()+".JPG",url="https://example.invalid/"+key,sha=f"{n:040x}",
           b=100,w=700,h=500,box=box,fw=fw,fh=fh,tw=tw,th=th,fb=fbytes,tb=tbytes)
    if cut:r["cut"]=2
    return r

def run():
    h=[row(i) for i in range(1,7)]
    c=[row(1,cut=True),row(2,cut=True,fbytes=81,tbytes=41),row(3,cut=True,fbytes=81),
       row(4,cut=True,crop=[5,5,695,495]),row(5,cut=True,crop=[5,5,695,495],tbytes=41),row(7,cut=True)]
    x=audit(h,c)
    assert x["missing_in_cut"]==["ct01-006"] and x["extra_in_cut"]==["ct01-007"]
    assert x["equal_length_pairs"]=={"both":2,"full_only":1,"neither":1,"small_only":1}
    assert x["equal_length_and_dimension_pairs"]=={"both":1,"neither":3,"small_only":1}
    assert x["both_descriptors_indistinguishable"]==["ct01-001"]
    assert x["one_descriptor_indistinguishable"]==[{"code":"ct01-003","variant":"small"}]
    assert x["one_length_needs_dimensions"]==[{"code":"ct01-004","variants":["full","small"]},{"code":"ct01-005","variants":["full"]}]
    assert not x["physical_objects_verified"] and not x["acceptance_changed"]
    assert audit(list(reversed(h)),list(reversed(c)))==x
    for k,v in [("sha","f"*40),("b",101),("w",701),("url","https://example.invalid/other")]:
        z=copy.deepcopy(c);z[0][k]=v;q=audit(h,z)
        assert q["source_mismatch"]["ct01-001"]==[k]
        assert "ct01-001" in q["excluded_from_generation_comparison"]
    for k,v,reason in [("fw",701,"full_dimensions_differ_from_crop"),("tw",600,"small_resize_geometry"),
                       ("box",[-1,0,700,500],"crop_out_of_bounds"),("fb",0,"nonpositive_or_noninteger_measurement"),("w",True,"nonpositive_or_noninteger_measurement")]:
        z=copy.deepcopy(c);z[0][k]=v;q=audit(h,z)
        assert reason in q["geometry_errors"]["cut"]["ct01-001"]
    for k,v in [("cut",1),("file","BAD.JPG"),("sha","bad")]:
        z=copy.deepcopy(c);z[0][k]=v;q=audit(h,z)
        assert q["manifest_errors"]["cut"]
        assert "ct01-001" in q["excluded_from_generation_comparison"]
    z=copy.deepcopy(c);z.append(z[0]);assert audit(h,z)["manifest_errors"]["cut"]==[{"code":"ct01-001","issue":"duplicate_code"}]
    z=copy.deepcopy(c);z[1]["sha"]=z[0]["sha"];assert audit(h,z)["duplicate_claimed_sha1"]["cut"]==[["ct01-001","ct01-002"]]
    z=copy.deepcopy(c);z.append({"key":"CT01-999"});assert audit(h,z)["manifest_errors"]["cut"][-1]["issue"]=="noncanonical_code"
    print("17 synthetic scenarios passed; no physical media or storage")
if __name__=="__main__":run()


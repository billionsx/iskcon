#!/usr/bin/env python3
"""Replay supplemental P9 rough-volume measurements without source images.
Uses stored marked pixels and cameras; no new dependencies beyond numpy/scipy.
"""
import numpy as np
from scipy.spatial import cKDTree
from scipy.optimize import minimize_scalar
from measure import data,persp,setup,proj,fit,base,T,zpoint,zcylinder
from pathlib import Path
import json
D={r["id"]:r["m"] for r in json.loads((Path(__file__).resolve().parents[2]/"docs/tovp-model/dimensions.json").read_text())["dimensions"]}
def rect_edge_point(mat,center,wh,pt):
    A=mat[:,:3];o=-np.linalg.solve(A,mat[:,3]);d=np.linalg.solve(A,[*pt,1.]);ts=[]
    for axis in (0,1):
        p=((center[axis]-wh[axis]/2-o[axis])/d[axis],(center[axis]+wh[axis]/2-o[axis])/d[axis]);ts.append(sorted(p))
    t=max(x[0] for x in ts)
    if t>min(x[1] for x in ts):raise ValueError("Ray misses rectangle")
    return (o+t*d)[2]
def verify_roof_heights():
    roof=persp["additionalRoofHeights"]
    for name,params in (("fit2",fit),("fit1",base)):
        for i,(m,expected) in enumerate(zip(roof["marks"],roof[name])):
            mat=setup(params[11+i*8:19+i*8])
            for kind,size in (("inner",(13.7,14.5)),("outer",(10.7,12.1))):
                idx,pt=m[kind];actual=rect_edge_point(mat,T[idx],size,pt)
                np.testing.assert_allclose(actual,expected[kind+"EaveEL"],atol=1e-5)
            side,pt=m["side"];actual=zcylinder(mat,np.array([-60.5 if side=="W" else 60.5,0]),14.5,pt)
            np.testing.assert_allclose(actual,expected["sideDrumBottomEL"],atol=1e-5)
def edges(mat,cx,cy,z,r,h,p,q):
    a=np.linspace(0,2*np.pi,180,endpoint=False);ts=np.linspace(0,1,180)
    radius=r*np.sqrt(1-(1-q*q)*ts**p);X=cx+radius[:,None]*np.cos(a);Y=cy+radius[:,None]*np.sin(a);Z=np.broadcast_to((z+h*ts)[:,None],X.shape)
    V=np.stack([X,Y,Z,np.ones_like(X)],axis=-1)@mat.T;V=V[:,:,:2]/V[:,:,2,None];ii=np.arange(len(ts))
    return V[ii,np.argmin(V[:,:,0],axis=1)],V[ii,np.argmax(V[:,:,0],axis=1)]
def visible_rms(mat,ob,params,r,h):
    err=[]
    for e,k in zip(edges(mat,*params[:3],r,h,*params[3:]),("L","R")):
        t=np.array(ob[k]);idx=cKDTree(e).query(t)[1];err.extend((e[idx]-t).ravel())
    return np.sqrt(np.mean(np.array(err)**2))
def verify_profiles():
    for family in ("main","side"):
        s=persp["shellProfiles"][family]
        for i,(a,o,rms) in enumerate(zip(s["fit"],s["observations"],s["rmsPx"])):
            mat=setup(fit[11+i*8:19+i*8])
            if family=="main":params=[a[0],a[1],50.55,a[2],a[3]];R,H=27.45,34
            else:params=a;R,H=13.9,17
            np.testing.assert_allclose(visible_rms(mat,o,params,R,H),rms,atol=.003)
def verify_chakra():
    ref={x["source"]:x["camera"] for x in persp["roughCameraRefinement"]["views"]}
    center=(D["photo.mainShell.fitCenterX"],D["photo.mainShell.fitCenterY"])
    for i,r in enumerate(persp["chakraDiagnostic"]["records"]):
        mat=setup(ref.get(r["source"],fit[11+i*8:19+i*8]))
        for k,z in r["EL"].items():
            y=r["pixels"][k];zz=minimize_scalar(lambda v:(proj(mat,(*center,v))[1]-y)**2,bounds=(60,130),method="bounded").x
            np.testing.assert_allclose(zz,z,atol=.0001)
if __name__=="__main__":
    verify_roof_heights();verify_profiles();verify_chakra()
    print("PASS: 9 roof/eave measurements × 2 fits; 6 independent-view profile fits; 3 chakra landmark sets. Does not establish architectural accuracy.")

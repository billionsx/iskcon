#!/usr/bin/env python3
"""Replay P9 photo calibration; no network, no photographs in repository.
Requires already installed numpy and scipy on the workstation; not a website dependency.
Run python tools/tovp/measure.py [--refit]. Refitting remains diagnostic.
"""
from pathlib import Path
import argparse
import json
import numpy as np
from scipy.optimize import least_squares, minimize_scalar

root = Path(__file__).resolve().parents[2]
data = json.loads((root / "docs/tovp-model/photogrammetry.json").read_text())
persp = data["perspective"]
T = np.array(persp["towerXY"])
P = persp["frames"]
for frame in P:
    frame["tower"] = {int(key): point for key, point in frame["tower"].items()}
D = persp["drumPoints"]
fit = np.array(persp["fit2"]["values"])
base = np.array(persp["fit1"]["values"])
init, lo, hi = map(np.array, (persp["initial"], persp["lower"], persp["upper"]))
def setup(cam):
    az,d,h,f,pitch,px,py,roll=cam
    pos=np.array([d*np.sin(az),-d*np.cos(az),h]); right=np.array([np.cos(az),np.sin(az),0]); up=np.array([-np.sin(az)*np.sin(pitch),np.cos(az)*np.sin(pitch),np.cos(pitch)]); forward=np.cross(up,right)
    RR=np.array([right, -up, forward]); K=np.array([[f*np.cos(roll),-f*np.sin(roll),px],[f*np.sin(roll),f*np.cos(roll),py],[0,0,1.]])
    mat=K@RR; return np.c_[mat,-mat@pos]

def proj(mat,pt):
    v=mat@np.array([*pt,1.]); return v[:2]/v[2]

def ring_errors(mat,center,r,points):
    x,y,z=center
    H=np.column_stack([mat[:,0],mat[:,1],mat[:,2]*z+mat[:,3]])
    inv=np.linalg.inv(H); C=np.array([[1,0,-x],[0,1,-y],[-x,-y,x*x+y*y-r*r]])
    Q=inv.T@C@inv; obs=np.c_[points,np.ones(len(points))]; grad=2*obs@Q; val=np.sum(obs*(obs@Q),axis=1)
    return val/np.linalg.norm(grad[:,:2],axis=1)


def errors(x,obs=P,towers=T,baseline=121,radii=(27.45,13.9),labels=False):
    wz,ez,wt,et,inner,outer,mx,my,datum,mc,sc=x[:11];D=[];tags=[]
    centers={'M':(mx,my,50.55),'W':(-baseline/2,0,wz),'E':(baseline/2,0,ez)}
    topz={'M':113+datum,'W':wt,'E':et}; collars={'M':50.55+34+mc,'W':wz+17+sc,'E':ez+17+sc}
    def add(val,label,sigma):
        val=np.array(val).reshape(-1); D.extend(val/sigma);tags.extend([(label,float(v),sigma) for v in val])
    for i,q in enumerate(obs):
        cam=x[11+i*8:19+i*8];mat=setup(cam);tol=q['tol']; w,h=q['wh']
        for n,pts in q['rings'].items():add(ring_errors(mat,centers[n],radii[0] if n=='M' else radii[1],np.array(pts)),q['id']+n+'-ring',tol)
        for n,pt in q['top'].items():add(proj(mat,(*centers[n][:2],topz[n]))-pt,q['id']+n+'-top',tol)
        for n,pt in q['collar'].items():add(proj(mat,(*centers[n][:2],collars[n]))-pt,q['id']+n+'-collar',tol)
        for idx,pt in q['tower'].items():add(proj(mat,(*towers[idx],inner if idx in (2,3,4,5) else outer))-pt,q['id']+str(idx)+'-tower',max(tol,12))
        # horizon at principal x (unknown cropped principal), azimuth independent.
        add(cam[6]-cam[3]*np.tan(cam[4])-q['hor'],q['id']+'-horizon',15)
        add(cam[7],q['id']+'-roll',.02)
    # deliberately broad geometry and datum priors, not exact.
    add([mx,my],'centre-prior',5);add(datum,'datum-prior',2);add([mc,sc],'collar-prior',2)
    return tags if labels else D


def zpoint(mat,xy,pt):
    return minimize_scalar(lambda z:(proj(mat,(*xy,z))[1]-pt[1])**2,bounds=(0,130),method='bounded').x

def zring(mat,xy,r,pts,bounds=(20,60)):
    return minimize_scalar(lambda z:np.mean(ring_errors(mat,(*xy,z),r,np.array(pts))**2),bounds=bounds,method='bounded').x

def zcylinder(mat,xy,r,pt):
    # Ray-cylinder intersection: nearest positive intersection. The projective camera center from intrinsic/extrinsic matrix.
    A=mat[:,:3]; O=-np.linalg.solve(A,mat[:,3]); d=np.linalg.solve(A,[*pt,1.]);
    a=np.dot(d[:2],d[:2]); b=2*np.dot(O[:2]-xy,d[:2]); c=np.dot(O[:2]-xy,O[:2]-xy)-r*r
    t=(-b-np.sqrt(b*b-4*a*c))/(2*a)
    return (O+t*d)[2]

def collect(f):
    wz,ez,wt,et,inner,outer,mx,my,datum,mc,sc=f[:11];centers={'M':(mx,my),'W':(-60.5,0),'E':(60.5,0)}; result=[]
    for i,q in enumerate(P):
        mat=setup(f[11+i*8:19+i*8]);data={}
        for n in ('W','E'):
            if n in q['rings']: data[n+'RingEL']=float(zring(mat,centers[n],13.9,q['rings'][n]))
            if n in q['top']:data[n+'ChakraTopEL']=float(zpoint(mat,centers[n],q['top'][n]))
        for name,keys in [('inner',(2,3,4,5)),('outer',(0,1,6,7))]:
            points=[zpoint(mat,T[idx],pt) for idx,pt in q['tower'].items() if idx in keys];data[name+'roofTipEL']=float(np.median(points))
        data['mainDrumBottomEL']=float(zcylinder(mat,np.array(centers['M']),28.,D[i][1]));data['mainDrumUpperBandBottomEL']=float(zcylinder(mat,np.array(centers['M']),28.,D[i][2]));
        data['mainChakraTopEL']=float(zpoint(mat,centers['M'],q['top']['M']))
        data['source']=q['id'];result.append(data)
    return result

def verify_top():
    scale = data["top"]["metresPerPixel"]
    for scene in data["top"]["scenes"]:
        left, right = np.array(scene["left"]), np.array(scene["right"])
        vector = right-left
        pix = np.linalg.norm(vector)
        ex, ey = vector / pix
        center = (left+right)/2
        def xy(point):
            dx, dy = np.array(point)-center
            return scale*np.array([dx*ex+dy*ey, dx*ey-dy*ex])
        np.testing.assert_allclose(pix*scale, scene["baseline"], atol=1e-6)
        np.testing.assert_allclose(xy(scene["main"]), scene["mainXY"], atol=1e-6)
        np.testing.assert_allclose([xy(point) for point in scene["towers"]], scene["towerXY"], atol=1e-6)

def main():
    parser=argparse.ArgumentParser()
    parser.add_argument("--refit",action="store_true")
    args=parser.parse_args()
    verify_top()
    for name, params in (("fit1",base),("fit2",fit)):
        rms=float(np.sqrt(np.mean(np.array(errors(params))**2)))
        np.testing.assert_allclose(rms,persp[name]["weightedRms"],atol=1e-5)
        print(name, "weighted RMS",rms, "(not a convergence proof)")
        expected=persp["observations"]["model1" if name=="fit1" else "model2"]
        actual=collect(params)
        for before,after in zip(expected,actual):
            assert before["source"] == after["source"]
            for key,value in before.items():
                if key!="source":
                    np.testing.assert_allclose(value,after[key],atol=1e-4)
    for frame in persp["extraFrames"]:
        mat=setup(frame["camera"])
        index=0 if frame["sideName"]=="W" else 1
        center=(-60.5 if index==0 else 60.5,0)
        z=zring(mat,center,13.9,frame["side"])
        np.testing.assert_allclose(z,frame["sideRingEL"],atol=1e-3)
        print(frame["id"],"held-out side EL",z)
    if args.refit:
        result=least_squares(errors,fit,bounds=(lo,hi),loss="soft_l1",f_scale=2,max_nfev=180)
        print("refit (diagnostic only):",json.dumps({"converged":bool(result.success),"values":result.x.tolist(),"weightedRms":float(np.sqrt(np.mean(result.fun**2)))}))
    print("PASS: 4 satellite scenes and both fits replay, held-out sides reproduced; accuracy target not established.")

if __name__=="__main__":
    main()

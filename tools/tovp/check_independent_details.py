#!/usr/bin/env python3
"""Recompute approximations in independent-details.json; no image fetch or fitting."""
import argparse,itertools,json,math
from pathlib import Path
import numpy as np
ROOT=Path(__file__).resolve().parents[2]
def setup(cam):
 az,d,h,f,pitch,px,py,roll=cam
 pos=np.array([d*np.sin(az),-d*np.cos(az),h]);right=np.array([np.cos(az),np.sin(az),0]);up=np.array([-np.sin(az)*np.sin(pitch),np.cos(az)*np.sin(pitch),np.cos(pitch)])
 forward=np.cross(up,right);K=np.array([[f*np.cos(roll),-f*np.sin(roll),px],[f*np.sin(roll),f*np.cos(roll),py],[0,0,1.]])
 M=K@np.array([right,-up,forward]);return pos,M
def proj(cam,pt):
 pos,M=setup(cam);v=M@(np.array(pt)-pos);return v[:2]/v[2]
def intersect(cam,u,v,R,H,z0,upper):
 pos,M=setup(cam);dr=np.linalg.solve(M,np.array([u,v,1.]))
 k=H/(R*R-upper*upper);a=k*np.dot(dr[:2],dr[:2]);b=2*k*np.dot(pos[:2],dr[:2])+dr[2];cc=k*np.dot(pos[:2],pos[:2])+pos[2]-z0-k*R*R
 roots=np.roots([a,b,cc]);ps=[pos+x.real*dr for x in roots if abs(x.imag)<1e-7 and x.real>0 and z0<=pos[2]+x.real*dr[2]<=z0+H]
 return min(ps,key=lambda x:np.linalg.norm(x-pos)) if ps else None
def measure(cam,y,l,r,D):
 a,b=[intersect(cam,x,y,D["main.diameter"]/2,D["main.rise"],D["el.ring"],D["photo.mainShell.upperDiameter"]/2) for x in (l,r)]
 if a is None or b is None:return None
 aa,bb=math.atan2(a[1],a[0]),math.atan2(b[1],b[0]);delta=abs((aa-bb+math.pi)%(2*math.pi)-math.pi)
 radius=(np.linalg.norm(a[:2])+np.linalg.norm(b[:2]))/2
 return dict(approxEL=float((a[2]+b[2])/2),arcWidthM=float(radius*delta),spanDeg=math.degrees(delta),phaseDeg=math.degrees((aa+bb)/2))
def run():
 p=json.loads((ROOT/"docs/tovp-model/photogrammetry.json").read_text())["perspective"]
 D={x["id"]:x["m"] for x in json.loads((ROOT/"docs/tovp-model/dimensions.json").read_text())["dimensions"]}
 S=json.loads((ROOT/"docs/tovp-model/independent-details.json").read_text())
 cams={v["source"]:v["camera"] for v in p["rcpCameraRefinement"]["views"]}
 rib=[]
 for group,key,e in [("front","ilove",2),("east","PSE",1)]:
  for q in S["mainRibs"][group]:
   l,r=q["x"];y=q["y"];nom=measure(cams[key],y,l,r,D);low=measure(cams[key],y,l+e,r-e,D);high=measure(cams[key],y,l-e,r+e,D)
   assert abs(nom["arcWidthM"]-q["width"])<.002
   rib.append(dict(source=key,px=q,edgeErrorPx=e,nominal=nom,pixelOnlyWidthM=[low["arcWidthM"],high["arcWidthM"]]))
 median=float(np.median([q["nominal"]["arcWidthM"] for q in rib]));assert abs(median-S["mainRibs"]["goldSurfaceWidthM"])<.01
 close=[]
 for q in S["mainRibs"]["closeCheck"]:
  l,r=q["central"];c=(l+r)/2;dist=[abs(c-np.mean(k)) for k in q["neighbors"]];ratio=(r-l)/np.mean(dist)
  close.append(dict(y=q["y"],ratioToNeighborDistance=float(ratio),approxAngularSpanDeg=math.degrees(2*math.asin(ratio*math.sin(math.pi/6)/2)),notMetric=True))
 wall=[]
 for a in S["wallAudit"]["points"]:
  pt=np.array(a["meshPoint"]);base=proj(cams["PSE"],pt)
  # The original values in rcp-error-diagnostic.md are rounded ray hits, so
  # reprojection need only agree with reported boundary within 1px.
  assert np.linalg.norm(base-a["modelPx"])<1.0
  rx,ry=a["uncertaintyXY"];sc=[proj(cams["PSE"],pt+np.array([dx*rx,dy*ry,0]))-base for dx,dy in itertools.product((-1,1),repeat=2)]
  delta=[float(min(s[0] for s in sc)),float(max(s[0] for s in sc))]
  assert max(abs(x-y) for x,y in zip(delta,a["projectedDxRange"]))<.005
  wall.append(dict(label=a["label"],family=a["family"],projectedPx=base.tolist(),dxRangePx=delta,oldObservation=a["px"],stillUnresolved=True))
 return dict(ribMetricApprox=rib,ribMedianM=median,closeAngularCheck=close,wallSensitivity=wall,reproduction="No camera or parameter adjustment; does not meet as-built accuracy.")
if __name__=="__main__":
 a=argparse.ArgumentParser();a.add_argument("--out",required=True);args=a.parse_args()
 res=run();Path(args.out).write_text(json.dumps(res,indent=2)+"\n")
 print("11 rib widths; 3 close angular checks; 3 body sensitivity bounds; no fitting.")

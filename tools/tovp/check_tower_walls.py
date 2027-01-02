#!/usr/bin/env python3
"""Independent side-wall audit. Read-only. No geometry/camera/point fitting or images.
Run from project: python3 tools/tovp/check_tower_walls.py --out /tmp/tower-wall-audit.json
Measurements are from the verified image bytes described in tower-wall-audit.md.
"""
import argparse,itertools,json
from pathlib import Path
import numpy as np
ROOT=Path(__file__).resolve().parents[2]
OBS=[
 ("3","ilove",(1,-1),[(681,670),(680,780)],3,"front face right corner beside wall return"),
 ("3","PSE",(1,-1),[(558,304),(558,332)],4,"conditional pink vertical at the wall turn; scaffolding/blur"),
 ("2","PWest",(-1,1),[(210,323),(211,373)],3,"between the two decorated faces"),
 ("2","wiki",(-1,1),[(1601,620),(1593,720)],4,"right edge of rear straight face adjoining shadow; partly occluded"),
 ("0","PWest",(-1,1),[(378,334),(378,383)],3,"outer tower turn between two decorated faces"),
 ("0","wiki",(-1,1),[(1679,615),(1673,680)],4,"far outer edge beside scaffolding; conditional"),
 ("5","ilove",(1,-1),[(1275,665),(1273,775)],3,"right edge of front panel wall; adjoining wing"),
]
# Fig.6, printed p47, x coordinates; all edge selections ±2 px unless noted.
# Independent sectional-elevation projection, not floor plan or as-built survey.
FIG6=[
 ("left-inner","eave",858,910),("right-inner","eave",1088,1141),
 ("left-inner","hall",862,903),("right-inner","hall",1096,1137),
 ("left-outer","eave",725,756),("right-outer","eave",1238,1273),
 ("left-outer","hall",730,753),("right-outer","hall",1242,1268),
]
# Openings are not identified with the final 7m jali itself; this is only a what-if.
# One horizontal scanline y, approximate same facade plane, no camera model.
PANELS=[
 ("3","ilove",700,(548,681),(576,661),4,3),
 ("5","ilove",700,(1154,1275),(1175,1255),3,2),
 ("7","ilove",700,(1431,1510),(1447,1495),4,2),
]
def setup(cam):
 az,d,h,f,pitch,px,py,roll=cam
 pos=np.array([d*np.sin(az),-d*np.cos(az),h])
 right=np.array([np.cos(az),np.sin(az),0])
 up=np.array([-np.sin(az)*np.sin(pitch),np.cos(az)*np.sin(pitch),np.cos(pitch)])
 forward=np.cross(up,right)
 K=np.array([[f*np.cos(roll),-f*np.sin(roll),px],[f*np.sin(roll),f*np.cos(roll),py],[0,0,1.]])
 M=K@np.array([right,-up,forward]);return np.c_[M,-M@pos]
def proj(mat,pt):
 v=mat@np.array([*pt,1]);return v[:2]/v[2]
def crossing(mat,x,y,v):
 a=proj(mat,[x,y,0]);b=proj(mat,[x,y,40]);return float(a[0]+(v-a[1])*(b[0]-a[0])/(b[1]-a[1]))
def plane(mat,u,v):
 ray=np.linalg.solve(mat[:,:3],np.array([u,v,1.]));n=np.array([ray[1],-ray[0]])/np.linalg.norm(ray[:2])
 pos=-np.linalg.solve(mat[:,:3],mat[:,3]);return n,float(n@pos[:2])
def nominal(D,order,idx,corner):
 id=order[int(idx)];inner=id.startswith("inner");sx=-1 if "-west-" in id else 1;sy=1 if id.endswith("rear") else -1
 offset=D["rcp.innerTowerOffset" if inner else "rcp.wingTowerOffset"];w=D["rcp.innerTowerWall" if inner else "rcp.wingTowerWall"]
 x=sx*(offset+(0 if inner else D["rcp.centerToWing"]));y=sy*offset
 return np.array([x,y])+np.array(corner)*w/2,w
def evaluate(D,order,cams):
 rows=[]
 for idx,source,corner,points,err,note in OBS:
  pt,w=nominal(D,order,idx,corner);mat=setup(cams[source]);u,v=np.mean(points,axis=0)
  n,b=plane(mat,u,v);pred=[crossing(mat,*pt,p[1]) for p in points]
  # Absolute discrepancy of the RCP corner from vertical sight plane, sign is conventional.
  bmin,bmax=sorted([plane(mat,u-err,v)[1],plane(mat,u+err,v)[1]])
  rows.append(dict(tower=idx,source=source,corner=corner,nominal=pt.tolist(),observations=points,
      pixelUncertainty=err,note=note,predictedX=pred,observedMinusPredicted=[p[0]-x for p,x in zip(points,pred)],
      normal=n.tolist(),b=b,crossTrackM=float(b-n@pt),planeOffsetPixelOnly=[bmin,bmax]))
 pairs={}
 for idx in ["3","2","0"]:
  a,b=[r for r in rows if r["tower"]==idx];N=np.array([a["normal"],b["normal"]]);B=np.array([a["b"],b["b"]]);loc=np.linalg.solve(N,B)
  var=[]
  for da,db in itertools.product([-1,1],repeat=2):
   Ns=[];Bs=[]
   for r,sign in [(a,da),(b,db)]:
    u,v=np.mean(r["observations"],axis=0);n,bb=plane(setup(cams[r["source"]]),u+sign*r["pixelUncertainty"],v);Ns.append(n);Bs.append(bb)
   var.append(np.linalg.solve(Ns,Bs))
  pt,w=nominal(D,order,idx,a["corner"]);centre=loc-np.array(a["corner"])*w/2
  pairs[idx]=dict(angleDeg=float(np.degrees(np.arccos(np.clip(abs(np.dot(N[0],N[1])),-1,1)))),
      conditionalCorner=loc.tolist(),deltaFromRCP=(loc-pt).tolist(),pixelOnlyMin=np.min(var,0).tolist(),pixelOnlyMax=np.max(var,0).tolist(),
      conditionalCentreIfWidthFixed=centre.tolist())
 return dict(rows=rows,pairs=pairs)
def run(cal,d):
 D={r["id"]:r["m"] for r in d["dimensions"]};p=cal["perspective"]
 cameras={k:{v["source"]:v[key] for v in p["rcpCameraRefinement"]["views"]} for k,key in [("rcp","camera"),("beforeRCPRefit","initialCamera")]}
 results={k:evaluate(D,p["towerOrder"],cams) for k,cams in cameras.items()}
 s=180/54.9;sl=176/54.9;sh=184/54.9
 fig=[dict(tower=t,feature=f,leftPx=l,rightPx=r,widthM=(r-l)/s,pixelOnlyWidthM=[(r-l-4)/sh,(r-l+4)/sl]) for t,f,l,r in FIG6]
 panel=[]
 for idx,source,y,wall,opening,we,pe in PANELS:
  a=wall[1]-wall[0];b=opening[1]-opening[0]
  panel.append(dict(tower=idx,source=source,y=y,wallX=wall,openingX=opening,edgeUncertaintyPx=[we,pe],
                    widthIfOpening7M=7*a/b,pixelOnlyWidthIfOpening7M=[7*(a-2*we)/(b+2*pe),7*(a+2*we)/(b-2*pe)]))
 sat={s["id"]:{i:(np.array(s["towerXY"][int(i)])-np.array(s["mainXY"])).tolist() for i in ["3","2","0"]} for s in cal["top"]["scenes"]}
 # Sanity: any projected point lies on its recovered vertical plane at the same x/y.
 mat=setup(cameras["rcp"]["PSE"]);pt=np.array([-28.6,-41.4,20.]);n,b=plane(mat,*proj(mat,pt));assert abs(n@pt[:2]-b)<1e-9
 assert len(results["rcp"]["rows"])==7 and all(len(z["pairs"])==3 for z in results.values())
 return dict(method="Frozen camera, plane from observation midpoint and world vertical; not fit. Pixel intervals do not include projection uncertainty. No inferred tower geometry adopted.",
     cameraAudits=results,engineeringFigure={"source":"https://online.fliphtml5.com/gsfeu/dhep/files/large/47.webp?1586010498","mainDiameterPx":180,"mainDiameterM":54.9,"horizontalScalePxM":s,"rows":fig},
     panelConditional=panel,satelliteRoofCentresRelativeToMain=sat)
if __name__=="__main__":
 q=argparse.ArgumentParser();q.add_argument("--out",required=True);q.add_argument("--repo",type=Path,default=ROOT);a=q.parse_args()
 c=json.loads((a.repo/"docs/tovp-model/photogrammetry.json").read_text());d=json.loads((a.repo/"docs/tovp-model/dimensions.json").read_text())
 result=run(c,d);Path(a.out).write_text(json.dumps(result,indent=2,ensure_ascii=False)+"\n")
 print("7 independent corner lines, 3 conditional intersections for each of two frozen camera sets; 8 section measurements; 3 conditional recess ratios. Geometry unchanged.")

#!/usr/bin/env python3
"""Refit cameras only for RCP rough plan. All shell upper rings, all dome, kalasha,
chakra and tower tips stay out of calibration; point samples for independent
contour distances in check_rough.py unchanged. Uses previously recorded ring
arcs and newly hand-marked eave arcs from the same four images, no photo fetching.
"""
import json,math,argparse
from pathlib import Path
import numpy as np
from scipy.optimize import least_squares
ROOT=Path(__file__).resolve().parents[2]
D={r["id"]:r["m"] for r in json.loads((ROOT/"docs/tovp-model/dimensions.json").read_text())["dimensions"]}
path=ROOT/"docs/tovp-model/photogrammetry.json";cal=json.loads(path.read_text());P=cal["perspective"]
EAVES={
"wiki":{
"7":[[639,580],[666,578],[700,580],[730,584],[749,590]],
"6":[[772,622],[799,621],[823,623],[845,622]],
"4":[[1114,568],[1147,564],[1180,566],[1211,572],[1232,579]],
"2":[[1494,538],[1520,536],[1545,537],[1575,539],[1598,544]],
"0":[[1600,548],[1620,549],[1645,551],[1671,553],[1690,556]]},
"ilove":{
"1":[[264,570],[285,566],[319,566],[345,567],[361,572]],
"3":[[548,551],[575,549],[625,548],[670,549],[699,554]],
"5":[[1110,551],[1143,546],[1190,548],[1240,549],[1287,555]],
"7":[[1401,573],[1428,569],[1457,570],[1483,570],[1514,574]]},
"PSE":{
"3":[[553,278],[564,276],[577,276],[590,279]],
"5":[[603,292],[617,289],[632,289],[644,293]],
"4":[[749,290],[760,287],[774,287],[783,290]],
"7":[[687,316],[700,316],[713,318],[721,319]],
"6":[[776,319],[787,317],[799,319],[806,321]]},
"PWest":{
"6":[[76,282],[90,279],[104,280],[119,281],[132,283]],
"2":[[185,249],[202,247],[220,248],[241,249],[253,251]],
"0":[[344,270],[359,268],[375,270],[395,272],[409,274]],
"3":[[436,271],[450,267],[465,268],[482,272],[496,274]],
"1":[[487,280],[505,277],[529,278],[546,280],[559,282]]}}
def setup(cam):
    az,d,h,f,pitch,px,py,roll=cam
    pos=np.array([d*np.sin(az),-d*np.cos(az),h]);right=np.array([np.cos(az),np.sin(az),0]);up=np.array([-np.sin(az)*np.sin(pitch),np.cos(az)*np.sin(pitch),np.cos(pitch)])
    forward=np.cross(up,right)
    K=np.array([[f*np.cos(roll),-f*np.sin(roll),px],[f*np.sin(roll),f*np.cos(roll),py],[0,0,1.]])
    M=K@np.array([right,-up,forward]);return np.c_[M,-M@pos]
def proj(mat,pt):
    v=mat@np.array([*pt,1]);return v[:2]/v[2]
def dist(mat,c,a,b,points):
    x,y,z=c;H=np.column_stack([mat[:,0],mat[:,1],mat[:,2]*z+mat[:,3]])
    inv=np.linalg.inv(H);Q=inv.T@np.array([[1/a**2,0,-x/a**2],[0,1/b**2,-y/b**2],[-x/a**2,-y/b**2,x*x/a**2+y*y/b**2-1]])@inv
    obs=np.c_[points,np.ones(len(points))];g=2*obs@Q
    return np.sum(obs*(obs@Q),axis=1)/np.maximum(np.linalg.norm(g[:,:2],axis=1),1e-9)
ring={"M":(0,0,D["el.ring"]),"E":(D["rcp.centerToWing"],0,D["photo.east.ringEL"]),"W":(-D["rcp.centerToWing"],0,D["photo.west.ringEL"])}
def tower(idx):
    id=P["towerOrder"][idx];sx=-1 if "-west-" in id else 1;sy=1 if id.endswith("rear") else -1
    inner=id.startswith("inner");g="inner" if inner else "outer"
    x=sx*(D["rcp.innerTowerOffset"] if inner else D["rcp.centerToWing"]+D["rcp.wingTowerOffset"])
    y=sy*(D["rcp.innerTowerOffset"] if inner else D["rcp.wingTowerOffset"])
    return (x,y,D["photo."+g+"Chhatri.eaveEL"]),D["photo.chhatri."+g+".roofWidth"]/2,D["photo.chhatri."+g+".roofDepth"]/2
old={r["source"]:r["camera"] for r in P["roughCameraRefinement"]["views"]}
def fit_one(q):
    id=q["id"];w,h=q["wh"];base=np.array(old[id]);rings=q.get("rings") or {"M":q["ring"],q["sideName"]:q["side"]};horizon=q.get("hor",q.get("horizon"))
    tol=q.get("tol",3)
    # Visible eave is approximate: roof edge is not architecturally a perfect ellipse.
    eaves=EAVES[id];eaveSigma=8 if w>=1800 else 4
    lo=np.array([q["az"]-.8,80,D["rcp.groundELHypothesis"]-3,w*.25,-.8,-w*.15,-h*.15,-.10])
    hi=np.array([q["az"]+.8,4500,180,w*5,.8,w*1.15,h*1.15,.10])
    def fun(c,details=False):
        mat=setup(c);parts={}
        for k,pts in rings.items():
            rr=D[{"M":"main","W":"west","E":"east"}[k]+".diameter"]/2
            parts["ring-"+k]=dist(mat,ring[k],rr,rr,pts)
        for k,pts in eaves.items():
            cc,a,b=tower(int(k));parts["eave-"+k]=dist(mat,cc,a,b,pts)
        if details:return parts
        out=[]
        for name,v in parts.items():out.extend(v/(tol if name.startswith("ring") else eaveSigma))
        # Weak priors reflect previous photo pose and uncertain horizon/EXIF crop,
        # not any height of a held-out vertex; explicit weights in camera audit.
        out.extend([(c[6]-c[3]*np.tan(c[4])-horizon)/(18 if w>=1800 else 40),
                    (c[7]-base[7])/.035,(c[5]-base[5])/(w*.12),(c[6]-base[6])/(h*.12),
                    (c[3]-base[3])/max(base[3]*.45,150),(c[2]-base[2])/30,(c[0]-base[0])/.3])
        return np.asarray(out)
    rr=[]
    for scale in (.75,1,1.35):
     for delta in (-.13,0,.13):
      init=base.copy();init[0]+=delta;init[1]*=scale;init[3]*=scale
      init=np.clip(init,lo+1e-6,hi-1e-6)
      res=least_squares(fun,init,bounds=(lo,hi),loss="soft_l1",max_nfev=500)
      rr.append(res)
    best=min(rr,key=lambda x:x.cost);parts=fun(best.x,True);mat=setup(best.x)
    # Independent points: chakra and shell upper boundary centre proxies, not part of least squares.
    hold={}
    g=D["rcp.groundELHypothesis"]
    for k,pt in q["top"].items():
        z=g+D["height.chakra"] if k=="M" else D["photo."+("west" if k=="W" else "east")+".chakraTopEL"]
        hold[k]={"point":pt,"pred":proj(mat,(*ring[k][:2],z)).tolist()}
        if k=="M":hold[k]["alt107"]=proj(mat,(*ring[k][:2],g+D["rcp.mainChakraHeightHypothesis"])).tolist()
    return {"source":id,"camera":best.x.tolist(),"initialCamera":base.tolist(),"cost":float(best.cost),"success":bool(best.success),
       "activeMask":best.active_mask.tolist(),"weightedRmsBefore":float(np.sqrt(np.mean(fun(base)**2))),
       "weightedRmsAfter":float(np.sqrt(np.mean(fun(best.x)**2))),
       "nRing":sum(map(len,rings.values())),"nEave":sum(map(len,eaves.values())),"ringPoints":rings,"eavePoints":eaves,
       "signedResidualPx":{k:v.tolist() for k,v in parts.items()},"chakraHoldout":hold,"horizonPx":horizon,"ringSigmaPx":tol,"eaveSigmaPx":eaveSigma}
if __name__=="__main__":
    p=argparse.ArgumentParser();p.add_argument("--write-registry",action="store_true");args=p.parse_args()
    out=[]
    for q in P["frames"][:2]+P["extraFrames"]:
        result=fit_one(q);print(result["source"],result["weightedRmsBefore"],result["weightedRmsAfter"],result["camera"],flush=True);out.append(result)
    P["rcpCameraRefinement"]={"method":"New RCP plan fixed, structural shells retained. Lower ring and visible eave arcs only, no vertex fit. Signed conic residual approximation; weak pose/horizon priors; best robust cost of nine camera-only starts. See refit_rcp.py.", "views":out}
    if args.write_registry:path.write_text(json.dumps(cal,ensure_ascii=False,indent=2)+"\n")
    print(json.dumps(out))

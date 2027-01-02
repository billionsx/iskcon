#!/usr/bin/env python3
"""Independent CE&CR Fig.6 local profile, and optional fixed-candidate comparison.
No reference picture embedded/downloaded. Coordinates refer to publisher page 47
1386x1800, SHA-256 in report. R, H and all old geometry/poses remain unchanged.
"""
import argparse,json
from pathlib import Path
import numpy as np
from scipy.optimize import minimize_scalar
R,H=27.45,34.0;Q=14.1/(2*R);P0=1.71045
Y=np.array([890,900,910,920,930,940,950],float)
L=np.array([961,950,941,934,927,923,919],float)
X=np.array([1037,1048,1057,1064,1071,1076,1080],float)
rad=(X-L)/2;cx=(X+L)/2
SHOULDER={
"Rear":{(1080,350),(1100,320),(1130,292),(1333,293),(1360,350),(1386,418)},
"Front":{(739,374),(768,316),(798,282),(988,280),(1025,325),(1057,398)},
"East":{(615,260),(625,235),(643,218),(702,228),(718,250)},
"West":{(177,204),(186,175),(210,139),(248,104),(337,146),(365,181)},
"Top":set()}
def calc_section():
    coef=np.polyfit(Y,rad**2,1);r2=np.polyval(coef,Y);rms=float(np.sqrt(np.mean((np.sqrt(r2)-rad)**2)))
    rsq=float(1-np.sum((r2-rad**2)**2)/np.sum((rad**2-np.mean(rad**2))**2))
    def test(width,top,upper):
        sx=width/(2*R);base=top+H*sx;t=(base-Y)/(H*sx);q=upper/(2*R)
        def err(p):return sx*R*np.sqrt(1-(1-q*q)*t**p)-rad
        fit=minimize_scalar(lambda p:np.mean(err(p)**2),bounds=(1,3.3),method="bounded")
        return dict(widthPx=width,assumedTopY=top,assumedBaseY=base,upperDiameterM=upper,bestP=float(fit.x),bestRmsPx=float(np.sqrt(np.mean(err(fit.x)**2))),p1RmsPx=float(np.sqrt(np.mean(err(1)**2))),p1407RmsPx=float(np.sqrt(np.mean(err(1.407)**2))),oldRmsPx=float(np.sqrt(np.mean(err(P0)**2))))
    # Sensitivity test uses conditional isotropic placement (not independently verified vert scale).
    sens=[test(w,y,q) for w in (176,180,184) for y in range(875,883) for q in (9.1,14.1,19.1)]
    nominal=test(180,878,14.1)
    sy=(90**2*(1-Q**2))/(H*coef[0]);sx=180/(2*R)
    return dict(source="https://online.fliphtml5.com/gsfeu/dhep/files/large/47.webp?1586010498",publisher="https://www.cecr.in/march-2020-issue",page="47 Fig.6",sha256="4fc68b09fe61d398f889c60fb6cc44916024c3d7bab5765c2a1c1d6e1a52c7cd",wh=[1386,1800],
       R=R,H=H,rawShoulder=[dict(y=float(y),leftX=float(l),rightX=float(x),radiusPx=float(r),axisPx=float(c)) for y,l,x,r,c in zip(Y,L,X,rad,cx)],
       localFitSquaredRadiusVsY=dict(slopePx=float(coef[0]),interceptPx2=float(coef[1]),rSquared=rsq,radiusRmsPx=rms,impliedR90Y=float((90**2-coef[1])/coef[0]),impliedApexY=float(-coef[1]/coef[0])),
       isotropicNominal=nominal,conditionalSensitivity=sens,pRange=[min(a["bestP"] for a in sens),max(a["bestP"] for a in sens)],
       p1ImpliedVerticalPxPerM=sy,horizontalPxPerM=sx,ratioVerticalToHorizontal=sy/sx,
       candidateP=[1,1.407],note="Illustration lacks labelled EL and does not label external rib vs structural skin. Local near-parabolic relation, not surveyed profile. Candidate comparison independent, no model replacement.")
def compare(paths):
    names=("baseline","parabolic","fig6");reports=[json.loads(Path(p).read_text()) for p in paths]
    base=reports[0];assert all(x["model"]["cameraSet"]=="rcp" for x in reports)
    for x in reports[1:]:
        assert x["model"]["annotationPoints"]==base["model"]["annotationPoints"]
        assert x["model"]["groundEL"]==base["model"]["groundEL"]
        assert x["model"]["boundingBox"]==base["model"]["boundingBox"]
        assert x["model"]["meshes"]==base["model"]["meshes"]==15
    out=[]
    for v in range(5):
        a=[x["views"][v] for x in reports];name=a[0]["name"];pts=[]
        assert all(x["name"]==name and x["heightPx"]==a[0]["heightPx"] and x["tips"]==a[0]["tips"] for x in a)
        for i,p0 in enumerate(a[0]["points"]):
            p=[x["points"][i] for x in a]
            assert all(x["px"]==p0["px"] and x["kind"]==p0["kind"] and x["reason"]==p0["reason"] for x in p)
            pts.append(dict(px=p0["px"],kind=p0["kind"],reason=p0["reason"],
               visibleMainShoulder=tuple(p0["px"]) in SHOULDER[name],
               values={k:{"px":x["d_px"],"pct":x["pct"]} for k,x in zip(names,p)}))
        sh=[p for p in pts if p["visibleMainShoulder"]]
        out.append(dict(view=name,heightPx=a[0]["heightPx"],gate=a[0]["transitionGatePct"],externalN=a[0]["n"],allN=a[0]["allSamples"],
            metrics={k:{m:x[m] for m in ("rmsPct","maxPct","within1pctCount","transitionPass")} for k,x in zip(names,a)},
            shoulderN=len(sh),shoulder={k:{"rmsPct":float(np.sqrt(np.mean([p["values"][k]["pct"]**2 for p in sh]))),"maxPct":max(p["values"][k]["pct"] for p in sh)} for k in names} if sh else {},
            tipsUnchanged=a[0]["tips"],points=pts))
    assert sum(x["externalN"] for x in out)==76 and sum(x["allN"] for x in out)==84
    return dict(cameraSet="rcp",samePoints=True,sameTipProjections=True,originalP=P0,preregisteredP=[1,1.407],views=out)
if __name__=="__main__":
    p=argparse.ArgumentParser();p.add_argument("--out",required=True);p.add_argument("--compare",nargs=3);a=p.parse_args()
    result={"section":calc_section()}
    if a.compare:result["comparison"]=compare(a.compare)
    Path(a.out).write_text(json.dumps(result,indent=2)+"\n")

#!/usr/bin/env python3
"""Compare rough volume renders against manually sampled visible contours.
No source photographs are fetched. Option --photos points to local source images for private overlay inspection.
The SVG contains only own model silhouettes and reference measurement points.
"""
import argparse,json,math,html
from pathlib import Path
import numpy as np
from PIL import Image,ImageDraw
from scipy.ndimage import binary_erosion,distance_transform_edt

root=Path(__file__).resolve().parents[2]
cal=json.loads((root/"docs/tovp-model/photogrammetry.json").read_text())
dims=json.loads((root/"docs/tovp-model/dimensions.json").read_text())
D={r["id"]:r["m"] for r in dims["dimensions"]}
p=cal["perspective"]
frames=p["frames"]
fit=p["fit2"]["values"]
# Manually read points from visible outer forms. Excludes hidden ground outline and later facade.
# These points are NOT the ring/collar points used in the camera fit.
views=[
 dict(name="Rear",source="PRear",local="wiki.jpg",wh=frames[0]["wh"],camera=fit[11:19],sample=[[635,580],[636,642],[648,803],[666,845],[690,549],[820,594],[1080,350],[1100,320],[1130,292],[1333,293],[1360,350],[1386,418],[1178,509],[1547,480],[1645,510],[1680,609],[1684,699]],tip=frames[0]["top"]),
 dict(name="Front",source="PFront",local="ilove.jpg",wh=frames[1]["wh"],camera=fit[19:27],sample=[[257,575],[265,675],[272,770],[322,536],[626,480],[1196,480],[1455,533],[1517,578],[1514,700],[1510,785],[739,374],[768,316],[798,282],[988,280],[1025,325],[1057,398]],tip=frames[1]["top"]),
 dict(name="East",source="PSE",local="surfaces17.jpg",wh=p["extraFrames"][0]["wh"],camera=p["extraFrames"][0]["camera"],sample=[[554,282],[555,336],[574,362],[625,278],[615,260],[625,235],[643,218],[702,228],[718,250],[729,249],[756,290],[766,278],[800,327],[803,360],[786,381]],tip=p["extraFrames"][0]["top"]),
 dict(name="West",source="PWest",local="river.jpg",wh=p["extraFrames"][1]["wh"],camera=p["extraFrames"][1]["camera"],sample=[[75,281],[74,329],[75,365],[103,254],[218,223],[177,204],[186,175],[210,139],[248,104],[337,146],[365,181],[398,188],[445,236],[463,244],[527,250],[556,280],[558,343],[555,376]],tip=p["extraFrames"][1]["top"]),
 dict(name="Top",source="S2025",local="wayback-current.png",wh=[512,256],camera=None,sample=[[66,98],[67,121],[82,171],[88,190],[106,195],[133,49],[154,43],[158,188],[163,212],[185,215],[262,28],[288,19],[293,161],[320,186],[352,47],[375,42],[370,115],[391,135]],tip={})]
# Interior identifiable features are retained but not scored as exterior contour.
# Classification is made from physical visibility/occlusion, not residual magnitudes.
interior={
 "Rear":{5:"near outer-east rear chhatri lies in front of larger side shell",12:"inner-east rear chhatri is inside central drum silhouette"},
 "Front":{4:"inner west front chhatri overlaps rear tower",5:"inner east front chhatri overlaps rear tower"},
 "East":{3:"inner east front chhatri in front of central drum",9:"sample intersects near shell/tower overlap",10:"inner rear chhatri is not external perimeter"},
 "West":{4:"inner east rear chhatri crosses larger shell"},
 "Top":{}
}
def camera_project(c,point):
    az,d,h,f,pitch,px,py,roll=c
    right=np.array([math.cos(az),math.sin(az),0]);up=np.array([-math.sin(az)*math.sin(pitch),math.cos(az)*math.sin(pitch),math.cos(pitch)]);forward=np.cross(up,right)
    v=np.array(point)-np.array([d*math.sin(az),-d*math.cos(az),h]);x=np.dot(v,right);y=-np.dot(v,up);z=np.dot(v,forward)
    return np.array([px+f*(x*math.cos(roll)-y*math.sin(roll))/z,py+f*(x*math.sin(roll)+y*math.cos(roll))/z])
def boundary(mask):
    return mask^binary_erosion(mask)
def path_runs(mask):
    # Horizontal run representation; vector own render only, no photo bytes.
    pieces=[]
    for y,row in enumerate(mask):
        q=np.diff(np.r_[False,row,False].astype(np.int8));starts=np.nonzero(q==1)[0];ends=np.nonzero(q==-1)[0]
        for x,e in zip(starts,ends):pieces.append(f"M{x} {y}h{e-x}v1h-{e-x}z")
    return "".join(pieces)
def round2(x):return round(float(x),2)
def main():
    a=argparse.ArgumentParser();a.add_argument("--renders",required=True);a.add_argument("--photos");a.add_argument("--out",required=True);opts=a.parse_args();renders=Path(opts.renders);out=Path(opts.out);out.mkdir(parents=True,exist_ok=True)
    scene=json.loads((renders/"rough-report.json").read_text());marks=scene["annotationPoints"]
    if scene.get("cameraSet") in ("refined","rcp"):
        ref={q["source"]:q["camera"] for q in p["rcpCameraRefinement" if scene["cameraSet"]=="rcp" else "roughCameraRefinement"]["views"]}
        for v,key in zip(views[:4],["wiki","ilove","PSE","PWest"]):v["camera"]=ref[key]
    mapping={"M":"main_chakra","W":"west_chakra","E":"east_chakra"}
    report=[];svg=['<svg xmlns="http://www.w3.org/2000/svg" width="1600" height="1260" viewBox="0 0 1600 1260"><rect width="1600" height="1260" fill="#111827"/><text x="35" y="45" font-family="sans-serif" font-size="27" fill="white">TOVP · RCP rough volume / measured contour (not exact)</text>']
    for i,v in enumerate(views):
        im=Image.open(renders/(v["name"]+".png")).convert("RGBA");assert list(im.size)==v["wh"]
        mask=np.asarray(im)[:,:,3]>127;bound=boundary(mask);dist=distance_transform_edt(~bound)
        actual=[]
        if v["camera"]:
            c=v["camera"];center=marks["main_chakra"][:2]
            ground=scene.get("groundEL",0);height_px=float(np.linalg.norm(camera_project(c,(*center,ground+D["height.tip"]))-camera_project(c,(*center,ground))))
        else:
            height_px=D["height.tip"]/cal["top"]["metresPerPixel"]
        for x,y in v["sample"]:
            actual.append(float(dist[y,x]))
        exterior=[d for j,d in enumerate(actual) if j not in interior[v["name"]]]
        error={"name":v["name"],"source":v["source"],"heightPx":round2(height_px),"n":len(exterior),"allSamples":len(actual),"allMixedRmsPct":round2(np.sqrt(np.mean(np.array(actual)**2))*100/height_px),"allMixedMaxPct":round2(np.max(actual)*100/height_px),"meanPct":round2(np.mean(exterior)*100/height_px),"rmsPct":round2(np.sqrt(np.mean(np.array(exterior)**2))*100/height_px),"maxPct":round2(np.max(exterior)*100/height_px),"within1pctCount":sum(x<=height_px*.01 for x in exterior),"points":[{"px":pt,"d_px":round2(d),"pct":round2(d*100/height_px),"kind":"interior feature" if j in interior[v["name"]] else "visible approximate perimeter","reason":interior[v["name"]].get(j)} for j,(pt,d) in enumerate(zip(v["sample"],actual))],"tips":[]}
        error["transitionGatePct"]={"Rear":3,"Front":3,"East":5,"West":5}.get(v["name"])
        error["transitionPass"]=None if error["transitionGatePct"] is None else bool(np.max(exterior)*100/height_px<=error["transitionGatePct"])
        if v["camera"]:
            for n,pt in v["tip"].items():
                pred=camera_project(v["camera"],marks[mapping[n]])
                delta=np.linalg.norm(pred-pt)
                tip={"point":n,"observed":pt,"projected":[round2(x) for x in pred],"pct":round2(delta*100/height_px),"withinHalfPct":bool(delta<=height_px*.005)}
                if n=="M" and "main_chakra_alt107" in marks:
                    alt=camera_project(v["camera"],marks["main_chakra_alt107"])
                    tip["alt107Pct"]=round2(np.linalg.norm(alt-pt)*100/height_px)
                error["tips"].append(tip)
        report.append(error)
        # SVG fill from downsampled own alpha: measurement points retain original coordinates.
        w,h=im.size;pw=730;ph=440;sh=min(pw/w,ph/h)
        ox=35+(i%2)*780;oy=88+(i//2)*385
        # Keep panel within row height even for portraitish 16:9
        sh=min(pw/w,300/h)
        svg.append(f'<text x="{ox}" y="{oy}" font-family="sans-serif" font-size="20" fill="white">{v["name"]} · {v["source"]} · RMS {error["rmsPct"]}% / max {error["maxPct"]}% / {error["within1pctCount"]}/{error["n"]} ≤1%</text>')
        sw=max(1,round(w*sh));hh=max(1,round(h*sh));sm=np.asarray(Image.fromarray(mask.astype("uint8")*255).resize((sw,hh),Image.Resampling.NEAREST))>127
        svg.append(f'<g transform="translate({ox},{oy+12})"><rect width="{sw}" height="{hh}" fill="#1f2937"/><path d="{path_runs(sm)}" fill="#9ca3af"/>')
        for j,(pt,dv) in enumerate(zip(v["sample"],actual)):
            x,y=(pt[0]*sw/w,pt[1]*hh/h);col="#a78bfa" if j in interior[v["name"]] else ("#22c55e" if dv<=height_px*.01 else "#fb923c");svg.append(f'<circle cx="{x:.2f}" cy="{y:.2f}" r="2.7" fill="{col}"/>')
        for q in error["tips"]:
            x,y=q["observed"][0]*sw/w,q["observed"][1]*hh/h;xp,yp=q["projected"][0]*sw/w,q["projected"][1]*hh/h
            svg.append(f'<circle cx="{x:.2f}" cy="{y:.2f}" r="3" stroke="#facc15" fill="none"/><path d="M{x:.2f} {y:.2f}L{xp:.2f} {yp:.2f}" stroke="#facc15" stroke-width="1.4"/><circle cx="{xp:.2f}" cy="{yp:.2f}" r="2.4" fill="#facc15"/>')
        svg.append("</g>")
        if opts.photos:
            photo=Image.open(Path(opts.photos)/v["local"]).convert("RGBA");assert photo.size==im.size
            tint=Image.new("RGBA",im.size,(70,170,255,0));tint.putalpha(Image.fromarray((mask*85).astype(np.uint8)))
            overlay=Image.alpha_composite(photo,tint);draw=ImageDraw.Draw(overlay)
            for pt,dv in zip(v["sample"],actual):
                x,y=pt;col="#66ff66" if dv<=height_px*.01 else "#ff9b45";draw.ellipse((x-4,y-4,x+4,y+4),fill=col,outline="black")
            for q in error["tips"]:
                x,y=q["observed"];xp,yp=q["projected"];draw.line((x,y,xp,yp),fill="#ffff00",width=2);draw.ellipse((x-4,y-4,x+4,y+4),outline="#ffff00",width=2)
            overlay.save(out/(v["name"]+"-private.png"))
    svg.append('<text x="35" y="1235" font-size="16" font-family="sans-serif" fill="#d1d5db">Green: ≤1%; orange: &gt;1%; purple: interior feature (excluded); yellow: annotation residual. Gray: RCP rough mass; plan and datum conditional. No finishing. Transition criteria: 3% front/rear, 5% sides; original targets 1%/0.5%.</text></svg>')
    (out/"rough-overlay.svg").write_text("".join(svg))
    (out/"contour-check.json").write_text(json.dumps({"model":scene,"metric":"distance to nearest sampled alpha boundary / projection of 118m height; top 118m/map pixel scale; visible sample points only; no hidden-contour claim","views":report,"passesOriginal":all(r["maxPct"]<=1 and all(t["withinHalfPct"] for t in r["tips"]) for r in report),"passesTransitionFourSides":all(r["transitionPass"] for r in report[:4]),"passes":False},indent=2)+"\n")
    for r in report:print(r["name"],r["n"],r["rmsPct"],r["maxPct"],r["within1pctCount"],r["tips"])
if __name__=="__main__":main()

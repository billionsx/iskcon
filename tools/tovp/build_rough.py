#!/usr/bin/env python3
"""P9, schematic rough volumes only. Run blender -b --python tools/tovp/build_rough.py -- --out /tmp/tovp-rough
No publication and no finishing, printing or exact CAD claims. All model lengths from dimensions.json; proxy forms documented.
"""
import bpy
import math
import json
import argparse
import sys
from pathlib import Path
from mathutils import Matrix, Vector

ROOT = Path(__file__).resolve().parents[2]
DATA = json.loads((ROOT/"docs/tovp-model/dimensions.json").read_text())
CAL = json.loads((ROOT/"docs/tovp-model/photogrammetry.json").read_text())
D = {r["id"]:r for r in DATA["dimensions"]}
def m(id):
    v=D[id]["m"]
    if v is None: raise ValueError("Unresolved measure: "+id)
    return float(v)
def named(obj,name,source_ids,proxy):
    obj.name=name
    obj["source_ids"]=json.dumps(source_ids,ensure_ascii=False)
    obj["rough_proxy"]=proxy
    return obj
def box(name,x0,x1,y0,y1,z0,z1,ids,proxy):
    if min(x1-x0,y1-y0,z1-z0)<=0: raise ValueError("Invalid box")
    bpy.ops.mesh.primitive_cube_add(size=1,location=((x0+x1)/2,(y0+y1)/2,(z0+z1)/2))
    obj=bpy.context.object;obj.dimensions=(x1-x0,y1-y0,z1-z0)
    bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
    return named(obj,name,ids,proxy)
def cylinder(name,center,z0,z1,radius,ids,proxy):
    bpy.ops.mesh.primitive_cylinder_add(vertices=96,radius=radius,depth=z1-z0,location=(*center,(z0+z1)/2))
    return named(bpy.context.object,name,ids,proxy)
def dome(name,x,y,z,r_x,r_y,h,ids,profile,power=2.0,upper_ratio=0.0):
    # Closed parabolic/ellipsoidal volume approximation: structural diameter and rise are preserved.
    n=96;k=32;verts=[];faces=[]
    rings=k+1 if upper_ratio>0 else k
    for i in range(rings):
        t=i/k
        radius=math.sqrt(max(0,1-(1-upper_ratio**2)*t**power))
        for j in range(n):
            a=j*math.tau/n;verts.append((x+r_x*radius*math.cos(a),y+r_y*radius*math.sin(a),z+h*t))
    base=len(verts);verts.append((x,y,z));apex=len(verts);verts.append((x,y,z+h))
    for j in range(n):
        jj=(j+1)%n;faces.append((base,jj,j))
    for i in range(rings-1):
        for j in range(n):
            jj=(j+1)%n;faces.append((i*n+j,i*n+jj,(i+1)*n+jj,(i+1)*n+j))
    for j in range(n):faces.append(((rings-1)*n+j,(rings-1)*n+(j+1)%n,apex))
    mesh=bpy.data.meshes.new(name+"Mesh");mesh.from_pydata(verts,[],faces);mesh.update()
    obj=bpy.data.objects.new(name,mesh);bpy.context.collection.objects.link(obj)
    for p in mesh.polygons:p.use_smooth=len(p.vertices)==4
    return named(obj,name,ids,profile+"; exact profile unknown, no finish")
def tower_data():
    rows=[]
    for id in CAL["perspective"]["towerOrder"]:
        prefix="photo.chhatri."+id
        group="inner" if id.startswith("inner") else "outer"
        w=m("photo.chhatri."+group+".roofWidth"); dep=m("photo.chhatri."+group+".roofDepth")
        signx=-1 if "-west-" in id else 1
        signy=1 if id.endswith("rear") else -1
        if group=="inner":
            x=signx*m("rcp.innerTowerOffset");y=signy*m("rcp.innerTowerOffset");wall=m("rcp.innerTowerWall")
            plan_ids=["rcp.innerTowerOffset","rcp.innerTowerWall"]
        else:
            x=signx*(m("rcp.centerToWing")+m("rcp.wingTowerOffset"));y=signy*m("rcp.wingTowerOffset");wall=m("rcp.wingTowerWall")
            plan_ids=["rcp.centerToWing","rcp.wingTowerOffset","rcp.wingTowerWall"]
        e=m("photo."+group+"Chhatri.eaveEL"); t=m("photo."+group+"Chhatri.tipEL")
        ids=plan_ids+["photo.chhatri."+group+".roofWidth","photo.chhatri."+group+".roofDepth","photo."+group+"Chhatri.eaveEL","photo."+group+"Chhatri.tipEL"]
        rows.append(dict(id=id,group=group,x=x,y=y,w=w,dep=dep,wall=wall,e=e,t=t,ids=ids))
    return rows
def bounds(ts):
    return [min(t["x"]-t["w"]/2 for t in ts),max(t["x"]+t["w"]/2 for t in ts),min(t["y"]-t["dep"]/2 for t in ts),max(t["y"]+t["dep"]/2 for t in ts)]
def union_prisms(name,rects,levels,ids,ground):
    """Exact axis-aligned union of the provisional block envelopes. No overlapping coplanar exterior faces."""
    xs=sorted({v for r in rects for v in r[:2]});ys=sorted({v for r in rects for v in r[2:4]})
    zs=sorted({ground,*levels,*[r[4] for r in rects]})
    nx,ny,nz=len(xs)-1,len(ys)-1,len(zs)-1
    occupied=set()
    for i in range(nx):
        x=(xs[i]+xs[i+1])/2
        for j in range(ny):
            y=(ys[j]+ys[j+1])/2
            for k in range(nz):
                z=(zs[k]+zs[k+1])/2
                if any(r[0]<x<r[1] and r[2]<y<r[3] and z<r[4] for r in rects):occupied.add((i,j,k))
    verts=[];faces=[];mi=[];idx={}
    def v(a,b,c):
        key=(a,b,c)
        if key not in idx:idx[key]=len(verts);verts.append((xs[a],ys[b],zs[c]))
        return idx[key]
    # CCW viewed from outside, each face emitted iff no occupied neighbour.
    for i,j,k in sorted(occupied):
        entries=[
          ((i-1,j,k),[(i,j,k),(i,j,k+1),(i,j+1,k+1),(i,j+1,k)]),
          ((i+1,j,k),[(i+1,j,k),(i+1,j+1,k),(i+1,j+1,k+1),(i+1,j,k+1)]),
          ((i,j-1,k),[(i,j,k),(i+1,j,k),(i+1,j,k+1),(i,j,k+1)]),
          ((i,j+1,k),[(i,j+1,k),(i,j+1,k+1),(i+1,j+1,k+1),(i+1,j+1,k)]),
          ((i,j,k-1),[(i,j,k),(i,j+1,k),(i+1,j+1,k),(i+1,j,k)]),
          ((i,j,k+1),[(i,j,k+1),(i+1,j,k+1),(i+1,j+1,k+1),(i,j+1,k+1)])]
        band=sum(zs[k]>=el for el in levels)
        for neighbor,pts in entries:
            if neighbor not in occupied:
                faces.append([v(*p) for p in pts]);mi.append(band%2 if neighbor[2]==k else 2)
    mesh=bpy.data.meshes.new(name+"Mesh");mesh.from_pydata(verts,[],faces);mesh.update()
    obj=bpy.data.objects.new(name,mesh);bpy.context.collection.objects.link(obj)
    for n,c in [("Level A",.72),("Level B",.61),("Roof / plinth cap",.66)]:
        mat=bpy.data.materials.new(n);mat.diffuse_color=(c,c,c,1);mesh.materials.append(mat)
    for poly,index in zip(mesh.polygons,mi):poly.material_index=index
    return named(obj,name,ids,"Exterior union of roof-envelope prisms; alternating neutral EL bands, no physical joints or detail. No exact footprint.")
def model():
    bpy.ops.object.select_all(action="SELECT");bpy.ops.object.delete(use_global=False)
    scene=bpy.context.scene;scene.unit_settings.system="METRIC";scene.unit_settings.scale_length=1
    ts=tower_data();inside=[t for t in ts if t["group"]=="inner"]
    ground=m("rcp.groundELHypothesis")
    # RCP wall/axis estimates, independent of the roof-width estimates.
    mainHalf=m("rcp.innerTowerOffset")+m("rcp.innerTowerWall")/2
    wingHalf=m("rcp.wingWallWidth")/2;centerToWing=m("rcp.centerToWing")
    base=m("el.temple");centralTop=m("photo.mainDrum.bottomEL");sideTop=m("photo.sideDrum.bottomEL")
    rects=[[-mainHalf,mainHalf,-mainHalf,mainHalf,centralTop]]
    for x in (-centerToWing,centerToWing):
        rects.append([x-wingHalf,x+wingHalf,-wingHalf,wingHalf,sideTop])
    for t in ts:
        x,y,W,z=t["x"],t["y"],t["wall"],t["e"]
        rects.append([x-W/2,x+W/2,y-W/2,y+W/2,z])
    stopIds=("el.utility","el.pujari","el.temple","el.museum1","el.museum2","el.museum3","el.service","el.chhatri")
    levels=sorted(m(x) for x in stopIds)
    ids=list(dict.fromkeys([x for t in ts for x in t["ids"]]+list(stopIds)+["photo.mainDrum.bottomEL","photo.sideDrum.bottomEL","rcp.wingWallWidth","rcp.groundELHypothesis"]))
    mass=union_prisms("Body_Plinth_Levels_TowerEnvelope",rects,levels,ids,ground)
    mass["rectangular_proxies"]=json.dumps(rects)
    # Portico projection + stair platform are plan guides only. Their placement/height are not verified.
    scene["P9_planGuides"]=json.dumps({"porticoFrontY":-mainHalf-m("rcp.frontPorticoProjection"),
        "stairPlatformWidth":m("rcp.stairPlatformWidth"),"stairPlatformDepth":m("rcp.stairPlatformDepth"),
        "note":"No exact portico width or height and no stair elevation. Plan guide only; not drawn as exterior volume."})
    scene["P9_groundEL"]=ground
    for t in ts:
        x,y,W,B,z,apex=t["x"],t["y"],t["w"],t["dep"],t["e"],t["t"]
        dome("Chhatri_"+t["id"],x,y,z,W/2,B/2,apex-z,t["ids"],"ellipsoid proxy")
    baseline=2*m("rcp.centerToWing")
    centers={"main":(0,0),"west":(-baseline/2,0),"east":(baseline/2,0)}
    for p,center in centers.items():
        z=m("el.ring" if p=="main" else "photo."+p+".ringEL")
        start=centralTop if p=="main" else sideTop
        r=m(p+".diameter")/2;h=m(p+".rise")
        ids=[p+".diameter",p+".rise","el.ring" if p=="main" else "photo."+p+".ringEL","rcp.centerToWing","photo.mainDrum.bottomEL" if p=="main" else "photo.sideDrum.bottomEL"]
        cylinder("Drum_"+p,center,start,z,r,ids,"Radius temporarily equal to structural shell radius; drum diameter not yet measured.")
        family="main" if p=="main" else "side"
        upper="photo."+family+"Shell.upperDiameter"
        power=DATA["roughModel"][family+"ShellProfilePower"]
        dome("Shell_"+p,*center,z,r,r,h,ids+[upper,"rcp.centerToWing"],"photo fitted truncated envelope",power,m(upper)/(2*r))
    # These are annotation coordinates, not geometry; kalash and chakras deliberately absent until later PR.
    marks={"main_chakra":(*centers["main"],ground+m("height.chakra")),"lightning":(*centers["main"],ground+m("height.tip")),"main_chakra_alt107":(*centers["main"],ground+m("rcp.mainChakraHeightHypothesis")),"west_chakra":(*centers["west"],m("photo.west.chakraTopEL")),"east_chakra":(*centers["east"],m("photo.east.chakraTopEL"))}
    scene["P9_annotations"]=json.dumps(marks)
    scene["P9_warning"]="SCHEMATIC ROUGH VOLUME. No exact footprint, no calibrated nadir, no decoration, print, or release. RCP plan approx, ground EL=-1.45 conditional on 12m floor; main 113/118m above this hypothetical ground. Alternative 107m annotation only."
    return marks
def camera_perspective(name,params,wh):
    az,d,h,f,pitch,px,py,roll=params
    right=Vector((math.cos(az),math.sin(az),0));up=Vector((-math.sin(az)*math.sin(pitch),math.cos(az)*math.sin(pitch),math.cos(pitch)))
    forward=up.cross(right)
    r=math.cos(roll)*right+math.sin(roll)*up;u=-math.sin(roll)*right+math.cos(roll)*up
    p=Vector((d*math.sin(az),-d*math.cos(az),h))
    cam=bpy.data.cameras.new(name);obj=bpy.data.objects.new(name,cam);bpy.context.collection.objects.link(obj)
    obj.matrix_world=Matrix(((r.x,u.x,-forward.x,p.x),(r.y,u.y,-forward.y,p.y),(r.z,u.z,-forward.z,p.z),(0,0,0,1)))
    cam.type="PERSP";cam.sensor_fit="HORIZONTAL";cam.sensor_width=36;cam.lens=f*36/wh[0];cam.shift_x=(wh[0]/2-px)/wh[0];cam.shift_y=(py-wh[1]/2)/wh[0];cam.clip_end=10000
    return obj
def camera_top():
    s=CAL["top"]["scenes"][0];L=s["left"];R=s["right"];dx=R[0]-L[0];dy=R[1]-L[1];length=math.hypot(dx,dy);ex=dx/length;ey=dy/length;scale=CAL["top"]["metresPerPixel"]
    mid=((L[0]+R[0])/2,(L[1]+R[1])/2);r=Vector((ex,ey,0));u=Vector((-ey,ex,0))
    p=r*((256-mid[0])*scale)+u*((mid[1]-128)*scale)+Vector((0,0,300))
    cam=bpy.data.cameras.new("Top");obj=bpy.data.objects.new("Top",cam);bpy.context.collection.objects.link(obj)
    obj.matrix_world=Matrix(((r.x,u.x,0,p.x),(r.y,u.y,0,p.y),(0,0,1,p.z),(0,0,0,1)))
    cam.type="ORTHO";cam.ortho_scale=512*scale;cam.clip_end=1000
    return obj
def configure():
    scene=bpy.context.scene;scene.render.engine="BLENDER_WORKBENCH"
    scene.display.shading.light="STUDIO";scene.display.shading.color_type="MATERIAL";scene.display.shading.show_shadows=True
    scene.display.shading.show_cavity=True;scene.display.shading.cavity_type="BOTH";scene.render.film_transparent=True
    scene.render.image_settings.file_format="PNG";scene.render.image_settings.color_mode="RGBA";scene.render.resolution_percentage=100
def render_one(camera,wh,out):
    scene=bpy.context.scene;scene.camera=camera;scene.render.resolution_x=wh[0];scene.render.resolution_y=wh[1];scene.render.filepath=str(out);bpy.ops.render.render(write_still=True)
def main():
    args=argparse.ArgumentParser();args.add_argument("--out",required=True);args.add_argument("--no-render",action="store_true");args.add_argument("--camera-set",choices=("prior","refined","rcp"),default="rcp");argv=sys.argv[sys.argv.index("--")+1:] if "--" in sys.argv else [];opts=args.parse_args(argv);out=Path(opts.out).resolve();out.mkdir(parents=True,exist_ok=True)
    marks=model();configure();meshes=[o for o in bpy.context.scene.objects if o.type=="MESH"]
    neutral=bpy.data.materials.new("Neutral rough shell");neutral.diffuse_color=(0.75,0.75,0.75,1)
    for obj in meshes:
        if not obj.data.materials: obj.data.materials.append(neutral)
    assert len([o for o in meshes if o.name.startswith("Shell_")])==3
    assert len([o for o in meshes if o.name.startswith("Chhatri_")])==8
    import bmesh
    closed={}
    for obj in meshes:
        bm=bmesh.new();bm.from_mesh(obj.data);closed[obj.name]=all(e.is_manifold for e in bm.edges);bm.free()
    assert all(closed.values()),closed
    report={"cameraSet":opts.camera_set,"groundEL":bpy.context.scene["P9_groundEL"],"planGuides":json.loads(bpy.context.scene["P9_planGuides"]),"planSource":"RCP20/ARCH2; mirror west; structural shell diameters unchanged","closedPrimitiveMeshes":closed,"meshes":len(meshes),"shells":3,"chhatri":8,"annotationPoints":marks,"notReadyForPrint":True,"boundingBox":{axis:[min((o.matrix_world@Vector(c))[j] for o in meshes for c in o.bound_box),max((o.matrix_world@Vector(c))[j] for o in meshes for c in o.bound_box)] for j,axis in enumerate(("x","y","z"))}}
    # Save only local Blender file; publish neither photos nor large model in repository.
    bpy.ops.wm.save_as_mainfile(filepath=str(out/"tovp-rough.blend"))
    if not opts.no_render:
        p=CAL["perspective"];fit=p["fit2"]["values"];frames=p["frames"];ref={v["source"]:v["camera"] for v in p["roughCameraRefinement"]["views"]};rcp={v["source"]:v["camera"] for v in p.get("rcpCameraRefinement",{}).get("views",[])}
        for i,name in [(0,"Rear"),(1,"Front")]:
            wh=frames[i]["wh"];cam=camera_perspective(name,rcp[frames[i]["id"]] if opts.camera_set=="rcp" else ref[frames[i]["id"]] if opts.camera_set=="refined" else fit[11+8*i:19+8*i],wh);render_one(cam,wh,out/(name+".png"))
        for frame,name in zip(p["extraFrames"],["East","West"]):
            cam=camera_perspective(name,rcp[frame["id"]] if opts.camera_set=="rcp" else ref[frame["id"]] if opts.camera_set=="refined" else frame["camera"],frame["wh"]);render_one(cam,frame["wh"],out/(name+".png"))
        cam=camera_top();render_one(cam,[512,256],out/"Top.png")
    (out/"rough-report.json").write_text(json.dumps(report,indent=2)+"\n");print(json.dumps(report))
if __name__=="__main__":main()

#!/usr/bin/env python3
"""P9, independent detail study only. No export for site or printer.
blender -b --python tools/tovp/build_independent_details.py -- --out /tmp/tovp-details
Optional --isolated: parts separate (no unresolved full assembly placement).
The named geometry is deliberately conditional; all source values and unknowns in independent-details.json.
"""
import argparse,json,math,sys
from pathlib import Path
import bpy,bmesh
from mathutils import Vector
ROOT=Path(__file__).resolve().parents[2];sys.path.insert(0,str(Path(__file__).parent))
import build_rough as rough
DATA=json.loads((ROOT/"docs/tovp-model/independent-details.json").read_text())
M=rough.m
def color(name,rgb):
 m=bpy.data.materials.new(name);m.diffuse_color=(*rgb,1);return m
def mesh(name,verts,faces,material,source,closed=True):
 m=bpy.data.meshes.new(name+"Mesh");m.from_pydata(verts,[],faces);m.update()
 o=bpy.data.objects.new(name,m);bpy.context.collection.objects.link(o);m.materials.append(material)
 o["evidence"]=source;o["conditionalStudy"]=True;o["expectedClosed"]=closed
 return o
def guide(name,point,display=.8):
 o=bpy.data.objects.new(name,None);bpy.context.collection.objects.link(o);o.location=point;o.empty_display_type="PLAIN_AXES";o.empty_display_size=display;o.hide_render=True
 return o
def circle_guide(name,center,radius,plane="xz"):
 curve=bpy.data.curves.new(name,"CURVE");curve.dimensions="3D";sp=curve.splines.new("POLY");sp.points.add(95)
 for j,q in enumerate(sp.points):
  a=j*math.tau/96
  q.co=(*((center[0]+radius*math.cos(a),center[1],center[2]+radius*math.sin(a)) if plane=="xz" else (center[0]+radius*math.cos(a),center[1]+radius*math.sin(a),center[2])),1)
 sp.use_cyclic_u=True;o=bpy.data.objects.new(name,curve);bpy.context.collection.objects.link(o);o.hide_render=True;o["referenceOnly"]=True;return o
def shell_surface(blue,gold):
 # Replace only the main shell mesh topology, not shape; material stripe is in the same manifold
 # surface. No fictitious depth; the structural rib width remains unresolved.
 old=bpy.data.objects["Shell_main"];oldname=old.name
 z=M("el.ring");R=M("main.diameter")/2;h=M("main.rise");u=M("photo.mainShell.upperDiameter")/2/R
 assert rough.DATA["roughModel"]["mainShellProfilePower"]==1
 width=DATA["mainRibs"]["goldSurfaceWidthM"];n=DATA["mainRibs"]["count"];phase=math.radians(DATA["mainRibs"]["phaseDeg"])
 nGold,nBlue,nz=4,16,96;N=n*(nGold+nBlue);verts=[];faces=[];indices=[]
 for k in range(nz+1):
  t=k/nz;r=R*math.sqrt(1-(1-u*u)*t);half=width/(2*r)
  assert half<math.pi/n
  for i in range(n):
   a=phase+i*math.tau/n
   angles=[a-half+2*half*j/nGold for j in range(nGold)]
   angles +=[a+half+(math.tau/n-2*half)*j/nBlue for j in range(nBlue)]
   verts.extend((r*math.cos(a1),r*math.sin(a1),z+h*t) for a1 in angles)
 b=len(verts);verts.append((0,0,z));t=len(verts);verts.append((0,0,z+h))
 for j in range(N):
  jj=(j+1)%N;faces.append((b,jj,j));indices.append(0)
 for k in range(nz):
  for j in range(N):
   jj=(j+1)%N;faces.append((k*N+j,k*N+jj,(k+1)*N+jj,(k+1)*N+j));indices.append(int(j%(nGold+nBlue)<nGold))
 for j in range(N):
  faces.append((nz*N+j,nz*N+(j+1)%N,t));indices.append(0)
 bpy.data.objects.remove(old,do_unlink=True)
 o=mesh(oldname,verts,faces,blue,"Gammon p46,49 + approximate gold surface width; see independent-details.json")
 o.data.materials.append(gold)
 for f,idx in zip(o.data.polygons,indices):f.material_index=idx;f.use_smooth=(len(f.vertices)==4)
 o["visibleGoldBands"]=n;o["goldBandNominalM"]=width;o["structuralReliefUnmeasured"]=True
 return o
def lathe(name,profile,center,mat,source,n=192):
 # profile ascending, [z,r]; radius always positive; exact dimensions only as tagged.
 if any(r<=0 for z,r in profile) or any(a[0]>=b[0] for a,b in zip(profile,profile[1:])):raise ValueError("non-monotonic profile")
 x,y=center;verts=[(x+r*math.cos(j*math.tau/n),y+r*math.sin(j*math.tau/n),z) for z,r in profile for j in range(n)]
 faces=[]
 for k in range(len(profile)-1):
  for j in range(n):faces.append((k*n+j,k*n+(j+1)%n,(k+1)*n+(j+1)%n,(k+1)*n+j))
 both=len(verts);verts.extend([(x,y,profile[0][0]),(x,y,profile[-1][0])]);last=(len(profile)-1)*n
 for j in range(n):
  faces.append((both,(j+1)%n,j));faces.append((both+1,last+j,last+(j+1)%n))
 o=mesh(name,verts,faces,mat,source)
 for f in o.data.polygons:f.use_smooth=len(f.vertices)==4
 return o
def annulus(name,center,ro,ri,mat,source,n=128):
 # Plane xz, no invented thickness. Explicitly not a solid or printable component.
 x,y,z=center
 vs=[(x+r*math.cos(a*math.tau/n),y,z+r*math.sin(a*math.tau/n)) for r in (ro,ri) for a in range(n)]
 fs=[(i,(i+1)%n,n+(i+1)%n,n+i) for i in range(n)]
 return mesh(name,vs,fs,mat,source,False)
def spoke(name,center,angle,start,end,w,mat):
 x,y,z=center;d=(math.cos(angle),math.sin(angle));normal=(-d[1],d[0])
 vs=[(x+q*d[0]+s*w*normal[0]/2,y,z+q*d[1]+s*w*normal[1]/2) for q,s in [(start,-1),(end,-1),(end,1),(start,1)]]
 return mesh(name,vs,[(0,1,2,3)],mat,"Photo-derived approximate planar beam; thickness unknown",False)
def chakra(center,diam,metal):
 # Approximate planar ornament, photo ratios, no external flame reconstruction.
 r=diam/2;v=DATA["mainChakra"]["closeMeasurementsPx"];scale=diam/(v["outerEnvelope"][1]-v["outerEnvelope"][0])
 outer=v["outerRingOuterDiameter"]*scale/2;inner=v["outerRingInnerDiameter"]*scale/2
 hubO=v["centreRingOuterDiameter"]*scale/2;hubI=v["centreRingInnerDiameter"]*scale/2
 eyeO=v["smallRingOuterDiameter"]*scale/2;eyeI=v["smallRingInnerDiameter"]*scale/2;eyeCenter=v["smallRingCentreRadius"]*scale;w=v["spokeWidth"]*scale
 annulus("Chakra_Main_ReferenceRing",center,outer,inner,metal,"2018 6m assembly and 2017/2024 7m outer envelope, close photo proportions",192)
 annulus("Chakra_Main_ReferenceHub",center,hubO,hubI,metal,"Close photo ratios")
 for i in range(DATA["mainChakra"]["spokeCountPhoto"]):
  angle=i*math.tau/8;cx=center[0]+eyeCenter*math.cos(angle);cz=center[2]+eyeCenter*math.sin(angle)
  annulus(f"Chakra_Main_Eye_{i+1:02d}",(cx,center[1],cz),eyeO,eyeI,metal,"Close photo loop, no thickness",48)
  spoke(f"Chakra_Main_SpokeIn_{i+1:02d}",center,angle,hubO,eyeCenter-eyeO,w,metal)
  spoke(f"Chakra_Main_SpokeOut_{i+1:02d}",center,angle,eyeCenter+eyeO,inner,w,metal)
 circle_guide("Chakra_Main_OuterEnvelope_7m",center,r)
 # Count-only markers; no inferred flame shapes or phase.
 for i in range(DATA["mainChakra"]["flameCount"]):
  ang=math.pi/2+i*math.tau/9
  p=(center[0]+r*math.cos(ang),center[1],center[2]+r*math.sin(ang));o=guide(f"Chakra_Main_FlameCountOnly_{i+1:02d}",p);o["phaseUnknown"]=True
 return dict(outerEnvelopeM=diam,visibleRingOuterDiameterM=2*outer,hubOuterM=2*hubO,eyeCount=8,flameCountOnly=9)
def construct(isolated=False):
 marks=rough.model();rough.configure()
 blue=color("Study · blue tile color, not calibrated finish",(.06,.38,.50));gold=color("Study · gold appearance, not final PBR",(.78,.47,.08))
 neutral=color("Study · unmeasured masonry",(.7,.7,.69))
 for o in bpy.context.scene.objects:
  if o.type=="MESH" and len(o.data.materials)==0:o.data.materials.append(neutral)
 shell_surface(blue,gold)
 for part in ("west","east"):
  o=bpy.data.objects["Shell_"+part];o.data.materials.clear();o.data.materials.append(blue)
  o["ribCountOnly"]=DATA["sideRibs"]["countEach"];o["ribWidthUnknown"]=True
 # All construction ring IDs recorded, not converted into fake equally-spaced decoration.
 scene=bpy.context.scene
 rings={}
 for part,k in [("main",DATA["structureRings"]["main"]),("west",DATA["structureRings"]["side"]),("east",DATA["structureRings"]["side"])]:
  rings[part]=[f"{part}-ring-{i+1:02d}-segment-{j+1:02d}" for i in range(k["count"]) for j in range(k["segmentsEach"])]
 scene["P9_structureIDs_noEL"]=json.dumps(rings);scene["P9_structureBandELUnknown"]=True
 top=M("el.ring")+M("main.rise");K=DATA["mainKalash"];diam=DATA["mainChakra"]["outerEnvelopeM"];H=K["upperNominalHeightM"];W=K["upperNominalWidthM"]
 discTop=marks["main_chakra"][2]
 # Conditional 113m envelope only; 107m cannot accommodate this 15m+7m interpretation.
 bodyBase=discTop-diam-H;collarH=bodyBase-top
 assert abs(collarH-DATA["conditionalAssembly"]["collarHeight113M"])<1e-9
 profile=[(bodyBase+H*(K["profileYBottom"]-q["y"])/(K["profileYBottom"]-K["profileYTop"]),W/2*(q["x"][1]-q["x"][0])/K["profileMaxWidthPx"]) for q in K["profile"]]
 if isolated:
  profile=[(z-bodyBase,r) for z,r in profile]
  y=0;x=120
  lathe("Kalash_Main_IsolatedStudy",profile,(x,y),gold,"Upper 15m approximate; width from 2 uncalibrated photos; normalized close silhouette, not accepted")
  detail=chakra((x,0,H+diam/2),diam,gold)
 else:
  # Simple collar envelope only, dimension residual not direct measurement.
  # Unmeasured actual profile and supports deliberately absent.
  lathe("Kalash_Collar_ConditionalVolume",[(top,M("photo.mainShell.upperDiameter")/2),(top+collarH*.25,K["wholePublishedWidthM"]/2),(bodyBase,profile[0][1])],(0,0),neutral,"Conditional gross collar envelope 113 interpretation; not source profile")
  lathe("Kalash_Main_ConditionalStudy",profile,(0,0),gold,"Upper 15m approximate; width from 2 uncalibrated photos; normalized close silhouette, not accepted")
  detail=chakra((0,0,discTop-diam/2),diam,gold)
 for part in ("west","east"):
  cx=-M("rcp.centerToWing") if part=="west" else M("rcp.centerToWing")
  dt=DATA["sideChakras"]["diameterM"];z=marks[part+"_chakra"][2]-dt/2
  circle_guide("Chakra_"+part+"_reference_only",(cx,0,z),dt/2)
  o=guide("Kalash_"+part+"_unknown_dimensions",(cx,0,M("photo."+part+".ringEL")+M(part+".rise")))
  o["status"]="No sourced physical dimensions, no reconstruction"
 scene["P9_warning"]="DETAIL STUDY, NOT AS-BUILT, NOT PRINT OR RELEASE. Side geometry uncertain; conditional 113m upper assembly; no false 107 decision, no calibrated ornament depth."
 return marks,rings,detail,collarH
def run():
 ap=argparse.ArgumentParser();ap.add_argument("--out",required=True);ap.add_argument("--isolated",action="store_true");ap.add_argument("--no-render",action="store_true");a=ap.parse_args(sys.argv[sys.argv.index("--")+1:] if "--" in sys.argv else [])
 out=Path(a.out);out.mkdir(parents=True,exist_ok=True);marks,rings,detail,collarH=construct(a.isolated)
 meshes=[o for o in bpy.context.scene.objects if o.type=="MESH"];checks={}
 for o in meshes:
  bm=bmesh.new();bm.from_mesh(o.data);closed=all(e.is_manifold for e in bm.edges);checks[o.name]={"manifoldIndividual":closed,"vertices":len(bm.verts),"faces":len(bm.faces),"finite":all(math.isfinite(v.co[i]) for v in bm.verts for i in range(3))};bm.free()
  assert checks[o.name]["finite"]
  if o.get("expectedClosed",True):assert closed,o.name
 report={"cameraSet":"rcp","groundEL":M("rcp.groundELHypothesis"),"annotationPoints":marks,"study":True,"notReadyForPrint":True,"notReadyForWeb":True,"structuralIDs":{k:len(v) for k,v in rings.items()},"structuralBandEL":None,"sideRibs":12,"mainRibs":12,"mainRibReliefM":None,"sideKalashGeometry":False,"sideChakraReferenceOnly":True,"candidateCollarHeightM":collarH,"chakra":detail,"meshChecks":checks}
 # Five own renders using unchanged cameras and same old contour check.
 if not a.no_render and not a.isolated:
  p=rough.CAL["perspective"];v={r["source"]:r["camera"] for r in p["rcpCameraRefinement"]["views"]}
  for name,s,w in [("Rear","wiki",[2264,1283]),("Front","ilove",[1800,921]),("East","PSE",[1000,563]),("West","PWest",[1000,600])]:
   cam=rough.camera_perspective(name,v[s],w);rough.render_one(cam,w,out/(name+".png"))
  cam=rough.camera_top();rough.render_one(cam,[512,256],out/"Top.png")
 bpy.ops.wm.save_as_mainfile(filepath=str(out/"tovp-independent-details.blend"))
 (out/"rough-report.json").write_text(json.dumps(report,indent=2)+"\n")
 print("P9 detail study:",len(meshes),"meshes;",report["structuralIDs"],"conditional only")
if __name__=="__main__":run()

# Бусины туласи для гирлянды святого имени, каждая выточена в форме мриданги (слово владельца 29.12.2026): один торец шире другого.
# 32 поворота полного круга под одним светом, лист 8×4, прозрачный фон. Широкий торец смотрит против хода нити.
import bpy, math, numpy as np
from mathutils import Matrix
bpy.ops.wm.read_factory_settings(use_empty=True); S=bpy.context.scene
S.render.engine='CYCLES'; S.cycles.device='CPU'; S.cycles.samples=int(__import__('os').environ.get('SPP','96')); S.cycles.use_denoising=False; S.render.film_transparent=True
S.render.resolution_x=2048; S.render.resolution_y=1024; S.view_settings.view_transform='Standard'
def rev(name,prof,mat,n=72):
    V=[];F=[]
    for x,r in prof:
        for i in range(n): a=2*math.pi*i/n; V.append((x,r*math.cos(a),r*math.sin(a)))
    for j in range(len(prof)-1):
        for i in range(n): F.append((j*n+i,j*n+(i+1)%n,(j+1)*n+(i+1)%n,(j+1)*n+i))
    m=bpy.data.meshes.new(name); m.from_pydata(V,[],F); m.materials.append(mat); [setattr(p,'use_smooth',True) for p in m.polygons]; return m
def wood():
    M=bpy.data.materials.new('tulasi'); M.use_nodes=True; t=M.node_tree; N=t.nodes; L=t.links; p=N['Principled BSDF']
    tc=N.new('ShaderNodeTexCoord'); oi=N.new('ShaderNodeObjectInfo'); ad=N.new('ShaderNodeVectorMath'); L.new(tc.outputs['Object'],ad.inputs[0]); mu=N.new('ShaderNodeMath'); mu.operation='MULTIPLY'; mu.inputs[1].default_value=37.; L.new(oi.outputs['Random'],mu.inputs[0]); L.new(mu.outputs[0],ad.inputs[1])
    mp=N.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value=(1.1,7.5,7.5); L.new(ad.outputs[0],mp.inputs[0])
    n1=N.new('ShaderNodeTexNoise'); n1.inputs['Scale'].default_value=1.6; n1.inputs['Detail'].default_value=9; n1.inputs['Distortion'].default_value=.7; L.new(mp.outputs[0],n1.inputs[0])
    r=N.new('ShaderNodeValToRGB'); e=r.color_ramp.elements; e[0].position=.33; e[0].color=(.20,.075,.022,1); e[1].position=.68; e[1].color=(.80,.46,.20,1); x=e.new(.5); x.color=(.56,.27,.095,1); L.new(n1.outputs['Fac'],r.inputs[0]); L.new(r.outputs[0],p.inputs['Base Color'])
    b=N.new('ShaderNodeBump'); b.inputs['Strength'].default_value=.22; b.inputs['Distance'].default_value=.05; L.new(n1.outputs['Fac'],b.inputs['Height']); L.new(b.outputs[0],p.inputs['Normal'])
    p.inputs['Roughness'].default_value=.36; p.inputs['Specular IOR Level'].default_value=.55; p.inputs['Subsurface Weight'].default_value=.06; p.inputs['Coat Weight'].default_value=.25; p.inputs['Coat Roughness'].default_value=.18; return M
def cord():
    M=bpy.data.materials.new('cord'); M.use_nodes=True; p=M.node_tree.nodes['Principled BSDF']; p.inputs['Base Color'].default_value=(.86,.66,.38,1); p.inputs['Roughness'].default_value=.8; return M
W,C=wood(),cord()
# мриданга: широкий торец, живот ближе к нему, долгое сужение к малому торцу; у торцов точёный поясок
L=.56; K=[(-1,.232),(-.93,.262),(-.62,.350),(-.30,.380),(.05,.345),(.45,.258),(.80,.182),(.94,.158),(1,.146)]
def belly(u):
    for (a,p),(c,q) in zip(K,K[1:]):
        if u<=c: break
    i=K.index((a,p)); m0=(K[i+1][1]-K[max(i-1,0)][1])/(K[i+1][0]-K[max(i-1,0)][0]); j=min(i+2,len(K)-1); m1=(K[j][1]-K[i][1])/(K[j][0]-K[i][0]); d=c-a; t=(u-a)/d
    return (2*t**3-3*t*t+1)*p+(t**3-2*t*t+t)*d*m0+(-2*t**3+3*t*t)*q+(t**3-t*t)*d*m1
def groove(u,at,w,k): return k*math.exp(-((u-at)/w)**2)
prof=[]
for i in range(141):
    u=-1+2*i/140; prof.append((u*L, belly(u)-groove(u,-.80,.028,.020)-groove(u,.80,.028,.014)))
x0,r0=prof[0]; x1,r1=prof[-1]
prof=[(x0+.10,.04),(x0+.03,.05),(x0+.018,.07),(x0+.012,r0*.70),(x0-.004,r0*.80),(x0-.010,r0*.93)]+prof+[(x1+.010,r1*.93),(x1+.004,r1*.80),(x1-.012,r1*.66),(x1-.03,.05),(x1-.10,.04)]
bead=rev('bead',prof,W); knot=rev('knot',[(-.060,.0),(-.056,.04),(-.036,.076),(0,.092),(.036,.076),(.056,.04),(.060,.0)],C,32); thr=rev('thr',[(-.70,.026),(.70,.026)],C,16)
for k in range(32):
    cx,cy=(k%8-3.5)*1.6,(1.5-k//8)*1.6; ang=2*math.pi*k/32; R=Matrix.Translation((cx,cy,0))@Matrix.Rotation(-ang,4,'Z')      # на листе угол растёт вниз, как на холсте
    for me,M in ((bead,Matrix.Rotation(k*2.1,4,'X')),(knot,Matrix.Translation((.628,0,0))),(knot,Matrix.Translation((-.628,0,0))),(thr,Matrix.Identity(4))):
        o=bpy.data.objects.new(me.name,me); o.matrix_world=R@M; S.collection.objects.link(o)
def area(loc,size,e,col):
    l=bpy.data.lights.new('a','AREA'); l.energy=e; l.size=size; l.color=col; o=bpy.data.objects.new('a',l); o.location=loc; o.rotation_euler=(-o.location).to_track_quat('-Z','Y').to_euler(); S.collection.objects.link(o)
def sun(d,e,col,a):
    from mathutils import Vector
    l=bpy.data.lights.new('s','SUN'); l.energy=e; l.color=col; l.angle=a; o=bpy.data.objects.new('s',l); o.rotation_euler=(-Vector(d)).to_track_quat('-Z','Y').to_euler(); S.collection.objects.link(o)
sun((-.55,.85,.75),4.2,(1,.88,.70),.35); sun((.8,-.35,.25),1.1,(1,.55,.25),.8)
w=bpy.data.worlds.new('w'); S.world=w; w.use_nodes=True; w.node_tree.nodes['Background'].inputs[0].default_value=(.35,.28,.22,1); w.node_tree.nodes['Background'].inputs[1].default_value=.25
c=bpy.data.cameras.new('c'); c.type='ORTHO'; c.ortho_scale=12.8; o=bpy.data.objects.new('c',c); o.location=(0,0,10); S.collection.objects.link(o); S.camera=o
S.render.image_settings.file_format='PNG'; S.render.image_settings.color_mode='RGBA'; S.render.filepath=__import__('os').environ.get('OUT','mala.png'); bpy.ops.render.render(write_still=True)

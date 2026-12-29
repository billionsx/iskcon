# Голока Дхама: тысячелепестковый лотос (Брахма-самхита 5.2), в его сердцевине цветущие рощи и река (5.29, 5.56).
import bpy, math, random, sys, numpy as np
from mathutils import Matrix, Vector, Euler
A=dict(x.split('=') for x in sys.argv[sys.argv.index('--')+1:]) if '--' in sys.argv else {}
W=int(A.get('w',1280)); H=int(A.get('h',720)); SPP=int(A.get('spp',48)); T=float(A.get('t',0.5)); OUT=A.get('out','/home/user/r3/g.png')
bpy.ops.wm.read_factory_settings(use_empty=True); S=bpy.context.scene; R=random.Random(1486); PX,PY=0.27,0.47
def lerp(a,b,k): return a+(b-a)*k
def sm(x,a,b): x=max(0,min(1,(x-a)/(b-a))); return x*x*(3-2*x)
def mat(name): m=bpy.data.materials.new(name); m.use_nodes=True; n=m.node_tree; n.nodes.clear(); return m,n.nodes,n.links
def ramp(N,stops):
    r=N.new('ShaderNodeValToRGB'); e=r.color_ramp.elements
    while len(e)>1: e.remove(e[-1])
    e[0].position=stops[0][0]; e[0].color=(*stops[0][1],1)
    for p,c in stops[1:]: x=e.new(p); x.color=(*c,1)
    return r
# ── лепесток
def petal(seed,nu=18,nv=34):
    r=random.Random(seed); V=[];F=[];UV=[]
    wav=r.uniform(0.6,1.4); ph=r.uniform(0,6); tw=r.uniform(-0.06,0.06); wd=r.uniform(0.9,1.1)
    for j in range(nv+1):
        q=j/nv; v=0.986*(1-(1-q)**1.6); w=0.30*wd*(math.sin(math.pi*min(1,v**0.78))**0.72)*(1-0.15*v) ; w=max(w,0.045*(1-v))*(1-0.62*sm(q,0.86,1.0)**2); tip=v**5*0.05
        for i in range(nu+1):
            u=i/nu*2-1; x=w*u; cup=0.52*(1-0.45*v)*(1-sm(q,0.72,0.97)); z=cup*w*u*u*1.5
            y=v; bend=0.20*math.sin(math.pi*v*0.9)+0.12*v**3
            z+= -bend*0.55+0.22*v*v+0.012*math.sin(v*9*wav+ph)*abs(u)**2+tip; x+=tw*v*v+0.01*math.sin(v*7+ph)*u
            z+=0.004*math.cos(u*22)*(1-v)   # продольные жилки
            V.append((x,y,z)); UV.append((i/nu,v))
    for j in range(nv):
        for i in range(nu):
            a=j*(nu+1)+i; F.append((a,a+1,a+nu+2,a+nu+1))
    m=bpy.data.meshes.new('petal'); m.from_pydata(V,[],F); ul=m.uv_layers.new(name='UVMap')
    for l in m.loops: ul.data[l.index].uv=UV[l.vertex_index]
    m.shade_smooth(); return m
def petal_mat():
    m,N,L=mat('petal'); o=N.new('ShaderNodeOutputMaterial'); uv=N.new('ShaderNodeUVMap'); sx=N.new('ShaderNodeSeparateXYZ'); L.new(uv.outputs[0],sx.inputs[0])
    gold=0
    rose=ramp(N,[(0,(0.98,0.84,0.52)),(0.2,(0.98,0.88,0.84)),(0.62,(0.97,0.70,0.78)),(1,(0.90,0.32,0.52))]); au=ramp(N,[(0,(1.0,0.90,0.66)),(0.3,(1.0,0.93,0.76)),(0.72,(1.0,0.84,0.52)),(1,(1.0,0.74,0.36))])
    L.new(sx.outputs[1],rose.inputs[0]); L.new(sx.outputs[1],au.inputs[0]); mx=N.new('ShaderNodeMix'); mx.data_type='RGBA'; oi=N.new('ShaderNodeObjectInfo'); L.new(oi.outputs['Alpha'],mx.inputs[0]); L.new(rose.outputs[0],mx.inputs[6]); L.new(au.outputs[0],mx.inputs[7])
    # жилки
    wv=N.new('ShaderNodeTexNoise'); wv.inputs['Scale'].default_value=1; mp=N.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value=(46,2.2,1); L.new(uv.outputs[0],mp.inputs[0]); L.new(mp.outputs[0],wv.inputs['Vector'])
    vr=ramp(N,[(0.32,(0.74,0.74,0.74)),(0.62,(1.06,1.06,1.06))]); L.new(wv.outputs[0],vr.inputs[0]); mu=N.new('ShaderNodeMix'); mu.data_type='RGBA'; mu.blend_type='MULTIPLY'; mu.inputs[0].default_value=1; L.new(mx.outputs[2],mu.inputs[6]); L.new(vr.outputs[0],mu.inputs[7])
    b=N.new('ShaderNodeBump'); b.inputs['Strength'].default_value=0.16; b.inputs['Distance'].default_value=0.02; L.new(wv.outputs[0],b.inputs['Height'])
    p=N.new('ShaderNodeBsdfPrincipled'); L.new(mu.outputs[2],p.inputs['Base Color']); p.inputs['Roughness'].default_value=0.42; p.inputs['Sheen Weight'].default_value=0.35; L.new(mu.outputs[2],p.inputs['Emission Color']); p.inputs['Emission Strength'].default_value=0.035+0.075*sm(T,0.60,0.80); L.new(b.outputs[0],p.inputs['Normal'])
    t=N.new('ShaderNodeBsdfTranslucent'); L.new(mu.outputs[2],t.inputs[0]); ms=N.new('ShaderNodeMixShader'); ms.inputs[0].default_value=0.55; L.new(p.outputs[0],ms.inputs[1]); L.new(t.outputs[0],ms.inputs[2]); L.new(ms.outputs[0],o.inputs[0]); return m
PM=petal_mat(); PET=[petal(100+i) for i in range(7)]
for m in PET: m.materials.append(PM)
open_=lerp(0.18,1,sm(T,0.0,0.42))
def put(me,M):
    o=bpy.data.objects.new('p',me); o.matrix_world=M; S.collection.objects.link(o); return o
K=15; k_=0
for k in range(K):
    q=k/(K-1); n=int(lerp(15,46,q**0.8)); r0=lerp(1.02,1.55,q); L_=lerp(0.85,3.0,q**0.85); tilt=lerp(lerp(math.radians(4),math.radians(30),q),lerp(math.radians(52),math.radians(86),q**0.7),open_); 
    for i in range(n):
        a=(i+(k%2)*0.5)/n*2*math.pi+R.uniform(-.05,.05); ti=tilt+R.uniform(-.06,.06); s=L_*R.uniform(.9,1.08)
        M=Matrix.Rotation(a,4,'Z')@Matrix.Translation((0,r0*lerp(0.72,1,open_),-0.10-0.30*q))@Matrix.Rotation(math.pi/2-ti,4,'X')@Matrix.Rotation(R.uniform(-.07,.07),4,'Y')@Matrix.Diagonal((s*0.92,s,s,1)); o_=put(R.choice(PET),M); k_+=1; back=sm(T,0.90,1.0); o_.color=(1,1,1,max(0,min(1,sm(T*1.0,0.56+0.10*(1-q),0.68+0.10*(1-q))*(1-back*(1-sm(q,0.12,0.62))))))
print('лепестков',k_)
# ── сердцевина: луг
def soil():
    n=120; V=[];F=[]
    for j in range(n+1):
        r=j/n*1.12
        for i in range(160):
            a=i/160*2*math.pi; x,y=r*math.cos(a),r*math.sin(a); z=0.05*math.cos(x*3.1)*math.cos(y*2.7)*(1-(r/1.12)**4)+0.02*math.sin(x*9+y*7)-0.34*max(0,(r-0.9)/0.22)**2
            d=abs(y-river(x)); z-=0.055*math.exp(-(d/0.075)**2); V.append((x,y,z))
    for j in range(n):
        for i in range(160): a=j*160+i; b=j*160+(i+1)%160; F.append((a,b,b+160,a+160))
    m=bpy.data.meshes.new('soil'); m.from_pydata(V,[],F); m.shade_smooth(); return m
def river(x): return 0.30*math.sin(x*2.6+0.5)*(1-0.25*x*x)-0.05
def ground(x,y):
    r=math.hypot(x,y); return 0.05*math.cos(x*3.1)*math.cos(y*2.7)*(1-(min(r,1.12)/1.12)**4)+0.02*math.sin(x*9+y*7)
m,N,L=mat('soil'); o=N.new('ShaderNodeOutputMaterial'); p=N.new('ShaderNodeBsdfPrincipled'); no=N.new('ShaderNodeTexNoise'); no.inputs['Scale'].default_value=60; no.inputs['Detail'].default_value=6; c=ramp(N,[(0.35,(0.02,0.07,0.018)),(0.6,(0.09,0.19,0.03)),(0.75,(0.35,0.32,0.08))]); L.new(no.outputs[0],c.inputs[0]); L.new(c.outputs[0],p.inputs['Base Color']); p.inputs['Roughness'].default_value=0.8; L.new(p.outputs[0],o.inputs[0]); sme=soil(); sme.materials.append(m); put(sme,Matrix())
m,N,L=mat('water'); o=N.new('ShaderNodeOutputMaterial'); p=N.new('ShaderNodeBsdfPrincipled'); p.inputs['Base Color'].default_value=(0.006,0.030,0.040,1); p.inputs['Roughness'].default_value=0.03; p.inputs['IOR'].default_value=1.6; p.inputs['Specular IOR Level'].default_value=1.0; p.inputs['Emission Color'].default_value=(0.20,0.45,0.75,1); p.inputs['Emission Strength'].default_value=0.0; no=N.new('ShaderNodeTexNoise'); no.inputs['Scale'].default_value=150; no.inputs['Detail'].default_value=4; tcw=N.new('ShaderNodeTexCoord'); mp=N.new('ShaderNodeMapping'); mp.inputs['Rotation'].default_value=(0,0,0.79); mp.inputs['Scale'].default_value=(0.45,1.5,1); L.new(tcw.outputs['Object'],mp.inputs[0]); L.new(mp.outputs[0],no.inputs['Vector']); b=N.new('ShaderNodeBump'); b.inputs['Strength'].default_value=0.35; b.inputs['Distance'].default_value=0.0035; L.new(no.outputs[0],b.inputs['Height']); L.new(b.outputs[0],p.inputs['Normal']); L.new(p.outputs[0],o.inputs[0])
V=[];F=[]; nx=140
for i in range(nx+1):
    x=-1.08+2.16*i/nx; y=river(x); V+=[(x,y-0.07,ground(x,y)-0.018),(x,y+0.07,ground(x,y)-0.018)]
for i in range(nx): F.append((2*i,2*i+2,2*i+3,2*i+1))
wm=bpy.data.meshes.new('river'); wm.from_pydata(V,[],F); wm.materials.append(m); put(wm,Matrix())
# ── цветущие деревья
def flowmat(name,c,e=0.0):
    m,N,L=mat(name); o=N.new('ShaderNodeOutputMaterial'); p=N.new('ShaderNodeBsdfPrincipled'); oi=N.new('ShaderNodeObjectInfo'); g=N.new('ShaderNodeNewGeometry'); hs=N.new('ShaderNodeHueSaturation'); hs.inputs['Color'].default_value=(*c,1); mr=N.new('ShaderNodeMapRange'); L.new(g.outputs['Random Per Island'],mr.inputs[0]); mr.inputs[3].default_value=0.55; mr.inputs[4].default_value=1.25; L.new(mr.outputs[0],hs.inputs['Value']); L.new(hs.outputs[0],p.inputs['Base Color']); p.inputs['Roughness'].default_value=0.6
    t=N.new('ShaderNodeBsdfTranslucent'); L.new(hs.outputs[0],t.inputs[0]); ms=N.new('ShaderNodeMixShader'); ms.inputs[0].default_value=0.45; L.new(p.outputs[0],ms.inputs[1]); L.new(t.outputs[0],ms.inputs[2]); L.new(ms.outputs[0],o.inputs[0])
    if e: p.inputs['Emission Color'].default_value=(*c,1); p.inputs['Emission Strength'].default_value=e
    return m
bark,N,L=mat('bark'); o=N.new('ShaderNodeOutputMaterial'); p=N.new('ShaderNodeBsdfPrincipled'); p.inputs['Base Color'].default_value=(0.045,0.026,0.018,1); p.inputs['Roughness'].default_value=0.9; L.new(p.outputs[0],o.inputs[0])
leafm=flowmat('leaf',(0.10,0.22,0.05))
def tree(seed,fm,nf=9000):
    r=random.Random(seed); V=[];F=[];MI=[]
    def tube(a,b,ra,rb,n=7):
        a=Vector(a);b=Vector(b); d=(b-a).normalized(); u=d.orthogonal().normalized(); w=d.cross(u); s=len(V)
        for c,rr in((a,ra),(b,rb)):
            for i in range(n): t=i/n*2*math.pi; V.append(tuple(c+(u*math.cos(t)+w*math.sin(t))*rr))
        for i in range(n): F.append((s+i,s+(i+1)%n,s+n+(i+1)%n,s+n+i)); MI.append(1)
    tips=[]
    def grow(p,d,l,rad,k):
        e=p+d*l; tube(p,e,rad,rad*0.72)
        if k==0: tips.append(e); return
        for _ in range(3 if k>1 else 4):
            nd=(d+Vector((r.uniform(-1,1),r.uniform(-1,1),r.uniform(-.25,.7)))*0.85).normalized(); grow(e,nd,l*r.uniform(.62,.85),rad*0.62,k-1)
    grow(Vector((0,0,-.03)),Vector((r.uniform(-.1,.1),r.uniform(-.1,.1),1)).normalized(),0.46,0.055,3)
    for i in range(nf):
        c=r.choice(tips); off=Vector((r.gauss(0,1),r.gauss(0,1),r.gauss(0,.8)))*0.075; q=c+off; z=r.uniform(.011,.024); e=Euler((r.uniform(0,6),r.uniform(0,6),r.uniform(0,6))).to_matrix(); s=len(V); leaf=r.random()<0.22
        for x,y,zz in((-.5,-.1,0),(0,-.5,.12),(.5,-.1,0),(.32,.5,.1),(-.32,.5,.1)): V.append(tuple(q+e@Vector((x,y,zz))*z*(1.2 if leaf else 1)))
        F.append((s,s+1,s+2,s+3,s+4)); MI.append(2 if leaf else 0)
    m=bpy.data.meshes.new('tree'); m.from_pydata(V,[],F); m.materials.append(fm); m.materials.append(bark); m.materials.append(leafm); m.polygons.foreach_set('material_index',MI); return m
cols=[(0.90,0.36,0.52),(0.95,0.60,0.70),(0.98,0.88,0.84),(0.99,0.95,0.90),(0.97,0.62,0.20)]; PICK=[0]*4+[1]*7+[2]*7+[3]*4+[4]*3
TR=[tree(40+i,flowmat('f%d'%i,c)) for i,c in enumerate(cols)]
pl=[]
def grove(x,y): return math.sin(x*5.3+1.1)*math.cos(y*4.7-0.6)+0.5*math.sin(x*9.1-y*7.7)
for _ in range(26000):
    a=R.uniform(0,2*math.pi); r=math.sqrt(R.random())*1.0; x,y=r*math.cos(a),r*math.sin(a); dr=abs(y-river(x))
    if dr<0.115 or math.hypot(x-PX,y-PY)<0.21: continue
    qx=max(0,min(1,((x+0.52)*(PX+0.52)+(y+0.34)*(PY+0.34))/((PX+0.52)**2+(PY+0.34)**2)))
    if math.hypot(x+0.52-qx*(PX+0.52),y+0.34-qx*(PY+0.34))<0.125: continue
    if grove(x,y)<-0.12 and r<0.86: continue
    if any((x-u)**2+(y-v)**2<0.050**2 for u,v in pl): continue
    pl.append((x,y))
for x,y in pl:
    s_=R.uniform(.072,.135); put(TR[R.choice(PICK)],Matrix.Translation((x,y,ground(x,y)))@Matrix.Rotation(R.uniform(0,6),4,'Z')@Matrix.Diagonal((s_,s_,s_*R.uniform(.9,1.25),1)))
print('деревьев',len(pl))
# луговые цветы: белые, розовые, золотые
def tuft(seed,c,n=260):
    r=random.Random(seed); V=[];F=[];MI=[]
    for i in range(n):
        x,y=r.gauss(0,.42),r.gauss(0,.42); hgt=r.uniform(.10,.34); g_=r.random()<0.62; k=len(V)
        if g_:
            a=r.uniform(0,6); dx,dy=math.cos(a)*.018,math.sin(a)*.018; V+=[(x-dx,y-dy,0),(x+dx,y+dy,0),(x+r.uniform(-.06,.06),y+r.uniform(-.06,.06),hgt)]; F.append((k,k+1,k+2)); MI.append(1)
        else:
            z=r.uniform(.03,.055); e=Euler((r.uniform(-.7,.7),r.uniform(-.7,.7),r.uniform(0,6))).to_matrix()
            for q in range(5): b=q/5*2*math.pi; V.append(tuple(Vector((x,y,hgt*.8))+e@Vector((math.cos(b)*z,math.sin(b)*z,0))))
            F.append(tuple(range(k,k+5))); MI.append(0)
    m=bpy.data.meshes.new('tuft'); m.from_pydata(V,[],F); m.materials.append(flowmat('t%d'%seed,c)); m.materials.append(leafm); m.polygons.foreach_set('material_index',MI); return m
TF=[tuft(70+i,c) for i,c in enumerate([(0.98,0.92,0.88),(0.95,0.52,0.66),(0.99,0.76,0.30)])]
for _ in range(5200):
    a=R.uniform(0,2*math.pi); r=math.sqrt(R.random())*1.02; x,y=r*math.cos(a),r*math.sin(a)
    if abs(y-river(x))<0.105 or math.hypot(x-PX,y-PY)<0.10: continue
    q=R.uniform(.030,.050); put(R.choice(TF),Matrix.Translation((x,y,ground(x,y)-.004))@Matrix.Rotation(R.uniform(0,6),4,'Z')@Matrix.Diagonal((q,q,q*.75,1)))
# обитель из камня чинтамани (Брахма-самхита 5.29)
def lathe(P,n=48,rib=0,amp=0.0):
    V=[];F=[]
    for r_,z in P:
        for i in range(n): a=i/n*2*math.pi; q=r_*(1+(amp*(abs(math.sin(a*rib/2))**0.7-0.6) if rib else 0)); V.append((q*math.cos(a),q*math.sin(a),z))
    for j in range(len(P)-1):
        for i in range(n): F.append((j*n+i,j*n+(i+1)%n,(j+1)*n+(i+1)%n,(j+1)*n+i))
    m=bpy.data.meshes.new('lathe'); m.from_pydata(V,[],F); m.shade_smooth(); return m
gm,N,L=mat('gem'); o=N.new('ShaderNodeOutputMaterial'); p=N.new('ShaderNodeBsdfPrincipled'); p.inputs['Base Color'].default_value=(1,0.78,0.46,1); p.inputs['Metallic'].default_value=0.55; p.inputs['Roughness'].default_value=0.22; p.inputs['Coat Weight'].default_value=0.6; p.inputs['Emission Color'].default_value=(1,0.62,0.28,1); p.inputs['Emission Strength'].default_value=0.35; L.new(p.outputs[0],o.inputs[0])
gl,N,L=mat('inner'); o=N.new('ShaderNodeOutputMaterial'); e=N.new('ShaderNodeEmission'); e.inputs[0].default_value=(1,0.74,0.42,1); e.inputs[1].default_value=14; L.new(e.outputs[0],o.inputs[0])
def spire(k,x,y,z,M,h=1.75,r0=0.74):
    T_=M@Matrix.Translation((x,y,z))@Matrix.Diagonal((k,k,k,1)); P=[]
    for i in range(61):
        t=i/60; w=r0*(1-0.80*t**1.75)*(1+0.022*(1 if int(t*22)%2 else -1)*(1-t)); P.append((w,h*t))
    a=lathe(P,96,12,0.16); top=h; am=lathe([(0.02,top),(0.10,top+.01),(0.23,top+.06),(0.25,top+.11),(0.23,top+.16),(0.09,top+.20),(0.02,top+.21)],96,24,0.14); ka=lathe([(0.03,top+.20),(0.05,top+.22),(0.105,top+.29),(0.09,top+.36),(0.035,top+.40),(0.055,top+.43),(0.02,top+.47),(0.001,top+.62)],24)
    for c in (a,am,ka): c.materials.append(gm); put(c,T_)
def shrine(k,x,y):
    z0=ground(x,y); M=Matrix.Translation((x,y,z0-0.01))@Matrix.Diagonal((k,k,k,1)); parts=[lathe([(0,0),(1.25,0),(1.25,.10),(1.12,.10),(1.12,.20),(1.0,.20),(1.0,.30),(0,.30)]),lathe([(0,1.18),(1.0,1.18),(1.12,1.24),(1.12,1.32),(0.86,1.36),(0.80,1.62),(0.9,1.66),(0.9,1.72),(0,1.74)])]; spire(1,0,0,1.72,M)
    for q in range(12):
        a=q/12*2*math.pi+.13; c=lathe([(.075,.30),(.075,.36),(.045,.40),(.04,1.06),(.07,1.12),(.08,1.18)],10); c.materials.append(gm); put(c,M@Matrix.Translation((.86*math.cos(a),.86*math.sin(a),0)))
    for q in range(8):
        a=q/8*2*math.pi+.39; spire(0.30,.90*math.cos(a),.90*math.sin(a),1.33,M)
    for c in parts: c.materials.append(gm); put(c,M)
    c=lathe([(0,.32),(.46,.32),(.46,1.15),(0,1.15)]); c.materials.append(gl); put(c,M)
shrine(0.125,PX,PY); shrine(0.045,-0.52,0.46); shrine(0.045,0.62,-0.38); shrine(0.04,0.36,0.66)
# ── вода вокруг, свет, воздух
m,N,L=mat('sea'); o=N.new('ShaderNodeOutputMaterial'); p=N.new('ShaderNodeBsdfPrincipled'); p.inputs['Base Color'].default_value=(0.004,0.008,0.02,1); p.inputs['Roughness'].default_value=0.05; p.inputs['IOR'].default_value=1.5; p.inputs['Specular IOR Level'].default_value=1.0; no=N.new('ShaderNodeTexNoise'); no.inputs['Scale'].default_value=2.4; no.inputs['Detail'].default_value=5; b=N.new('ShaderNodeBump'); b.inputs['Strength'].default_value=0.06; b.inputs['Distance'].default_value=0.10; tc=N.new('ShaderNodeTexCoord'); L.new(tc.outputs['Object'],no.inputs['Vector']); L.new(no.outputs[0],b.inputs['Height']); L.new(b.outputs[0],p.inputs['Normal']); L.new(p.outputs[0],o.inputs[0])
sea=bpy.data.meshes.new('sea'); sea.from_pydata([(-60,-60,0),(60,-60,0),(60,60,0),(-60,60,0)],[],[(0,1,2,3)]); sea.materials.append(m); put(sea,Matrix.Translation((0,0,-0.72)))
def lamp(kind,loc,e,col,size=1,look=(0,0,0)):
    d=bpy.data.lights.new('l',kind); d.energy=e; d.color=col
    if kind=='AREA': d.size=size
    else: d.shadow_soft_size=size
    o=bpy.data.objects.new('l',d); o.location=loc; o.rotation_euler=(Vector(look)-Vector(loc)).to_track_quat('-Z','Y').to_euler(); S.collection.objects.link(o); o.visible_glossy=False; return o
g=sm(T,0.56,0.74)*(1-0.45*sm(T,0.9,1))
lamp('POINT',(0,0,0.85),lerp(230,560,g)*(1-0.55*sm(T,0.38,0.47)*(1-sm(T,0.57,0.66))),(1,lerp(.80,.72,g),lerp(.62,.36,g)),0.35)
lamp('AREA',(0,7,7),lerp(620,1700,g),(lerp(.82,1,g),lerp(.80,.80,g),lerp(1,.55,g)),6)
lamp('AREA',(-7,-3,5),lerp(90,190,g),(1,lerp(.62,.72,g),lerp(.72,.4,g)),5)
lamp('AREA',(7,-4,3),lerp(70,170,g),(lerp(.6,1,g),lerp(.66,.76,g),lerp(1,.5,g)),5)
w=bpy.data.worlds.new('w'); S.world=w; w.use_nodes=True; bg=w.node_tree.nodes['Background']; bg.inputs[0].default_value=(0.012,0.012,0.022,1); bg.inputs[1].default_value=0.25
# ── камера
cam=bpy.data.cameras.new('c'); co=bpy.data.objects.new('c',cam); S.collection.objects.link(co); S.camera=co
keys=[(0,(0.0,-13.5,1.5),(0,0,1.0),46),(0.30,(-1.4,-10.6,5.4),(0,0,0.1),44),(0.47,(-0.92,-0.62,0.30),(0.12,0.22,0.09),26),(0.56,(-0.56,-0.38,0.125),(0.20,0.40,0.130),27),(0.76,(1.4,-10.4,6.6),(0,0,0.0),44),(1,(0.0,-13.6,3.7),(0,0,-0.35),45)]
for a,b in zip(keys,keys[1:]):
    if a[0]<=T<=b[0]:
        q=sm(T,a[0],b[0]); loc=Vector(a[1]).lerp(Vector(b[1]),q); at=Vector(a[2]).lerp(Vector(b[2]),q); cam.lens=lerp(a[3],b[3],q)
if W<H: d=(loc-at); loc=at+d*float(A.get('back',1.9))
co.location=loc; co.rotation_euler=(at-loc).to_track_quat('-Z','Y').to_euler(); cam.dof.use_dof=True; cam.dof.focus_distance=(loc-at).length*0.94; cam.dof.aperture_fstop=float(A.get('f',0.9 if (loc-at).length>4 else 16.0)); 
air=sm(T,0.36,0.46)*(1-sm(T,0.57,0.66))
if air>0.01:
    for m in bpy.data.materials:
        N,L=m.node_tree.nodes,m.node_tree.links; o=next(n for n in N if n.type=='OUTPUT_MATERIAL'); src=o.inputs[0].links[0].from_socket; cd=N.new('ShaderNodeCameraData'); mth=N.new('ShaderNodeMath'); mth.operation='MULTIPLY'; mth.inputs[1].default_value=-0.17*air; ex=N.new('ShaderNodeMath'); ex.operation='EXPONENT'; inv=N.new('ShaderNodeMath'); inv.operation='SUBTRACT'; inv.inputs[0].default_value=1; em=N.new('ShaderNodeEmission'); em.inputs[0].default_value=(1.0,0.70,0.50,1); em.inputs[1].default_value=0.72; ms=N.new('ShaderNodeMixShader'); lp=N.new('ShaderNodeLightPath'); mu=N.new('ShaderNodeMath'); mu.operation='MULTIPLY'
        L.new(cd.outputs['View Distance'],mth.inputs[0]); L.new(mth.outputs[0],ex.inputs[0]); L.new(ex.outputs[0],inv.inputs[1]); L.new(inv.outputs[0],mu.inputs[0]); L.new(lp.outputs['Is Camera Ray'],mu.inputs[1]); L.new(mu.outputs[0],ms.inputs[0]); L.new(src,ms.inputs[1]); L.new(em.outputs[0],ms.inputs[2]); L.new(ms.outputs[0],o.inputs[0])
    lamp('SPOT',(PX+0.9,PY+1.6,1.15),620*air,(1,0.74,0.46),0.04,(PX-0.3,PY-0.5,0)).data.spot_size=1.6
    N,L=w.node_tree.nodes,w.node_tree.links; tc=N.new('ShaderNodeTexCoord'); sx=N.new('ShaderNodeSeparateXYZ'); L.new(tc.outputs['Generated'],sx.inputs[0]); rp=ramp(N,[(0,(1.0,0.74,0.46)),(0.10,(1.0,0.66,0.46)),(0.24,(0.72,0.36,0.40)),(0.42,(0.22,0.10,0.24)),(0.72,(0.018,0.012,0.045))]); L.new(sx.outputs[2],rp.inputs[0]); L.new(rp.outputs[0],bg.inputs[0]); bg.inputs[1].default_value=0.95*air
S.render.engine='CYCLES'; S.cycles.device='CPU'; S.cycles.samples=SPP; S.cycles.use_adaptive_sampling=True; S.cycles.adaptive_threshold=0.03; S.cycles.use_denoising=True; S.cycles.max_bounces=6; S.cycles.transmission_bounces=4; S.cycles.caustics_reflective=False; S.cycles.caustics_refractive=False; S.cycles.sample_clamp_indirect=6
S.view_settings.view_transform='AgX'; S.view_settings.look='AgX - High Contrast'; S.view_settings.exposure=float(A.get('ev',0)); S.render.resolution_x=W; S.render.resolution_y=H; S.render.filepath=OUT; S.render.image_settings.file_format='PNG'
if 'crop' in A: S.render.use_border=True; S.render.border_min_x,S.render.border_max_x,S.render.border_min_y,S.render.border_max_y=map(float,A['crop'].split(','))
import time; t0=time.time(); bpy.ops.render.render(write_still=True); print('сек',round(time.time()-t0,1))

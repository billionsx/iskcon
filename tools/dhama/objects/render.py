"""Семь предметов ряда: один свет, одна камера, настоящий материал. python3 render.py имя куда.png размер проб"""
import bpy,math,sys,random
from mathutils import Vector
what,out,res,smp=sys.argv[1],sys.argv[2],int(sys.argv[3]),int(sys.argv[4])
random.seed(7); pi=math.pi; tau=2*pi
bpy.ops.wm.read_factory_settings(use_empty=True); S=bpy.context.scene
S.render.engine='CYCLES'; S.cycles.samples=smp; S.cycles.use_denoising=True; S.render.film_transparent=True; S.cycles.max_bounces=8
S.render.resolution_x=S.render.resolution_y=res; S.view_settings.view_transform='AgX'; S.view_settings.look='AgX - Medium High Contrast'; S.view_settings.exposure=.12
E=bpy.data.objects.new('e',None); S.collection.objects.link(E)
def mat(n,c,r=.5,m=0,sss=0,coat=0,c2=None,scale=(3,3,3),bump=0,bs=18,trans=0,lo=.35,hi=.68,attr=None):
    M=bpy.data.materials.new(n); M.use_nodes=True; t=M.node_tree; L=t.links.new; b=t.nodes['Principled BSDF']; I=b.inputs
    I['Base Color'].default_value=(*c,1); I['Roughness'].default_value=r; I['Metallic'].default_value=m; I['Subsurface Weight'].default_value=sss; I['Subsurface Radius'].default_value=(.35,.14,.09); I['Subsurface Scale'].default_value=.3; I['Coat Weight'].default_value=coat; I['Coat Roughness'].default_value=.18; I['Transmission Weight'].default_value=trans
    x=t.nodes.new('ShaderNodeTexCoord')
    if c2:
        mp=t.nodes.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value=scale; nz=t.nodes.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value=2; nz.inputs['Detail'].default_value=9; nz.inputs['Roughness'].default_value=.62; cr=t.nodes.new('ShaderNodeValToRGB'); e=cr.color_ramp.elements; e[0].color=(*c,1); e[1].color=(*c2,1); e[0].position=lo; e[1].position=hi
        L(x.outputs['Object'],mp.inputs[0]); L(mp.outputs[0],nz.inputs[0]); L(nz.outputs[0],cr.inputs[0]); L(cr.outputs[0],I['Base Color'])
    if bump:
        nz=t.nodes.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value=bs; nz.inputs['Detail'].default_value=7; bp=t.nodes.new('ShaderNodeBump'); bp.inputs['Strength'].default_value=bump; bp.inputs['Distance'].default_value=.05; L(x.outputs['Object'],nz.inputs[0]); L(nz.outputs[0],bp.inputs['Height']); L(bp.outputs[0],I['Normal'])
        rr=t.nodes.new('ShaderNodeMapRange'); rr.inputs['To Min'].default_value=max(.05,r-.12); rr.inputs['To Max'].default_value=min(1,r+.16); L(nz.outputs[0],rr.inputs[0]); L(rr.outputs[0],I['Roughness'])
    return M
def mesh(n,v,f,m,sub=0,solid=0,smooth=True):
    d=bpy.data.meshes.new(n); d.from_pydata(v,[],f); o=bpy.data.objects.new(n,d); S.collection.objects.link(o); d.materials.append(m); o.parent=E
    if smooth: d.polygons.foreach_set('use_smooth',[True]*len(d.polygons))
    if solid: q=o.modifiers.new('t','SOLIDIFY'); q.thickness=solid; q.offset=0
    if sub: q=o.modifiers.new('s','SUBSURF'); q.levels=q.render_levels=sub
    return o
def lathe(n,prof,m,N=128,ax='z',wob=0):   # профиль (вдоль оси, радиус)
    v=[]
    for h,r in prof:
        for k in range(N):
            a=tau*k/N; q=r*(1+wob*math.sin(3*a+h*4)); p=(q*math.cos(a),q*math.sin(a),h); v.append(p if ax=='z' else (p[2],p[0],p[1]))
    return mesh(n,v,[(i*N+k,i*N+(k+1)%N,(i+1)*N+(k+1)%N,(i+1)*N+k) for i in range(len(prof)-1) for k in range(N)],m)
def smooth(P,n=10):   # плавный профиль через точки (Катмулл-Ром)
    o=[]; Q=[P[0]]+list(P)+[P[-1]]
    for i in range(1,len(Q)-2):
        for k in range(n):
            t=k/n; o.append(tuple(.5*(2*Q[i][d]+(Q[i+1][d]-Q[i-1][d])*t+(2*Q[i-1][d]-5*Q[i][d]+4*Q[i+1][d]-Q[i+2][d])*t*t+(3*Q[i][d]-Q[i-1][d]-3*Q[i+1][d]+Q[i+2][d])*t**3) for d in range(len(P[0]))))
    return o+[tuple(P[-1])]
def tube(n,pts,r,m,cyc=False,rad=None):
    c=bpy.data.curves.new(n,'CURVE'); c.dimensions='3D'; c.bevel_depth=r; c.bevel_resolution=6; c.use_fill_caps=True; s=c.splines.new('POLY'); s.points.add(len(pts)-1)
    for i,(p,q) in enumerate(zip(s.points,pts)): p.co=(*q,1); p.radius=rad[i] if rad else 1
    s.use_cyclic_u=cyc; s.use_smooth=True; o=bpy.data.objects.new(n,c); c.materials.append(m); S.collection.objects.link(o); o.parent=E; return o
def ball(p,r,m,sc=(1,1,1),rot=(0,0,0),N=32):
    v=[];K=N//2
    for i in range(K+1):
        for k in range(N): a=pi*i/K;b=tau*k/N; v.append((r*math.sin(a)*math.cos(b),r*math.sin(a)*math.sin(b),r*math.cos(a)))
    o=mesh('ш',v,[(i*N+k,(i+1)*N+k,(i+1)*N+(k+1)%N,i*N+(k+1)%N) for i in range(K) for k in range(N)],m); o.location=p; o.scale=sc; o.rotation_euler=rot; return o
def area(loc,size,e,col=(1,1,1),sy=None):
    l=bpy.data.lights.new('l','AREA'); l.energy=e; l.size=size; l.color=col
    if sy: l.shape='RECTANGLE'; l.size_y=sy
    o=bpy.data.objects.new('l',l); o.location=loc; o.rotation_euler=(Vector((0,0,0))-Vector(loc)).to_track_quat('-Z','Y').to_euler(); S.collection.objects.link(o)
w=bpy.data.worlds.new('w'); S.world=w; w.use_nodes=True; bg=w.node_tree.nodes['Background'].inputs; bg[0].default_value=(.92,.94,1,1); bg[1].default_value=.22
area((-4,-5,6),3.4,640); area((5,-3,2.6),2,240,(1,.92,.82)); area((1.5,5,4.5),3,640); area((-5,1,0),1,190,sy=5)
el,span=16,4
gold=dict(c=(.83,.55,.20),r=.30,m=1,bump=.10,bs=30)
flower=lambda:mat('жасмин',(.95,.92,.86),.55,sss=.45)
if what=='temple':
    # золотой павильон Махабхава Дхамы по снимку anudasa-857: чаша, стойка, зонт с колокольчиками, гирлянды жасмина
    G=mat('золото',**gold); red=mat('бархат',(.34,.012,.03),.9,bump=.3,bs=40); J=flower(); P=mat('олеандр',(.86,.20,.42),.55,sss=.4)
    lathe('чаша',smooth([(-1.72,0),(-1.72,.62),(-1.66,.98),(-1.45,1.22),(-1.22,1.27),(-1.10,1.20),(-1.06,1.10),(-1.0,1.10),(-.94,1.16),(-.86,1.12),(-.82,.98),(-.78,.94)],8),G)
    for h,r,q in((-1.10,1.20,.035),(-.90,1.15,.04),(-1.62,1.05,.03)): tube('пояс',[(r*math.cos(tau*k/160),r*math.sin(tau*k/160),h) for k in range(160)],q,G,True)
    lathe('подушка',smooth([(-.80,.95),(-.74,.92),(-.70,.7),(-.69,0)],6),red)
    lathe('зонт',smooth([(1.02,1.02),(1.10,1.05),(1.22,.98),(1.42,.72),(1.55,.40),(1.62,.16),(1.70,.10),(1.76,.13),(1.84,.09),(1.98,0)],10),G)
    lathe('зонт2',smooth([(1.02,1.02),(1.08,.9),(1.2,.5),(1.24,0)],8),G); tube('край',[(1.04*math.cos(tau*k/160),1.04*math.sin(tau*k/160),1.04) for k in range(160)],.035,G,True)
    tube('стойка',[(0,.96,-.85),(0,1.02,-.2),(0,.99,.6),(0,.85,1.12)],.075,G)
    for k in range(14):
        a=tau*(k+.5)/14; x,y=1.02*math.cos(a),1.02*math.sin(a)
        b=lathe('колокол',smooth([(.0,.012),(-.03,.045),(-.12,.062),(-.20,.085),(-.245,.13),(-.255,.128)],6),G,36); b.location=(x,y,.94); ball((x,y,.96),.028,G,N=16)
    for sg in(-1,1):   # гирлянды: бутоны по нити
        for a0,n in((-pi/2+sg*.98,17),):
            for i in range(n):
                t=i/(n-1); z=.90-1.86*t; q=1.10+.10*math.sin(pi*t); a=a0+.10*math.sin(t*5)*sg
                for d in range(3):
                    f=a+tau*d/3+i*.9; ball((q*math.cos(a)+.055*math.cos(f),q*math.sin(a)+.055*math.sin(f),z),.078,J if (i%6)<4 else P,(1,1,1.35),(random.uniform(-.7,.7),random.uniform(-.7,.7),0),16)
    for i in range(46):
        a=random.uniform(0,tau); q=.86*math.sqrt(random.random()); ball((q*math.cos(a),q*math.sin(a),-.66),.085,P if random.random()<.45 else J,(1.2,.8,.6),(random.uniform(-.6,.6),random.uniform(-.6,.6),a),16)
    el,span=11,4.2; E.location=(0,0,-.1)
if what=='mridanga':
    clay=mat('глина',(.36,.085,.032),.50,c2=(.50,.15,.06),scale=(2.2,2.2,2.2),bump=.22,bs=26,coat=.22); skin=mat('кожа',(.72,.55,.36),.62,c2=(.86,.74,.56),scale=(1.4,1.4,1.4),sss=.12,bump=.12,bs=30); eye=mat('шьяхи',(.014,.012,.013),.55,bump=.25,bs=60); strap=mat('ремни',(.80,.66,.46),.62,c2=(.90,.80,.62),bump=.14,bs=34); rim=mat('обод',(.58,.40,.22),.66,bump=.2,bs=40)
    P=[(-1.62,.90),(-.86,1.52),(.52,1.36),(1.70,.56)]; B=lambda t:[(1-t)**3*P[0][i]+3*(1-t)**2*t*P[1][i]+3*(1-t)*t*t*P[2][i]+t**3*P[3][i] for i in(0,1)]
    lathe('бочка',[B(k/60) for k in range(61)],clay,ax='x',wob=.004); xl,hl=P[0]; xr,hr=P[3]
    lathe('голова',[(xl-.10,0),(xl-.10,.28),(xl-.098,.6),(xl-.09,hl-.10),(xl-.05,hl),(xl+.03,hl+.045),(xl+.12,hl+.10)],skin,ax='x'); lathe('глаз',[(xl-.128,0),(xl-.126,.20),(xl-.118,.32),(xl-.10,.36)],eye,ax='x'); lathe('голова2',[(xr+.08,0),(xr+.08,hr-.10),(xr+.05,hr),(xr-.03,hr+.05),(xr-.10,hr+.09)],skin,ax='x')
    for x,r,q in((xl+.02,hl+.055,.045),(xr-.02,hr+.05,.036)):   # плетёный обод: две свитые пряди
        for ph in(0,pi): tube('обод',[(x+q*.9*math.cos(34*tau*k/900+ph),(r+q*.9*math.sin(34*tau*k/900+ph))*math.cos(tau*k/900),(r+q*.9*math.sin(34*tau*k/900+ph))*math.sin(tau*k/900)) for k in range(900)],q,rim,True)
    N=16
    for k in range(N):   # ремни натянуты: идут чуть над бочкой, ближе к прямой
        a0=tau*k/N; a1=a0+pi/N; a2=a0+tau/N
        for A,Z in((a0,a1),(a2,a1)):
            pts=[]
            for j in range(41): t=j/40; x,r=B(.03+.94*t); r+=.026; a=A+(Z-A)*t; pts.append((x,r*math.cos(a),r*math.sin(a)))
            tube('ремень',pts,.032,strap,rad=[.85+.3*math.sin(pi*j/40) for j in range(41)])
    E.rotation_euler=(math.radians(8),math.radians(-36),math.radians(40)); el,span=14,4.1
if what=='book':
    # раскрытая книга: два блока страниц, тёмно-красный переплёт, золотой обрез, лента
    cov=mat('переплёт',(.30,.006,.012),.5,c2=(.38,.012,.02),bump=.25,bs=70,coat=.12); pap=mat('бумага',(.90,.84,.72),.8,sss=.12,bump=.05,bs=50); edge=mat('обрез',**dict(gold,r=.36)); rib=mat('лента',(.80,.36,.05),.5,sss=.1); ink=mat('строки',(.20,.16,.13),.9)
    W,H,T=1.18,2.45,.36
    def prof(sg,top): # поперечный профиль страницы от корешка к краю
        return [(sg*W*u,(.02+T*(1-math.exp(-7*u))*(1-.42*u)+.06*math.sin(pi*u)) if top else .0) for u in [i/40 for i in range(41)]]
    for sg in(-1,1):
        up=prof(sg,1); v=[];n=len(up)
        for y in(-H/2,H/2):
            v+=[(x,y,z) for x,z in up]+[(x,y,0) for x,_ in up]
        q=2*n; top=[(i,i+1,q+i+1,q+i) for i in range(n-1)]; mesh('лист',v,top if sg>0 else [f[::-1] for f in top],pap)
        side=[(i,n+i,n+i+1,i+1) for i in range(n-1)]+[(q+i,q+i+1,q+n+i+1,q+n+i) for i in range(n-1)]+[(n-1,2*n-1,q+2*n-1,q+n-1)]; mesh('обрез',v,side,edge,smooth=False)
        cv=[(sg*(W+.09)*u,y,-.02) for u in(0,1) for y in(-H/2-.09,H/2+.09)]; c=mesh('крышка',cv,[(0,2,3,1)],cov,smooth=False); m=c.modifiers.new('t','SOLIDIFY'); m.thickness=.07; m.offset=0; b=c.modifiers.new('b','BEVEL'); b.width=.025; b.segments=4
        zt=lambda u:.02+T*(1-math.exp(-7*u))*(1-.42*u)+.06*math.sin(pi*u)+.004
        for r in range(9):   # строки: четыре короткие строки стиха, ниже текст
            y=H/2-.34-r*.185; a,bb=(.30,.74) if r<3 else (.16,.88); bb=bb if r!=8 else .55
            if r==3: continue
            pts=[(sg*W*(a+(bb-a)*k/16) if sg>0 else -W*(1-(a+(bb-a)*k/16)+.02),y,0) for k in range(17)]; pts=[(x,y,zt(abs(x)/W)) for x,y,_ in pts]
            tube('строка',pts,.011,ink)
    tube('лента',[(0.02,H/2,.06),(.03,0,.09),(.03,-H/2+.1,.08),(.05,-H/2-.10,.02),(.09,-H/2-.42,-.02)],.034,rib)
    E.rotation_euler=(0,0,math.radians(-14)); el,span=60,3.7
if what=='beads':
    # чётки из туласи: короткая петля крупных бусин, бусина Кришны, кисть
    wood=mat('туласи',(.16,.055,.02),.42,c2=(.36,.15,.055),scale=(5,5,14),bump=.18,bs=36,coat=.3); th=mat('нить',(.72,.10,.06),.8,bump=.3,bs=80); K=mat('бусина Кришны',(.20,.07,.025),.38,c2=(.40,.17,.06),scale=(5,5,14),bump=.18,bs=36,coat=.4)
    N=15; C=lambda t:(1.10*math.sin(t)*(1-.16*math.cos(t)),.10*math.sin(2*t),.38+1.30*math.cos(t)); D=[C(tau*k/600) for k in range(601)]; ln=[0]
    for a,b in zip(D,D[1:]): ln.append(ln[-1]+math.dist(a,b))
    def at(s):
        i=min(range(601),key=lambda q:abs(ln[q]-s)); return Vector(D[i]),(Vector(D[min(600,i+3)])-Vector(D[max(0,i-3)])).normalized()
    tube('нить',D[:-1],.03,th,True); gap=ln[-1]/(N+1); s0=ln[-1]/2
    for k in range(1,N+1):
        p,d=at((s0+gap*k)%ln[-1]); r=.232*(1+.03*math.sin(k*2.3)); pr=[(-.80*r,.20*r),(-.84*r,.45*r),(-.62*r,.80*r),(-.25*r,1.0*r),(.25*r,1.0*r),(.62*r,.80*r),(.84*r,.45*r),(.80*r,.20*r)]; b=lathe('бусина',smooth(pr,6),wood,48); b.location=p; b.rotation_mode='QUATERNION'; b.rotation_quaternion=d.to_track_quat('Z','Y')
    p,d=at(s0); r=.31; b=lathe('Кришна',smooth([(-.9*r,.2*r),(-.92*r,.5*r),(-.66*r,.86*r),(0,1.05*r),(.66*r,.86*r),(.92*r,.5*r),(.9*r,.2*r)],8),K,64); b.location=(p.x,p.y,p.z-.05)
    z=p.z-.30; lathe('узел',smooth([(z+.06,.05),(z,.085),(z-.08,.09),(z-.14,.07)],6),th,40).location=(p.x,p.y,0)
    for k in range(70):
        a=random.uniform(0,tau); q=math.sqrt(random.random()); tube('кисть',[(p.x+.06*q*math.cos(a),p.y+.06*q*math.sin(a),z-.12),(p.x+.10*q*math.cos(a),p.y+.10*q*math.sin(a),z-.30),(p.x+.15*q*math.cos(a),p.y+.13*q*math.sin(a),z-.62+random.uniform(-.03,.03))],.011,th)
    E.rotation_euler=(0,0,math.radians(14)); el,span=6,4.0; E.location=(0,0,.10)
if what=='tilaka':
    # брусок гопи-чанданы, на нём тилака: две линии и лист туласи
    clay=mat('гопи-чандана',(.56,.29,.10),.82,c2=(.72,.43,.18),scale=(1.5,1.5,1.5),bump=.35,bs=16,sss=.08); lt=mat('тилака',(1,.93,.78),.6,sss=.15,bump=.16,bs=30)
    def slab(n,poly,h,bev,m,y=0,sg=8):
        cu=bpy.data.curves.new(n,'CURVE'); cu.dimensions='2D'; cu.fill_mode='BOTH'; cu.extrude=h; cu.bevel_depth=bev; cu.bevel_resolution=sg; s=cu.splines.new('POLY'); s.points.add(len(poly)-1)
        for p,q in zip(s.points,poly): p.co=(q[0],q[1],0,1)
        s.use_cyclic_u=True; s.use_smooth=True; o=bpy.data.objects.new(n,cu); cu.materials.append(m); S.collection.objects.link(o); o.rotation_euler=(pi/2,0,0); o.location=(0,y,0); o.parent=E; return o
    sup=lambda a,b,e,N=160:[(a*abs(math.cos(tau*k/N))**(2/e)*(1 if math.cos(tau*k/N)>=0 else -1),b*abs(math.sin(tau*k/N))**(2/e)*(1 if math.sin(tau*k/N)>=0 else -1)) for k in range(N)]
    slab('брусок',sup(1.00,1.60,3.4),.20,.16,clay,sg=14); F=-.375; a=.30; hw=.052; c=[]
    for k in range(21): c.append((-a-.03*(1-k/20),1.22-1.22*k/20+.02))
    for k in range(1,32): q=pi+pi*k/32; c.append((a*math.cos(q),a*math.sin(q)+.02))
    for k in range(21): c.append((a+.03*k/20,1.22*k/20+.02))
    Lf=[];R=[]
    for i,p in enumerate(c):
        p0=c[max(0,i-1)];p1=c[min(len(c)-1,i+1)]; d=math.dist(p0,p1); nx,ny=-(p1[1]-p0[1])/d,(p1[0]-p0[0])/d; Lf.append((p[0]+nx*hw,p[1]+ny*hw)); R.append((p[0]-nx*hw,p[1]-ny*hw))
    cap=lambda p,s,e:[(p[0]+hw*math.cos(s+(e-s)*k/12),p[1]+hw*math.sin(s+(e-s)*k/12)) for k in range(1,12)]
    slab('линии',Lf+cap(c[-1],pi,0)+R[::-1]+cap(c[0],pi,0),.03,.045,lt,F)
    Z=lambda A,t:[(1-t)**3*A[0][i]+3*(1-t)**2*t*A[1][i]+3*(1-t)*t*t*A[2][i]+t**3*A[3][i] for i in(0,1)]; r=[(0,-.34),(.27,-.48),(.25,-.86),(0,-1.20)]
    slab('лист',[tuple(Z(r,k/30)) for k in range(30)]+[(-Z(r,1-k/30)[0],Z(r,1-k/30)[1]) for k in range(30)],.03,.045,lt,F)
    E.rotation_euler=(math.radians(-8),0,math.radians(24)); el,span=8,4.0
if what=='lotus':
    M=bpy.data.materials.new('лепесток'); M.use_nodes=True; t=M.node_tree; L=t.links.new; b=t.nodes['Principled BSDF']; I=b.inputs; I['Roughness'].default_value=.46; I['Subsurface Weight'].default_value=.5; I['Subsurface Radius'].default_value=(.4,.14,.12); I['Subsurface Scale'].default_value=.3; I['Coat Weight'].default_value=.06; I['Transmission Weight'].default_value=.10
    A=lambda n:(lambda q:(setattr(q,'attribute_name',n),q)[1])(t.nodes.new('ShaderNodeAttribute')); h=A('h'); cr=t.nodes.new('ShaderNodeValToRGB'); e=cr.color_ramp.elements; e[0].color=(1,.88,.76,1); e[0].position=.10; e[1].color=(.70,.045,.20,1); e[1].position=1; q=e.new(.55); q.color=(.94,.44,.54,1); q=e.new(.80); q.color=(.82,.13,.32,1)
    vn=A('v'); mt=t.nodes.new('ShaderNodeMath'); mt.operation='MULTIPLY'; mt.inputs[1].default_value=58; sn=t.nodes.new('ShaderNodeMath'); sn.operation='SINE'; L(vn.outputs['Fac'],mt.inputs[0]); L(mt.outputs[0],sn.inputs[0]); mr=t.nodes.new('ShaderNodeMapRange'); mr.inputs['From Min'].default_value=.55; mr.inputs['To Max'].default_value=.22; L(sn.outputs[0],mr.inputs[0]); mx=t.nodes.new('ShaderNodeMix'); mx.data_type='RGBA'; mx.inputs['B'].default_value=(.62,.05,.17,1); L(h.outputs['Fac'],cr.inputs[0]); L(cr.outputs[0],mx.inputs['A']); L(mr.outputs[0],mx.inputs['Factor']); L(mx.outputs['Result'],I['Base Color'])
    bp=t.nodes.new('ShaderNodeBump'); bp.inputs['Strength'].default_value=.22; bp.inputs['Distance'].default_value=.02; L(sn.outputs[0],bp.inputs['Height']); L(bp.outputs[0],I['Normal'])
    G=mat('сердце',(.90,.62,.12),.55,sss=.2,bump=.3,bs=40); T=mat('тычинки',(.95,.70,.20),.5,sss=.25)
    def petal(az,op,Ln,W,cup,curl):
        U,V=30,16; v=[];h=[];g=[]; tw=random.uniform(-.10,.10)
        for i in range(U+1):
            u=i/U; w=W*(math.sin(pi*min(1,.06+.94*u**.80))**.56); ang=op*(1.12-.40*u)-curl*max(0,u-.6)*2
            if i==0: r,z=.16,0
            else: r+=Ln/U*math.sin(ang); z+=Ln/U*math.cos(ang)
            for j in range(V+1):
                s=2*j/V-1; q=s*w; lift=cup*(s*s)*w*(1-.25*u)+.02*math.sin(9*u+4*s+az*5)*u; rr=r-lift*math.cos(ang); zz=z+lift*math.sin(ang)*.9+tw*q*u; v.append((rr*math.cos(az)-q*math.sin(az),rr*math.sin(az)+q*math.cos(az),zz)); h.append(min(1,u*.86+.16*s*s*u)); g.append(s*(1-.35*u)+.02*math.sin(u*8))
        o=mesh('л',v,[(i*(V+1)+j,i*(V+1)+j+1,(i+1)*(V+1)+j+1,(i+1)*(V+1)+j) for i in range(U) for j in range(V)],M,sub=1,solid=.014)
        for n,x in(('h',h),('v',g)): a=o.data.attributes.new(n,'FLOAT','POINT'); a.data.foreach_set('value',x)
    for n,off,op,Ln,W,cup,cu in((8,.0,1.36,1.78,.56,.46,.35),(8,.39,1.08,1.76,.56,.54,.25),(8,.1,.80,1.68,.52,.62,.16),(7,.5,.54,1.50,.46,.70,.10),(6,.2,.34,1.24,.38,.75,.05)):
        for k in range(n): petal(-pi/2+off+tau*k/n+random.uniform(-.05,.05),op*(1+random.uniform(-.05,.05)),Ln*(1+random.uniform(-.04,.04)),W,cup,cu)
    lathe('сердце',smooth([(0,.12),(.42,.27),(.60,.31),(.64,.28),(.65,0)],8),G)
    for k in range(9): a=tau*k/9; ball((.19*math.cos(a),.19*math.sin(a),.655),.035,T,N=12)
    for k in range(60): a=tau*k/60+random.uniform(-.05,.05); q=random.uniform(.40,.52); z=random.uniform(.55,.78); tube('т',[(.22*math.cos(a),.22*math.sin(a),.2),(.36*math.cos(a),.36*math.sin(a),.5),(q*math.cos(a),q*math.sin(a),z)],.010,T); ball((q*math.cos(a),q*math.sin(a),z),.026,T,(1,1,1.8),N=10)
    E.location=(0,0,-.30); el,span=57,4.1
if what=='conch':
    ins=mat('раковина',(.90,.86,.80),.30,c2=(.99,.98,.96),scale=(1.4,1.4,2.4),sss=.35,coat=.45,bump=.05,bs=14); sh=mat('внутри',(.86,.36,.26),.3,c2=(.95,.62,.50),sss=.35,coat=.4)
    # витая раковина: сечение растёт по спирали, вершина в нуле, хвост внизу
    b=.150; T0=-tau*5.2; NT,NP=560,96; v=[]
    for i in range(NT+1):
        th=T0*(1-i/NT); s=math.exp(b*th)
        for j in range(NP):
            p=tau*j/NP; c,q=math.cos(p),math.sin(p)
            r=.46+(.56 if c>0 else .44)*c; z=-1.62+(.74*q if q>0 else 1.72*q)          # плечо вверху, длинный канал внизу
            if q<0: r*=1-.62*(-q)**2.6                                                       # канал сужается к хвосту
            k=max(0,math.cos(p-.72))**9; r+=.10*k; z+=.06*k                                 # плечо
            r+=.012*math.sin(z*26)*(1 if c>0 else 0)                                        # тонкие спиральные рёбра
            v.append((s*r*math.cos(th),s*r*math.sin(th),s*z))
    f=[(i*NP+j,i*NP+(j+1)%NP,(i+1)*NP+(j+1)%NP,(i+1)*NP+j) for i in range(NT) for j in range(NP)]
    o=mesh('раковина',v,f,sh,solid=.06); o.data.materials.append(ins); q=o.modifiers['t']; q.offset=-1; q.material_offset=1; q.material_offset_rim=0
    o.location=(0,0,1.75); o.rotation_euler=(0,0,math.radians(float(sys.argv[5]) if len(sys.argv)>5 else 192)); E.rotation_euler=(math.radians(4),math.radians(-48),0); el,span=10,4.1
cam=bpy.data.cameras.new('c'); cam.type='ORTHO'; cam.ortho_scale=span; o=bpy.data.objects.new('c',cam); a=math.radians(el); o.location=(0,-10*math.cos(a),10*math.sin(a)); o.rotation_euler=(Vector((0,0,0))-o.location).to_track_quat('-Z','Y').to_euler(); S.collection.objects.link(o); S.camera=o
S.render.filepath=out; bpy.ops.render.render(write_still=True)

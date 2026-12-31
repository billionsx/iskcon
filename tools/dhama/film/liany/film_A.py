# 1 = 1 см: семя, капли, росток, сорняки
def sh_(x,y): x=np.asarray(x);y=np.asarray(y); return .55*nsamp(nz,x*70+300,y*70+500)*1.6+.22*nsamp(nz2,x*150,y*150)-.26*np.exp(-((x/.80)**2+(y/.66)**2)**1.4)
ground(60,700,sh_,1,SO); r=np.random.default_rng(5); C=crumbs(SO,14); n=60000; rr=np.abs(r.normal(size=n))**1.2*7+.2; a=r.uniform(0,6.28,n); x=rr*np.cos(a); y=rr*np.sin(a)*1.3+.6; s=.018+.24*r.random(n)**7; k=~((np.hypot(x/.80,y/.62)<1.0)&(s>.030)); x,y,s=x[k],y[k],s[k]; scatter('cr',np.stack([x,y,sh_(x,y)+s*.25],1),r.uniform(0,6.28,len(x)),s,r.integers(0,14,len(x)),C)
nu,nv=420,420; t=np.linspace(0,1,nu); a=np.linspace(0,2*np.pi,nv,endpoint=False); prof=np.sqrt(np.maximum(1-(2*t-1)**2,0))*(1-.13*(2*t-1)); X=(t-.5)*1.12; rad=.36*prof
relief=.010*nsamp(nz,a[None]/6.2832*2047+0*t[:,None],t[:,None]*300)+.004*nsamp(nz2,a[None]/6.2832*2047+0*t[:,None],t[:,None]*500)
seam=np.exp(-(((a[None]-1.98-.10*np.sin(t[:,None]*7))/(.018+.070*sm(t,.40,.85)[:,None]*(1-sm(t,.93,1.)[:,None]*.6))))**2)*sm(t,.34,.60)[:,None]*(1-sm(t,.965,1.))[:,None]; rm=rad[:,None]*(1+relief/.4)-.050*seam*(prof[:,None]>.05)
P=np.stack([np.repeat(X[:,None],nv,1),rm*np.cos(a)[None]*1.04,rm*np.sin(a)[None]*.88],-1); G=Geo(); G.grid(P,np.stack([np.repeat(t[:,None],nv,1),seam],-1),0,True)
M=Mat('seed'); u=M.n('UVMap'); u.uv_map='uv'; q=M.n('SeparateXYZ'); M.l(u.outputs[0],q.inputs[0]); mp=M.n('Mapping'); mp.inputs['Scale'].default_value=(2.4,6,6); M.l(M.obj(),mp.inputs[0]); n1=M.noise(mp.outputs[0],2.2,8,.62,.6); n2=M.noise(M.obj(),30,5,.6); col=M.ramp(n1,[(.28,(.036,.012,.005)),(.50,(.078,.028,.010)),(.72,(.145,.060,.020))]); col=M.mix(M.ramp(q.outputs[0],[(.0,(1,1,1)),(.09,(0,0,0))]),col,(.045,.020,.010)); p=M.n('BsdfPrincipled'); M.val(p,Base_Color=col,Roughness=M.ramp(n2,[(.3,(.16,)*3),(.7,(.27,)*3)]),Specular_IOR_Level=.5,Coat_Weight=.3,Coat_Roughness=.18,Subsurface_Weight=.22,Subsurface_Scale=.12,Normal=M.bump(M.math('ADD',n1,M.math('MULTIPLY',n2,.35)),.10,.012)); p.inputs['Subsurface Radius'].default_value=(1.,.38,.12)
CR=M.n('Value'); CR.outputs[0].default_value=0.
e=M.math('ADD',M.math('MULTIPLY',M.math('MULTIPLY',M.math('POWER',q.outputs[1],2.),7.*GL),CR.outputs[0]),M.math('MULTIPLY',M.ramp(q.outputs[0],[(.35,(0,0,0)),(.95,(1,1,1))]),.006*GL)); p.inputs['Emission Color'].default_value=(1.,.55,.13,1); M.l(e,p.inputs['Emission Strength'])
sd=put(G.mesh('seed',[M.out(p.outputs[0])])); SM=Matrix.Translation((0,0,.06))@Matrix.Rotation(math.radians(-24),4,'Z')@Matrix.Rotation(math.radians(-13),4,'Y')
SUNK=.20; mw=np.array(Matrix.Translation((0,0,-SUNK))@SM); tip0=(mw@np.r_[.30,.02,.30,1])[:3]; tipl=(np.array(SM)@np.r_[.40,0,.30,1])[:3]
light2(tipl+[.05,-.25,.25],5*GL,(1.,.60,.20),.12,lambda Q:.55+.45*sm(Q,1.9,2.4)-.45*sm(Q,3.,4.))
# рыхлая земля подступает к семени, когда его сажают
n=5200; a=r.uniform(0,6.28,n); rr=r.uniform(.42,1.25,n); x=rr*np.cos(a)*1.22; y=rr*np.sin(a); s=.022+.085*r.random(n)**3; hz=.27*np.exp(-((rr-.72)/.26)**2)*(.45+.55*r.random(n)); hz*=np.where(y<-.1,.52,1.); BED=scatter('bed',np.stack([x,y,sh_(x,y)*.6+hz-.02],1),r.uniform(0,6.28,n),s,r.integers(0,14,n),C)
# росток
zt=np.linspace(-3,60,90); P=np.stack([1.5+0*zt,30+0*zt,zt],1); G=Geo(); limb(G,P,np.full(90,7.),.35,0,0,True); gm_=fl.foliage('grass',[(0,(.004,.016,.004)),(.6,(.011,.032,.007)),(1,(.024,.046,.010))],.4); TF=[fl.tuft(20+i,[gm_],50,5.,.9) for i in range(4)]; n=460; x=r.uniform(-34,34,n); y=r.uniform(13,48,n); scatter('gr',np.stack([x,y,0*x-.1],1),r.uniform(0,6.28,n),r.uniform(.28,.62,n),r.integers(0,4,n),TF)
t=np.linspace(0,1,110)[:,None]; z=t*4.55; w_=t**.8; path=np.concatenate([tip0[0]+.36*np.sin(t*7.2)*w_-.10*t,tip0[1]-.30*(1-np.cos(t*7.2))*w_*.6-.05*t,tip0[2]-.12+z],1); out_=np.repeat([[.10,-.95,.30]],110,0)
class Sprout(Vine):
    """росток той же лианы: тонкий, изгибается, пара круглых семядолей, листья сердечком, усики, бутоны и первые цветы"""
    def build(s,path,out,**k):
        G=s.G; L=s.L=np.r_[0,np.cumsum(np.linalg.norm(np.diff(path,axis=0),axis=1))]; s.tot=L[-1]; rad=.046-.024*(L/s.tot); d,N_,B=frame(path)
        a=G.n; tube(G,path,rad,20); s.tag.append((a,G.n,0,np.repeat(path,20,0),np.repeat(L,20),0,0,0,0)); b=L*3.; a=G.n; tube(G,path+(N_*np.cos(b)[:,None]+B*np.sin(b)[:,None])*(rad*.95)[:,None],rad*.12,5,6); s.tag.append((a,G.n,0,np.repeat(path,5,0),np.repeat(L,5),0,0,0,0))
        r=np.random.default_rng(12); up=np.array([0,0,1.]); at=lambda q:np.array([np.interp(q,L,path[:,i]) for i in range(3)]); t=np.linspace(0,1,10)[:,None]; cam_=np.array([0,-1.,.12])
        for k_,sz,dr,ti in((.30,.62,(-.85,-.35,.35),.25),(.31,.58,(.90,-.25,.35),.25),(.44,.98,(.92,-.30,.40),.55),(.53,1.00,(-.90,-.35,.45),.50),(.62,.92,(.75,-.45,.55),.45),(.70,.84,(-.80,-.30,.60),.40),(.78,.72,(.70,-.40,.65),.30),(.85,.58,(-.65,-.35,.75),.20),(.92,.42,(.50,-.35,.9),0.),(.97,.28,(-.40,-.30,1.),-.3)):
            q=k_*s.tot; o=at(q); f=nrm(np.array(dr)); e=o+f*sz*(.62 if k_>.35 else .30); a=G.n; tube(G,o*(1-t)+e*t+up*(.10*sz*np.sin(np.pi*t)),.018*sz+.004,8); ff=nrm(f*[1,.6,0]-up*ti+r.normal(size=3)*.10); bm.leaf(G,e,ff,nrm(up*.55+cam_*.95+f*.10+r.normal(size=3)*.15),sz*.92,r,2); s.add(a,1,o,q,0,np.cross(f,up))
        for k_,dr,l in((.49,(-.9,-.25,.42),1.55),(.58,(.95,-.2,.62),1.7),(.74,(1.,-.25,.55),1.45),(.82,(-.95,-.2,.60),1.4),(.955,(.35,-.2,1.),1.0),(.99,(-.35,-.2,1.),.9)): q=k_*s.tot; o=at(q); a=G.n; bm.tendril(G,o,nrm(np.array(dr)),l,r,.019); s.add(a,4,o,q,0)
        for k_,dr,l,sF in((.58,(-.95,-.65,.10),.80,.44),(.69,(1.,-.60,.18),.78,.42),(.83,(-.85,-.6,.45),.62,.35)):
            q=k_*s.tot; o=at(q); g_=nrm(np.array(dr)); h=o+g_*l; a=G.n; b_=bm.flower(G,h,nrm(g_*.7+cam_*.6),sF,r,2,.95); s.add(a,2,o,q,0,c=h,d=nrm(g_*.7+cam_*.6)); a=G.n; tube(G,o*(1-t)**2+2*t*(1-t)*(o+g_*l*.45+up*.10)+b_*t*t,.011,6); s.add(a,2,o,q,0)
        for k_,dr,l,sF in((.61,(-.55,-.8,.75),.50,.28),(.73,(.95,-.6,.35),.48,.30),(.88,(-.5,-.7,.6),.42,.30),(.93,(.55,-.5,.8),.34,.25),(.97,(.1,-.7,.9),.26,.20)): q=k_*s.tot; o=at(q); g_=nrm(np.array(dr)); a=G.n; tube(G,o+g_*l*t+up*(.05*np.sin(np.pi*t)),.009,6); bm.bud(G,o+g_*l,g_,sF); s.add(a,5,o,q,0)
        PTH.append((path,out))
SPm=creeper_mats()
SP=Sprout(path,out_,'sprout',SPm,gfun=lambda Q:ks(Q,(2.12,0),(2.55,1.35),(3.0,3.1),(3.55,5.6),(3.9,7.6),(4.3,9.5)))
# возраст листа здесь короче: росток маленький
def spos(s,Q):
    g=s.g(Q); a=g-s.q; k=s.k; z=np.ones(len(a),'f4'); tip=np.array([np.interp(min(g,s.tot),s.L,s.path[:,i]) for i in range(3)],'f4'); m=k==0; z[m]=np.where(a[m]>0,(.42+.58*sm(a[m],0,.9))*(.66+.34*sm(a[m],0,4)),0); m=k==1; z[m]=sm(a[m],.02,2.5); m=k==4; z[m]=sm(a[m],.15,2.2); m=k==5; z[m]=sm(a[m],.3,2.4); m=k==2; z[m]=sm(a[m],.35,3.6)
    ride=(k==1)&(s.q<s.tot*.35)&(z<.30); zz=.30*float(sm(g,.25,1.1)); z[ride]=np.maximum(z[ride],zz); X=s.V-s.O; m=(k==1)&(z<.999)&(z>0)
    if m.any(): x=X[m]; ax=nrm(s.ax[m]); th=((1-z[m])*1.25)[:,None]; X[m]=x*np.cos(th)+np.cross(ax,x)*np.sin(th)+ax*(x*ax).sum(1,keepdims=True)*(1-np.cos(th))
    m=(k==2)&(z<.999)&(z>0)&(np.abs(s.D).sum(1)>0)
    if m.any(): op=(.14+.86*sm(z[m],.45,1.))[:,None]; d=s.D[m]; x=s.V[m]-s.C[m]; h=(x*d).sum(1,keepdims=True); rd=x-d*h; X[m]=s.C[m]-s.O[m]+rd*op+d*(h+np.linalg.norm(rd,axis=1,keepdims=True)*(1-op)*.9)
    z=np.where(k==2,sm(z,0,.75),z); P=s.O+X*z[:,None]; b=a<=0; P[b]=np.where((k[b]==0)[:,None],tip,s.O[b]); rb=b&ride; P[rb]=tip+X[rb]*zz; return P.astype('f4')
SP.pos=lambda Q:spos(SP,Q)
# сорняки: сухие, тёмные, без света
wm=fl.foliage('weed',[(0,(.045,.032,.015)),(.6,(.095,.064,.028)),(1,(.060,.062,.024))],.3,.7,.5); WD=[]
for i,(x,y,h,le) in enumerate(((-1.8,-.7,2.5,-.25),(-1.35,1.3,3.1,.10),(1.95,-.7,2.3,.30),(1.75,1.5,3.2,-.05),(-3.1,.7,2.9,-.1),(3.3,.9,2.8,.15),(-.9,2.6,2.6,.1),(.9,3.0,2.9,-.1))):
    rw=np.random.default_rng(40+i); G=Geo(); 
    for j in range(rw.integers(3,6)):
        t=np.linspace(0,1,16)[:,None]; az=rw.uniform(0,6.28); d=np.array([math.cos(az),math.sin(az),0]); l=h*rw.uniform(.55,1.); c=d*(l*.42*t**1.8)+np.array([0,0,1.])*l*t+rw.normal(size=3)*.05*np.sin(t*5); tube(G,c,.050*(1-.7*t[:,0]),7,0)
        for m_ in range(4,16,3):
            o=c[m_]; b_=az+m_*2.4; dd=nrm(np.array([math.cos(b_),math.sin(b_),.55])); sd_=np.array([-math.sin(b_),math.cos(b_),0]); l_=.95*(1-.35*m_/16)*rw.uniform(.7,1.2); u_=np.linspace(0,1,10)[:,None]; mid=o+dd*l_*u_-np.array([0,0,1.])*(l_*.75*u_**2.2); wd=l_*.13*np.sin(np.pi*np.clip(u_*.93+.05,0,1))**.8; tw=u_*rw.uniform(-1.6,1.6); nn_=np.cross(dd,sd_); lat=sd_*np.cos(tw)+nn_*np.sin(tw); G.grid(np.stack([mid-lat*wd+nn_*wd*.35,mid,mid+lat*wd+nn_*wd*.35],1),np.zeros(2),0)
    WD.append((put(G.mesh(f'w{i}',[wm])),x,y,float(sh_(np.array([x]),np.array([y]))[0])-.05,rw.uniform(0,.3),le,rw.uniform(0,6.28)))
WM=Mat('drop'); g_=WM.n('BsdfGlass'); g_.inputs['IOR'].default_value=1.33; g_.inputs['Roughness'].default_value=.0; wmt=WM.out(g_.outputs[0]); bpy.ops.mesh.primitive_uv_sphere_add(segments=32,ring_count=20,radius=1); d=bpy.context.object; me=d.data; bpy.data.objects.remove(d); me.materials.append(wmt); me.shade_smooth(); DR=[]
for i in range(34): an=r.uniform(0,6.28); q_=r.uniform(.75,2.6); xx,yy=q_*math.cos(an),q_*math.sin(an)-.3; s=r.uniform(.022,.07); DR.append((put(me,Matrix()),xx,yy,float(sh_(np.array([xx]),np.array([yy]))[0]),s,1.95+.5*r.random()))
area((-7,9,11),(0,0,0),3,4200,(.62,.78,1.)); area((6,8,12),(0,0,.2),1.6,3200,(1.,.74,.42)); area((-5,-8,9),(0,0,0),4,1000,(1.,.92,.84)); world((.10,.16,.24),.10)
light2((.5,-1.6,2.8),13,(1.,.80,.50),.4,lambda Q:sm(Q,2.4,3.6)); light2((-.9,2.2,3.6),46,(1.,.84,.52),.5,lambda Q:sm(Q,2.5,3.6))
def scene(Q):
    k=sm(Q,.75,1.45); sd.matrix_world=Matrix.Translation((0,0,-SUNK*k))@SM; BED.location=(0,0,-.42*(1-k)); CR.outputs[0].default_value=float(.10+.90*sm(Q,1.95,2.45)); SP.set(Q); SP.ob.hide_render=bool(Q<2.16)
    for o,x,y,z,s0,le,rz in WD:
        up=sm(Q,2.62+s0*.6,3.12+s0*.6); w=sm(Q,3.32+s0*.9,3.95+s0*.5); o.hide_render=bool(up<.01 or w>.985); o.matrix_world=Matrix.Translation((x,y,z-.4*w))@Matrix.Rotation(le+math.copysign(1.15*w,le),4,'Y')@Matrix.Rotation(rz,4,'Z')@Matrix.Diagonal((max(up,.01)*(1-.25*w),)*2+(max(up,.01)*(1-.45*w),1))
    for o,x,y,z,s,t0 in DR: k=float(sm(Q,t0,t0+.25)); o.hide_render=k<.02; o.matrix_world=place(x,y,z+s*1.3*k,s*max(k,.01),0,s*.8*max(k,.01))
def CAM(Q):
    loc=kv(Q,(0,(0,-10.4,4.3)),(.55,(.12,-9.5,3.9)),(1.55,(.45,-8.6,3.3)),(2.55,(.25,-8.2,2.7)),(3.0,(0,-9.6,2.6)),(3.55,(-.4,-11.8,2.9)),(4.4,(-.7,-13.2,3.4))); at_=kv(Q,(0,(0,0,.62)),(.55,(0,0,.55)),(1.55,(.05,0,.45)),(2.55,(.15,0,.85)),(3.0,(.15,0,1.6)),(3.55,(.12,0,2.25)),(4.4,(.08,0,2.6)))
    fo=np.linalg.norm(loc-kv(Q,(0,(0,-.35,.4)),(2.2,(0,-.35,.3)),(3.,(.2,-.2,1.2)),(4.3,(.2,-.2,2.2)))); return dict(loc=loc,at=at_,lens=ks(Q,(0,98),(1.55,92),(2.2,86),(3.0,66),(3.55,62),(4.4,58)),foc=fo,f=ks(Q,(0,.62),(2.5,.60),(3.2,.55),(4.3,.55)))

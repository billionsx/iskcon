CM=creeper_mats(); BK=barkm(); SO=soilm(1. if ST!='semya' else 3.)
TL=fl.foliage('tleaf',[(0,(.006,.022,.008)),(.5,(.012,.038,.012)),(.85,(.022,.058,.016)),(1,(.045,.085,.022))],.30,.24,.6,(1.7,1.9,.7),.6)
def leafcloud(TP,TD,n,sz,cl,seed=2):
    r=np.random.default_rng(seed); i=r.integers(0,len(TP),n); P=TP[i]+r.normal(size=(n,3))*cl*r.uniform(.3,1.2,(n,1)); d=fl.unit(TD[i]*.7+r.normal(size=(n,3))*.55+[0,0,-.30]); v,q=fl.leaves(P,d,r,sz,.40,.22); put(quads('tl',v,q,[TL]))
def backtrees(mind=45,n=16,h=34):
    bk=fl.foliage('bgl',[(0,(.006,.018,.010)),(1,(.022,.045,.018))],.4); T_=[fl.treemesh(f'bt{i}',40+i,[BK,bk],9000,0,.05,levels=4) for i in range(3)]; r=np.random.default_rng(6)
    for i in range(n): x=(i/(n-1)*2-1)*70+r.normal()*4; y=mind+r.uniform(0,60); put(T_[i%3],place(x,y,-1,h*r.uniform(.75,1.25),r.uniform(0,6)))
def soilh(x,y): return .5*nsamp(nz,np.asarray(x)*22+900,np.asarray(y)*22+700)*1.3+.12*nsamp(nz2,np.asarray(x)*70,np.asarray(y)*70)+.55*np.exp(-(np.hypot(x,y)/2.6)**2)-.05
def litter(ext,nc,ng,nl):
    r=np.random.default_rng(3); C=crumbs(SO,8); g=lambda n:(r.normal(size=n)*ext*.55,r.normal(size=n)*ext*.55-1.5)
    x,y=g(nc); s=.03+.16*r.random(nc)**4; scatter('cr',np.stack([x,y,soilh(x,y)+s*.2],1),r.uniform(0,6.28,nc),s,r.integers(0,8,nc),C)
    gr=fl.foliage('grass',[(0,(.008,.028,.006)),(.6,(.022,.055,.010)),(1,(.05,.08,.018))],.4,.5,.5); TF=[fl.tuft(20+i,[gr],46,1.5,.28) for i in range(5)]; x,y=g(ng); k=np.hypot(x,y+1)>2.6; x,y=x[k],y[k]; scatter('gr',np.stack([x,y,soilh(x,y)-.05],1),r.uniform(0,6.28,len(x)),r.uniform(.45,1.2,len(x)),r.integers(0,5,len(x)),TF)
    x,y=g(nl); P=np.stack([x,y,soilh(x,y)+.06],1); v,q=fl.leaves(P,np.concatenate([r.normal(size=(nl,2)),r.normal(size=(nl,1))*.12],1),r,.85,.40,.15); put(quads('fl',v,q,[fl.foliage('dry',[(0,(.05,.030,.012)),(.6,(.10,.055,.018)),(1,(.030,.045,.014))],.2)]))
def along(n,seed,spread=.9,up=1.2):
    """крупинки у самой лианы и рядом, поднимаются вверх"""
    r=np.random.default_rng(seed); A_=np.concatenate([p for p,_ in PTH]); O=np.concatenate([o for _,o in PTH]); i=r.integers(0,len(A_),n); return A_[i]+O[i]*(np.abs(r.normal(size=n))*spread+.15)[:,None]+r.normal(size=(n,3))*spread*.5
def bokeh(a,dep,c,y0,y1,xw,z0,z1,n,foc,ap,amp,seed=11):
    # мягкие круги света далеко за деревом
    r=np.random.default_rng(seed); P=np.stack([r.uniform(-xw,xw,n),r.uniform(y0,y1,n),r.uniform(z0,z1,n)],1); return grains(a,dep,c,P,.05,(1.,.52,.16),amp,foc,ap,rr=.3+r.random(n)**2,seed=seed)
def finish(cam,fogc=(.010,.020,.024),k=.018,k0=30,glow=None,ev=0.,look='AgX - Medium High Contrast',bl=1.):
    S.render.film_transparent=True; bpy.context.view_layer.update(); rgb,pos,dep=(read(A['re']) if 're' in A else render(S,6,4,6,.03)); os.path.exists(OUT.replace('.png','.exr')) or os.link(A['re'],OUT.replace('.png','.exr'))
    import OpenEXR; f=OpenEXR.File(OUT.replace('.png','.exr')); ch=[c.channels for c in f.parts]; al=None
    for C in ch:
        for k_,v in C.items():
            if 'Combined' in k_ and (v.pixels.ndim==3 and v.pixels.shape[-1]==4 or k_.endswith('.A')): al=v.pixels[...,3] if v.pixels.ndim==3 else v.pixels
    al=np.clip(al.astype('f4'),0,1)[...,None]; print('альфа',al.mean()); de=cv2.erode(dep,np.ones((3,3),'u1'))
    if ST in('plody','maha','stvol'): q=rgb[...,1]/np.maximum(rgb[...,0],1e-4); m=(1-sm(q,.20,.42))*sm(rgb[...,0]/np.maximum(rgb[...,2],1e-4),2.,4.); rgb=rgb*np.stack([1-.22*m,1-.62*m,1+.35*m],-1).astype('f4')   # рубин глубже
    h,w=dep.shape; yy,xx=np.mgrid[0:h,0:w].astype('f4'); f=1-np.exp(-np.maximum(de-k0,0)*k); f[de>1e4]=0; bg=np.ones((h,w,1),'f4')*np.array(fogc,'f4')
    for (cx,cy,rx,ry,c,a) in (glow or []): bg=bg+(a*np.exp(-(((xx/w-cx)/rx)**2+((yy/h-cy)/ry)**2)))[...,None]*np.array(c,'f4')
    dd=cv2.dilate(np.where(dep>1e4,0,dep).astype('f4'),np.ones((3,3),'u1')); ff=1-np.exp(-np.maximum(dd-k0,0)*k); fd=1-np.exp(-np.maximum(np.where(dep>1e4,0,dep)-k0,0)*k); ed=np.clip(fd-f,0,1)*.72+np.clip(ff-np.maximum(fd,f),0,1)*.18   # край листа перед дымкой: без тёмной каймы
    ed=ed[...,None]*al; f=f[...,None]*al; return rgb*(1-f/np.maximum(al,1e-4))+bg*(f+ed+1-al),dep
def out(a,ev,bl=1.):
    a=bloom(a,.75,((.0028,.20*bl),(.010,.15*bl),(.040,.12*bl),(.12,.05*bl))); h,w=a.shape[:2]
    yy,xx=np.mgrid[0:h,0:w].astype('f4')
    if not PT: a=a*(.10+.90*sm(xx/w,.20,.50))[...,None]
    if PT and ST in('maha','stvol'): a=a*(1-.85*sm(yy/h,.84,1.))[...,None]
    tone(S,a,ev)
sh=lambda x: (0,0) if PT else (x,0)
if ST=='stvol':
    G,big,TP,TD,_=tamala(False); put(G.mesh('trunk',[BK])); P,r=big[0]
    ground(90,420,soilh,1,SO); litter(16,12000,5200,260); backtrees()
    p,o=helix(P,r*1.12,2.4,24.5,4.1,-2.2,.16); s0=np.array([1.55,-4.4,soilh(np.array([1.55]),np.array([-4.4]))[0]-.1]); t=np.linspace(0,1,60)[:,None]; d0=nrm(p[3]-p[0]); D=np.linalg.norm(p[0]-s0); c1=s0+np.array([-.2,.3,1.9]); c2=p[0]-d0*D*.45; pr=s0*(1-t)**3+3*t*(1-t)**2*c1+3*t*t*(1-t)*c2+p[0]*t**3; path=np.concatenate([pr[:-1],p]); oo=np.concatenate([nrm(o[0]*t[:-1]+np.array([0,-.6,.6])*(1-t[:-1])),o])
    cam=np.array([0,-27,8.]) if PT else np.array([0,-25,8.]); V=Geo(); vine(V,path,oo,R,.17,.06,.47,.80,pf=.20,pb=.20,pt=.40,cam=cam)
    p2,o2=helix(P,r*1.12,9.,24.,6.2,1.1,.13,sg=-1); vine(V,p2,o2,R,.06,.025,.62,.56,pf=.24,pb=.2,pt=.5,cam=cam); put(V.mesh('vine',CM))
    for i in range(6,len(path),34): light(path[i]+oo[i]*.55,22*GL,(1.,.66,.25),.35)
    area((-13,11,22),(0,0,11),5,24000,(.50,.72,1.)); area((12,12,20),(0,0,11),4,26000,(1.,.66,.30)); area((-14,-18,22),(0,0,9),7,7500,(.95,.90,.92)); world((.10,.16,.24),.10)
    c=camera(S,cam,(0,0,9.3) if PT else (0,0,8.2),44 if PT else 34,sh(-.17),.22,26 if PT else 24)
    a,dep=finish(c,(.0016,.0042,.0065),.026,31,[(.5 if PT else .67,.30,.46 if PT else .26,.30 if PT else .55,(.022,.034,.038),1.),(.5 if PT else .67,.40,.24 if PT else .13,.36 if PT else .6,(.050,.030,.010),1.)])
    a=grains(a,dep,c,along(2600,1,.55),.026,(1.,.58,.18),7.,26,.05); r_=np.random.default_rng(8); a=grains(a,dep,c,np.stack([r_.normal(0,4,150),r_.uniform(-9,6,150),r_.uniform(0,20,150)],1),.026,(1.,.64,.26),2.2,26,.13,seed=2); a=bokeh(a,dep,c,20,60,44,2,38,80,26,.8,.50); out(a,float(A.get('ev',.6)))

if ST=='semya':
    # крупно: 1 = 1 см. Семя лежит в тёмной влажной земле, сквозь трещинку виден свет
    def sh_(x,y): x=np.asarray(x);y=np.asarray(y); return .55*nsamp(nz,x*70+300,y*70+500)*1.6+.22*nsamp(nz2,x*150,y*150)-.26*np.exp(-((x/.80)**2+(y/.66)**2)**1.4)
    ground(60,700,sh_,1,SO); r=np.random.default_rng(5); C=crumbs(SO,14); n=60000; rr=np.abs(r.normal(size=n))**1.2*7+.2; a=r.uniform(0,6.28,n); x=rr*np.cos(a); y=rr*np.sin(a)*1.3+.6; s=.018+.24*r.random(n)**7; k=~((np.hypot(x/.80,y/.62)<1.0)&(s>.030)); x,y,s=x[k],y[k],s[k]; scatter('cr',np.stack([x,y,sh_(x,y)+s*.25],1),r.uniform(0,6.28,len(x)),s,r.integers(0,14,len(x)),C)
    # семя: овал с острым носиком, рубчиком, продольным рельефом
    nu,nv=420,420; t=np.linspace(0,1,nu); a=np.linspace(0,2*np.pi,nv,endpoint=False); prof=np.sqrt(np.maximum(1-(2*t-1)**2,0))*(1-.13*(2*t-1)); X=(t-.5)*1.12; rad=.36*prof
    relief=.010*nsamp(nz,a[None]/6.2832*2047+0*t[:,None],t[:,None]*300)+.004*nsamp(nz2,a[None]/6.2832*2047+0*t[:,None],t[:,None]*500)
    seam=np.exp(-(((a[None]-1.98-.10*np.sin(t[:,None]*7))/(.018+.070*sm(t,.40,.85)[:,None]*(1-sm(t,.93,1.)[:,None]*.6))))**2)*sm(t,.34,.60)[:,None]*(1-sm(t,.965,1.))[:,None]; rm=rad[:,None]*(1+relief/.4)-.050*seam*(prof[:,None]>.05)
    P=np.stack([np.repeat(X[:,None],nv,1),rm*np.cos(a)[None]*1.04,rm*np.sin(a)[None]*.88],-1); G=Geo(); G.grid(P,np.stack([np.repeat(t[:,None],nv,1),seam],-1),0,True)
    M=Mat('seed'); u=M.n('UVMap'); u.uv_map='uv'; q=M.n('SeparateXYZ'); M.l(u.outputs[0],q.inputs[0]); mp=M.n('Mapping'); mp.inputs['Scale'].default_value=(2.4,6,6); M.l(M.obj(),mp.inputs[0]); n1=M.noise(mp.outputs[0],2.2,8,.62,.6); n2=M.noise(M.obj(),30,5,.6); col=M.ramp(n1,[(.28,(.036,.012,.005)),(.50,(.078,.028,.010)),(.72,(.145,.060,.020))]); col=M.mix(M.ramp(q.outputs[0],[(.0,(1,1,1)),(.09,(0,0,0))]),col,(.045,.020,.010)); p=M.n('BsdfPrincipled'); M.val(p,Base_Color=col,Roughness=M.ramp(n2,[(.3,(.16,)*3),(.7,(.27,)*3)]),Specular_IOR_Level=.5,Coat_Weight=.3,Coat_Roughness=.18,Subsurface_Weight=.22,Subsurface_Scale=.12,Normal=M.bump(M.math('ADD',n1,M.math('MULTIPLY',n2,.35)),.10,.012)); p.inputs['Subsurface Radius'].default_value=(1.,.38,.12)
    e=M.math('ADD',M.math('MULTIPLY',M.math('POWER',q.outputs[1],2.),7.*GL),M.math('MULTIPLY',M.ramp(q.outputs[0],[(.35,(0,0,0)),(.95,(1,1,1))]),.006*GL)); p.inputs['Emission Color'].default_value=(1.,.55,.13,1); M.l(e,p.inputs['Emission Strength'])
    sd=put(G.mesh('seed',[M.out(p.outputs[0])])); sd.matrix_world=Matrix.Translation((0,0,.06))@Matrix.Rotation(math.radians(-24),4,'Z')@Matrix.Rotation(math.radians(-13),4,'Y'); mw=np.array(sd.matrix_world); tip=(mw@np.r_[.40,0,.30,1])[:3]
    light(tip+[.05,-.25,.25],5*GL,(1.,.60,.20),.12)
    # подножие тамалы за семенем, не в фокусе
    zt=np.linspace(-3,60,90); P=np.stack([1.5+0*zt,30+0*zt,zt],1); G=Geo(); limb(G,P,np.full(90,7.),.35,0,0,True); T=put(G.mesh('trunk',[BK])); gm_=fl.foliage('grass',[(0,(.008,.030,.006)),(.6,(.022,.060,.010)),(1,(.05,.09,.018))],.4); TF=[fl.tuft(20+i,[gm_],50,5.,.9) for i in range(4)]; n=420; x=r.uniform(-34,34,n); y=r.uniform(9,44,n); scatter('gr',np.stack([x,y,0*x-.1],1),r.uniform(0,6.28,n),r.uniform(.5,1.2,n),r.integers(0,4,n),TF)
    # капли влаги у семени
    WM=Mat('drop'); g_=WM.n('BsdfGlass'); g_.inputs['IOR'].default_value=1.33; g_.inputs['Roughness'].default_value=.0; wm=WM.out(g_.outputs[0]); bpy.ops.mesh.primitive_uv_sphere_add(segments=32,ring_count=20,radius=1); d=bpy.context.object; me=d.data; bpy.data.objects.remove(d); me.materials.append(wm); me.shade_smooth()
    for i in range(34): an=r.uniform(0,6.28); q_=r.uniform(.75,2.6); xx,yy=q_*math.cos(an),q_*math.sin(an)-.3; s=r.uniform(.022,.07); put(me,place(xx,yy,float(sh_(np.array([xx]),np.array([yy]))[0])+s*1.3,s,0,s*.8))
    area((-7,9,11),(0,0,0),3,4200,(.62,.78,1.)); area((6,8,12),(0,0,.2),1.6,3200,(1.,.74,.42)); area((-5,-8,9),(0,0,0),4,1000,(1.,.92,.84)); world((.10,.16,.24),.10)
    cam=np.array([0,-9.4,4.1]) if PT else np.array([0,-9.,3.4]); c=camera(S,cam,(0,0,.55) if PT else (0,0,.42),88 if PT else 62,(0,.03) if PT else (-.17,.02),.62,float(np.linalg.norm(cam-[0,-.35,.4])))
    a,dep=finish(c,(.0012,.0032,.0050),.05,22,[(.5 if PT else .67,.20,.5 if PT else .3,.30,(.030,.026,.014),1.)])
    r_=np.random.default_rng(9); q_=r_.normal(size=(260,3))*[.5,.4,.0]+[0,0,0]; h_=r_.random(260)**1.4*4.2; P=tip+q_*(.25+.35*h_)[:,None]+np.stack([0*h_,0*h_,h_],1); fo=float(np.linalg.norm(cam-[0,-.35,.4])); a=grains(a,dep,c,P,.013,(1.,.60,.20),5.,fo,.030); out(a,float(A.get('ev',.6)),1.2)

def rays(a,cx,cy,amt,n=6,k=.05):
    """лучи: яркое растягивается от середины сияния"""
    h,w=a.shape[:2]; b=cv2.resize(np.minimum(np.maximum(a-.35,0),4),(w//4,h//4),interpolation=cv2.INTER_AREA)
    for i in range(n): M=cv2.getRotationMatrix2D((cx*w/4,cy*h/4),0,1+k*2**i*.5); b=.5*b+.5*cv2.warpAffine(b,M,(b.shape[1],b.shape[0]))
    yy=np.mgrid[0:h,0:w][0]/h; return a+cv2.resize(cv2.GaussianBlur(b,(0,0),w/900),(w,h),interpolation=cv2.INTER_CUBIC)*(amt*(1-sm(yy,.60,.76)))[...,None]
if ST=='plody':
    # выше по стволу: лиана густая, зрелые плоды премы светятся изнутри
    G,big,TP,TD,_=tamala(False); put(G.mesh('trunk',[BK])); P,r=big[0]; backtrees(40,18,60)
    cam=np.array([1.2,-19,13.4]) if PT else np.array([1.,-17.5,14.2]); V=Geo()
    for z0,z1,pi_,ph,r0,st,ls,pr,sg in ((6.,33.,3.5,-2.4,.16,.50,.66,.40,1),(9.,33.,4.8,.6,.08,.55,.54,.28,-1)):
        p,o=helix(P,r*1.12,z0,z1,pi_,ph,.12+.10*(sg<0),sg=sg); vine(V,p,o,R,r0,r0*.7,st,ls,pf=.22,pr=pr,pb=.14,pt=.45,cam=cam,fs=1.15,tip=False)
        for i in range(8,len(p),26): light(p[i]+o[i]*.6,13*GL,(1.,.60,.20),.3)
    for P_,r_ in big[1:9]:
        if P_[0][2]<31 and len(P_)>5: q0=min(16.,np.linalg.norm(np.diff(P_,axis=0),axis=1).sum()-.3); p,o=helix(P_,r_*1.12,.2,q0,2.9,R.uniform(0,6),.09); (vine(V,p,o,R,.08,.03,.60,.62,pf=.22,pr=.30,pb=.16,pt=.5,cam=cam,fs=1.4) if len(p)>12 else None)
    put(V.mesh('vine',CM)); 
    tb=(TP[:,2]<40)&(TP[:,1]>1.)&False; 
    if tb.sum()>5: leafcloud(TP[tb],TD[tb],3500,1.05,1.0)
    ce=np.array([0,0,15.2]); area((-10,9,24),ce,4,13000,(.50,.72,1.)); area((9,9,22),ce,3.5,16000,(1.,.68,.32)); area((-9,-15,24),ce,5,3600,(1.,.92,.86)); world((.10,.16,.24),.10)
    c=camera(S,cam,(.12,0,15.3) if PT else (0,0,15.3),47 if PT else 47,sh(-.17),.30,17.6 if PT else 16.2)
    a,dep=finish(c,(.0020,.0050,.0070),.03,23,[(.5 if PT else .67,.40,.55 if PT else .30,.30 if PT else .62,(.026,.028,.020),1.)])
    a=grains(a,dep,c,along(2400,1,.5),.017,(1.,.58,.18),7.,17.,.035)
    a=bokeh(a,dep,c,14,44,34,2,40,95,17.,.55,.62)
    # нектар: светлые капли у зрелых плодов
    fr=np.array([f for f,_ in FR]); r_=np.random.default_rng(3); i=r_.integers(0,len(fr),260); a=grains(a,dep,c,fr[i]+r_.normal(size=(260,3))*[.10,.10,0]-np.stack([0*i,0*i+.1,r_.random(260)**1.6*2.2],1),.016,(1.,.50,.16),6.,17.,.03,seed=4); out(a,float(A.get('ev',.6)))
if ST=='maha':
    # после премы: новые усики и лианы обвили всю крону, сияние переполняет дерево
    ramp_set(CM[0],[(.045,.115,.016),(.085,.165,.022),(.17,.21,.028),(.34,.27,.035)]); em(CM[0],(1.,.62,.17),.05*GL,'Red',.9*GL); em(CM[2],(1.,.84,.55),.42*GL); 
    G,big,TP,TD,T=tamala(True); put(G.mesh('trunk',[BK])); ground(110,420,soilh,1,SO); litter(34,2500,11000,200); backtrees(60,18,46); leafcloud(TP,TD,int(24000 if PT else 36000),1.15,1.15)
    cam=np.array([0,-78,17.]) if PT else np.array([0,-74,15.]); P,r=big[0]; V=Geo()
    for z0,ph,sg,r0,ls in ((1.8,-2.2,1,.20,.82),(6.,1.6,-1,.10,.66)): p,o=helix(P,r*1.12,z0,24.4,4.4,ph,.14,sg=sg); vine(V,p,o,R,r0,r0*.5,.60,ls,pf=.20,pr=.10,pb=.12,pt=.4,det=0,tip=False)
    for P_,r_ in big[1:]:
        q0=np.linalg.norm(np.diff(P_,axis=0),axis=1).sum()
        if q0>2.5: p,o=helix(P_,r_*1.12,.1,q0-.1,3.2,R.uniform(0,6),.12,sg=R.choice([-1,1])); vine(V,p,o,R,.10,.04,.62,.92,pf=.26,pr=.15,pb=.12,pt=.4,det=0)
    CC=TP.mean(0); hi=TP[np.argsort(-np.linalg.norm((TP-CC)*[1,1,.9],axis=1))[:int(len(TP)*.75)]]
    # новые лианы свисают из кроны и тянутся усиками
    for j in R.choice(len(hi),min(int(A.get('nh',230)),len(hi)),replace=False):
        o0=hi[j]; ou=nrm((o0-CC)*[1,1,.25]); L_=R.uniform(3.5,11)*(1.15 if o0[2]<CC[2]+4 else .7); L_=min(L_,o0[2]-9); t=np.arange(0,L_,.18); k=t/L_; p=o0+ou*(1.7*np.sin(k*1.9))[:,None]+np.stack([.45*np.sin(t*.9+j),.45*np.cos(t*.8+j),-t+1.1*np.sin(np.minimum(k*3.2,3.14))],1); (vine(V,p,np.repeat(ou[None],len(p),0)+np.stack([.5*np.sin(t*1.7),.5*np.cos(t*1.7),0*t],1),R,.07,.025,.58,.85,pf=.28,pr=.15,pb=.14,pt=.45,det=0,hang=True) if (abs(p[:,0]).min()>4.5 or p[:,2].min()>21) or p[:,1].mean()>2 else None)
    # лианы поверх кроны
    ex=(TP.max(0)-TP.min(0))/2*[.96,.96,.98]; ce=(TP.max(0)+TP.min(0))/2
    for j in range(14): t=np.linspace(0,1,230); a0=R.uniform(0,6.28); th=a0+(3.2+R.random()*2)*t*R.choice([-1,1]); el=-.35+1.75*t+.18*np.sin(t*17+j); n_=np.stack([np.cos(el)*np.cos(th),np.cos(el)*np.sin(th),np.sin(el)],1); p=ce+n_*ex*(1.0+.05*np.sin(t*23+j))[:,None]; vine(V,p,n_,R,.09,.03,.66,.95,pf=.26,pr=.14,pb=.12,pt=.5,det=0)
    put(V.mesh('vine',CM)); print('вершин лианы',V.n)
    for j in R.choice(len(TP),26,replace=False): light(CC+(TP[j]-CC)*.72,1300*GL,(1.,.62,.22),1.6)
    for z in (5,10,15,20): light((2.6*math.cos(z),-2.8,z),110*GL,(1.,.62,.22),.8)
    area((-34,30,52),CC,14,150000,(.62,.74,1.)); area((30,34,48),CC,12,230000,(1.,.70,.34)); area((-30,-60,50),(0,0,24),20,62000,(1.,.90,.80)); world((.10,.15,.22),.10)
    c=camera(S,cam,(0,0,25.) if PT else (0,0,24.),33 if PT else 23.,sh(-.17))
    cy=.40 if PT else .42; a,dep=finish(c,(.0022,.0050,.0068),.022,92,[(.5 if PT else .67,cy,.62 if PT else .34,.33 if PT else .62,(.090,.043,.008),1.),(.5 if PT else .67,cy,.36 if PT else .185,.185 if PT else .36,(1.05,.56,.105),1.)])
    a=grains(a,dep,c,along(9000,1,1.0),.050,(1.,.60,.20),6.,None); r_=np.random.default_rng(8); q=r_.normal(size=(1500,3))*ex*.85+ce; a=grains(a,dep,c,q,.055,(1.,.68,.30),4.,None,seed=2); x_=r_.uniform(-1,1,(420,3))*[ex[0]*1.2,14,1]; x_[:,2]=r_.uniform(.3,20,420); a=grains(a,dep,c,x_,.045,(1.,.64,.25),3.,None,seed=3)
    a=rays(a,.5 if PT else .67,cy,.34); a=a*np.array([1.05,1.,.86],'f4'); out(a,float(A.get('ev',.45)),1.3)

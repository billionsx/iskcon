# лианы на стволе: одни и те же в сценах BC и D. Главная идёт от земли, вторая вплетается на мане, молодые побеги выходят на снехе
RV=np.random.default_rng(21); sg0=soilh(np.array([1.55]),np.array([-4.4]))[0]-.1; s0=np.array([1.55,-4.4,sg0]); VN=[]; TI=[]; V=[]
t=np.linspace(0,1,60); PH0=float(A.get('ph',-2.2)); p,o=helix(P0,r0_*1.12,5.0,min(34.,np.linalg.norm(np.diff(P0,axis=0),axis=1).sum()-.4),4.0,PH0,.14); t=np.linspace(0,1,60)[:,None]; d0=nrm(p[3]-p[0]); D_=np.linalg.norm(p[0]-s0); c1=s0+np.array([.75,-.35,2.7]); c2=p[0]-d0*D_*.40+np.array([.15,-.9,-.2]); pr=s0*(1-t)**3+3*t*(1-t)**2*c1+3*t*t*(1-t)*c2+p[0]*t**3; path=np.concatenate([pr[:-1],p]); oo=np.concatenate([nrm(o[0]*t[:-1]+np.array([0,-.6,.6])*(1-t[:-1])),o]); Lp=np.r_[0,np.cumsum(np.linalg.norm(np.diff(path,axis=0),axis=1))]; TOT=Lp[-1]; print('длина главной лианы',TOT)
hz=lambda z:float(np.interp(z,path[60:,2],Lp[60:]))      # длина, на которой лиана достигает высоты z
J_=Lp[59]; print('до ствола',J_); GM=lambda Q:ks(Q,(3.8,J_*.62),(4.3,J_*.74),(4.75,J_*.92),(5.15,J_+2.),(5.55,hz(7.4)),(6.0,hz(9.6)),(6.3,hz(12.6)),(6.55,hz(15.5)),(7.0,hz(20.5)),(7.5,hz(26.)),(8.0,TOT+12))
MV=Vine(path,oo,'main',tf=6.86,tp=7.88,gfun=GM,R=RV,r0=.10,r1=.060,step=.36,ls=.66,pf=.34,pr=.13,pb=.14,pt=.50,cam=np.array([0,-24,14.]),fs=1.0,tip=False,big=1.35); MV.young=True; TI.append(Tip(MV,1.0)); V.append(MV)
p2,o2=helix(P0,r0_*1.12,8.5,32.,5.2,1.1,.22,sg=-1); W2=Vine(p2,o2,'weave',t=(9.72,10.62),R=RV,r0=.060,r1=.038,step=.42,ls=.54,pf=.36,pr=.09,pb=.14,pt=.55,cam=np.array([0,-24,14.]),fs=1.1,tip=False); V.append(W2); TI.append(Tip(W2,.8,2))
# молодые побеги с усиками
for j in range(22):
    z=9.+j*1.0+RV.uniform(-.3,.3); i=int(np.argmin(np.abs(path[60:,2]-z)))+60; i=min(i+int(RV.uniform(-50,50)),len(path)-2); o_=nrm(oo[i]+[0,0,.35]); b=nrm(np.cross(o_,[0,0,1.]))*RV.choice([-1,1]); l=RV.uniform(2.2,4.0); t=np.linspace(0,1,40)[:,None]; q=path[i]+o_*(l*.55*np.sin(t*1.7))+b*(l*.50*t**1.4)+np.array([0,0,1.])*(l*(.62*t-.42*t**3)); t0=8.86+.38*RV.random(); t0=float(np.interp(Lp[i],[GM(x) for x in np.linspace(4.4,7.6,80)],np.linspace(4.4,7.6,80)))+.10+.15*RV.random() if j%3==1 else t0; v=Vine(q,np.repeat((o_*.5+[0,-.5,.5])[None],40,0),f'sh{j}',t=(t0,t0+.75),R=RV,r0=.034,r1=.014,step=.32,ls=.48,pf=.34,pr=0,pb=.25,pt=.80,cam=np.array([0,-24,14.])); V.append(v); TI.append(Tip(v,.55,10+j))
RIP=[(n,[tuple(e.color) for e in n.color_ramp.elements]) for n in CM[3].node_tree.nodes if n.type=='VALTORGB']; GRN=(.16,.22,.03,1); GLD=(.62,.27,.03,1)
def ripe(k):      # плод: зелёный, золотой, рубиновый
    for n,c in RIP[-2:]:
        for e,x in zip(n.color_ramp.elements,c): a=np.array(GRN)*(1-sm(k,0,.5))+np.array(GLD)*sm(k,0,.5); y=a*(1-sm(k,.45,1.))+np.array(x)*sm(k,.45,1.); e.color=tuple(float(v) for v in y)
def vines(Q):
    for v in V: v.set(Q)
    for t in TI: t.set(Q)
    ripe(float(sm(Q,8.0,8.62)))
def PTS(): A_=np.concatenate([p for p,_ in PTH[:2]]); O_=np.concatenate([o for _,o in PTH[:2]]); return dict(path=path,out=oo,Lp=Lp,fr=np.array([f for f,_ in FR]) if FR else np.zeros((1,3)),p2=p2,o2=o2,gq=np.linspace(3.8,8.4,300),gg=np.array([GM(q) for q in np.linspace(3.8,8.4,300)]))

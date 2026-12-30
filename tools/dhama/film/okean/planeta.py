# Планета в золотой преме: от Маяпура расходится спираль тайфуна, золотой вал заливает океаны и материки.
#   python3 planeta.py kind=planet|planetloop scr=d|m n=0-180 out=dir [ss=1.2]     planet — по прокрутке, planetloop — живая петля
import sys,os,time,math,numpy as np,cv2
A=dict(x.split('=',1) for x in sys.argv[1:] if '=' in x); KIND=A.get('kind','planet'); SCR=A.get('scr','d'); SS=float(A.get('ss',1.2)); OUT=A.get('out','oc/t'); os.makedirs(OUT,exist_ok=True); cv2.setNumThreads(int(A.get('th',2)))
W,H=(1600,912) if SCR=='d' else (864,1872); w,h=int(W*SS),int(H*SS); CX,CY,R0=(.735*W,.525*H,.395*H) if SCR=='d' else (.5*W,.70*H,.415*W); LOOP=180
E=A.get('earth','apps/web/public/media/earth/'); LAND=(cv2.imread(E+'land.webp')[...,::-1].astype('f4')/255)**2.2; FORM=cv2.imread(E+'form.webp',0).astype('f4')/255
ELEV=cv2.GaussianBlur(cv2.resize(FORM[:512],(2048,1024),interpolation=cv2.INTER_CUBIC),(0,0),1.6); DRY=cv2.GaussianBlur(1-cv2.resize(FORM[512:],(2048,1024),interpolation=cv2.INTER_CUBIC),(0,0),1.8)
sm=lambda x,a,b:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1)); nz=lambda v:v/np.linalg.norm(v)
def fbm(hh,ww,cy,cx,seed,o=5,g=.55):      # по кругу без шва
    r=np.random.default_rng(seed); a=np.zeros((hh,ww),'f4'); s=0;q=1.
    for i in range(o):
        ny,nx=cy*2**i,cx*2**i; z=r.random((ny,nx)).astype('f4'); z=np.pad(z,2,mode='wrap'); b=cv2.resize(z,((nx+4)*(ww//nx),(ny+4)*(hh//ny)),interpolation=cv2.INTER_CUBIC); a+=q*b[2*(hh//ny):2*(hh//ny)+hh,2*(ww//nx):2*(ww//nx)+ww]; s+=q; q*=g
    a/=s; return (a-a.mean())/a.std()
N1=fbm(1024,1024,4,4,3); N2=fbm(1024,1024,8,8,4); N3=fbm(1024,1024,4,8,9,6,.6)
def tx(T,u,v): return cv2.remap(T,((u%1)*T.shape[1]).astype('f4'),((v%1)*T.shape[0]).astype('f4'),cv2.INTER_LINEAR,borderMode=cv2.BORDER_WRAP)
def ll(lat,lon): a,b=math.radians(lat),math.radians(lon); return np.array([math.cos(a)*math.cos(b),math.cos(a)*math.sin(b),math.sin(a)])
MAY=ll(23.4,88.4); SUN=nz(np.array([.42,.55,.72])); yy,xx=np.mgrid[0:h,0:w].astype('f4'); xx=(xx+.5)/SS; yy=(yy+.5)/SS
st=np.random.default_rng(8); STAR=np.zeros((h,w),'f4'); k=700; STAR[(st.random(k)*h).astype(int),(st.random(k)*w).astype(int)]=st.random(k)**5*2.2; STAR=cv2.GaussianBlur(STAR,(0,0),.75*SS)*2.4
e1=nz(np.cross(np.array([0,0,1.]),MAY)); e2=np.cross(MAY,e1)
def frame(n):
    if KIND=='planet': p=n/(LOOP-1); z=math.exp(math.log(7.)*(1-float(sm(np.float64(n),0,96)))); fr=.62+.22*float(sm(np.float64(n),16,96))+2.0*float(sm(np.float64(n),78,179)); tt=((n+1)%LOOP)/LOOP
    else: p=1.; z=1.; fr=9.; tt=n/LOOP
    zz=float(sm(np.float64(z),1.,5.)); R=R0*z; cx=CX*(1-zz)+W*.5*zz; cy=CY*(1-zz)+(H*.52)*zz; lat=15*(1-zz)+23*zz; lon=80*(1-zz)+88*zz
    c=ll(lat,lon); ex=nz(np.cross(np.array([0,0,1.]),c)); ey=np.cross(c,ex); x=(xx-cx)/R; y=-(yy-cy)/R; r2=x*x+y*y; r=np.sqrt(r2); on=np.clip((1-r)*R*SS/1.2+.5,0,1); Z=np.sqrt(np.clip(1-r2,1e-4,1)); s=np.maximum(r,1.); X,Y=x/s,y/s
    G=[X*ex[i]+Y*ey[i]+Z*c[i] for i in range(3)]; u=(np.arctan2(G[1],G[0])/(2*np.pi)+.5)*2048-.5; v=(.5-np.arcsin(np.clip(G[2],-1,1))/np.pi)*1024-.5; f=lambda T:cv2.remap(T,u.astype('f4'),v.astype('f4'),cv2.INTER_LINEAR,borderMode=cv2.BORDER_WRAP)
    dl=np.arccos(np.clip(sum(G[i]*MAY[i] for i in range(3)),-1,1)); ph=np.arctan2(sum(G[i]*e2[i] for i in range(3)),sum(G[i]*e1[i] for i in range(3)))/(2*np.pi); lg=np.log(dl+.06); sp=ph+.20*lg; far=np.clip((dl-.35)/1.1,0,1)      # закрутка тайфуна
    dry=f(DRY); elev=f(ELEV); T2=2*np.pi*tt
    # вода: закрученный шум течёт наружу двумя сменяющимися слоями, поверх идут кольцевые валы
    def flow(T,a,b,sh): q0,q1=tt%1,(tt+.5)%1; k0=1-abs(2*q0-1); return tx(T,sp*a,dl*b-q0*sh)*k0+tx(T,sp*a+.37,dl*b+.21-q1*sh)*(1-k0)
    big=flow(N1,2,.55,.22); mid=flow(N2,3,1.1,.40); fine=flow(N2,6,2.6,.7); det=min(1.,z/2.5)
    wob=big*.55+mid*.22; ring=np.sin(dl*17-4*T2+wob*1.5+ph*2*np.pi*2); ring2=np.sin(dl*41-9*T2+wob*2.6-ph*2*np.pi*3); hgt=(.45*np.maximum(ring,-.4)+.13*ring2)*(1-.35*far)+.40*big+.24*mid*(1-.5*far)+.10*fine*(1+det)*(1-.75*far)
    # край потопа
    e=fr*(1+.10*np.cos(2*np.pi*(2*ph)+3.2*lg))+.075*big+.035*mid-dl; ins=sm(e,-.012,.02); crest=np.exp(-((e-.035)/.045)**2)
    H_=(hgt*.0125*(.35+.65*np.minimum(dl*3,1))+.030*crest+(elev*.085+dry*.020))*ins+elev*.05*(1-ins); H_=cv2.GaussianBlur(H_.astype('f4'),(0,0),.8*SS); gy,gx=np.gradient(H_); q=R*SS*1.0; gx=gx*q; gy=-gy*q
    nx=X-gx*Z; ny=Y-gy*Z; nz_=Z; t=1/np.sqrt(nx*nx+ny*ny+nz_*nz_); nx*=t;ny*=t;nz_=nz_*t; L=np.clip(nx*SUN[0]+ny*SUN[1]+nz_*SUN[2],0,1); L0=np.clip(X*SUN[0]+Y*SUN[1]+Z*SUN[2],0,1); hx,hy,hz=nz(SUN+np.array([0,0,1.])); S=np.clip(nx*hx+ny*hy+nz_*hz,0,1); fz=(1-Z)**2.6
    # Земля до потопа
    alb=f(LAND); earth=alb*(L[...,None]*1.5+.012)*np.array([1.,1.,1.02])+(S**90*.5*(1-dry)*L0)[...,None]*np.array([1.,.9,.75])+(fz*L0*.55)[...,None]*np.array([.18,.40,1.])
    glow=np.exp(-np.maximum(e,0)*0-np.maximum(-e,0)*7)[...,None]*(1-ins)[...,None]; earth=earth+glow*np.array([.34,.16,.03])*(.4+L0[...,None])
    # золотая према
    lnd=dry*sm(np.float64(z),4.,1.6); cst=np.clip(1-np.abs(dry-.5)*3.2,0,1)*lnd**.0*sm(np.float64(z),4.,1.6); k=np.clip(.60+.19*hgt*(1-.55*lnd)-.27*lnd+.55*elev*lnd+.10*cst,0,1.25); k=k*(.30+.95*L)+.10*L0; k=np.clip(k,0,1.5)[...,None]; amb=np.array([.090,.030,.004]); g1=np.array([.80,.335,.030]); g2=np.array([1.55,.92,.27]); gold=amb+(g1-amb)*sm(k,.05,.72)+(g2-g1)*sm(k,.66,1.25)
    gold=gold+(S**38*.55+S**260*2.6)[...,None]*np.array([1.5,1.05,.52])*(.3+.7*L0)[...,None]+(fz*(.35+.9*L0))[...,None]*np.array([1.5,.80,.22])
    eye=np.exp(-(dl/.085)**2)[...,None]*(1 if z<4 else 1); gold=gold+eye*np.array([1.7,1.15,.45])*.9
    foam=np.clip(crest*(.75+.35*mid),0,1)*ins; foam=np.maximum(foam,sm(ring+.35*mid+.25*fine,1.02,1.75)*.50*np.exp(-dl*.55)*(1-.6*lnd)); foam=np.maximum(foam,cst*(.16+.10*ring)*ins); gold=gold*(1-foam[...,None])+np.array([1.75,1.32,.66])*foam[...,None]*(.25+.9*L0[...,None])
    # облака тайфуна
    cl=flow(N3,2,.42,.16)*.75+flow(N3,4,.9,.3)*.4+.55*np.cos(2*np.pi*2*sp*1.0+1.); cm=sm(cl,.45,1.9)*sm(dl,.05,.22)*np.exp(-(dl/1.15)**2)*.66*sm(e,-.25,.1); cc=np.array([1.45,1.10,.66])*(.10+1.0*L0[...,None]); col=earth*(1-ins[...,None])+gold*ins[...,None]; col=col*(1-cm[...,None])+cc*cm[...,None]
    a=min(1.,max(fr-.6,0)/2); hal=np.where(r>1,np.exp(-(r-1)*R/R0*15.)*.85,0)*(.30+.70*np.clip((X*SUN[0]+Y*SUN[1])*.8+.5,0,1)); hal2=np.exp(-np.maximum(r-1,0)*2.6)*(r>1); sky=(STAR*np.clip((r-1.02)*8,0,1))[...,None]*np.array([.8,.88,1.])+hal[...,None]*(np.array([.10,.24,.62])*(1-a)**1.5+np.array([1.25,.60,.13])*a**2)+hal2[...,None]*np.array([.13,.052,.009])*a**2
    im=(sky*(1-on[...,None])+col*on[...,None]).astype('f4'); im=cv2.resize(im,(W,H),interpolation=cv2.INTER_AREA); b=np.zeros_like(im)
    for sg,am in((5,.07),(20,.07),(70,.06)): q=max(1,sg//4); m=cv2.resize(np.minimum(np.maximum(im-.25,0),6),(W//q,H//q),interpolation=cv2.INTER_AREA); b+=am*cv2.resize(cv2.GaussianBlur(m,(0,0),sg/q),(W,H))
    x=np.maximum(im*.9+b,0)*float(A.get('ex',1.0)); o=np.clip((x*(2.51*x*.6+.03))/(x*(2.43*x*.6+.59)+.14),0,1); o=np.where(o<=.0031308,o*12.92,1.055*o**(1/2.4)-.055)+(np.random.default_rng(n).random((H,W,1))-.5)/255; cv2.imwrite(f'{OUT}/{n:04d}.png',(np.clip(o[...,::-1],0,1)*255+.5).astype('u1'),[cv2.IMWRITE_PNG_COMPRESSION,1])
a=A.get('n','0'); ns=[int(q) for q in a.split(',')] if '-' not in a else range(*[int(q) for q in a.split('-')])
for n in ns:
    if os.path.exists(f'{OUT}/{n:04d}.png') and not A.get('f'): continue
    t0=time.time(); frame(n); print(KIND,SCR,n,round(time.time()-t0,1),flush=True)

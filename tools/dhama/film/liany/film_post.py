# Свет, дымка, крупинки, сияние и тон поверх рендера; промежуточные кадры: перенос по камере и глубине + остаточный поток.
#   python3 film_post.py -- in=/home/user/w/film out=/home/user/w/film/png n=0,1,2 st=3
import sys; exec(open('/home/user/w/L/tamala.py').read().split("from lib import *")[0]); from lib import *; import lib,json,OpenEXR,glob
S=start(); D0=A.get('in','/home/user/w/film'); PO=A.get('out',D0+'/png'); os.makedirs(PO,exist_ok=True); STP=int(A.get('st',3))
def ks(q,*p): from scipy.interpolate import PchipInterpolator as PI; x,y=zip(*p); return float(PI(x,np.array(y,float))(np.clip(q,x[0],x[-1])))
src=open('/home/user/w/L/tamala.py').read(); exec(src[src.index('def grains('):src.index("exec(open(")]); st_=open('/home/user/w/L/tamala_st.py').read(); exec(st_[st_.index('def rays('):st_.index("if ST=='plody':")])
import functools
@functools.lru_cache(8)
def key0(sh,n):
    p=f'{D0}/{sh}/{n:04d}'; rgb,pos,dep=read(p+'.exr'); al=None
    for C in [c.channels for c in OpenEXR.File(p+'.exr').parts]:
        for k_,v in C.items():
            if 'Combined' in k_ and (v.pixels.ndim==3 and v.pixels.shape[-1]==4 or k_.endswith('.A')): al=v.pixels[...,3] if v.pixels.ndim==3 else v.pixels
    j=json.load(open(p+'.json')); return np.minimum(rgb,30),pos,dep,np.clip(al.astype('f4'),0,1),j
class Cam:      # для grains(): тот же вид, что у камеры Blender
    def __init__(s,j): s.matrix_world=Matrix(j['M']); s.data=type('c',(),dict(lens=j['lens'],shift_x=0.,shift_y=j['sy'])); s.foc=j['foc']
def mix_cam(a,b,t):
    A_,B_=Matrix(a['M']),Matrix(b['M']); l=A_.to_translation().lerp(B_.to_translation(),t); q=A_.to_quaternion().slerp(B_.to_quaternion(),t); return dict(M=[list(r) for r in (Matrix.Translation(l)@q.to_matrix().to_4x4())],**{k:a[k]*(1-t)+b[k]*t for k in('lens','sy','foc')})
def rays_of(j,h,w):
    M=np.array(j['M']); f=j['lens']/36*max(w,h); yy,xx=np.mgrid[0:h,0:w].astype('f4'); x=(xx+.5-w/2)/f; y=-(yy+.5-h/2-j['sy']*max(w,h))/f; d=np.stack([x,y,-np.ones_like(x)],-1); return M[:3,3].astype('f4'),(d@M[:3,:3].T).astype('f4')
def warp_to(k,jt):
    rgb,pos,dep,al,j=k; h,w=dep.shape; o,d=rays_of(jt,h,w); Mi=np.linalg.inv(np.array(j['M'])); f=j['lens']/36*max(w,h); yy,xx=np.mgrid[0:h,0:w].astype('f4'); mx,my=xx.copy(),yy.copy(); z=np.minimum(dep,400.)
    for _ in range(5):
        zz=cv2.remap(z,mx,my,cv2.INTER_NEAREST,borderMode=cv2.BORDER_REPLICATE); Pw=cv2.remap(pos,mx,my,cv2.INTER_NEAREST,borderMode=cv2.BORDER_REPLICATE); far=zz>=399; t_=((Pw-o)*d).sum(-1)/(d*d).sum(-1); t_=np.where(far,400.,np.maximum(t_,.05)); P=o+d*t_[...,None]; q=P@Mi[:3,:3].T.astype('f4')+Mi[:3,3].astype('f4'); zc=np.maximum(-q[...,2],.05); mx=(w/2+f*q[...,0]/zc-.5).astype('f4'); my=(h/2-f*q[...,1]/zc+j['sy']*max(w,h)-.5).astype('f4')
    sx,sy=[cv2.GaussianBlur(cv2.medianBlur(cv2.medianBlur((m-g_).astype('f4'),5),5),(0,0),1.6) for m,g_ in((mx,xx),(my,yy))]; mx,my=xx+sx,yy+sy      # край не рябит
    R_=lambda a,i=cv2.INTER_CUBIC: cv2.remap(a,mx,my,i,borderMode=cv2.BORDER_REPLICATE); va=cv2.GaussianBlur(np.clip(np.minimum(np.minimum(mx,w-1-mx),np.minimum(my,h-1-my))/6+1,0,1).astype('f4'),(0,0),2); return np.maximum(R_(rgb),0),R_(dep,cv2.INTER_NEAREST),np.clip(R_(al,cv2.INTER_LINEAR),0,1),va
def jt_of(sh,n):
    a=n//STP*STP; b=a+STP; f=lambda i: json.load(open(f'{D0}/{sh}/{i:04d}.json')); e=lambda i: os.path.exists(f'{D0}/{sh}/{i:04d}.json')
    if e(n): return f(n)
    return f(a) if n==a or not e(b) else mix_cam(f(a),f(b),(n-a)/STP)
def frame_at(sh,n,fx):      # дымка кладётся на снятые кадры, промежуточный складывается уже из готовых: край не рябит
    key=lambda sh,i: (lambda k: (fx(k[0],k[2],k[3]).astype('f4'),)+tuple(k[1:]))(key0(sh,i))
    ex=lambda i: os.path.exists(f'{D0}/{sh}/{i:04d}.json')
    if ex(n): k=key(sh,n); return k[0],k[2],k[3],k[4]      # снятый кадр берётся как есть
    a=n//STP*STP; b=a+STP
    if n==a or not ex(b): k=key(sh,a); return k[0],k[2],k[3],k[4]
    t=(n-a)/STP; ka,kb=key(sh,a),key(sh,b); jt=mix_cam(ka[4],kb[4],t); A1,da,aa,va=warp_to(ka,jt); B1,db,ab,vb=warp_to(kb,jt); u=(1-va)*vb; v=(1-vb)*va; A1,B1=A1+(B1-A1)*u[...,None],B1+(A1-B1)*v[...,None]; da,db=np.where(u>.5,db,da),np.where(v>.5,da,db); aa,ab=aa+(ab-aa)*u,ab+(aa-ab)*v;      # за краем одного снимка берётся другой
    g=lambda x: (np.clip(cv2.cvtColor(x/(1+x),cv2.COLOR_RGB2GRAY)*1.6,0,1)**.6*255).astype('u1'); dis=cv2.DISOpticalFlow_create(cv2.DISOPTICAL_FLOW_PRESET_MEDIUM); f1=dis.calc(g(A1),g(B1),None); f2=dis.calc(g(B1),g(A1),None); h,w=da.shape; yy,xx=np.mgrid[0:h,0:w].astype('f4')
    r=lambda x,f,s,i=cv2.INTER_CUBIC: cv2.remap(x,xx+f[...,0]*s,yy+f[...,1]*s,i,borderMode=cv2.BORDER_REPLICATE); A2=np.maximum(r(A1,f2,t),0); B2=np.maximum(r(B1,f1,1-t),0); near=t<.5; return A2*(1-t)+B2*t,(r(da,f2,t,0) if near else r(db,f1,1-t,0)),np.clip(r(aa,f2,t,1)*(1-t)+r(ab,f1,1-t,1)*t,0,1),jt
G0=(1.,.58,.18)
def drift(P,Q,sp,amp,seed):      # крупинки медленно поднимаются и дышат
    r=np.random.default_rng(seed); ph=r.uniform(0,6.28,(len(P),3)); return P+np.stack([np.sin(Q*2.1*sp+ph[:,0]),np.cos(Q*1.7*sp+ph[:,1]),np.sin(Q*1.3*sp+ph[:,2])],1)*amp
def fog(rgb,dep,al,fogc,k,k0,glow):
    h,w=dep.shape; raw=np.minimum(dep,420.).astype('f4'); dep=cv2.medianBlur(raw,5); de=cv2.erode(dep,np.ones((3,3),'u1')); de=np.minimum(de,cv2.erode(np.where(raw<k0+3,raw,420.).astype('f4'),cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(5,5)))); yy,xx=np.mgrid[0:h,0:w].astype('f4'); f=1-np.exp(-np.maximum(de-k0,0)*k); bg=np.ones((h,w,1),'f4')*np.array(fogc,'f4')
    for (cx,cy,rx,ry,c,a) in glow: bg=bg+(a*np.exp(-(((xx/w-cx)/rx)**2+((yy/h-cy)/ry)**2)))[...,None]*np.array(c,'f4')
    dd=cv2.dilate(np.where(dep>410,0,dep).astype('f4'),np.ones((3,3),'u1')); ff=1-np.exp(-np.maximum(dd-k0,0)*k); fd=1-np.exp(-np.maximum(np.where(dep>410,0,dep)-k0,0)*k); al=al[...,None]; ed=np.clip(fd-f,0,1)*.72+np.clip(ff-np.maximum(fd,f),0,1)*.18; ed=ed[...,None]*al; f=f[...,None]*al; return rgb*(1-f/np.maximum(al,1e-4))+bg*(f+ed+1-al)
def warmleaf(rgb):      # холодный мятный отсвет на листве тамалы становится мягкой зеленью
    r,g,b=[np.maximum(rgb[...,i],1e-4) for i in range(3)]; m=sm(b/g,.22,.50)*(1-sm(b/g,.88,1.0))*sm(g/r,1.10,1.45); return rgb*np.stack([1+.55*m,1-.22*m,1-.55*m],-1).astype('f4')
def ruby(rgb): q=rgb[...,1]/np.maximum(rgb[...,0],1e-4); m=(1-sm(q,.20,.42))*sm(rgb[...,0]/np.maximum(rgb[...,2],1e-4),2.,4.); return rgb*np.stack([1-.22*m,1-.62*m,1+.35*m],-1).astype('f4')
PT_=lambda sh: np.load(D0+f'/{sh}/pts.npz')
def lin(a,n,seed,spread,g0,g1,pw=1.):      # крупинки вдоль уже выросшей лианы, гуще у верхушки
    r=np.random.default_rng(seed); q=r.random(n)*a['Lp'][-1]; k=(q<g1)&(q>g0); i=np.searchsorted(a['Lp'],q).clip(0,len(a['path'])-1); P=a['path'][i]+a['out'][i]*(np.abs(r.normal(size=n))*spread+.15)[:,None]+r.normal(size=(n,3))*spread*.5; return P[k]
def shotA(n,Q):
    a,dep,al,j=frame_at('A',n,lambda rgb,dep,al: fog(rgb,dep,al,(.0012,.0032,.0050),.05,22,[(.5,.16,.5,.30,(.030,.026,.014),1.)])); c=Cam(j)
    r=np.random.default_rng(9); N=520; h0=r.random(N); xy=r.normal(size=(N,2))*[.42,.36]; sp=.30+.55*r.random(N); fall=(h0-Q*sp*.55)%1; H=5.6*fall; top=[.18,0,.15+ks(Q,(0,0),(2.4,0),(3.55,2.2),(4.3,3.2))]; P=np.stack([top[0]+xy[:,0]*(.35+.33*H)+.10*np.sin(Q*3+h0*9),top[1]+xy[:,1]*(.35+.33*H),top[2]+H],1); dens=ks(Q,(0,.42),(.55,.5),(1.5,.40),(2.0,.75),(2.55,1.),(3.4,.55),(4.3,.6)); on=r.random(N)<dens; fade=sm(fall,0,.05)*(1-sm(fall,.86,1)); k=on&(fade>.03)
    for lo,hi in((.03,.4),(.4,.75),(.75,1.01)): q=k&(fade>=lo)&(fade<hi); a=grains(a,dep,c,P[q],.013,(1.,.60,.20),5.4*(lo+hi)/2,c.foc,.030*np.clip(c.foc/9,1,1.4),seed=3)
    P2=drift(np.stack([r.uniform(-4.5,4.5,120),r.uniform(-3,7,120),r.uniform(.2,6.5,120)],1),Q,1.,.25,5); a=grains(a,dep,c,P2,.011,(1.,.64,.26),2.2,c.foc,.04,seed=6); return a,.62,1.2
def shotBC(n,Q):
    z=PT_('BC'); hi=sm(Q,8.0,8.8)
    sky=sm(Q,5.9,6.6)*(1-sm(Q,7.6,8.4)); gl=[(.5,.32,.55,.42,(.026,.034,.036),1.),(.5,.42,.32,.44,(.050,.030,.010),.45),(.62,.02,.60,.55,(.16,.105,.045),sm(Q,6.9,7.6)*(1-.7*sm(Q,8.1,8.8)))]; a,dep,al,j=frame_at('BC',n,lambda rgb,dep,al: fog(warmleaf(rgb*(1-hi)+ruby(rgb)*hi),dep,al,(.0017,.0044,.0066),.027,ks(Q,(4,20),(5.5,26),(7,31),(8.5,23)),gl)); c=Cam(j)
    r=np.random.default_rng(77); N=260; st=np.stack([r.uniform(-70,70,N),r.uniform(60,90,N),r.uniform(8,75,N)],1); a=grains(a,dep,c,st,.10,(.80,.88,1.),5.*sky,None,seed=8) if sky>.02 else a
    g=float(np.interp(Q,z['gq'],z['gg'])); P=drift(lin(z,3000,1,.55,0,g-.5),Q,1.4,.14,2); a=grains(a,dep,c,P,.021,G0,7.,c.foc,.045); T_=z['path'][min(int(np.searchsorted(z['Lp'],g)),len(z['path'])-1)]; m=sm(Q,3.9,4.6)*(1-sm(Q,7.7,8.2))
    if m>.02: a=grains(a,dep,c,drift(T_+r.normal(size=(150,3))*[.7,.7,.9]+z['out'][0]*.3,Q,2.,.22,4),.020,(1.,.66,.28),7.*m,c.foc,.05,seed=5)
    a=grains(a,dep,c,drift(np.stack([r.normal(0,5,190),r.uniform(-9,6,190),r.uniform(0,34,190)],1),Q,1.,.5,7),.024,(1.,.64,.26),2.3,c.foc,.10,seed=2); R1=np.stack([r.uniform(-40,40,90),r.uniform(18,50,90),r.uniform(2,45,90)],1); a=grains(a,dep,c,R1,.05,(1.,.52,.16),.5*sm(Q,4.5,5.5),c.foc,.62,rr=.3+r.random(90)**2,seed=11)
    if Q>8.3:      # нектар: капли света падают со зрелых плодов
        fr=z['fr']; r2=np.random.default_rng(3); i=r2.integers(0,len(fr),420); fl=(r2.random(420)+Q*1.6)%1; a=grains(a,dep,c,fr[i]+r2.normal(size=(420,3))*[.06,.06,0]-np.stack([0*fl,0*fl+.1,fl**1.7*2.6],1),.018,(1.,.52,.16),6.5*sm(Q,8.3,8.7),c.foc,.03,seed=4)
    return a,.62,1.
def shotD(n,Q):
    j=jt_of('D',n); c=Cam(j); z=PT_('D'); dist=np.linalg.norm(np.array(j['M'])[:3,3]-[0,0,20]); s=sm(Q,12.6,13.9); o=sm(Q,13.9,14.55); fl=sm(Q,14.72,15.3); cy=.40
    rb=lambda rgb: rgb*(sm(Q,11.,12.5))+ruby(rgb)*(1-sm(Q,11.,12.5)) if Q<12.5 else rgb
    gl=[(.5,.36,.55,.42,(.030,.032,.026),1.),(.5,cy,.62,.55,(.090,.043,.008),.10+.10*sm(Q,11.5,12.5)+.30*s+.40*o),(.5,cy,.24+.07*o,.225+.065*o,(1.05,.56,.105),.01+.30*s+.80*o+.5*fl)]; a,dep,al,_=frame_at('D',n,lambda rgb,dep,al: fog(warmleaf(rb(rgb)),dep,al,(.0020,.0048,.0067),.022,dist+13,gl)); near=np.clip(dist/60,.3,1.2); GT=np.array([0,0,21.]); ex=np.array([10.,10.,9.5])
    r=np.random.default_rng(8); P=drift(z['path'][r.integers(0,len(z['path']),900)]+r.normal(size=(900,3))*.5,Q,1.4,.14,2); a=grains(a,dep,c,P,.021+.02*near,G0,6.,None); q=drift(GT+[0,0,4]+r.normal(size=(2600,3))*ex*.75,Q,1.,.5,3); k=r.random(2600)<.15+.35*sm(Q,11.5,12.6)+.5*s; a=grains(a,dep,c,q[k],.045,(1.,.66,.28),4.5,None,seed=2)
    out_=drift(GT+[0,0,3]+nrm_(r.normal(size=(1500,3)))*(9+(11*((r.random(1500)+Q*.8)%1))[:,None]),Q,1.,.4,6); a=grains(a,dep,c,out_,.05,(1.,.68,.30),5.*o,None,seed=9) if o>.02 else a; x_=r.uniform(-1,1,(420,3))*[13,14,1]; x_[:,2]=r.uniform(.3,20,420); a=grains(a,dep,c,drift(x_,Q,1.,.5,4),.045,(1.,.64,.25),2.6,None,seed=3)
    a=rays(a,.5,cy,.08*s+.30*o+.25*fl); w_=.35+.65*s; a=a*(1-w_+w_*np.array([1.05,1.,.86],'f4')); return a,.62-.17*s,1.+.3*s
def nrm_(v): return v/np.linalg.norm(v,axis=-1,keepdims=True)
MIX=((3.98,4.28,shotA,shotBC),(10.92,11.22,shotBC,shotD))
for n in ([int(x) for x in A['n'].split(',') if x] if ',' in A['n'] or '-' not in A['n'] else range(*[int(x) for x in A['n'].split('-')])):
    OUT=f'{PO}/{n:04d}.png'; lib.OUT=OUT
    if os.path.exists(OUT) and 'f' not in A: continue
    Q=n/24; t0=time.time(); sh=shotA if Q<4.13 else shotBC if Q<11.07 else shotD; m=next((x for x in MIX if x[0]<Q<x[1]),None)
    if m and not all(glob.glob(f'{D0}/{x}/{n//STP*STP:04d}.json') for x in [('A','BC','D')[(shotA,shotBC,shotD).index(m[2])],('A','BC','D')[(shotA,shotBC,shotD).index(m[3])]]): m=None; sh=next(s_ for s_,x in((shotA,'A'),(shotBC,'BC'),(shotD,'D')) if glob.glob(f'{D0}/{x}/{n:04d}.json'))
    if m: k=float(sm(Q,m[0],m[1])); (a,e,b),(a2,e2,b2)=m[2](n,Q),m[3](n,Q); a=a*(1-k)+a2*k; e=e*(1-k)+e2*k; b=b*(1-k)+b2*k
    else: a,e,b=sh(n,Q)
    a=bloom(a,.75,((.0028,.20*b),(.010,.15*b),(.040,.12*b),(.12,.05*b))); tone(S,a,e); fl=float(sm(Q,14.25,15.2))
    if fl>0:      # сияние заполняет кадр: тёплое золото, без молочной пелены
        i_=cv2.imread(OUT).astype('f4')/255; h,w=i_.shape[:2]; yy,xx=np.mgrid[0:h,0:w].astype('f4'); r_=np.hypot((xx/w-.5)*w/h,yy/h-.40); g_=np.clip(fl*1.3-r_*1.45,0,1); g_=(g_*g_*(3-2*g_))[...,None]*np.array([.16,.50,.80],'f4')[None,None]*.72; cv2.imwrite(OUT,(np.clip(1-(1-i_)*(1-np.clip(g_,0,1)),0,1)*255+.5).astype('u1'))
    for i in list(bpy.data.images): bpy.data.images.remove(i)
    print(n,round(time.time()-t0,1),flush=True)

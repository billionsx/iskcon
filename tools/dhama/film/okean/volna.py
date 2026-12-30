# Океан: спектр JONSWAP, четыре слоя волн без видимого повтора, бесшовный цикл, отражение неба по Френелю, солнечная дорожка по наклонам волн, просвет в гребнях.
#   python3 okean.py kind=calm|wave|waveloop|great|greatloop scr=d|m n=0-300 out=dir [ss=2]
import sys,os,numpy as np,cv2,time,math
import scipy.fft as sfft
from numba import njit,prange,set_num_threads
A=dict(x.split('=',1) for x in sys.argv[1:] if '=' in x); KIND=A.get('kind','calm'); SCR=A.get('scr','d'); SS=float(A.get('ss',2)); OUT=A.get('out','oc/t'); os.makedirs(OUT,exist_ok=True); set_num_threads(int(A.get('th',4)))
W,H,RAT={'d':(1600,912,.5625),'m':(864,1872,2.17442)}[SCR]; W=int(float(A.get('w',W))); H=int(float(A.get('h',H)))
LOOP={'calm':240}.get(KIND,180); SIMT=float(A.get('sim',{'calm':8.}.get(KIND,6.)))      # кадров в цикле и секунд моря в нём
HOR=float(A.get('hor',.64 if SCR=='d' else .69)); CAM=float(A.get('cam',2.6)); FOV=float(A.get('fov',58 if SCR=='d' else 30))   # угол по горизонтали
SUNX=float(A.get('sunx',.69 if SCR=='d' else .56)); SUNE=math.radians(float(A.get('sune',1.9)))
sm=lambda x,a,b:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
F=.5/math.tan(math.radians(FOV)/2)      # в долях ширины
AZ=math.atan((SUNX-.5)/F); SUN=np.array([math.sin(AZ)*math.cos(SUNE),math.cos(AZ)*math.cos(SUNE),math.sin(SUNE)])
# ── спектр ──
N=512; LS=[1100.,233.,53.,11.7]; rng=np.random.default_rng(int(A.get('seed',5))); G=9.81
U=float(A.get('u',7.2)); WD=math.radians(float(A.get('wd',-104))); CH=float(A.get('chop',1.05)); AMP=float(A.get('amp',1.))
def cascade(i):
    L=LS[i]; k1=np.fft.fftfreq(N,1/N)*2*np.pi/L; kx,ky=np.meshgrid(k1,k1); k=np.hypot(kx,ky); k[0,0]=1e-6
    lo=0 if i==0 else 2*np.pi/LS[i]*5.; hi=1e9 if i==3 else 2*np.pi/LS[i+1]*5.
    w=np.sqrt(G*k); wp=.855*G/U; a=.0081; S=a*G*G/w**5*np.exp(-1.25*(wp/w)**4)*2.6**np.exp(-(w-wp)**2/(2*(.08*wp)**2)); S*=np.exp(-(k*.012)**2)
    # дальняя зыбь: длинная, спокойная, почти в одну сторону
    ws=2*np.pi/9.5; Sw=.55*np.exp(-((w-ws)/(.09*ws))**2/2)
    th=np.arctan2(ky,kx); s=np.where(w<wp,9.,np.clip(9*(w/wp)**-1.6,1.1,9)); D=np.abs(np.cos((th-WD)/2))**(2*s); D/=np.maximum(2*np.sqrt(np.pi)/np.sqrt(s+.25),.1); Ds=np.exp(-(np.angle(np.exp(1j*(th-WD-.35)))/.22)**2/2)/(.22*2.507)
    P=(S*D+Sw*Ds)*(.5*G/w)/k*(2*np.pi/L)**2; P[(k<lo)|(k>=hi)]=0; P[0,0]=0
    h0=(rng.normal(size=(N,N))+1j*rng.normal(size=(N,N)))*np.sqrt(P)*AMP
    dw=2*np.pi/SIMT; wq=np.maximum(np.round(w/dw),1)*dw; return kx,ky,k,h0,wq
CS=[cascade(i) for i in range(4)]
def fields(t):
    o=[]
    for i,(kx,ky,k,h0,wq) in enumerate(CS):
        h=h0*np.exp(-1j*wq*t); f=lambda x:sfft.ifft2(x.astype('c8'),workers=4).real*N*N; hh=f(h); dx=f(1j*kx/k*h); dy=f(1j*ky/k*h); sx=f(1j*kx*h); sy=f(1j*ky*h); xx=f(-kx*kx/k*h); yy=f(-ky*ky/k*h); xy=f(-kx*ky/k*h)
        a,b=1+CH*xx,1+CH*yy; J=a*b-(CH*xy)**2; px=sx/np.maximum(a,.35); py=sy/np.maximum(b,.35)
        m=np.stack([hh,CH*dx,CH*dy,px,py,px*px,py*py,J],-1).astype('f4'); mm=[m]
        while mm[-1].shape[0]>4: q=mm[-1]; mm.append((q[::2,::2]+q[1::2,::2]+q[::2,1::2]+q[1::2,1::2])/4)
        o.append(mm)
    return o
def pack(o):   # все уровни в один массив
    off=[];buf=[];p=0
    for mm in o:
        r=[]
        for m in mm: r.append(p); buf.append(m.reshape(-1,8)); p+=m.shape[0]**2
        off.append(r)
    return np.concatenate(buf),np.array(off,'i8')
@njit(fastmath=True)
def bil(B,p,n,u,v,out,wt):
    x=u*n-.5; y=v*n-.5; xi=math.floor(x); yi=math.floor(y); fx=x-xi; fy=y-yi; x0=int(xi)%n; y0=int(yi)%n; x1=(x0+1)%n; y1=(y0+1)%n
    a=(1-fx)*(1-fy)*wt; b=fx*(1-fy)*wt; c=(1-fx)*fy*wt; d=fx*fy*wt; i=p+y0*n+x0; j=p+y0*n+x1; k=p+y1*n+x0; l=p+y1*n+x1
    for q in range(8): out[q]+=B[i,q]*a+B[j,q]*b+B[k,q]*c+B[l,q]*d
@njit(parallel=True,fastmath=True)
def surf(X,Y,FT,B,OFF,LS,calm):      # точки моря: сдвиг, наклон, дисперсия наклона
    n=X.shape[0]; R=np.zeros((n,8),np.float32)
    for r in prange(n):
        o=np.zeros(8); e=np.zeros(8)
        for c in range(4):
            L=LS[c]; lod=max(0.,min(6.99,math.log2(max(FT[r]*512/L,1e-6)))); l0=int(lod); f=lod-l0; a=.31+c*.83; ca=math.cos(a) if c else 1.; sa=math.sin(a) if c else 0.
            u=X[r]/L; v=Y[r]/L; o[:]=0
            bil(B,OFF[c,l0],512>>l0,u+.37*c,v+.21*c,o,1-f); bil(B,OFF[c,l0+1],512>>(l0+1),u+.37*c,v+.21*c,o,f)
            g=calm[r] if c<2 else 1.
            for q in range(5): e[q]+=o[q]*g
            e[5]+=max(o[5]-o[3]*o[3],0.)*g*g; e[6]+=max(o[6]-o[4]*o[4],0.)*g*g; e[7]+=(o[7]-1)*g
        for q in range(8): R[r,q]=e[q]
    return R
# ── небо ──
def fbm(h,w,cy,cx,seed,o=6,g=.52):
    r=np.random.default_rng(seed); a=np.zeros((h,w),'f4'); s=0; q=1.
    for i in range(o): z=r.random((int(cy*2**i)+3,int(cx*2**i)+3)).astype('f4'); a+=q*cv2.resize(z,(w,h),interpolation=cv2.INTER_CUBIC); s+=q; q*=g
    return a/s
CL=fbm(1024,4096,5,9,11); CL2=fbm(1024,4096,26,20,12,5)
def sky(d,clouds=True,soft=0.):      # d: (...,3) направление; линейный свет
    z=d[...,2]; el=np.arcsin(np.clip(z,-1,1)); e=np.maximum(el,0); az=np.arctan2(d[...,0],d[...,1])-AZ; az=np.arctan2(np.sin(az),np.cos(az)); g=np.arccos(np.clip(d@SUN,-1,1))
    top=np.array([.0035,.0085,.027]); mid=np.array([.017,.036,.088]); low=np.array([.42,.205,.080]); gold=np.array([1.50,.74,.23])
    a=np.exp(-e/.36)[...,None]; b=(np.exp(-e/.066)*(.16+.84*np.exp(-(az/.62)**2)))[...,None]; c=top*(1-a)+mid*a; c=c*(1-b*.9)+low*b*(1.05)
    if A.get('tw'): return (np.array([.010,.022,.055])*(1-np.exp(-e/.5))[...,None]+np.array([.30,.34,.42])*np.exp(-e/.16)[...,None])
    c=c+gold*(.62*np.exp(-g/.095)+.10*np.exp(-g/.27))[...,None]*np.exp(-e/.30)[...,None]
    if clouds:
        u=((az/(2*np.pi)+.5)*4096*1.0)%4096; v=np.clip(e/.62,0,1)**.62*1023; f=lambda T:cv2.remap(T,u.astype('f4'),v.astype('f4'),cv2.INTER_LINEAR,borderMode=cv2.BORDER_WRAP)
        q=f(CL)*.62+f(CL2)*.38; bank=np.exp(-((e-.045)/.030)**2)*.9+np.exp(-((e-.15)/.07)**2)*.62; m=sm(q,.60-.10*bank,.74-.06*bank)*np.clip(bank,0,1); m=(m*.72)[...,None] if not A.get('kind','').startswith('tsu') else (sm(q+.10*np.exp(-((e-.22)/.16)**2),.50,.70)*sm(e,.01,.05)*.92)[...,None]; lit=np.exp(-g/.30)[...,None]
        c=c*(1-m)+m*(np.array([.040,.036,.055])*(1+1.1*b)+np.array([.95,.42,.15])*lit*(.35+.5*(1-m)))
    return c
def disc(d):
    if A.get('tw'): return 0*d
    g=np.arccos(np.clip(d@SUN,-1,1)); return np.array([26.,15.5,6.2])*(1-sm(g,.0105,.0150))[...,None]
# ── большая волна: водяная гора, которая встаёт и держится, рябь бежит по ней ──
TSU=KIND.startswith('tsu'); GREAT=TSU; GOLD=float(A.get('gold',1. if TSU else .0)); WAVE=KIND.startswith('wave') or GREAT
wx,wy,wa,ww,wl=[float(x) for x in A.get('wv',{('tsu','d'):'16,50,18.,44,30',('tsu','m'):'3,64,25.,24,36',('wave','d'):'20,50,11.,30,22',('wave','m'):'3,52,11.5,17,22'}.get(('tsu' if TSU else 'wave',SCR),'0,60,0.001,1,1')).split(',')]   # x, y, высота, полуширина, полудлина
WP=np.array([wx,wy,wa,ww,wl,1. if GREAT else 0.,1. if WAVE else 0.,0.,GOLD,1. if TSU else 0.]); WP0=WP.copy()
@njit(fastmath=True)
def prof(X,Y,k,W):      # разрез обрушающейся волны: вогнутая стена, гребень нависает вперёд, за ним пологая спина. y, z, s, высота, доля
    wx,wy,wa,ww,L,ts=W[0],W[1],W[2],W[3],W[4],W[9]; u=(X-wx)/ww
    if ts>.5: t=min(max((u+1.05)/1.15,0.),1.); env=.30+.70*t*t*(3-2*t)-.10*min(max(u-.15,0.),1.)
    else: t=min(max((u+1.15)/1.15,0.),1.); env=.10+.90*t*t*(3-2*t)-.22*min(max(u-.1,0.),1.)
    x=X/ww; env*=1+.035*math.sin(x*6.1+.7)+.014*math.sin(x*15.+2.1)+.006*math.sin(x*37.+.2); H=max(wa*k*env,1e-4); br=min(max((env-.42)/.45,0.),1.)*k*k; tm=.85+1.95*br; RR=H/(1-math.cos(tm)); yb=wy+1.6*math.sin(x*3.1+1.)+.8*math.sin(x*8.+.4)-.10*ww*u*abs(u)+.030*L*math.sin(x*17.+1.3)+.012*L*math.sin(x*41.); q=(Y-yb)/L
    if q<0: return Y,-.035*H*math.exp(-(q*3+.9)**2*2),q,H,0.
    if q<=1: a=tm*q; return yb+RR*math.sin(a),RR*(1-math.cos(a)),q,H,(1-math.cos(a))/(1-math.cos(tm))
    t=(Y-yb-L)/(H*1.3+1.); D=yb+RR*math.sin(tm)-(yb+L); return Y+D*math.exp(-t*1.2),H*math.exp(-t*t*.8)*(1+.05*t*math.exp(-t*3)),q,H,math.exp(-t*t*.8)

@njit(fastmath=True)
def bump1(X,Y,k,W):
    wx,wy,wa,ww,wl,gr=W[0],W[1],W[2],W[3],W[4],W[5]; u=(X-wx)/ww
    if gr<.5: env=.30+.70*math.exp(-abs(u if u<0 else u*.8)**2.0)-.10*math.exp(-((u+1.5)/.5)**2)+.16*math.exp(-((u+2.6)/.7)**2)
    else: env=(.62+.38*math.exp(-((u-.10)/.42)**2)-.13*math.exp(-((u+.42)/.17)**2)+.12*math.exp(-((u+.75)/.22)**2))*math.exp(-abs(u*.62)**6)
    x=X/ww; env*=1+.050*math.sin(x*5.1+.7)+.022*math.sin(x*13.+2.1)+.012*math.sin(x*31.+.2)+.007*math.sin(x*67.+1.2); yc=wy+.10*wl*math.sin(x*3.1+1.)+.05*wl*math.sin(x*9.+.4); A0=wa*k*env; v=(Y-yc)/(wl*(.55+.45*math.sqrt(k)))
    if v<0: s=math.exp(-abs(v)**1.35*1.25)
    else: s=math.exp(-abs(v)**1.5*.55)
    return A0*(s-.12*math.exp(-((v+1.9)/.75)**2)),A0*s,v
@njit(fastmath=True)
def bumps(X,Y,k,W):
    a=np.empty(X.shape); b=np.empty(X.shape)
    for i in range(X.size): z,s,_=bump1(X.flat[i],Y.flat[i],k,W); a.flat[i]=z; b.flat[i]=s
    return a,b
def rows(k):
    fy=F/RAT; y0=WP[1]; L=WP[4]; y=np.unique(np.concatenate([np.geomspace(1.0,400,4000),np.linspace(max(1.,y0-6),y0+L*1.6,4000),np.geomspace(401,60000,1500)])); best=np.zeros(len(y)-1)
    for x in np.linspace(-.5,.5,7):
        P_=np.array([prof(x/F*q,q,k,WP)[:2] for q in y]); best=np.maximum(best,np.abs(np.diff((P_[:,1]-CAM)/np.maximum(P_[:,0],.3)*fy*H)))
    best=np.maximum(np.minimum(best,40),.9*CAM*np.diff(y)/y[1:]**2*fy*H); c=np.r_[0,np.cumsum(best+.02*np.diff(np.log(y)))]; n=int(min(c[-1]*SS*1.4+260,3600)); return np.interp(np.linspace(0,c[-1],n),c,y)
@njit(fastmath=True)
def tex(T,x,y):
    h,w=T.shape[0],T.shape[1]; x=min(max(x,0.),w-1.001); y=min(max(y,0.),h-1.001); i=int(x); j=int(y); a=x-i; b=y-j; return i,j,(1-a)*(1-b),a*(1-b),(1-a)*b,a*b
@njit(fastmath=True)
def skyl(S,x,y,z,o):      # небо из таблицы: азимут и корень высоты
    el=math.asin(min(max(z,0.),1.)); az=math.atan2(x,y); i,j,a,b,c,d=tex(S,(az/(2*math.pi)+.5)*S.shape[1]-.5,math.sqrt(el/1.5708)*S.shape[0]-.5)
    for q in range(3): o[q]=S[j,i,q]*a+S[j,i+1,q]*b+S[j+1,i,q]*c+S[j+1,i+1,q]*d
@njit(fastmath=True)
def ns1(T,u,v): u=abs((u*.1%1)*2-1)*1023; v=abs((v*.1%1)*2-1)*1023; i,j,a,b,c,d=tex(T,u,v); return T[j,i]*a+T[j,i+1]*b+T[j+1,i]*c+T[j+1,i+1]*d
@njit(fastmath=True)
def ss(x,a,b): t=min(max((x-a)/(b-a),0.),1.); return t*t*(3-2*t)
@njit(parallel=True,fastmath=True)
def shade(ys,us,k,WP,B,OFF,LS,S,SF,NS,P,w,h):
    R=len(ys); Q=len(us); sx=np.empty((R,Q),np.float32); sy=np.empty((R,Q),np.float32); dz=np.empty((R,Q),np.float32); C=np.empty((R,Q,3),np.float32)
    F,RAT,HOR,CAM,AZ,mic,sung,trg,foam,fogd,ssz=P[0],P[1],P[2],P[3],P[4],P[5],P[6],P[7],P[8],P[9],P[10]; Sx,Sy,Sz=P[11],P[12],P[13]; WAVE=WP[6]>.5; wx,wy,wa,ww,wl,lean=WP[0],WP[1],WP[2],WP[3],WP[4],WP[7]; tAZ=math.tan(AZ); du=us[1]-us[0]
    for r in prange(R):
        Y0=ys[r]; dy=(ys[min(r+1,R-1)]-ys[max(r-1,0)])*.5; o=np.zeros(8); e=np.zeros(8); c3=np.zeros(3); hz=np.zeros(3); FT=max(math.sqrt(du/F*Y0*dy)*.9,1e-4)
        for q_ in range(Q):
            X0=us[q_]/F*Y0; e[:]=0; z0=0.;s0=0.;v0=-9.;zx=0.;zy=0.;cal=1.
            on=0.; hh=0.; q0=-9.; yy0=Y0
            if WAVE:
                yy0,z0,q0,H0,hh=prof(X0,Y0,k,WP); on=ss(q0,-.10,.10)*k if q0<1.5 else hh*k; cal=1-.80*on
            for c in range(4):
                L=LS[c]; lod=max(0.,min(6.99,math.log2(FT*512/L))); l0=int(lod); f=lod-l0; g=cal if c<2 else 1.; o[:]=0; u=X0/L+.37*c; v=Y0/L+.21*c
                bil(B,OFF[c,l0],512>>l0,u,v,o,1-f)
                if f>.02: bil(B,OFF[c,l0+1],512>>(l0+1),u,v,o,f)
                for q in range(5): e[q]+=o[q]*g
                e[5]+=max(o[5]-o[3]*o[3],0.)*g*g; e[6]+=max(o[6]-o[4]*o[4],0.)*g*g; e[7]+=(o[7]-1)*g
            X=X0+e[1]; Y=max(yy0+e[2],.3); Z=e[0]*1.+z0; px=e[3]; py=e[4]; J=1+e[7]
            d=math.sqrt(X*X+Y*Y+(Z-CAM)**2); Vx,Vy,Vz=X/d,Y/d,(Z-CAM)/d; var=min((e[5]+e[6])*.5,.2)+mic; il=1/math.sqrt(px*px+py*py+1); nx,ny,nz=-px*il,-py*il,il; cc=-(Vx*nx+Vy*ny+Vz*nz)
            if on>.02:      # стена воды: нормаль самого разреза и струи, которые бегут по ней вверх
                h1=.10; a1=prof(X0+h1,Y0,k,WP); a2=prof(X0,Y0+h1,k,WP); ax=h1; ay=a1[0]-yy0; az=a1[1]-z0; bx=0.; by=a2[0]-yy0; bz=a2[1]-z0; ux=ay*bz-az*by; uy=az*bx-ax*bz; uz=ax*by-ay*bx; t=1/max(math.sqrt(ux*ux+uy*uy+uz*uz),1e-9); ux*=t;uy*=t;uz*=t
                if ux*Vx+uy*Vy+uz*Vz>0: ux=-ux;uy=-uy;uz=-uz
                sk=max(.45*WP[2]+.55*H0,2.)/12.; tt=10*P[10]; w1=X0/(7.5*sk)+.35*math.sin(q0*2.2+X0/(16*sk)); w2=X0/(2.6*sk)+.25*math.sin(q0*3.1+X0/(7*sk)); w3=X0/(.95*sk); m1=q0*1.5; f0_=ns1(NS,w1+.5*q0,m1-tt); f1_=ns1(NS,w2+1.1*q0,m1*1.5-tt); f2_=ns1(NS,w3+2*q0,m1*2.2-tt); g0=(ns1(NS,w1+.5*q0+.06,m1-tt)-f0_)/.06; g1=(ns1(NS,w2+1.1*q0+.06,m1*1.5-tt)-f1_)/.06; g2_=(ns1(NS,w3+2*q0+.06,m1*2.2-tt)-f2_)/.06; far=min(1.,60./(Y0+1)); st=.07+f0_*.26+f1_*.44+f2_*.24; ka=.35+.65*min(H0/(.6*WP[2]),1.); sl=ka*(g0*.27+g1*.12+g2_*.018)*far+e[3]*.55; sv=e[4]*.55
                t=1/max(math.sqrt(bx*bx+by*by+bz*bz),1e-9); nx=nx*(1-on)+(ux-sl*1.0-sv*bx*t)*on; ny=ny*(1-on)+(uy-sv*by*t)*on; nz=nz*(1-on)+(uz-sv*bz*t)*on; t=1/math.sqrt(nx*nx+ny*ny+nz*nz); nx*=t;ny*=t;nz*=t; cc=-(Vx*nx+Vy*ny+Vz*nz)
            if cc<.02: t=cc-.02; nx-=Vx*t*-1*-1; ny-=Vy*t*-1*-1; nz-=Vz*t*-1*-1; cc=.02
            rx,ry,rz=Vx+2*cc*nx,Vy+2*cc*ny,Vz+2*cc*nz; sg=math.sqrt(var); occ=.5 if rz<0 else 1.; rz=abs(rz)*.9+.010+.55*sg*math.exp(-abs(rz)*6); t=1/math.sqrt(rx*rx+ry*ry+rz*rz); skyl(S,rx*t,ry*t,rz*t,c3)
            Fr=.02+.98*max(1-cc,0.)**(5*math.exp(-2.69*sg))/(1+22.7*sg**1.5)
            hx_,hy_,hz_=Sx-Vx,Sy-Vy,Sz-Vz; t=1/math.sqrt(hx_*hx_+hy_*hy_+hz_*hz_); hx_*=t;hy_*=t;hz_=max(hz_*t,1e-3); tx=-hx_/hz_-px; ty=-hy_/hz_-py; p=math.exp(-.5*(tx*tx+ty*ty)/var)/(6.2832*var); ch=min(max(-(Vx*hx_+Vy*hy_+Vz*hz_),0.),1.)
            sun=min(p*(.02+.98*(1-ch)**5)/(4*hz_**4*max(cc,.05))*sung,7.)*26; bh=max(Vx*Sx+Vy*Sy+Vz*Sz,0.)**3; Hh=max(e[0],0.); s1=.10*Hh*bh*(.5+.5*min(max(-(Vy*ny),0.),1.)); s2=s1**1.6*.35; m=1+.6*cc
            b0=.0022*m+.030*s1*.55+1.15*s2; b1=.0092*m+.150*s1*.55+.62*s2; b2=.0205*m+.135*s1*.55+.17*s2; fo=ss(-J,-.36,-.05)*foam; f0,f1,f2=.42,.33,.27
            if on>.02:
                sun*=1-on; au=WP[8]; gl=math.exp(-((X0/max(Y0,1.)-tAZ)/.55)**2)*.72+.28; x1=ss(hh,.02,.42); x2=ss(hh+.10*(st-.5),.34,.92); x3=ss(hh+.16*(st-.5),.86,1.05); cn=max(.42+1.25*(st-.25)+.60*sl,.12); Fr=min(Fr*1.5+.03,.60)*(1-.60*x2)
                p0=(.004*(1-au)+.030*au,.014*(1-au)+.013*au,.030*(1-au)+.004*au); p1=(.007*(1-au)+.36*au,.050*(1-au)+.118*au,.078*(1-au)+.010*au); p2=(.045*(1-au)+1.22*au,.205*(1-au)+.535*au,.235*(1-au)+.068*au); p3=(1.10*(1-au)+1.9*au,.80*(1-au)+1.15*au,.44*(1-au)+.36*au); bb=[0.,0.,0.]
                for q in range(3): v=p0[q]*(1-x1)+p1[q]*x1; v=v*(1-x2)+p2[q]*x2; v=v*(1-x3*.75)+p3[q]*x3*.75; bb[q]=v*(cn*(1-.5*x3)+.5*x3)*(gl if q else gl)*(1. if q0<=1 else .30)
                b0=b0*(1-on)+bb[0]*on; b1=b1*(1-on)+bb[1]*on; b2=b2*(1-on)+bb[2]*on
                gs=(ss(sl,.05,1.0)*.62+ss(-sl,.38,.8)*.12)*x1*gl*on*(.35+.65*st*1.6); b0+=(.35+.75*au)*gs; b1+=(.40+.30*au)*gs; b2+=(.34-.20*au)*gs
                fe=ss(k,.35,.9)*ss(H0/WP[2],.35,.75); lp=ss(q0,.72,1.) if q0<=1 else math.exp(-((q0-1)/.10)**2); fw=ss(st*.62+f2_*.30+lp*.50,.66,.92)*ss(lp,.05,.4)*fe; fo=min(max(fo*(1-on),fw),1.); f0=.18+1.35*gl; f1=.17+(.92+.0*au)*gl; f2=.17+(.52-.16*au)*gl
            elif WAVE and WP[8]>0: rg=math.exp(-(rz/.34)**2)*k*WP[8]*(.25+.75*math.exp(-((X0/Y0-tAZ)/.6)**2)); c3[0]+=.42*rg; c3[1]+=.18*rg; c3[2]+=.03*rg
            fg=1-math.exp(-(d/fogd)**1.1); t=1/math.sqrt(Vx*Vx+Vy*Vy+.000144); skyl(SF,Vx*t,Vy*t,.012*t,hz)
            sc=(1.,.60,.24); bd=(b0,b1,b2); ff=(f0,f1,f2)
            for q in range(3): v=c3[q]*Fr*occ+bd[q]*(1-Fr)+sc[q]*sun; v=v*(1-fo)+ff[q]*fo; C[r,q_,q]=min(v*(1-fg)+hz[q]*fg,14.)
            sx[r,q_]=w*.5+X/Y*F*w; sy[r,q_]=HOR*h-(Z-CAM)/Y*F/RAT*h; dz[r,q_]=Y
    return sx,sy,dz,C
@njit(parallel=True,fastmath=True)
def raster(sx,sy,dz,C,w,h,nt):      # микрополигоны с глубиной, полосами по столбцам
    R,Q=sx.shape; zb=np.full((h,w),1e9,np.float32); im=np.zeros((h,w,3),np.float32)
    for t_ in prange(nt):
        lo=w*t_//nt; hi=w*(t_+1)//nt
        for r in range(R-1):
            for q in range(Q-1):
                x0=sx[r,q];x3=sx[r+1,q+1]
                if (x0<lo-40 and x3<lo-40) or (x0>hi+40 and x3>hi+40): continue
                x1=sx[r,q+1];x2=sx[r+1,q]; y0=sy[r,q];y1=sy[r,q+1];y2=sy[r+1,q];y3=sy[r+1,q+1]
                i0=max(lo,int(math.ceil(min(x0,x1,x2,x3)-.5)));i1=min(hi-1,int(math.floor(max(x0,x1,x2,x3)-.5)))
                if i0>i1: continue
                j0=max(0,int(math.ceil(min(y0,y1,y2,y3)-.5)));j1=min(h-1,int(math.floor(max(y0,y1,y2,y3)-.5)))
                if j0>j1: continue
                for t in range(2):
                    if t==0: ax,ay,bx,by,cx,cy=x0,y0,x1,y1,x2,y2; ia,ja,ib,jb,ic,jc=r,q,r,q+1,r+1,q
                    else: ax,ay,bx,by,cx,cy=x3,y3,x2,y2,x1,y1; ia,ja,ib,jb,ic,jc=r+1,q+1,r+1,q,r,q+1
                    D=(by-cy)*(ax-cx)+(cx-bx)*(ay-cy)
                    if abs(D)<1e-9: continue
                    for j in range(j0,j1+1):
                        for i in range(i0,i1+1):
                            px=i+.5;py=j+.5; u=((by-cy)*(px-cx)+(cx-bx)*(py-cy))/D; v=((cy-ay)*(px-cx)+(ax-cx)*(py-cy))/D; s=1-u-v
                            if u<-1e-4 or v<-1e-4 or s<-1e-4: continue
                            z=u*dz[ia,ja]+v*dz[ib,jb]+s*dz[ic,jc]
                            if z<zb[j,i]:
                                zb[j,i]=z
                                for g in range(3): im[j,i,g]=u*C[ia,ja,g]+v*C[ib,jb,g]+s*C[ic,jc,g]
    return im,zb
def tone(c): x=np.maximum(c,0)*float(A.get('ex',1.12)); return np.clip((x*(2.51*x*.6+.03))/(x*(2.43*x*.6+.59)+.14),0,1)
NS=fbm(1024,1024,7,7,21,7,.62); NS=(NS-NS.min())/(NS.max()-NS.min())
def table(cl): az,el=np.meshgrid((np.arange(2048)+.5)/2048*2*np.pi-np.pi,((np.arange(640)+.5)/640)**2*np.pi/2); d=np.stack([np.sin(az)*np.cos(el),np.cos(az)*np.cos(el),np.sin(el)],-1); return sky(d,cl).astype('f4')
SKY,SKF=table(True),table(False); BG=None
def frame(n):
    global BG
    k=float(sm(np.float64(n),0,149)) if KIND in('wave','great','tsu') else 1. if WAVE else 0.
    t=(n%LOOP)/LOOP*SIMT if KIND not in('wave','great','tsu') else ((n+LOOP-149)%LOOP)/LOOP*SIMT      # подъём кончается там, где начинается цикл
    WP[:5]=WP0[:5]
    if KIND=='tsu' and n>149: c=((n-149)/70.)**1.6; WP[1]=WP0[1]*(1-c)+1.5*c; WP[2]=WP0[2]*(1+.15*c)
    B,OFF=pack(fields(t)); w,h=int(W*SS),int(H*SS); ys=rows(k); us=np.linspace(-.58,.58,int(w*1.16)); P=np.array([F,RAT,HOR,CAM,AZ,float(A.get('mic',.0011)),float(A.get('sun',.0040)),float(A.get('tr',1.)),float(A.get('foam',.5)),float(A.get('fog',9000.)),(t/SIMT)%1,SUN[0],SUN[1],SUN[2]])
    sx,sy,dz,C=shade(ys,us,k,WP,B,OFF,np.array(LS),SKY,SKF,NS,P,w,h); im,zb=raster(sx,sy,dz,C,w,h,8); f=F*w
    if BG is None: yy,xx=np.mgrid[0:h,0:w]; D=np.stack([(xx+.5-w/2)/f,np.ones((h,w)),(HOR*h-yy-.5)/(F/RAT*h)],-1); D/=np.linalg.norm(D,axis=-1,keepdims=True); BG=(sky(D)+disc(D)).astype('f4')
    im=np.where((zb<1e8)[...,None],im,BG)
    if WAVE and k>.3: im=spray(im,zb,n,k,w,h,f)
    im=cv2.resize(im.astype('f4'),(W,H),interpolation=cv2.INTER_AREA); b=np.zeros_like(im)
    for r_,a in((.004,.10),(.018,.07),(.06,.06)): q=max(1,int(r_*400)); s_=cv2.resize(np.minimum(im,9),(W//q,H//q),interpolation=cv2.INTER_AREA); b+=a*cv2.resize(cv2.GaussianBlur(s_,(0,0),r_*max(W,H)/q),(W,H),interpolation=cv2.INTER_LINEAR)
    o=tone(im*.86+b); o=np.where(o<=.0031308,o*12.92,1.055*o**(1/2.4)-.055); o=o+(np.random.default_rng(n).random((H,W,1))-.5)/255; cv2.imwrite(f'{OUT}/{n:04d}.png',(np.clip(o[...,::-1],0,1)*255+.5).astype('u1'),[cv2.IMWRITE_PNG_COMPRESSION,1])
def spray(im,zb,n,k,w,h,f):      # пыль срывается с гребня назад, капли падают с нависшей кромки
    r=np.random.default_rng(77); m=int(A.get('spn',160000 if TSU else 70000)); wx,wy,wa,ww,L=WP[:5]; x=wx+ww*(r.random(m)*2.5-1.4); life=(r.random(m)+n/LOOP*(1+r.integers(0,2,m)))%1; gx=np.linspace(x.min(),x.max(),700); T=np.zeros((700,3))
    for i in range(700):
        c=[prof(gx[i],q,k,WP) for q in np.linspace(wy-3,wy+L*1.15,160)]; e=min(c,key=lambda v:abs(v[2]-1.)); T[i]=(e[0],e[1],e[3])
    yc,zc,hc=[np.interp(x,gx,T[:,i]) for i in range(3)]; fall=r.random(m)<.42; cl=np.clip(np.interp(x*1.1+60,np.arange(400),r.random(400))*1.7-.35,0,1); a=np.clip(hc/wa*1.9-.75,0,1)*cl*sm(np.float64(k),.35,1.)*(1-life)**1.4*np.minimum(life*14,1); u=wa/10; nn=np.abs(r.normal(size=m)); g1=r.normal(size=m); g2=r.normal(size=m)
    X=x+life*g1*.7*u; Y=np.where(fall,yc-life*(.8+.5*nn)*u,yc+life*(2.5+2*nn)*u); Z=np.where(fall,zc-.05*u-life**1.5*(2.2+1.6*nn)*u,zc-.15*u+life**1.4*(.9+.9*nn)*u-life**2*.8*u)+g2*.05*u
    Y=np.maximum(Y,.5); sx=w/2+X/Y*f; sy=HOR*h-(Z-CAM)/Y*F/RAT*h; gl=np.exp(-((X/Y-math.tan(AZ))/.5)**2)*.8+.2; L_=np.zeros((h,w),'f4'); ok=(sx>1)&(sx<w-2)&(sy>1)&(sy<h-2); np.add.at(L_,(sy[ok].astype(int),sx[ok].astype(int)),(a*(.25+gl))[ok].astype('f4'))
    s=max(w,h)/1600; L_=cv2.GaussianBlur(L_,(0,0),.8*s)*.8+cv2.GaussianBlur(L_,(0,0),2.4*s)*.8+cv2.GaussianBlur(L_,(0,0),7*s)*.45; al=1-np.exp(-L_*float(A.get('sp',.8))); return im*(1-al[...,None]*.5)+np.array([1.45,.86,.38])*al[...,None]
if __name__=='__main__':
    a=A.get('n','0'); ns=[int(x) for x in a.split(',')] if '-' not in a else range(*[int(x) for x in a.split('-')])
    for n in ns:
        if os.path.exists(f'{OUT}/{n:04d}.png') and 'f' not in A: continue
        t0=time.time(); frame(n); print(KIND,SCR,n,round(time.time()-t0,1),flush=True)

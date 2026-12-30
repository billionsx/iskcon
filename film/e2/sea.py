from core import *
import ship
from scipy.fft import ifft2
# --- волны: сумма спектров на трёх плитках
class Casc:
    def __init__(s,Lm,n,wind,wd,kmin,kmax,seed,chop=1.):
        s.L=Lm;s.n=n;s.chop=chop;r=np.random.default_rng(seed)
        k=np.fft.fftfreq(n,1/n)*2*np.pi/Lm;s.kx,s.kz=np.meshgrid(k,k);s.k=np.hypot(s.kx,s.kz);k1=np.where(s.k==0,1,s.k)
        g=9.81;Lw=wind**2/g;c=(s.kx*math.cos(wd)+s.kz*math.sin(wd))/k1
        w=np.sqrt(g*k1);wp=.855*g/wind
        P=np.exp(-1.25*(wp/w)**4)/k1**4*np.where(c>0,c**2,.12*c**2)*.0081
        P*=(s.k>=kmin)&(s.k<kmax);dk=(2*np.pi/Lm)**2
        s.h0=(r.normal(size=(n,n))+1j*r.normal(size=(n,n)))*np.sqrt(P*dk/2);s.h0[0,0]=0
        s.h0c=np.conj(np.roll(np.roll(s.h0[::-1,::-1],1,0),1,1));s.w=w;s.k1=k1;s._k=None;s.buf=np.zeros((n,n,4),'f4');s.h0f=s.h0.astype('c8');s.h0cf=s.h0c.astype('c8');c=s.chop
        s.m=[(1+1j*(-1j*s.kx/k1*c)).astype('c8'),((-1j*s.kz/k1*c)+1j*(1j*s.kx)).astype('c8'),(1j*s.kz+1j*(s.kx*s.kx/k1*c)).astype('c8'),(s.kz*s.kz/k1*c).astype('c8')]
        s.t=ctx.texture((n,n),4,dtype='f4');s.t2=ctx.texture((n,n),4,dtype='f4')
        for t in(s.t,s.t2): t.repeat_x=t.repeat_y=True;t.anisotropy=4 if t is s.t2 else 1
    def up(s,t,amp=1.):
        if s._k==(t,amp): return
        s._k=(t,amp);w=(s.w*t).astype('f4');h=((s.h0f*(np.cos(w)+1j*np.sin(w)))+s.h0cf*(np.cos(w)-1j*np.sin(w)))*np.float32(amp)*np.float32(s.n*s.n)
        # по два вещественных поля в одном преобразовании
        q=np.stack([h*s.m[0],h*s.m[1],h*s.m[2],h*s.m[3]]);q=ifft2(q,axes=(1,2),overwrite_x=True)
        y,dx,dz,sx,sz,jx=q[0].real,q[0].imag,q[1].real,q[1].imag,q[2].real,q[2].imag;J=(1-jx)*(1-q[3].real)
        a=s.buf;a[...,0]=dx;a[...,1]=y;a[...,2]=dz;a[...,3]=J;s.t.write(a);a[...,0]=sx;a[...,1]=sz;a[...,2]=sx*sx+sz*sz;s.t2.write(a)
        for q in(s.t,s.t2): q.build_mipmaps();q.filter=(moderngl.LINEAR_MIPMAP_LINEAR,moderngl.LINEAR)
CASC=[Casc(420,256,9.5,.5,0,.16,1,1.1),Casc(83,256,9.5,.7,.16,1.4,2,1.1),Casc(15,256,9.5,.4,1.4,60,3,.8)]
SKY='''
uniform vec3 sun;uniform vec3 csun;uniform vec3 zen;uniform vec3 hor;uniform vec3 glow;uniform float cld;uniform float tm;
float h21(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*f*(f*(f*6.-15.)+10.);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
'''+FBM+'''vec3 sky(vec3 d,float c){float y=max(d.y,0.);vec3 k=mix(hor,zen,1.-exp(-y*4.2));float m=max(dot(d,sun),0.);
 k+=glow*(pow(m,5.)*.35+pow(m,40.)*.9)*exp(-y*3.);k+=csun*pow(m,900.)*.8;
 if(c>0.&&d.y>.004){vec2 p=d.xz/(d.y+.10)*.55+vec2(tm*.004,0.);float f=fbm(p*vec2(.8,1.9)+3.1);float a=smoothstep(.46,.80,f)*smoothstep(.0,.10,d.y)*c;float f2=fbm(p*vec2(.8,1.9)+3.1+normalize(sun.xz+1e-4)*.18);
  float lit=clamp(.45+(f-f2)*3.2,0.,1.);vec3 cc=mix(mix(hor,zen,.55)*.55,hor*1.15+glow*(.22+.9*pow(m,3.)),lit);k=mix(k,cc,a*.85);}
 return k;}
'''
P_SKY,Q_SKY=quad('#version 330\nin vec2 uv;out vec4 o;uniform mat4 ivp;uniform vec3 eye;'+SKY+'''
void main(){vec4 a=ivp*vec4(uv*2.-1.,1.,1.);vec3 d=normalize(a.xyz/a.w-eye);vec3 c=d.y<0.?sky(normalize(vec3(d.x,.0005,d.z)),0.):sky(d,cld);
 float m=dot(d,sun);if(d.y>-.002){c+=csun*smoothstep(.99994,.99997,m)*20.;}o=vec4(c,1.);}''')
# --- поверхность: сетка в экранных лучах
gx,gy=480,300
u=np.linspace(-1.25,1.25,gx+1);v=np.linspace(0,1,gy+1)
uu,vv=np.meshgrid(u,v);GV=ctx.buffer(np.dstack([uu,vv]).astype('f4').tobytes())
i=np.arange(gx*gy).reshape(gy,gx);a=(i//gx)*(gx+1)+(i%gx);GI=ctx.buffer(np.stack([a,a+1,a+gx+1,a+1,a+gx+2,a+gx+1],-1).astype('u4').tobytes())
P_SEA=ctx.program(vertex_shader='''#version 330
in vec2 q;uniform mat4 vp;uniform vec3 eye;uniform vec3 fr;uniform vec3 rt;uniform vec3 upv;uniform vec2 tf;uniform float hy,dn;
uniform sampler2D c0,c1,c2;uniform vec3 Ls;out vec3 P;out vec2 X;out float J;
void main(){ // строки сетки гуще к горизонту
 float dist=dn*pow(26000./dn,q.y); // метры по радиусу
 vec2 f=normalize(fr.xz);vec2 r=vec2(-f.y,f.x);float an=q.x*tf.x*1.35;vec2 d=f*cos(an)+r*sin(an);
 vec2 x=eye.xz-f*0.+d*dist;X=x;float k=1./(1.+dist*dist/9e6);
 vec4 a=textureLod(c0,x/Ls.x,max(0.,log2(dist/500.))),b=textureLod(c1,x/Ls.y,max(0.,log2(dist/110.))),c=textureLod(c2,x/Ls.z,max(0.,log2(dist/22.)));
 vec3 o=a.xyz*k+b.xyz*k+c.xyz*exp(-dist/80.);P=vec3(x.x+o.x,o.y,x.y+o.z);J=a.w+b.w;gl_Position=vp*vec4(P,1.);}''',
fragment_shader='#version 330\nin vec3 P;in vec2 X;in float J;layout(location=0) out vec4 o;layout(location=1) out vec4 o1;uniform float zlim=-1e9;void main(){if(P.z<zlim)discard;o=vec4(P,1.);o1=vec4(X,J,1.);}')
VA_SEAG=ctx.vertex_array(P_SEA,[(GV,'2f','q')],GI);P_SEAG=P_SEA;GB=GBuf(2)
P_SEA,Q_SEA=quad('#version 330\nvec3 P;vec2 X;float J;uniform sampler2D g0,g1;out vec4 o;uniform vec3 eye;uniform sampler2D c0,c1,c2,n0,n1,n2,refl;uniform vec3 Ls;uniform vec3 deep;uniform vec4 shp;uniform float wake;uniform float hasr;uniform vec2 res;uniform float haze;uniform float zlim=-1e9;'+SKY+'''
void main(){ivec2 I=ivec2(gl_FragCoord.xy);vec4 G0=texelFetch(g0,I,0);if(G0.w<.5)discard;P=G0.xyz;vec3 G1=texelFetch(g1,I,0).xyz;X=G1.xy;J=G1.z;float dist=length(P-eye);vec3 a=texture(n0,X/Ls.x).xyz,b=texture(n1,X/Ls.y).xyz,c=texture(n2,X/Ls.z).xyz;vec3 b2=texture(n1,X/Ls.y*.37+.21).xyz;
 float fa=exp(-dist/9000.),fc=exp(-dist/700.);vec2 s=a.xy*fa+b.xy*mix(.35,1.,exp(-dist/2500.))+c.xy*fc;
 // дисперсия наклонов, что не видна вдали, становится шероховатостью
 float var=.0015+(1.-fc)*.018+(1.-exp(-dist/2500.))*.012;
 vec3 N=normalize(vec3(-s.x,1.,-s.y));vec3 V=normalize(eye-P);float nv=max(dot(N,V),.0);N=normalize(N+V*max(0.,.02-nv));nv=clamp(dot(N,V),.02,1.);
 float F=.02+.98*pow(1.-nv,5.)/(1.+22.*var);
 vec3 R=reflect(-V,N);R.y=abs(R.y)+sqrt(var)*.55;R=normalize(R);vec3 rf=sky(R,0.);
 if(hasr>.5){vec2 q=gl_FragCoord.xy/res+vec2(N.x,-abs(N.z))*vec2(.055,.075);vec4 m=texture(refl,clamp(q,0.,1.));rf=mix(rf,m.rgb,m.a*.92);}
 vec3 H=normalize(V+sun);float nh=clamp(dot(N,H),0.05,1.),al=var*2.+.0009;float D=exp((nh*nh-1.)/(nh*nh*al))/(3.14*al*pow(nh,4.));
 vec3 sp=csun*D*F*.11*max(sun.y*6.,.25)*smoothstep(-.02,.05,sun.y);
 float th=pow(max(dot(V,-vec3(sun.x,0.,sun.z)),0.),3.)*max(0.,P.y*.5+.25);
 vec3 bd=deep*(1.+.7*max(N.y-.8,0.))+deep*vec3(.7,2.0,1.7)*th*(glow*.5+.25);
 vec3 col=mix(bd,rf,F)+sp;
 float fo=smoothstep(.62,.28,J)*.0;float jc=texture(n0,X/Ls.x).w+texture(n1,X/Ls.y).w;fo+=smoothstep(1.02,.62,jc-0.)*smoothstep(.35,.75,vn(X*1.7)+.35*vn(X*6.))*.55*exp(-dist/3500.);
 // след судна: пена у бортов и за кормой
 vec2 w=P.xz-shp.xy;vec2 sd=vec2(cos(shp.z),sin(shp.z));float lx=dot(w,sd),lz=dot(w,vec2(-sd.y,sd.x));float hb=9.2*pow(max(0.,1.-pow(abs(lx)/71.,3.)),.7);
 float e=abs(lz)-hb;float side=exp(-max(e,0.)/mix(1.2,5.,clamp((62.-lx)/130.,0.,1.)))*step(-71.,lx)*step(lx,72.);
 float bh=max(0.,-lx-60.);float st=exp(-pow(lz/(8.+bh*.05),2.))*exp(-bh/420.)*step(60.,-lx);
 float vk=exp(-pow((abs(lz)-(max(0.,70.-lx))*.24-1.)/(2.5+max(0.,70.-lx)*.025),2.))*exp(-max(0.,70.-lx)/220.)*step(lx,71.);
 if(wake>0.){float nse=fbm(X*.55)*.6+fbm(X*2.3)*.6;fo+=wake*(side*1.1+st*.85+vk*.5)*smoothstep(.42,.85,nse+.12);}
 vec3 lf=(hor*.8+zen*.5+csun*max(sun.y,0.)*.35+glow*.18);col=mix(col,lf*.9,clamp(fo,0.,.92));
 float hz=1.-exp(-dist*haze);vec3 dv=-V;col=mix(col,sky(normalize(vec3(dv.x,.004,dv.z)),0.),hz);o=vec4(col,1.);}''')
class _VS: # два прохода под прежним именем
    def render(s,VP):
        for k,c in enumerate(CASC): P_SEAG[f'c{k}']=k
        setu(P_SEAG,**s.u);P_SEAG['vp'].write(T(VP));GB.begin();VA_SEAG.render();GB.end();setu(P_SEA,g0=11,g1=12);Q_SEA.render()
VA_SEA=_VS()
def seau(**k):
    VA_SEA.u={q:k[q] for q in('eye','fr','tf','Ls','dn') if q in k};VA_SEA.u['zlim']=k.get('zlim',-1e9);setu(P_SEA,**k)
# --- судно
SB=ctx.buffer(ship.A.tobytes());SHF='3f 3f 3f 1f'
P_SH=ctx.program(vertex_shader='#version 330\nin vec3 p;uniform mat4 m;void main(){gl_Position=m*vec4(p,1.);}',fragment_shader='#version 330\nvoid main(){}')
VA_SH=ctx.vertex_array(P_SH,[(SB,'3f 28x','p')]) if False else ctx.vertex_array(P_SH,[(SB,'3f 7x4','p')])
SMAP=ctx.depth_texture((3072,3072));SMAP.compare_func='<=';SMAP.filter=(moderngl.LINEAR,moderngl.LINEAR);SF=ctx.framebuffer(depth_attachment=SMAP)
P_SHIP=ctx.program(vertex_shader='''#version 330
in vec3 p;in vec3 n;in vec3 c;in float m;uniform mat4 mw;uniform mat4 vp;uniform mat4 sm;uniform float clipy;out vec3 P,N,C,O;out float M;out vec4 S;
void main(){vec4 w=mw*vec4(p,1.);P=w.xyz;O=p;N=mat3(mw)*n;C=c;M=m;S=sm*vec4(p,1.);gl_ClipDistance[0]=w.y*clipy+1.5;gl_Position=vp*w;}''',
fragment_shader='#version 330\nin vec3 P,N,C,O;in float M;in vec4 S;out vec4 o;uniform vec3 eye;uniform sampler2DShadow sh;uniform float lamps;uniform float haze;'+SKY+'''
void main(){vec3 n=normalize(N);vec3 V=normalize(eye-P);if(dot(n,V)<0.)n=-n;vec3 q=S.xyz/S.w*.5+.5;float s=0.;for(int i=0;i<9;i++)s+=texture(sh,vec3(q.xy+vec2(i%3-1,i/3-1)*.0006,q.z-.0009));s/=9.;
 vec3 c=C;float rust=smoothstep(.55,.9,fbm(O.xy*vec2(.35,.09)+5.))*.5+.25*fbm(O.xy*vec2(2.2,.2));if(M>.5&&M<1.5)c=mix(c,c*.8+vec3(.010,.006,.0035),rust*.6);else if(M<.5)c*=.88+.2*fbm(O.xz*.8+O.y);
 float nl=max(dot(n,sun),0.)*s;float up=n.y*.5+.5;vec3 am=mix(hor*.35+zen*.15,zen*1.1+hor*.35,up);float ao=mix(.55,1.,clamp((O.y-4.)/8.+up*.5,0.,1.));
 vec3 L=c*(csun*nl*.42*smoothstep(-.03,.04,sun.y)+am*ao+glow*.28*pow(max(dot(n,normalize(vec3(sun.x,.1,sun.z))),0.),1.5));
 float f=pow(1.-clamp(dot(n,V),0.,1.),5.);vec3 r=reflect(-V,n);r.y=abs(r.y);if(M<1.5&&M>.5)L+=sky(r,0.)*(.03+.35*f)*.5;if(M>1.5)L+=sky(r,0.)*.25;
 if(M>2.5)L+=vec3(2.4,1.45,.62)*lamps;
 float d=length(P-eye);L=mix(L,sky(normalize(vec3(-V.x,.004,-V.z)),0.),1.-exp(-d*haze));o=vec4(L,1.);}''')
VA_SHIP=ctx.vertex_array(P_SHIP,[(SB,SHF,'p','n','c','m')])
REF=Target(W//2,H//2);SKT=Target()
P_CP,Q_CP=quad('#version 330\nin vec2 uv;out vec4 o;uniform sampler2D a;void main(){o=texelFetch(a,ivec2(gl_FragCoord.xy),0);}')
def sky1(iv,eye,lk,t,clear=True):
    if SUB[0]==0:
        f=ctx.fbo if 0 else main.fbo;SKT.fbo.use();ctx.disable(moderngl.DEPTH_TEST);P_SKY['ivp'].write(T(iv));setu(P_SKY,eye=eye);lk.set(P_SKY,t);Q_SKY.render();main.fbo.use()
    ctx.disable(moderngl.DEPTH_TEST);SKT.tex.use(0);P_CP['a']=0;Q_CP.render()
class Look:
    def __init__(s,sun_el=6,sun_az=0,csun=(9,5.2,2.8),zen=(.10,.17,.32),hor=(.55,.42,.36),glow=(1.5,.75,.35),deep=(.006,.022,.032),cld=1,haze=.00006,lamps=0,amp=1.):
        a,e=math.radians(sun_az),math.radians(sun_el);s.sun=np.array([math.cos(e)*math.cos(a),math.sin(e),math.cos(e)*math.sin(a)]);s.csun=np.array(csun,'f8');s.zen=np.array(zen,'f8');s.hor=np.array(hor,'f8');s.glow=np.array(glow,'f8');s.deep=np.array(deep,'f8');s.cld=cld;s.haze=haze;s.lamps=lamps;s.amp=amp
    def lerp(s,o,t):
        r=Look();
        for k in s.__dict__: setattr(r,k,mix(getattr(s,k),getattr(o,k),t))
        r.sun=r.sun/np.linalg.norm(r.sun);return r
    def set(s,p,t): NTX.use(15);setu(p,ntx=15,sun=s.sun,csun=s.csun,zen=s.zen,hor=s.hor,glow=s.glow,cld=float(s.cld),tm=float(t))
def rot(yaw,pitch=0,roll=0):
    c,s=math.cos(yaw),math.sin(yaw);Y=np.array([[c,0,-s],[0,1,0],[s,0,c]]);c,s=math.cos(roll),math.sin(roll);X=np.array([[1,0,0],[0,c,-s],[0,s,c]]);c,s=math.cos(pitch),math.sin(pitch);Z=np.array([[c,-s,0],[s,c,0],[0,0,1]]);m=np.eye(4);m[:3,:3]=Y@Z@X;return m
def near(eye,fr,fov):
    a=math.asin(max(-1,min(1,-fr[1])))+math.radians(fov)*.5+.05;return float(max(1.2,.72*max(eye[1]-1.6,.4)/math.tan(max(a,.05)) if a<1.5 else 1.2))
_SS=[None]
def sea(t,j,eye,tgt,fov,lk,ship_pos=None,yaw=0,wake=1.):
    eye=np.array(eye,'f8');tgt=np.array(tgt,'f8')
    for c in(CASC if SUB[0]==0 else ()):c.up(t,lk.amp)
    V=look(eye,tgt);P0=persp(fov,W/H,.5,30000.);VP=jit(P0,j)@V;fr=tgt-eye;fr/=np.linalg.norm(fr)
    main.fbo.clear(0,0,0,1,depth=1.);ctx.disable(moderngl.DEPTH_TEST);iv=np.linalg.inv((P0@V).astype('f8')).astype('f4');sky1(iv,eye,lk,t)
    ctx.enable(moderngl.DEPTH_TEST);has=ship_pos is not None
    if has:
        MW=rot(yaw,math.radians(.55)*math.sin(t*.52),math.radians(1.6)*math.sin(t*.41+1));MW[:3,3]=[ship_pos[0],.35*math.sin(t*.6),ship_pos[1]]
        sd=np.linalg.inv(MW[:3,:3])@lk.sun;S=ortho(-90,90,-60,60,-200,200)@look(sd*100+np.array([0,8,0]),(0,8,0),(0,1,0) if abs(sd[1])<.95 else (1,0,0))
        if SUB[0]==0: _SS[0]=S
        S=_SS[0]
        SF.use();ctx.viewport=(0,0,3072,3072);SUB[0] or SF.clear(depth=1.);P_SH['m'].write(T(S));ctx.polygon_offset=(1.,1.);SUB[0] or VA_SH.render();ctx.polygon_offset=(0,0)
        # отражение
        REF.fbo.use();ctx.viewport=(0,0,W//2,H//2);REF.fbo.clear(0,0,0,0,depth=1.)
        F=np.diag([1,-1,1,1.]);dship(t,VP,F@MW,S,eye,lk,flip=True)
        main.fbo.use();ctx.viewport=(0,0,W,H);dship(t,VP,MW,S,eye,lk)
    for k,(c) in enumerate(CASC):
        c.t.use(k);c.t2.use(k+3);setu(P_SEA,**{f'c{k}':k,f'n{k}':k+3})
    REF.tex.use(6);seau(refl=6,hasr=1. if has else 0.,Ls=(CASC[0].L,CASC[1].L,CASC[2].L),dn=near(eye,fr,fov),eye=eye,fr=fr,tf=(math.atan(math.tan(math.radians(fov)/2)*W/H),0.),deep=lk.deep,shp=(float(ship_pos[0]),float(ship_pos[1]),float(yaw),0.) if has else (1e6,1e6,0.,0.),wake=float(wake if has else 0),res=(float(W),float(H)),haze=float(lk.haze))
    lk.set(P_SEA,t);VA_SEA.render(VP)
def dship(t,VP,MW,S,eye,lk,flip=False):
    ctx.enable(moderngl.DEPTH_TEST);SMAP.use(7);setu(P_SHIP,sh=7,eye=eye,lamps=float(lk.lamps),clipy=-1. if flip else 0.,haze=float(lk.haze));lk.set(P_SHIP,t)
    P_SHIP['mw'].write(T(MW));P_SHIP['vp'].write(T(VP));P_SHIP['sm'].write(T(S));VA_SHIP.render()
NIGHT=Look(-4,35,csun=(0.4,.25,.2),zen=(.012,.022,.05),hor=(.05,.06,.095),glow=(.22,.11,.07),deep=(.001,.004,.008),cld=.8,lamps=1.)
DAWN=Look(3.2,35,csun=(11,5.6,2.6),zen=(.11,.17,.30),hor=(.46,.33,.28),glow=(1.5,.72,.32),cld=1.,lamps=.35)
DAY=Look(28,60,csun=(8,7.4,6.4),zen=(.12,.24,.50),hor=(.55,.66,.76),glow=(.3,.28,.24),deep=(.006,.03,.05),cld=1.)
if __name__=='__main__':
    import time,sys
    a=time.time();print('ship');f=frame(lambda t,j:sea(t,j,(150,9,70),(0,10,0),32,DAWN,(0,0),0.),3.,4);print(time.time()-a);save(f,'/tmp/s1.jpg')
    a=time.time();f=frame(lambda t,j:sea(t,j,(120,6,95),(10,9,0),40,NIGHT,(0,0),0.),3.,4,expo=2.);print(time.time()-a);save(f,'/tmp/s2.jpg')
    f=frame(lambda t,j:sea(t,j,(60,45,130),(0,6,0),40,DAY,(0,0),0.),3.,4,expo=.8);save(f,'/tmp/s3.jpg')

# лайнер в небе над облаками: облака рассчитаны в объёме (в половину размера, один раз за кадр), самолёт сеткой с отражением неба
from core import *
import planemesh
SB=ctx.buffer(planemesh.A.tobytes())
# --- объёмный шум
def _n3():
    import os;f=__file__.rsplit('/',1)[0]+'/noise3.npy'
    if os.path.exists(f): return np.load(f)
    n=96;g=np.arange(n);Z,Y,X=np.meshgrid(g,g,g,indexing='ij');r=np.random.default_rng(4)
    def val(P):
        c=r.random((P,P,P));p=[q/n*P for q in(Z,Y,X)];i=[np.floor(q).astype(int) for q in p];f=[q-k for q,k in zip(p,i)];f=[q*q*(3-2*q) for q in f];o=0
        for a in(0,1):
            for b in(0,1):
                for d in(0,1): o=o+c[(i[0]+a)%P,(i[1]+b)%P,(i[2]+d)%P]*(f[0] if a else 1-f[0])*(f[1] if b else 1-f[1])*(f[2] if d else 1-f[2])
        return o
    def wor(P):
        pt=r.random((P,P,P,3));p=[q/n*P for q in(Z,Y,X)];i=[np.floor(q).astype(int) for q in p];o=np.full((n,n,n),9.)
        for a in(-1,0,1):
            for b in(-1,0,1):
                for d in(-1,0,1):
                    c=pt[(i[0]+a)%P,(i[1]+b)%P,(i[2]+d)%P];o=np.minimum(o,(i[0]+a+c[...,0]-p[0])**2+(i[1]+b+c[...,1]-p[1])**2+(i[2]+d+c[...,2]-p[2])**2)
        return 1-np.clip(np.sqrt(o),0,1)
    w=wor(6)*.55+wor(12)*.29+wor(24)*.16;v=val(4)*.5+val(8)*.27+val(16)*.15+val(32)*.08;a=w*.62+v*.38;hf=wor(16)*.6+wor(32)*.4
    q=lambda x:((x-x.min())/(x.max()-x.min())*255).astype('u1');o=np.stack([q(a),q(hf)],-1);np.save(f,o);return o
_a=_n3();N3=ctx.texture3d((96,96,96),2,_a.tobytes());N3.filter=(moderngl.LINEAR,moderngl.LINEAR);N3.repeat_x=N3.repeat_y=N3.repeat_z=True
SKYF='''uniform vec3 sun,csun,zen,hor,glow;uniform float stars;
float h31(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
vec3 sky(vec3 d){float y=max(d.y,-.02);float m=max(dot(d,sun),0.);vec3 k=mix(hor,zen,1.-exp(-max(y,0.)*3.6));k+=glow*(pow(m,6.)*.30+pow(m,60.)*.8)*exp(-max(y,0.)*2.2);k+=csun*(pow(m,1400.)*1.2+smoothstep(.99990,.99994,m)*14.);return k;}
'''
cw,chh=W//3,H//3
CL=ctx.texture((cw,chh),4,dtype='f2');CL.filter=(moderngl.LINEAR,moderngl.LINEAR);CL.repeat_x=CL.repeat_y=False;CLF=ctx.framebuffer([CL])
P_C,Q_C=quad('#version 330\nin vec2 uv;out vec4 o;uniform mat4 ivp;uniform vec3 eye,off;uniform sampler3D n3;uniform float cov,y0,y1,lit;uniform vec3 amb;'+SKYF+FBM+'''
float dens(vec3 p,float lod){float h=(p.y-y0)/(y1-y0);if(h<0.||h>1.)return 0.;vec3 q=p+off;float c=fbm(q.xz*.00042+3.);float big=fbm(q.xz*.00011+11.);float cv=smoothstep(.40,.64,c*.62+big*.38+cov-.5);float top=mix(.30,1.,cv);float pr=smoothstep(0.,.10,h)*smoothstep(top,top*.45,h);
 float b=texture(n3,q*vec3(.00062,.00085,.00062)).r;float d=cv*pr-(1.-b)*.62;if(lod>0.&&d>-.05){float e=texture(n3,q*.0034+.3).g;d-=(1.-e)*.16*lod;}return clamp(d*3.2,0.,1.);}
void main(){vec4 a=ivp*vec4(uv*2.-1.,1.,1.);vec3 d=normalize(a.xyz/a.w-eye);float jt=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
 if(d.y>-.0015&&eye.y>y1){o=vec4(0.,0.,0.,1.);return;}
 float t0=eye.y>y1?(y1-eye.y)/d.y:0.,t1=d.y<0.?(y0-eye.y)/d.y:(y1-eye.y)/d.y;t1=min(t1,60000.);if(t0>58000.){vec3 f=sky(normalize(vec3(d.x,.0,d.z)));o=vec4(f,0.);return;}
 float T=1.;vec3 L=vec3(0);float t=t0,ds=max((t1-t0)/54.,14.);ds=min(ds,420.);float td=0.,wd=0.;float g=dot(d,sun);float ph=mix(.55,(1.-.49)/pow(1.+.49-1.4*g,1.5),.42);t+=ds*jt;
 for(int i=0;i<54;i++){if(T<.015||t>t1)break;vec3 p=eye+d*t;float lod=exp(-t/9000.);float D=dens(p,lod);if(D>.004){float s=0.;float st=45.;vec3 q=p;for(int k=0;k<4;k++){q+=sun*st;s+=dens(q,0.)*st;st*=1.8;}
   float bs=exp(-s*.0068)*.75+exp(-s*.0017)*.25;float h=(p.y-y0)/(y1-y0);float pw=1.-exp(-D*ds*.016);vec3 c=csun*lit*bs*ph*mix(.6,1.,pw)+amb*mix(.35,1.,h)+glow*.10*pow(max(g,0.),3.)*bs;
   float e=1.-exp(-D*ds*.0115);L+=T*e*c;td+=T*e*t;wd+=T*e;T*=1.-e;}t+=ds*(D>.0?1.:1.35)*(1.+t*.00001);}
 float z=wd>0.?td/wd:t1;vec3 f=sky(normalize(vec3(d.x,.0,d.z)));float hz=1.-exp(-z*.000036);L=mix(L,f*(1.-T),hz);
 // то, что видно в просвете: далёкая вода и дымка
 float tg=(y0-2600.-eye.y)/min(d.y,-.0001);vec3 sea=mix(zen*.13+hor*.035,f,1.-exp(-tg*.000022));sea+=csun*.05*pow(max(dot(reflect(d,vec3(0,1,0)),sun),0.),30.)*exp(-tg*.00003);o=vec4(L+sea*T,0.);}''')
P_BG,Q_BG=quad('#version 330\nin vec2 uv;out vec4 o;uniform mat4 ivp;uniform vec3 eye;uniform sampler2D cl;uniform float cir;uniform vec2 dr;'+SKYF+FBM+'''
void main(){vec4 a=ivp*vec4(uv*2.-1.,1.,1.);vec3 d=normalize(a.xyz/a.w-eye);vec2 px=.75/vec2(640.,360.);vec4 c=.25*(texture(cl,uv+px)+texture(cl,uv-px)+texture(cl,uv+px*vec2(1.,-1.))+texture(cl,uv+px*vec2(-1.,1.)));vec3 k=vec3(0);
 if(c.a>.0){k=sky(d);if(stars>0.&&d.y>0.){vec3 q=d*230.;vec3 i=floor(q);float r=h31(i);if(r>.9965){vec3 f=fract(q)-.5;k+=vec3(.8,.88,1.)*exp(-dot(f,f)*26.)*(r-.9965)*260.*stars;}}
  if(cir>0.&&d.y>.01){vec2 p=d.xz/(d.y+.12)*1.4+dr;float f=fbm(p*vec2(.7,2.6))*.7+fbm(p*vec2(1.9,7.)+5.)*.3;float m=max(dot(d,sun),0.);float al=smoothstep(.50,.80,f)*smoothstep(.01,.16,d.y)*cir;k=mix(k,hor*1.05+csun*.03+glow*(.15+.6*pow(m,3.)),al*.55);}}
 o=vec4(c.rgb+k*clamp(c.a,0.,1.),1.);}''')
SM=ctx.depth_texture((2048,2048));SM.compare_func='<=';SM.filter=(moderngl.LINEAR,moderngl.LINEAR);SMF=ctx.framebuffer(depth_attachment=SM)
P_S=ctx.program(vertex_shader='#version 330\nin vec3 p;uniform mat4 m;void main(){gl_Position=m*vec4(p,1.);}',fragment_shader='#version 330\nvoid main(){}');VA_S=ctx.vertex_array(P_S,[(SB,'3f 7x4','p')])
P_P=ctx.program(vertex_shader='#version 330\nin vec3 p,n,c;in float m;uniform mat4 vp,mw,sm;out vec3 P,N,Cc,O;out float M;out vec4 S;void main(){O=p;vec4 w=mw*vec4(p,1.);P=w.xyz;N=mat3(mw)*n;Cc=c;M=m;S=sm*vec4(p,1.);gl_Position=vp*w;}',fragment_shader='#version 330\nin vec3 P,N,Cc,O;in float M;in vec4 S;out vec4 o;uniform vec3 eye,amb,deck;uniform sampler2DShadow sh;uniform float lit,cabin,nav,tm;'+SKYF+FBM+'''
vec3 env(vec3 r,float ro){vec3 u=sky(normalize(vec3(r.x,abs(r.y)+.02,r.z)));u=min(u,vec3(6.)*(1.-ro)+1.2);vec3 dn=deck*(.75+.5*fbm(r.xz/(abs(r.y)+.25)*2.));return mix(dn,u,smoothstep(-.10-ro*.3,.08+ro*.3,r.y));}
void main(){vec3 n=normalize(N),V=normalize(eye-P);if(dot(n,V)<0.)n=-n;vec3 q=S.xyz*.5+.5;float s=0.;for(int i=0;i<4;i++)s+=texture(sh,vec3(q.xy+(vec2(i%2,i/2)-.5)*.0009,q.z-.0022));s*=.25;
 vec3 c=Cc;float ro=.32,F0=.05,em=0.;vec3 e=vec3(0);
 float pl=0.; // стыки обшивки
 if(M<1.5){ float k=smoothstep(.30,.26,abs(O.y+.25))*0.;bool f=abs(O.z)<2.02&&O.y<2.1;
  if(f){float by=O.y;if(O.x<13.)by-=0.;float low=smoothstep(-.52,-.56,by);c=mix(c,vec3(.60,.61,.63),low);F0=mix(.05,.55,low);ro=mix(.30,.26,low);
   pl=max(smoothstep(.985,1.,abs(fract(O.x/2.4)*2.-1.)),smoothstep(.992,1.,abs(fract(atan(O.z,O.y)*2.2)*2.-1.)));
   // окна салона
   float wx=O.x*1.0/1.02;vec2 w=vec2(fract(wx)-.5,(O.y-.42));float inr=step(-12.8,O.x)*step(O.x,16.0)*step(.5,abs(O.z));float r=length(max(abs(w)-vec2(.055,.10),0.))-.075;float fw=.012;float win=smoothstep(fw,-fw,r)*inr;float rim=smoothstep(.05,.02,abs(r))*inr;c=mix(c,vec3(.55),rim*.5);c=mix(c,vec3(.015,.018,.022),win);ro=mix(ro,.08,win);F0=mix(F0,.06,win);float on=step(.22,fract(sin(floor(wx)*12.9)*43758.5));e+=win*cabin*on*vec3(1.6,1.05,.52);
   // двери
   for(int i=0;i<2;i++){float dx=i==0?17.05:-13.9;vec2 g=abs(vec2(O.x-dx,O.y-.10))-vec2(.43,.92);float dd=length(max(g,0.))+min(max(g.x,g.y),0.)-.12;pl=max(pl,smoothstep(.03,.012,abs(dd))*step(.3,abs(O.z)));}
   // кабина
   if(O.x>17.9&&O.y>.2){float az=atan(abs(O.z),O.x-17.55);float lo=.60+.10*smoothstep(.5,1.4,az),hi=1.02-.05*smoothstep(.8,1.5,az);float v=max(lo-O.y,O.y-hi);float d=1e3;for(int i=0;i<4;i++){float c0=.235+float(i)*.40;d=min(d,length(max(vec2(abs(az-c0)-.165,v+.035),0.))-.035);}
    float gl=smoothstep(.010,-.010,d);float fr=smoothstep(.045,.02,abs(d));c=mix(c,c*.72,fr*.6);c=mix(c,vec3(.010,.012,.016),gl);ro=mix(ro,.05,gl);F0=mix(F0,.08,gl);pl*=1.-gl;}
  }else{pl=smoothstep(.99,1.,abs(fract(O.y/1.5)*2.-1.))*.7;}
 }else if(M<2.5){F0=.50;ro=.30+.10*fbm(O.xz*1.3);float sp=abs(O.z);pl=max(smoothstep(.988,1.,abs(fract(sp/1.6)*2.-1.)),smoothstep(.99,1.,abs(fract((O.x+sp*.74)/1.45)*2.-1.)));c*=.92+.16*fbm(vec2(floor(sp/1.6),floor((O.x+sp*.74)/1.45))*7.3);if(sp<1.)pl=0.;}
 else if(M<3.5){F0=.62;ro=.22;c=mix(c,vec3(.36,.33,.31),smoothstep(-3.6,-5.2,O.x-(6.9-15.5*(abs(O.z)-.6)/19.9+2.6)));}
 else {F0=.03;ro=.6;}
 c*=1.-pl*.30;vec3 r=reflect(-V,n);float nv=max(dot(n,V),.02);vec3 Fm=mix(vec3(F0),c*1.02,step(.3,F0));vec3 F=Fm+(max(vec3(1.-ro),Fm)-Fm)*pow(1.-nv,5.);
 float up=n.y*.5+.5;vec3 am=mix(deck*.50,amb*.85,up);float ao=M>1.5&&M<3.5?mix(.72,1.,clamp((abs(O.z)-1.6)/3.,0.,1.)):1.;
 float nl=max(dot(n,sun),0.)*s*smoothstep(-.05,.03,sun.y+.03);vec3 dif=c*(1.-step(.3,F0)*.86)*(csun*lit*nl*.50+am*ao);vec3 H_=normalize(V+sun);float a=ro*ro;float nh=max(dot(n,H_),0.);float D=a*a/(3.14*pow(nh*nh*(a*a-1.)+1.,2.));
 vec3 col=dif+env(r,ro)*F*ao+csun*lit*F*min(D,40.)*nl*.12+e;
 // огни: крыло левое красное, правое зелёное, без мигающих точек поверх кадра
 float tip=smoothstep(20.1,20.5,abs(O.z));col+=nav*tip*(O.z<0.?vec3(2.2,.10,.06):vec3(.08,1.6,.35));
 col+=nav*vec3(1.2,.8,.45)*.10*smoothstep(-16.,-12.,-abs(O.z))*step(1.5,M)*smoothstep(.0,.6,n.y)*0.;
 o=vec4(col,1.);}''')
VA_P=ctx.vertex_array(P_P,[(SB,'3f 3f 3f 1f','p','n','c','m')])
def LK(el,az,**k): a,e=math.radians(az),math.radians(el);return dict(sun=np.array([math.cos(e)*math.cos(a),math.sin(e),math.cos(e)*math.sin(a)]),**{q:np.array(v,'f8') if isinstance(v,tuple) else float(v) for q,v in k.items()})
MODES=dict(day=LK(38,52,csun=(7.2,6.8,6.1),zen=(.050,.135,.36),hor=(.42,.58,.78),glow=(.35,.33,.28),amb=(.34,.46,.66),deck=(.72,.76,.82),lit=.24,cabin=0,nav=0,stars=0,cir=.7,cov=.5),
 sunset=LK(5.,62,csun=(12.,5.0,1.7),zen=(.040,.085,.24),hor=(.62,.34,.24),glow=(2.0,.85,.32),amb=(.12,.15,.28),deck=(.36,.24,.24),lit=.34,cabin=.16,nav=.35,stars=0,cir=1.,cov=.5),
 night=LK(33,118,csun=(.62,.76,1.02),zen=(.0035,.0065,.017),hor=(.016,.024,.046),glow=(.03,.04,.06),amb=(.014,.021,.040),deck=(.034,.044,.066),lit=.34,cabin=1.,nav=1.,stars=1.,cir=.3,cov=.5))
def lk(mode):
    if isinstance(mode,str): return MODES[mode]
    a,b,u=mode;r={k:mix(MODES[a][k],MODES[b][k],u) for k in MODES[a]};r['sun']=r['sun']/np.linalg.norm(r['sun']);return r
def draw(t,j,eye,tgt,fov,mode='day',bank=0.,fly=150.,deck=(-1500.,-520.),night=None):
    """самолёт в начале координат летит в +x; облака уходят назад со скоростью fly м/с"""
    K=lk(mode);eye=np.array(eye,'f8');V=look(eye,tgt);P0=persp(fov,W/H,.5,70000.);iv=np.linalg.inv((P0@V).astype('f8'));U=lambda p:setu(p,sun=K['sun'],csun=K['csun'],zen=K['zen'],hor=K['hor'],glow=K['glow'],stars=K['stars'],lit=K['lit'],amb=K['amb'],deck=K['deck'],cir=K['cir'],cov=K['cov'],cabin=K['cabin'],nav=K['nav'])
    if SUB[0]==0:
        CLF.use();ctx.viewport=(0,0,cw,chh);ctx.disable(moderngl.DEPTH_TEST|moderngl.BLEND);P_C['ivp'].write(T(iv));N3.use(0);NTX.use(15);U(P_C);setu(P_C,eye=eye,off=(float(t*fly),0.,1700.),n3=0,ntx=15,y0=float(deck[0]),y1=float(deck[1]));Q_C.render()
        rl=math.radians(bank)+math.radians(.9)*math.sin(t*.43);pi=math.radians(1.6)+math.radians(.25)*math.sin(t*.6+1);c,s=math.cos(rl),math.sin(rl);X=np.array([[1,0,0],[0,c,-s],[0,s,c]]);c,s=math.cos(pi),math.sin(pi);Z=np.array([[c,-s,0],[s,c,0],[0,0,1]]);m=np.eye(4);m[:3,:3]=Z@X;m[1,3]=.35*math.sin(t*.7);draw.m=m
        sd=m[:3,:3].T@K['sun'];up=(0,1,0) if abs(sd[1])<.9 else (1,0,0);draw.S=ortho(-26,26,-26,26,-60,60)@look(sd*30,(0,0,0),up);SMF.use();ctx.viewport=(0,0,2048,2048);ctx.enable(moderngl.DEPTH_TEST);SMF.clear(depth=1.);P_S['m'].write(T(draw.S));VA_S.render()
    main.fbo.use();ctx.viewport=(0,0,W,H);main.fbo.clear(0,0,0,1,depth=1.);ctx.disable(moderngl.DEPTH_TEST|moderngl.BLEND);CL.use(0);NTX.use(15);P_BG['ivp'].write(T(np.linalg.inv((jit(P0,j)@V).astype('f8'))));U(P_BG);setu(P_BG,eye=eye,cl=0,ntx=15,dr=(float(t*.004),0.));Q_BG.render()
    ctx.enable(moderngl.DEPTH_TEST);SM.use(1);U(P_P);setu(P_P,eye=eye,sh=1,ntx=15,tm=float(t));P_P['vp'].write(T((jit(persp(fov,W/H,1.,2000.),j)@V)));P_P['mw'].write(T(draw.m));P_P['sm'].write(T(draw.S));VA_P.render();ctx.disable(moderngl.DEPTH_TEST)
if __name__=='__main__':
    import time,subprocess
    fs=[]
    for i,(m,e,g,f) in enumerate((('day',(34,9,46),(1,0,0),36),('day',(-38,14,-30),(2,0,0),40),('sunset',(30,3,44),(0,.5,0),34),('night',(26,8,34),(3,0,0),40))):
        im=frame(lambda t,j:draw(t,j,e,g,f,m),3.,2,bloom=.35);a=time.time();im=frame(lambda t,j:draw(t,j,e,g,f,m),3.1,2,bloom=.35);print(m,time.time()-a);save(im,f'/tmp/p{i}.jpg');fs.append(f'/tmp/p{i}.jpg')
    subprocess.run(['python3','/tmp/sheet.py',*fs])

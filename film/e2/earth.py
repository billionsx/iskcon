from core import *
import cv2,ship,planemesh
from scipy.interpolate import PchipInterpolator
SRC='/home/user/film/src/';IMG='/home/user/film/npm/package/example/img/'
def rd(p): return (cv2.cvtColor(cv2.imread(p),cv2.COLOR_BGR2RGB)/255.)**2.2
def t16(a):
    t=tex(a.astype('f2'));t.anisotropy=4;return t
_m=rd(IMG+'earth-blue-marble.jpg')
BASE=t16(_m);BASE.repeat_x=True
_h=cv2.imread(IMG+'earth-topology.png',0).astype('f4')/255;_h=cv2.GaussianBlur(_h,(0,0),.8);TOPO=tex(_h.astype('f2'));TOPO.anisotropy=1;TOPO.repeat_x=True
SH=[('map-india',64,4,96,36)]+[(f'map-sea-{i}',-80+44*i,2,-36+44*i,47.5) for i in range(4)]
RG=(-84.,-2.,100.,51.) # общая полоса подробных карт одним листом
def _strip():
    f=__file__.rsplit('/',1)[0]+'/strip.npy'
    import os
    if os.path.exists(f): return np.load(f)
    w,h=9200,2650;lon=RG[0]+(np.arange(w)+.5)/w*(RG[2]-RG[0]);lat=RG[3]-(np.arange(h)+.5)/h*(RG[3]-RG[1]);M=lambda l:np.log(np.tan(np.pi/4+np.radians(l)/2));q=lambda x:np.clip(x,0,1)**2*(3-2*np.clip(x,0,1))
    bm=cv2.imread(IMG+'earth-blue-marble.jpg');bh,bw=bm.shape[:2];X,Y=np.meshgrid(((lon+180)/360*bw-.5).astype('f4'),((90-lat)/180*bh-.5).astype('f4'));o=(cv2.remap(bm,X,Y,cv2.INTER_CUBIC)/255.)[...,::-1].astype('f4')**2.2;A=np.zeros((h,w),'f4')
    for i in(1,2,3,4,0):
        n,x0,y0,x1,y1=SH[i];im=cv2.GaussianBlur(rd(SRC+n+'.webp').astype('f4'),(0,0),.4);ih,iw=im.shape[:2];c=np.nonzero((lon>x0)&(lon<x1))[0];r=np.nonzero((lat>y0)&(lat<y1))[0];lo,la=lon[c],lat[r]
        X,Y=np.meshgrid(((lo-x0)/(x1-x0)*iw-.5).astype('f4'),((M(y1)-M(la))/(M(y1)-M(y0))*ih-.5).astype('f4'));v=cv2.remap(im,X,Y,cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE)*1.25;ex0,ex1=(x0,x1) if i==0 else (-80.,96.);e=np.minimum(np.minimum(lo-ex0,ex1-lo)[None],np.minimum(la-y0,y1-la)[:,None])/1.2;e=q(e).astype('f4')[...,None];sl=np.ix_(r,c);o[sl]=o[sl]*(1-e)+v*e;A[sl]=np.maximum(A[sl],e[...,0])
    o=np.dstack([np.clip(o,0,1)**(1/2.2),A]);o=(o*255+.5).astype('u1');np.save(f,o);return o
STR=tex(_strip());STR.repeat_x=STR.repeat_y=False
rng=np.random.default_rng(1)
def world(lon,lat,r=1.):
    a,b=np.radians(lon),np.radians(lat);return np.stack([np.cos(b)*np.sin(a),np.sin(b),np.cos(b)*np.cos(a)],-1)*r
NX,NY=400,300
_q=np.stack(np.meshgrid(np.linspace(-1,1,NX+1),np.linspace(-1,1,NY+1)),-1).astype('f4');GV=ctx.buffer(_q.tobytes())
i=np.arange(NX*NY).reshape(NY,NX);a=(i//NX)*(NX+1)+(i%NX);GI=ctx.buffer(np.stack([a,a+1,a+NX+1,a+1,a+NX+2,a+NX+1],-1).astype('u4').tobytes())
NOI='''float h21(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*f*(f*(f*6.-15.)+10.);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
'''+FBM
P_EG=ctx.program(vertex_shader='''#version 330
in vec2 q;uniform mat4 vp;uniform vec4 reg;uniform sampler2D topo;uniform float ex;out vec3 P;out vec2 G;
vec3 W(vec2 g,float r){vec2 a=radians(g);return vec3(cos(a.y)*sin(a.x),sin(a.y),cos(a.y)*cos(a.x))*r;}
void main(){vec2 g=reg.xy+q*abs(q)*reg.zw*.5+q*reg.zw*.5;g.y=clamp(g.y,-88.,88.);G=g;float h=textureLod(topo,vec2(g.x/360.+.5,g.y/180.+.5),0.).r;P=W(g,1.+h*ex);gl_Position=vp*vec4(P,1.);}''',
fragment_shader='#version 330\nin vec3 P;in vec2 G;out vec4 o;void main(){o=vec4(G,length(P),1.);}')
VE=ctx.vertex_array(P_EG,[(GV,'2f','q')],GI);GB=GBuf(1)
_PE=dict(fragment_shader='#version 330\nvec3 P;vec2 G;uniform sampler2D g0;out vec4 o;uniform vec3 eye,sun;uniform sampler2D base,topo,stp;uniform float tm,det,cl,ex,night;'+NOI+GRV+'''
void main(){vec4 G0=texelFetch(g0,ivec2(gl_FragCoord.xy),0);if(G0.w<.5)discard;G=G0.xy;{vec2 a=radians(G);P=vec3(cos(a.y)*sin(a.x),sin(a.y),cos(a.y)*cos(a.x))*G0.z;}vec3 c=texture(base,vec2(G.x/360.+.5,G.y/180.+.5)).rgb*vec3(1.05,1.,.92);
 //LAY
 float w=smoothstep(1.35,2.1,c.b/max(c.r,.0008));vec3 n=normalize(P);vec3 V=normalize(eye-P);
 vec3 E=normalize(cross(vec3(0,1,0),n)),N0=cross(n,E);vec2 px=vec2(.18,0.);
 float hx=texture(topo,vec2((G.x+.2)/360.+.5,G.y/180.+.5)).r-texture(topo,vec2((G.x-.2)/360.+.5,G.y/180.+.5)).r,hy=texture(topo,vec2(G.x/360.+.5,(G.y+.2)/180.+.5)).r-texture(topo,vec2(G.x/360.+.5,(G.y-.2)/180.+.5)).r;
 vec3 nl=normalize(n-(E*hx+N0*hy)*ex*(1.-w)*140.*.5);
 float dl=max(dot(nl,sun),0.);float dn=smoothstep(-.12,.25,dot(n,sun));
 vec2 q=G*det;vec2 s=vec2(0);float am=1.;for(int i=0;i<3;i++){vec2 r=q+vec2(tm*.6,-tm*.4)*(1.+.5*float(i));s+=am*grv(r);q=mat2(1.6,1.2,-1.2,1.6)*q;am*=.62;}
 vec3 wn=normalize(n+(E*s.x+N0*s.y)*.10);vec3 H=normalize(V+sun);float nh=max(dot(wn,H),0.);float gl=pow(nh,320.)*1.1+pow(nh,40.)*.12;
 float F=.02+.6*pow(1.-max(dot(n,V),0.),4.);
 vec3 col=c*(vec3(2.1,1.9,1.62)*mix(dl,dot(n,sun)*.9+.1,w)+vec3(.10,.15,.24))*mix(.05,1.,dn);
 col+=w*(vec3(1.,.80,.55)*gl+vec3(.10,.17,.28)*F)*dn;
 // облака и их тень
 if(cl>0.){vec2 cp=G*vec2(cos(radians(G.y)),1.)*.16+vec2(tm*.010,0.);float wq=fbm(cp*1.3+4.);vec2 cq=cp+wq*1.15;vec2 cd=cp*6.1+wq*2.;float f=fbm(cq)*.72+fbm(cd)*.28;vec2 so=vec2(dot(sun,E),dot(sun,N0))*.045;float a=smoothstep(.535,.80,f);float f2=fbm(cq+so)*.72+fbm(cd+so*2.5)*.28;float f3=fbm(cq+vec2(.05,-.05));col*=1.-.45*smoothstep(.535,.80,f3)*cl;
  col=mix(col,vec3(.95,.90,.85)*(.09+1.10*max(dot(n,sun),0.)*clamp(.80+(f-f2)*4.,.55,1.2)),a*.86*cl);}
 float rim=pow(1.-max(dot(n,V),0.),3.2);col=mix(col,vec3(.20,.33,.56)*dn,rim*.55);o=vec4(col,1.);}''')
_EV={}
def eprog(act):
    """программа только с теми картами моря, что попадают в вид"""
    if act not in _EV:
        l="{vec2 su=vec2(mod(G.x+84.,360.)/184.,(G.y+2.)/53.);vec4 k=texture(stp,su);vec3 q=k.rgb*k.rgb;c=mix(c,mix(q,k.rgb*q,.2),k.a*step(0.,su.x)*step(su.x,1.)*step(0.,su.y)*step(su.y,1.));}" if act else ''
        _EV[act]=quad(_PE['fragment_shader'].replace('//LAY',l))
    return _EV[act]
P_SP,Q_SP=quad('#version 330\nin vec2 uv;out vec4 o;uniform mat4 ivp;uniform vec3 eye,sun;'+NOI+'''
void main(){vec4 a=ivp*vec4(uv*2.-1.,1.,1.);vec3 d=normalize(a.xyz/a.w-eye);float b=dot(eye,d);vec3 c=eye-d*b;float r=length(c);vec3 col=vec3(.004,.006,.011);
 if(b<0.){float h=max(r-1.,0.);float s=smoothstep(-.35,.45,dot(normalize(c),sun));col+=vec3(.22,.45,.95)*(exp(-h*55.)*.60+exp(-h*16.)*.13)*s+vec3(1.,.6,.3)*exp(-h*60.)*.25*pow(max(dot(d,sun),0.),2.);}
 vec3 z=abs(d);vec2 p=z.x>z.y&&z.x>z.z?d.yz/z.x:z.y>z.z?d.xz/z.y:d.xy/z.z;p*=210.;vec2 i=floor(p);float k=h21(i+17.);if(k>.993){vec2 f=fract(p)-.5-(vec2(h21(i),h21(i+3.))-.5)*.6;col+=vec3(.9,.92,1.)*exp(-dot(f,f)*70.)*(k-.993)*110.*.55;}
 o=vec4(col,1.);}''')
P_R=ctx.program(vertex_shader='#version 330\nin vec3 p;in vec2 k;uniform mat4 vp;out vec2 K;void main(){K=k;gl_Position=vp*vec4(p,1.);}',fragment_shader='#version 330\nin vec2 K;out vec4 o;uniform vec3 col;uniform float al;uniform float head;void main(){float a=smoothstep(1.,.35,abs(K.x));float e=smoothstep(head,head-.0001,K.y);o=vec4(col,a*e*al*mix(.45,1.,smoothstep(head-9.,head,K.y)));}')
P_V=ctx.program(vertex_shader='#version 330\nin vec3 p;in vec3 n;in vec3 c;in float m;uniform mat4 vp;uniform mat4 mw;out vec3 N,C,P;out float M;void main(){vec4 w=mw*vec4(p,1.);P=w.xyz;N=mat3(mw)*n;C=c;M=m;gl_Position=vp*w;}',
fragment_shader='#version 330\nin vec3 N,C,P;in float M;out vec4 o;uniform vec3 eye,sun;void main(){vec3 n=normalize(N),V=normalize(eye-P);if(dot(n,V)<0.)n=-n;vec3 u=normalize(P);o=vec4(C*(vec3(2.6,2.2,1.75)*max(dot(n,sun),0.)+vec3(.30,.38,.50)*(.6+.4*dot(n,u)))+vec3(.02)*pow(max(dot(reflect(-V,n),sun),0.),20.),1.);}')
SBV=ctx.buffer(ship.A.tobytes());VS=ctx.vertex_array(P_V,[(SBV,'3f 3f 3f 1f','p','n','c','m')])
SBP=ctx.buffer(planemesh.A.tobytes());VSP=ctx.vertex_array(P_V,[(SBP,'3f 3f 3f 1f','p','n','c','m')])
def arc(a,b,n=40):
    """дуга большого круга между точками (долгота, широта)"""
    A,B=world(*a),world(*b);w=math.acos(max(-1,min(1,float(A@B))));u=np.linspace(0,1,n)[:,None]
    P=(np.sin((1-u)*w)*A+np.sin(u*w)*B)/math.sin(w) if w>1e-5 else A+(B-A)*u;P/=np.linalg.norm(P,axis=1,keepdims=True);return np.degrees(np.arctan2(P[:,0],P[:,2])),np.degrees(np.arcsin(P[:,1])),w
_RT={}
def route(pts,land=0,arc=0):
    """точки (долгота, широта) или (долгота, широта, день). arc>0: перелёты по большому кругу с подъёмом; иначе путь по поверхности"""
    k=(str(pts),land,arc)
    if k in _RT: return _RT[k]
    if arc:
        X,Y,Dn,Al=[],[],[],[];d=0.
        for i in range(len(pts)-1):
            x,y,w=globals()['arc'](pts[i][:2],pts[i+1][:2],60);u=np.linspace(0,1,60);d0=pts[i][2] if len(pts[i])>2 else d;d1=pts[i+1][2] if len(pts[i+1])>2 else d+w;s0=1 if i else 0;X+=list(x[s0:]);Y+=list(y[s0:]);Dn+=list(d0+(d1-d0)*u[s0:]);Al+=list((np.sin(u*np.pi)**.8*min(.075,w*.085)*arc)[s0:]);d=d1
        X=np.degrees(np.unwrap(np.radians(X)));p=Path(np.stack([X,Y,Dn],1));p.alt=np.interp(p.D,Dn,Al)
    else:
        q=[list(a) if len(a)>2 else [*a,float(i)] for i,a in enumerate(pts)];p=Path(q);p.land=land
    _RT[k]=p;return p
class Path:
    def __init__(s,pts,step=4000):
        p=np.array(pts,'f8');s.d=p[:,2];s.fx=PchipInterpolator(p[:,2],p[:,0]);s.fy=PchipInterpolator(p[:,2],p[:,1])
        # сглаживание по длине
        D=np.linspace(s.d[0],s.d[-1],step);s.D=D;s.P=np.stack([s.fx(D),s.fy(D)],-1)
        k=9;ker=np.hanning(2*k+3)[1:-1];ker/=ker.sum();q=np.pad(s.P,((k,k),(0,0)),'edge');s.P=np.stack([np.convolve(q[:,i],ker,'valid') for i in(0,1)],-1)
    def at(s,d): return np.array([np.interp(d,s.D,s.P[:,0]),np.interp(d,s.D,s.P[:,1])])
    def head(s,d,e=.12):
        a,b=s.at(max(d-e,s.D[0])),s.at(min(d+e*.6,s.D[-1]));return b-a
    def ribbon(s,w,r=1.0006,ex=.022):
        key=(getattr(s,'land',0),ex)
        if getattr(s,'_k',None)==key: A,n,r=s._b;o=s._o;o[::2,:3]=(A+n*w)*r;o[1::2,:3]=(A-n*w)*r;return o
        A=world(s.P[:,0],s.P[:,1]);hh,ww=_h.shape;import scipy.ndimage as ni;hg=ni.map_coordinates(ni.maximum_filter(_h,3),[(90-s.P[:,1])/180*hh-.5,(s.P[:,0]+180)/360*ww-.5],order=1);r=(1.0006+hg*ex*1.05+(hg>.004)*.0009)[:,None] if getattr(s,'land',0) else 1.0008
        if hasattr(s,'alt'): r=(1.0012+s.alt)[:,None]
        t=np.gradient(A,axis=0);ln=np.linalg.norm(t,axis=1,keepdims=True)
        for i in range(1,len(t)):
            if ln[i]<1e-9:t[i]=t[i-1]
        t/=np.maximum(np.linalg.norm(t,axis=1,keepdims=True),1e-12);n=np.cross(A,t);L=(A+n*w)*r;R=(A-n*w)*r
        o=np.zeros((len(A)*2,5),'f4');o[::2,:3]=L;o[1::2,:3]=R;o[::2,3]=-1;o[1::2,3]=1;o[::2,4]=o[1::2,4]=s.D;s._k=key;s._b=(A,n,r);s._o=o;return o
RB=ctx.buffer(reserve=4000*2*20,dynamic=True);VR=ctx.vertex_array(P_R,[(RB,'3f 2f','p','k')])
def cam(lon,lat,dist,head,pitch):
    """цель на поверхности, расстояние в градусах дуги, курс, угол места камеры над поверхностью"""
    t=world(lon,lat);u=t/np.linalg.norm(t);e=np.cross((0,1,0),u);e/=np.linalg.norm(e);n=np.cross(u,e);h=math.radians(head);f=n*math.cos(h)+e*math.sin(h);p=math.radians(pitch);d=math.radians(dist)
    return t-f*d*math.cos(p)+u*d*math.sin(p),t,(u*math.cos(p)+f*math.sin(p))
ANCH={}
SKT=Target();P_CP,Q_CP=quad('#version 330\nin vec2 uv;out vec4 o;uniform sampler2D a;void main(){o=texelFetch(a,ivec2(gl_FragCoord.xy),0);}')
def bg1(iv,eye,s):
    if SUB[0]==0: SKT.fbo.use();ctx.disable(moderngl.DEPTH_TEST);P_SP['ivp'].write(T(iv));setu(P_SP,eye=eye,sun=s);Q_SP.render();main.fbo.use()
    SKT.tex.use(0);P_CP['a']=0;Q_CP.render()
def project(VP,lon,lat,eye):
    p=world(lon,lat,1.001);v=VP@np.append(p,1);vis=np.dot(eye-p,p)>0 and v[3]>0;return (float((v[0]/v[3]*.5+.5)*W),float((.5-v[1]/v[3]*.5)*H),bool(vis))
def earth(t,j,c,fov=34,sun=(60,10),sunl=None,path=None,day=None,shipk=.060,planek=0.,trail=1.,cl=.55,ex=.022,places=()):
    c=((c[0]+180)%360-180,*c[1:]);eye,tgt,up=cam(*c);dist=c[2];P0=persp(fov,W/H,math.radians(dist)*.02,12.);V=look(eye,tgt,up);VP=(jit(P0,j)@V).astype('f8')
    s=world(*sun);main.fbo.clear(0,0,0,1,depth=1.);ctx.disable(moderngl.DEPTH_TEST);bg1(np.linalg.inv((P0@V).astype('f8')),eye,s);ctx.enable(moderngl.DEPTH_TEST)
    BASE.use(0);TOPO.use(1);STR.use(2)
    sp=min(89,max(6,dist*3.2+6))
    NTX.use(15);reg=(float(c[0]),float(c[1]) if sp<80 else float(c[1])*.3,float(min(180,sp*(1.5 if sp<60 else 2.02))),float(sp));P_E,Q_E=eprog(abs(c[0]-8)<92+sp*1.5 and abs(c[1]-24.5)<26.5+sp);GTX.use(13);setu(P_E,gtx=13,ntx=15,base=0,topo=1,stp=2,eye=eye,sun=s,reg=reg,tm=float(t),det=float(130/dist),cl=float(cl),ex=float(ex))
    setu(P_EG,topo=1,reg=reg,ex=float(ex));P_EG['vp'].write(T(VP));GB.begin();VE.render();GB.end();setu(P_E,g0=11);Q_E.render();ctx.enable(moderngl.DEPTH_TEST)
    if path is not None:
        w=math.radians(dist)*.0022;SUB[0] or RB.write(path.ribbon(w).tobytes());ctx.enable(moderngl.BLEND);ctx.blend_func=moderngl.SRC_ALPHA,moderngl.ONE_MINUS_SRC_ALPHA
        P_R['vp'].write(T(VP));setu(P_R,col=(1.5,1.32,1.05),al=float(trail),head=float(day));VR.render(moderngl.TRIANGLE_STRIP);ctx.disable(moderngl.BLEND)
        shipk=float(shipk);pk=float(planek)
        if shipk>0 or pk>0:
            g=path.at(day);d=path.head(day);A=world(*g);dx=world(*(g+d*1e-2/max(np.hypot(*d),1e-6)))-A;u=A;dx-=u*np.dot(dx,u);dx/=np.linalg.norm(dx);z=np.cross(dx,u);k=math.radians(dist)*(shipk/70 if shipk>0 else pk/22);al=1.0002
            if hasattr(path,'alt'):
                al=1.0012+float(np.interp(day,path.D,path.alt));q2=world(*path.at(min(path.D[-1],day+1e-3*path.D[-1])))*(1.0012+float(np.interp(min(path.D[-1],day+1e-3*path.D[-1]),path.D,path.alt)));q1=world(*path.at(max(path.D[0],day-1e-3*path.D[-1])))*(1.0012+float(np.interp(max(path.D[0],day-1e-3*path.D[-1]),path.D,path.alt)));dx=q2-q1;dx/=np.linalg.norm(dx);u=u-dx*np.dot(u,dx);u/=np.linalg.norm(u);z=np.cross(dx,u)
            r=.02*math.sin(t*1.3);m=np.eye(4);u2=u*math.cos(r)+z*math.sin(r);z2=np.cross(dx,u2);m[:3,0]=dx*k;m[:3,1]=u2*k;m[:3,2]=z2*k;m[:3,3]=A*al
            P_V['vp'].write(T(VP));P_V['mw'].write(T(m));setu(P_V,eye=eye,sun=s);(VS if shipk>0 else VSP).render()
    return {n:project(P0@V,lo,la,eye) for n,lo,la in places}
SAIL=[[88.3,22.54,1],[88.1,22.05,1.7],[88.0,21.3,2],[86.8,17.6,3],[84.2,12.6,4],[82.7,8.6,4.6],[81.9,6.4,5],[80.4,5.6,5.3],[79.6,6.3,5.6],[79.82,6.95,6],[79.3,7.1,7.9],[77.6,7.4,8.2],[76.3,8.7,8.4],[76.05,9.85,8.7],[76.24,9.96,10],[75.4,10.1,11.6],[71,11.3,12.7],[62,12.7,14.5],[52.5,12.9,16.1],[47,12.1,16.9],[43.9,12.3,17.3],[43.1,13.2,17.5],[41.4,15.8,17.9],[38.8,20.2,18.6],[36.2,24.6,19.3],[34.3,27.3,19.8],[33.3,28.6,20],[32.56,29.9,20.4],[32.45,30.6,21],[32.31,31.27,21.5],[31.6,32,22.7],[27,33.6,23.3],[21.5,35,24],[16.6,36,24.6],[13.4,36.5,24.9],[11.4,37.5,25.2],[7.5,37.6,25.7],[2.5,37.1,26.3],[-2,36.2,26.9],[-5.4,35.95,27.6],[-8,35.9,28],[-16,36.8,29],[-25,37.4,30.3],[-36,37.3,31.6],[-48,36.6,33],[-59,35.8,34.2],[-65.5,36.1,34.9],[-68.6,38.7,35.4],[-69.7,41.2,35.9],[-70.2,42.3,36.1],[-71.02,42.35,36.3]]
if __name__=='__main__':
    import time
    pa=Path(SAIL)
    def S(c,d,sun,f,**k):
        a=time.time();save(frame(lambda t,j:earth(t,j,c,path=pa,day=d,sun=sun,**k),2.,4),f);print(time.time()-a)
    def HD(d): v=pa.head(d);return math.degrees(math.atan2(v[0]*math.cos(math.radians(pa.at(d)[1])),v[1]))
    g=pa.at(4);S((*g,7,HD(4)+50,20),4,(125,12),'/tmp/s1.jpg')
    g=pa.at(18.6);S((*g,9,HD(18.6)-35,24),18.6,(95,20),'/tmp/s2.jpg')
    g=pa.at(29);S((*g,28,HD(29)+30,30),29,(-70,14),'/tmp/s3.jpg')

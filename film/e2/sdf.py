from core import *
from PIL import Image,ImageDraw,ImageFont,ImageFilter
import cv2
COM='''#version 330
in vec2 uv;out vec4 o;uniform mat4 ivp;uniform vec3 eye;uniform float tm;uniform sampler2D ptx;uniform float pre;
float h21(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*f*(f*(f*6.-15.)+10.);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
'''+FBM+'''float bx(vec3 p,vec3 b,float r){vec3 q=abs(p)-b+r;return length(max(q,0.))+min(max(q.x,max(q.y,q.z)),0.)-r;}
mat2 R(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}
'''
PRE=(ctx.texture((W//8,H//8),1,dtype='f4'),);PRE[0].filter=(moderngl.NEAREST,moderngl.NEAREST);PRE=(PRE[0],ctx.framebuffer([PRE[0]]))
def mk(body): return quad(COM+body)
# первый проход: пустота перед предметами в 1/8 размера, второй начинает луч уже у поверхности
CONE='if(pre>0.){float t0=T0;for(int i=0;i<70;i++){float h=map(eye+d*t0).x;if(h<t0*pre||t0>TX)break;t0+=h*KS;}o=vec4(t0);return;}'
def cone(s,t0,tx,ks): return CONE.replace('T0',t0).replace('TX',tx).replace('KS',ks)
def two(P_,Q_,fov):
    """оба прохода; остальные uniform уже заданы"""
    PRE[1].use();ctx.viewport=(0,0,W//8,H//8);P_['pre'].value=2*math.tan(math.radians(fov)/2)/(H/8)*1.15;Q_.render()
    main.fbo.use();ctx.viewport=(0,0,W,H);PRE[0].use(12);setu(P_,pre=0.,ptx=12);Q_.render()
MARCH='''
vec3 nrm(vec3 p){vec2 e=vec2(E0,0.);return normalize(vec3(map(p+e.xyy).x-map(p-e.xyy).x,map(p+e.yxy).x-map(p-e.yxy).x,map(p+e.yyx).x-map(p-e.yyx).x));}
float shd(vec3 p,vec3 l,float mx,float k){float t=E0*8.,r=1.;for(int i=0;i<34;i++){float h=map(p+l*t).x;r=min(r,k*h/t);t+=clamp(h,E0*6.,mx*.08);if(r<.01||t>mx)break;}return clamp(r,0.,1.);}
float aoc(vec3 p,vec3 n,float s){float a=0.,k=1.;for(int i=1;i<6;i++){float d=float(i)*s;a+=(d-map(p+n*d).x)*k;k*=.6;}return clamp(1.-a*1.1/s*.42,0.,1.);}
float D(float nh,float a){float a2=a*a;float d=nh*nh*(a2-1.)+1.;return a2/(3.1416*d*d);}
'''
# --- три тома в луче из решётчатого окна
P_BK,Q_BK=mk('''
#define E0 .0006
uniform vec3 sun;uniform float open;uniform float lit;
vec2 U(vec2 a,vec2 b){return a.x<b.x?a:b;}
vec2 book(vec3 p,vec3 b,float id){ // b: полуширина, полутолщина, полувысота; корешок в -x
 vec3 q=p;float c1=bx(q-vec3(0,b.y,0),vec3(b.x,.011,b.z),.004),c2=bx(q+vec3(0,b.y,0),vec3(b.x,.011,b.z),.004);
 vec3 s=q-vec3(-b.x+.03,0,0);float sp=max(length(s.xy*vec2(1.,b.y*.0+.42/(b.y*4.+.02)))-.05,abs(s.z)-b.z);float cv=bx(q-vec3(-b.x-.004,0,0),vec3(.016,b.y+.008,b.z),.012);
 float cl=min(min(c1,c2),cv);cl=min(cl,-1e-9+cl);float pg=bx(q-vec3(-.012,0,0),vec3(b.x-.028,b.y-.006,b.z-.026),.003);return U(vec2(cl,id),vec2(pg,9.));}
vec2 map(vec3 p){vec2 r=vec2(p.y,1.);
 vec3 a=p-vec3(0.,.112,0.);a.xz=R(.10)*a.xz;r=U(r,book(a,vec3(.46,.092,.66),2.));
 vec3 b=p-vec3(.03,.322,.02);b.xz=R(-.16)*b.xz;r=U(r,book(b,vec3(.45,.088,.655),3.));
 vec3 c=p-vec3(-.02,.528,-.01);c.xz=R(.27)*c.xz;r=U(r,book(c,vec3(.455,.086,.66),4.));return r;}
'''+MARCH+'''
float gobo(vec3 p){vec3 q=p+sun*((3.2-p.z)/sun.z);vec2 g=q.xy;g-=vec2(q.x*0.,0.);vec2 w=(g-vec2(uniformX,1.75));if(abs(w.x)>1.15||abs(w.y)>1.35)return 0.;
 vec2 c=w/.34;c.x+=.5*mod(floor(c.y),2.);vec2 f=fract(c)-.5;float d=max(abs(f.x)*.866+abs(f.y)*.5,abs(f.y));float e=length(p-q)*.045;return smoothstep(.40+e*.5,.36-e*.5,d);}
void main(){vec4 a=ivp*vec4(uv*2.-1.,1.,1.);vec3 d=normalize(a.xyz/a.w-eye);'''+cone(0,'.2','14.','.9')+'''float t=texelFetch(ptx,ivec2(uv*vec2(240.,135.)),0).r;vec2 h=vec2(1.,0.);for(int i=0;i<110;i++){h=map(eye+d*t);if(h.x<.0007*t||t>14.)break;t+=h.x*.9;}
 vec3 col=vec3(.012,.010,.009);vec3 p=eye+d*t;
 if(t<14.){vec3 n=nrm(p);float id=h.y;vec3 c;float ro=.7;
  if(id<1.5){float s=fbm(p.xz*2.3),s2=fbm(p.xz*11.);c=mix(vec3(.30,.235,.17),vec3(.42,.34,.255),s)*(.75+.5*s2);vec2 e=vec2(.004,0.);n=normalize(vec3(-(fbm((p.xz+e)*9.)-fbm((p.xz-e)*9.))*2.2,1.,-(fbm((p.xz+e.yx)*9.)-fbm((p.xz-e.yx)*9.))*2.2));ro=.45;}
  else if(id>8.5){float l=vn(vec2(p.y*620.,(p.x+p.z)*3.))*.5+vn(vec2(p.y*260.,(p.x-p.z)*2.))*.5;c=vec3(.66,.55,.38)*(.62+.5*l);ro=.9;}
  else{c=id<2.5?vec3(.27,.052,.030):id<3.5?vec3(.29,.060,.034):vec3(.285,.056,.032);vec3 q=p*150.;float w=.5+.5*sin(q.x*2.+q.z*.3)*sin(q.z*2.)+.25*sin(q.y*4.);c*=.78+.30*w*exp(-t*.25)+.10*fbm(p.xz*4.);vec2 e=vec2(.002,0.);n=normalize(n+vec3(vn(p.xz*210.+p.y*190.)-.5,0.,vn(p.zx*210.+p.y*170.+9.)-.5)*.22*exp(-t*.3));ro=.62;}
  vec3 V=-d;float g=gobo(p)*lit;float s=g>.001?shd(p+n*.002,sun,4.,14.):0.;float ao=aoc(p,n,.022);vec3 H=normalize(V+sun);
  float sp=D(max(dot(n,H),0.),ro)*.04;vec3 L=vec3(5.0,3.5,2.1)*g*s;
  col=c*(L*max(dot(n,sun),0.)/1.6+ao*(vec3(.055,.065,.09)*(.6+.4*n.y)+vec3(.16,.105,.06)*lit*(.35+.4*max(0.,dot(n,normalize(vec3(-.2,.3,1.))))) ))+L*sp*.5;}
 // пыль в луче
 float b=0.;float T1=min(t,7.);float j=h21(gl_FragCoord.xy+fract(tm)*91.);for(int i=0;i<26;i++){float s=(float(i)+j)/26.*T1;vec3 q=eye+d*s;b+=gobo(q)*(.55+.9*fbm(q.xy*1.6+vec2(tm*.05,-tm*.03)));}
 col+=vec3(1.,.72,.44)*b/26.*T1*.055*lit;o=vec4(col,1.);}'''.replace('',''))if False else (None,None)
def books_prog():
    import inspect;src=open(__file__).read();b=src.split("P_BK,Q_BK=mk('''",1)[1].split("'''.replace(",1)[0];b=b.replace("'''+MARCH+'''",MARCH).replace("'''+cone(0,'.2','14.','.9')+'''",cone(0,'.2','14.','.9'));b=b.replace('uniform vec3 sun;','uniform vec3 sun;uniform float uniformX;');return mk(b)
_pb=None
def books(t,j,eye,tgt,fov,lit=1.,wx=1.0,az=32,el=34):
    global _pb
    if _pb is None:_pb=books_prog()
    P_,Q_=_pb;a,e=math.radians(az),math.radians(el);sun=np.array([math.sin(a)*math.cos(e),math.sin(e),math.cos(a)*math.cos(e)]);V=look(eye,tgt)
    ctx.disable(moderngl.DEPTH_TEST|moderngl.BLEND);P_['ivp'].write(T(np.linalg.inv((jit(persp(fov,W/H,.05,50),j)@V).astype('f8'))));NTX.use(15);setu(P_,ntx=15,eye=np.array(eye,'f8'),tm=float(t),sun=sun,lit=float(lit),uniformX=float(wx));two(P_,Q_,fov)
# --- пишущая машинка крупно: лист на валике, литеры, лента
P_TW=None
TW='''
#define E0 .0004
uniform sampler2D pap;uniform float car,rol,hit;uniform vec3 sun;
// ось валика вдоль x, радиус 1; лист обёрнут; каретка car сдвигает лист
vec2 U(vec2 a,vec2 b){return a.x<b.x?a:b;}
vec2 map(vec3 p){float r=length(p.yz);vec2 q=vec2(r-1.,1.);
 float lf=max(max(-(p.y-.0),p.z-1.0),0.);
 vec2 pp=vec2(r-1.006,2.);if(abs(p.x-car)>2.35)pp.x=max(pp.x,abs(p.x-car)-2.35);q=U(q,pp);
 // прижимной вал
 float ba=length(vec2(p.y-1.10,p.z-.34))-.055;q=U(q,vec2(max(ba,abs(p.x)-6.),3.));for(int i=-1;i<2;i++){vec3 k=p-vec3(float(i)*1.9+.35,1.10,.34);q=U(q,vec2(max(length(k.yz)-.115,abs(k.x)-.13)-.012,4.));}
 // держатель карточки и ленты
 vec3 g=p-vec3(0.,-.52,.97);for(int i=-1;i<2;i+=2){vec3 k=g-vec3(float(i)*.34,.10,.0);k.yz=R(-.55)*k.yz;q=U(q,vec2(bx(k,vec3(.13,.10,.008),.007),3.));}
 vec3 rb=p-vec3(0.,-.56+.30*hit,.90+.135*hit);rb.yz=R(-.62+.30*hit)*rb.yz;q=U(q,vec2(bx(rb,vec3(4.,.075,.004),.003),5.));
 // литерный рычаг
 float an=(1.-hit)*1.25;vec3 l=p-vec3(0.,-1.55,1.75);l.yz=R(-.44-an*.0+an)*l.yz;
 float arm=bx(l-vec3(0,.66,0.),vec3(.022,.62,.05),.012);vec3 hd=l-vec3(0.,1.36,-.02);float hb=bx(hd,vec3(.085,.125,.045),.012);q=U(q,vec2(min(arm,hb),3.));
 return q;}
'''+MARCH+'''
void main(){vec4 a=ivp*vec4(uv*2.-1.,1.,1.);vec3 d=normalize(a.xyz/a.w-eye);'''+cone(0,'.3','12.','.85')+'''float t=texelFetch(ptx,ivec2(uv*vec2(240.,135.)),0).r;vec2 h=vec2(1.,0.);for(int i=0;i<130;i++){h=map(eye+d*t);if(h.x<.0005*t||t>12.)break;t+=h.x*.85;}
 vec3 col=vec3(.010,.009,.009);vec3 p=eye+d*t;if(t<12.){vec3 n=nrm(p),V=-d;float id=h.y;vec3 c=vec3(.02);float ro=.4,F0=.04;
  if(id<1.5){c=vec3(.018,.017,.016);ro=.5;}
  else if(id<2.5){float an=atan(p.z,p.y);vec2 q=vec2((p.x-car)/4.7+.5,1.-(an+rol)/6.2);vec3 tx=texture(pap,vec2(q.x,q.y)).rgb;float fb=fbm(vec2(p.x-car,an)*vec2(26.,60.));c=vec3(.74,.655,.50)*(.86+.24*fb);c=mix(c,vec3(.035,.032,.045),(1.-tx.r)*(.80+.3*fb));ro=.9;vec2 e=vec2(.5,0.);n=normalize(n+vec3(vn(p.xy*70.)-.5,vn(p.yx*70.+5.)-.5,0.)*.10);}
  else if(id<3.5){c=vec3(.16,.15,.14);ro=.30;F0=.35;}
  else if(id<4.5){c=vec3(.02);ro=.35;}
  else{c=vec3(.016,.014,.020)*(.7+.6*vn(vec2(p.x*160.,p.y*160.)));ro=.55;}
  float s=shd(p+n*.003,sun,4.,9.);float ao=aoc(p,n,.03);vec3 H=normalize(V+sun);float sp=D(max(dot(n,H),0.),ro);vec3 L=vec3(4.6,3.5,2.3);
  vec3 r=reflect(d,n);float env=smoothstep(-.1,.9,r.y)*.35+smoothstep(.75,.95,dot(r,normalize(vec3(-.7,.5,.6))))*1.2;
  col=c*(1.-F0)*(L*s*max(dot(n,sun),0.)/1.5+ao*(vec3(.10,.11,.14)*(.5+.5*n.y)+vec3(.10,.07,.045)))+mix(vec3(.04),c,F0*1.4)*(L*s*sp*.45+env*vec3(.9,.75,.55)*ao*(F0>.3?.55:.15));}
 o=vec4(col,1.);}'''
PW,PH=2400,3166 # лист: ширина 4.7, длина 6.2
_pt=None;PT=None;LINES=[('BACK TO GODHEAD',.5)]
FT=ImageFont.truetype('/home/user/film/a/type.ttf',96) if False else None
def typed(n,text,font,cw=96,y0=1500):
    """лист с первыми n ударами"""
    im=Image.new('L',(PW,PH),255);dr=ImageDraw.Draw(im);rng=np.random.default_rng(7);x=PW/2-len(text)*cw/2
    for i,ch in enumerate(text):
        dx,dy=rng.normal(0,1.1,2);k=int(rng.uniform(0,46))
        if i<n: dr.text((x+i*cw+cw/2+dx,y0+dy),ch,font=font,fill=k,anchor='mm')
    im=im.filter(ImageFilter.GaussianBlur(1.6));return im,x
class TypeW:
    def __init__(s,text,font,cw=96):
        s.text=text;s.font=font;s.cw=cw;s.n=-1;s.P,s.Q=mk(TW);s.y0=1500;s.tx=None
    def draw(s,t,j,n,hit,eye,tgt,fov,slide=0.,sun=(-.55,.62,.56)):
        if n!=s.n:
            im,s.x=typed(n,s.text,s.font,s.cw,s.y0)
            if s.tx: s.tx.release()
            s.tx=tex(np.repeat(np.array(im)[...,None],3,2));s.n=n
        # литера n должна стоять под рычагом: x=0
        car=-(((s.x+(n-1+slide+.5)*s.cw)/PW-.5)*4.7);an0=math.atan2(1.0,-.27);rol=6.2*(s.y0/PH)-an0
        su=np.array(sun,'f8');su/=np.linalg.norm(su);ctx.disable(moderngl.DEPTH_TEST|moderngl.BLEND);s.tx.use(0);s.P['ivp'].write(T(np.linalg.inv((jit(persp(fov,W/H,.05,50),j)@look(eye,tgt)).astype('f8'))));NTX.use(15);setu(s.P,ntx=15,pap=0,eye=np.array(eye,'f8'),tm=float(t),car=float(car),rol=float(rol),hit=float(hit),sun=su);two(s.P,s.Q,fov)
if __name__=='__main__':
    import time,subprocess,glob
    print([f for f in glob.glob('/usr/share/fonts/**/*',recursive=True) if any(k in f.lower() for k in('mono','cour','type'))][:12])
    a=time.time();save(frame(lambda t,j:books(t,j,(-1.9,.95,2.0),(0,.26,0),30),2.,4),'/tmp/b1.jpg');print(time.time()-a)
    f=[g for g in glob.glob('/usr/share/fonts/**/*',recursive=True) if 'LiberationMono-Bold' in g or 'DejaVuSansMono.ttf' in g];ft=ImageFont.truetype(f[0],158)
    q=TypeW('BACK TO GODHEAD',ft);a=time.time();save(frame(lambda t,j:q.draw(t,j,9,0.,(-1.0,.45,3.6),(-.42,-.13,1.),24),0.,4),'/tmp/b2.jpg');print(time.time()-a)
    save(frame(lambda t,j:q.draw(t,j,10,1.,(.5,.6,3.3),(-.1,-.2,1.),30),0.,4),'/tmp/b3.jpg')
    subprocess.run(['python3','/tmp/sheet.py','/tmp/b1.jpg','/tmp/b2.jpg','/tmp/b3.jpg'])

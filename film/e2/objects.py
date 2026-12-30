# рассчитанные предметы без людей: ночной стол, полки, офсетная машина, снег у фонаря, караталы, лампады
from core import *
import sdf
from sdf import COM,MARCH,cone,two
_P={}
SHD='''
float shs(vec3 p,vec3 l,float mx,float k){float j=h21(gl_FragCoord.xy*1.37+fract(tm)*61.);float t=.018+.020*j,r=1.;for(int i=0;i<30;i++){float h=map(p+l*t).x;r=min(r,.5+.5*k*h/t);if(r<0.||t>mx)break;t+=clamp(h*(.75+.3*j),.012,mx*.10);}r=clamp(r,0.,1.);return r*r*(3.-2.*r);}
'''
LIB='''
vec2 U(vec2 a,vec2 b){return a.x<b.x?a:b;}
float cyl(vec3 p,float r,float h,float e){vec2 d=vec2(length(p.xz)-r,abs(p.y)-h)+e;return min(max(d.x,d.y),0.)+length(max(d,0.))-e;}
float cap(vec3 p,vec3 a,vec3 b,float r){vec3 q=p-a,c=b-a;return length(q-c*clamp(dot(q,c)/dot(c,c),0.,1.))-r;}
float smin(float a,float b,float k){float h=clamp(.5+.5*(b-a)/k,0.,1.);return mix(b,a,h)-k*h*(1.-h);}
vec3 bump(vec3 n,vec3 p,float f,float a){vec2 e=vec2(.35,0.);vec3 q=p*f;vec3 g=vec3(vn(q.yz+e.x)-vn(q.yz-e.x),vn(q.zx+e.x+7.)-vn(q.zx-e.x+7.),vn(q.xy+e.x+3.)-vn(q.xy-e.x+3.));return normalize(n+g*a);}
vec3 wood(vec2 p,out float gl){float r=fbm(p*vec2(.55,5.)+3.);float g=.5+.5*sin((p.y*7.+r*5.5+fbm(p*vec2(.3,2.))*4.)*3.);float f=fbm(p*vec2(3.,90.));gl=.55+.4*f;return mix(vec3(.085,.036,.016),vec3(.20,.095,.042),g*.55+f*.45)*(.75+.5*fbm(p*vec2(1.,9.)+9.));}
'''
def prog(name,body,e0,t0,tx,ks,steps=110,eps=.0005):
    if name not in _P:
        main='void main(){vec4 a=ivp*vec4(uv*2.-1.,1.,1.);vec3 d=normalize(a.xyz/a.w-eye);'+cone(0,t0,tx,ks)+'float t=texelFetch(ptx,ivec2(uv*vec2(240.,135.)),0).r;vec2 h=vec2(1.,0.);for(int i=0;i<%d;i++){h=map(eye+d*t);if(h.x<%s*t||t>%s)break;t+=h.x*%s;}'%(steps,eps,tx,ks)
        src=COM+'#define E0 %s\n'%e0+LIB+body.replace('//MARCH',MARCH+SHD).replace('void main(){',main,1);_P[name]=quad(src)
    return _P[name]
def go(name,t,j,eye,tgt,fov,**u):
    P_,Q_=_P[name];ctx.disable(moderngl.DEPTH_TEST|moderngl.BLEND);P_['ivp'].write(T(np.linalg.inv((jit(persp(fov,W/H,.02,100),j)@look(eye,tgt)).astype('f8'))));NTX.use(15);setu(P_,ntx=15,eye=np.array(eye,'f8'),tm=float(t),**{k:(float(v) if np.ndim(v)==0 else tuple(float(x) for x in v)) for k,v in u.items()});two(P_,Q_,fov)
# --------------------------------------------------------------- ночной стол
LAMP='''
uniform float on,reel,city,rec;
const vec3 LP=vec3(-1.02,1.17,-.20);
float bookh(float x){float a=abs(x);return .085*(1.-exp(-a*9.))*(1.-.42*smoothstep(.1,.72,a))+.012;}
vec2 map(vec3 p){vec2 r=vec2(p.y,1.);
 // лампа: основание, стойка, абажур
 vec3 q=p-vec3(-1.30,0.,-.42);r=U(r,vec2(cyl(q-vec3(0,.030,0),.25,.030,.018),2.));r=U(r,vec2(min(cap(q,vec3(0,.05,0),vec3(-.05,.98,-.02),.020),cap(q,vec3(-.05,.98,-.02),vec3(.27,1.27,.20),.016)),2.));r=U(r,vec2(length(q-vec3(-.05,.98,-.02))-.038,2.));
 vec3 s=p-LP;s.xy=R(-.34)*s.xy;s.yz=R(.20)*s.yz;float ra=.085+.20*smoothstep(.17,-.13,s.y);float sh=max(abs(length(s.xz)-ra)-.006,abs(s.y+.0)-.15);sh=max(sh*.75,-1e3);r=U(r,vec2(sh,3.));r=U(r,vec2(cyl(s-vec3(0,.165,0),.088,.020,.012),3.));r=U(r,vec2(length(s-vec3(0,.0,0))-.055,4.));
 // раскрытая книга
 vec3 b=p-vec3(.02,0.,.42);b.xz=R(.16)*b.xz;float bh=bookh(b.x);vec2 bd=abs(b.xz)-vec2(.70,.50);float pg=max(max(bd.x,bd.y),b.y-bh-.018)*.7;pg=max(pg,-b.y+.010);r=U(r,vec2(pg,5.));r=U(r,vec2(bx(b-vec3(0,.008,0),vec3(.735,.009,.53),.006),6.));
 // диктофон с катушками
 vec3 g=p-vec3(1.18,0.,-.02);g.xz=R(-.42)*g.xz;if(length(g-vec3(0,.1,0))<.95){float bo=bx(g-vec3(0,.105,0),vec3(.46,.095,.33),.028);r=U(r,vec2(bo,7.));r=U(r,vec2(bx(g-vec3(0,.203,-.055),vec3(.43,.008,.235),.006),8.));
  for(int i=0;i<2;i++){float sx=i==0?-1.:1.;vec3 c=g-vec3(sx*.205,.232,-.085);float an=reel*(i==0?1.:1.25);vec2 k=R(an)*c.xz;float rr=length(c.xz);float tr=i==0?.150:.095;r=U(r,vec2(cyl(c-vec3(0,-.002,0),tr,.010,.003),9.));
   float a3=mod(atan(k.y,k.x)+.5236*2.,2.0944)-1.0472;vec2 h3=vec2(cos(a3),sin(a3))*rr-vec2(.098,0.);float fl=max(abs(rr-.0)-.172,abs(abs(c.y)-.0135)-.0022);fl=max(fl,-(length(h3*vec2(1.,.8))-.040));r=U(r,vec2(fl,10.));r=U(r,vec2(cyl(c-vec3(0,.012,0),.022,.022,.005),11.));}
  for(int i=0;i<5;i++)r=U(r,vec2(bx(g-vec3(-.30+float(i)*.105,.214+(i==2?-.006:0.),.235),vec3(.042,.016,.030),.007),i==1?13.:11.));
  r=U(r,vec2(cyl(g-vec3(.32,.215,.235),.040,.020,.006),11.));}
 // микрофон и шнур
 vec3 m=p-vec3(.93,.040,.62);m.xz=R(.55)*m.xz;float mc=cap(m,vec3(-.10,0,0),vec3(.13,0,0),.036);r=U(r,vec2(mc,m.x<-.035?12.:7.));
 vec3 w=p;float cx=clamp((w.x-1.035)/.42,0.,1.);float cz=.70-.62*cx+.10*sin(cx*6.3);if(w.x>1.0&&w.x<1.50&&w.y<.1)r=U(r,vec2(length(vec2(w.y-.012,(w.z-cz)*.62))-.010,12.));
 return r;}
//MARCH
vec3 cityl(vec3 d){ // окно: размытые огни города
 vec3 p=eye+d*((-2.6-eye.z)/d.z);vec2 q=p.xy;vec3 k=mix(vec3(.052,.044,.062),vec3(.012,.017,.038),smoothstep(.6,3.2,q.y));vec3 f=eye+d*((-9.-eye.z)/d.z);
 // силуэты домов вне резкости и огни в их окнах
 for(int l=0;l<3;l++){float fl_=float(l);float bx_=f.x*(.62+.25*fl_)+fl_*3.7;float c=floor(bx_),u=fract(bx_);float h0=1.2+2.6*h21(vec2(c,fl_+2.))-.55*fl_,h1=1.2+2.6*h21(vec2(c+1.,fl_+2.))-.55*fl_;float top=mix(h0,h1,smoothstep(.86,1.,u));float in2=smoothstep(.16,-.16,f.y-top);k=mix(k,mix(vec3(.020,.024,.042),vec3(.010,.011,.020),fl_*.5),in2);
  float sc=3.4+fl_*1.1;vec2 g=f.xy*sc+fl_*vec2(3.7,1.3);vec2 gc=floor(g);for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 e=gc+vec2(x,y);float h=h21(e+fl_*11.);float lit_=h21(vec2(floor((e.x-fl_*3.7+.5)/sc*(.62+.25*fl_)+fl_*3.7),fl_+7.));if(h<.93-.28*lit_*lit_||(e.y-fl_*1.3)/sc>top-.25)continue;vec2 wq=abs(g-e-.5)-vec2(.13,.20);float dd=length(max(wq,0.))+min(max(wq.x,wq.y),0.);float b=smoothstep(.13,-.10,dd);vec3 col=h>.965?vec3(.62,.80,1.):h>.95?vec3(1.,.34,.20):vec3(1.,.64,.30);k+=col*b*(.035+.085*h21(e+1.7)*h21(e+6.1))*(.9+.1*sin(tm*(.6+h)+h*50.))*city*in2;}}
 // переплёт
 vec2 w=vec2(abs(q.x-.35)-1.55,abs(q.y-1.72)-1.62);float fr=max(w.x,w.y);float mu=min(abs(q.x-.35),abs(q.y-1.95));float in_=smoothstep(.006,-.006,fr)*smoothstep(.030,.040,mu);vec3 wall=vec3(.040,.030,.026)*(.7+.5*fbm(q*3.))+vec3(.30,.165,.080)*on*.55*exp(-length(q-vec2(-1.35,.95))*1.15);
 return mix(wall*mix(1.,.55,smoothstep(.12,.0,fr)*step(0.,fr)),k+vec3(.10,.055,.028)*on*.10,in_);}
void main(){
 vec3 col=cityl(d);vec3 p=eye+d*t;if(t<12.&&p.z>-2.6){vec3 n=nrm(p),V=-d;float id=h.y;vec3 c=vec3(.1);float ro=.5,F0=.04;vec3 em=vec3(0);
  if(id<1.5){float g;c=wood(p.zx*vec2(.9,.55)*1.4,g);ro=.26+.18*g;}
  else if(id<2.5){c=vec3(.70,.47,.20);F0=.62;ro=.24;}
  else if(id<3.5){vec3 s=p-LP;s.xy=R(-.34)*s.xy;s.yz=R(.20)*s.yz;float ins=step(length(s.xz),.083+.20*smoothstep(.17,-.13,s.y));c=mix(vec3(.018,.085,.055),vec3(.80,.74,.62),ins);ro=mix(.18,.6,ins);em=ins*vec3(3.2,2.0,.95)*on*(.5+.5*smoothstep(-.15,.1,s.y));}
  else if(id<4.5){em=vec3(16.,10.5,5.2)*on;}
  else if(id<5.5){vec3 b=p-vec3(.02,0.,.42);b.xz=R(.16)*b.xz;c=vec3(.78,.70,.55)*(.92+.12*fbm(b.xz*30.));ro=.85;float sd=sign(b.x);vec2 u=vec2(abs(b.x),b.z);if(n.y>.3){float ln=fract((b.z+.40)/.030);float row=floor((b.z+.40)/.030);float inb=step(.085,u.x)*step(u.x,.625-.20*step(.80,h21(vec2(row,sd+4.))))*step(-.40,b.z)*step(b.z,.405);float wd=vn(vec2(b.x*95.+row*17.,row*3.1));float gl=vn(vec2(b.x*330.,row*7.+ln*4.));float ink=inb*smoothstep(.28,.36,ln)*smoothstep(.72,.62,ln)*smoothstep(.22,.34,wd)*smoothstep(.25,.5,gl)*exp(-t*.10);if(row<1.)ink*=step(abs(u.x-.35),.14);if(row==1.)ink=0.;c=mix(c,vec3(.10,.085,.075),ink*.80);n=bump(n,p,60.,.05);}else{c*=.72+.42*vn(vec2(b.y*900.,b.x*4.));}}
  else if(id<6.5){c=vec3(.20,.032,.022);ro=.55;n=bump(n,p,160.,.25);}
  else if(id<7.5){c=vec3(.20,.205,.20);ro=.42;n=bump(n,p,190.,.10);vec3 g=p-vec3(1.18,0.,-.02);g.xz=R(-.42)*g.xz;if(n.y<.4&&g.z>.30){float s=smoothstep(.35,.5,abs(fract(g.y*46.)-.5))*step(abs(g.x+.10),.27)*step(abs(g.y-.105),.060);c=mix(c,vec3(.02),s*.9);}}
  else if(id<8.5){c=vec3(.62,.61,.58);F0=.55;ro=.34;float sp=vn(vec2(p.x*7.+p.z*4.,(p.z*9.-p.x*4.)*70.));ro+=sp*.12;}
  else if(id<9.5){c=vec3(.085,.040,.024);ro=.30+.0*p.x;vec3 g=p-vec3(1.18,0.,-.02);g.xz=R(-.42)*g.xz;float rr=min(length(g.xz-vec2(-.205,-.085)),length(g.xz-vec2(.205,-.085)));c*=.8+.4*vn(vec2(rr*900.,1.));}
  else if(id<10.5){c=vec3(.70,.70,.68);ro=.18;F0=.10;}
  else if(id<11.5){c=vec3(.72,.71,.69);F0=.6;ro=.22;}
  else if(id<12.5){c=vec3(.025);ro=.38;}
  else {c=vec3(.55,.035,.025);ro=.3;em=vec3(.9,.05,.03)*rec*.35;}
  vec3 lv=LP-vec3(0.,.06,0.)-p;float r2=dot(lv,lv);vec3 l=lv/sqrt(r2);float nl=max(dot(n,l),0.);
  // свет выходит из-под абажура конусом
  vec3 ax=normalize(vec3(.33,-1.,.20));float ca=dot(-l,ax);float cn=mix(.030,1.,smoothstep(.36,.60,ca));float s=id>2.5&&id<4.5?1.:shs(p+n*.010,l,sqrt(r2)-.36,11.);float ao=aoc(p,n,.022);
  vec3 L=vec3(5.2,3.15,1.50)*on*cn*s/(.16+r2*1.05);vec3 H=normalize(V+l);float nh=max(dot(n,H),0.);float f=pow(1.-max(dot(n,V),0.),5.);vec3 Fc=mix(vec3(F0),c,step(.3,F0));vec3 F=Fc+(1.-Fc)*f*(1.-ro);
  vec3 rr=reflect(d,n);float wi=smoothstep(.0,.35,rr.y+.1)*smoothstep(.9,.2,abs(rr.x-.05))*step(rr.z,0.);vec3 env=vec3(.016,.018,.030)*wi*3.*city+vec3(.34,.19,.09)*on*exp(-2.4*length(normalize(LP-p)-rr))*1.6+vec3(.020,.014,.011);
  vec3 am=vec3(.020,.024,.040)*(.6+.4*n.y)*city+vec3(.085,.050,.026)*on*(.6+.4*dot(n,normalize(vec3(-.5,.6,-.2))));
  col=c*(1.-step(.3,F0)*.9)*(L*nl+am*ao)+F*(env*ao*(1.-ro*.6)+L*nl*min(D(nh,ro*ro+.004),30.)*.10)+em;}
 // мягкая дымка света у лампы
 vec3 oc=LP-eye;float tc=clamp(dot(oc,d),0.,t);col+=vec3(1.,.60,.28)*on*.0045/(.012+dot(oc-d*tc,oc-d*tc));o=vec4(col,1.);}'''
def lamp(q,p,t,j,D):
    prog('lamp',LAMP,.0007,'.3','12.','.80');go('lamp',t,j,p('eye',(.35,1.15,2.75)),p('tgt',(.05,.30,0)),p('fov',34),on=p('on',1.),reel=p('reel',t*1.5),city=p('city',1.),rec=p('rec',0.))
# --------------------------------------------------------------- караталы
KART='''
uniform vec4 a1,a2;uniform vec3 c1,c2;uniform vec3 cp[13];uniform float glow;
float prof(vec2 q){ // q=(радиус,высота): купол и широкий плоский край
 float r=q.x;float y=.014*exp(-pow((r-.47)/.12,2.));float d2=max(abs(q.y-y)-.0135,r-.612)*.9;float d1=length(vec2(r,(q.y+.045)*1.08))-.215;d1=max(d1,-(q.y+.02));return smin(d1,d2,.055)*.92-.003;}
vec3 rot(vec3 p,vec4 a){p.yz=R(a.x)*p.yz;p.xy=R(a.y)*p.xy;return p;}
float cord(vec3 p,out float s){float d=1e3;s=0.;float L=0.;for(int i=0;i<12;i++){vec3 e=cp[i+1]-cp[i];float k=clamp(dot(p-cp[i],e)/dot(e,e),0.,1.);float l=length(p-cp[i]-e*k),le=length(e);if(l<d){d=l;s=L+k*le;}L+=le;}return d;}
vec2 map(vec3 p){vec2 r=vec2(p.y+.006*fbm(p.xz*1.3),1.);vec3 q=rot(p-c1,a1),w=rot(p-c2,a2);r=U(r,vec2(prof(vec2(length(q.xz),q.y)),2.));r=U(r,vec2(prof(vec2(length(w.xz),w.y)),3.));
 vec3 bb=abs(p-vec3(.03,.14,.42))-vec3(.70,.20,.66);float db=max(bb.x,max(bb.y,bb.z));if(db<.08){float s;float d=cord(p,s);float tw=.0032*sin(s*170.+atan(p.y,p.z)*2.);r=U(r,vec2((d-.0145-tw)*.8,4.));r=U(r,vec2(min(length(p-cp[0]),length(p-cp[12]))-.030,4.));}else r=U(r,vec2(max(db,.05),4.));
 return r;}
'''.replace('vec2 map(vec3 p){','vec3 transpose_(vec4 a,vec3 p){p.xy=R(-a.y)*p.xy;p.yz=R(-a.x)*p.yz;return p;}\nvec2 map(vec3 p){',1)+'''//MARCH
vec3 envk(vec3 r){float w=smoothstep(.12,.0,abs(abs(r.x+.35)-.22)-.13)*smoothstep(.05,.25,r.y)*smoothstep(.95,.7,r.y)*step(r.z,.5);vec3 k=mix(vec3(.10,.065,.045),vec3(.022,.020,.024),smoothstep(-.1,.85,r.y));k+=vec3(3.6,2.7,1.7)*w*glow;k+=vec3(2.4,1.35,.60)*pow(max(dot(r,normalize(vec3(.8,.35,.45))),0.),14.);return k*mix(.35,1.,smoothstep(-.25,.05,r.y));}
void main(){vec3 col=vec3(.010,.008,.007);vec3 p=eye+d*t;if(t<14.){vec3 n=nrm(p),V=-d;float id=h.y;vec3 c;float ro=.5;vec3 l=normalize(vec3(-.55,.80,-.18));float s=shs(p+n*.008,l,2.6,12.),ao=aoc(p,n,.03);vec3 L=vec3(3.3,2.5,1.65)*glow*(.30+.70*smoothstep(2.3,.5,length(p.xz-vec2(.0,.1))));
  if(id<1.5){float we=.5+.5*sin(p.x*260.)*sin(p.z*260.);float fb=fbm(p.xz*vec2(2.,2.));c=mix(vec3(.24,.055,.022),vec3(.34,.095,.030),fb)*(.72+.35*we*exp(-t*.12));float bo=smoothstep(.012,.0,abs(abs(p.z+.95)-.05)-.012);c=mix(c,vec3(.62,.40,.12),bo*.8);n=bump(n,p,120.,.20*exp(-t*.2));vec3 bnc=vec3(0);col=c*(L*max(dot(n,l),0.)*s+ao*vec3(.14,.105,.085));
   // тёплые зайчики от латуни на ткани
   for(int i=0;i<2;i++){vec3 k=i==0?c1:c2;float r=length(p.xz-k.xz-vec2(.34,.10));col+=c*vec3(3.,1.9,.7)*glow*.55*smoothstep(.09,.0,abs(r-.42+.06*fbm(p.xz*3.)))*smoothstep(-.2,.6,(p.x-k.x))*.45*s;}}
  else if(id<3.5){vec3 q=id<2.5?rot(p-c1,a1):rot(p-c2,a2);float r=length(q.xz);float gr=vn(vec2(r*420.,1.+id))*.6+vn(vec2(r*1300.,3.))*.4;vec3 rd=normalize(transpose_(id<2.5?a1:a2,vec3(q.x,0.,q.z)));n=normalize(n+rd*(gr-.5)*.13);float ta=fbm(q.xz*3.+id*5.);vec3 F0=mix(vec3(.86,.60,.24),vec3(.58,.34,.13),smoothstep(.45,.75,ta)*.6);ro=.13+.13*ta;vec3 rf=reflect(d,n);float f=pow(1.-max(dot(n,V),0.),5.);vec3 F=F0+(1.-F0)*f;
   vec3 T=normalize(cross(rd,n));vec3 H=normalize(V+l);float th=dot(T,H);float an=pow(max(1.-dot(rd,H)*dot(rd,H)*1.,0.),40.)*.0;float sp=min(D(max(dot(n,H),0.),ro*ro+.003),40.);vec3 e=.5*envk(rf)+.25*envk(normalize(rf+rd*.16))+.25*envk(normalize(rf-rd*.16));if(rf.y<0.)e=mix(e,vec3(.34,.10,.035)*(glow*.8+.2),.75*smoothstep(0.,-.3,rf.y));
   col=F*(e*mix(.35,1.,ao)+L*sp*s*max(dot(n,l),0.)*.11)+F0*.035*(L*s*max(dot(n,l),0.)+.10);}
  else{c=vec3(.60,.50,.34)*(.7+.4*vn(p.xz*90.));col=c*(L*max(dot(n,l),0.)*s*.8+ao*vec3(.17,.13,.10));}
  col=mix(col,vec3(.010,.008,.007),1.-exp(-max(t-3.2,0.)*.22));}
 o=vec4(col,1.);}'''
def kartals(q,p,t,j,D):
    """hits: секунды лёгких касаний; правая тарелочка наклоняется к левой, от касания идёт дрожь"""
    prog('kartals',KART,.0008,'.4','14.','.85');hs=q.get('hits',[2.2,D*.62]);x=0.;v=0.
    for h in hs:
        u=t-h
        if -1.3<u<=-.13: x=max(x,sm5((1.3+u)/1.17))
        elif -.13<u<=0: x=max(x,1-(1+u/.13)**2)
        if u>0: v+=math.exp(-u*2.6)*math.sin(u*70.)*.010;x+=.05*math.exp(-u*7.)*abs(math.sin(u*17.))
    A1,C1=(.015+v*.7,.02+v),np.array((-.54,.030,.02));A2,C2=(-.02+v*.5,-.062-.21*x-v*.6),np.array((.60-.010*x,.066+.125*x,-.05))
    def inv(a,p): # из осей тарелочки в мир
        c,s=math.cos(-a[1]),math.sin(-a[1]);x_,y_,z_=p;x_,y_=c*x_+s*y_,-s*x_+c*y_;c,s=math.cos(-a[0]),math.sin(-a[0]);return np.array([x_,c*y_+s*z_,-s*y_+c*z_])
    K_=[C1+inv(A1,(0,.158,0)),C1+inv(A1,(.03,.10,.24)),C1+inv(A1,(.10,.040,.48)),C1+inv(A1,(.17,.030,.66)),np.array((-.16,.018,.90)),np.array((.14,.018,.93)),C2+inv(A2,(-.20,.030,.66)),C2+inv(A2,(-.12,.040,.48)),C2+inv(A2,(-.03,.10,.24)),C2+inv(A2,(0,.158,0))]
    from scipy.interpolate import CubicSpline;K_=np.array(K_);l_=np.r_[0,np.cumsum(np.linalg.norm(np.diff(K_,axis=0),axis=1))];CP=CubicSpline(l_,K_)(np.linspace(0,l_[-1],13));CP[:,1]=np.maximum(CP[:,1],.017);_P['kartals'][0]['cp'].value=[tuple(float(q_) for q_ in r_) for r_ in CP]
    go('kartals',t,j,p('eye',(.25,1.25,2.6)),p('tgt',(.05,.08,0)),p('fov',30),a1=(.015+v*.7,.02+v,0,0),c1=(-.54,.030,.02),a2=(-.02+v*.5,-.062-.21*x-v*.6,0,0),c2=(.60-.010*x,.066+.125*x,-.05),glow=p('glow',1.))
# --------------------------------------------------------------- лампады у воды
DIYA='''
uniform float N,lit;uniform vec3 moon;
const float SP=.62;
float fx(float i){return (i-(N-1.)*.5)*SP;}
vec3 fpos(float i){return vec3(fx(i)+.035*sin(i*7.3),.205,.03*sin(i*4.1)-.135);}
vec2 map(vec3 p){ // ступень гхата, край z=.42, вода ниже
 float st=bx(p-vec3(0.,-.30,-2.80),vec3(30.,.30,3.02),.02);float st2=bx(p-vec3(0.,-.66,-2.2),vec3(30.,.30,3.2),.02);vec2 r=vec2(min(st,st2)-.006*fbm(p.xz*2.),1.);
 float i=clamp(floor(p.x/SP+(N-1.)*.5+.5),0.,N-1.);vec3 q=p-vec3(fx(i)+.035*sin(i*7.3),.0,.03*sin(i*4.1));q.xz=R(.25*sin(i*3.7))*q.xz;
 // глиняная чаша с носиком
 float a=length(q.xz*vec2(1.,1.)+vec2(0.,0.));float R0=.165+.035*exp(-pow(length(q.xz-vec2(0.,-.17))/.07,2.));float y=.022+.105*pow(clamp(a/.17,0.,1.4),2.4);float ex=length(q.xz-vec2(0.,-.165))-.036;float b=max(abs(q.y-y-.010)-.013,min(a-.168,ex+.0))*.60;b=min(b,cyl(q-vec3(0,.016,0),.070,.016,.008));r=U(r,vec2(b-.004,2.));
 float oil=max(q.y-.098,a-.135);oil=max(oil,-(q.y-.05));r=U(r,vec2(oil*.8,3.));r=U(r,vec2(cap(q,vec3(0.,.100,-.03),vec3(0.,.150,-.165),.011),4.));return r;}
//MARCH
vec3 flame(vec3 ro_,vec3 rd,float tmax,float gl){vec3 s=vec3(0);for(float i=0.;i<N;i++){vec3 F=fpos(i);float fl=.85+.22*vn(vec2(tm*3.1+i*9.,i))+.10*vn(vec2(tm*9.+i*5.,2.));vec3 nn=normalize(vec3(rd.x,0.,rd.z));float den=dot(rd,nn);float t=dot(F-ro_,nn)/den;if(t<0.||t>tmax+.05)continue;vec3 p=ro_+rd*t-F;vec3 rt=vec3(-nn.z,0.,nn.x);float y=(p.y+.050)/(.175*fl);float sw=.030*(vn(vec2(tm*1.7+i*3.,5.+i))-.5)*max(y,0.)*max(y,0.);float x=(dot(p,rt)-sw)/.030;
   float w=max(0.,.98*sqrt(max(y,0.))*(1.-pow(clamp(y,0.,1.),1.7))*1.9);float b=smoothstep(w,w*.25,abs(x))*step(0.,y)*step(y,1.);vec3 c=mix(vec3(9.,3.6,.8),vec3(15.,9.6,4.2),smoothstep(.9,.1,abs(x)/max(w,.01))*smoothstep(1.,.35,y));c=mix(vec3(.35,.5,1.6),c,smoothstep(.04,.24,y));s+=c*b*lit*gl;float d2=dot(p,p);s+=vec3(1.,.50,.18)*lit*.0030/(d2+.010)*fl;}return s;}
vec3 back(vec3 d){float y=max(d.y,0.);vec3 k=mix(vec3(.020,.026,.050),vec3(.004,.007,.020),smoothstep(0.,.5,y));float hz=d.x*3.;float tr=.018+.030*fbm(vec2(hz*1.6,1.))+.016*fbm(vec2(hz*9.,2.));k=mix(vec3(.0028,.0035,.0060),k,smoothstep(tr-.002,tr+.003,d.y));float az=atan(d.x,d.z<0.?-d.z:d.z);for(int i=0;i<16;i++){float fi=float(i);float a=-1.0+.13*fi+.10*sin(fi*5.3);float r=length(vec2(az-a,d.y-.007-.005*h21(vec2(fi,3.))));float z=.0016+.0014*h21(vec2(fi,8.));k+=vec3(1.,.56,.24)*exp(-r*r/(z*z))*(.05+.20*h21(vec2(fi,1.)))*(.8+.2*sin(tm*(1.+.3*fi)+fi*2.));}
 float m=dot(d,normalize(vec3(.42,.40,-.82)));k+=vec3(.12,.14,.18)*pow(max(m,0.),260.);return k;}
vec3 lum(vec3 p,vec3 n){vec3 s=vec3(0);for(float i=0.;i<N;i++){vec3 l=fpos(i)+vec3(0,.03,0)-p;float r2=dot(l,l);float fl=.85+.22*vn(vec2(tm*3.1+i*9.,i));s+=vec3(1.,.47,.17)*fl*max(dot(n,l)/sqrt(r2)*.85+.15,0.)/(.018+r2);}return s*lit*.085;}
void main(){vec3 col=vec3(0);float tw=1e6;vec3 wp;if(d.y<0.){tw=(-.245-eye.y)/d.y;}vec3 p=eye+d*t;bool hit=t<16.;if(!hit)t=1e5;
 if(tw<t){ // вода
  wp=eye+d*tw;float ds=tw;vec2 s=vec2(0);vec2 q=wp.xz*2.2;float am=1.;for(int i=0;i<4;i++){vec2 r=q+vec2(tm*.32,tm*.21)*(1.+.6*float(i));s+=am*vec2(vn(r+vec2(.35,0))-vn(r-vec2(.35,0)),vn(r+vec2(0,.35))-vn(r-vec2(0,.35)));q=mat2(1.6,1.2,-1.2,1.6)*q;am*=.55;}
  vec3 n=normalize(vec3(-s.x*.13,1.,-s.y*.13));vec3 r=reflect(d,n);r.y=abs(r.y)+.004;float F=.03+.97*pow(1.-max(dot(n,-d),0.),5.);vec3 rf=back(normalize(r));
  // отражение ступени и огней
  float tt=.02;vec2 g=vec2(1.);for(int i=0;i<28;i++){g=map(wp+r*tt);if(g.x<.004||tt>5.)break;tt+=g.x;}if(g.x<.01&&tt<5.){vec3 e=wp+r*tt;rf=vec3(.13,.095,.07)*(.6+.6*fbm(e.xy*5.))*lum(e,normalize(vec3(0.,.35,1.)));}
  rf+=flame(wp,r,g.x<.01?tt:9.,1.);col=rf*max(F,.06)*1.25+vec3(.0015,.003,.005);col=mix(col,back(vec3(d.x,.045,d.z)),1.-exp(-max(ds-6.,0.)*.03));}
 else if(hit){vec3 n=nrm(p),V=-d;float id=h.y;vec3 c;float ro=.7;float ao=aoc(p,n,.022);vec3 L=lum(p,n);
  if(id<1.5){float f=fbm(p.xz*2.6),g=fbm(p.xz*11.+p.y*7.);c=mix(vec3(.17,.13,.10),vec3(.29,.23,.175),f)*(.55+.8*g);float jn=smoothstep(.012,.004,abs(fract(p.x/1.9+.5*step(.0,-p.z-1.4))-.5)*1.9)+smoothstep(.012,.004,abs(p.z+1.4));c*=1.-.55*clamp(jn,0.,1.);n=bump(n,p,16.,.28);n=bump(n,p,60.,.15*(1.-smoothstep(-.10,-.22,p.y)));float wet=smoothstep(-.10,-.22,p.y);c*=1.-.5*wet;ro=mix(.6,.2,wet);L=lum(p,n);
   for(float i=0.;i<N;i++){vec3 b=vec3(fx(i)+.035*sin(i*7.3),0.,.03*sin(i*4.1));float r=length((p-b)*vec3(1.,.5,1.));ao*=1.-.62*smoothstep(.26,.08,r);}}
  else if(id<2.5){c=vec3(.40,.155,.070)*(.75+.5*fbm(p.xy*9.+p.z*7.));n=bump(n,p,90.,.12);ro=.75;float i=clamp(floor(p.x/SP+(N-1.)*.5+.5),0.,N-1.);vec3 q=p-vec3(fx(i)+.035*sin(i*7.3),.0,.03*sin(i*4.1));float ins=step(length(q.xz),.150)*step(.4,n.y+.6);L=L*.8+vec3(1.,.42,.13)*lit*(.55*ins+.10);}
  else if(id<3.5){c=vec3(.55,.30,.06);ro=.06;L*=.5;}
  else{c=vec3(.10,.07,.05);L*=.6;}
  vec3 r=reflect(d,n);float f=pow(1.-max(dot(n,V),0.),5.);col=c*(L*mix(.5,1.,ao)+vec3(.020,.026,.045)*ao*(.6+.4*n.y))+(.04+.5*f)*(1.-ro)*flame(p+n*.01,normalize(r+vec3(0.,.02,0.)),6.,.35)*(ro<.3?.6:.22);
  col=mix(col,back(vec3(d.x,.045,d.z)),1.-exp(-max(t-4.,0.)*.07));}
 else col=back(d);
 col+=flame(eye,d,min(t,tw),1.);o=vec4(col,1.);}'''
def diya(q,p,t,j,D):
    prog('diya',DIYA,.0008,'.3','16.','.85',90,.0006);go('diya',t,j,p('eye',(-1.9,.62,2.7)),p('tgt',(-.1,.02,-.25)),p('fov',34),N=q.get('n_lamps',9),lit=p('lit',1.))
# --------------------------------------------------------------- снег у фонаря
SNOW='''
uniform float on;
vec2 map(vec3 p){p.y-=3.1;vec3 q=p;float a=atan(q.z,q.x);float k=.7854;float s=mod(a+k*.5,k)-k*.5;float r=length(q.xz);vec2 e=vec2(cos(s),sin(s))*r;
 vec2 h=vec2(1e3,1.);float R0=mix(.17,.27,smoothstep(-.32,.30,q.y));
 float gl=max(e.x-R0*.94,abs(q.y)-.31)*.9;h=U(h,vec2(gl,2.)); // стекло
 float ed=max(length(e-vec2(R0*1.0,0.))*0.+max(abs(e.x-R0)-.012,.0),0.);float rb=length(vec2(e.x-R0*1.03,R0*.383*1.0-abs(e.y)))-.014;h=U(h,vec2(max(rb,abs(q.y)-.33)*.85,1.));
 h=U(h,vec2(max(e.x-R0-.025,abs(abs(q.y)-.325)-.020)*.85,1.));float cp=max(e.x-(.33-.86*(q.y-.34)*1.0),-(q.y-.335));cp=max(cp,q.y-.62);h=U(h,vec2(cp*.7,1.));h=U(h,vec2(length(q-vec3(0,.69,0))-.055,1.));h=U(h,vec2(cyl(q-vec3(0,-.42,0),.075,.10,.02),1.));h=U(h,vec2(cyl(q-vec3(0,-2.4,0),.048,1.95,.01),1.));h=U(h,vec2(length((q-vec3(0,-.56,0))*vec3(1.,1.4,1.))-.095,1.));
 // снег на колпаке
 float sn=max(e.x-(.335-.80*(q.y-.375)),-(q.y-.36));sn=max(sn,q.y-.60)-.012;h=U(h,vec2(sn*.7,3.));return h;}
//MARCH
void main(){vec3 L0=vec3(0.,3.08,0.);vec3 hz=mix(vec3(.030,.036,.055),vec3(.010,.014,.026),smoothstep(-.1,.7,d.y));vec3 col=hz;
 // размытые окна вдали
 vec2 w=vec2(atan(d.x,-d.z),d.y)*vec2(9.,9.);vec2 c=floor(w);for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 e=c+vec2(x,y);float r=h21(e+31.);if(r<.66||e.y>2.||e.y<-3.)continue;float dd=length(w-e-.5-(vec2(h21(e),h21(e+4.))-.5)*.6);col+=vec3(1.,.62,.30)*smoothstep(.17,.11,dd)*.045*(r-.5)*on;}
 vec3 p=eye+d*t;if(t<20.){vec3 n=nrm(p),V=-d;if(h.y>1.5&&h.y<2.5){float g=.6+.4*exp(-dot(p-L0,p-L0)*9.);col=vec3(7.5,4.7,2.2)*on*g+.02;}
  else if(h.y>2.5){vec3 b=bump(n,p,40.,.2);col=vec3(.62,.66,.74)*(vec3(.10,.12,.18)*(.6+.4*b.y)+vec3(1.,.62,.3)*on*.35*max(.15-b.y*.3,0.));}
  else{vec3 l=normalize(L0-p);col=vec3(.012)+vec3(.05)*max(n.y,0.)*vec3(.5,.6,.9)+vec3(1.,.6,.3)*on*.05*pow(max(1.-abs(dot(n,V)),0.),2.)+vec3(.9,.5,.2)*on*.04*exp(-length(p-L0)*2.);}}
 // свет в снежном воздухе
 vec3 oc=L0-eye;float tc=clamp(dot(oc,d),0.,min(t,60.));float d2=dot(oc-d*tc,oc-d*tc);col+=vec3(1.,.60,.29)*on*(.045/(.10+d2)+.030/(.9+d2)*(.8+.4*fbm(d.xy*5.+tm*.05)));o=vec4(col,1.);}'''
_FL=[None]
def snow(q,p,t,j,D):
    prog('snow',SNOW,.0012,'.5','20.','.8',80,.0009);eye,tgt,fov,on=p('eye',(1.0,1.35,4.6)),p('tgt',(-.62,2.72,0)),p('fov',40),p('on',1.);go('snow',t,j,eye,tgt,fov,on=on)
    # хлопья точками в объёме: ближе к фонарю светлее
    if _FL[0] is None:
        r=np.random.default_rng(2);n=5200;b=np.zeros((n,4),'f4');b[:,0]=r.uniform(-6,6,n);b[:,1]=r.uniform(0,7,n);b[:,2]=r.uniform(-7,4.4,n);b[:,3]=r.random(n)
        P_=ctx.program(vertex_shader='#version 330\nin vec4 b;in vec2 c;uniform mat4 vp;uniform vec3 eye,rt,up;uniform float tm,wind,k;out vec2 C;out vec3 L;out float S;void main(){C=c;float r=b.w;vec3 p=b.xyz;p.y=mod(p.y-tm*(.62+.42*r),7.)-.6;p.x+=wind*tm*.35+.16*sin(tm*(.7+r)+r*40.);p.x=mod(p.x+6.,12.)-6.;p.z+=.12*cos(tm*(.6+r*.7)+r*70.);float sz=.0095+.0100*fract(r*17.3);vec3 l=vec3(0.,3.08,0.)-p;float d2=dot(l,l);vec3 v=normalize(p-eye);float ds=length(p-eye);float ph=.45+1.6*pow(max(dot(v,normalize(l)),0.),4.);L=vec3(1.,.68,.38)*2.3*ph/(.22+d2*1.15)+vec3(.050,.060,.085);float bl=abs(ds-4.7)*.0042;float R=sz+bl;S=min(1.,sz*sz/(R*R)*1.5)*step(fract(r*7.7),k);if(length(l.xz)<.34&&abs(l.y)<.5)S=0.;gl_Position=vp*vec4(p+(rt*c.x+up*c.y)*R,1.);}',fragment_shader='#version 330\nin vec2 C;in vec3 L;in float S;out vec4 o;uniform float on;void main(){float r=length(C);if(r>1.)discard;float a=smoothstep(1.,.35,r)*S;o=vec4(L*a,a*.55);}')
        cc=ctx.buffer(np.array([-1,-1,1,-1,1,1,-1,-1,1,1,-1,1],'f4').tobytes());_FL[0]=(P_,ctx.vertex_array(P_,[(cc,'2f','c'),(ctx.buffer(b.tobytes()),'4f/i','b')]),n)
    P_,va,n=_FL[0];V=look(eye,tgt);P_['vp'].write(T(jit(persp(fov,W/H,.05,60),j)@V));setu(P_,eye=np.array(eye,'f8'),rt=V[0,:3].astype('f8'),up=V[1,:3].astype('f8'),tm=float(t+20),wind=float(p('wind',.5)),k=float(p('k',1.)),on=float(on));ctx.disable(moderngl.DEPTH_TEST);ctx.enable(moderngl.BLEND);ctx.blend_func=moderngl.ONE,moderngl.ONE_MINUS_SRC_ALPHA;va.render(moderngl.TRIANGLES,6,instances=n);ctx.disable(moderngl.BLEND)
def draw(name,q,p,t,j,D):
    if name in('shelf','press'): import machines;return getattr(machines,name)(q,p,t,j,D)
    return globals()[name](q,p,t,j,D)

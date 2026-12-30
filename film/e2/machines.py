# полки с томами и офсетная машина
from core import *
from objects import LIB,prog,go,_P
import sdf
# --------------------------------------------------------------- полки
def _book():
    V=[]
    def q(a,b,c,d,n,m,u=(0,0,0,0)): # u: выпуклость корешка
        for i in(0,1,2,0,2,3): V.append([*(a,b,c,d)[i],u[i],*n,m])
    def box(x0,x1,y0,y1,z0,z1,m):
        q((x0,y0,z1),(x1,y0,z1),(x1,y1,z1),(x0,y1,z1),(0,0,1),m);q((x1,y0,z1),(x1,y0,z0),(x1,y1,z0),(x1,y1,z1),(1,0,0),m);q((x0,y0,z0),(x0,y0,z1),(x0,y1,z1),(x0,y1,z0),(-1,0,0),m);q((x0,y1,z1),(x1,y1,z1),(x1,y1,z0),(x0,y1,z0),(0,1,0),m)
    box(-.5,-.42,0,1,-1,-.03,0);box(.42,.5,0,1,-1,-.03,0);box(-.42,.42,.015,.985,-.97,-.03,1)
    N=14;xs=np.linspace(-.5,.5,N+1);bl=lambda x:math.sqrt(max(0,1-(x/.5)**2*.92))
    for a,b in zip(xs[:-1],xs[1:]):
        na,nb=(np.array((x*1.5,0,.62*bl(x)+.12)) for x in(a,b));na/=np.linalg.norm(na);nb/=np.linalg.norm(nb);P=[(a,0,-.03),(b,0,-.03),(b,1,-.03),(a,1,-.03)];U=[bl(a),bl(b),bl(b),bl(a)];NN=[na,nb,nb,na]
        for i in(0,1,2,0,2,3): V.append([*P[i],U[i],*NN[i],0])
        P=[(a,1,-.03),(b,1,-.03),(b,1,-.12),(a,1,-.12)];U=[bl(a),bl(b),0,0]
        for i in(0,1,2,0,2,3): V.append([*P[i],U[i],0,1,0,0])
    return np.array(V,'f4')
VS_='''#version 330
in vec4 p;in vec3 n;in float m;in vec3 ip;in vec3 is;in vec3 ic;in float ii;uniform mat4 vp;uniform float cnt;out vec3 P,N,C,O;out float M,F,I;void main(){float a=clamp(cnt-ii,0.,1.);a=a*a*(3.-2.*a);vec3 q=vec3(p.x*is.x,p.y*is.y,p.z*is.z+p.w*is.x*.26);P=q+ip;P.z-=(1.-a)*.13;F=m>1.5?1.:a;if(a<=0.&&m<1.5)P.y-=50.;N=n;C=ic;O=vec3(p.x,p.y,is.y);M=m;I=ii;gl_Position=vp*vec4(P,1.);}'''
_S={}
def shelf_init(q):
    r=np.random.default_rng(q.get('seed',4));rows=q.get('rows',3);WD=q.get('width',1.62);HS=.345;sets=q.get('sets',[(12,(.235,.030,.026)),(18,(.235,.030,.026)),(9,(.030,.070,.115)),(8,(.030,.070,.115)),(6,(.19,.115,.030)),(7,(.030,.095,.060)),(10,(.105,.030,.070)),(14,(.055,.050,.055))])
    B=[];x=-WD/2+.012;row=0;i=0
    for k,c in sets:
        w=r.uniform(.036,.047);h=r.uniform(.232,.262);dd=.172+(h-.232)*.3
        if B and x+w*min(k,4)>WD/2: row+=1;x=-WD/2+.012
        for _ in range(k):
            if x+w>WD/2-.006: row+=1;x=-WD/2+.012
            if row>=rows: break
            w2=w*r.uniform(.93,1.07);B.append([x+w2/2,(rows-1-row)*HS,-.022-r.uniform(0,.004),w2,h,dd,*(np.array(c)*r.uniform(.9,1.1)),i]);x+=w2+.0012;i+=1
        x+=.010
    B=np.array(B,'f4');_S['n']=len(B);bv=ctx.buffer(_book().tobytes());iv=ctx.buffer(B.tobytes())
    V=[]
    def box(a,b): 
        (x0,y0,z0),(x1,y1,z1)=a,b
        for f,n in((((x0,y0,z1),(x1,y0,z1),(x1,y1,z1),(x0,y1,z1)),(0,0,1)),(((x1,y0,z1),(x1,y0,z0),(x1,y1,z0),(x1,y1,z1)),(1,0,0)),(((x0,y0,z0),(x0,y0,z1),(x0,y1,z1),(x0,y1,z0)),(-1,0,0)),(((x0,y1,z1),(x1,y1,z1),(x1,y1,z0),(x0,y1,z0)),(0,1,0)),(((x0,y0,z0),(x1,y0,z0),(x1,y0,z1),(x0,y0,z1)),(0,-1,0))):
            for i in(0,1,2,0,2,3): V.append([*f[i],0,*n,2])
    X=WD/2;top=rows*HS
    for i in range(rows+1): box((-X-.03,i*HS-.026,-.30),(X+.03,i*HS,0.))
    box((-X-.055,-.026,-.30),(-X,top,.004));box((X,-.026,-.30),(X+.055,top,.004));box((-X-.05,-.026,-.32),(X+.05,top,-.295));box((-6,-1.5,-.34),(6,3.,-.33))
    sv=ctx.buffer(np.array(V,'f4').tobytes());ui=ctx.buffer(np.array([0,0,0,1,1,1,.12,.055,.028,0],'f4').tobytes())
    fs='''#version 330
in vec3 P,N,C,O;in float M,F,I;out vec4 o;uniform vec3 eye,lp;uniform sampler2DShadow sh;uniform mat4 lm;uniform float HS,glow,top;'''+FBM+'''
float h21(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
void main(){vec3 n=normalize(N),V=normalize(eye-P);vec3 l=lp-P;float r2=dot(l,l);l/=sqrt(r2);vec4 S=lm*vec4(P+n*.002,1.);vec3 q=S.xyz/S.w*.5+.5;float j=h21(gl_FragCoord.xy)*6.28;mat2 R=mat2(cos(j),-sin(j),sin(j),cos(j));float s=0.;for(int i=0;i<8;i++){float a=float(i)*2.4;s+=texture(sh,vec3(q.xy+R*vec2(cos(a),sin(a))*sqrt((float(i)+.5)/8.)*.0042,q.z-.0009));}s/=8.;
 vec3 c=C;float ro=.55,F0=.04,g=0.;float dist=length(eye-P);
 if(M<.5){vec2 k=vec2(O.x*C.x*0.+P.x,P.y);float we=vn(P.xy*vec2(1800.,1800.)+I*7.)*exp(-dist*.7);c*=.86+.26*we;if(n.z>.12){float y=O.y;float bd=0.;for(int i=0;i<3;i++){float b=i==0?.055:i==1?.945:.735;bd=max(bd,smoothstep(.0042,.0026,abs(y-b)));bd=max(bd,smoothstep(.0022,.0012,abs(y-b-.012)));}
   // заглавие: только штрихи золотом, без чтения
   float w=smoothstep(.36,.33,abs(O.x));float ln=0.;for(int i=0;i<3;i++){float cx=-.20+.20*float(i);float L=.10+.05*h21(vec2(floor(I/9.),float(i)));ln=max(ln,smoothstep(.055,.035,abs(O.x-cx))*step(abs(y-.60),L)*step(.38,vn(vec2(y*150.,float(i)*3.+floor(I/9.)))));}float dot_=smoothstep(.030,.024,length(vec2((O.x)*.24,(y-.17))*1.));g=max(bd,max(ln*w,dot_));}
  c=mix(c,vec3(.78,.55,.22),g*.9);F0=mix(.04,.55,g);ro=mix(.62,.30,g);n=normalize(n+vec3(vn(P.xy*900.)-.5,vn(P.yx*900.+7.)-.5,0.)*.16*exp(-dist*.7)*(1.-g));}
 else if(M<1.5){c=vec3(.66,.57,.42)*(.72+.4*vn(vec2(P.x*2600.,P.z*6.)));}
 else{vec2 u=abs(n.x)>.5?P.yz:P.xy;if(abs(n.y)>.5)u=P.xz;if(abs(n.x)>.5||abs(P.x)>1e2)u=u.yx*vec2(1.,1.);float r=fbm(u*vec2(1.2,9.)+3.);float gr=.5+.5*sin((u.y*16.+r*7.)*3.);c=mix(vec3(.050,.021,.010),vec3(.135,.062,.028),gr*.5+fbm(u*vec2(5.,150.))*.5);ro=.36;if(P.z<-.325){c=vec3(.10,.085,.07)*(.8+.4*fbm(P.xy*2.));ro=.9;}}
 // глубина полки: чем глубже, тем темнее
 float sy=mod(P.y+1e-3,HS)/HS;float dp=clamp(-P.z/.28,0.,1.);float ao=1.;if(P.y>0.&&P.y<top&&P.z<0.&&P.z>-.31){ao=mix(1.,.10,pow(dp,.7));ao*=mix(1.,.55,smoothstep(.70,1.,sy)*smoothstep(0.,.05,-P.z));if(M<.5&&n.z>.1)ao*=mix(.45,1.,smoothstep(.0,.16,.5-abs(O.x))*1.);}
 float sp_=smoothstep(.55,.93,dot(-l,normalize(vec3(.32,-.42,-1.))));vec3 L=vec3(4.6,3.25,1.95)*glow*s*mix(.10,1.,sp_)/(.35+r2*.62);vec3 H=normalize(V+l);float nl=max(dot(n,l),0.),nh=max(dot(n,H),0.);float a2=ro*ro*ro*ro+.0006;float D=a2/(3.14*pow(nh*nh*(a2-1.)+1.,2.));vec3 Fc=mix(vec3(F0),c,step(.3,F0));float f=pow(1.-max(dot(n,V),0.),5.);
 vec3 rf=reflect(-V,n);vec3 env=mix(vec3(.035,.026,.020),vec3(.30,.20,.12)*glow,smoothstep(.1,.9,dot(rf,normalize(vec3(-.5,.5,.8)))));
 vec3 col=c*(1.-step(.3,F0)*.8)*(L*nl+ao*vec3(.055,.048,.050)*(.7+.3*n.y)+ao*vec3(.05,.032,.018)*glow)+(Fc+(1.-Fc)*f*.35)*(L*nl*min(D,20.)*.22+env*ao*(1.-ro*.7));o=vec4(col*mix(.25,1.,F),1.);}'''
    p=ctx.program(vertex_shader=VS_,fragment_shader=fs);d=ctx.program(vertex_shader=VS_.replace('out vec3 P,N,C,O;out float M,F,I;','vec3 P,N,C,O;float M,F,I;'),fragment_shader='#version 330\nvoid main(){}')
    f='4f 3f 1f';fi='3f 3f 3f 1f/i';nm=('ip','is','ic','ii')
    def va(pr,b,i): return ctx.vertex_array(pr,[(b,f if pr is p else '4f 3x4 1f',*(('p','n','m') if pr is p else ('p','m'))),(i,fi if pr is p else '3f 3f 3x4 1f/i',*(nm if pr is p else ('ip','is','ii')))])
    _S.update(p=p,d=d,vb=va(p,bv,iv),vs=va(p,sv,ui),db=va(d,bv,iv),ds=va(d,sv,ui),HS=HS,top=top)
    t=ctx.depth_texture((2048,2048));t.compare_func='<=';t.filter=(moderngl.LINEAR,moderngl.LINEAR);_S['sm']=t;_S['sf']=ctx.framebuffer(depth_attachment=t)
def shelf(q,p,t,j,D):
    key=str(q.get('sets'))+str(q.get('rows'))+str(q.get('width'))
    if _S.get('key')!=key: shelf_init(q);_S['key']=key
    cnt=p('count',_S['n']);eye,tgt,fov=p('eye',(.55,.62,1.75)),p('tgt',(0,.50,-.1)),p('fov',36);lp=np.array(p('light',(-1.0,1.55,1.75)),'f8');lm=(persp(62,1,.3,6)@look(lp,(0,.42,-.1)));P_,d=_S['p'],_S['d']
    if SUB[0]==0:
        _S['sf'].use();ctx.viewport=(0,0,2048,2048);_S['sf'].clear(depth=1.);ctx.enable(moderngl.DEPTH_TEST);ctx.disable(moderngl.BLEND);d['vp'].write(T(lm));d['cnt'].value=float(cnt);ctx.polygon_offset=(1.5,2.);_S['db'].render(moderngl.TRIANGLES,instances=_S['n']);_S['ds'].render(moderngl.TRIANGLES,instances=1);ctx.polygon_offset=(0,0)
    main.fbo.use();ctx.viewport=(0,0,W,H);main.fbo.clear(.004,.003,.003,1,depth=1.);ctx.enable(moderngl.DEPTH_TEST);_S['sm'].use(1);NTX.use(15);P_['vp'].write(T(jit(persp(fov,W/H,.05,12),j)@look(eye,tgt)));P_['lm'].write(T(lm));setu(P_,sh=1,ntx=15,eye=np.array(eye,'f8'),lp=lp,cnt=float(cnt),HS=_S['HS'],top=_S['top'],glow=float(p('glow',1.)));_S['vb'].render(moderngl.TRIANGLES,instances=_S['n']);_S['vs'].render(moderngl.TRIANGLES,instances=1);ctx.disable(moderngl.DEPTH_TEST)
# --------------------------------------------------------------- офсетная машина
RL=[(-2.30,.30,.17,-1),(-1.35,1.02,.24,1),(-.62,.42,.24,-1),(.12,1.02,.30,1),(.86,.46,.22,-1),(1.60,1.00,.20,1),(2.6,.55,.2,-1)] # z,y,радиус, с какой стороны идёт бумага (1 сверху)
def web():
    """касательные отрезки и дуги бумажного полотна с длиной вдоль пути"""
    S=[];s=0.;last=None;sg=lambda k:RL[k][3]
    C=[np.array(r[:2]) for r in RL];R=[r[2]+.004 for r in RL];Tn=[]
    for i in range(len(RL)-1):
        d=C[i+1]-C[i];L=np.linalg.norm(d);u=d/L;nrm=np.array([-u[1],u[0]]) # слева по ходу
        a,b=sg(i)*R[i],sg(i+1)*R[i+1];# точки касания: c_i + n*a, направление n общее
        k=(a-b)/L;h=math.sqrt(1-k*k);n=u*k+nrm*h;Tn.append((C[i]+n*a,C[i+1]+n*b,n))
    ln=[];ar=[]
    for i,(a,b,n) in enumerate(Tn):
        ln.append((*a,*b,s));s+=np.linalg.norm(b-a)
        if i<len(Tn)-1:
            n2=Tn[i+1][2];g=sg(i+1);a0=math.atan2(*(n*g)[::-1]);a1=math.atan2(*(n2*g)[::-1]);dl=(a1-a0+math.pi)%(2*math.pi)-math.pi;ar.append((*C[i+1],R[i+1],a0,dl,s));s+=abs(dl)*R[i+1]
    return ln,ar
PRESS='''
uniform vec4 L1[6];uniform float L2[6];uniform vec4 A1[5];uniform vec2 A2[5];uniform vec4 RO[7];uniform float run,blur,glow;
float gS;
float web2(vec2 q){float d=1e3;gS=0.;for(int i=0;i<6;i++){vec2 a=L1[i].xy,b=L1[i].zw,e=b-a;float k=clamp(dot(q-a,e)/dot(e,e),0.,1.);float l=length(q-a-e*k);if(l<d){d=l;gS=L2[i]+k*length(e);}}
 for(int i=0;i<5;i++){vec2 v=q-A1[i].xy;float an=atan(v.y,v.x)-A1[i].w;float dl=A2[i].x;an=mod(an+3.14159,6.28318)-3.14159;float k=clamp(an/dl,0.,1.);float ag=A1[i].w+k*dl;float l=length(q-A1[i].xy-vec2(cos(ag),sin(ag))*A1[i].z);if(l<d){d=l;gS=A2[i].y+k*abs(dl)*A1[i].z;}}return d;}
vec2 map(vec3 p){vec2 q=vec2(p.z,p.y);float ax=abs(p.x);vec2 r=vec2(max(web2(q)-.0035,ax-.80),1.);float d=1e3;for(int i=0;i<7;i++)d=min(d,length(q-RO[i].xy)-RO[i].z);r=U(r,vec2(max(d,ax-.93)-.004,2.));float hb=1e3;for(int i=0;i<7;i++)hb=min(hb,length(q-RO[i].xy)-.055);r=U(r,vec2(max(hb,ax-1.13),2.));
 // краскоаппарат: малые валы над печатным цилиндром
 float k=min(min(length(q-vec2(-.02,1.475))-.125,length(q-vec2(.27,1.44))-.10),min(length(q-vec2(-.20,1.70))-.085,length(q-vec2(.10,1.70))-.095));r=U(r,vec2(max(k,ax-.88)-.003,3.));
 // станины по бокам
 vec3 s=vec3(ax-1.19,p.y-.70,p.z-.1);float st=bx(s,vec3(.06,1.25,2.9),.02);float ho=1e3;for(int i=0;i<7;i++)ho=min(ho,length(q-RO[i].xy)-.115);r=U(r,vec2(max(st,-max(ho,-(ax-1.10)-.0)),4.));r=U(r,vec2(max(max(ho,-hb-.0),abs(ax-1.12)-.022)-.004,5.));r=U(r,vec2(p.y+.55,6.));return r;}
//MARCH
float page(float x,float s,out float red){ // свёрстанные полосы без читаемого текста
 red=0.;float P=.92;float c=floor(s/P);vec2 u=vec2(x,s-c*P);float side=step(0.,x);u.x=abs(x)-.40;float ink=0.;float mx=.30;float in_=step(abs(u.x),mx)*step(.09,u.y)*step(u.y,P-.10);
 float k=h21(vec2(c,side));float col2=step(.35,k);float gx=col2>.5?abs(abs(u.x)-.157):abs(u.x);float hw=col2>.5?.138:.295;float bl=step(gx,hw);float lp=.0205;float row=floor(u.y/lp),f=fract(u.y/lp);
 float bw=blur/lp;float sh=mix(smoothstep(.22,.32,f)*smoothstep(.74,.64,f),.62,clamp(bw*.9,0.,1.));float wd=vn(vec2(u.x*120.+row*13.+side*50.,row*3.7+c*9.));float wl=mix(smoothstep(.24,.36,wd),.85,clamp(bw*.7,0.,1.));float par=step(.10,h21(vec2(row,c+side*7.+floor((u.x+.4)*2.*col2))));
 ink=in_*bl*sh*wl*mix(1.,par,.8);float hd=step(abs(u.y-.055),.006+.0*blur)*step(abs(u.x),.10);ink=max(ink*.85,hd*.6);
 if(k>.72){float b=step(abs(u.x),.29)*smoothstep(.0,.006+blur,u.y-.12)*smoothstep(.0,.006+blur,.40-u.y);ink=mix(ink,0.,b);red=b*.0;ink=max(ink,b*(.35+.3*fbm(vec2(u.x*5.,u.y*5.)+c*3.)));}
 return ink;}
void main(){vec3 col=vec3(.010,.011,.013);vec3 p=eye+d*t;if(t<12.){vec3 n=nrm(p),V=-d;float id=h.y;vec3 c=vec3(.2);float ro=.4,F0=.04;float ao=aoc(p,n,.03);vec2 q=vec2(p.z,p.y);
  vec3 l=normalize(vec3(-.35,.86,.30));float s=shs(p+n*.012,l,2.4,10.);vec3 L=vec3(3.0,2.75,2.35)*glow*s;float ax=abs(p.x);
  if(id<1.5){web2(q);float rd;float ink=page(p.x,gS-run,rd);c=vec3(.50,.475,.42)*(.95+.08*vn(p.xz*vec2(300.,300.)));c=mix(c,vec3(.045,.045,.055),min(ink*1.1,1.)*.92);ro=.6;F0=.05;float tr=max(dot(-n,l),0.);col=c*vec3(.5,.42,.30)*tr*.35*glow*ao;}
  else if(id<2.5){F0=.60;c=vec3(.66,.67,.68);ro=.16+.05*vn(vec2(p.x*220.,atan(p.y,p.z)*2.));if(ax>.86)c*=.6;}
  else if(id<3.5){c=vec3(.016,.017,.022);ro=.12+.10*fbm(vec2(p.x*3.,p.y*20.));F0=.06;}
  else if(id<4.5){c=vec3(.115,.150,.135)*(.82+.3*fbm(p.zy*3.));ro=.34;n=normalize(n+vec3(0.,vn(p.zy*60.)-.5,vn(p.yz*60.+4.)-.5)*.05);}
  else if(id<5.5){F0=.55;c=vec3(.60,.56,.48);ro=.26;}
  else{c=vec3(.10,.095,.09)*(.7+.5*fbm(p.xz*2.));ro=.45;}
  vec3 H=normalize(V+l);float nl=max(dot(n,l),0.),nh=max(dot(n,H),0.);float a=ro*ro+.002;vec3 Fc=mix(vec3(F0),c,step(.3,F0));float f=pow(1.-max(dot(n,V),0.),5.);vec3 F=Fc+(1.-Fc)*f*(1.-ro);vec3 r=reflect(d,n);
  // длинные светильники цеха отражаются в валах
  float tb=0.;for(int i=0;i<3;i++){float z=-1.4+1.5*float(i);vec2 e=vec2(r.z*(3.2-p.y)/max(r.y,.02)+p.z-z,0.);tb+=smoothstep(.22+ro*.8,.05,abs(e.x))*step(.02,r.y);}vec3 env=mix(vec3(.030,.031,.035),vec3(.085,.09,.10),smoothstep(-.3,1.,r.y))+vec3(2.5,2.45,2.25)*tb*glow*.75;
  if(id>1.5&&id<2.5){vec3 pp=vec3(.55,.52,.45);env=mix(env,pp*.55*glow,.42*smoothstep(.2,-.4,r.y));}
  col+=c*(1.-step(.3,F0)*.9)*(L*nl+ao*vec3(.20,.205,.22)*(.55+.45*n.y)*glow)+F*(env*mix(.3,1.,ao)+L*nl*min(D(nh,a),25.)*.08);col=mix(col,vec3(.020,.022,.026),1.-exp(-max(t-3.,0.)*.12));}o=vec4(col,1.);}'''
def press(q,p,t,j,D):
    if 'press' not in _P:
        pr,_=prog('press',PRESS,.0009,'.3','12.','.85',110,.0006);ln,ar=web();pr['L1'].value=[tuple(map(float,l[:4])) for l in ln];pr['L2'].value=[float(l[4]) for l in ln];pr['A1'].value=[tuple(map(float,a[:4])) for a in ar];pr['A2'].value=[tuple(map(float,a[4:])) for a in ar];pr['RO'].value=[(r[0],r[1],r[2],0.) for r in RL]
    v=p('speed',.8);from kinds import K
    run=q['run'].at(t,D) if isinstance(q.get('run'),K) else v*t
    go('press',t,j,p('eye',(2.0,1.95,2.1)),p('tgt',(-.05,.78,-.15)),p('fov',38),run=run,blur=v/48.,glow=p('glow',1.))

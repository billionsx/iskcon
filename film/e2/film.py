# часть первая: кадры
import sys,os,json,time
from core import *
OUT='/home/user/film/out2/';os.makedirs(OUT,exist_ok=True)
def L(a,b,t): return tuple(np.array(a,'f8')+(np.array(b,'f8')-np.array(a,'f8'))*t)
def ez(x): return sm5(x)
def soft(x): # ровный ход с мягким началом и концом
    x=min(1,max(0,x));return x+ (math.sin(2*math.pi*x)/(-2*math.pi))*.55
S={}
def shot(name,dur,**kw):
    def d(f): S[name]=(dur,f,kw);return f
    return d
# 1 ночь и рассвет в океане
@shot('01',17,n=3,expo=1.0,bloom=.5)
def _(t,j,D):
    import sea;k=soft(t/D);lk=sea.NIGHT.lerp(sea.Look(-1.,205,csun=(2.4,1.0,.5),zen=(.035,.055,.13),hor=(.26,.17,.16),glow=(1.3,.55,.26),deep=(.002,.008,.015),cld=1.,lamps=.9),ez(t/D*1.05))
    x=-150+t*8.5;sea.sea(t+20,j,L((62,4.2,96),(86,5.5,78),k),L((-20,11,0),(18,13,0),k),L((38,),(32,),k)[0],lk,(x,0),0.)
# 2 титул: низко над водой навстречу солнцу
@shot('02',12,n=3,bloom=.7)
def _(t,j,D):
    import sea;lk=sea.Look(1.0+t*.16,180,csun=(9,3.9,1.5),zen=(.055,.09,.19),hor=(.40,.25,.20),glow=(1.9,.80,.34),deep=(.003,.012,.020),cld=1.,amp=.75)
    z=-t*7;sea.sea(t+50,j,(z,3.2+t*.12,0),(z-100,9.5+t*.2,0),36,lk)
# 3 подлинная карта 1914 года, живая вода в русле
@shot('03',20,n=3,bloom=.25)
def _(t,j,D):
    import sheet;sheet.day(t,j,D)
# 4 Харрисон-роуд
@shot('04',9,n=3,raw=1)
def _(t,j,D):
    import tour;k=soft(t/D);tour.tour('harrison1').draw(t,j,L((-.30,.10,.1),(.26,.16,-.75),k),zoom=1.16,mul=(1.02,.98,.93),con=1.05,lens=.02,fd=16)
# 5 Джаганнатха, Баладева и Субхадра: роспись в скользящем свете
JG=[None]
def jag(t,j,pos,tgt,fov,la):
    import cv2
    if JG[0] is None:
        im=cv2.imread('/home/user/film/photo/jagannath.jpg');im=im[14:-14,14:-14];g=cv2.cvtColor(im,cv2.COLOR_BGR2GRAY).astype('f4')/255;lab=cv2.cvtColor(im,cv2.COLOR_BGR2LAB).astype('f4')
        bg=cv2.GaussianBlur((g<.60).astype('f4'),(0,0),2.2);h=cv2.GaussianBlur(bg,(0,0),3)*.55+cv2.GaussianBlur((g<.60).astype('f4'),(0,0),14)*.75+cv2.GaussianBlur(1-g,(0,0),1.6)*.16;gold=np.clip((lab[...,2]-150)/25,0,1)*np.clip((g-.32)/.25,0,1)
        P_,Q_=quad('''#version 330
in vec2 uv;out vec4 o;uniform mat4 ivp;uniform vec3 eye,lp;uniform sampler2D a,h;uniform float asp;
float h21(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
void main(){vec4 q=ivp*vec4(uv*2.-1.,1.,1.);vec3 d=normalize(q.xyz/q.w-eye);float t=-(eye.z-.012)/d.z;vec3 p=eye+d*t;vec3 s=d*(.012/-d.z)/36.;float H=0.;vec2 u;
 for(int i=0;i<37;i++){u=vec2(p.x/asp+.5,p.y+.5);H=texture(h,u).r*.012;if(p.z<=H)break;p+=s;}
 if(u.x<0.||u.x>1.||u.y<0.||u.y>1.){o=vec4(.004,.003,.003,1.);return;}
 vec2 e=vec2(1./2400.,0.);float hx=texture(h,u+e/vec2(asp,1.)).r-texture(h,u-e/vec2(asp,1.)).r,hy=texture(h,u+e.yx).r-texture(h,u-e.yx).r;vec3 n=normalize(vec3(-hx*.012/(2.*e.x),-hy*.012/(2.*e.x),1.));
 vec3 c=pow(texture(a,u).rgb,vec3(2.2));float g=texture(h,u).g;vec3 l=lp-p;float r2=dot(l,l);l/=sqrt(r2);
 float sh=1.;vec3 w=p;for(int i=0;i<22;i++){w+=l*.0014;float k=texture(h,vec2(w.x/asp+.5,w.y+.5)).r*.012;sh=min(sh,1.-smoothstep(0.,.0022,k-w.z));if(w.z>.0125)break;}
 vec3 V=-d,Hv=normalize(l+V);float nl=max(dot(n,l),0.),sp=pow(max(dot(n,Hv),0.),mix(14.,46.,g));vec3 I=vec3(1.9,1.42,.92)/(.28+r2*1.5);
 o=vec4(c*(I*nl*(.45+.55*sh)*1.25+vec3(.10,.10,.11))+I*sp*sh*mix(vec3(.012),vec3(.62,.42,.14),g)*.75,1.);}''')
        JG[0]=(P_,Q_,tex(im[...,::-1].copy()),tex(np.dstack([h/h.max(),gold]).astype('f2')),im.shape[1]/im.shape[0])
    P_,Q_,a,h,asp=JG[0];ctx.disable(moderngl.DEPTH_TEST|moderngl.BLEND);a.use(0);h.use(1);P_['ivp'].write(T(np.linalg.inv((jit(persp(fov,W/H,.01,20),j)@look(pos,tgt)).astype('f8'))));setu(P_,a=0,h=1,asp=float(asp),eye=np.array(pos,'f8'),lp=np.array(la,'f8'));Q_.render()
@shot('05',15,n=3,expo=1.15)
def _(t,j,D):
    k=soft(t/D);jag(t,j,L((.50,-.42,.62),(.30,-.12,1.95),ez(t/D*1.12)),L((.36,.10,0),(.43,.0,0),ez(t/D*1.12)),L((34,),(38,),k)[0],L((.95,.35,.42),(-.75,.62,.60),k))
# 6 мост Ховра
@shot('06',12,n=3,raw=1)
def _(t,j,D):
    import tour;k=soft(t/D);tour.tour('howrah20').draw(t,j,L((-.20,.08,.1),(.14,.24,-.75),k),zoom=1.18,sat=0,mul=(1.12,.98,.80),con=1.12,lens=.02,fd=18)
# 7 река и город с высоты, подлинный снимок; потом вечер над картой
@shot('07a',17,n=3,raw=1)
def _(t,j,D):
    import tour;k=soft(t/D);tour.tour('waddell_river',wat=(0,)).draw(t,j,L((-.35,-.4,.0),(2.6,.6,-5.0),k),pitch=L((-.5,),(-2.,),k)[0],zoom=1.13,sat=.6,mul=(1.24,1.09,.90),con=1.20,hz=.0006,hc=(.60,.52,.40),wat=1.,lens=.02,fd=26)
@shot('07b',13,n=3,bloom=.3)
def _(t,j,D):
    import sheet;sheet.dusk(t,j,D)
# 8 Радха-кунда
@shot('08',16,n=3,raw=1)
def _(t,j,D):
    import tour;k=soft(t/D);tour.tour('radhakund',wat=(6,)).draw(t,j,L((.7,1.0,0),(2.3,.35,-2.6),k),pitch=L((3,),(1.5,),k)[0],zoom=1.12,mul=(.93,.86,.74),con=1.16,sat=.86,hz=.0025,hc=(.42,.36,.28),wat=1.)
# 9 Гаудия Матх в Багбазаре
@shot('09',18,n=3,raw=1)
def _(t,j,D):
    import tour;k=soft(t/D);tour.tour('bagbazar').draw(t,j,L((.12,-3.0,-.9),(.52,.35,-1.9),k),pitch=L((0,),(3.5,),k)[0],zoom=1.05,sat=0,mul=(1.06,.98,.86),con=1.18,lens=.03,fd=26)
# 10 первый номер журнала
STR=[1.2,1.55,1.86,2.2,2.95,3.25,3.52,4.3,4.62,4.92,5.2,5.48,5.75,6.05,6.32]
TX='BACK TO GODHEAD'
@shot('10',14,n=4,expo=.62)
def _(t,j,D):
    import sdf,bisect;from PIL import ImageFont
    if 'tw' not in globals(): globals()['tw']=sdf.TypeW(TX,ImageFont.truetype('/usr/share/fonts/truetype/liberation/LiberationMono-Bold.ttf',158))
    n=bisect.bisect_right(STR,t);hit=0.
    for i,s in enumerate(STR):
        if TX[i]==' ': continue
        u=t-s
        if -.075<u<=0: hit=1-(-u/.075)
        elif 0<u<.13: hit=1-u/.13
    sl=0 if n==0 else (sm(t-STR[n-1],.02,.09));nn=min(max(n,0),15)
    k=soft(t/D);tw.draw(t,j,nn,hit*hit,L((-.75,.35,2.9),(-1.95,.70,5.0),k),L((-.18,-.20,1.),(-1.42,.03,1.),k),30,slide=sl if n<15 else 1.)
# 11 Кеши-гхат
@shot('11',16,n=3)
def _(t,j,D):
    import cards as c
    if 'ks' not in globals(): globals()['ks']=[c.Card(c.layer('kesi',i),858,1500,d) for i,d in ((0,150),(1,160),(3,168),(2,188),(4,200))]
    lk=c.Look(9,205,csun=(5.2,3.6,2.2),zen=(.17,.24,.36),hor=(.60,.50,.43),glow=(.8,.5,.3),cld=1.,amp=.085,deep=(.040,.042,.036));k=soft(t/D)
    c.shore(t+5,j,L((6,2.6,-22),(20,1.7,-72),k),L((8,17,-150),(33,24,-165),k),L((33,),(34,),k)[0],lk,ks,mul=(1.42,1.20,1.0),hk=.0004)
# 12 три тома
@shot('12',17,n=3,expo=1.05,bloom=.3)
def _(t,j,D):
    import sdf;k=soft(t/D);sdf.books(t,j,L((-2.15,.62,1.75),(-1.45,1.25,2.35),k),L((.12,.27,0),(.05,.24,.05),k),L((27,),(31,),k)[0],lit=sm(t,.2,3.5),wx=L((-1.0,),(1.25,),k)[0]+.3)
# 13 Бомбей, Калькутта, Маяпур
IND=[[72.83,18.95,0],[75.2,20.4,.8],[79.1,21.15,2],[82.2,21.7,3],[85.8,22.4,4],[88.34,22.57,5],[88.42,23.1,5.6],[88.39,23.42,6]]
@shot('13',17,n=3,places=[('bom',72.83,18.95),('cal',88.36,22.57),('may',88.39,23.42)])
def _(t,j,D):
    import earth as e
    if 'pi' not in globals(): globals()['pi']=e.Path(IND);pi.land=1
    k=ez(t/D*1.05);d=6*sm(t,4.5,12.5);g=pi.at(d);c=(L((73.2,),(86.6,),sm5(t,3,13))[0],L((19.2,),(22.2,),sm5(t,3,13))[0],mix(mix(17,13,sm5(t,0,6)),7.5,sm5(t,6,D)),mix(14,38,sm5(t,1,D)),mix(40,31,k))
    return e.earth(t,j,c,sun=(38,22),path=pi,day=d if t>4.4 else -1,shipk=0,cl=.35,places=S['13'][2]['places'])
# 14 отход
@shot('14',10,n=3)
def _(t,j,D):
    import sea;k=soft(t/D);lk=sea.Look(24,-62,csun=(6.6,5.6,4.5),zen=(.13,.23,.42),hor=(.60,.60,.60),glow=(.45,.36,.28),deep=(.020,.040,.042),cld=1.,amp=.55,haze=.00012)
    x=-60+t*6;sea.sea(t+80,j,L((108,3.0,58),(64,24,82),ez(t/D)),(x+18,11,0),L((44,),(38,),k)[0],lk,(x,0),0.)
PL=[('col',79.85,6.93),('coc',76.24,9.96),('suez',32.55,29.95),('port',32.3,31.27),('gib',-5.36,36.1),('bos',-71.05,42.35),('cal',88.36,22.57)]
VP=[None]
def voy(t,j,day,dist,off,pitch,sun,cl=.5,fov=34):
    import earth as e
    if VP[0] is None: VP[0]=e.Path(e.SAIL)
    p=VP[0];g=p.at(day);A=p.at(max(1,day-1.2));B=p.at(min(36.3,day+1.2));m=p.at(day)*.5+(A+B)*.25;h=math.degrees(math.atan2((B-A)[0]*math.cos(math.radians(g[1])),(B-A)[1]))
    return e.earth(t,j,(m[0],m[1],dist,h+off,pitch),fov=fov,sun=sun,path=p,day=day,cl=cl,places=PL)
def pc(x,P):
    from scipy.interpolate import PchipInterpolator as I
    P=np.array(P,'f8');return I(P[:,0],P[:,1:])(min(max(x,P[0,0]),P[-1,0]))
# 15 Бенгальский залив, дни 1..4
@shot('15',10,n=3)
def _(t,j,D): d=float(pc(t,[(0,1.75),(1.5,2.0),(10,4.2)])[0]);return voy(t,j,d,mix(9.5,7,soft(t/D)),mix(75,48,soft(t/D)),mix(34,20,soft(t/D)),(132,14))
# 16 дождь
RAIN=[None]
@shot('16',11,n=3,expo=1.)
def _(t,j,D):
    import sea;k=soft(t/D);lk=sea.Look(30,60,csun=(.35,.36,.40),zen=(.085,.10,.125),hor=(.20,.215,.235),glow=(.05,.05,.055),deep=(.006,.015,.020),cld=1.,amp=1.35,haze=.0011,lamps=.7)
    x=-20+t*5.5;sea.sea(t+110,j,L((118,7,66),(96,8.5,74),k),(x+22,11,0),38,lk,(x,0),0.)
    if RAIN[0] is None: RAIN[0]=quad('''#version 330
in vec2 uv;out vec4 o;uniform float tm;float h(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
void main(){float a=0.;for(int i=0;i<4;i++){float s=1.+float(i)*.75;vec2 p=uv*vec2(1.7778,1.)*vec2(105.,2.6)*s;p.x+=p.y*(.55)/1.;p.y+=tm*(9.-float(i)*.9)*1.;float c=floor(p.x);p.y+=h(vec2(c,float(i)))*17.;float r=h(vec2(c,floor(p.y)+31.*float(i)));vec2 f=fract(p);a+=step(.74,r)*smoothstep(.5,.0,abs(f.x-.5))*smoothstep(0.,.5,f.y)*smoothstep(1.,.75,f.y)*(.15/s);}o=vec4(vec3(.42,.46,.52)*a,a*.6);}''')
    P_,Q_=RAIN[0];ctx.disable(moderngl.DEPTH_TEST);ctx.enable(moderngl.BLEND);ctx.blend_func=moderngl.ONE,moderngl.ONE_MINUS_SRC_ALPHA;setu(P_,tm=float(t));Q_.render();ctx.disable(moderngl.BLEND)
# 17 Коломбо, Кочин, дни 5..10
@shot('17',13,n=3)
def _(t,j,D): d=float(pc(t,[(0,4.6),(2.6,6),(4.2,7.0),(7,8.5),(9,10),(13,13)])[0]);return voy(t,j,d,mix(6.5,8.5,soft(t/D)),mix(-52,-38,soft(t/D)),mix(22,27,soft(t/D)),(40,22),cl=.42)
# 18 Красное море, Суэц, дни 14..22
@shot('18',15,n=3)
def _(t,j,D): d=float(pc(t,[(0,15.6),(6,18.6),(11.5,20.8),(15,22.4)])[0]);return voy(t,j,d,mix(10.5,6.8,soft(t/D)),mix(-30,24,soft(t/D)),mix(27,24,soft(t/D)),(88,20),cl=.30)
# 19 Средиземное море, Гибралтар, дни 23..28
@shot('19',12,n=3)
def _(t,j,D): d=float(pc(t,[(0,23),(8.5,27.3),(12,28.4)])[0]);return voy(t,j,d,mix(9,9.5,soft(t/D)),mix(38,22,soft(t/D)),mix(25,22,soft(t/D)),(-58,13),cl=.40)
# 20 Атлантика, день 29
@shot('20',16,n=3)
def _(t,j,D): d=float(pc(t,[(0,28.6),(16,32)])[0]);return voy(t,j,d,mix(14,42,soft(t/D)),mix(34,8,soft(t/D)),mix(21,36,soft(t/D)),(-92,14),cl=.55)
# 21 спокойный океан на рассвете, день 32
@shot('21',14,n=3,bloom=.7)
def _(t,j,D):
    import sea;k=soft(t/D);lk=sea.Look(1.6+t*.13,182,csun=(10,4.6,1.9),zen=(.10,.14,.25),hor=(.50,.32,.25),glow=(1.9,.85,.38),deep=(.004,.016,.026),cld=1.,amp=.28,lamps=.5)
    x=-150-t*4.5;sea.sea(t+150,j,L((70,2.6,22),(48,5.2,34),k),L((-120,17,6),(-130,17,8),k),36,lk,(x,-6),math.pi+.10,wake=.8)
# 22 Бостон на карте, день 36
@shot('22',9,n=3)
def _(t,j,D): d=float(pc(t,[(0,33.6),(6.5,36.2),(9,36.3)])[0]);return voy(t,j,d,mix(17,6,soft(t/D)),mix(-24,-34,soft(t/D)),mix(29,27,soft(t/D)),(-118,24),cl=.30)
# 23 причал Коммонуэлт
@shot('23',24,n=3,raw=1)
def _(t,j,D):
    import tour;k=soft(t/D);tour.tour('pier27').draw(t,j,L((-.28,.18,.35),(.20,.30,-.85),k),pitch=L((2.5,),(0,),k)[0],zoom=1.12,sat=.75,con=1.10,mul=(1.,.96,.90),lens=.02,fd=24)
# 24 Нью-Йорк
@shot('24',18,n=3,bloom=.4)
def _(t,j,D):
    import cards as c
    if 'man' not in globals(): M,yb=c.sky_ridge();globals()['man']=[c.Card(M,yb*1600/1296,2600,1400)]
    k=soft(t/D);lk=c.Look(6+t*.1,150,csun=(8.5,5.0,2.9),zen=(.11,.18,.33),hor=(.56,.42,.36),glow=(1.0,.55,.32),cld=1.,amp=.34,deep=(.005,.020,.030),haze=.00007)
    c.shore(t+30,j,L((-60,6,0),(25,8.5,-150),k),L((-75,66,-1400),(-25,74,-1400),k),L((22,),(20,),k)[0],lk,man,mul=(1.28,1.08,.90),hk=.00016,sp=(-235+t*7.0,-520),yaw=0.)
# 25 титры
@shot('25',26,n=3,bloom=.5)
def _(t,j,D):
    import sea;lk=sea.Look(-1.2-t*.05,180,csun=(3,1.2,.5),zen=(.020,.034,.080),hor=(.17,.11,.115),glow=(.85,.34,.16),deep=(.0015,.006,.012),cld=.9,amp=.5)
    z=-t*4;sea.sea(t+200,j,(z,4.5,0),(z-100,3.5,0),40,lk)
def render(name,still=None,q=None):
    D,f,kw=S[name];n=kw.get('n',3);pl={}
    def go(t,i,nn):
        r={}
        def d(tt,j):
            v=f(tt,j,D)
            if v: r.update(v)
        im=frame(d,t,nn,expo=kw.get('expo',1),raw=kw.get('raw',0),bloom=kw.get('bloom',0),seed=i,vig=kw.get('vig',.45));return im,r
    if still is not None: return go(still*D,int(still*D*24),q or n)[0]
    N=int(round((D+1.0)*24));p=OUT+name+'.mp4';e=Enc(p+'.tmp.mp4',crf=13);a=time.time()
    for i in range(N):
        im,r=go(i/24,i,n);e.add(im)
        if r: pl[i]=r
        if i%48==0: print(name,i,N,round(time.time()-a),flush=True)
    e.end();os.rename(p+'.tmp.mp4',p)
    if pl: json.dump(pl,open(OUT+name+'.json','w'))
if __name__=='__main__':
    if sys.argv[1]=='time':
        for x in sys.argv[2:]:
            D,f,kw=S[x]
            for i in range(5):
                if i==1:a=time.time()
                frame(lambda t,j:f(t,j,D),D*.5+i/24,kw.get('n',3),raw=kw.get('raw',0),bloom=kw.get('bloom',0))
            print(x,D,round((time.time()-a)/4,2),flush=True)
        sys.exit()
    if sys.argv[1]=='still':
        import subprocess
        for x in sys.argv[2:]:
            fs=[]
            for u in (.04,.5,.96): im=render(x,u,2);p=f'/tmp/st_{x}_{int(u*100)}.jpg';save(im,p)
    else:
        for x in sys.argv[1:]:
            if not os.path.exists(OUT+x+'.mp4'): render(x)

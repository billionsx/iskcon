# виды сцен. Кадр: dict(id,dur,kind,...); любой числовой параметр может быть ходом K
import math,numpy as np
from core import *
def soft(x): x=min(1,max(0,x));return x+(math.sin(2*math.pi*x)/(-2*math.pi))*.55
class K:
    """K(a,b) от начала к концу мягко; K(a,b,'ez') с разгоном; K(a,b,'lin'); K([(сек,знач),...]) по ключам в секундах"""
    def __init__(s,a,b=None,e='soft',t0=0,t1=None): s.a,s.b,s.e,s.t0,s.t1=a,b,e,t0,t1;s.f=None
    def at(s,t,D):
        if s.b is None:
            if s.f is None: from scipy.interpolate import PchipInterpolator as I;s.x=[p[0] for p in s.a];s.f=I(s.x,np.array([p[1] for p in s.a],'f8'))
            v=s.f(min(max(t,s.x[0]),s.x[-1]));return float(v) if np.ndim(v)==0 else tuple(float(q) for q in v)
        T1=D if s.t1 is None else s.t1;u=(t-s.t0)/max(T1-s.t0,1e-6);u=min(1,max(0,u));u={'soft':soft,'ez':lambda x:sm5(x),'lin':lambda x:x}[s.e](u);v=np.array(s.a,'f8')+(np.array(s.b,'f8')-np.array(s.a,'f8'))*u;return float(v) if v.ndim==0 else tuple(float(q) for q in v)
def val(v,t,D): return v.at(t,D) if isinstance(v,K) else v
class P: # параметры кадра на момент t
    def __init__(s,q,t,D): s.q,s.t,s.D=q,t,D
    def __call__(s,k,d=None): return val(s.q.get(k,d),s.t,s.D)
    def some(s,*ks): return {k:val(s.q[k],s.t,s.D) for k in ks if k in s.q}
KIND={};BASE=dict(n=2,raw=0,bloom=0,expo=1.,vig=.45)
def kind(name,**df):
    def d(f): KIND[name]=(f,{**BASE,**df});return f
    return d
# --- подлинный снимок в глубину
@kind('tour',n=1,raw=1)
def _(q,t,j,D):
    import tour;p=P(q,t,D);tr=tour.tour(q['name'],wat=tuple(q['water']) if 'water' in q else tour.waters(q['name']),f=q.get('f',1500))
    tr.draw(t,j,p('pos'),**{**dict(zoom=1.13,lens=0),**p.some('yaw','pitch','zoom','roll','hz','hc','mul','sat','con','wat','lens','fd')})
    if q.get('snow'): import extra;extra.snow(t,p('snow'),**p.some('wind','warm'))
    if q.get('rain'): import extra;extra.rain(t,p('rain'))
# --- лист: любая карта, письмо, газета
@kind('sheet',n=2,bloom=.28)
def _(q,t,j,D):
    import sheet;p=P(q,t,D);return sheet.get(q['name'],q).draw(t,j,p('eye'),p('tgt'),p('fov',34),**p.some('sun','csun','amb','sky','lamp','clamp_','bg','mark','places'))
# --- Земля
@kind('earth',n=2)
def _(q,t,j,D):
    import earth as e;p=P(q,t,D);c=p('cam');path=None;day=p('day');k={}
    if q.get('route'): path=e.route(q['route'],land=q.get('land',0),arc=q.get('arc',0));k=dict(path=path,day=day if day is not None else p('go',K(0,1,'ez'))*path.D[-1],shipk=p('ship',0),planek=p('plane',0),trail=p('trail',1.))
    if q.get('follow'): # камера идёт за головой пути; cam=(расст, поворот, наклон)
        d=k['day'];g=path.at(d);s=q['follow'] if q['follow'] is not True else (path.D[-1]-path.D[0])*.12;A,B=path.at(max(path.D[0],d-s)),path.at(min(path.D[-1],d+s));m=g*.5+(A+B)*.25;h=math.degrees(math.atan2((B-A)[0]*math.cos(math.radians(g[1])),(B-A)[1]));c=(m[0],m[1],c[0],h+c[1],c[2])
    r=e.earth(t+q.get('seed',0),j,c,sun=p('sun',(c[0]-40,20)),places=q.get('places',()),**k,**p.some('fov','cl','ex'))
    if q.get('snow'): import extra;extra.snow(t,p('snow'))
    return r
@kind('routes',n=2,bloom=.25)
def _(q,t,j,D):
    import routes;p=P(q,t,D);return routes.draw(t,j,p('cam'),p('go',K(0,1,'lin')),sun=p('sun',(60,15)),**p.some('fov','cl','hot','dim'))
# --- океан, судно
def look_of(q,p):
    import sea
    def L(v): return getattr(sea,v) if isinstance(v,str) else sea.Look(**{k:val(x,p.t,p.D) for k,x in v.items()})
    a=L(q.get('look','DAY'));return a.lerp(L(q['look2']),sm5(p.t/p.D*q.get('lookk',1.05))) if 'look2' in q else a
@kind('sea',n=1,bloom=.4)
def _(q,t,j,D):
    import sea;p=P(q,t,D);sp=p('ship');sea.sea(t+q.get('seed',0),j,p('eye'),p('tgt'),p('fov',36),look_of(q,p),sp,math.radians(p('course',0)),wake=p('wake',1.))
    if q.get('rain'): import extra;extra.rain(t,p('rain'))
    if q.get('snow'): import extra;extra.snow(t,p('snow'))
@kind('shore',n=2,bloom=.3) # берег с подлинного снимка у рассчитанной воды
def _(q,t,j,D):
    import cards as c;p=P(q,t,D);cs=shore_cards(q['name']);c.shore(t+q.get('seed',0),j,p('eye'),p('tgt'),p('fov',34),look_of(q,p),cs,mul=p('mul',(1,1,1)),hk=p('hk',.0003),sp=p('ship'),yaw=math.radians(p('course',0)))
    if q.get('rain'): import extra;extra.rain(t,p('rain'))
_SC={}
def shore_cards(n):
    import cards as c
    if n not in _SC:
        if n=='kesi': _SC[n]=[c.Card(c.layer('kesi',i),858,1500,d) for i,d in ((0,150),(1,160),(3,168),(2,188),(4,200))]
        elif n=='manhattan64b': M,yb=c.sky_ridge();_SC[n]=[c.Card(M,yb*1600/1296,2600,1400)]
        else: _SC[n]=c.from_spec(n)
    return _SC[n]
# --- небо и самолёт
@kind('plane',n=2,bloom=.35)
def _(q,t,j,D):
    import plane;p=P(q,t,D);plane.draw(t+q.get('seed',0),j,p('eye',(60,12,60)),p('tgt',(0,0,0)),p('fov',30),mode=p('mode','day'),**p.some('bank','fly','deck','night'))
# --- предметы
@kind('books',n=2,expo=1.05,bloom=.3)
def _(q,t,j,D):
    import sdf;p=P(q,t,D);sdf.books(t,j,p('eye',K((-2.15,.62,1.75),(-1.45,1.25,2.35))),p('tgt',(.08,.26,.02)),p('fov',29),lit=p('lit',K([(.2,0.),(3.5,1.)])),wx=p('wx',K(-.7,1.55)))
_TW={}
@kind('type',n=2,expo=.62)
def _(q,t,j,D):
    import sdf,bisect;from PIL import ImageFont;p=P(q,t,D);tx=q['text'];st=strikes(q)
    if tx not in _TW: _TW[tx]=sdf.TypeW(tx,ImageFont.truetype(q.get('font','/usr/share/fonts/truetype/liberation/LiberationMono-Bold.ttf'),158))
    n=bisect.bisect_right(st,t);hit=0.
    for i,s in enumerate(st):
        if tx[i]==' ': continue
        u=t-s
        if -.075<u<=0: hit=1-(-u/.075)
        elif 0<u<.13: hit=1-u/.13
    sl=0 if n==0 else sm(t-st[n-1],.02,.09);nn=min(n,len(tx))
    _TW[tx].draw(t,j,nn,hit*hit,p('eye',K((-.75,.35,2.9),(-1.95,.70,5.0))),p('tgt',K((-.18,-.20,1.),(-1.42,.03,1.))),p('fov',30),slide=sl if n<len(tx) else 1.)
def strikes(q):
    """моменты ударов: заданы или рассчитаны ровным живым ходом"""
    if 'str' in q: return q['str']
    r=np.random.default_rng(len(q['text']));o=[];t=q.get('t1',1.2)
    for c in q['text']: o.append(round(t,3));t+=q.get('step',.31)*(1.25 if c==' ' else 1)*r.uniform(.8,1.25)
    return o
def _reg(name,mod,**df):
    @kind(name,**df)
    def f(q,t,j,D):
        import importlib;importlib.import_module(mod).draw(name,q,P(q,t,D),t,j,D)
for _n,_df in dict(lamp=dict(n=2,bloom=.35),shelf=dict(n=2,bloom=.25),press=dict(n=2,bloom=.2),kartals=dict(n=2,bloom=.35),diya=dict(n=2,bloom=.6),snow=dict(n=1,bloom=.4)).items(): _reg(_n,'objects',**_df)
@kind('relief',n=2,expo=1.15) # роспись или тиснение в скользящем свете
def _(q,t,j,D):
    import relief;p=P(q,t,D);relief.draw(q['name'],t,j,p('pos'),p('tgt'),p('fov',36),p('light'))
def tally(k,D,ru,en,**kw):
    """счётчик по тому же ходу K, что и в сцене: counter=tally(ход, длина, 'томов', 'volumes')"""
    f=lambda t:str(int(round(val(k,t,D))));return dict(ru=lambda t:(f(t),ru),en=lambda t:(f(t),en),**kw)

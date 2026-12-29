"""Семь знаков Махабхава Дхамы по сетке значков Apple: поле 100, просвет один на все, углы скруглены, 2–5 форм.
Одна геометрия даёт два набора: mono (одноцветный, просветы) и tone (слои одного мягкого цвета, просветов нет)."""
import re, math, sys, json
from shapely.geometry import Polygon, Point, LineString, box, MultiPolygon
from shapely.ops import unary_union
from shapely import affinity as A
GAP=5.4; R=1.7
def pt(d,n=48):
    """Контур из записи SVG (M L C Q Z) в многоугольник."""
    t=re.findall(r'[MLCQZ]|-?\d+\.?\d*',d); i=0; P=[]; cur=None; cmd=None
    def f():
        nonlocal i; v=(float(t[i]),float(t[i+1])); i+=2; return v
    while i<len(t):
        if t[i] in 'MLCQZ': cmd=t[i]; i+=1
        if cmd=='Z': continue
        if cmd in 'ML': cur=f(); P.append(cur)
        elif cmd=='C':
            a,b,c=f(),f(),f(); s=cur
            for k in range(1,n+1):
                u=k/n; v=1-u; P.append(tuple(v**3*s[j]+3*v*v*u*a[j]+3*v*u*u*b[j]+u**3*c[j] for j in (0,1)))
            cur=c
        elif cmd=='Q':
            a,c=f(),f(); s=cur
            for k in range(1,n+1):
                u=k/n; v=1-u; P.append(tuple(v*v*s[j]+2*v*u*a[j]+u*u*c[j] for j in (0,1)))
            cur=c
    return Polygon(P).buffer(0)
def rnd(g,r=R): return g.buffer(-r,quad_segs=24).buffer(r,quad_segs=24)            # выпуклые углы
def soft(g,r=R): return rnd(g,r).buffer(r*0.8,quad_segs=24).buffer(-r*0.8,quad_segs=24)  # и вогнутые
def mirror(g,x=50): return A.scale(g,-1,1,origin=(x,0))
def ell(x,y,a,b): return A.scale(Point(x,y).buffer(1,quad_segs=64),a,b,origin=(x,y))
def pill(x0,y0,x1,y1,r): return box(x0,y0,x1,y1).buffer(-r).buffer(r,quad_segs=24)
def line(p,w,cap=1): return LineString(p).buffer(w/2,quad_segs=24,cap_style=cap)
def cut(front,back,g=GAP): return back.difference(front.buffer(g,quad_segs=24))

def temple():
    dome=pt('M12 40 C12 24 30 15.5 50 15.5 C70 15.5 88 24 88 40 Z'); dome=soft(dome,2.4)
    fin=unary_union([pt('M50 2 C52.5 6 55.5 8.6 55.5 12.2 C55.5 15 53 17 50 17 C47 17 44.5 15 44.5 12.2 C44.5 8.6 47.5 6 50 2 Z')])
    dome=unary_union([dome,fin]).buffer(1.2).buffer(-1.2)
    pl=pill(19,40+GAP,28.5,74-GAP,2); pr=mirror(pl)
    seat=pill(14,74,86,84,3.6); base=pill(8,84+GAP,92,98,3.6)
    return [('back',unary_union([pl,pr]),0),('dome',dome,2),('seat',seat,2),('base',base,1)],None
def mridanga():
    body=rnd(pt('M20 22 C36 9 66 12 81 30 L81 70 C66 88 36 91 20 78 Z'),2.2)
    L=rnd(pill(1.5,18,14.6,82,5.6),1); Rr=pill(86.4,27,98,73,5.2)
    w=GAP*0.9; c=unary_union([line([(31,-4),(50,104)],w,2),line([(50,104),(69,-4)],w,2)])
    f=lambda g:A.scale(A.rotate(g,-28,origin=(50,50)),0.93,0.93,origin=(50,50))
    m=[p for p in polys(body.difference(c)) if p.area>30]
    return [('body',f(body),0.8),('lace',f(c.intersection(body)),2.5),('l',f(L),2),('r',f(Rr),2)],[f(rnd(g,1.3)) for g in m]+[f(L),f(Rr)]
def book():
    page=soft(pt('M50 22 C42 9 25 4 4 8 L4 76 C25 72 42 77 50 88 Z'),2.4); cover=pt('M4 82 C25 78 41 83 50 94.4 L50 103 C41 91.5 25 87 4 91 Z')
    l=rnd(page.difference(box(50-GAP/2,-9,99,120)),2); r=mirror(l)
    both=unary_union([page,mirror(page)]); u=pt('M-3 20 L-3 87 Q-3 90 0 90 C22 86 38 88 45.4 97 Q50 101 54.6 97 C62 88 78 86 100 90 Q103 90 103 87 L103 20 Z')
    u=cut(both,u); u=max(polys(u),key=lambda g:g.area); u=rnd(u,1.4)
    full=pt('M-3 20 L-3 87 Q-3 90 0 90 C22 86 38 88 45.4 97 Q50 101 54.6 97 C62 88 78 86 100 90 Q103 90 103 87 L103 20 Z')
    fl=rnd(page.difference(box(50,-9,99,120)),2)
    return [('cover',rnd(full,2.4),0),('l',fl,1.9),('r',mirror(fl),2.7)],[l,r,u]
def beads():
    n=11; cx,cy=50,38; P=[]
    import numpy as np
    th=np.linspace(0,2*math.pi,4001); X=30.5*np.sin(th)*(1-0.10*(1-np.cos(th))/2*0); Y=cy-32.5*np.cos(th)
    # капля книзу: нить сходится к большой бусине
    X=X*(1-0.16*np.clip((Y-cy)/32.5,0,1)**2); s=np.concatenate([[0],np.cumsum(np.hypot(np.diff(X),np.diff(Y)))]); S=s[-1]
    big=9.4; r=5.9; first=big+r+GAP*0.6; pitch=(S-2*first)/(n-1); out=[]
    for k in range(n):
        q=(S/2+first+k*pitch)%S; x=np.interp(q,s,X)+cx; y=np.interp(q,s,Y); out.append(Point(x,y).buffer(r,quad_segs=48))
    B=Point(cx,cy+32.5).buffer(big,quad_segs=48)
    t=pt('M50 70 L56 70 L60.5 98 L39.5 98 L44 70 Z'); t=rnd(t,1.8); t=cut(B,t,GAP*0.72); t=rnd(max(t.geoms,key=lambda g:g.area) if t.geom_type!='Polygon' else t,1.4)
    return [('ring',unary_union(out),1.4),('tassel',t,0.4),('krishna',B,2.6)],None
def tilaka():
    out=pt('M25 1 L35.5 1 C36 18 37.2 32 39 42 C40.4 49 44 53 50 53 C56 53 59.6 49 61 42 C62.8 32 64 18 64.5 1 L75 1 C74.6 19 73.2 34 71 45 C68.6 57 61 63.4 50 63.4 C39 63.4 31.4 57 29 45 C26.8 34 25.4 19 25 1 Z'); u=rnd(out,3)
    leaf=rnd(pt('M50 62 C55 69 61 74 61 81.5 C61 89 55 95 50 101 C45 95 39 89 39 81.5 C39 74 45 69 50 62 Z'),1.3)
    return [('lines',u,2.6),('leaf',leaf,1)],[u,rnd(cut(u,leaf),1.3)]
def petal(L,w,a,ox=50,oy=84,k=0.52):
    p=pt(f'M0 0 C{-w} {-L*0.22} {-w*0.98} {-L*0.66} 0 {-L} C{w*0.98} {-L*0.66} {w} {-L*0.22} 0 0 Z'); p=rnd(p,1.5)
    return A.translate(A.rotate(p,a,origin=(0,0)),ox,oy)
def lotus():
    mid=petal(82,21,0,oy=92); a=petal(80,20,-31,oy=92); b=mirror(a); c=petal(70,18.5,-60,oy=92); d=mirror(c)
    ab=unary_union([a,b]); cd=unary_union([c,d])
    return [('far',cd,0.2),('near',ab,1.2),('mid',mid,2.5)],[mid,rnd(cut(mid,a),1.4),rnd(cut(mid,b),1.4),rnd(cut(unary_union([mid,a]),c),1.4),rnd(cut(unary_union([mid,b]),d),1.4)]
def conch():
    # раковина лежит: острый завиток слева вверху, носик справа внизу, раскрыта к нам
    def cub(p,n=60): return [tuple((1-u)**3*p[0][j]+3*(1-u)**2*u*p[1][j]+3*(1-u)*u*u*p[2][j]+u**3*p[3][j] for j in (0,1)) for u in [k/n for k in range(n+1)]]
    body=pt('M17 50 C17 36 33 31 50 31 C72 31 92 40 92 58 C92 78 72 88 60 112 C56 118 50 118 47 111 C39 88 17 74 17 50 Z')
    w1=ell(50.5,31,26,13); w2=ell(50,18.5,18,8.5); w3=pt('M50 -9 C55 -1 66.5 8 67.6 17 L32.4 17 C33.5 8 45 -1 50 -9 Z')
    sil=soft(unary_union([body,w1,w2,w3]).buffer(2.4).buffer(-2.4),1.5); k=GAP*0.5
    a1=LineString(cub([(6,46),(28,34),(68,31),(98,44)])).buffer(k,cap_style=2); a2=LineString(cub([(16,27),(34,19.5),(64,18),(86,27)])).buffer(k,cap_style=2)
    slit=LineString(cub([(104,52),(66,50),(48,76),(55,130)])).buffer(k,cap_style=2,quad_segs=16)
    P=polys(sil.difference(unary_union([a1,a2]))); big=max(P,key=lambda g:g.area)
    f=lambda g:A.rotate(g,-52,origin=(50,50))
    m=[f(rnd(g,1.1)) for g in P if g is not big and g.area>12]+[f(rnd(big.difference(slit),1.3))]
    lip=max((g for g in polys(big.difference(slit)) if g.centroid.x>60),key=lambda g:g.area)
    return [('s2',f(soft(unary_union([w2,w3]).buffer(2).buffer(-2),1)),0.6),('s1',f(w1),1.4),('body',f(rnd(body,1.6)),2.5),('lip',f(rnd(lip,1.2)),0.9)],m
G=dict(temple=temple,mridanga=mridanga,book=book,beads=beads,tilaka=tilaka,lotus=lotus,conch=conch)
def polys(g):
    if g.is_empty: return []
    return [p for p in (g.geoms if hasattr(g,'geoms') else [g]) if p.geom_type=='Polygon' and p.area>1.2]
def d(g,q=0.03):
    o=''
    for p in polys(g):
        for ring in [p.exterior,*p.interiors]:
            c=list(ring.simplify(q).coords)[:-1]; o+='M'+'L'.join(f'{x:.2f} {y:.2f}' for x,y in c)+'Z'
    return o
def mono(name):
    parts,m=G[name]()
    if m is None:
        m=[]; 
        if name=='conch':
            P={k:g for k,g,_ in parts}; b=P['body']; slit=P['lip']; core=b.difference(line([(84,43),(71,47),(60,57),(54.6,72),(53.4,86),(53,100)],GAP*0.9))
            s1=cut(b,P['s1']); s2=cut(unary_union([b,P['s1']]),P['s2']); s3=cut(unary_union([b,P['s1'],P['s2']]),P['s3']); m=[rnd(core,1.2),rnd(s1,1),rnd(s2,1),s3]
        else: m=[g for _,g,_ in parts]
    return unary_union(m)
def fit(gs,h=100):
    """Знак садится на линию: низ на 100, высота 100, ширина своя."""
    return gs

TONE=dict(temple=('#d97e00','#ffb01f','#ffe79a'),mridanga=('#c8390f','#ff8347','#ffe3c9'),book=('#d2440a','#ffd08a','#fff8e8'),beads=('#a64d16','#f2954a','#ffdfae'),tilaka=('#e0a04a','#f8d293','#fff6e0'),lotus=('#c81e68','#ff76aa','#ffe0ec'),conch=('#e8856a','#ffbfa6','#fff4ec'))
def mix(name,l):
    a,b,c=[[int(h[i:i+2],16) for i in (1,3,5)] for h in TONE[name]]; l=max(0,min(1,l/2.7)); p,q,t=(a,b,l*2) if l<0.5 else (b,c,l*2-1); return [round(p[i]+(q[i]-p[i])*t) for i in range(3)]
def rgb(c,k=0): return '#%02x%02x%02x'%tuple(max(0,min(255,round(v+(255-v)*k if k>0 else v*(1+k)))) for v in c)
def bounds(gs):
    b=[g.bounds for g in gs]; return min(x[0] for x in b),min(x[1] for x in b),max(x[2] for x in b),max(x[3] for x in b)
def svg_mono(n,fill='#f5f5f7'):
    g=mono(n); x0,y0,x1,y1=g.bounds; return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{x0:.2f} {y0:.2f} {x1-x0:.2f} {y1-y0:.2f}"><path fill="{fill}" fill-rule="evenodd" d="{d(g)}"/></svg>'
def svg_tone(n):
    parts,_=G[n](); x0,y0,x1,y1=bounds([g for _,g,_ in parts]); D=B='' 
    for i,(k,g,l) in enumerate(parts):
        c=mix(n,l); D+=f'<linearGradient id="{n}{i}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="{rgb(mix(n,l+0.22),0.04)}"/><stop offset="1" stop-color="{rgb(mix(n,l-0.30))}"/></linearGradient>'
        ring=g.difference(g.buffer(-0.9)); B+=f'<path fill="url(#{n}{i})" fill-rule="evenodd" d="{d(g)}"/><path fill="#fff" fill-opacity=".34" fill-rule="evenodd" d="{d(ring)}"/>'
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{x0:.2f} {y0:.2f} {x1-x0:.2f} {y1-y0:.2f}"><defs>{D}</defs>{B}</svg>'
if __name__=='__main__':
    import os
    for n in G:
        for k,f in (('mono',svg_mono),('tone',svg_tone)):
            os.makedirs(k,exist_ok=True); v=f(n); open(f'{k}/{n}.svg','w').write(v); print(k,n,len(v))

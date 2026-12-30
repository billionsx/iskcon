import numpy as np,math
# Судно типа «Джаладута» по снимкам W. E. Frost: чёрный борт, белая полоса, белая надстройка ближе к корме
L=140.;B=18.5
V=[];C=[];N=[];M=[]
def tri(a,b,c,col,m=0,n=None):
    a,b,c=map(lambda v:np.array(v,'f4'),(a,b,c))
    if n is None:
        n=np.cross(b-a,c-a);l=np.linalg.norm(n)
        if l<1e-9:return
        n=[n/l]*3
    V.extend([a,b,c]);N.extend(n);C.extend([col]*3);M.extend([m]*3)
def quad(a,b,c,d,col,m=0,n=None):
    if n is None: tri(a,b,c,col,m);tri(a,c,d,col,m)
    else: tri(a,b,c,col,m,[n[0],n[1],n[2]]);tri(a,c,d,col,m,[n[0],n[2],n[3]])
def box(x0,x1,y0,y1,z0,z1,col,m=0,rake=0):
    p=[(x0,y0,z0),(x1,y0,z0),(x1,y0,z1),(x0,y0,z1),(x0,y1,z0),(x1-rake,y1,z0),(x1-rake,y1,z1),(x0,y1,z1)]
    for f in ((0,1,5,4),(2,3,7,6),(1,2,6,5),(3,0,4,7),(4,5,6,7)):
        quad(*[p[i] for i in f][::-1],col,m)
def cyl(a,b,r0,r1,col,n=10,m=0,cap=True):
    a,b=np.array(a,'f8'),np.array(b,'f8');d=b-a;d/=np.linalg.norm(d);u=np.cross(d,(0,0,1) if abs(d[2])<.9 else (1,0,0));u/=np.linalg.norm(u);v=np.cross(d,u)
    P=[(math.cos(2*math.pi*i/n)*u+math.sin(2*math.pi*i/n)*v) for i in range(n+1)]
    for i in range(n):
        quad(a+P[i]*r0,a+P[i+1]*r0,b+P[i+1]*r1,b+P[i]*r1,col,m,[P[i],P[i+1],P[i+1],P[i]])
        if cap: tri(b+P[i]*r1,b+P[i+1]*r1,b,col,m)
WHITE=(.80,.79,.75);BLACK=(.012,.013,.016);RED=(.17,.035,.028);DECK=(.16,.11,.075);BUFF=(.55,.40,.22);GREY=(.30,.31,.32);DARK=(.03,.03,.035)
def deckh(s):   # высота палубы над водой по длине, s 0 корма .. 1 нос
    h=6.4+5.0*max(0,(s-.45)/.55)**2.2+1.8*max(0,(.35-s)/.35)**2
    return h
def fore(s): # бак и ют
    return 2.3 if s>.845 else 0
def half(s,y): # полуширина на высоте y
    w=1.
    bow=max(0,(s-.70)/.30);st=max(0,(.20-s)/.20)
    flare=.0+.42*max(0,min(1.3,y/11.))
    w=max(0,1-bow**(1.55+flare*3.2))
    w*=(1-(st**2.4)*(.95 if y<1 else .95-.62*min(1,(y-1)/4.)))
    if y<0:w*=max(.0,1-(y/-9.)**4)
    return w*B/2
def sx(s,y): # наклон форштевня и кормовой подзор
    x=(s-.5)*L
    x+=max(0,(s-.80)/.20)**1.6*max(0,y)*.62
    x-=max(0,(.10-s)/.10)*max(0,y)*.42
    return x
ns=140;S=np.linspace(0,1,ns+1)
def ring(s):
    top=deckh(s)+fore(s)+1.0
    ys=[-3,-1.5,0,.45,.5,top-2.05,top-2.0,top-1.62,top-1.57,top]
    return ys
def pt(s,y,side): return np.array([sx(s,y),y,half(s,y)*side])
for side in (1,-1):
    G=[[pt(s,y,side) for y in ring(s)] for s in S]
    G=np.array(G);gx=np.gradient(G,axis=0);
    ny=G.shape[1]
    gy=np.gradient(G,axis=1);nn=np.cross(gy,gx)*side;ln=np.linalg.norm(nn,axis=2,keepdims=True);nn=nn/np.maximum(ln,1e-9)
    for i in range(ns):
        for k in range(ny-1):
            col=RED if k<4 else WHITE if k==6 or k==7 else BLACK
            if k==5: col=BLACK
            q=[(i,k),(i+1,k),(i+1,k+1),(i,k+1)]
            if side>0:q=q[::-1]
            quad(*[G[a] for a in q],col,1,[nn[a] for a in q])
    # фальшборт изнутри и палуба
for i in range(ns):
    s0,s1=S[i],S[i+1];h0,h1=deckh(s0)+fore(s0),deckh(s1)+fore(s1)
    a,b=pt(s0,h0,1),pt(s1,h1,1);c,d=pt(s1,h1,-1),pt(s0,h0,-1)
    quad(a,b,c,d,DECK,0);
    if abs(h1-h0)>1: quad(pt(s0,h0,1),pt(s0,h0,-1),pt(s0,h1,-1),pt(s0,h1,1),WHITE,0)
X=lambda s:(s-.5)*L
def house(s0,s1,y0,y1,w,col=WHITE,win=True,rake=0):
    box(X(s0),X(s1),y0,y1,-w/2,w/2,col,0,rake)
    box(X(s0)-.5,X(s1)+.4-rake,y1,y1+.22,-w/2-.5,w/2+.5,WHITE,0)
    if win:
        n=int((X(s1)-X(s0))/2.6)
        for i in range(n):
            x=X(s0)+1.5+i*2.6
            for sd in (1,-1):
                z=sd*(w/2+.03);quad((x,y0+1.25,z),(x+.62,y0+1.25,z),(x+.62,y0+1.9,z),(x,y0+1.9,z),DARK,3 if (i*7+int(y0))%5 in(0,) else 2)
        for i in range(int(w/2.2)):
            z=-w/2+1.3+i*2.2;x=X(s1)+.03
            quad((x,y0+1.25,z),(x,y0+1.25,z+.7),(x,y0+1.95,z+.7),(x,y0+1.95,z),DARK,2)
d=deckh(.33)
house(.245,.475,d,d+2.7,16.5);house(.262,.465,d+2.7,d+5.4,14.5);house(.285,.455,d+5.4,d+8.1,12.5);house(.385,.452,d+8.1,d+10.7,12.5,win=False)
# рубка: ряд окон
for i in range(9):
    z=-5.6+i*1.27;x=X(.452)+.04;quad((x,d+9.2,z),(x,d+9.2,z+1.),(x,d+10.1,z+1.),(x,d+10.1,z),DARK,2)
box(X(.445),X(.455),d+8.1,d+9.2,-9.0,9.0,WHITE)
# труба
for k,(y0,y1,c) in enumerate(((0,4.2,BUFF),(4.2,5.6,WHITE),(5.6,7.4,BLACK))):
    a=X(.325)
    n=26
    for i in range(n):
        t0,t1=2*math.pi*i/n,2*math.pi*(i+1)/n;f=lambda t,y:np.array([a-y*.10+3.0*math.cos(t),d+8.1+y,1.9*math.sin(t)]);nr=lambda t:np.array([math.cos(t)*.6,0,math.sin(t)])/np.hypot(math.cos(t)*.6,math.sin(t))
        quad(f(t0,y0),f(t0,y1),f(t1,y1),f(t1,y0),c,0,[nr(t0),nr(t0),nr(t1),nr(t1)])
        if k==2: tri(f(t0,y1),f(t1,y1),np.array([a-y1*.1,d+8.1+y1-.3,0]),DARK)
# кормовая рубка
h=deckh(.07);house(.035,.115,h,h+2.6,12)
# мачты, колонны, стрелы
def mast(s,h,r=.42,tree=True):
    y=deckh(s);cyl((X(s),y,0),(X(s),y+h,0),r,r*.55,BUFF,12)
    if tree: cyl((X(s),y+h*.72,-3.2),(X(s),y+h*.72,3.2),.16,.16,BUFF,8);cyl((X(s),y+h,0),(X(s),y+h+5,0),.12,.05,BUFF,6)
    for z in (-1,1):
        for dx in (-5,5): cyl((X(s)+dx,y+1,z*7.5),(X(s),y+h*.93,z*.3),.035,.035,DARK,4,cap=False)
def posts(s,h):
    y=deckh(s)
    for z in(-3.4,3.4): cyl((X(s),y,z),(X(s),y+h,z),.5,.42,WHITE,12)
    cyl((X(s),y+h,-4.3),(X(s),y+h,4.3),.3,.3,WHITE,8)
def boom(s,s2,y1,z,y0=2.5):
    cyl((X(s),deckh(s)+y0,z),(X(s2),deckh(s2)+y1,z*1.5),.2,.12,BUFF,8)
    cyl((X(s2),deckh(s2)+y1,z*1.5),(X(s),deckh(s)+({.79:8.3,.505:15.8}.get(s,15)),z*(1.9 if s in(.79,.505) else .6)),.035,.035,DARK,4,cap=False)
mast(.155,21);mast(.665,29,.5);posts(.225,13);posts(.505,16);posts(.79,8.5)
for z in(-1.6,1.6):
    boom(.665,.565,9.5,z);boom(.665,.765,8,z);boom(.505,.60,7.5,z);boom(.155,.215,7,z);boom(.155,.115,7,z);boom(.79,.70,6,z)
# люки
for a,b in((.52,.575),(.595,.65),(.685,.735),(.75,.815),(.13,.15),(.175,.215)): box(X(a),X(b),deckh(a),deckh(a)+1.5,-3.6,3.6,GREY)
# шлюпки
for s in(.305,.375,.43):
    for sd in(-1,1):
        x=X(s);y=d+6.9;z=sd*7.6
        for i in range(10):
            t0,t1=i/10,(i+1)/10;w=lambda t:1.05*math.sin(math.pi*min(1,max(0,.06+t*.88)))**.6
            for k in range(6):
                a0,a1=math.pi*k/6,math.pi*(k+1)/6;f=lambda t,a:(x-3.6+7.2*t,y-1.15*math.sin(a)*w(t),z+w(t)*math.cos(a))
                quad(f(t0,a0),f(t1,a0),f(t1,a1),f(t0,a1),WHITE)
            quad((x-3.6+7.2*t0,y,z-w(t0)),(x-3.6+7.2*t0,y,z+w(t0)),(x-3.6+7.2*t1,y,z+w(t1)),(x-3.6+7.2*t1,y,z-w(t1)),(.42,.38,.30))
# леера
def rail(pts):
    for a,b in zip(pts[:-1],pts[1:]):
        for hh in(.45,.9): cyl(np.array(a)+[0,hh,0],np.array(b)+[0,hh,0],.03,.03,WHITE,4,cap=False)
        cyl(a,np.array(a)+[0,.9,0],.035,.035,WHITE,4,cap=False)
for sd in(1,-1):
    for y,w,s0,s1 in((d+2.9,17.2,.243,.478),(d+5.6,15.2,.26,.468),(d+8.3,13.2,.283,.385)):
        n=int((s1-s0)*L/1.8);rail([(X(s0)+(X(s1)-X(s0))*i/n,y,sd*w/2) for i in range(n+1)])
    rail([pt(s,deckh(s)+2.3+1.0,sd)*[1,1,.99] for s in np.linspace(.85,.995,16)])
# вентиляторы
for s,z in((.49,5),(.49,-5),(.24,4),(.24,-4),(.655,3),(.655,-3),(.675,3),(.675,-3)):
    y=deckh(s);cyl((X(s),y,z),(X(s),y+2.6,z),.4,.4,WHITE,10);cyl((X(s)-.2,y+2.6,z),(X(s)+.7,y+3.1,z),.62,.75,WHITE,12)
A=np.hstack([np.array(V,'f4'),np.array(N,'f4'),np.array(C,'f4'),np.array(M,'f4')[:,None]]).astype('f4')
if __name__=='__main__': print(A.shape)

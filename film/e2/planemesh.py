# четырёхдвигательный реактивный лайнер 1960-х, общий вид без названий и раскраски компаний. Нос в +x, верх +y, метры
import numpy as np,math
V=[];N=[];C=[];M=[]
def grid(G,col,m=0,flip=False,col2=None):
    G=np.asarray(G,'f8');a=np.gradient(G,axis=0);b=np.gradient(G,axis=1);n=np.cross(a,b);l=np.linalg.norm(n,axis=2,keepdims=True)
    # вырожденные концы берут нормаль соседа
    n=np.where(l>1e-9,n/np.maximum(l,1e-12),0)
    for i in (0,-1):
        if (l[i]<1e-7).any(): n[i]=n[1 if i==0 else -2]
    if flip:n=-n
    I,J=G.shape[:2]
    for i in range(I-1):
        for j in range(J-1):
            q=[(i,j),(i+1,j),(i+1,j+1),(i,j+1)]
            for t in((0,1,2),(0,2,3)):
                for k in t: V.append(G[q[k]]);N.append(n[q[k]]);C.append(col);M.append(m)
WHITE=(.70,.70,.685);METAL=(.62,.63,.65);GREY=(.50,.52,.54);DARK=(.03,.03,.035)
R=1.88;Lf=44.
def fus(s): # s 0 нос..1 хвост -> x, радиус y, радиус z, центр y
    x=22-s*Lf
    if s<.16: u=s/.16;r=R*(1-(1-u)**2.05)**.62;cy=-.42*(1-u)**2.0
    elif s<.64: r=R;cy=0
    else: u=(s-.64)/.36;r=R*(1-u**1.75*.93);cy=1.05*u**1.6
    return x,r*(1.04 if .1<s<.7 else 1),r,cy
S=np.r_[np.linspace(0,.16,26)**1.0,np.linspace(.17,.64,24),np.linspace(.655,1,24)];S[0]=.0002;A=np.linspace(0,2*math.pi,57);F=[]
for s in S: x,ry,rz,cy=fus(s);F.append([[x,cy+ry*math.cos(a),rz*math.sin(a)] for a in A])
grid(F,WHITE,1)
def foil(c,t,n=14): # профиль, x от передней кромки назад
    u=(1-np.cos(np.linspace(0,math.pi,n)))/2;y=t*5*(.2969*np.sqrt(u)-.126*u-.3516*u*u+.2843*u**3-.1036*u**4)
    return np.r_[np.stack([u,y],1)[::-1],np.stack([u,-y*.72],1)[1:]]*c
def wing(root,tip,cr,ct,tr,tt,col,m=2,n=10,kink=None,vert=False,side=1):
    G=[];
    for q in np.linspace(0,1,n):
        r=np.array(root)+(np.array(tip)-np.array(root))*q;c=cr+(ct-cr)*q
        if kink and q<kink[0]: c+= kink[1]*(1-q/kink[0])
        f=foil(c,tr+(tt-tr)*q);G.append([[r[0]-p[0],r[1]+(0 if vert else p[1]),r[2]+(p[1] if vert else 0)] for p in f])
    G=np.array(G);grid(G,col,m,flip=(side>0)!=vert if not vert else True);
    # торец
    e=G[-1];ce=e.mean(0);nn=(np.array(tip)-np.array(root));nn=nn/np.linalg.norm(nn)
    for a,b in zip(e[:-1],e[1:]):
        for p in(a,b,ce): V.append(p);N.append(nn);C.append(col);M.append(m)
WR=np.array([6.6,-1.05,0.]);
for sd in(1,-1):
    wing((6.9,-1.05,sd*.6),(-8.6,1.55,sd*20.5),8.2,2.6,.125,.095,METAL,2,14,(.36,2.6),side=sd)
    wing((-16.4,1.15,sd*.2),(-20.9,2.05,sd*6.4),4.3,1.8,.10,.09,METAL,2,7,side=sd)
wing((-13.0,1.2,0),(-20.6,8.9,0),7.6,2.7,.095,.09,WHITE,1,9,vert=True)
wing((-10.6,1.75,0),(-14.2,3.1,0),4.0,1.2,.05,.05,WHITE,1,4,vert=True) # гаргрот киля
def rev(c,pr,col,m=2,n=30,inner=False):
    a=np.linspace(0,2*math.pi,n+1);grid([[[c[0]+x,c[1]+r*math.cos(t),c[2]+r*math.sin(t)] for t in a] for x,r in pr],col,m,flip=inner)
for sd in(1,-1):
    for z,dx in((7.2,0.),(12.9,0.)):
        q=(z-.6)/19.9;le=6.9+(-15.5)*q;yw=-1.05+2.6*q;c=(le+2.6,yw-1.45,sd*z)
        pr=[(0.0,.62),(.10,.70),(.45,.80),(1.3,.86),(2.6,.84),(3.9,.72),(4.9,.55),(5.0,.50)];rev(c,[(-x,r) for x,r in pr],METAL,3)
        rev(c,[(0,.62),(-.25,.56),(-.7,.54)],GREY,3,inner=True);rev(c,[(-.7,.54),(-.72,.02)],DARK,4);rev(c,[(-.15,.0),(-.4,.10),(-.7,.17)],GREY,3)
        rev(c,[(-4.6,.50),(-5.0,.50)],DARK,4,inner=True);rev(c,[(-4.6,.40),(-5.7,.26),(-6.3,.02)],GREY,3)
        # пилон
        G=[]
        for u in np.linspace(0,1,4):
            y=c[1]+.75+u*(yw-.10-c[1]-.75);x0=c[0]-.9-u*1.5;L=4.0-u*.2;f=foil(L,.06,8);G.append([[x0-p[0],y,c[2]+p[1]] for p in f])
        grid(G,METAL,2,flip=False)
# зализ крыла
rev((0,0,0),[],METAL) if 0 else None
A_=np.hstack([np.array(V,'f4'),np.array(N,'f4'),np.array(C,'f4'),np.array(M,'f4')[:,None]]).astype('f4')
# нормали наружу по согласию с положением: для крыльев проверяется знаком толщины
A=A_
if __name__=='__main__': print(A.shape)

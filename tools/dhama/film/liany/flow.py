# Живая вода по готовому кадру: поток вдоль струй волны, рябь на воде, снос водяной пыли. Бесшовная петля.
# python3 flow.py кадр.png папка nf=150 w=1920 wave=1 sp=1.0 step=1
import sys,os,cv2,numpy as np
src,out=sys.argv[1:3]; A=dict(a.split('=') for a in sys.argv[3:]); nf=int(A.get('nf',150)); W=int(A.get('w',1920)); sp=float(A.get('sp',1.)); wv=int(A.get('wave',1)); st=int(A.get('step',1)); os.makedirs(out,exist_ok=True)
a=cv2.imread(src); H=int(round(W*a.shape[0]/a.shape[1]/2))*2; I=(cv2.resize(a,(W,H),interpolation=cv2.INTER_AREA).astype('f4')/255)**2.2; k=min(W,H)/1080 if W>H else W/1206
yy,xx=np.mgrid[0:H,0:W].astype('f4'); rs=np.random.default_rng(3); G=lambda x,s:cv2.GaussianBlur(x,(0,0),s)
def noise(sx,sy,seed):
    r=np.random.default_rng(seed).normal(size=(max(4,int(H/sy)+3),max(4,int(W/sx)+3))).astype('f4'); z=cv2.resize(r,(W,H),interpolation=cv2.INTER_CUBIC); return z/z.std()
Y=I@np.array([.1,.6,.3],'f4'); L=np.log(Y+.003); 
# направление струй: структурный тензор
gx=cv2.Sobel(G(L,1.5*k),cv2.CV_32F,1,0); gy=cv2.Sobel(G(L,1.5*k),cv2.CV_32F,0,1); s=22*k; jxx,jyy,jxy=G(gx*gx,s),G(gy*gy,s),G(gx*gy,s); th=.5*np.arctan2(2*jxy,jxx-jyy)+np.pi/2; vx,vy=np.cos(th),np.sin(th); f=np.where(vy>0,-1.,1.).astype('f4'); vx*=f; vy*=f
np.savez_compressed('/tmp/flowdbg.npz',vx=vx[::4,::4],vy=vy[::4,::4])
Ws=float(A.get('wl',.60))*H; crest=float(A.get('cr',.0))
if wv:   # выше линии воды волна, над гребнем небо
    lum=G(Y,3*k); sky=np.zeros((H,W),'f4'); g=np.abs(cv2.Sobel(G(L,2*k),cv2.CV_32F,0,1)); thr=float(A.get('thr',.055)); m=(g>thr)
    top=np.where(m.any(0),m.argmax(0),int(Ws)).astype('f4'); top=cv2.medianBlur(top[None],5)[0]; top=G(top[None],26*k)[0]; sky=np.clip((top[None]-yy)/(34*k)+.5,0,1)
    face=np.clip((Ws-yy)/(.10*H),0,1)*(1-sky)
else: sky=np.clip((float(A.get('hz',.4))*H-yy)/(8*k)+.5,0,1); face=np.zeros((H,W),'f4')
flat=(1-sky)*(1-face); dep=np.clip((yy-Ws if wv else yy-float(A.get('hz',.4))*H)/(H*.4),.05,1)
# скорости в пикселях за цикл фазы
V=66*k*sp*face*(.55+.45*np.clip((Ws-yy)/(.3*H),0,1)); fx=vx*V; fy=vy*V
fx+=sky*(26*k*sp*(.8+.3*noise(160*k,120*k,1))); fy+=sky*(-15*k*sp)
fx+=flat*dep*(16*noise(240*k,70*k,2)+10)*k*sp; fy+=flat*dep*(5*noise(200*k,60*k,4)+(-3 if wv else 4))*k*sp
fx,fy=G(fx,8*k),G(fy,8*k)
ph0=(noise(230*k,230*k,7)*.16)%1.; LB=G(np.log(I+.004),24*k); nc=2      # число циклов фазы на петлю
PH=3
ri=float(A.get('rise',0)); nc=float(A.get('nc',nc))     # rise: волна поднимается из воды (не петля), rise = начальная высота
if ri:   # чистое небо гладкой поверхностью, чтобы не тянулись следы брызг
    ms=(yy<top[None]-(70 if W>H else 50)*k); q=np.nonzero(ms.ravel())[0][::97]; bx=lambda x,y:np.stack([np.ones_like(x),x,y,x*y,y*y],1); X_,Y_=xx.ravel()/W,yy.ravel()/H; cf=np.linalg.lstsq(bx(X_[q],Y_[q]),np.log(I.reshape(-1,3)[q]+.002),rcond=None)[0]; hh=lambda y:np.exp((bx(X_,np.minimum(y,(yy[ms].max()/H if ms.any() else .5)).ravel())@cf).reshape(H,W,3)).astype('f4')-.002; CS=hh(yy/H)
    if 'plate' in A: CS=(cv2.resize(cv2.imread(A['plate']),(W,H),interpolation=cv2.INTER_AREA).astype('f4')/255)**2.2   # настоящее небо той же сцены без волны
    dv=G(I,2*k)@np.array([.1,.6,.3],'f4')-CS@np.array([.1,.6,.3],'f4'); ab=dv>.10; c2=np.where(ab.any(0),ab.argmax(0),int(Ws)).astype('f4'); c2=cv2.medianBlur(c2[None],5); c2=G(c2,5*k); SW=(1-np.clip(dv/.16,0,1))*np.clip((c2+10*k-yy)/(20*k)+.5,0,1); SW=G(SW.astype('f4'),1.5*k)
    if 'plate' in A:   # маска неба по отличию от чистого неба: область, связанная с верхом кадра
        lw=np.array([.1,.6,.3],'f4'); yc=CS@lw; dd=np.abs(G(I,1.2*k)-G(CS,1.2*k)).max(-1)/(yc+.05); ok=((dd<.22)&(yy<Ws*1.02)).astype('u1'); nl,lb_=cv2.connectedComponents(ok); hd=(lb_==lb_[3,W//2]).astype('f4'); hd=cv2.morphologyEx(hd,cv2.MORPH_CLOSE,np.ones((5,5),'u1')); ds=cv2.distanceTransform((hd<.5).astype('u1'),cv2.DIST_L2,5); up=np.maximum((G(I,1.5*k)@lw)-yc,0); al=np.clip(up/np.maximum(.80-yc,.1),0,1); bl=(G(I,1.5*k)@lw)>yc*.92; SW=np.maximum(G(hd,1.2*k),(1-al)*np.exp(-(ds/(float(A.get('fr',46))*k))**2)*G(bl.astype('f4'),2*k))   # брызги прозрачны: под ними то же небо
        SW=SW.astype('f4')
for i in range(0,nf,st):
    t=i/nf; acc=np.zeros_like(I); w2=np.zeros((H,W),'f4'); w1=w2.copy(); sw=np.zeros((H,W),'f4')
    # медленное дыхание: вода внизу качается, гребень чуть поднимается
    br=np.sin(2*np.pi*(t-yy/H*.9+xx/W*.35)); dx=3.2*k*br*(1-sky*.6); dy=(3.0*k*np.sin(2*np.pi*(t+xx/W*.8))*(face+.6*flat))
    rip=flat*dep*1.7*k; dx=dx+rip*np.sin(2*np.pi*(3*t)+yy/(9*k*(.4+dep))+xx/(60*k)); dy=dy+rip*.55*np.sin(2*np.pi*(2*t)+xx/(26*k)+yy/(14*k))
    for j in range(PH):
        p=(t*nc+j/PH+ph0)%1.; w=np.sin(np.pi*p)**2; q=p-.5; s_=cv2.remap(I,xx-fx*q+dx,yy-fy*q+dy,cv2.INTER_CUBIC,borderMode=cv2.BORDER_REFLECT); acc+=s_*w[...,None]; w1+=w; w2+=w*w
    if ri:
        z=np.clip(i/(nf-1)/.86,0,1); z=z*z*z*(z*(z*6-15)+10); h=ri+(1-ri)*z; u=np.clip((Ws-yy)/Ws,0,1); us=1-(1-u)**(1/h); ys=np.where(yy<Ws,Ws-us*Ws,yy).astype('f4'); lt=(.42+.58*z); R=lambda q:cv2.remap(q,xx,ys,cv2.INTER_CUBIC,borderMode=cv2.BORDER_REFLECT)
        fc=R(face*(1-SW))[...,None]; m=np.maximum(R(acc/w1[...,None])+(CS-R(CS))*R(SW)[...,None],0); c=R(np.sqrt(w1*w1/w2)); c=1+(np.minimum(c,1.6)-1)*.55*(1-R(sky))*(1-.75*fc[...,0]); lb=np.where(R(SW)[...,None]>.5,np.log(m+.004),R(LB)); o=(np.exp(lb+(np.log(np.maximum(m,0)+.004)-lb)*c[...,None])-.004)*(1-fc*(1-lt)); o=np.clip(o,0,1)**(1/2.2)*255; o+=rs.uniform(-.5,.5,o.shape); cv2.imwrite('%s/%04d.png'%(out,i//st),np.clip(o,0,255).astype('u1'),[cv2.IMWRITE_PNG_COMPRESSION,2]); continue
    m=acc/w1[...,None]; c=np.sqrt(w1*w1/w2); c=1+(np.minimum(c,1.6)-1)*.55*(1-sky)*(1-.75*face); o=np.exp(LB+(np.log(np.maximum(m,0)+.004)-LB)*c[...,None])-.004
    o=np.clip(o,0,1)**(1/2.2)*255; o+=rs.uniform(-.5,.5,o.shape); cv2.imwrite('%s/%04d.png'%(out,i//st),np.clip(o,0,255).astype('u1'),[cv2.IMWRITE_PNG_COMPRESSION,2])
print('готово',nf//st)

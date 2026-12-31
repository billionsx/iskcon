# тёплые цвета после AgX возвращаются к золоту: python3 gold.py in.png out.png champa|kadamba
import cv2,numpy as np,sys
def gold(a,kind='champa',k=.62,lo=0.):      # lo: ниже этой яркости (дымка, земля) тон не трогается
    x=a[...,:3][...,::-1].astype('f4')/255; mx,mn=x.max(-1),x.min(-1); r,g,b=x[...,0],x[...,1],x[...,2]; d=np.maximum(mx-mn,1e-5); hue=60*(g-b)/d; warm=np.where((r>=g)&(g>=b-.01),1.,0.)*np.clip((mx-mn)/np.maximum(mx,.02)/.22-1.0,0,1)*np.clip((52-hue)/8,0,1)*np.clip(mx/.25,0,1); warm=cv2.GaussianBlur(warm,(0,0),.7); l=x@np.array([.3,.55,.15],'f4')
    T=dict(champa=([0,.18,.42,.62,.80,.93,1],[(0,0,0),(.34,.15,.01),(.80,.42,.02),(.98,.66,.06),(1.,.82,.24),(1.,.93,.56),(1,.98,.86)]),kadamba=([0,.18,.42,.60,.78,.92,1],[(0,0,0),(.36,.12,.005),(.84,.34,.01),(.99,.54,.03),(1.,.74,.18),(1.,.92,.62),(1,.98,.90)]))[kind]; c=np.stack([np.interp(l,T[0],[q[i] for q in T[1]]) for i in range(3)],-1); w=(warm*k*(np.clip((cv2.GaussianBlur(l,(0,0),1.2)-lo)/.16,0,1) if lo else 1.))[...,None]; y=x*(1-w)+c*w; o=a.copy(); o[...,:3]=(np.clip(y,0,1)[...,::-1]*255+.5).astype('u1'); return o
if __name__=='__main__': cv2.imwrite(sys.argv[2],gold(cv2.imread(sys.argv[1],-1),sys.argv[3]))

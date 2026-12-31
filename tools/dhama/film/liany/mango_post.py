# спелее цвет плодов: тёплые насыщенные места, без дымки, цветов и сияния. python3 mango_post.py папка от до
import cv2,numpy as np,sys,os
from concurrent.futures import ThreadPoolExecutor
def ripe(a,k=1.):
    x=a.astype('f4')/255; b,g,r=x[...,0],x[...,1],x[...,2]; mx,mn=x.max(-1),x.min(-1); d=np.maximum(mx-mn,1e-5); hue=60*(g-b)/d; c=lambda v:np.clip(v,0,1)
    w=((r>=g)&(g>=b-.02))*c((d/np.maximum(mx,.02)-.26)/.14)*c((44-hue)/8)*c((hue-2)/6+1)*c((mx-.52)/.14); w=cv2.GaussianBlur(w.astype('f4'),(0,0),.8)[...,None]*k; l=(x@np.array([.10,.55,.35],'f4'))[...,None]; y=l+(x-l)*1.20; y=y*np.array([.88,1.0,1.01],'f4'); return (np.clip(x*(1-w)+y*w,0,1)*255+.5).astype('u1')
if __name__=='__main__':
    D,a,b=sys.argv[1],int(sys.argv[2]),int(sys.argv[3])
    def one(n): p=f'{D}/{n:04d}.png'; cv2.imwrite(p,ripe(cv2.imread(p),float(np.clip((335-n)/25,0,1))))      # к сиянию махабхавы правка тает
    with ThreadPoolExecutor(4) as e: list(e.map(one,range(a,b)))

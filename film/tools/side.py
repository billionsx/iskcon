"""Снимок рядом с пустым полем для слов: side.py ИМЯ НОВОЕ x0 y0 x1 y1 left|right fade(доля) [зеркала нет, лица целы]
photo x0..x1,y0..y1 (доли) кладётся на чёрное поле 16:9 к левому или правому краю, край к словам уходит в чёрное"""
import sys,cv2,numpy as np
n,o,x0,y0,x1,y1,sd,fd=sys.argv[1:9];x0,y0,x1,y1,fd=map(float,(x0,y0,x1,y1,fd));P='/home/user/film/photo/'
im=cv2.imread(P+n+'.jpg');H,W=im.shape[:2];c=im[int(y0*H):int(y1*H),int(x0*W):int(x1*W)];s=1800/c.shape[0];c=cv2.resize(c,None,fx=s,fy=s,interpolation=cv2.INTER_CUBIC if s>1 else cv2.INTER_AREA)[:1800]
w=c.shape[1];f=int(fd*w);t=np.clip(np.arange(w)/f,0,1);t=t*t*(3-2*t)
if sd=='left': t=t[::-1]
c=(c*(t[None,:,None]**1.3)).astype('u1');O=np.zeros((1800,3200,3),'u1');O[:]=(4,4,5)
if sd=='left': O[:,:w]=np.maximum(c,O[:,:w])
else: O[:,3200-w:]=np.maximum(c,O[:,3200-w:])
cv2.imwrite(P+o+'.jpg',O,[1,95]);print(o,w/3200,'масштаб',round(s,2))

"""Настоящая ширина снимка: до какой ширины его можно уменьшить и вернуть обратно, не потеряв видимых подробностей."""
import cv2,numpy as np,sys
def real(im):
    g=cv2.cvtColor(im,cv2.COLOR_BGR2GRAY).astype('f4'); H,W=g.shape
    if W>1920: g=cv2.resize(g,(1920,round(H*1920/W)),interpolation=cv2.INTER_AREA); H,W=g.shape
    gx=cv2.boxFilter(np.abs(cv2.Laplacian(g,cv2.CV_32F)),-1,(32,32)); m=gx>=np.quantile(gx,.85)
    c=np.abs(g-cv2.GaussianBlur(g,(0,0),W/240))[m].mean()   # контраст подробностей в самых чётких местах
    for k in range(20,101,4):
        w=W*k//100; h=H*k//100; b=cv2.resize(cv2.resize(g,(w,h),interpolation=cv2.INTER_AREA),(W,H),interpolation=cv2.INTER_CUBIC)
        if np.abs(g-b)[m].mean()<.10*c: break
    return round(im.shape[1]*k/100)
if __name__=='__main__':
    for p in sys.argv[1:]: x=cv2.imread(p); print(p.split('/')[-1],x.shape[1],'→',real(x))

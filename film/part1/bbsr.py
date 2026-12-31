# снимок Божеств Бхубанешвара: склейка двух частей окна и кадр 05 без объёма и искажений
import numpy as np,cv2,sys,subprocess
from PIL import Image
S='/mnt/project-files/screenshots/page-2026-12-31T06-36-5%s.png'
a=np.asarray(Image.open(S%'4-589Z').convert('RGB'))[:774,:1513];b=np.asarray(Image.open(S%'6-922Z').convert('RGB'))[:774,:1513]
best=min((np.abs(a[s:].astype('i2')-b[:774-s].astype('i2')).mean(),s) for s in range(300,350));print(a.shape,best);s=best[1]
c=s+40;im=np.vstack([a[:c],b[c-s:]]);im=np.ascontiguousarray(im);Image.fromarray(im).save('photo/jagannath_bbsr.jpg',quality=96,subsampling=0);print(im.shape)
W,H=1920,1080;w=im.shape[1]
src=im[0:880].astype('f4');h=len(src)          # ниже стоят стопки книг, они уходят в тень
y,x=np.mgrid[0:h,0:w].astype('f4');sm=lambda e0,e1,v:(lambda q:q*q*(3-2*q))(np.clip((v-e0)/(e1-e0),0,1))
# мягкая тень по краям, сам снимок не изменён
m=sm(-10,190,y)*(1-sm(690,868,y))*(1-sm(1355,1500,x))*(.35+.65*sm(60,190,x));src*=m[...,None]
def frame(t,D=16.):
    k=t/D;k=k*k*(3-2*k)*.5+k*.5;z=.955*(1+.04*k);cx,cy=630,560;px,py=757,450
    M=np.float32([[z,0,cx-px*z],[0,z,cy-py*z]]);return cv2.warpAffine(src,M,(W,H),flags=cv2.INTER_CUBIC,borderValue=(0,0,0))
if __name__=='__main__':
    if sys.argv[1]=='still': Image.fromarray(np.clip(frame(float(sys.argv[2])),0,255).astype('u1')).save('/tmp/05.jpg',quality=90)
    else:
        r=np.random.default_rng(5);p=subprocess.Popen(['ffmpeg','-y','-loglevel','error','-f','rawvideo','-pix_fmt','rgb24','-s','1920x1080','-r','24','-i','-','-c:v','libx264','-preset','veryfast','-crf','12','-pix_fmt','yuv420p','out/05.new.mp4'],stdin=subprocess.PIPE)
        for n in range(384):
            f=frame(n/24);p.stdin.write(np.clip(f+r.uniform(-.5,.5,(H,W,1)),0,255).astype('u1').tobytes())
        p.stdin.close();p.wait()
